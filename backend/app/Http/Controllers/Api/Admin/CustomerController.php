<?php

    namespace App\Http\Controllers\Api\Admin;

    use App\Http\Controllers\Controller;
    use App\Models\User;
    use App\Services\UserStatusService;
    use Illuminate\Http\Request;
    use Illuminate\Validation\Rule;

    class CustomerController extends Controller
    {
        // Display customers
        public function index(Request $request)
        {
            $query = User::where('role', 'customer')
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

        // Update customer information

        public function update(Request $request, User $user)
        {
            abort_if(
                ! $user->isCustomer(),
                403,
                'Only customer accounts can be edited here.'
            );

            $data = $request->validate([
                'first_name' => ['required', 'string', 'max:100'],
                'middle_name' => ['nullable', 'string', 'max:100'],
                'last_name' => ['required', 'string', 'max:100'],
                'email' => [
                    'required',
                    'email',
                    Rule::unique('users', 'email')->ignore($user->user_id, 'user_id'),
                ],
                'phone' => ['nullable', 'string', 'max:20'],
            ]);

            $fullName = implode(' ', array_filter([
                $data['first_name'],
                $data['middle_name'] ?? null,
                $data['last_name'],
            ], fn($name) => $name !== null && $name !== ''));

            $user->update([
                'first_name' => $data['first_name'],
                'middle_name' => $data['middle_name'] ?? null,
                'last_name' => $data['last_name'],
                'full_name' => $fullName,
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
            ]);

            return $user->loadCount('appointments');
        }


        // Deactivate a customer account and revoke its tokens
        public function deactivate(Request $request, User $user, UserStatusService $statusService)
        {
            abort_if(
                $request->user()->user_id === $user->user_id,
                403,
                'You cannot deactivate your own account.'
            );

            abort_if(
                ! $user->isCustomer(),
                403,
                'Only customer accounts can be deactivated here.'
            );

            return $statusService->deactivate($request->user(), $user);
        }

        // Reactivate a customer account
        public function reactivate(User $user, UserStatusService $statusService)
        {
            abort_if(
                ! $user->isCustomer(),
                403,
                'Only customer accounts can be reactivated here.'
            );

            return $statusService->reactivate($user);
        }

        // Delete customer only if they have no appointments
        public function destroy(User $user)
        {
            abort_if(
                ! $user->isCustomer(),
                403,
                'Only customer accounts can be deleted here.'
            );

            if ($user->appointments()->exists()) {
                return response()->json([
                    'message' => 'This customer has appointment records and cannot be deleted.',
                ], 422);
            }

            $user->delete();

            return response()->json([
                'message' => 'Customer deleted.',
            ]);
        }
    }