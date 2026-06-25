<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ServiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'arabic_name' => $this->arabic_name,
            'description' => $this->description,
            'duration_minutes' => $this->duration_minutes,
            'duration' => $this->duration_minutes.' min',
            'price' => $this->price,
            'is_active' => $this->is_active,
            'bookings_count' => $this->whenCounted('bookings'),
            'created_at' => $this->created_at,
        ];
    }
}
