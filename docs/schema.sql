-- Esquema de Fiz (PostgreSQL), generado a partir de src/models.
-- Aplicar una sola vez sobre una base vacía llamada "fiz".
BEGIN;

CREATE TABLE fiz_users (
  id_user       SERIAL PRIMARY KEY,
  name          VARCHAR(50)  NOT NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  status        VARCHAR(2)   DEFAULT 'A',
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  DEFAULT now(),
  updated_at    TIMESTAMPTZ  DEFAULT now()
);

CREATE TABLE fiz_user_sessions (
  id_session    SERIAL PRIMARY KEY,
  id_user       INTEGER      NOT NULL REFERENCES fiz_users ON DELETE CASCADE,
  refresh_token VARCHAR(255) NOT NULL,
  user_agent    VARCHAR(255),
  ip_address    VARCHAR(50),
  expires_at    TIMESTAMPTZ,
  revoked_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  DEFAULT now()
);

CREATE TABLE fiz_password_reset_tokens (
  id_token   SERIAL PRIMARY KEY,
  id_user    INTEGER      NOT NULL REFERENCES fiz_users ON DELETE CASCADE,
  token      VARCHAR(255) NOT NULL,
  expires_at TIMESTAMPTZ  NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ  DEFAULT now()
);

CREATE TABLE fiz_accounts (
  id_account SERIAL PRIMARY KEY,
  id_user    INTEGER       NOT NULL REFERENCES fiz_users ON DELETE CASCADE,
  name       VARCHAR(100)  NOT NULL,
  type       VARCHAR(20)   NOT NULL,
  balance    NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency   VARCHAR(3)    NOT NULL DEFAULT 'USD',
  created_at TIMESTAMPTZ   DEFAULT now(),
  updated_at TIMESTAMPTZ   DEFAULT now(),
  UNIQUE (id_user, name)
);

CREATE TABLE fiz_categories (
  id_category SERIAL PRIMARY KEY,
  id_user     INTEGER      NOT NULL REFERENCES fiz_users ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,
  type        VARCHAR(10)  NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
  color       VARCHAR(20),
  created_at  TIMESTAMPTZ  DEFAULT now(),
  UNIQUE (id_user, name, type)
);

CREATE TABLE fiz_transactions (
  id_transaction   SERIAL PRIMARY KEY,
  id_user          INTEGER       NOT NULL REFERENCES fiz_users ON DELETE CASCADE,
  id_account       INTEGER       NOT NULL REFERENCES fiz_accounts ON DELETE CASCADE,
  id_account_to    INTEGER       REFERENCES fiz_accounts ON DELETE CASCADE,
  id_category      INTEGER       REFERENCES fiz_categories ON DELETE SET NULL,
  type             VARCHAR(10)   NOT NULL CHECK (type IN ('INCOME', 'EXPENSE', 'TRANSFER')),
  amount           NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  description      VARCHAR(255),
  transaction_date TIMESTAMPTZ   NOT NULL,
  created_at       TIMESTAMPTZ   DEFAULT now()
);

CREATE TABLE fiz_budgets (
  id_budget   SERIAL PRIMARY KEY,
  id_user     INTEGER       NOT NULL REFERENCES fiz_users ON DELETE CASCADE,
  id_category INTEGER       NOT NULL REFERENCES fiz_categories ON DELETE CASCADE,
  amount      NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  month       VARCHAR(7)    NOT NULL,
  created_at  TIMESTAMPTZ   DEFAULT now(),
  updated_at  TIMESTAMPTZ   DEFAULT now(),
  UNIQUE (id_user, id_category, month)
);

CREATE INDEX ON fiz_user_sessions (id_user);
CREATE INDEX ON fiz_transactions (id_user, transaction_date);

COMMIT;
