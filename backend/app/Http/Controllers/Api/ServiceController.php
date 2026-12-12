<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Service;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    // Customers: display all available active services
    public function index()
    {
        return Service::where('is_active', true)
            ->orderBy('service_name')
            ->get();
    }

    // Admin: display all services with booking counts
    public function adminIndex()
    {
        return Service::withCount('appointments')
            ->orderBy('service_name')
            ->get();
    }

    public function store(Request $request)
    {
        $service = Service::create($this->validated($request));

        return response()->json(
            $service->loadCount('appointments'),
            201
        );
    }

    public function update(Request $request, Service $service)
    {
        $service->update($this->validated($request));

        return $service->loadCount('appointments');
    }

    public function destroy(Service $service)
    {
        if ($service->appointments()->exists()) {
            return response()->json([
                'message' => 'This service already has appointments and cannot be deleted.',
            ], 422);
        }

        $service->delete();

        return response()->json([
            'message' => 'Service deleted.',
        ]);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'service_name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'price' => ['required', 'numeric', 'min:0', 'max:99999999'],
            'duration' => ['required', 'integer', 'min:5', 'max:1440'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }
}