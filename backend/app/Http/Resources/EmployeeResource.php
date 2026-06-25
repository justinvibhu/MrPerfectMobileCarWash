<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EmployeeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'mobile' => $this->mobile,
            'email' => $this->email,
            'status' => $this->status,
            'active_jobs_count' => $this->when(isset($this->active_jobs_count), $this->active_jobs_count),
            'bookings_count' => $this->whenCounted('bookings'),
        ];
    }
}
