<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAny(User $actor): bool
    {
        return $actor->hasPermission('usuarios.view');
    }

    public function create(User $actor): bool
    {
        return $actor->hasPermission('usuarios.create');
    }

    public function update(User $actor, User $target): bool
    {
        if (! $actor->hasPermission('usuarios.edit')) {
            return false;
        }
        // Proteção contra remoção/bloqueio do último proprietário ativo
        if ($target->isOwner() && $target->id !== $actor->id && ! $actor->isOwner()) {
            return false;
        }
        return true;
    }

    public function delete(User $actor, User $target): bool
    {
        if ($actor->id === $target->id || $target->isOwner()) {
            return false;
        }
        return $actor->hasPermission('usuarios.delete');
    }
}
