# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Fiz** — a personal-finance REST API (accounts, transactions, budgets, dashboard). Stack: Express 5 + TypeScript + Sequelize + PostgreSQL. Code comments and most user-facing API messages are in **Spanish**; match that convention when adding to existing files.

## Commands

```bash
npm run dev      # ts-node-dev, hot-respawn, runs src/server.ts (dev)
npm run build    # tsc → dist/
npm start        # node dist/server.js (runs the built output)
```

There is **no test runner and no linter configured** — do not invent `npm test`/`npm run lint`. TypeScript is `strict` with `noUncheckedIndexedAccess`, so `tsc` (via `npm run build`) is the only static check; treat a clean build as the bar for "it compiles."

Requires a running PostgreSQL and a `.env` (see `.env.example`): `DB_NAME/DB_USER/DB_PASS/DB_HOST/DB_PORT`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, optional `PORT` and `CORS_ORIGIN` (comma-separated allowlist; empty = open, dev only).

## Architecture

**Entry flow:** `src/server.ts` (validates env via `config/env.ts`, authenticates the DB, then `app.listen`) → `src/app.ts` (builds the Express app, global middleware `helmet`/`cors`/`express.json`, `/health`, mounts each module's router, then a JSON 404 handler and a global error middleware).

**Modular monolith.** Every feature lives in `src/modules/<name>/` as three files with a strict layering:
- `*.routes.ts` — mounts paths, attaches `authMiddleware` and (for auth) rate limiters.
- `*.controller.ts` — HTTP concerns only: parse/validate `req`, read the user id, **own the DB transaction boundary**, and wrap every response in `ApiResponse`. Every catch ends in `handleError(res, error)`.
- `*.service.ts` — Sequelize data access and business rules; knows nothing about `req`/`res`. Services **throw `AppError(msg, status?)`** (`src/utils/appError.ts`) for expected failures (validation 400, not found 404, credentials 401); `handleError` sends those to the client and turns anything else (Sequelize errors, bugs) into a logged generic 500. Never throw plain `Error` for user-facing failures — it will surface as a 500.

Modules: `auth`, `users`, `accounts`, `categories`, `transactions`, `budgets`, `dashboard`.

**Models** (`src/models/`, one Sequelize model per file, tables prefixed `fiz_`) use `timestamps: false` + `underscored: true`, with an explicit `field:` mapping every camelCase attribute to its snake_case column. **No Sequelize associations are defined** — there are no `include:` joins. Services join manually: fetch rows `raw: true`, collect ids, do one `findAll({ where: { id: ids } })`, build a `categoryMap` object, and stitch. Follow this pattern rather than adding associations.

**No migrations.** `docs/schema.sql` is the source of truth for the DB schema (and `sequelize.sync()` is intentionally commented out in `server.ts`). When you change a model, update `docs/schema.sql` to match. `docs/backend-api.md` documents the HTTP endpoints — keep it in sync when routes change.

## Conventions that cross modules

- **Response envelope:** always `return res.json(new ApiResponse(success, message, data?))` (`src/utils/apiResponse.helper.ts`). Never return bare objects.
- **Auth & tenant scoping:** `authMiddleware` verifies the JWT and sets `req.user = { id }`; controllers read it via `(req as any).user.id`. **Nearly every query is scoped by `idUser`** for isolation — the `getXById(id, idUser)` helpers throw "not found" if the row isn't the caller's. Preserve this on any new query.
- **Tokens:** short-lived access token (15m) + refresh token (7d) that is **rotated on every refresh** and stored **sha256-hashed** in `fiz_sessions`. Logic lives in `auth.service.ts`.
- **Money integrity:** account `balance` is a source of truth mutated only through `adjustBalance` (`Account.increment`, atomic in Postgres). The **transactions controller** wraps create/update/delete in `sequelize.transaction()` and applies balance effects: `INCOME +amount`, `EXPENSE -amount`, `TRANSFER -amount from / +amount to`. Edits **revert the old effect then apply the new** (see `applyBalanceEffects` with sign `-1`/`+1`). Any code touching transactions must go through this flow or balances drift.
- **DECIMAL is a string:** Sequelize returns `NUMERIC` columns as strings — always `Number(...)` a `balance`/`amount` before arithmetic.
- **Shared helpers:** `utils/validation.ts` (validators throw `AppError` on bad input; includes `parseId`, `parseAmount` — clamps to NUMERIC(14,2) range and rounds to 2 decimals —, `parseDate`, `validateRequiredString`/`validateOptionalString` sized to the DB columns), `utils/query.helper.ts` (`parsePagination` clamps limit ≤ 100, `parseSort` requires an explicit allowlist of sortable fields, `paginatedResponse` shapes list output).
- **Domain coherence rules** (enforced in code and backed by DB constraints): transfers require both accounts to share the same `currency` and carry no category; a transaction's category must match its type (INCOME/EXPENSE); budgets only on EXPENSE categories; account and category names unique per user; a category's type can't change once it has transactions or budgets.

## Deployment

Multi-stage `Dockerfile` (deps → build → runner, `EXPOSE 3000`). `.github/workflows/deploy-backend.yml` runs on push to `main` on a **self-hosted Linux runner**, rebuilds the image and restarts the `fiz-backend` container using an `.env` that lives on the server (not in the repo).
