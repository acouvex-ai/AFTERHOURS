-- AFTERHOURS PostgreSQL schema (production target)
-- Common catalogue separate from provider-specific data; stable dedupe keys.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE roles (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE); -- customer, moderator, admin
INSERT INTO roles VALUES ('customer','Customer'),('moderator','Moderator'),('admin','Administrator');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,              -- argon2id/bcrypt, never plaintext
  dob DATE,                                  -- age assurance record (minimise retention)
  age_verified_at TIMESTAMPTZ,
  age_verification_method TEXT,              -- accredited provider ref; null = gate only
  role_id TEXT NOT NULL REFERENCES roles(id) DEFAULT 'customer',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deleted')),
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE, -- required for admin/moderator
  mfa_secret_encrypted TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,           -- store hash of session token only
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE video_providers (
  id TEXT PRIMARY KEY,                       -- e.g. 'adultembed'
  name TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'not_configured',
  base_url TEXT,                             -- from official documentation only
  api_key_encrypted TEXT,                    -- encrypted at rest; NEVER returned to clients
  key_last4 TEXT,                            -- masked display hint only (e.g. ••••1234)
  embed_permitted BOOLEAN NOT NULL DEFAULT FALSE,
  attribution_required TEXT,
  last_test_at TIMESTAMPTZ, last_error TEXT, usage_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, description TEXT,
  featured BOOLEAN NOT NULL DEFAULT FALSE, enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE video_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id TEXT NOT NULL REFERENCES video_providers(id),
  provider_video_id TEXT NOT NULL,
  title TEXT NOT NULL,
  duration_seconds INT,
  thumbnail_url TEXT,
  embed_allowed BOOLEAN NOT NULL DEFAULT FALSE,
  embed_url TEXT,                            -- permitted embed only; never bypass restrictions
  attribution TEXT,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  hidden BOOLEAN NOT NULL DEFAULT FALSE,     -- moderator/admin takedown visibility
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  raw_source JSONB NOT NULL DEFAULT '{}',    -- provider-specific metadata, kept separate
  UNIQUE (provider_id, provider_video_id)    -- stable id prevents duplicates
);

CREATE TABLE tags (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE video_tags (
  video_id UUID NOT NULL REFERENCES video_listings(id) ON DELETE CASCADE,
  tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (video_id, tag_id)
);
CREATE TABLE video_categories (
  video_id UUID NOT NULL REFERENCES video_listings(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (video_id, category_id)
);

CREATE TABLE favourites (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  video_id UUID NOT NULL REFERENCES video_listings(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (user_id, video_id)
);
CREATE TABLE viewing_history (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  video_id UUID NOT NULL REFERENCES video_listings(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID REFERENCES video_listings(id) ON DELETE SET NULL,
  reporter_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  reporter_email TEXT,
  reason TEXT NOT NULL, details TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed','actioned','dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE moderation_actions (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id UUID REFERENCES users(id),
  action TEXT NOT NULL,                      -- hide_listing, suspend_user, escalate, resolve_report…
  target_type TEXT, target_id TEXT, notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id UUID REFERENCES users(id),
  actor_email TEXT, action TEXT NOT NULL, meta JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_listings_available ON video_listings(available, hidden, featured);
CREATE INDEX idx_history_user ON viewing_history(user_id, viewed_at DESC);
