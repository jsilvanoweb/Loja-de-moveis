# Guia de Comercialização e Manual do Lojista — Arquitetura Multi-Segmento

Este guia organiza o projeto para futuras vendas de licenças independentes (ex.: Hotmart), permitindo que cada comprador implante **sua própria instância isolada** (banco, `.env`, domínio e identidade visual exclusivos), sem compartilhamento de dados entre lojas.

---

## 1. Isolamento Entre Compradores (Arquitetura White-Label / Independente)
- Cada comprador recebe:
  - Código-fonte frontend + backend sem `.env` preenchido nem credenciais pré-configuradas.
  - Banco MySQL próprio e `APP_KEY` recém-gerada na instalação (`php artisan key:generate --force`).
  - Seeder neutro `ProductionBootstrapSeeder` (que cria apenas estrutura de permissões, departamentos e contas financeiras base sem dados de clientes reais).
- Nunca distribua arquivos `.env` reais, dumps com clientes ou tokens privados no pacote ZIP/repositório entregue ao comprador.

---

## 2. Adaptação para Outros Segmentos Comerciais
Embora entregue pré-configurado para **Móveis e Decoração**, os módulos centrais foram separados das especificidades do segmento:
1. **Personalização Visual (`/admin/aparencia` e `/admin/configuracoes`):**
   - Logotipo, paleta de cores, tipografia, slogans, barra superior, banners da Home e textos institucionais podem ser alterados sem editar código-fonte.
   - A propriedade `theme_key` em `homepage_settings` permite salvar variações de tema e alternar entre rascunho e versão publicada.
2. **Catálogo e Atributos:**
   - Campos de mobiliário (dimensões, material, prazo sob encomenda, montagem) podem ser usados opcionalmente ou estendidos via `product_attributes` e `seo_meta` para eletrônicos, moda, casa/construção ou cosméticos.

---

## 3. Manual Rápido do Lojista & Administrador
1. **Primeiro Acesso Seguro:** Após implantar em produção e criar o usuário Proprietário via SSH, acesse `/admin/login`, revise os dados da empresa em **Configurações** e ative suas categorias e formas de envio/pagamento.
2. **Cadastro de Produtos e Estoque:** Defina SKU único, preço de venda, preço promocional, custo e estoque mínimo. Movimentações manuais ficam registradas no histórico auditável.
3. **Gestão de Pedidos & Pagamentos:** Nunca altere o pagamento como aprovado manualmente sem confirmar o crédito no intermediador real; webhooks HMAC atualizam status e contas financeiras automaticamente.
4. **Publicação de Campanhas e Home:** Utilize o modo rascunho em **Aparência da Loja** para revisar banners e layout antes de publicar para todos os visitantes.
5. **Segurança da Equipe:** Crie contas individuais em **Usuários e Permissões** aplicando o perfil adequado (Vendedor, Estoquista, Financeiro, Atendimento) em vez de compartilhar o acesso de Proprietário.

---

## 4. Guia de Atualizações Seguras para Clientes
1. Executar backup completo do banco e de `backend/storage/app/public`.
2. Atualizar código preservando `.env` e `storage/`.
3. Rodar `composer install --no-dev --optimize-autoloader`, `php artisan migrate --force` e limpar/recompilar caches (`php artisan optimize`).
4. Subir novo build `dist/` do frontend (`npm run build`) validando `APP_URL` / `VITE_API_URL`.
