<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Appointment extends Model
{
    public const STATUS_PENDING = 'pending';
    public const STATUS_CONFIRMED = 'confirmed';
    public const STATUS_IN_PROGRESS = 'in_progress';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_CANCELLED = 'cancelled';

    public const ACTIVE_STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_CONFIRMED,
        self::STATUS_IN_PROGRESS,
    ];

    public const TERMINAL_STATUSES = [
        self::STATUS_COMPLETED,
        self::STATUS_CANCELLED,
    ];

    public const ALLOWED_TRANSITIONS = [
        self::STATUS_PENDING => [
            self::STATUS_CONFIRMED,
            self::STATUS_CANCELLED,
        ],
        self::STATUS_CONFIRMED => [
            self::STATUS_IN_PROGRESS,
            self::STATUS_CANCELLED,
        ],
        self::STATUS_IN_PROGRESS => [
            self::STATUS_COMPLETED,
        ],
        self::STATUS_COMPLETED => [],
        self::STATUS_CANCELLED => [],
    ];

    // Available booking times
    public const SLOTS = [
        '08:00',
        '09:00',
        '10:00',
        '11:00',
        '13:00',
        '14:00',
        '15:00',
        '16:00',
    ];

    // Maximum appointments per time slot
    public const BAYS = 3;

    protected $table = 'appointments';

    protected $primaryKey = 'appointment_id';

    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'service_id',
        'appointment_date',
        'appointment_time',
        'status',
        'notes',
        'cancellation_reason',
    ];

    protected function casts(): array
    {
        return [
            'appointment_date' => 'date:Y-m-d',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'service_id', 'service_id');
    }

    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class, 'appointment_id', 'appointment_id');
    }

    public function canTransitionTo(string $targetStatus): bool
    {
        $allowed = self::ALLOWED_TRANSITIONS[$this->status] ?? [];

        return in_array($targetStatus, $allowed, true);
    }

    // Check if appointment can still be cancelled
    public function canBeCancelled(): bool
    {
        $appointmentDateTime = \Illuminate\Support\Carbon::parse(
            $this->appointment_date->format('Y-m-d') . ' ' . $this->appointment_time
        );

        return in_array($this->status, [
            self::STATUS_PENDING,
            self::STATUS_CONFIRMED,
        ], true) && now()->addHours(2)->lt($appointmentDateTime);
    }


    // Calculate available booking slots, including overlapping appointments
    public static function slotsFor(string $date): array
    {
        $appointments = self::with('service')
            ->whereDate('appointment_date', $date)
            ->whereIn('status', self::ACTIVE_STATUSES)
            ->get();

        return collect(self::SLOTS)->map(function ($slot) use ($appointments, $date) {
            $slotStart = \Illuminate\Support\Carbon::parse(
                $date . ' ' . $slot
            );

            $taken = $appointments->filter(function ($appointment) use ($slotStart, $date) {
                $appointmentStart = \Illuminate\Support\Carbon::parse(
                    $date . ' ' . $appointment->appointment_time
                );

                $duration = $appointment->service->duration ?? 0;

                $appointmentEnd = $appointmentStart->copy()->addMinutes($duration);

                return $appointmentStart->lte($slotStart)
                    && $appointmentEnd->gt($slotStart);
            })->count();

            $remaining = max(0, self::BAYS - $taken);

            return [
                'time' => $slot,
                'available' => $remaining > 0,
                'remaining' => $remaining,
            ];
        })->values()->all();
    }
}