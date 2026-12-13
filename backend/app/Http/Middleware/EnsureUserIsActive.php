<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    /**
     * Reject API requests from deactivated user accounts and revoke the active token if persisted.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->isActive()) {
            if ($user && method_exists($user, 'currentAccessToken')) {
                $token = $user->currentAccessToken();

                if ($token instanceof PersonalAccessToken) {
                    $token->delete();
                }
            }

            return response()->json([
                'message' => 'Your account has been deactivated.',
            ], 401);
        }

        return $next($request);
    }
}
