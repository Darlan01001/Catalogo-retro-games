# The Arcade Archive

Catálogo de jogos retrô full-stack: uma interface no navegador consome uma API própria em Node.js/Express, com banco PostgreSQL (Supabase) e login com Google (Firebase Authentication).

## Integrantes

- **Darlan Dias**

**Disciplina:** Desenvolvimento Web (FACET-SNP-307) • UNEMAT Sinop • 2026/2
**Avaliação:** Avaliação Final — Aplicação Full-Stack Integrada (Frontend + Backend)

## Tema e descrição

O **The Arcade Archive** reúne jogos clássicos de fliperamas e consoles domésticos. Cada jogo tem título, gênero, ano, plataformas, resumo, descrição, desenvolvedora, publicadora, capa, galeria de imagens e fonte histórica.

- Ao abrir o site, uma **tela de entrada** oferece o login com o Google ou o acesso sem login.
- Ao clicar na capa de um jogo, abre um **carrossel** com a capa e as demais imagens da galeria.
- **Visitantes** podem consultar o catálogo, buscar, filtrar por gênero e plataforma, ordenar e abrir os detalhes de cada jogo.
- **Usuários logados com o Google** podem cadastrar jogos e **editar ou excluir apenas os jogos que cadastraram**. A API responde `403` para quem tentar alterar o jogo de outra pessoa.

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Frontend | HTML semântico, CSS próprio, Bootstrap 5.3 e Bootstrap Icons, JavaScript (ES Modules, `fetch` com `async/await`, manipulação do DOM) |
| Autenticação | Firebase Authentication — login com Google (`signInWithPopup`) no frontend e `firebase-admin` (`verifyIdToken`) no backend |
| Backend | Node.js, Express 5 (`express.Router`), `cors`, `dotenv`, `nodemon` |
| Banco de dados | PostgreSQL na Supabase, acessado com o pacote `pg` (pool de conexões) |

> **Por que PostgreSQL e não MySQL?** O item 4.2 da avaliação aceita outro SGBD desde que o README explique como criá-lo e executá-lo (seção abaixo). O pool `Pool` do pacote `pg` cumpre o mesmo papel do pool do `mysql2/promise` visto em sala, e todas as consultas continuam parametrizadas (`$1`, `$2`… no lugar de `?`).

## Estrutura do repositório

```text
.
├── README.md
├── testes.http                 ← requisições de teste (extensão REST Client do VS Code)
├── frontend/
│   ├── index.html
│   ├── css/arcade.css
│   └── js/
│       ├── config.js           ← endereço da API e configuração pública do Firebase
│       ├── auth.js             ← login/logout com Google e token
│       ├── api.js              ← todas as chamadas fetch à API
│       └── main.js             ← tela: listagem, filtros, formulário, exclusão, avisos
└── backend/
    ├── package.json            ← "type": "module" e script "dev" com nodemon
    ├── server.js               ← middlewares + rotas + listen
    ├── .env.example            ← nomes das variáveis, sem valores reais
    ├── banco.sql               ← CREATE TABLE + dados de exemplo
    ├── db/postgres.js          ← pool de conexões
    ├── middlewares/
    │   ├── auth.js             ← verifica o token do Google (exigirLogin)
    │   └── erros.js            ← 404 de rota e erros não tratados
    ├── routes/                 ← jogos.js, saude.js
    └── controllers/            ← jogos.js (regras + SQL), saude.js
```

## Banco de dados

Duas tabelas relacionadas:

- **`usuarios`**: `id`, `firebase_uid` (único), `email`, `nome`, `foto_url`, `criado_em`. Um usuário é criado ou atualizado automaticamente no primeiro acesso autenticado.
- **`jogos`**: dados do jogo, a coluna `galeria` (`TEXT[]`, vetor com as URLs das imagens extras) + **`usuario_id` → `usuarios.id`** (chave estrangeira para quem cadastrou).

O `banco.sql` também insere um usuário "curador" e **12 jogos de exemplo**, cada um com capa e mais 2 imagens na galeria (esses jogos ficam somente leitura, pois pertencem ao curador).

### Criar o banco na Supabase

