# Política de Backup, Retenção e Recuperação de Desastres — MeuLar Móveis

Nenhum backup deve ser considerado válido até que sua **restauração completa** seja testada em ambiente isolado. Nunca armazene a única cópia de backup no mesmo servidor da aplicação.

---

## 1. Escopo Obrigatório do Backup
1. **Banco de Dados MySQL:** todos os registros transacionais (`orders`, `payments`, `financial_transactions`, `customers`, `products`, `audit_logs`, `store_settings`, etc.).
2. **Arquivos e Mídias Enviadas (`backend/storage/app/public/`):** fotos de produtos, variações, banners, logotipos, documentos anexados.
3. **Configurações Protegidas:** cópia criptografada do `.env` de produção armazenada em cofre de segredos offline/privado (nunca no Git).

---

## 2. Frequência e Retenção Recomendadas
| Ativo | Frequência | Retenção | Armazenamento Externo |
|---|---|---|---|
| **Banco MySQL** | Diária automática (madrugada) + antes de cada deploy | 7 diários, 4 semanais, 3 mensais | Storage externo (Google Drive criptografado / S3 / download local seguro) |
| **Mídias (`storage/app/public`)** | Semanal incremental + espelho diário quando houver upload intenso | 30 dias | Bucket S3/R2 ou sincronização SFTP externa |
| **Release/Código** | A cada versão publicada | Histórico de tags privadas no Git | Repositório privado |

---

## 3. Comandos de Backup Manual / Cron (VPS ou SSH Hostinger)
```bash
# 1. Dump consistente sem travar leituras (MySQL/InnoDB)
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
mysqldump --single-transaction --routines --triggers -u DB_USER -p DB_NAME | gzip > ~/backups/db_meular_${TIMESTAMP}.sql.gz

# 2. Compactação das mídias enviadas pelos lojistas
tar -czf ~/backups/media_meular_${TIMESTAMP}.tar.gz -C ~/domains/api.seudominio.com.br/backend/storage/app public
```

---

## 4. Procedimento de Teste de Restauração (Mensal / Pré-Deploy)
1. Provisionar banco temporário isolado (`meular_restore_test`).
2. Restaurar o arquivo `.sql.gz`:
   ```bash
   gunzip < db_meular_YYYYMMDD_HHMMSS.sql.gz | mysql -u USER -p meular_restore_test
   ```
3. Extrair as mídias em diretório de teste e conferir permissões e integridade das imagens.
4. Validar contagem de linhas de `orders`, `payments`, `financial_transactions` e `products`, além de rodar `php artisan migrate:status` contra o banco restaurado.
5. Registrar data, responsável e resultado do teste de restauração.
