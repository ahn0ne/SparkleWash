<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\UserStatusService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StaffController extends Controller
{
    /**
     * List staff accounts with optional search by name, email, or phone.
     */
    public function index(Request $request)
    {
        $query = User::where('role', User::ROLE_STAFF)
            ->withCount('appointments');

        if ($term = $request->query('q')) {
            $query->where(function ($q) use ($term) {
                $q->where('full_name', 'like', "%{$term}%")
                    ->orWhere('email', 'like', "%{$term}%")
                    ->orWhere('phone', 'like', "%{$term}%");
            });
        }

        return $query->orderBy('full_name')->get();
    }

    /**
     * Create a new staff account (role is always forced to staff).
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:100'],
            'middle_name' => ['nullable', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:100', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:20'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::create([
            'first_name' => $data['first_name'],
            'middle_name' => $data['middle_name'] ?? null,
            'last_name' => $data['last_name'],
            'full_name' => $this->buildFullName($data),
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'password' => $data['password'],
            'role' => User::ROLE_STAFF,
        ]);

        return response()->json($user->loadCount('appointments'), 201);
    }

    /**
     * Update a staff account's personal info and optionally reset its password.
     */
    public function update(Request $request, User $user)
    {
        abort_if(
            ! $user->isStaff(),
            403,
            'Only staff accounts can be edited here.'
        );

        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:100'],
            'middle_name' => ['nullable', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => [
                'required',
                'email',
                'max:100',
                Rule::unique('users', 'email')->ignore($user->user_id, 'user_id'),
            ],
            'phone' => ['nullable', 'string', 'max:20'],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
        ]);

        $attributes = [
            'first_name' => $data['first_name'],
            'middle_name' => $data['middle_name'] ?? null,
            'last_name' => $data['last_name'],
            'full_name' => $this->buildFullName($data),
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
        ];

        $passwordReset = ! empty($data['password']);
        if ($passwordReset) {
            $attributes['password'] = $data['password'];
        }

        $user->update($attributes);

        if ($passwordReset) {
            $user->tokens()->delete();
        }

        return $user->loadCount('appointments');
    }

    /**
     * Deactivate a staff account and revoke its tokens.
     */
    public function deactivate(Request $request, User $user, UserStatusService $statusService)
    {
        abort_if(
            $request->user()->user_id === $user->user_id,
            403,
            'You cannot deactivate your own account.'
        );

        abort_if(
            ! $user->isStaff(),
            403,
            'Only staff accounts can be deactivated here.'
        );

        return $statusService->deactivate($request->user(), $user);
    }

    /**
     * Reactivate a staff account.
     */
    public function reactivate(User $user, UserStatusService $statusService)
    {
        abort_if(
            ! $user->isStaff(),
            403,
            'Only staff accounts can be reactivated here.'
        );

        return $statusService->reactivate($user);
    }

    /**
     * Delete a staff account only if it has no appointment records.
     */
    public function destroy(Request $request, User $user)
    {
        abort_if(
            $request->user()->user_id === $user->user_id,
            403,
            'You cannot delete your own account.'
        );

        abort_if(
            ! $user->isStaff(),
            403,
            'Only staff accounts can be deleted here.'
        );

        if ($user->appointments()->exists()) {
            return response()->json([
                'message' => 'This staff account has appointment records and cannot be deleted.',
            ], 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json([
            'message' => 'Staff account deleted.',
        ]);
    }

    private function buildFullName(array $data): string
    {
        return implode(' ', array_filter([
            $data['first_name'],
            $data['middle_name'] ?? null,
            $data['last_name'],
        ], fn ($name) => $name !== null && $name !== ''));
    }
}