1. Crie um projeto em <https://supabase.com/dashboard> e anote a **senha do banco** definida na criação.
2. No projeto, abra **SQL Editor → New query**, cole todo o conteúdo de `backend/banco.sql` e clique em **Run**.
3. Clique em **Connect** (topo da página) → **Session pooler** e copie a URI **inteira**. Ela será a `DATABASE_URL` do `.env` (troque `[YOUR-PASSWORD]` pela senha do banco, sem os colchetes).

> O `banco.sql` recria as tabelas `jogos` e `usuarios` (apaga os dados delas) e ativa o **RLS** em ambas. Assim a API REST automática da Supabase não dá acesso às tabelas; os dados só são lidos e gravados pela API Express.

### Alternativa: PostgreSQL local

```bash
psql -U postgres -d postgres -f backend/banco.sql
```

No `.env`, use `DATABASE_URL=postgresql://postgres:SUA_SENHA@localhost:5432/postgres` e `DB_SSL=false`.

## Configurar o Firebase (login com Google)

1. Em <https://console.firebase.google.com>, crie um projeto.
2. **Authentication → Método de login**: ative o provedor **Google**.
3. **Authentication → Configurações → Domínios autorizados**: confirme `localhost` e adicione `127.0.0.1`.
4. **Configurações do projeto → Geral → Seus apps → Web (`</>`)**: registre um app e copie o objeto `firebaseConfig` para `frontend/js/config.js`. Esses valores são públicos e identificam o app; quem protege a API é o backend.
5. Anote o **ID do projeto** (Configurações do projeto → Geral). Ele vai na variável `FIREBASE_PROJECT_ID` do `.env`. O backend só precisa desse ID para validar os tokens: o `firebase-admin` confere a assinatura com as chaves públicas do Google, então **nenhuma chave secreta do Firebase é necessária**.

## Como executar

Pré-requisitos: **Node.js 20+**, o banco criado (seção acima) e o Firebase configurado.

### 1. Backend (API)

```bash
cd backend
npm install
cp .env.example .env      # no Windows: copy .env.example .env
```

Preencha o `.env`:

| Variável | O que colocar |
|---|---|
| `PORTA` | Porta da API (padrão `3000`) |
| `ORIGEM_FRONTEND` | Endereços do frontend liberados no CORS, separados por vírgula |
| `DATABASE_URL` | URI do Session pooler da Supabase, com a senha |
| `DB_SSL` | `true` na Supabase; `false` só para PostgreSQL local sem SSL |
| `FIREBASE_PROJECT_ID` | ID do projeto Firebase (o mesmo `projectId` do `frontend/js/config.js`; já vem preenchido com `arcade-archive`) |

```bash
npm run dev
```

Confira em <http://localhost:3000/saude>: a resposta deve ser `{"api":"ok","banco":"ok","jogos":12}`.

### 2. Frontend

Em outro terminal, sirva a pasta `frontend/` na porta **5500**:

```bash
cd frontend
npx serve -l 5500
```

Ou abra `frontend/index.html` com a extensão **Live Server** do VS Code. Acesse <http://localhost:5500>.

> Não abra o `index.html` direto pelo explorador de arquivos (`file://`): o login do Google e os módulos JavaScript precisam de um servidor HTTP. Bootstrap, ícones, fontes e capas são carregados da internet.

## Endpoints da API

URL base: `http://localhost:3000` • 🔒 = exige `Authorization: Bearer <ID token do Google>`

| Método e rota | Função | Status |
|---|---|---|
| `GET /saude` | Verifica se a API e o banco estão no ar | 200, 500 |
| `GET /jogos?busca=&categoria=&ordenar=&ordem=` | Lista jogos. `busca` procura no título, resumo e plataformas (`ILIKE`); `categoria` filtra pelo gênero; `ordenar` = `titulo` \| `ano` \| `criado_em`; `ordem` = `asc` \| `desc`. Tudo feito no SQL | 200, 500 |
| `GET /jogos/:id` | Busca um jogo | 200, 400, 404 |
| `POST /jogos` 🔒 | Cadastra um jogo. O dono vem do token, nunca do corpo | 201, 400, 401 |
| `PUT /jogos/:id` 🔒 | Atualiza um jogo (só o dono) | 200, 400, 401, 403, 404 |
| `DELETE /jogos/:id` 🔒 | Exclui um jogo (só o dono) | 204, 401, 403, 404 |

