<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\SendTransactionalWhatsAppJob;
use App\Models\CommunicationConsent;
use App\Models\Conversation;
use App\Models\ConversationAssignment;
use App\Models\ConversationMessage;
use App\Models\MessageTemplate;
use App\Services\AuditService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WhatsAppController extends Controller
{
    public function conversations(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Conversation::query()->with(['customer:id,name,email,orders_count,total_spent_cents', 'assignedUser:id,name,display_name']);

        // Respeita filas restritas para operadores não proprietários/sem permissão de atribuição
        if ($user && ! $user->isOwner() && ! $user->hasPermission('whatsapp.assign')) {
            $query->where(function ($q) use ($user) {
                $q->where('is_restricted', false)->orWhere('assigned_user_id', $user->id);
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return ApiResponse::success(
            $query->orderByDesc('last_message_at')->paginate(30),
            'Conversas carregadas.'
        );
    }

    public function messages(Conversation $conversation, Request $request): JsonResponse
    {
        $user = $request->user();
        if ($conversation->is_restricted && $user && ! $user->isOwner() && ! $user->hasPermission('whatsapp.assign') && $conversation->assigned_user_id !== $user->id) {
            return ApiResponse::error('Acesso negado a esta fila restrita.', 403, null, 'RESTRICTED_CONVERSATION');
        }

        return ApiResponse::success(
            $conversation->messages()->get(),
            'Mensagens da conversa.'
        );
    }

    public function sendMessage(Request $request): JsonResponse
    {
        $data = $request->validate([
            'conversation_id' => ['required', 'integer', 'exists:conversations,id'],
            'body' => ['required', 'string', 'max:2000'],
            'is_promotional' => ['nullable', 'boolean'],
        ]);

        $conversation = Conversation::query()->findOrFail($data['conversation_id']);
        $user = $request->user();

        $msg = ConversationMessage::create([
            'conversation_id' => $conversation->id,
            'sender_type' => 'agent',
            'sender_user_id' => $user?->id,
            'sender_name' => $user ? ($user->display_name ?: $user->name) : 'Operador',
            'body' => $data['body'],
            'delivery_status' => 'queued',
            'sent_at' => now(),
        ]);

        $conversation->update([
            'last_message_at' => now(),
            'unread_count' => 0,
            'status' => $conversation->status === 'Encerrada' ? 'Em atendimento' : $conversation->status,
        ]);

        SendTransactionalWhatsAppJob::dispatch($msg->id, (bool) ($data['is_promotional'] ?? false));
        AuditService::record($user, 'whatsapp', 'WHATSAPP_MESSAGE_QUEUED', 'ConversationMessage', $msg->id);

        return ApiResponse::success($msg, 'Mensagem enfileirada para envio oficial Meta.', 201);
    }

    public function assign(Request $request, Conversation $conversation): JsonResponse
    {
        $data = $request->validate([
            'team_name' => ['required', 'string', 'max:100'],
            'assigned_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'priority' => ['nullable', 'in:Normal,Alta,Urgente'],
        ]);

        $prevUser = $conversation->assigned_user_id;
        $conversation->update([
            'team_name' => $data['team_name'],
            'assigned_user_id' => $data['assigned_user_id'] ?? null,
            'priority' => $data['priority'] ?? $conversation->priority,
            'status' => ! empty($data['assigned_user_id']) ? 'Em atendimento' : 'Aguardando atendimento',
        ]);

        ConversationAssignment::create([
            'conversation_id' => $conversation->id,
            'from_user_id' => $prevUser,
            'to_user_id' => $data['assigned_user_id'] ?? null,
            'team_name' => $data['team_name'],
            'actor_id' => $request->user()?->id,
        ]);

        return ApiResponse::success($conversation->fresh(), 'Atendimento atribuído.');
    }

    public function templates(): JsonResponse
    {
        return ApiResponse::success(MessageTemplate::query()->get(), 'Modelos WhatsApp.');
    }

    public function updateConsent(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'normalized_phone' => ['required', 'string', 'max:30'],
            'transactional_opt_in' => ['required', 'boolean'],
            'promotional_opt_in' => ['required', 'boolean'],
            'purpose' => ['nullable', 'string', 'max:255'],
        ]);

        $consent = CommunicationConsent::query()->updateOrCreate(
            [
                'customer_id' => $data['customer_id'],
                'normalized_phone' => preg_replace('/\D/', '', $data['normalized_phone']),
            ],
            [
                'transactional_opt_in' => $data['transactional_opt_in'],
                'promotional_opt_in' => $data['promotional_opt_in'],
                'purpose' => $data['purpose'] ?? 'Atendimento e notificações',
                'consent_at' => now(),
                'unsubscribed_at' => $data['promotional_opt_in'] ? null : now(),
            ]
        );

        return ApiResponse::success($consent, 'Consentimento LGPD atualizado.');
    }

    public function verifyMetaWebhook(Request $request)
    {
        $mode = $request->query('hub_mode');
        $token = $request->query('hub_verify_token');
        $challenge = $request->query('hub_challenge');
        $expected = (string) config('services.meta_whatsapp.verify_token', '');

        if ($mode === 'subscribe' && $expected !== '' && hash_equals($expected, (string) $token)) {
            return response((string) $challenge, 200);
        }

        return ApiResponse::error('Falha na verificação do webhook Meta.', 403, null, 'META_VERIFY_FAILED');
    }

    public function receiveMetaWebhook(Request $request): JsonResponse
    {
        $secret = (string) config('services.meta_whatsapp.app_secret', '');
        $sigHeader = (string) $request->header('X-Hub-Signature-256', '');
        $expected = $secret !== '' ? 'sha256='.hash_hmac('sha256', $request->getContent(), $secret) : '';

        if ($secret === '' || $sigHeader === '' || ! hash_equals($expected, $sigHeader)) {
            return ApiResponse::error('Assinatura Meta inválida.', 401, null, 'INVALID_META_SIGNATURE');
        }

        return ApiResponse::success(['received' => true], 'Evento Meta recebido.');
    }
}
