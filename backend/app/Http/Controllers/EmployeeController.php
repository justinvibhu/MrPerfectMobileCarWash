<?php

namespace App\Http\Controllers;

use App\Http\Requests\EmployeeRequest;
use App\Http\Resources\EmployeeResource;
use App\Models\Employee;
use App\Repositories\EmployeeRepository;
use Illuminate\Http\Request;

class EmployeeController extends Controller
{
    public function __construct(private EmployeeRepository $employees) {}

    public function index(Request $request)
    {
        return EmployeeResource::collection($this->employees->paginate($request->all(), withCount: ['bookings']));
    }

    public function store(EmployeeRequest $request)
    {
        return new EmployeeResource($this->employees->create($request->validated()));
    }

    public function show(Employee $employee)
    {
        return new EmployeeResource($employee->load(['bookings.service', 'bookings.customer'])->loadCount('bookings'));
    }

    public function update(EmployeeRequest $request, Employee $employee)
    {
        return new EmployeeResource($this->employees->update($employee, $request->validated()));
    }

    public function destroy(Employee $employee)
    {
        $this->employees->delete($employee);

        return response()->noContent();
    }
}
