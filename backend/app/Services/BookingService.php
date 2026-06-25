<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\BookingAssignment;
use App\Models\Service;
use App\Models\Slot;
use Illuminate\Support\Facades\DB;

class BookingService
{
    public function create(array $data, ?int $userId = null): Booking
    {
        return DB::transaction(function () use ($data, $userId) {
            $slot = Slot::query()->lockForUpdate()->findOrFail($data['slot_id']);
            $service = Service::query()->findOrFail($data['service_id']);

            $slot->reserve();

            $booking = Booking::query()->create([
                ...$data,
                'booking_number' => $this->nextBookingNumber(),
                'amount' => $service->price,
                'status' => $data['assigned_employee_id'] ?? null ? 'assigned' : ($data['status'] ?? 'pending'),
            ]);

            if ($booking->assigned_employee_id) {
                $this->createAssignment($booking, $booking->assigned_employee_id, $userId);
            }

            $booking->addTimeline('created', $userId);

            return $booking->load(['customer', 'service', 'vehicleCategory', 'slot', 'assignedEmployee']);
        });
    }

    public function update(Booking $booking, array $data, ?int $userId = null): Booking
    {
        return DB::transaction(function () use ($booking, $data, $userId) {
            if (isset($data['slot_id']) && (int) $data['slot_id'] !== $booking->slot_id) {
                $booking->slot()->lockForUpdate()->first()?->release();
                Slot::query()->lockForUpdate()->findOrFail($data['slot_id'])->reserve();
            }

            if (($data['status'] ?? null) === 'cancelled' && $booking->status !== 'cancelled') {
                $booking->slot()->lockForUpdate()->first()?->release();
            }

            if (isset($data['service_id']) && (int) $data['service_id'] !== $booking->service_id) {
                $data['amount'] = Service::query()->findOrFail($data['service_id'])->price;
            }

            $booking->update($data);
            $booking->addTimeline('updated', $userId);

            return $booking->load(['customer', 'service', 'vehicleCategory', 'slot', 'assignedEmployee']);
        });
    }

    public function assign(Booking $booking, int $employeeId, ?int $userId = null): Booking
    {
        return DB::transaction(function () use ($booking, $employeeId, $userId) {
            $booking->update(['assigned_employee_id' => $employeeId, 'status' => 'assigned']);
            $this->createAssignment($booking, $employeeId, $userId);
            $booking->addTimeline('assigned', $userId);

            return $booking->load(['customer', 'service', 'vehicleCategory', 'slot', 'assignedEmployee']);
        });
    }

    private function createAssignment(Booking $booking, int $employeeId, ?int $userId): void
    {
        BookingAssignment::query()->updateOrCreate(
            ['booking_id' => $booking->id, 'employee_id' => $employeeId],
            ['assigned_by' => $userId, 'assigned_at' => now()]
        );
    }

    private function nextBookingNumber(): string
    {
        return 'BK-'.now()->format('ymd').'-'.str_pad((string) (Booking::query()->whereDate('created_at', today())->count() + 1), 4, '0', STR_PAD_LEFT);
    }
}
