# Guia de Deploy em Produção — Hostinger (MySQL 8.4 + Laravel API + React SPA)

Este roteiro detalha a publicação segura da plataforma **MeuLar Móveis** na infraestrutura Hostinger (tanto em **Plano Cloud / Business Shared Hosting** quanto em **VPS Ubuntu**).

---

## 1. Requisitos de Ambiente e Extensões PHP
No painel **hPanel -> Avançado -> Configuração PHP**, selecione **PHP 8.2** ou **8.3** e confirme que as seguintes extensões estão ativas:
- `pdo_mysql`, `mysqli`, `mbstring`, `openssl`, `bcmath`, `ctype`, `curl`, `dom`, `xml`, `fileinfo`, `gd` (ou `imagick`), `json`, `tokenizer`, `zip`.

---

## 2. Banco de Dados MySQL 8.4 na Hostinger
1. Acesse **hPanel -> Bancos de Dados -> Gerenciamento**.
2. Crie um banco MySQL (ex.: `u123456789_meular`) e um usuário dedicado com privilégios completos apenas sobre esse banco.
3. No `.env` de produção do backend, configure:
   ```env
   APP_NAME="MeuLar Móveis"
   APP_ENV=production
   APP_DEBUG=false
   APP_URL=https://api.seudominio.com.br
   APP_TIMEZONE=America/Sao_Paulo
   APP_LOCALE=pt_BR

   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=u123456789_meular
   DB_USERNAME=u123456789_admin
   DB_PASSWORD="SENHA_FORTE_GERADA"
   ```

---

## 3. Estratégia de Pastas e Document Root (Sem Expor `.env`)
Nunca coloque os arquivos internos do Laravel diretamente dentro de `public_html/` onde `.env` possa ser lido via HTTP.

### Opção A (Recomendada — Subdomínio da API `api.seudominio.com.br` + Domínio Principal SPA)
1. Suba o frontend compilado (`npm run build` -> pasta `dist/`) para `public_html/`.
   - Adicione `.htaccess` em `public_html/` redirecionando rotas do React Router (`/admin/*`, `/produto/*`) para `/index.html` (exceto arquivos reais e `/storage` ou `/api` se proxied).
   - No `.env` de build do frontend: `VITE_API_URL=https://api.seudominio.com.br/api/v1`.
2. Suba a pasta `backend/` fora de `public_html` (ex.: `domains/api.seudominio.com.br/backend/`).
3. Aponte o **Document Root** do subdomínio `api.seudominio.com.br` exatamente para `.../backend/public`.

### Opção B (Mesmo Domínio com `/api` + SPA — Requer Reverse Proxy ou Pasta Linkada)
- Caso hospede tudo sob um único domínio em Shared Hosting, publique o build SPA em `public_html/` e crie um symlink de `public_html/api-laravel` -> `backend/public` (ou rotas rewrite específicas) garantindo que `.env`, `storage/`, `vendor/` e `app/` fiquem fora da árvore pública.

---

## 4. Domínios, Cookies Sanctum, CORS e HTTPS
Em `backend/.env` de produção, ajuste rigorosamente:
```env
SANCTUM_STATEFUL_DOMAINS=seudominio.com.br,www.seudominio.com.br,api.seudominio.com.br
SESSION_DOMAIN=.seudominio.com.br
SESSION_SECURE_COOKIE=true
CORS_ALLOWED_ORIGINS=https://seudominio.com.br,https://www.seudominio.com.br
```
- **SSL/HTTPS obrigatório:** Ative o certificado SSL gratuito Let's Encrypt no hPanel para o domínio principal e subdomínio `api`. Cookies HTTP-only `Secure` não funcionam em HTTP sem TLS em navegadores modernos.

---

## 5. Comandos Iniciais via SSH na Hostinger
```bash
cd ~/domains/api.seudominio.com.br/backend
composer install --no-dev --optimize-autoloader
php artisan key:generate --force
php artisan migrate --force
php artisan db:seed --class=ProductionBootstrapSeeder --force
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
```
> **IMPORTANTE:** Em `APP_ENV=production`, `DemoCatalogSeeder` é automaticamente ignorado para não popular produtos ou usuários demonstrativos (`Demo@2026!`) em produção. Cadastre o usuário Proprietário inicial via CLI seguro (`php artisan tinker` ou migration/command dedicado com senha forte) e altere a senha no primeiro login.

---

## 6. Filas e Agendamentos (Shared Hosting vs VPS)
- **Em VPS Hostinger (Supervisor):** configure um daemon permanente:
  ```ini
  [program:meular-worker]
  command=php /var/www/meular/backend/artisan queue:work database --sleep=3 --tries=3 --max-time=3600
  autostart=true
  autorestart=true
  ```
- **Em Hospedagem Compartilhada (sem Supervisor):** no painel **hPanel -> Avançado -> Cron Jobs**, cadastre execução a cada minuto para scheduler e fila com parada limpa:
  ```bash
  * * * * * cd ~/domains/api.seudominio.com.br/backend && php artisan schedule:run >> /dev/null 2>&1
  * * * * * cd ~/domains/api.seudominio.com.br/backend && php artisan queue:work database --stop-when-empty --tries=3 >> /dev/null 2>&1
  ```

---

## 7. Checklist Pós-Deploy
1. Verificar `GET https://api.seudominio.com.br/api/v1/health` retornando `200 OK`.
2. Confirmar que `https://api.seudominio.com.br/.env` retorna **404/403** (nunca exposto).
3. Testar `/sanctum/csrf-cookie` e login administrativo com cookie HTTP-only e auditoria gravada em `audit_logs`.
4. Configurar segredos reais no `.env` apenas quando ativar gateway de pagamento (`PAYMENT_WEBHOOK_SECRET`) e WhatsApp Meta Cloud API (`META_WHATSAPP_*`).
5. Configurar backup automático diário do MySQL no hPanel + backup de `backend/storage/app/public`.
