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

`SUPABASE_KEY` deve ser a chave secreta de servidor do Supabase (`service_role`/secret key, com acesso administrativo ao banco), mantida em segredo e nunca exposta ao BKO. A API consulta papéis e gerencia perfis apesar das políticas RLS; usar a chave pública `anon` pode causar o erro “Não foi possível carregar as permissões do usuário.” Não use `NEXT_PUBLIC_` nesta chave.

Execute as migrations em `supabase/migrations/` no SQL Editor do projeto Supabase, em ordem pelo nome do arquivo. Elas criam e atualizam as tabelas, triggers e políticas RLS; não inserem dados de demonstração. A migration inicial usa IDs inteiros para categorias para manter compatibilidade com a tabela `categories` legada; não converta nem apague os IDs já cadastrados. A migration `20261115000000_ensure_raw_message_content.sql` garante as colunas usadas pela API em `raw_messages` sem apagar registros e solicita a atualização do cache do PostgREST. Em registros antigos, `user_id` e `content` permanecem nulos, `status` recebe `pending` e `created_at` recebe a data atual. Se existir a coluna legada `original_text`, os valores existentes são copiados para `content` quando vazio, e a coluna deixa de ser obrigatória para novos registros.

Crie uma conta pelo BKO, confirme o e-mail e promova essa conta a administradora pelo SQL Editor. Substitua pelo e-mail da conta já confirmada:

```sql
update public.profiles
set role = 'admin'
from auth.users
where profiles.id = auth.users.id
  and lower(auth.users.email) = lower('seu-email@exemplo.com')
returning profiles.id, auth.users.email, profiles.role;
```

O resultado deve retornar exatamente uma linha com o perfil promovido. Se a migration falhar ou já tiver sido executada parcialmente, pare e verifique a mensagem antes de tentar novamente; `create table if not exists` não converte automaticamente colunas existentes. Se não retornar linhas, confirme que a conta já existe em `auth.users` e que o perfil correspondente existe em `public.profiles`. Saia e entre novamente no BKO para atualizar a sessão. A conta administradora poderá abrir **Usuários** e editar nome, telefone, biografia e papel (membro, moderador ou administrador). Administradores não podem remover o próprio papel.

Entre como administrador e cadastre as categorias no painel. O cadastro pode exigir confirmação de e-mail conforme as configurações de Auth do Supabase. Para banco com tabelas existentes, revise o schema atual antes de aplicar a migration: `create table if not exists` não altera tabelas preexistentes.

## Responsabilidades e endpoints

- `auth`: cadastro, login, renovação de sessão, usuário atual e logout por cookies HTTP-only.
- `ads`: vitrine (`GET /ads`), CRUD dos anúncios próprios, ingestão e fila/decisão de moderação.
- `categories`: consulta pública e CRUD restrito a moderadores.
- `users/profile`, `shops/my-shop`: leitura e edição dos dados do usuário autenticado.
- `admin/users`: listagem e edição de perfis e papéis, restrita a administradores.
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
