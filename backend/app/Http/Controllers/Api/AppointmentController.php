<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AppointmentController extends Controller
{
    // Customer's appointments
    public function index(Request $request)
    {
        return $request->user()->appointments()
            ->with(['service', 'payment'])
            ->orderByDesc('appointment_date')
            ->orderByDesc('appointment_time')
            ->get();
    }

    // Check available booking slots
    public function availability(Request $request)
    {
        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
        ]);

        return Appointment::slotsFor($data['date']);
    }

    // Create appointment
    public function store(Request $request)
    {
        $data = $request->validate([
            'service_id' => [
                'required',
                Rule::exists('services', 'service_id'),
            ],
            'appointment_date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:today',
            ],
            'appointment_time' => [
                'required',
                Rule::in(Appointment::SLOTS),
            ],
            'payment_method' => [
                'required',
                Rule::in(['cash', 'gcash']),
            ],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $time = $data['appointment_time'] . ':00';

        if (Carbon::parse($data['appointment_date'] . ' ' . $time)->lte(now())) {
            throw ValidationException::withMessages([
                'appointment_time' => 'That time has already passed. Please pick a later slot.',
            ]);
        }

        $appointment = DB::transaction(function () use ($request, $data, $time) {

            // Lock a shared service row so booking transactions run one at a time.
            DB::table('services')
                ->orderBy('service_id')
                ->lockForUpdate()
                ->first();

            // Get the duration of the service being booked.
            $duration = DB::table('services')
                ->where('service_id', $data['service_id'])
                ->value('duration');

            $requestedStart = Carbon::parse(
                $data['appointment_date'] . ' ' . $time
            );

            $requestedEnd = $requestedStart->copy()->addMinutes($duration);

            // Get all active appointments on the selected date.
            $appointments = Appointment::with('service')
                ->whereDate('appointment_date', $data['appointment_date'])
                ->whereIn('status', Appointment::ACTIVE_STATUSES)
                ->lockForUpdate()
                ->get();

            // Count appointments that overlap the requested time.
            $taken = $appointments->filter(function ($existing) use ($requestedStart, $requestedEnd) {

                $existingStart = Carbon::parse(
                    $existing->appointment_date->format('Y-m-d') . ' ' . $existing->appointment_time
                );

                $existingEnd = $existingStart->copy()->addMinutes(
                    $existing->service->duration
                );

                return $existingStart->lt($requestedEnd)
                    && $existingEnd->gt($requestedStart);

            })->count();

            if ($taken >= Appointment::BAYS) {
                throw ValidationException::withMessages([
                    'appointment_time' => 'That time slot is fully booked or overlaps with existing appointments. Please choose another one.',
                ]);
            }

            $notes = isset($data['notes']) && trim($data['notes']) !== ''
                ? trim($data['notes'])
                : null;

            $appointment = $request->user()->appointments()->create([
                'service_id' => $data['service_id'],
                'appointment_date' => $data['appointment_date'],
                'appointment_time' => $time,
                'notes' => $notes,
            ]);

            $appointment->payment()->create([
                'amount' => $appointment->service()->value('price'),
                'payment_method' => $data['payment_method'],
                'payment_status' => 'unpaid',
            ]);

            return $appointment;
        });

        return response()->json(
            $appointment->fresh(['service', 'payment']),
            201
        );
    }

    // View a specific appointment
    public function show(Request $request, Appointment $appointment)
    {
        $this->ensureOwner($request, $appointment);

        return $appointment->load(['service', 'payment']);
    }

    // Cancel appointment
    public function cancel(Request $request, Appointment $appointment)
    {
        $this->ensureOwner($request, $appointment);

        $data = $request->validate([
            'cancellation_reason' => ['required', 'string', 'max:255'],
        ]);

        if (! $appointment->canBeCancelled()) {
            throw ValidationException::withMessages([
                'status' => 'This appointment can no longer be cancelled online. Appointments can be cancelled up to 2 hours before they start.',
            ]);
        }

        $appointment->update([
            'status' => Appointment::STATUS_CANCELLED,
            'cancellation_reason' => $data['cancellation_reason'],
        ]);

        return $appointment->load(['service', 'payment']);
    }

    // Ensure customers can only access their own appointments
    private function ensureOwner(Request $request, Appointment $appointment): void
    {
        abort_if(
            (int) $appointment->user_id !== (int) $request->user()->user_id,
            403,
            'This appointment does not belong to you.'
        );
    }
}