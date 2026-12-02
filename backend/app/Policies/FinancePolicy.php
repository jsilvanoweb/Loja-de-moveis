<?php

namespace App\Policies;

use App\Models\User;

class FinancePolicy
{
    public function viewDashboard(User $actor): bool
    {
        return $actor->hasPermission('financeiro.view')
            || $actor->hasPermission('financeiro.revenue')
            || $actor->hasPermission('financeiro.cashflow');
    }

    public function manageTransactions(User $actor): bool
    {
        return $actor->hasPermission('financeiro.create')
            || $actor->hasPermission('financeiro.edit')
            || $actor->hasPermission('financeiro.payable')
            || $actor->hasPermission('financeiro.receivable');
    }
}
