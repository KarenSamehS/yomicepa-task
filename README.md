# Task Manager

A full-stack task manager. Users sign up and sign in. Each user can then add, edit, delete and complete their own tasks, and sign out.

- **Backend:** NestJS, Prisma and MySQL. JWT authentication in an httpOnly cookie, Swagger docs, and unit and end-to-end tests.
- **Frontend:** React, TypeScript, Vite and MUI. Uses TanStack Query, react-hook-form and zod, with component tests.
- **API collection:** Postman, in [`postman/`](postman/), with assertions on every request.

## Contents

- [Quick start](#quick-start)
- [Running the tests](#running-the-tests)
- [API](#api)
- [Project structure](#project-structure)
- [Design decisions and trade-offs](#design-decisions-and-trade-offs)
- [Testing approach](#testing-approach)
- [Known limitations and next steps](#known-limitations-and-next-steps)

## Quick start

### Prerequisites

- **Node.js 26.** See `.nvmrc`; this is the version the project is developed and tested with.
- **Docker with Docker Compose,** for the MySQL database.

The commands below work in bash and in PowerShell.

### 1. Start the database

```bash
docker compose up -d
```

This starts MySQL 8.4 on `127.0.0.1:3307`. It uses 3307 rather than 3306 so it doesn't clash with a MySQL you may already have installed. On first start it creates three databases:

- the app's database
- a shadow database for `prisma migrate dev`
- a test database for the e2e tests

To change the port or credentials, copy `.env.example` to `.env` in the repository root before the first start. Then use the same port and credentials in the three database URLs in `backend/.env` (step 2).

### 2. Start the API

```bash
cd backend
npm install
cp .env.example .env
```

`.env` needs a `JWT_SECRET` of at least 32 characters. It's deliberately empty in the example, so a publicly known secret can never end up in use. The API refuses to start until you set one. Generate one with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Paste the result after `JWT_SECRET=` in `backend/.env`. Then create the tables and start the API:

```bash
npm run db:deploy
npm run start:dev
```

- **API:** <http://localhost:3000/api>
- **Swagger docs:** <http://localhost:3000/api/docs>. Development only; disabled when `NODE_ENV=production`.

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open <http://localhost:5173> and create an account.

### Using other ports

The two apps must agree on each other's address:

- **API port:** if you change `PORT` in `backend/.env`, change `VITE_API_URL` in `frontend/.env` to match.
- **Frontend port:** the frontend always uses port 5173 (`strictPort`). If you serve it from another origin, set `CORS_ORIGIN` in `backend/.env` to that origin.

Restart a server after changing its `.env`.

## Running the tests

| Where | Command | What it runs |
| --- | --- | --- |
| `backend/` | `npm test` | Unit tests: services, DTO validation, password policy, config, cookies, error filter |
| `backend/` | `npm run test:e2e` | HTTP tests against the real app and a real MySQL database. Needs the database running. |
| `backend/` | `npm run lint` | oxlint with type-aware rules |
| `frontend/` | `npm test` | Component tests: the real routes and pages, against a fake API |
| `frontend/` | `npm run lint` | oxlint |
| `frontend/` | `npm run build` | Type-check and production build |

The e2e tests use `TEST_DATABASE_URL` from `backend/.env`. They apply the migrations to it and delete every row between tests. As a safeguard, they refuse to run unless the database name ends in `_test`.

### Postman

Import these two files into Postman:

- `postman/Task-Manager.postman_collection.json`
- `postman/Task-Manager.local.postman_environment.json`

Run the whole collection with the Runner, or send the requests one by one in order. Each run signs up new users with unique emails, so it can be repeated. Or run it from the command line against a running API:

```bash
npx newman run postman/Task-Manager.postman_collection.json -e postman/Task-Manager.local.postman_environment.json
```

The environment points at `http://localhost:3000/api`. Add `--env-var baseUrl=http://localhost:<port>/api` to use another port.

> **Rate limit:** sign-up and sign-in each allow 10 attempts per minute per IP address, counted separately. One run makes 4 sign-ups and 3 sign-ins, so a third run within a minute will get `429` responses on sign-up. Wait a minute, or restart the API, because the counter is kept in memory.

## API

Every route is under `/api`. All routes except sign-up, sign-in and sign-out need the auth cookie.

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/auth/signup` | Create an account and sign in (sets the cookie). `201`, or `409` if the email is taken. |
| `POST` | `/auth/signin` | Sign in (sets the cookie). `401` with a generic message for a wrong email or password. |
| `POST` | `/auth/signout` | Clear the cookie. `204`. Works even when the session has already expired. |
| `GET` | `/auth/me` | The signed-in user (`id`, `email`, `fullName`) |
| `GET` | `/tasks` | The user's tasks, newest first |
| `POST` | `/tasks` | Create a task: `title`, optional `description`. It starts incomplete. |
| `GET` | `/tasks/:id` | One task |
| `PATCH` | `/tasks/:id` | Change any of `title`, `description` (`null` clears it) and `isCompleted` |
| `DELETE` | `/tasks/:id` | Delete a task. `204`. |

Every error has the same shape:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["password must contain at least one number"],
  "path": "/api/auth/signup",
  "timestamp": "2026-12-16T09:00:00.000Z"
}
```

`message` is a list when there are several validation errors, so a form can show all of them. Unexpected errors return a generic `500`; the details are logged on the server, never sent to the client.

## Project structure

```
docker-compose.yml        MySQL for local development (+ docker/mysql/init: extra databases)
backend/
  prisma/                 schema.prisma and the migrations
  src/
    auth/                 sign-up/in/out, JWT strategy, cookie, password policy and hashing
    tasks/                task CRUD, always scoped to the signed-in user
    users/                user lookup and creation
    common/               error filter, shared DTOs and input trimming
    config/               environment variable validation
    app.setup.ts          global HTTP setup shared by main.ts and the e2e tests
  test/                   e2e tests
frontend/
  src/
    app/                  app shell: routes, layout (sidebar / top bar), query client (incl. 401 handling), theme
    components/           shared UI: brand mark, avatar, empty state, form error
    features/auth/        sign-in/up pages, route guards, session hooks
    features/tasks/       dashboard, task list, forms and dialogs
    lib/                  API client, error messages, text and date helpers
    test/                 fake API and render helpers for the tests
postman/                  API collection and local environment
```

## Design decisions and trade-offs

### Authentication

**The JWT is kept in an httpOnly cookie, not in localStorage.**

- **Why:** JavaScript can't read the cookie, so a cross-site scripting bug can't steal the token.
- **Cookie settings:**
  - `SameSite=Strict`: the browser never attaches the cookie to requests started by another site. This is the defence against cross-site request forgery.
  - `Path=/api`: the cookie is only sent to the API.
  - `Secure`: controlled by `COOKIE_SECURE`. It must be `true` in production and is `false` only for local HTTP.
- **Consequence:** the frontend can't see the token. It learns who is signed in from `GET /auth/me`.

**The frontend calls the API directly, cross-origin, with CORS credentials.**

- I chose this over a Vite dev proxy, so local development works the same way a deployment would.
- `localhost:5173` and `localhost:3000` count as the same *site*, because ports don't matter for SameSite, so the strict cookie is sent.
- **Deployment requirement:** the frontend and API must also be same-site in production, for example `app.example.com` and `api.example.com`. Otherwise `SameSite=Strict` stops the cookie from being sent.

**Tokens are stateless and last one hour** (`JWT_EXPIRES_IN_SECONDS`).

- **Limitation:** signing out clears the cookie, but a token that was copied before then stays valid until it expires. The server keeps no record of tokens, so it can't revoke one.
- **No refresh tokens:** after an hour the user signs in again.
- **Possible fixes:** a token denylist, or short-lived tokens plus refresh tokens. Either adds server-side state and complexity this project doesn't need yet.
- **Signing:** tokens are signed and verified with HS256 only, which blocks `alg: none` and algorithm-confusion attacks.

**Passwords**

- **Rules:** 8–64 characters, with at least one letter, one number and one special character. The rules are Unicode-aware: `é` is a letter and `٣` is a number.
- **All broken rules at once:** the API reports every broken rule, not just the first. The frontend checks the same rules before sending.
- **Byte limit:** bcrypt only uses the first 72 bytes of a password, so the API rejects passwords over 72 UTF-8 bytes. Otherwise, two long passwords sharing their first 72 bytes would both work.
- **Hashing:** `bcryptjs` at cost 12, about 0.5 s per hash.
  - I chose `bcryptjs` (pure JavaScript) over the native `bcrypt` package so installs never need a C++ build toolchain.
  - The cost is that it's slower per hash. For sign-in traffic that doesn't matter.

**Sign-in and sign-up messages**

- **Sign-in:** a wrong email and a wrong password give the same "Invalid email or password". For an unknown email, the API still runs a bcrypt comparison against a dummy hash, so the response time doesn't reveal whether the account exists. I wrote that on purpose but haven't measured the timing; no test covers it.
- **Sign-up:** a taken email *does* get a clear `409`. The form needs to say so, which means someone can find out whether an email is registered. The rate limit makes checking many emails slow.

**Rate limiting:** sign-up and sign-in each allow 10 requests per minute per IP address, counted separately for each endpoint. Limitations:

- The counter is kept in memory, so it resets when the API restarts and isn't shared between instances. Several instances would need a shared store such as Redis.
- Express's `trust proxy` isn't configured. Behind a reverse proxy, every client would appear to come from the proxy's address and share one limit. It must be configured for the actual proxy before deploying.

### Authorization

- **Ownership in every query:** every task query includes the signed-in user's id in its `WHERE` clause. A user can only read or change their own rows; there's no separate "load, then check the owner" step that could be forgotten.
- **Owner from the token:** the owner comes from the token, never from the URL or body.
- **Another user's task looks missing:** it returns the same `404 Task not found` as a task that doesn't exist, so task ids can't be probed.

### Validation and errors

- **Strict request bodies:** fields the API doesn't know about are rejected (`forbidNonWhitelisted`), not silently ignored.
- **Trimming:** text is trimmed, and a blank description is stored as `null`.
- **Limits:**
  - Titles: up to 200 characters.
  - Descriptions: up to 2,000 characters.
  - Full names: up to 100 characters.
  - Lengths count characters as the database does, so an emoji is one character.
- **The API decides:** the frontend repeats the rules only to give feedback before a request. The API is what enforces them.
- **One error format** for every response. Unexpected errors don't leak details.
- **Security headers:** added by `helmet`.
- **Swagger:** only served outside production.

### Database

- **Driver:** Prisma 7 with the MariaDB driver adapter, which also supports MySQL.
- **Ids:** UUIDs, so ids don't reveal how many users or tasks exist and can't be guessed. The cost is a larger index than an auto-increment integer.
- **Character set:** `utf8mb4` with `utf8mb4_unicode_ci`, so emoji and all scripts are stored correctly.
- **Emails:** stored trimmed and lowercased, so `Jane@Example.com` and `jane@example.com` are the same account. The column is also unique.
- **Index:** `(user_id, created_at)`, which matches the task list query.
- **Cascade:** deleting a user deletes their tasks.
- **`allowPublicKeyRetrieval=true`** in the connection URL. MySQL 8's default login method needs this over a non-TLS connection. That's acceptable for a database that only listens on localhost; a production connection should use TLS instead.
- **No pagination:** `GET /tasks` returns all of a user's tasks. That's fine for a personal list. The next step would be cursor pagination on `(created_at, id)`, which the index already supports.
- **Concurrent edits:** last write wins. Two tabs editing the same task don't conflict; the later save wins. Preventing that would take a version column and a `409` on mismatch.

### Frontend

- **Server data:** TanStack Query handles data from the server. There's no global store, because the only shared client state is "who is signed in", and that's a query too (`/auth/me`).
- **Sessions:**
  - **Route guards:** they send signed-out users to sign-in and signed-in users away from it. After signing in, the user returns to the page they first asked for.
  - **Any 401:** for example an expired session. The app signs out locally and forgets that user's cached tasks.
  - **Tasks are cached per user** and only loaded while someone is signed in. A change to a task updates only the list of the user who made it.
  - **Other tabs:** all tabs share the cookie, so signing in, up or out in one tab changes the user for all of them. Each tab announces such a change to the app's other tabs (`BroadcastChannel`). A tab signs out when told another tab signed out. When another user signs in, it forgets the previous user's data and asks the API who is signed in before showing anything. Without this, a tab could show the new user's tasks under the previous user's name.
- **Signing out:** the app only signs out once the API has cleared the cookie. If that request fails, the user stays signed in and sees an error. Signing out locally anyway would be misleading, because the next page load would sign them back in.
- **Saving changes:**
  - **Not optimistic:** the screen changes once the server has accepted a change, and the list is updated from the server's reply without fetching it again. Instant updates with rollback would feel faster, but on a fast API the difference is small and the code is simpler.
  - **After a failed change** the list is reloaded, so it matches the server again. For example, a `404` means the task was deleted in another tab.
  - **A task deleted elsewhere:** when a change gets a `404`, the reloaded list no longer has the task, so its row and any open dialog disappear with their error message. The list therefore shows its own notice: "“…” no longer exists. It was deleted somewhere else, for example in another tab."
- **Double clicks:** a task's checkbox is disabled while its change is saving. Browsers don't deliver clicks or key presses to disabled controls, so a double click can't send two conflicting updates.
- **Forms:**
  - Built with react-hook-form and zod.
  - Fields are checked on submit, then live as the user fixes them. Checking when a field loses focus would flag the auto-focused email field as soon as the user clicked anything else.
  - Every broken password rule is shown at once.
- **Deleting** asks for confirmation, because it can't be undone.
- **Look and layout:**
  - All colours, radii, shadows and component styles live in one MUI theme (`app/theme.ts`), so pages don't carry their own styling decisions. Indigo is the single accent colour.
  - The Inter font is bundled with the app (`@fontsource-variable/inter`), so no request goes to a font CDN. Icons come from `@mui/icons-material`, imported one by one so only the icons used are bundled.
  - From medium widths up, a sidebar holds navigation and the user's account; on phones a top bar replaces it. Only one of the two is rendered, so there's a single sign-out button for screen readers and tests.
- **Theme:** MUI follows the operating system's light or dark setting, with no toggle. Both modes have their own colours.
- **Bundle size:** the production bundle is about 800 KB (about 250 KB gzipped), and Vite warns about the size. Most of it is MUI and React, which every page needs, so splitting it by page wouldn't make the first load much smaller. I left it as one bundle.

### Tooling

- **Backend:** NestJS 12 (ES modules, hence the `.js` in imports), Vitest instead of Jest, and oxlint instead of ESLint.
- **Frontend:** Vite with React and TypeScript in strict mode.
- **Dependency overrides:** `backend/package.json` overrides `effect`, a dependency of the Prisma CLI, to version 3.22.6, which fixes a high-severity security advisory.
- **Remaining advisory:** `npm audit` reports a low-severity advisory in `minimatch`, used by the Nest CLI. It's a development tool and isn't part of the running app.

## Testing approach

- **Backend unit tests:** cover the logic in isolation (services with a mocked database, validation rules, the error filter).
- **Backend e2e tests:** send real HTTP requests to the fully configured app, backed by a real MySQL database. They cover:
  - the auth flow and the cookie attributes
  - ownership isolation between two users
  - validation, rate limiting, oversized and malformed bodies
  - concurrent duplicate sign-ups
- **Frontend tests:** render the real routes, guards and pages, with `fetch` replaced by a fake API. The tests act like a user would: they type, click and read what's on screen. They cover the full flows, including failures: an expired session, a server error, a task deleted elsewhere, and a failed sign-out.
- **Making sure tests can fail:** many tests were checked by temporarily breaking the code they protect and confirming that they then fail. This caught tests that passed for the wrong reason.
- **Postman:** the collection is a third check on the API, with assertions on every request.

Not tested:

- **Browser behaviour the design relies on:** browsers withholding a `SameSite=Strict` cookie from cross-site requests, and not delivering clicks to disabled controls. These are standard browser behaviour. The frontend was also checked by hand in a real browser, but those checks covered the normal flows, not these two cases.
- **Sign-in response timing.**
- **Load.**

## Known limitations and next steps

- **Revoking tokens:** a signed-out token stays valid until it expires (see [Authentication](#authentication)).
- **Rate limiting** with a shared store, and `trust proxy` set for the deployment's proxy.
- **Pagination**, and conflict detection for concurrent edits.
- **Browser end-to-end tests** (for example Playwright) against the running stack, to automate the manual browser checks.
- **CI and deployment:** a CI pipeline running lint and all the tests, plus production configuration (HTTPS, `COOKIE_SECURE=true`, same-site hosting for the frontend and API).
