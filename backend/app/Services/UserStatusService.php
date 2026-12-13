<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;

class UserStatusService
{
    /**
     * Deactivate a user account and revoke all existing Sanctum tokens.
     */
    public function deactivate(User $actor, User $target): User
    {
        abort_if(
            $actor->user_id === $target->user_id,
            403,
            'You cannot deactivate your own account.'
        );

        if ($target->isAdmin()) {
            $otherActiveAdminExists = User::where('role', User::ROLE_ADMIN)
                ->where('is_active', true)
                ->where('user_id', '!=', $target->user_id)
                ->exists();

            if (! $otherActiveAdminExists) {
                throw new HttpResponseException(response()->json([
                    'message' => 'You cannot deactivate the last active administrator.',
                ], 422));
            }
        }

        $target->is_active = false;
        $target->save();
        $target->tokens()->delete();

        return $target->loadCount('appointments');
    }

    /**
     * Reactivate a user account.
     */
    public function reactivate(User $target): User
    {
        $target->is_active = true;
        $target->save();

        return $target->loadCount('appointments');
    }
}
