<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\SlotController;
use App\Http\Controllers\VehicleCategoryController;
use App\Http\Controllers\WhatsAppController;
use App\Http\Controllers\WebhookController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post('auth/login', [AuthController::class, 'login']);
Route::post('auth/forgot-password', [AuthController::class, 'forgotPassword']);
Route::post('auth/reset-password', [AuthController::class, 'resetPassword']);

Route::post('send-whatsapp', [WhatsAppController::class, 'send']);
Route::match(['get', 'post'], 'webhook', [WebhookController::class, 'handle']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('auth/me', fn (Request $request) => response()->json(['data' => $request->user()]));
    Route::post('auth/logout', [AuthController::class, 'logout']);

    Route::get('dashboard', DashboardController::class);

    Route::apiResource('services', ServiceController::class);
    Route::apiResource('vehicle-categories', VehicleCategoryController::class);
    Route::apiResource('slots', SlotController::class);
    Route::apiResource('customers', CustomerController::class);
    Route::apiResource('employees', EmployeeController::class);
    Route::apiResource('bookings', BookingController::class)->except(['destroy']);
    Route::patch('bookings/{booking}/cancel', [BookingController::class, 'cancel']);
    Route::patch('bookings/{booking}/assign', [BookingController::class, 'assign']);
});
