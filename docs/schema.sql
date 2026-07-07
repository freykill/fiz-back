-- ═════════════════════════════════════════════════════════════════
-- FIZ — Modelo de base de datos (PostgreSQL)
-- Generado a partir de los modelos Sequelize de src/models/.
-- El proyecto no usa migraciones: este archivo es la fuente de verdad
-- del esquema. Ejecutar sobre una base vacía:
--   psql -h <host> -U fiz_user -d fiz_db -f docs/schema.sql
-- ═════════════════════════════════════════════════════════════════

-- ─── Usuarios ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fiz_users (
    id_user        SERIAL PRIMARY KEY,
    name           VARCHAR(50)  NOT NULL,
    email          VARCHAR(100) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    created_at     TIMESTAMPTZ  DEFAULT NOW(),
    updated_at     TIMESTAMPTZ  DEFAULT NOW(),
    last_login_at  TIMESTAMPTZ,
    status         VARCHAR(2)   DEFAULT 'A',  -- 'A' = activo, 'I' = inactivo

    CONSTRAINT chk_users_status CHECK (status IN ('A', 'I'))
);

-- ─── Cuentas ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fiz_accounts (
    id_account  SERIAL PRIMARY KEY,
    name        VARCHAR(100)  NOT NULL,
    type        VARCHAR(20)   NOT NULL,        -- ej: BANK, CASH, CARD...
    balance     NUMERIC(14,2) NOT NULL DEFAULT 0,
    currency    VARCHAR(3)    NOT NULL DEFAULT 'USD',  -- código ISO 4217
    created_at  TIMESTAMPTZ   DEFAULT NOW(),
    updated_at  TIMESTAMPTZ   DEFAULT NOW(),
    id_user     INTEGER       NOT NULL
                REFERENCES fiz_users (id_user) ON DELETE CASCADE,

    CONSTRAINT chk_accounts_currency CHECK (currency ~ '^[A-Z]{3}$'),
    -- Dos cuentas del mismo usuario no pueden llamarse igual
    CONSTRAINT uq_accounts_user_name UNIQUE (id_user, name)
);

CREATE INDEX IF NOT EXISTS idx_accounts_user ON fiz_accounts (id_user);

-- ─── Categorías ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fiz_categories (
    id_category  SERIAL PRIMARY KEY,
    name         VARCHAR(100) NOT NULL,
    type         VARCHAR(10)  NOT NULL,        -- INCOME | EXPENSE
    color        VARCHAR(20),
    created_at   TIMESTAMPTZ  DEFAULT NOW(),
    id_user      INTEGER      NOT NULL
                 REFERENCES fiz_users (id_user) ON DELETE CASCADE,

    CONSTRAINT chk_categories_type CHECK (type IN ('INCOME', 'EXPENSE')),
    -- Dos categorías del mismo usuario no pueden llamarse igual
    CONSTRAINT uq_categories_user_name UNIQUE (id_user, name)
);

CREATE INDEX IF NOT EXISTS idx_categories_user ON fiz_categories (id_user);

-- ─── Transacciones ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fiz_transactions (
    id_transaction    SERIAL PRIMARY KEY,
    type              VARCHAR(10)   NOT NULL,
    amount            NUMERIC(14,2) NOT NULL,
    description       VARCHAR(255),
    transaction_date  TIMESTAMPTZ   NOT NULL,
    created_at        TIMESTAMPTZ   DEFAULT NOW(),
    id_user           INTEGER       NOT NULL
                      REFERENCES fiz_users (id_user) ON DELETE CASCADE,
    id_account        INTEGER       NOT NULL
                      REFERENCES fiz_accounts (id_account) ON DELETE CASCADE,
    id_account_to     INTEGER                      -- cuenta destino, solo TRANSFER
                      REFERENCES fiz_accounts (id_account) ON DELETE CASCADE,
    id_category       INTEGER
                      REFERENCES fiz_categories (id_category) ON DELETE SET NULL,

    CONSTRAINT chk_transactions_type     CHECK (type IN ('INCOME', 'EXPENSE', 'TRANSFER')),
    CONSTRAINT chk_transactions_amount   CHECK (amount > 0),
    CONSTRAINT chk_transactions_transfer CHECK (id_account_to IS NULL OR id_account_to <> id_account),
    -- Un TRANSFER siempre tiene cuenta destino; INCOME/EXPENSE nunca
    CONSTRAINT chk_transactions_transfer_to  CHECK ((type = 'TRANSFER') = (id_account_to IS NOT NULL)),
    -- Las transferencias no llevan categoría (no son ingreso ni gasto)
    CONSTRAINT chk_transactions_transfer_cat CHECK (type <> 'TRANSFER' OR id_category IS NULL)
);

