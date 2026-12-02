# Documentação Técnica da Plataforma MeuLar Móveis (Backend API)

## 1. Visão Geral da Arquitetura
O backend da plataforma **MeuLar Móveis** foi construído em **PHP 8.2+** com **Laravel 12 (`laravel/framework v12.75.0`)** e **Laravel Sanctum (`v4.5.0`)**, projetado para **MySQL 8.4** em produção (e compatível com SQLite local para desenvolvimento e testes automatizados em `:memory:`).

- **Frontend preservado na raiz (`/`):** React 19 + Vite 7 + TypeScript + Tailwind CSS + TanStack Query + Recharts + Axios com proxy Vite configurado para `/api`, `/sanctum` e `/storage`.
- **Backend desacoplado em (`/backend`):** API REST versionada sob `/api/v1`, respostas JSON padronizadas via `App\Support\ApiResponse`, proteção RBAC no servidor, transações ACID (`DB::transaction`) com travas otimizadas (`lockForUpdate`), idempotência em pedidos/estornos/transações/webhooks e auditoria imutável.

---

## 2. Estrutura de Diretórios (`backend/`)
- `app/Http/Controllers/Api/V1/` — 14 controllers modulares (`AuthController`, `ProductController`, `CategoryAndHomeController`, `CustomerController`, `OrderController`, `InventoryController`, `SupplierPurchaseController`, `PaymentController`, `LogisticsController`, `FinanceController`, `ReportsController`, `SecurityAdminController`, `SettingsController`, `WhatsAppController`).
- `app/Http/Middleware/` — `CheckPermissionMiddleware` (`permission:*`), `SecurityHeadersMiddleware`.
- `app/Http/Requests/` & `app/Http/Resources/` — Validação server-side (`StoreProductRequest`, `StoreOrderRequest`) e transformação tipada (`ProductResource`, `OrderResource`).
- `app/Services/` — Regras de negócio encapsuladas (`AuditService`, `InventoryService`, `PricingAndCouponService`, `OrderService`, `FinanceService`, `PaymentService`).
- `app/Jobs/` — Processamento assíncrono (`ProcessPaymentWebhookJob`, `SendTransactionalWhatsAppJob`).
- `app/Policies/` — Políticas formais e Gates (`UserPolicy`, `FinancePolicy`, `Gate::before` para Proprietário ativo).
- `database/migrations/` — 8 migrações de domínio + tabelas padrão Laravel/Sanctum/Queue (totalizando 50+ tabelas normalizadas).
- `database/seeders/` — `ProductionBootstrapSeeder` (seguro para produção) e `DemoCatalogSeeder` (bloqueado em `APP_ENV=production`).
- `tests/Feature/` & `tests/Unit/` — Suíte PHPUnit cobrindo autenticação, RBAC, catálogo, idempotência de pedidos, estoque, pagamentos, webhooks HMAC, financeiro e WhatsApp LGPD.

---

## 3. Banco de Dados & Regras de Integridade
- Todos os valores monetários são armazenados em **centavos inteiros (`BIGINT UNSIGNED / INTEGER *_cents`)** para evitar erros de ponto flutuante.
- Chaves estrangeiras rigorosas (`restrictOnDelete` em pedidos/pagamentos/estoque, `cascadeOnDelete` apenas em itens dependentes como `product_variants` e `order_items`).
- `idempotency_key` indexada com unicidade em `orders`, `refunds`, `financial_transactions` e `event_id` único em `payment_webhook_events`.
- **Snapshots históricos:** `order_items`, `orders`, `payments` e `audit_logs` preservam nome, preço, SKU e destinatário do momento da operação, imunes a edições futuras no cadastro.

---

## 4. Instalação Local (Desenvolvimento)
1. **Requisitos locais:** PHP 8.2+ (com `bcmath`, `ctype`, `curl`, `dom`, `fileinfo`, `mbstring`, `openssl`, `pdo_mysql`, `pdo_sqlite`, `tokenizer`, `xml`), Composer 2+, Node 18+.
2. **Instalar dependências do backend:**
   ```bash
   cd backend
   composer install
   cp .env.example .env
   php artisan key:generate
   ```
