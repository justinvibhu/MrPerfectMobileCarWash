<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Employee;

class DashboardService
{
    public function stats(): array
    {
        $statusCounts = Booking::query()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        return [
            'total_bookings' => Booking::query()->count(),
            'todays_bookings' => Booking::query()->whereDate('created_at', today())->count(),
            'completed_services' => (int) ($statusCounts['completed'] ?? 0),
            'pending_services' => (int) (($statusCounts['pending'] ?? 0) + ($statusCounts['confirmed'] ?? 0) + ($statusCounts['assigned'] ?? 0)),
            'active_employees' => Employee::query()->where('status', 'active')->count(),
            'revenue_placeholder' => 0,
            'booking_status_chart' => collect(['pending', 'confirmed', 'assigned', 'in_progress', 'completed', 'cancelled'])
                ->map(fn ($status) => ['name' => str($status)->replace('_', ' ')->title()->toString(), 'status' => $status, 'value' => (int) ($statusCounts[$status] ?? 0)])
                ->values(),
        ];
    }
}