-- El listado principal filtra por usuario y ordena por fecha:
CREATE INDEX IF NOT EXISTS idx_transactions_user_date
    ON fiz_transactions (id_user, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_account    ON fiz_transactions (id_account);
CREATE INDEX IF NOT EXISTS idx_transactions_account_to ON fiz_transactions (id_account_to);
CREATE INDEX IF NOT EXISTS idx_transactions_category   ON fiz_transactions (id_category);

-- ─── Presupuestos por categoría y mes ──────────────────────────────
CREATE TABLE IF NOT EXISTS fiz_budgets (
    id_budget    SERIAL PRIMARY KEY,
    amount       NUMERIC(14,2) NOT NULL,
    month        VARCHAR(7)    NOT NULL,        -- formato YYYY-MM
    id_category  INTEGER       NOT NULL
                 REFERENCES fiz_categories (id_category) ON DELETE CASCADE,
    id_user      INTEGER       NOT NULL
                 REFERENCES fiz_users (id_user) ON DELETE CASCADE,
    created_at   TIMESTAMPTZ   DEFAULT NOW(),
    updated_at   TIMESTAMPTZ   DEFAULT NOW(),

    CONSTRAINT chk_budgets_amount CHECK (amount > 0),
    CONSTRAINT chk_budgets_month  CHECK (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
    CONSTRAINT uq_budgets_user_category_month UNIQUE (id_user, id_category, month)
);

CREATE INDEX IF NOT EXISTS idx_budgets_user_month ON fiz_budgets (id_user, month);

-- ─── Sesiones (refresh tokens) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS fiz_user_sessions (
    id_session     SERIAL PRIMARY KEY,
    refresh_token  VARCHAR(255) NOT NULL,   -- hash SHA-256 del token, nunca el token en claro
    user_agent     VARCHAR(255),
    ip_address     VARCHAR(50),
    expires_at     TIMESTAMPTZ,
    created_at     TIMESTAMPTZ  DEFAULT NOW(),
    revoked_at     TIMESTAMPTZ,
    id_user        INTEGER      NOT NULL
                   REFERENCES fiz_users (id_user) ON DELETE CASCADE
);

-- El refresh y el logout buscan la sesión por token; UNIQUE porque el
-- hash SHA-256 identifica exactamente una sesión (clave para la rotación)
CREATE UNIQUE INDEX IF NOT EXISTS uq_sessions_token ON fiz_user_sessions (refresh_token);
CREATE INDEX IF NOT EXISTS idx_sessions_user  ON fiz_user_sessions (id_user);

-- ─── Tokens de recuperación de contraseña ──────────────────────────
CREATE TABLE IF NOT EXISTS fiz_password_reset_tokens (
    id_token    SERIAL PRIMARY KEY,
    token       VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMPTZ  NOT NULL,
    used_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ  DEFAULT NOW(),
    id_user     INTEGER      NOT NULL
                REFERENCES fiz_users (id_user) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_reset_tokens_token ON fiz_password_reset_tokens (token);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_user  ON fiz_password_reset_tokens (id_user);
