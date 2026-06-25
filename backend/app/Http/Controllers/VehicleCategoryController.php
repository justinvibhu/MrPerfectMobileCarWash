<?php

namespace App\Http\Controllers;

use App\Http\Requests\VehicleCategoryRequest;
use App\Http\Resources\VehicleCategoryResource;
use App\Models\VehicleCategory;
use App\Repositories\VehicleCategoryRepository;
use Illuminate\Http\Request;

class VehicleCategoryController extends Controller
{
    public function __construct(private VehicleCategoryRepository $vehicles) {}

    public function index(Request $request)
    {
        return VehicleCategoryResource::collection($this->vehicles->paginate($request->all()));
    }

    public function store(VehicleCategoryRequest $request)
    {
        return new VehicleCategoryResource($this->vehicles->create($request->validated()));
    }

    public function show(VehicleCategory $vehicleCategory)
    {
        return new VehicleCategoryResource($vehicleCategory);
    }

    public function update(VehicleCategoryRequest $request, VehicleCategory $vehicleCategory)
    {
        return new VehicleCategoryResource($this->vehicles->update($vehicleCategory, $request->validated()));
    }

    public function destroy(VehicleCategory $vehicleCategory)
    {
        $this->vehicles->delete($vehicleCategory);

        return response()->noContent();
    }
}