Corpo de `POST` e `PUT` (JSON):

```json
{
  "titulo": "Metroid",
  "categoria": "Ação e aventura",
  "ano": 1986,
  "plataformas": ["NES", "Famicom Disk System"],
  "resumo": "Samus Aran explora o planeta Zebes.",
  "descricao": "Opcional",
  "desenvolvedora": "Opcional",
  "publicadora": "Opcional",
  "imagem_url": "https://... (opcional)",
  "fonte_url": "https://... (opcional)",
  "galeria": ["https://...", "https://..."]
}
```

Obrigatórios: `titulo` (até 150), `categoria` (até 60), `ano` (inteiro entre 1950 e o ano atual), `plataformas` (vetor ou texto separado por vírgulas) e `resumo` (até 500). `galeria` é opcional: vetor (ou texto com uma URL por linha) de até 6 imagens extras, exibidas no carrossel junto com a capa. URLs precisam começar com `http://` ou `https://`. Erros de validação voltam com `400` e `{ "erro": "...", "detalhes": [...] }`.

## Autenticação escolhida

**Opção B — Firebase/Google (Aula 11).**

1. O frontend faz login com `signInWithPopup` e, antes de cada requisição protegida, obtém o ID token com `getIdToken()` (renovado automaticamente quando expira).
2. O token vai no cabeçalho `Authorization: Bearer <token>`.
3. O middleware `exigirLogin` (`backend/middlewares/auth.js`) valida o token com `verifyIdToken` (assinatura, validade e projeto, usando apenas o `FIREBASE_PROJECT_ID`). Sem token ou com token inválido, responde **401**.
4. Com o token válido, o `uid`, o e-mail, o nome e a foto do Google são gravados ou atualizados na tabela `usuarios`, e o `id` interno é usado como dono do jogo (`jogos.usuario_id`).
5. `PUT` e `DELETE` conferem se o jogo pertence ao usuário do token; caso contrário, **403**.

## Segurança

- Consultas sempre parametrizadas (`$1`, `$2`…); a ordenação usa uma lista fechada de colunas permitidas.
- O único segredo (a senha do banco, dentro da `DATABASE_URL`) fica no `.env`, fora do Git; o `.env.example` é versionado sem valores reais.
- CORS liberado apenas para os endereços de `ORIGEM_FRONTEND`.
- O frontend esconde os botões de escrita de quem não está logado e de quem não é o dono, mas a proteção real está na API (401/403).
- Textos vindos da API são escapados antes de entrar no HTML.

## Testes manuais

O arquivo [`testes.http`](testes.http) tem requisições prontas para a extensão **REST Client** do VS Code: rotas públicas, 404, 400, 401 sem token e com token inválido, CRUD completo e 403. Para as rotas protegidas, copie um ID token: faça login no site, abra o DevTools (F12) → aba **Network**, cadastre ou edite um jogo e copie o valor do cabeçalho `Authorization` (sem a palavra `Bearer`).

Roteiro pela interface:

1. Ao abrir o site aparece a **tela de entrada**: "Entrar com Google" ou "Continuar sem login".
2. Sem login, a lista aparece e os botões de escrita ficam ocultos (dá para entrar depois pelo botão do cabeçalho).
3. Entrar com o Google: nome, e-mail e foto aparecem no cabeçalho.
4. Cadastrar, editar (o mesmo formulário), buscar, ordenar e excluir (com confirmação): a lista atualiza sem recarregar a página.
5. Enviar o formulário vazio: os campos obrigatórios são destacados e nada é enviado.
6. Ao sair da conta ou quando o token expira (401), a tela de entrada volta com um aviso.
7. Derrubar a API (Ctrl+C), subir de novo e conferir que os dados continuam lá.

## Fontes e recursos

- Dados históricos: fontes indicadas no campo `fonte_url` de cada jogo.
- Capas, cenas e telas de título: [Libretro Thumbnails](https://github.com/libretro-thumbnails/libretro-thumbnails). As artes pertencem aos respectivos titulares.
- Interface: [Bootstrap 5.3.3](https://getbootstrap.com/), [Bootstrap Icons 1.11.3](https://icons.getbootstrap.com/) e as fontes [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) e [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk).