3. **Banco local:** Configure `DB_CONNECTION=mysql` (para MySQL 8.4) ou `DB_CONNECTION=sqlite` com `database/database.sqlite`.
4. **Executar migrations e seeders:**
   ```bash
   php artisan migrate:fresh --seed
   php artisan storage:link
   ```
5. **Subir os servidores em desenvolvimento:**
   - Backend API: `cd backend && php artisan serve --port=8000`
   - Frontend React + Vite (na raiz): `npm run dev -- --port 5173 --strictPort`

---

## 5. Variáveis de Ambiente Críticas (`.env`)
| Variável | Finalidade |
|---|---|
| `APP_ENV`, `APP_DEBUG` | `local`/`true` em dev; `production`/`false` na Hostinger |
| `APP_TIMEZONE`, `APP_LOCALE` | `America/Sao_Paulo` e `pt_BR` |
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Conexão MySQL 8.4 (utf8mb4) |
| `SANCTUM_STATEFUL_DOMAINS` | Domínios SPA confiáveis para cookies HTTP-only |
| `SESSION_DOMAIN`, `SESSION_SECURE_COOKIE` | Escopo de cookie (`true` em HTTPS) |
| `CORS_ALLOWED_ORIGINS` | Lista separada por vírgula de origens frontend permitidas |
| `PAYMENT_WEBHOOK_SECRET` | Segredo HMAC-SHA256 (`X-Webhook-Signature`) para webhooks de pagamento |
| `META_WHATSAPP_VERIFY_TOKEN`, `META_WHATSAPP_APP_SECRET`, `META_WHATSAPP_ACCESS_TOKEN` | Credenciais oficiais Meta Cloud API (nunca expostas ao browser) |

---

## 6. Autenticação, Sessões e Controle RBAC
- Suporta **SPA Stateful Cookie (HTTP-only + CSRF via `/sanctum/csrf-cookie`)** para o navegador e **Bearer Token expirável (`expiration => 120` min)** para clientes mobile/integradores (`issue_token: true`).
- `AdminLoginPage.tsx` e `AuthSecurityContext.tsx` NÃO persistem tokens de sessão em `localStorage`; validam sessão ativa via `GET /api/v1/auth/me`.
- Rate limiting: rota `/auth/login` limitada a `10 req/min` por IP+e-mail (`RateLimiter::for('login')`).
- Matriz RBAC no backend (`Permission` -> `Role` -> `User`):
  - `proprietario` (`is_system_owner = true`): acesso irrestrito via `Gate::before`, protegido contra auto-bloqueio/exclusão do último proprietário ativo (`409 LAST_OWNER_PROTECTED`).
  - `gerente`, `financeiro`, `vendedor`, `estoquista`, `atendente`: permissões granulares por módulo (`produtos.*`, `pedidos.*`, `pagamentos.*`, `financeiro.*`, `usuarios.*`, `whatsapp.*`, etc.).

---

## 7. Catálogo de Endpoints `/api/v1` (73 Rotas)
### Público & Loja Virtual
- `GET /api/v1/health` — Diagnóstico de saúde e versão da API.
- `GET /api/v1/store/bootstrap` — Dados iniciais da loja, categorias, banners, páginas e settings públicos.
- `GET /api/v1/categories` — Categorias ativas com contagem de produtos.
- `GET /api/v1/products`, `GET /api/v1/products/{idOrSlug}` — Catálogo com busca, filtro por categoria, ofertas, ordenação e variações.
- `POST /api/v1/coupons/validate` — Validação server-side de cupom e frete.
- `GET /api/v1/logistics/methods`, `POST /api/v1/logistics/quote` — Modalidades e cotação de frete por CEP/peso/subtotal.
- `GET /api/v1/payments/methods` — Modalidades ativas e condições de parcelamento.
- `POST /api/v1/customers` — Cadastro de cliente da loja.
- `POST /api/v1/orders` — Criação atômica de pedido com **recalculo obrigatório de preços no servidor**, dedução de estoque com lock e `Idempotency-Key`.

