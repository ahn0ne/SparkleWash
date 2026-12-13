<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\UserStatusService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class UserAccountStatusTest extends TestCase
{
    use DatabaseTransactions;

    private function createUser(string $role, string $email, bool $isActive = true): User
    {
        return User::create([
            'first_name' => ucfirst($role),
            'middle_name' => null,
            'last_name' => 'Account',
            'full_name' => ucfirst($role) . ' Account',
            'email' => $email,
            'phone' => '09170000099',
            'password' => Hash::make('password123'),
            'role' => $role,
            'is_active' => $isActive,
        ]);
    }

    public function test_new_users_default_to_active(): void
    {
        $user = User::create([
            'first_name' => 'Default',
            'last_name' => 'Active',
            'full_name' => 'Default Active',
            'email' => 'default.active@example.com',
            'password' => Hash::make('password123'),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $this->assertTrue($user->isActive());
        $this->assertTrue($user->fresh()->is_active);
    }

    public function test_admin_can_deactivate_and_reactivate_customer_and_tokens_are_revoked(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin.cust.status@example.com');
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.status@example.com');

        $loginRes = $this->postJson('/api/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertStatus(200);

        $customerToken = $loginRes->json('token');
        $this->assertSame(1, $customer->tokens()->count());

        $this->withToken($customerToken)
            ->getJson('/api/me')
            ->assertStatus(200)
            ->assertJsonPath('is_active', true);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/customers/{$customer->user_id}/deactivate")
            ->assertStatus(200)
            ->assertJsonPath('is_active', false);

        $this->assertFalse($customer->fresh()->is_active);
        $this->assertSame(0, $customer->tokens()->count());

        // Existing token is rejected
        $this->app['auth']->forgetGuards();
        $this->withToken($customerToken)
            ->getJson('/api/me')
            ->assertStatus(401);

        // Inactive customer cannot log in
        $this->postJson('/api/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertStatus(403)
            ->assertJsonPath('message', 'Your account has been deactivated. Please contact an administrator.');

        // Reactivate customer
        Sanctum::actingAs($admin);
        $this->patchJson("/api/admin/customers/{$customer->user_id}/reactivate")
            ->assertStatus(200)
            ->assertJsonPath('is_active', true);

        $this->assertTrue($customer->fresh()->is_active);

        // Reactivated customer can log in again
        $this->postJson('/api/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertStatus(200)
            ->assertJsonPath('user.is_active', true);
    }

    public function test_admin_can_deactivate_and_reactivate_staff_and_blocks_inactive_access(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin.staff.status@example.com');
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.status@example.com');

        $staffToken = $staff->createToken('auth')->plainTextToken;
        $this->assertSame(1, $staff->tokens()->count());

        Sanctum::actingAs($admin);
        $this->patchJson("/api/admin/staff/{$staff->user_id}/deactivate")
            ->assertStatus(200)
            ->assertJsonPath('is_active', false);

        $this->assertSame(0, $staff->tokens()->count());

        // Old token cannot access staff endpoints
        $this->app['auth']->forgetGuards();
        $this->withToken($staffToken)
            ->getJson('/api/staff/appointments')
            ->assertStatus(401);

        // Even via Sanctum::actingAs, inactive user is blocked by EnsureUserIsActive
        Sanctum::actingAs($staff->fresh());
        $this->getJson('/api/staff/appointments')
            ->assertStatus(401)
            ->assertJsonPath('message', 'Your account has been deactivated.');

        // Inactive staff cannot log in
        $this->postJson('/api/login', [
            'email' => $staff->email,
            'password' => 'password123',
        ])->assertStatus(403);

        // Reactivate staff
        Sanctum::actingAs($admin);
        $this->patchJson("/api/admin/staff/{$staff->user_id}/reactivate")
            ->assertStatus(200)
            ->assertJsonPath('is_active', true);

        $this->postJson('/api/login', [
            'email' => $staff->email,
            'password' => 'password123',
        ])->assertStatus(200);
    }

    public function test_non_admins_cannot_deactivate_or_reactivate_accounts(): void
    {
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.actor@example.com');
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.actor@example.com');
        $targetCustomer = $this->createUser(User::ROLE_CUSTOMER, 'cust.target@example.com');

        Sanctum::actingAs($customer);
        $this->patchJson("/api/admin/customers/{$targetCustomer->user_id}/deactivate")->assertStatus(403);
        $this->patchJson("/api/admin/customers/{$targetCustomer->user_id}/reactivate")->assertStatus(403);

        Sanctum::actingAs($staff);
        $this->patchJson("/api/admin/customers/{$targetCustomer->user_id}/deactivate")->assertStatus(403);
        $this->patchJson("/api/admin/staff/{$staff->user_id}/deactivate")->assertStatus(403);
    }

    public function test_cross_role_and_self_deactivation_protections_are_enforced(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin.protect@example.com');
        $customer = $this->createUser(User::ROLE_CUSTOMER, 'cust.protect@example.com');
        $staff = $this->createUser(User::ROLE_STAFF, 'staff.protect@example.com');

        Sanctum::actingAs($admin);

        // Self-deactivation blocked on both endpoints
        $this->patchJson("/api/admin/customers/{$admin->user_id}/deactivate")->assertStatus(403);
        $this->patchJson("/api/admin/staff/{$admin->user_id}/deactivate")->assertStatus(403);

        // Cross-role blocked
        $this->patchJson("/api/admin/customers/{$staff->user_id}/deactivate")->assertStatus(403);
        $this->patchJson("/api/admin/customers/{$staff->user_id}/reactivate")->assertStatus(403);
        $this->patchJson("/api/admin/staff/{$customer->user_id}/deactivate")->assertStatus(403);
        $this->patchJson("/api/admin/staff/{$customer->user_id}/reactivate")->assertStatus(403);

        $this->assertTrue($admin->fresh()->is_active);
        $this->assertTrue($customer->fresh()->is_active);
        $this->assertTrue($staff->fresh()->is_active);
    }

    public function test_cannot_deactivate_self_or_last_active_administrator(): void
    {
        // Deactivate any other pre-existing active admins inside this transaction so $adminA is the only active admin
        $adminA = $this->createUser(User::ROLE_ADMIN, 'admin.last@example.com');
        User::where('role', User::ROLE_ADMIN)
            ->where('user_id', '!=', $adminA->user_id)
            ->update(['is_active' => false]);

        $adminB = $this->createUser(User::ROLE_ADMIN, 'admin.second@example.com', true);
        $service = app(UserStatusService::class);

        // Self-deactivation is blocked even when another active admin exists
        try {
            $service->deactivate($adminA, $adminA);
            $this->fail('Expected self-deactivation to throw HttpException.');
        } catch (HttpException $e) {
            $this->assertSame(403, $e->getStatusCode());
        }

        // Admin A can deactivate Admin B when Admin A remains active
        $service->deactivate($adminA, $adminB);
        $this->assertFalse($adminB->fresh()->is_active);

        // Now Admin A is the last active admin; another actor cannot deactivate Admin A
        try {
            $service->deactivate($adminB, $adminA);
            $this->fail('Expected last-active-admin deactivation to throw HttpResponseException.');
        } catch (HttpResponseException $e) {
            $this->assertSame(422, $e->getResponse()->getStatusCode());
        }

        $this->assertTrue($adminA->fresh()->is_active);
    }
}
