<?php

namespace App\Http\Controllers;

use App\Http\Requests\CustomerRequest;
use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use App\Repositories\CustomerRepository;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function __construct(private CustomerRepository $customers) {}

    public function index(Request $request)
    {
        return CustomerResource::collection($this->customers->paginate($request->all(), withCount: ['bookings']));
    }

    public function store(CustomerRequest $request)
    {
        return new CustomerResource($this->customers->create($request->validated()));
    }

    public function show(Customer $customer)
    {
        return new CustomerResource($customer->load(['bookings.service', 'bookings.slot'])->loadCount('bookings'));
    }

    public function update(CustomerRequest $request, Customer $customer)
    {
        return new CustomerResource($this->customers->update($customer, $request->validated()));
    }

    public function destroy(Customer $customer)
    {
        $this->customers->delete($customer);

        return response()->noContent();
    }
}
