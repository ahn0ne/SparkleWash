<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Payment;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAndCustomerRegressionTest extends TestCase
{
    use DatabaseTransactions;

    private function createUser(string $role, string $email): User
    {
        return User::create([
            'first_name' => ucfirst($role),
            'middle_name' => null,
            'last_name' => 'Reg',
            'full_name' => ucfirst($role) . ' Reg',
            'email' => $email,
            'phone' => '09170000010',
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
    }

    public function test_customer_booking_listing_viewing_and_cancelling_workflow_remains_intact(): void
    {
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.reg1@example.com');
        $otherCustomer = $this->createUser(User::ROLE_CUSTOMER, 'cust.reg2@example.com');

        $service = Service::create([
            'service_name' => 'Customer Regression Wash',
            'description' => 'Standard wash',
            'price' => 220.00,
            'duration' => 30,
            'is_active' => true,
        ]);

        $date = now()->addDays(2)->format('Y-m-d');

        Sanctum::actingAs($customer);

        $this->getJson("/api/availability?date={$date}")
            ->assertStatus(200)
            ->assertJsonFragment(['time' => '08:00', 'available' => true, 'remaining' => 3]);

        $createResponse = $this->postJson('/api/appointments', [
            'service_id' => $service->service_id,
            'appointment_date' => $date,
            'appointment_time' => '08:00',
            'payment_method' => Payment::METHOD_CASH,
            'notes' => 'Regression booking',
        ])->assertStatus(201)
            ->assertJsonPath('status', Appointment::STATUS_PENDING)
            ->assertJsonPath('payment.payment_status', Payment::STATUS_UNPAID);

        $appointmentId = $createResponse->json('appointment_id');

        $this->getJson('/api/appointments')
            ->assertStatus(200)
            ->assertJsonCount(1);

        $this->getJson("/api/appointments/{$appointmentId}")
            ->assertStatus(200)
            ->assertJsonPath('appointment_id', $appointmentId);

        // Other customer cannot view
        Sanctum::actingAs($otherCustomer);
        $this->getJson("/api/appointments/{$appointmentId}")->assertStatus(403);

        // Owner can cancel > 2 hours before start
        Sanctum::actingAs($customer);
        $this->patchJson("/api/appointments/{$appointmentId}/cancel", [
            'cancellation_reason' => 'Change of plans',
        ])->assertStatus(200)
            ->assertJsonPath('status', Appointment::STATUS_CANCELLED)
            ->assertJsonPath('cancellation_reason', 'Change of plans');
    }

    public function test_admin_can_confirm_complete_mark_paid_and_access_dashboard_services_and_customers(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin.reg@example.com');
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.adminreg@example.com');
        $service = Service::create([
            'service_name' => 'Admin Regression Wash',
            'description' => 'Full wash',
            'price' => 300.00,
            'duration' => 30,
            'is_active' => true,
        ]);

        $appointment = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '14:00:00',
            'status' => Appointment::STATUS_PENDING,
        ]);
        Payment::create([
            'appointment_id' => $appointment->appointment_id,
            'amount' => 300.00,
            'payment_method' => Payment::METHOD_GCASH,
            'payment_status' => Payment::STATUS_UNPAID,
        ]);

        Sanctum::actingAs($admin);

        // Admin confirms pending -> confirmed
        $this->patchJson("/api/admin/appointments/{$appointment->appointment_id}/status", [
            'status' => Appointment::STATUS_CONFIRMED,
        ])->assertStatus(200)
            ->assertJsonPath('status', Appointment::STATUS_CONFIRMED);

        // Admin marks paid
        $this->postJson("/api/admin/appointments/{$appointment->appointment_id}/pay")
            ->assertStatus(200)
            ->assertJsonPath('payment.payment_status', Payment::STATUS_PAID);

        // Dashboard, reports, services, customers remain operational
        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonStructure(['total_appointments', 'total_customers', 'total_services', 'revenue', 'recent']);

        $this->getJson('/api/admin/reports')->assertStatus(200);
        $this->getJson('/api/admin/services')->assertStatus(200);
        $this->getJson('/api/admin/customers')->assertStatus(200);
    }
}
