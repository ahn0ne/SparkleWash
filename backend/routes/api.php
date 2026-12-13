<?php

use App\Http\Controllers\Api\Admin\AppointmentController as AdminAppointmentController;
use App\Http\Controllers\Api\Admin\CustomerController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\StaffController;
use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\Staff\AppointmentController as StaffAppointmentController;
use Illuminate\Support\Facades\Route;

// Public routes (limited to 20 requests per minute to slow down password guessing)
Route::middleware('throttle:20,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Public services for the landing page
Route::get('/services', [ServiceController::class, 'index']);

// Everything below requires a valid login token and an active account
Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);

    // Customer routes
    Route::middleware('role:customer')->group(function () {
        Route::get('/availability', [AppointmentController::class, 'availability']);
        Route::get('/appointments', [AppointmentController::class, 'index']);
        Route::post('/appointments', [AppointmentController::class, 'store']);
        Route::get('/appointments/{appointment}', [AppointmentController::class, 'show']);
        Route::patch('/appointments/{appointment}/cancel', [AppointmentController::class, 'cancel']);
    });

    // Administrator-only routes
    Route::prefix('admin')->middleware('admin')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index']);
        Route::get('/reports', [DashboardController::class, 'reports']);

        Route::get('/appointments', [AdminAppointmentController::class, 'index']);
        Route::patch('/appointments/{appointment}/status', [AdminAppointmentController::class, 'updateStatus']);
        Route::post('/appointments/{appointment}/pay', [AdminAppointmentController::class, 'markPaid']);

        Route::get('/services', [ServiceController::class, 'adminIndex']);
        Route::post('/services', [ServiceController::class, 'store']);
        Route::put('/services/{service}', [ServiceController::class, 'update']);
        Route::delete('/services/{service}', [ServiceController::class, 'destroy']);

        Route::get('/customers', [CustomerController::class, 'index']);
        Route::put('/customers/{user}', [CustomerController::class, 'update']);
        Route::patch('/customers/{user}/deactivate', [CustomerController::class, 'deactivate']);
        Route::patch('/customers/{user}/reactivate', [CustomerController::class, 'reactivate']);
        Route::delete('/customers/{user}', [CustomerController::class, 'destroy']);

        Route::get('/staff', [StaffController::class, 'index']);
        Route::post('/staff', [StaffController::class, 'store']);
        Route::put('/staff/{user}', [StaffController::class, 'update']);
        Route::patch('/staff/{user}/deactivate', [StaffController::class, 'deactivate']);
        Route::patch('/staff/{user}/reactivate', [StaffController::class, 'reactivate']);
        Route::delete('/staff/{user}', [StaffController::class, 'destroy']);
    });

    // Staff-only routes
    Route::prefix('staff')->middleware('role:staff')->group(function () {
        Route::get('/appointments', [StaffAppointmentController::class, 'index']);
        Route::get('/appointments/{appointment}', [StaffAppointmentController::class, 'show']);
        Route::patch('/appointments/{appointment}/status', [StaffAppointmentController::class, 'updateStatus']);
        Route::patch('/appointments/{appointment}/cancel', [StaffAppointmentController::class, 'cancel']);
        Route::post('/appointments/{appointment}/pay', [StaffAppointmentController::class, 'markPaid']);

        Route::get('/services', [ServiceController::class, 'index']);
    });
});
