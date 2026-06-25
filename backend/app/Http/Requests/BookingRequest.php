<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => ['required', 'exists:customers,id'],
            'service_id' => ['required', 'exists:services,id'],
            'vehicle_category_id' => ['required', 'exists:vehicle_categories,id'],
            'slot_id' => ['required', 'exists:slots,id'],
            'assigned_employee_id' => ['nullable', 'exists:employees,id'],
            'status' => ['sometimes', Rule::in(['pending', 'confirmed', 'assigned', 'in_progress', 'completed', 'cancelled'])],
        ];
    }
}
