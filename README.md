# MeuLar Móveis — Plataforma Completa de E-commerce e ERP Administrativo

Plataforma profissional de loja virtual e gestão administrativa modular construída com **React + Vite + TypeScript + Tailwind CSS** no frontend e **PHP 8.2+ + Laravel 12 + Sanctum** preparado para **MySQL 8.4** no backend.

---

## 1. Arquitetura do Projeto

- **Frontend (`/src`, `/public`, `index.html`):**
  - Loja virtual responsiva (Home, Catálogo, Ofertas, Página de Produto, Carrinho, Checkout, Rastreio, Área do Cliente e Páginas Institucionais).
  - Painel administrativo em `/admin` com carregamento sob demanda (`React.lazy`), TanStack Query, Recharts e Lucide React.
  - Módulos completos: Dashboard Executivo, Produtos, Categorias/Subcategorias, Estoque, Fornecedores/Compras, Clientes, Pedidos, Pagamentos, Entregas/Logística, Cupons/Campanhas, Editor Visual da Home, Financeiro/Fluxo de Caixa, Relatórios/BI, WhatsApp Business, Usuários/Permissões RBAC e Configurações.
- **Backend (`/backend`):**
  - API REST em `/api/v1` (73 rotas registradas) com autenticação **Laravel Sanctum** (SPA Cookie HTTP-only + Bearer Token expirável), Rate Limiting, RBAC por permissões no servidor, transações ACID com `lockForUpdate()`, cálculo de preços/cupons/frete exclusivamente no servidor, idempotência e log de auditoria.

---

## 2. Pré-requisitos Locais

- **Node.js** 18+ e **npm**
- **PHP** 8.2+ com extensões: `bcmath`, `ctype`, `curl`, `dom`, `fileinfo`, `mbstring`, `openssl`, `pdo_mysql`, `pdo_sqlite`, `tokenizer`, `xml` (e `gd` ou `imagick` recomendado em produção)
- **Composer** 2+
- **Banco de dados:** MySQL 8.4 em produção/homologação (ou SQLite local em desenvolvimento quando MySQL não estiver em execução)

---

## 3. Instalação e Execução Local

### Frontend (Raiz)
```bash
npm install
cp .env.example .env
npm run dev -- --port 5173 --strictPort
```
> O arquivo `vite.config.ts` já proxia `/api`, `/sanctum` e `/storage` para `http://127.0.0.1:8000` durante o desenvolvimento.

### Backend (`/backend`)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve --port=8000
```
> **Observação de Segurança:** O seeder demonstrativo (`DemoCatalogSeeder`) é executado apenas fora de produção (`! app()->isProduction()`). Em produção, execute exclusivamente `php artisan db:seed --class=ProductionBootstrapSeeder --force` e crie seu usuário Proprietário inicial via CLI seguro. Consulte [backend/docs/HOSTINGER_DEPLOY.md](backend/docs/HOSTINGER_DEPLOY.md).

---

## 4. Testes Automatizados e Build

### Backend (PHPUnit)
```bash
cd backend
php artisan test
```
Cobertura incluída: autenticação, bloqueio de conta, RBAC, proteção ao último Proprietário, CRUD de produtos/upload seguro, cálculo de preço/cupom/estoque no servidor, idempotência de pedidos, confirmação/reembolso/webhook HMAC-SHA256, financeiro, WhatsApp restrito/LGPD, proteção XSS na aparência e isolamento de ambiente de produção.

### Frontend (TypeScript + Produção Vite)
```bash
npm run lint
npm run build
```

---

## 5. Ambientes Separados
| Ambiente | Objetivo | Banco | Observações |
|---|---|---|---|
| **Desenvolvimento** | Trabalho local (`localhost`) | SQLite local ou MySQL 8.4 local | `APP_DEBUG=true`, seeders de demonstração permitidos |
| **Homologação** | Validação pré-go-live | Banco dedicado de staging | `APP_DEBUG=false`, webhooks/gateways somente em **sandbox**, bloqueado para indexação |
| **Produção (Hostinger)** | Loja em operação real | MySQL 8.4 exclusivo | HTTPS obrigatório, `APP_ENV=production`, `APP_DEBUG=false`, `.env` fora da árvore pública |

---

## 6. Documentação Complementar
- [Documentação Técnica e Referência da API](backend/docs/ARCHITECTURE_AND_API.md)
- [Guia Passo a Passo de Publicação na Hostinger](backend/docs/HOSTINGER_DEPLOY.md)
- [Política de Backup e Teste de Restauração](backend/docs/BACKUP_AND_RECOVERY.md)
- [Manual do Lojista e Preparação para Comercialização (Hotmart)](backend/docs/HOTMART_COMERCIALIZACAO.md)
- [Coleção Postman v2.1](backend/docs/postman_collection.json)

---

## 7. Solução de Problemas Comuns
1. **Erro 419 / CSRF ou Cookie não salvo no login Admin:** Verifique `SANCTUM_STATEFUL_DOMAINS`, `CORS_ALLOWED_ORIGINS` e se ambos frontend e API compartilham HTTPS e o mesmo domínio raiz (`SESSION_DOMAIN=.seudominio.com.br`).
2. **Imagens enviadas retornam 404:** Confirme que `php artisan storage:link` foi executado dentro de `backend/` e que o `Document Root` aponta para `backend/public`.
3. **Hostinger Shared Hosting sem suporte a `MySQL 8.4`:** Alguns planos compartilhados utilizam MySQL 8.0 ou MariaDB 10.6+; verifique no hPanel antes da implantação e mantenha colunas JSON/índices compatíveis conforme documentado em [HOSTINGER_DEPLOY.md](backend/docs/HOSTINGER_DEPLOY.md).
