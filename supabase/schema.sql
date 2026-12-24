-- Lettre — schéma PostgreSQL (Supabase / Neon)
-- Compatible avec DATABASE_URL. Exécuter dans l'éditeur SQL Supabase ou via psql.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  module TEXT NOT NULL,
  can_create BOOLEAN NOT NULL DEFAULT FALSE,
  can_read BOOLEAN NOT NULL DEFAULT FALSE,
  can_update BOOLEAN NOT NULL DEFAULT FALSE,
  can_delete BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (role_id, module)
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role_id TEXT NOT NULL REFERENCES roles(id),
  status TEXT NOT NULL DEFAULT 'active',
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  tags TEXT[] NOT NULL DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'manuel',
  status TEXT NOT NULL DEFAULT 'active',
  unsubscribed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS contacts_status_idx ON contacts (status);
CREATE INDEX IF NOT EXISTS contacts_email_normalized_idx ON contacts (email_normalized);

CREATE TABLE IF NOT EXISTS segments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  filter_status TEXT,
  filter_tags TEXT[] NOT NULL DEFAULT '{}',
  filter_source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_segments (
  contact_id TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  segment_id TEXT NOT NULL REFERENCES segments(id) ON DELETE CASCADE,
  PRIMARY KEY (contact_id, segment_id)
);

CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  preheader TEXT NOT NULL DEFAULT '',
  from_name TEXT NOT NULL DEFAULT '',
  from_email TEXT NOT NULL DEFAULT '',
  reply_to TEXT NOT NULL DEFAULT '',
  html_content TEXT NOT NULL DEFAULT '',
  blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
  segment_ids TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'draft',
  send_mode TEXT NOT NULL DEFAULT 'immediate',
  timezone TEXT NOT NULL DEFAULT 'Africa/Lome',
  scheduled_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  recurrence TEXT NOT NULL DEFAULT 'unique',
  next_run_at TIMESTAMPTZ,
  last_run_at TIMESTAMPTZ,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS campaigns_status_idx ON campaigns (status);
CREATE INDEX IF NOT EXISTS campaigns_next_run_idx ON campaigns (next_run_at);

CREATE TABLE IF NOT EXISTS campaign_recipients (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  contact_id TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  provider TEXT,
  error_message TEXT,
  queued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  UNIQUE (campaign_id, contact_id)
);

CREATE INDEX IF NOT EXISTS campaign_recipients_queue_idx
  ON campaign_recipients (campaign_id, status, queued_at);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  storage_provider TEXT NOT NULL,
  public_url TEXT NOT NULL,
  storage_key TEXT,
  width INTEGER,
  height INTEGER,
  alt_text TEXT NOT NULL DEFAULT '',
  uploaded_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_blobs (
  id TEXT PRIMARY KEY REFERENCES media_assets(id) ON DELETE CASCADE,
  bytes BYTEA NOT NULL
);

CREATE TABLE IF NOT EXISTS branding_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  organization_name TEXT NOT NULL DEFAULT 'Zcash Afrique',
  slogan TEXT NOT NULL DEFAULT 'La confidentialité n''a pas de frontières. Construisons ensemble.',
  mission TEXT NOT NULL DEFAULT 'Zcash Afrique rassemble les passionnés, développeurs, utilisateurs, entrepreneurs et contributeurs qui souhaitent découvrir Zcash et participer à son développement dans l''espace francophone. Mission : rendre la confidentialité financière et les technologies de protection de la vie privée plus accessibles grâce à l''éducation, aux échanges et à la collaboration.',
  audience TEXT NOT NULL DEFAULT 'Ouvert à tous : débutants, étudiants, développeurs, builders, entrepreneurs, chercheurs et personnes intéressées par la confidentialité numérique. Aucune expérience préalable de la blockchain n''est requise.',
  logo_url TEXT NOT NULL DEFAULT '',
  primary_color TEXT NOT NULL DEFAULT '#0F172A',
  accent_color TEXT NOT NULL DEFAULT '#C88A1E',
  background_color TEXT NOT NULL DEFAULT '#F8FAFC',
  font_family TEXT NOT NULL DEFAULT 'Georgia, serif',
  sender_name TEXT NOT NULL DEFAULT 'Zcash Afrique',
  sender_email TEXT NOT NULL DEFAULT 'communaute@zcashafrique.demo',
  reply_to TEXT NOT NULL DEFAULT 'contact@zcashafrique.demo',
  signature TEXT NOT NULL DEFAULT 'La confidentialité n''a pas de frontières. Construisons ensemble.
L''équipe Zcash Afrique',
  footer_text TEXT NOT NULL DEFAULT 'Zcash Afrique — communauté francophone autour de Zcash et de la confidentialité financière. Vous recevez ce message car vous êtes inscrit à notre lettre d''information.',
  website_url TEXT NOT NULL DEFAULT 'https://zcashafrique.medium.com/',
  social_x TEXT NOT NULL DEFAULT 'https://x.com/ZcashAfrique',
  social_whatsapp TEXT NOT NULL DEFAULT 'https://chat.whatsapp.com/CeJKB22WC5u1vyAICgVU11?s=cl&p=i&iam=2',
  social_telegram TEXT NOT NULL DEFAULT 'https://t.me/ZcashAfrique',
  social_medium TEXT NOT NULL DEFAULT 'https://zcashafrique.medium.com/',
  social_substack TEXT NOT NULL DEFAULT 'https://zcashafrique.substack.com/',
  social_gleyo TEXT NOT NULL DEFAULT 'http://gleyo.app/ZcashAfrique',
  social_linkedin TEXT NOT NULL DEFAULT '',
  social_instagram TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS provider_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  active_provider TEXT NOT NULL DEFAULT 'sandbox',
  live_sending_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  kit_api_key TEXT NOT NULL DEFAULT '',
  kit_api_secret TEXT NOT NULL DEFAULT '',
  ses_access_key TEXT NOT NULL DEFAULT '',
  ses_secret_key TEXT NOT NULL DEFAULT '',
  ses_region TEXT NOT NULL DEFAULT 'eu-west-1',
  ses_from_email TEXT NOT NULL DEFAULT '',
  smtp_host TEXT NOT NULL DEFAULT '',
  smtp_port INTEGER NOT NULL DEFAULT 587,
  smtp_user TEXT NOT NULL DEFAULT '',
  smtp_password TEXT NOT NULL DEFAULT '',
  smtp_secure BOOLEAN NOT NULL DEFAULT FALSE,
  batch_size INTEGER NOT NULL DEFAULT 50,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  user_email TEXT,
  module TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_id TEXT,
  entity_label TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_logs_created_idx ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_module_idx ON audit_logs (module, action);

CREATE TABLE IF NOT EXISTS send_logs (
  id TEXT PRIMARY KEY,
  campaign_id TEXT,
  campaign_name TEXT,
  recipient_id TEXT,
  contact_id TEXT,
  email TEXT NOT NULL,
  status TEXT NOT NULL,
  provider TEXT NOT NULL,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS send_logs_created_idx ON send_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS send_logs_campaign_idx ON send_logs (campaign_id, status);

CREATE TABLE IF NOT EXISTS unsubscribe_events (
  id TEXT PRIMARY KEY,
  contact_id TEXT,
  email TEXT NOT NULL,
  campaign_id TEXT,
  token_fingerprint TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
