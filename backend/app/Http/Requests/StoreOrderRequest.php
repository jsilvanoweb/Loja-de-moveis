<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'delivery_type' => ['required', 'string', 'max:40'],
            'payment_method_code' => ['required', 'string', 'max:40'],
            'coupon_code' => ['nullable', 'string', 'max:60'],
            'sales_origin' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'delivery_address' => ['nullable', 'array'],
            'delivery_address.zip_code' => ['nullable', 'string', 'max:20'],
            'delivery_address.street' => ['nullable', 'string', 'max:255'],
            'delivery_address.city' => ['nullable', 'string', 'max:120'],
            'delivery_address.state' => ['nullable', 'string', 'max:10'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.product_variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
        ];
    }
}
