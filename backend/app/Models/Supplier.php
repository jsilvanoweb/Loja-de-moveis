<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Supplier extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'legal_name',
        'trade_name',
        'cnpj',
        'state_registration',
        'segment',
        'status',
        'contact_name',
        'phone',
        'whatsapp',
        'email',
        'website',
        'address',
        'zip_code',
        'city',
        'state',
        'average_lead_days',
        'payment_terms',
        'min_order_cents',
        'commercial_notes',
    ];

    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'supplier_products')
            ->withPivot(['supplier_sku', 'cost_price_cents', 'lead_time_days'])
            ->withTimestamps();
    }

    public function purchaseOrders(): HasMany
    {
        return $this->hasMany(PurchaseOrder::class);
    }
}