### Autenticação (`Rate Limiter: login`)
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/forgot-password` / `POST /api/v1/auth/reset-password`
- `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/sessions`, `DELETE /api/v1/auth/sessions/{tokenId}`

### Webhooks Assinados (Sem Autenticação de Sessão — Proteção Criptográfica HMAC)
- `POST /api/v1/webhooks/payments/{provider}` — Valida `X-Webhook-Signature` (HMAC-SHA256); despacha `ProcessPaymentWebhookJob` idempotente.
- `GET|POST /api/v1/webhooks/meta-whatsapp` — Handshake `hub_verify_token` e assinatura `X-Hub-Signature-256`.

### Administrativo (Protegido por `auth:sanctum` + `permission:*` / `can:finance.*`)
- **Catálogo & Aparência:** `POST|PUT|DELETE /api/v1/products`, `POST /api/v1/products/{product}/images`, `POST|PUT /api/v1/categories`, `PUT /api/v1/appearance`.
- **Estoque & Fornecedores:** `GET /api/v1/inventory`, `GET|POST /api/v1/inventory/movements`, `GET|POST /api/v1/suppliers`, `GET /api/v1/purchase-orders`, `POST /api/v1/purchase-orders/{id}/receive`.
- **Clientes & Pedidos:** `GET|PUT /api/v1/customers*`, `GET /api/v1/orders*`, `POST /api/v1/orders/{id}/approve`, `POST /api/v1/orders/{id}/cancel`.
- **Pagamentos & Logística:** `GET /api/v1/payments`, `POST /api/v1/payments/{id}/confirm`, `POST /api/v1/payments/{id}/refund`, `GET /api/v1/logistics/zones`, `GET /api/v1/logistics/shipments`, `PUT /api/v1/logistics/shipments/{id}/status`.
- **Financeiro & BI:** `GET /api/v1/finance/dashboard`, `/transactions`, `/cash-flow`, `POST /api/v1/finance/incomes`, `/expenses`, `/transfers`, `/cash-registers/{id}/close`, `GET /api/v1/reports/executive`, `POST /api/v1/reports/goals`.
- **Segurança & Configurações:** `GET|POST /api/v1/users`, `PATCH /api/v1/users/{id}/status`, `GET|POST /api/v1/roles`, `PUT /api/v1/roles/{id}/permissions`, `GET /api/v1/audit-logs`, `GET /api/v1/settings`, `PUT /api/v1/settings/{section}`, `PUT /api/v1/integrations/{code}`.
- **WhatsApp Business:** `GET /api/v1/whatsapp/conversations`, `GET /api/v1/whatsapp/conversations/{id}/messages`, `POST /api/v1/whatsapp/messages`, `PATCH /api/v1/whatsapp/conversations/{id}/assign`, `GET /api/v1/whatsapp/templates`, `PUT /api/v1/whatsapp/consents`.

---

## 8. Uploads, Filas, Testes e Backups
- **Uploads (`ProductController::uploadImage`):** valida `image`, extensões `jpg,jpeg,png,webp`, limite 5 MB, grava em disco privado/público controlado com nome gerado aleatoriamente.
- **Filas:** configure `QUEUE_CONNECTION=database` em produção para desacoplar webhooks e envios WhatsApp, respeitando sempre consentimento LGPD (`CommunicationConsent`).
- **Testes automatizados:** execute `cd backend && php artisan test` (cobre Feature e Unit tests com SQLite `:memory:`).
- **Backups:** agende dump lógico diário (`mysqldump --single-transaction`) + cópia incremental de `storage/app/public`.

---

## 9. Arquitetura Preparada para Comercialização Multi-Segmento
As tabelas centrais separam claramente **Core de E-commerce/ERP** (usuários, RBAC, pedidos, estoque, pagamentos, financeiro, auditoria) das **Extensões Configuráveis de Domínio Moveleiro**:
- Especificações dimensionais (`height_cm`, `width_cm`, `depth_cm`, `material`, `color`, `made_to_order`) e montagem/entregas específicas ficam em colunas/tabelas desacopladas (`product_attributes`, `shipping_zones`, `store_settings`), permitindo evoluir futuramente para isolamento por `tenant_id` caso a plataforma seja licenciada como SaaS multi-loja ou adaptada a outros segmentos de varejo físico/online.
