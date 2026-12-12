<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminStaffManagementTest extends TestCase
{
    use DatabaseTransactions;

    private function createUser(
        string $role,
        string $email,
        string $firstName = 'Test',
        ?string $middleName = null,
        string $lastName = 'User',
        string $phone = '09170000001'
    ): User {
        $fullName = implode(' ', array_filter(
            [$firstName, $middleName, $lastName],
            fn ($v) => $v !== null && $v !== ''
        ));

        return User::create([
            'first_name' => $firstName,
            'middle_name' => $middleName,
            'last_name' => $lastName,
            'full_name' => $fullName,
            'email' => $email,
            'phone' => $phone,
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
    }

    public function test_admin_can_list_and_search_only_staff_accounts(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin.list@example.com', 'Admin');
        $staffA = $this->createUser(User::ROLE_STAFF, 'maria.staff@example.com', 'Maria', null, 'Santos', '09171112222');
        $staffB = $this->createUser(User::ROLE_STAFF, 'jose.staff@example.com', 'Jose', 'R', 'Reyes', '09173334444');
        $this->createUser(User::ROLE_CUSTOMER, 'cust.hidden@example.com', 'Maria', null, 'Customer', '09175556666');

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/staff')
            ->assertStatus(200)
            ->assertJsonCount(2)
            ->assertJsonFragment(['email' => $staffA->email])
            ->assertJsonFragment(['email' => $staffB->email])
            ->assertJsonMissing(['email' => 'cust.hidden@example.com'])
            ->assertJsonMissing(['email' => $admin->email]);

        $this->getJson('/api/admin/staff?q=09171112222')
            ->assertStatus(200)
            ->assertJsonCount(1)
            ->assertJsonPath('0.user_id', $staffA->user_id);

        $this->getJson('/api/admin/staff?q=jose.staff')
            ->assertStatus(200)
            ->assertJsonCount(1)
            ->assertJsonPath('0.user_id', $staffB->user_id);
    }

    public function test_admin_can_create_staff_with_and_without_middle_name_and_forces_staff_role(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin.create@example.com', 'Admin');
        Sanctum::actingAs($admin);

        // Without middle_name and attempting role=admin tampering
        $res1 = $this->postJson('/api/admin/staff', [
            'first_name' => 'Elena',
            'last_name' => 'Cruz',
            'email' => 'elena.staff@example.com',
            'phone' => '09178889999',
            'password' => 'secret1234',
            'password_confirmation' => 'secret1234',
            'role' => User::ROLE_ADMIN,
        ]);

        $res1->assertStatus(201)
            ->assertJsonPath('role', User::ROLE_STAFF)
            ->assertJsonPath('full_name', 'Elena Cruz')
            ->assertJsonPath('middle_name', null);

        // With middle_name
        $res2 = $this->postJson('/api/admin/staff', [
            'first_name' => 'Marco',
            'middle_name' => 'D',
            'last_name' => 'Lopez',
            'email' => 'marco.staff@example.com',
            'password' => 'secret1234',
            'password_confirmation' => 'secret1234',
            'role' => User::ROLE_CUSTOMER,
        ]);

        $res2->assertStatus(201)
            ->assertJsonPath('role', User::ROLE_STAFF)
            ->assertJsonPath('full_name', 'Marco D Lopez')
            ->assertJsonPath('middle_name', 'D');

        // Created staff can log in
        $this->postJson('/api/login', [
            'email' => 'elena.staff@example.com',
            'password' => 'secret1234',
        ])->assertStatus(200)
            ->assertJsonPath('user.role', User::ROLE_STAFF);
    }

    public function test_admin_can_update_staff_profile_and_reset_password_revoking_tokens(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin.upd@example.com', 'Admin');
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.upd@example.com', 'Old', 'X', 'Name');
        $staff->createToken('auth');
        $this->assertSame(1, $staff->tokens()->count());

        Sanctum::actingAs($admin);

        // Update personal info without password (token remains intact)
        $this->putJson("/api/admin/staff/{$staff->user_id}", [
            'first_name' => 'New',
            'middle_name' => null,
            'last_name' => 'Name',
            'email' => 'staff.upd@example.com',
            'phone' => '09179990000',
        ])->assertStatus(200)
            ->assertJsonPath('full_name', 'New Name')
            ->assertJsonPath('middle_name', null)
            ->assertJsonPath('phone', '09179990000');

        $this->assertSame(1, $staff->fresh()->tokens()->count());

        // Reset password (must revoke existing tokens)
        $this->putJson("/api/admin/staff/{$staff->user_id}", [
            'first_name' => 'New',
            'middle_name' => 'Y',
            'last_name' => 'Name',
            'email' => 'staff.upd@example.com',
            'phone' => '09179990000',
            'password' => 'newpass1234',
            'password_confirmation' => 'newpass1234',
        ])->assertStatus(200)
            ->assertJsonPath('full_name', 'New Y Name');

        $this->assertSame(0, $staff->fresh()->tokens()->count());

        // Old password fails, new password succeeds
        $this->postJson('/api/login', [
            'email' => 'staff.upd@example.com',
            'password' => 'password123',
        ])->assertStatus(422);

        $this->postJson('/api/login', [
            'email' => 'staff.upd@example.com',
            'password' => 'newpass1234',
        ])->assertStatus(200)
            ->assertJsonPath('user.user_id', $staff->user_id);
    }

    public function test_admin_can_delete_staff_without_appointments_and_cannot_delete_staff_with_appointments(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin.del@example.com', 'Admin');
        $deletable = $this->createUser(User::ROLE_STAFF, 'staff.deletable@example.com', 'Free', null, 'Staff');
        $deletable->createToken('auth');

        $withAppt = $this->createUser(User::ROLE_STAFF, 'staff.withappt@example.com', 'Busy', null, 'Staff');
        $service = Service::create([
            'service_name' => 'Staff FK Guard Wash',
            'description' => 'Wash',
            'price' => 250.00,
            'duration' => 30,
            'is_active' => true,
        ]);
        $appointment = Appointment::create([
            'user_id' => $withAppt->user_id,
            'service_id' => $service->service_id,
            'appointment_date' => now()->addDay()->format('Y-m-d'),
            'appointment_time' => '11:00:00',
            'status' => Appointment::STATUS_PENDING,
        ]);

        Sanctum::actingAs($admin);

        // Staff with appointment cannot be deleted (422) and appointment remains intact
        $this->deleteJson("/api/admin/staff/{$withAppt->user_id}")
            ->assertStatus(422)
            ->assertJson(['message' => 'This staff account has appointment records and cannot be deleted.']);

        $this->assertDatabaseHas('users', ['user_id' => $withAppt->user_id]);
        $this->assertDatabaseHas('appointments', ['appointment_id' => $appointment->appointment_id]);

        // Staff without appointments is deleted and tokens revoked
        $this->deleteJson("/api/admin/staff/{$deletable->user_id}")
            ->assertStatus(200)
            ->assertJson(['message' => 'Staff account deleted.']);

        $this->assertDatabaseMissing('users', ['user_id' => $deletable->user_id]);
        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_type' => User::class,
            'tokenable_id' => $deletable->user_id,
        ]);
    }

    public function test_cross_role_and_self_deletion_protections_are_enforced(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin.iso@example.com', 'Primary');
        $otherAdmin = $this->createUser(User::ROLE_ADMIN, 'admin.other@example.com', 'Other');
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.iso2@example.com', 'Customer');
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.iso2@example.com', 'Staff');

        // Staff and Customer cannot access /api/admin/staff*
        foreach ([$staff, $customer] as $nonAdmin) {
            Sanctum::actingAs($nonAdmin);
            $this->getJson('/api/admin/staff')->assertStatus(403);
            $this->postJson('/api/admin/staff', [])->assertStatus(403);
            $this->putJson("/api/admin/staff/{$staff->user_id}", [])->assertStatus(403);
            $this->deleteJson("/api/admin/staff/{$staff->user_id}")->assertStatus(403);
        }

        // Admin cannot edit/delete Customer, other Admin, or self via /api/admin/staff/{user}
        Sanctum::actingAs($admin);

        $this->deleteJson("/api/admin/staff/{$admin->user_id}")->assertStatus(403);

        foreach ([$otherAdmin, $customer] as $protectedUser) {
            $this->putJson("/api/admin/staff/{$protectedUser->user_id}", [
                'first_name' => 'Tamper',
                'last_name' => 'Attempt',
                'email' => $protectedUser->email,
            ])->assertStatus(403);

            $this->deleteJson("/api/admin/staff/{$protectedUser->user_id}")->assertStatus(403);
        }
    }
}
