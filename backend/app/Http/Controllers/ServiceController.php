<?php

namespace App\Http\Controllers;

use App\Http\Requests\ServiceRequest;
use App\Http\Resources\ServiceResource;
use App\Models\Service;
use App\Repositories\ServiceRepository;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    public function __construct(private ServiceRepository $services) {}

    public function index(Request $request)
    {
        return ServiceResource::collection($this->services->paginate($request->all(), withCount: ['bookings']));
    }

    public function store(ServiceRequest $request)
    {
        return new ServiceResource($this->services->create($request->validated()));
    }

    public function show(Service $service)
    {
        return new ServiceResource($service->loadCount('bookings'));
    }

    public function update(ServiceRequest $request, Service $service)
    {
        return new ServiceResource($this->services->update($service, $request->validated()));
    }

    public function destroy(Service $service)
    {
        $this->services->delete($service);

        return response()->noContent();
    }
}
