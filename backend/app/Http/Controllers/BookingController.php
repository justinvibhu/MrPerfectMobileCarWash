<?php

namespace App\Http\Controllers;

use App\Http\Requests\AssignEmployeeRequest;
use App\Http\Requests\BookingRequest;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Services\BookingService;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function __construct(private BookingService $bookings) {}

    public function index(Request $request)
    {
        $query = Booking::query()->with(['customer', 'service', 'vehicleCategory', 'slot', 'assignedEmployee'])->latest();

        if ($search = $request->string('search')->toString()) {
            $query->where('booking_number', 'like', "%{$search}%")
                ->orWhereHas('customer', fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('mobile', 'like', "%{$search}%"));
        }

        return BookingResource::collection($query->paginate((int) $request->input('per_page', 10)));
    }

    public function store(BookingRequest $request)
    {
        return new BookingResource($this->bookings->create($request->validated(), $request->user()?->id));
    }

    public function show(Booking $booking)
    {
        return new BookingResource($booking->load(['customer', 'service', 'vehicleCategory', 'slot', 'assignedEmployee']));
    }

    public function update(BookingRequest $request, Booking $booking)
    {
        return new BookingResource($this->bookings->update($booking, $request->validated(), $request->user()?->id));
    }

    public function cancel(Request $request, Booking $booking)
    {
        return new BookingResource($this->bookings->update($booking, ['status' => 'cancelled'], $request->user()?->id));
    }

    public function assign(AssignEmployeeRequest $request, Booking $booking)
    {
        return new BookingResource($this->bookings->assign($booking, (int) $request->employee_id, $request->user()?->id));
    }
}
