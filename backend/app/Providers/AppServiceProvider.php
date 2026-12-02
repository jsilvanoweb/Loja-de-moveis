<?php

namespace App\Providers;

use App\Models\User;
use App\Policies\FinancePolicy;
use App\Policies\UserPolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::policy(User::class, UserPolicy::class);
        Gate::define('finance.view', [FinancePolicy::class, 'viewDashboard']);
        Gate::define('finance.manage', [FinancePolicy::class, 'manageTransactions']);

        Gate::before(function (?User $user, string $ability) {
            if ($user && $user->status === 'active' && $user->isOwner()) {
                return true;
            }
            return null;
        });

        RateLimiter::for('login', function (Request $request) {
            $email = strtolower((string) $request->input('email', 'guest'));
            return Limit::perMinute(10)->by($email.'|'.$request->ip());
        });

        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
        });
    }
}
