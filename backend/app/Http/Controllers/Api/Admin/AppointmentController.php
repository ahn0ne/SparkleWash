<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Payment;
use App\Services\AppointmentStatusService;
use App\Services\PaymentService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AppointmentController extends Controller
{
    // View all appointments
    public function index(Request $request)
    {
        $query = Appointment::with([
            'user:user_id,full_name,email,phone',
            'service',
            'payment',
        ]);

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($date = $request->query('date')) {
            $query->whereDate('appointment_date', $date);
        }

        if ($term = $request->query('q')) {
            $query->whereHas('user', function ($u) use ($term) {
                $u->where('full_name', 'like', "%{$term}%")
                    ->orWhere('email', 'like', "%{$term}%");
            });
        }

        return $query->orderByDesc('appointment_date')
            ->orderByDesc('appointment_time')
            ->limit(500)
            ->get();
    }

    // Update appointment status
    public function updateStatus(
        Request $request,
        Appointment $appointment,
        AppointmentStatusService $statusService
    ) {
        $data = $request->validate([
            'status' => [
                'required',
                Rule::in([
                    Appointment::STATUS_PENDING,
                    Appointment::STATUS_CONFIRMED,
                    Appointment::STATUS_IN_PROGRESS,
                    Appointment::STATUS_COMPLETED,
                    Appointment::STATUS_CANCELLED,
                ]),
            ],
            'cancellation_reason' => ['nullable', 'string', 'max:255'],
        ]);

        return $statusService->transition(
            $appointment,
            $data['status'],
            $data['cancellation_reason'] ?? null,
            false
        );
    }

    // Explicitly mark appointment payment as paid
    public function markPaid(
        Request $request,
        Appointment $appointment,
        PaymentService $paymentService
    ) {
        $data = $request->validate([
            'payment_method' => [
                'nullable',
                'string',
                Rule::in(Payment::VALID_METHODS),
            ],
        ]);

        return $paymentService->markAsPaid(
            $appointment,
            $data['payment_method'] ?? null
        );
    }
}