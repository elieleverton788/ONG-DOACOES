# ONG Doações — Sistema de Gestão de Doações

Aplicação web em **Node.js + Express + Sequelize + PostgreSQL (Supabase) + EJS + Bootstrap**.

## Como rodar (Windows / Linux / Mac)

1. Descompacte o projeto e abra a pasta no terminal.
2. Instale as dependências:
   ```
   npm install
   ```
3. Crie o arquivo `.env` a partir do modelo e preencha:
   ```
   copy .env.example .env      (Windows)
   cp .env.example .env        (Linux/Mac)
   ```
   - `DATABASE_URL`: no Supabase, *Project Settings → Database → Connection string* (use **Session pooler**).
     Se a senha tiver caracteres especiais (`@ # / :`), codifique-os (`@` vira `%40`).
   - `SESSION_SECRET`: um texto longo e aleatório.
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD`: acesso do administrador inicial.
4. Inicie:
   ```
   npm run dev
   ```
   Na primeira execução o sistema cria as tabelas, os papéis (Administrador e Voluntário),
   as permissões, o usuário administrador e algumas categorias. Acesse http://localhost:3000.

Scripts: `npm run dev` (desenvolvimento), `npm start` (produção), `npm run seed` (recria permissões/papéis padrão).

## Estrutura

```
src/
  config/       database.js (Sequelize), resources.js (CRUDs e permissões)
  models/       Role, Permission, User, VolunteerProfile, Donor, Category, Product,
                Donation, Family, Delivery + junções RolePermission, DonationItem, DeliveryItem
  middlewares/  sessão, CSRF, login, permissões
  controllers/  auth, crud genérico, doações, entregas, dashboard
  routes/  views/  public/
```

## Regras de negócio

- **Autenticação**: login por e-mail/senha (bcrypt), sessão armazenada no banco, proteção CSRF, limite de tentativas.
- **Autorização**: cada papel tem permissões `<recurso>.view` e `<recurso>.manage`. O Administrador pode editar
  as permissões de cada papel em *Administração → Papéis e permissões* (vale no próximo carregamento de página).
- **Doação**: registra os itens e **soma** as quantidades ao estoque. Excluir uma doação estorna o estoque
  (bloqueado se o saldo atual for menor que o doado). Doações não são editáveis: exclua e lance novamente.
- **Entrega**: ao registrar, os itens são **separados** (baixados do estoque) — bloqueado se faltar estoque.
  Status: `separada` → `entregue` ou `cancelada` (cancelar devolve os itens ao estoque).
  Só entregas canceladas podem ser excluídas.
- **Dashboard**: doações recebidas, unidades doadas, itens em estoque, famílias atendidas,
  entregas por status, produtos com estoque baixo e últimos movimentos.

## Segurança

- Nunca envie o `.env` ao GitHub (já está no `.gitignore`).
- Troque a senha do administrador após o primeiro acesso.
- Em produção defina `NODE_ENV=production` e um `SESSION_SECRET` forte (cookies passam a exigir HTTPS).

## Interface React (Vite) — etapa 8 do documento

Interface complementar, moderna e responsiva, que usa a **mesma sessão, permissões e regras de estoque**
do sistema principal por meio de uma API JSON (`/api`). Telas: login, dashboard, estoque (busca e filtro de
estoque baixo), doações (listar e registrar), entregas (listar, filtrar, criar, marcar como entregue/cancelar)
e famílias (consulta). Cadastros e administração continuam no sistema completo (link "Sistema completo" no menu).

**Usar (já vem compilada):** rode `npm run dev` e acesse http://localhost:3000/app

**Recompilar após alterar o código React:**
```
npm run build:client
```

**Desenvolvimento com recarga automática:** em dois terminais:
```
npm run dev            # API + sistema completo (porta 3000)
npm run client:dev     # React (porta 5173) -> http://localhost:5173/app/
```
Estrutura: `client/src/` (`api.js`, `auth.jsx`, `components.jsx`, `pages/`). Regras de estoque ficam em
`src/services/stockService.js` e valem para as duas interfaces.
