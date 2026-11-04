# ISAC Conecta — API

API NestJS responsável por autenticação, autorização e todas as operações de dados da aplicação com o Supabase. O BKO chama esta API por HTTP; não acessa o banco diretamente.

## Configuração

Configure no ambiente da API:

```env
SUPABASE_URL=
SUPABASE_KEY=
PORT=3001
CORS_ORIGIN=http://localhost:3000
```

`SUPABASE_KEY` deve ser a chave de servidor utilizada pela API, mantida em segredo e nunca exposta ao BKO. Não use `NEXT_PUBLIC_` nesta chave.

Execute `supabase/migrations/20261104000000_initial_schema.sql` no SQL Editor do projeto Supabase. A migration cria as tabelas `profiles`, `shops`, `categories`, `ads` e `reports`, triggers e políticas RLS; não insere dados de demonstração.

Crie uma conta pelo BKO e promova o primeiro moderador pelo SQL Editor:

```sql
update public.profiles
set role = 'admin'
where email = 'moderador@exemplo.com';
```

Entre como moderador e cadastre as categorias no painel. O cadastro pode exigir confirmação de e-mail conforme as configurações de Auth do Supabase. Para banco com tabelas existentes, revise o schema atual antes de aplicar a migration: `create table if not exists` não altera tabelas preexistentes.

## Responsabilidades e endpoints

- `auth`: cadastro, login, renovação de sessão, usuário atual e logout por cookies HTTP-only.
- `ads`: vitrine (`GET /ads`), CRUD dos anúncios próprios, ingestão e fila/decisão de moderação.
- `categories`: consulta pública e CRUD restrito a moderadores.
- `users/profile`, `shops/my-shop`: leitura e edição dos dados do usuário autenticado.
- `reports`: criação autenticada e gerenciamento por moderadores.

Os endpoints autenticados derivam o usuário do token validado pela API; IDs de proprietário nunca são aceitos do cliente. A autorização de moderadores é verificada pela role do perfil.

## Executar e validar

```bash
npm install
npm run start:dev
npm run lint
npm run build
npm test
```
