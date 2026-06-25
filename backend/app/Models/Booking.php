<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Booking extends Model
{
    protected $fillable = [
        'booking_number',
        'customer_id',
        'service_id',
        'vehicle_category_id',
        'slot_id',
        'assigned_employee_id',
        'status',
        'amount',
        'timeline',
    ];

    protected function casts(): array
    {
        return ['amount' => 'decimal:3', 'timeline' => 'array'];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function vehicleCategory(): BelongsTo
    {
        return $this->belongsTo(VehicleCategory::class);
    }

    public function slot(): BelongsTo
    {
        return $this->belongsTo(Slot::class);
    }

    public function assignedEmployee(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'assigned_employee_id');
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(BookingAssignment::class);
    }

    public function addTimeline(string $action, ?int $userId = null): void
    {
        $timeline = $this->timeline ?? [];
        $timeline[] = ['action' => $action, 'user_id' => $userId, 'at' => now()->toISOString()];
        $this->forceFill(['timeline' => $timeline])->save();
    }
}
