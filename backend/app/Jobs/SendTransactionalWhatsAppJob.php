<?php

namespace App\Jobs;

use App\Models\CommunicationConsent;
use App\Models\ConversationMessage;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class SendTransactionalWhatsAppJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(
        public readonly int $messageId,
        public readonly bool $isPromotional = false
    ) {}

    public function handle(): void
    {
        $message = ConversationMessage::query()->with('conversation')->find($this->messageId);
        if (! $message || ! $message->conversation) {
            return;
        }

        if ($this->isPromotional) {
            $hasOptIn = CommunicationConsent::query()
                ->where('normalized_phone', $message->conversation->normalized_phone)
                ->where('promotional_opt_in', true)
                ->whereNull('unsubscribed_at')
                ->exists();

            if (! $hasOptIn) {
                $message->update(['delivery_status' => 'blocked_no_lgpd_consent']);
                return;
            }
        }

        // Disparo definitivo dependerá das credenciais Meta Cloud API no .env do servidor
        $token = config('services.meta_whatsapp.token');
        if (empty($token)) {
            $message->update(['delivery_status' => 'pending_meta_credentials']);
            return;
        }

        $message->update(['delivery_status' => 'queued_for_meta_api']);
    }
}
