<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Payment;
use App\Models\Service;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index()
    {
        return [
            'total_appointments' => Appointment::count(),

            'total_customers' => User::where('role', 'customer')->count(),

            'total_services' => Service::count(),

            'pending' => Appointment::where('status', Appointment::STATUS_PENDING)->count(),

            'confirmed' => Appointment::where('status', Appointment::STATUS_CONFIRMED)->count(),

            'in_progress' => Appointment::where('status', Appointment::STATUS_IN_PROGRESS)->count(),

            'completed' => Appointment::where('status', Appointment::STATUS_COMPLETED)->count(),

            'cancelled' => Appointment::where('status', Appointment::STATUS_CANCELLED)->count(),

            'revenue' => (float) Payment::where('payment_status', 'paid')
                ->sum('amount'),

            'recent' => Appointment::with([
                'user:user_id,full_name,email',
                'service',
            ])
                ->orderByDesc('appointment_date')
                ->orderByDesc('appointment_time')
                ->limit(5)
                ->get(),
        ];
    }

    public function reports()
    {
        $byStatus = Appointment::select(
            'status',
            DB::raw('COUNT(*) as total')
        )
            ->groupBy('status')
            ->pluck('total', 'status');

        $revenueByService = DB::table('payments')
            ->join(
                'appointments',
                'payments.appointment_id',
                '=',
                'appointments.appointment_id'
            )
            ->join(
                'services',
                'appointments.service_id',
                '=',
                'services.service_id'
            )
            ->where('payments.payment_status', 'paid')
            ->groupBy('services.service_id', 'services.service_name')
            ->select(
                'services.service_name',
                DB::raw('COUNT(*) as bookings'),
                DB::raw('SUM(payments.amount) as revenue')
            )
            ->orderByDesc('revenue')
            ->get();

        // Appointments from 7 days ago to 7 days ahead
        $rows = Appointment::whereBetween(
            'appointment_date',
            [today()->subDays(7), today()->addDays(7)]
        )
            ->select(
                'appointment_date',
                DB::raw('COUNT(*) as total')
            )
            ->groupBy('appointment_date')
            ->get()
            ->mapWithKeys(fn ($r) => [
                $r->appointment_date->format('Y-m-d') => (int) $r->total,
            ]);

        $byDay = [];

        for ($i = -7; $i <= 7; $i++) {
            $day = today()->addDays($i)->format('Y-m-d');

            $byDay[] = [
                'date' => $day,
                'total' => $rows[$day] ?? 0,
            ];
        }

        return [
            'by_status' => [
                'pending' => (int) ($byStatus[Appointment::STATUS_PENDING] ?? 0),
                'confirmed' => (int) ($byStatus[Appointment::STATUS_CONFIRMED] ?? 0),
                'in_progress' => (int) ($byStatus[Appointment::STATUS_IN_PROGRESS] ?? 0),
                'completed' => (int) ($byStatus[Appointment::STATUS_COMPLETED] ?? 0),
                'cancelled' => (int) ($byStatus[Appointment::STATUS_CANCELLED] ?? 0),
            ],

            'total_revenue' => (float) Payment::where(
                'payment_status',
                'paid'
            )->sum('amount'),

            'revenue_by_service' => $revenueByService,

            'by_day' => $byDay,
        ];
    }
}