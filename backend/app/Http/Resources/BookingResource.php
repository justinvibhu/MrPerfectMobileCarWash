<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'booking_number' => $this->booking_number,
            'customer' => new CustomerResource($this->whenLoaded('customer')),
            'service' => new ServiceResource($this->whenLoaded('service')),
            'vehicle_category' => new VehicleCategoryResource($this->whenLoaded('vehicleCategory')),
            'slot' => new SlotResource($this->whenLoaded('slot')),
            'assigned_employee' => new EmployeeResource($this->whenLoaded('assignedEmployee')),
            'status' => $this->status,
            'amount' => $this->amount,
            'timeline' => $this->timeline ?? [],
            'created_at' => $this->created_at,
        ];
    }
}
