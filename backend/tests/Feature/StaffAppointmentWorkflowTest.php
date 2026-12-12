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

class StaffAppointmentWorkflowTest extends TestCase
{
    use DatabaseTransactions;

    private function createUser(string $role, string $email, string $name = 'Test User', string $phone = '09170000001'): User
    {
        return User::create([
            'first_name' => $name,
            'middle_name' => null,
            'last_name' => 'Account',
            'full_name' => $name . ' Account',
            'email' => $email,
            'phone' => $phone,
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
    }

    public function test_staff_can_list_filter_and_view_appointment_details(): void
    {
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.list@example.com', 'Staff');
        $custA = $this->createUser(User::ROLE_CUSTOMER, 'alice.filter@example.com', 'Alice', '09171112222');
        $custB = $this->createUser(User::ROLE_CUSTOMER, 'bob.filter@example.com', 'Bob', '09173334444');

        $service = Service::create([
            'service_name' => 'Full Detail',
            'description' => 'Interior + Exterior',
            'price' => 500.00,
            'duration' => 60,
            'is_active' => true,
        ]);

        $dateA = now()->addDays(2)->format('Y-m-d');
        $dateB = now()->addDays(3)->format('Y-m-d');

        $apptA = Appointment::create([
            'user_id' => $custA->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => $dateA,
            'appointment_time' => '09:00:00',
            'status' => Appointment::STATUS_CONFIRMED,
        ]);
        Payment::create([
            'appointment_id' => $apptA->appointment_id,
            'amount' => 500.00,
            'payment_method' => Payment::METHOD_CASH,
            'payment_status' => Payment::STATUS_UNPAID,
        ]);

        $apptB = Appointment::create([
            'user_id' => $custB->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => $dateB,
            'appointment_time' => '10:00:00',
            'status' => Appointment::STATUS_PENDING,
        ]);

        Sanctum::actingAs($staff);

        $this->getJson('/api/staff/appointments')
            ->assertStatus(200)
            ->assertJsonCount(2);

        $this->getJson('/api/staff/appointments?status=confirmed')
            ->assertStatus(200)
            ->assertJsonCount(1)
            ->assertJsonPath('0.appointment_id', $apptA->appointment_id);

        $this->getJson("/api/staff/appointments?date={$dateB}")
            ->assertStatus(200)
            ->assertJsonCount(1)
            ->assertJsonPath('0.appointment_id', $apptB->appointment_id);

        $this->getJson('/api/staff/appointments?q=09171112222')
            ->assertStatus(200)
            ->assertJsonCount(1)
            ->assertJsonPath('0.appointment_id', $apptA->appointment_id);

        $this->getJson("/api/staff/appointments/{$apptA->appointment_id}")
            ->assertStatus(200)
            ->assertJsonPath('appointment_id', $apptA->appointment_id)
            ->assertJsonPath('user.email', 'alice.filter@example.com')
            ->assertJsonPath('service.service_name', 'Full Detail')
            ->assertJsonPath('payment.payment_status', Payment::STATUS_UNPAID);
    }

    public function test_staff_services_endpoint_is_read_only_and_returns_only_active_services(): void
    {
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.services@example.com', 'Staff');

        $active = Service::create([
            'service_name' => 'Active Wash',
            'description' => 'Active',
            'price' => 200.00,
            'duration' => 30,
            'is_active' => true,
        ]);
        $inactive = Service::create([
            'service_name' => 'Inactive Wash',
            'description' => 'Inactive',
            'price' => 999.00,
            'duration' => 30,
            'is_active' => false,
        ]);

        Sanctum::actingAs($staff);

        $response = $this->getJson('/api/staff/services')->assertStatus(200);
        $ids = collect($response->json())->pluck('service_id')->all();

        $this->assertContains($active->service_id, $ids);
        $this->assertNotContains($inactive->service_id, $ids);
    }

    public function test_staff_cannot_confirm_pending_appointment_and_can_transition_confirmed_to_in_progress_to_completed_without_auto_paying(): void
    {
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.trans@example.com', 'Staff');
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.trans@example.com', 'Customer');
        $service = Service::create([
            'service_name' => 'Express Wash',
            'description' => 'Quick wash',
            'price' => 180.00,
            'duration' => 30,
            'is_active' => true,
        ]);

        $pending = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '09:00:00',
            'status' => Appointment::STATUS_PENDING,
        ]);

        $confirmed = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '10:00:00',
            'status' => Appointment::STATUS_CONFIRMED,
        ]);
        Payment::create([
            'appointment_id' => $confirmed->appointment_id,
            'amount' => 180.00,
            'payment_method' => Payment::METHOD_CASH,
            'payment_status' => Payment::STATUS_UNPAID,
        ]);

        Sanctum::actingAs($staff);

        // Staff cannot confirm pending appointments
        $this->patchJson("/api/staff/appointments/{$pending->appointment_id}/status", [
            'status' => Appointment::STATUS_CONFIRMED,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['status']);

        // Staff cannot skip confirmed -> completed
        $this->patchJson("/api/staff/appointments/{$confirmed->appointment_id}/status", [
            'status' => Appointment::STATUS_COMPLETED,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['status']);

        // confirmed -> in_progress
        $this->patchJson("/api/staff/appointments/{$confirmed->appointment_id}/status", [
            'status' => Appointment::STATUS_IN_PROGRESS,
        ])->assertStatus(200)
            ->assertJsonPath('status', Appointment::STATUS_IN_PROGRESS);

        // in_progress -> completed (must NOT auto-mark payment as paid)
        $this->patchJson("/api/staff/appointments/{$confirmed->appointment_id}/status", [
            'status' => Appointment::STATUS_COMPLETED,
        ])->assertStatus(200)
            ->assertJsonPath('status', Appointment::STATUS_COMPLETED)
            ->assertJsonPath('payment.payment_status', Payment::STATUS_UNPAID);

        $this->assertSame(Payment::STATUS_UNPAID, $confirmed->payment()->first()->payment_status);

        // Terminal status cannot transition further
        $this->patchJson("/api/staff/appointments/{$confirmed->appointment_id}/status", [
            'status' => Appointment::STATUS_IN_PROGRESS,
        ])->assertStatus(422);
    }

    public function test_staff_cancellation_rules_for_all_statuses_and_reason_validation(): void
    {
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.cancel@example.com', 'Staff');
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.cancel@example.com', 'Customer');
        $service = Service::create([
            'service_name' => 'Cancel Test Wash',
            'description' => 'Wash',
            'price' => 200.00,
            'duration' => 30,
            'is_active' => true,
        ]);

        $pending = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '08:00:00',
            'status' => Appointment::STATUS_PENDING,
        ]);
        $confirmed = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '09:00:00',
            'status' => Appointment::STATUS_CONFIRMED,
        ]);
        $inProgress = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '10:00:00',
            'status' => Appointment::STATUS_IN_PROGRESS,
        ]);
        $completed = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '11:00:00',
            'status' => Appointment::STATUS_COMPLETED,
        ]);

        Sanctum::actingAs($staff);

        // Missing or whitespace-only cancellation_reason must fail
        $this->patchJson("/api/staff/appointments/{$pending->appointment_id}/cancel", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['cancellation_reason']);

        $this->patchJson("/api/staff/appointments/{$pending->appointment_id}/cancel", [
            'cancellation_reason' => '   ',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['cancellation_reason']);

        // Cancelling pending with valid reason succeeds
        $this->patchJson("/api/staff/appointments/{$pending->appointment_id}/cancel", [
            'cancellation_reason' => 'Customer requested reschedule',
        ])->assertStatus(200)
            ->assertJsonPath('status', Appointment::STATUS_CANCELLED)
            ->assertJsonPath('cancellation_reason', 'Customer requested reschedule');

        // Cancelling confirmed via status endpoint also requires reason and succeeds when provided
        $this->patchJson("/api/staff/appointments/{$confirmed->appointment_id}/status", [
            'status' => Appointment::STATUS_CANCELLED,
            'cancellation_reason' => '',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['cancellation_reason']);

        $this->patchJson("/api/staff/appointments/{$confirmed->appointment_id}/cancel", [
            'cancellation_reason' => 'Bay maintenance',
        ])->assertStatus(200)
            ->assertJsonPath('status', Appointment::STATUS_CANCELLED)
            ->assertJsonPath('cancellation_reason', 'Bay maintenance');

        // Cannot cancel in_progress, completed, or already cancelled appointments
        foreach ([$inProgress, $completed, $pending] as $blocked) {
            $this->patchJson("/api/staff/appointments/{$blocked->appointment_id}/cancel", [
                'cancellation_reason' => 'Attempt blocked',
            ])->assertStatus(422);
        }
    }
}
