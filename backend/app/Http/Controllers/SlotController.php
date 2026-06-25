<?php

namespace App\Http\Controllers;

use App\Http\Requests\SlotRequest;
use App\Http\Resources\SlotResource;
use App\Models\Slot;
use App\Repositories\SlotRepository;
use Illuminate\Http\Request;

class SlotController extends Controller
{
    public function __construct(private SlotRepository $slots) {}

    public function index(Request $request)
    {
        return SlotResource::collection($this->slots->paginate($request->all()));
    }

    public function store(SlotRequest $request)
    {
        $data = $request->validated();
        $data['available_slots'] ??= $data['capacity'];

        return new SlotResource($this->slots->create($data));
    }

    public function show(Slot $slot)
    {
        return new SlotResource($slot);
    }

    public function update(SlotRequest $request, Slot $slot)
    {
        return new SlotResource($this->slots->update($slot, $request->validated()));
    }

    public function destroy(Slot $slot)
    {
        $this->slots->delete($slot);

        return response()->noContent();
    }
}
