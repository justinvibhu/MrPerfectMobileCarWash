<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Slot extends Model
{
    protected $fillable = ['date', 'start_time', 'end_time', 'capacity', 'available_slots', 'is_active'];

    protected function casts(): array
    {
        return ['date' => 'date', 'is_active' => 'boolean'];
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function reserve(): void
    {
        if ($this->available_slots < 1) {
            throw new \DomainException('Slot is fully booked.');
        }

        $this->decrement('available_slots');
    }

    public function release(): void
    {
        if ($this->available_slots < $this->capacity) {
            $this->increment('available_slots');
        }
    }
}
