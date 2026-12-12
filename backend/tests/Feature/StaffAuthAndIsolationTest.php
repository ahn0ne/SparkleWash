<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StaffAuthAndIsolationTest extends TestCase
{
    use DatabaseTransactions;

    private function createUser(string $role, string $email): User
    {
        return User::create([
            'first_name' => ucfirst($role),
            'middle_name' => null,
            'last_name' => 'Tester',
            'full_name' => ucfirst($role) . ' Tester',
            'email' => $email,
            'phone' => '09170000001',
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
    }

    public function test_unauthenticated_requests_to_protected_routes_return_401(): void
    {
        $this->getJson('/api/staff/appointments')->assertStatus(401);
        $this->getJson('/api/staff/services')->assertStatus(401);
        $this->getJson('/api/admin/dashboard')->assertStatus(401);
        $this->getJson('/api/appointments')->assertStatus(401);
        $this->getJson('/api/me')->assertStatus(401);
        $this->putJson('/api/profile', [])->assertStatus(401);
    }

    public function test_staff_can_login_view_me_update_profile_without_changing_role_and_logout(): void
    {
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.auth@example.com');

        $loginResponse = $this->postJson('/api/login', [
            'email' => 'staff.auth@example.com',
            'password' => 'password123',
        ]);

        $loginResponse->assertStatus(200)
            ->assertJsonPath('user.user_id', $staff->user_id)
            ->assertJsonPath('user.role', User::ROLE_STAFF)
            ->assertJsonStructure(['user', 'token']);

        $token = $loginResponse->json('token');

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertStatus(200)
            ->assertJsonPath('user_id', $staff->user_id)
            ->assertJsonPath('role', User::ROLE_STAFF);

        $this->withToken($token)
            ->putJson('/api/profile', [
                'first_name' => 'Updated',
                'middle_name' => 'M',
                'last_name' => 'Staff',
                'email' => 'staff.updated@example.com',
                'phone' => '09171234567',
                'role' => User::ROLE_ADMIN,
            ])
            ->assertStatus(200)
            ->assertJsonPath('full_name', 'Updated M Staff')
            ->assertJsonPath('email', 'staff.updated@example.com')
            ->assertJsonPath('role', User::ROLE_STAFF);

        $this->assertSame(User::ROLE_STAFF, $staff->fresh()->role);

        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertStatus(200)
            ->assertJson(['message' => 'Logged out.']);
    }

    public function test_register_always_assigns_customer_role_even_if_staff_or_admin_is_requested(): void
    {
        $response = $this->postJson('/api/register', [
            'first_name' => 'Self',
            'last_name' => 'Registrant',
            'email' => 'self.reg@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => User::ROLE_STAFF,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('user.role', User::ROLE_CUSTOMER)
            ->assertJsonPath('user.full_name', 'Self Registrant')
            ->assertJsonPath('user.middle_name', null);

        $this->assertDatabaseHas('users', [
            'email' => 'self.reg@example.com',
            'role' => User::ROLE_CUSTOMER,
        ]);

        $withMiddleResponse = $this->postJson('/api/register', [
            'first_name' => 'Second',
            'middle_name' => 'M',
            'last_name' => 'Registrant',
            'email' => 'second.reg@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => User::ROLE_ADMIN,
        ]);

        $withMiddleResponse->assertStatus(201)
            ->assertJsonPath('user.role', User::ROLE_CUSTOMER)
            ->assertJsonPath('user.full_name', 'Second M Registrant')
            ->assertJsonPath('user.middle_name', 'M');

        $this->assertDatabaseHas('users', [
            'email' => 'second.reg@example.com',
            'role' => User::ROLE_CUSTOMER,
        ]);
    }

    public function test_staff_cannot_access_admin_or_customer_only_endpoints(): void
    {
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.iso@example.com');
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.iso@example.com');
        $service = Service::create([
            'service_name' => 'Isolation Wash',
            'description' => 'Basic wash',
            'price' => 250.00,
            'duration' => 30,
            'is_active' => true,
        ]);
        $appointment = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '09:00:00',
            'status' => Appointment::STATUS_PENDING,
        ]);

        Sanctum::actingAs($staff);

        // Admin-only endpoints
        $this->getJson('/api/admin/dashboard')->assertStatus(403);
        $this->getJson('/api/admin/reports')->assertStatus(403);
        $this->getJson('/api/admin/appointments')->assertStatus(403);
        $this->patchJson("/api/admin/appointments/{$appointment->appointment_id}/status", [
            'status' => Appointment::STATUS_CONFIRMED,
        ])->assertStatus(403);
        $this->postJson("/api/admin/appointments/{$appointment->appointment_id}/pay")->assertStatus(403);
        $this->getJson('/api/admin/services')->assertStatus(403);
        $this->postJson('/api/admin/services', [])->assertStatus(403);
        $this->getJson('/api/admin/customers')->assertStatus(403);

        // Customer-only endpoints
        $this->getJson('/api/availability?date=' . now()->addDay()->format('Y-m-d'))->assertStatus(403);
        $this->getJson('/api/appointments')->assertStatus(403);
        $this->postJson('/api/appointments', [])->assertStatus(403);
        $this->getJson("/api/appointments/{$appointment->appointment_id}")->assertStatus(403);
        $this->patchJson("/api/appointments/{$appointment->appointment_id}/cancel", [
            'cancellation_reason' => 'Test',
        ])->assertStatus(403);
    }

    public function test_customer_and_admin_cannot_access_staff_endpoints(): void
    {
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.blocked@example.com');
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin.blocked@example.com');
        $service = Service::create([
            'service_name' => 'Staff Endpoint Guard Wash',
            'description' => 'Basic wash',
            'price' => 300.00,
            'duration' => 30,
            'is_active' => true,
        ]);
        $appointment = Appointment::create([
            'user_id' => $customer->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '10:00:00',
            'status' => Appointment::STATUS_CONFIRMED,
        ]);

        foreach ([$customer, $admin] as $user) {
            Sanctum::actingAs($user);

            $this->getJson('/api/staff/appointments')->assertStatus(403);
            $this->getJson("/api/staff/appointments/{$appointment->appointment_id}")->assertStatus(403);
            $this->patchJson("/api/staff/appointments/{$appointment->appointment_id}/status", [
                'status' => Appointment::STATUS_IN_PROGRESS,
            ])->assertStatus(403);
            $this->patchJson("/api/staff/appointments/{$appointment->appointment_id}/cancel", [
                'cancellation_reason' => 'Not allowed',
            ])->assertStatus(403);
            $this->postJson("/api/staff/appointments/{$appointment->appointment_id}/pay", [
                'payment_method' => 'cash',
            ])->assertStatus(403);
            $this->getJson('/api/staff/services')->assertStatus(403);
        }
    }
}
