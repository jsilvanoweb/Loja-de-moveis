<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AuditLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'actor_id',
        'actor_name',
        'module',
        'action',
        'entity_type',
        'entity_id',
        'previous_value',
        'new_value',
        'reason',
        'immutable',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'immutable' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
