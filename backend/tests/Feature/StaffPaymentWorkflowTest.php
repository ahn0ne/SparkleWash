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

class StaffPaymentWorkflowTest extends TestCase
{
    use DatabaseTransactions;

    private function createUser(string $role, string $email): User
    {
        return User::create([
            'first_name' => ucfirst($role),
            'middle_name' => null,
            'last_name' => 'Pay',
            'full_name' => ucfirst($role) . ' Pay',
            'email' => $email,
            'phone' => '09170000009',
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
    }

    private function createService(float $price = 350.00): Service
    {
        return Service::create([
            'service_name' => 'Payment Test Wash',
            'description' => 'Wash',
            'price' => $price,
            'duration' => 30,
            'is_active' => true,
        ]);
    }

    public function test_staff_mark_paid_preserves_existing_valid_method_and_ignores_amount(): void
    {
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.pay1@example.com');
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.pay1@example.com');
        $service = $this->createService(350.00);

        $appointment = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '09:00:00',
            'status' => Appointment::STATUS_COMPLETED,
        ]);
        Payment::create([
            'appointment_id' => $appointment->appointment_id,
            'amount' => 350.00,
            'payment_method' => Payment::METHOD_GCASH,
            'payment_status' => Payment::STATUS_UNPAID,
        ]);

        Sanctum::actingAs($staff);

        // Attempting to change existing valid method must fail
        $this->postJson("/api/staff/appointments/{$appointment->appointment_id}/pay", [
            'payment_method' => Payment::METHOD_CASH,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['payment_method']);

        // Omitting payment_method preserves existing valid method and ignores tampered amount
        $this->postJson("/api/staff/appointments/{$appointment->appointment_id}/pay", [
            'amount' => 1.00,
        ])->assertStatus(200)
            ->assertJsonPath('payment.payment_status', Payment::STATUS_PAID)
            ->assertJsonPath('payment.payment_method', Payment::METHOD_GCASH)
            ->assertJsonPath('payment.amount', '350.00');

        // Re-paying an already paid appointment must fail
        $this->postJson("/api/staff/appointments/{$appointment->appointment_id}/pay")
            ->assertStatus(422)
            ->assertJsonValidationErrors(['payment_status']);
    }

    public function test_staff_mark_paid_requires_explicit_cash_or_gcash_when_missing_or_invalid(): void
    {
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.pay2@example.com');
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.pay2@example.com');
        $service = $this->createService(400.00);

        $withoutPayment = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '10:00:00',
            'status' => Appointment::STATUS_IN_PROGRESS,
        ]);

        $withInvalidMethod = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '11:00:00',
            'status' => Appointment::STATUS_IN_PROGRESS,
        ]);
        Payment::create([
            'appointment_id' => $withInvalidMethod->appointment_id,
            'amount' => 400.00,
            'payment_method' => 'card',
            'payment_status' => Payment::STATUS_UNPAID,
        ]);

        Sanctum::actingAs($staff);

        // Missing method when no payment row exists must fail
        $this->postJson("/api/staff/appointments/{$withoutPayment->appointment_id}/pay")
            ->assertStatus(422)
            ->assertJsonValidationErrors(['payment_method']);

        // Invalid method must fail
        $this->postJson("/api/staff/appointments/{$withoutPayment->appointment_id}/pay", [
            'payment_method' => 'card',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['payment_method']);

        // Explicit cash succeeds and creates payment row using service price
        $this->postJson("/api/staff/appointments/{$withoutPayment->appointment_id}/pay", [
            'payment_method' => Payment::METHOD_CASH,
        ])->assertStatus(200)
            ->assertJsonPath('payment.payment_status', Payment::STATUS_PAID)
            ->assertJsonPath('payment.payment_method', Payment::METHOD_CASH)
            ->assertJsonPath('payment.amount', '400.00');

        // Missing method when existing payment has invalid method must fail
        $this->postJson("/api/staff/appointments/{$withInvalidMethod->appointment_id}/pay")
            ->assertStatus(422)
            ->assertJsonValidationErrors(['payment_method']);

        // Explicit gcash replaces invalid method and marks paid
        $this->postJson("/api/staff/appointments/{$withInvalidMethod->appointment_id}/pay", [
            'payment_method' => Payment::METHOD_GCASH,
        ])->assertStatus(200)
            ->assertJsonPath('payment.payment_status', Payment::STATUS_PAID)
            ->assertJsonPath('payment.payment_method', Payment::METHOD_GCASH);
    }

    public function test_staff_cannot_mark_cancelled_appointment_as_paid(): void
    {
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.pay3@example.com');
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.pay3@example.com');
        $service = $this->createService(250.00);

        $cancelled = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '13:00:00',
            'status' => Appointment::STATUS_CANCELLED,
            'cancellation_reason' => 'No show',
        ]);
        Payment::create([
            'appointment_id' => $cancelled->appointment_id,
            'amount' => 250.00,
            'payment_method' => Payment::METHOD_CASH,
            'payment_status' => Payment::STATUS_UNPAID,
        ]);

        Sanctum::actingAs($staff);

        $this->postJson("/api/staff/appointments/{$cancelled->appointment_id}/pay")
            ->assertStatus(422)
            ->assertJsonValidationErrors(['status']);

        $this->assertSame(Payment::STATUS_UNPAID, $cancelled->payment()->first()->payment_status);
    }
}
