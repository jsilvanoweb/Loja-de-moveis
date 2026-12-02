<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;

class AuditService
{
    public static function record(
        ?User $actor,
        string $module,
        string $action,
        ?string $entityType = null,
        string|int|null $entityId = null,
        mixed $previousValue = null,
        mixed $newValue = null,
        ?string $reason = null
    ): AuditLog {
        return AuditLog::create([
            'actor_id' => $actor?->id,
            'actor_name' => $actor ? ($actor->display_name ?: $actor->name) : 'Sistema',
            'module' => $module,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId !== null ? (string) $entityId : null,
            'previous_value' => is_array($previousValue) ? json_encode($previousValue, JSON_UNESCAPED_UNICODE) : (string) ($previousValue ?? ''),
            'new_value' => is_array($newValue) ? json_encode($newValue, JSON_UNESCAPED_UNICODE) : (string) ($newValue ?? ''),
            'reason' => $reason,
            'immutable' => true,
            'created_at' => now(),
        ]);
    }
}
