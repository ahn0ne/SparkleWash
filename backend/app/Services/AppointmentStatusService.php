<?php

namespace App\Services;

use App\Models\Appointment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AppointmentStatusService
{
    /**
     * Transition an appointment to a new status inside a row-locked transaction.
     */
    public function transition(
        Appointment $appointment,
        string $targetStatus,
        ?string $cancellationReason = null,
        bool $requireCancellationReason = false
    ): Appointment {
        return DB::transaction(function () use (
            $appointment,
            $targetStatus,
            $cancellationReason,
            $requireCancellationReason
        ) {
            $locked = Appointment::whereKey($appointment->appointment_id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($locked->status, Appointment::TERMINAL_STATUSES, true)) {
                throw ValidationException::withMessages([
                    'status' => 'Completed or cancelled appointments can no longer be changed.',
                ]);
            }

            if (! $locked->canTransitionTo($targetStatus)) {
                $allowed = Appointment::ALLOWED_TRANSITIONS[$locked->status] ?? [];
                $allowedLabel = empty($allowed) ? 'none' : implode(', ', $allowed);

                throw ValidationException::withMessages([
                    'status' => "Cannot transition appointment from '{$locked->status}' to '{$targetStatus}'. Allowed next statuses: {$allowedLabel}.",
                ]);
            }

            if ($targetStatus === Appointment::STATUS_CANCELLED) {
                $reason = $cancellationReason !== null ? trim($cancellationReason) : null;

                if ($requireCancellationReason && ($reason === null || $reason === '')) {
                    throw ValidationException::withMessages([
                        'cancellation_reason' => 'A cancellation reason is required.',
                    ]);
                }

                $locked->cancellation_reason = ($reason !== null && $reason !== '') ? $reason : null;
            }

            $locked->status = $targetStatus;
            $locked->save();

            return $locked->fresh([
                'user:user_id,full_name,email,phone',
                'service',
                'payment',
            ]);
        });
    }
}
