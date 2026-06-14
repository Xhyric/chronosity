-- Chronosity Neon schema
-- Run this once when you create your Neon project.
-- Paste into the Neon SQL editor or run via psql.

CREATE TABLE IF NOT EXISTS customers (
  id               SERIAL PRIMARY KEY,
  email            TEXT NOT NULL UNIQUE,
  stripe_customer_id TEXT UNIQUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchases (
  id                        SERIAL PRIMARY KEY,
  customer_id               INTEGER NOT NULL REFERENCES customers(id),
  amount_cents              INTEGER NOT NULL,
  stripe_payment_intent_id  TEXT UNIQUE,
  stripe_session_id         TEXT UNIQUE,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS licenses (
  id           SERIAL PRIMARY KEY,
  purchase_id  INTEGER NOT NULL REFERENCES purchases(id),
  license_key  TEXT NOT NULL UNIQUE,
  status       TEXT NOT NULL DEFAULT 'active',  -- active | revoked
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Single-row table tracking price and early-bird counter.
-- The application always reads row id=1.
CREATE TABLE IF NOT EXISTS pricing_tier (
  id                    INTEGER PRIMARY KEY DEFAULT 1,
  price_cents           INTEGER NOT NULL DEFAULT 1000,   -- $10 standard
  early_bird_price_cents INTEGER NOT NULL DEFAULT 1000,  -- $10 early-bird
  early_bird_limit      INTEGER NOT NULL DEFAULT 10000,
  sold_count            INTEGER NOT NULL DEFAULT 0
);
INSERT INTO pricing_tier DEFAULT VALUES ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS affiliates (
  id                        SERIAL PRIMARY KEY,
  customer_id               INTEGER NOT NULL REFERENCES customers(id) UNIQUE,
  referral_code             TEXT NOT NULL UNIQUE,
  stripe_connect_account_id TEXT,
  connect_status            TEXT NOT NULL DEFAULT 'pending',  -- pending | active
  total_earned_cents        INTEGER NOT NULL DEFAULT 0,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS referrals (
  id               SERIAL PRIMARY KEY,
  affiliate_id     INTEGER NOT NULL REFERENCES affiliates(id),
  purchase_id      INTEGER NOT NULL REFERENCES purchases(id),
  commission_cents INTEGER NOT NULL,
  payout_status    TEXT NOT NULL DEFAULT 'pending',  -- pending | paid
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Phase 6: tracks which devices have activated a license key
CREATE TABLE IF NOT EXISTS activations (
  id                 SERIAL PRIMARY KEY,
  license_id         INTEGER NOT NULL REFERENCES licenses(id),
  device_fingerprint TEXT,
  activated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Site owner admin (single row, id=1). Created once via /admin setup.
CREATE TABLE IF NOT EXISTS site_admin (
  id         INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  email      TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Short-lived magic-link tokens for admin sign-in
CREATE TABLE IF NOT EXISTS admin_login_tokens (
  token      TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
