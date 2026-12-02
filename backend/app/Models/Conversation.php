<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Conversation extends Model
{
    protected $fillable = [
        'customer_id',
        'customer_name',
        'normalized_phone',
        'status',
        'priority',
        'team_name',
        'department_name',
        'assigned_user_id',
        'unread_count',
        'is_important',
        'is_restricted',
        'tags',
        'internal_notes',
        'last_message_at',
    ];

    protected function casts(): array
    {
        return [
            'is_important' => 'boolean',
            'is_restricted' => 'boolean',
            'tags' => 'array',
            'internal_notes' => 'array',
            'last_message_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_user_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(ConversationMessage::class)->orderBy('sent_at');
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(ConversationAssignment::class);
    }
}
