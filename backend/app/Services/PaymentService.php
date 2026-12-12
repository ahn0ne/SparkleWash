<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PaymentService
{
    /**
     * Explicitly mark a non-cancelled appointment's payment as paid inside a row-locked transaction.
     */
    public function markAsPaid(Appointment $appointment, ?string $requestedMethod = null): Appointment
    {
        return DB::transaction(function () use ($appointment, $requestedMethod) {
            $lockedAppointment = Appointment::with('service')
                ->whereKey($appointment->appointment_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedAppointment->status === Appointment::STATUS_CANCELLED) {
                throw ValidationException::withMessages([
                    'status' => 'Cancelled appointments cannot be marked as paid.',
                ]);
            }

            $payment = Payment::where('appointment_id', $lockedAppointment->appointment_id)
                ->lockForUpdate()
                ->first();

            if ($payment && $payment->isPaid()) {
                throw ValidationException::withMessages([
                    'payment_status' => 'This appointment has already been paid.',
                ]);
            }

            $resolvedMethod = $this->resolvePaymentMethod($payment, $requestedMethod);

            if ($payment) {
                $payment->payment_method = $resolvedMethod;
                $payment->payment_status = Payment::STATUS_PAID;
                $payment->save();
            } else {
                if (! $lockedAppointment->service || $lockedAppointment->service->price === null) {
                    throw ValidationException::withMessages([
                        'service' => 'Cannot create payment because the appointment service record is missing.',
                    ]);
                }

                Payment::create([
                    'appointment_id' => $lockedAppointment->appointment_id,
                    'amount' => $lockedAppointment->service->price,
                    'payment_method' => $resolvedMethod,
                    'payment_status' => Payment::STATUS_PAID,
                ]);
            }

            return $lockedAppointment->fresh([
                'user:user_id,full_name,email,phone',
                'service',
                'payment',
            ]);
        });
    }

    private function resolvePaymentMethod(?Payment $payment, ?string $requestedMethod): string
    {
        $requested = $requestedMethod !== null ? trim($requestedMethod) : null;
        if ($requested === '') {
            $requested = null;
        }

        if ($requested !== null && ! in_array($requested, Payment::VALID_METHODS, true)) {
            throw ValidationException::withMessages([
                'payment_method' => 'Payment method must be cash or gcash.',
            ]);
        }

        $existingMethod = $payment?->payment_method;
        $hasValidExisting = $existingMethod !== null
            && in_array($existingMethod, Payment::VALID_METHODS, true);

        if ($hasValidExisting) {
            if ($requested !== null && $requested !== $existingMethod) {
                throw ValidationException::withMessages([
                    'payment_method' => "Payment method is already set to {$existingMethod} and cannot be changed.",
                ]);
            }

            return $existingMethod;
        }

        if ($requested === null) {
            throw ValidationException::withMessages([
                'payment_method' => 'A valid payment method (cash or gcash) is required.',
            ]);
        }

        return $requested;
    }
}
