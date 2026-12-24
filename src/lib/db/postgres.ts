import { readFileSync } from "fs";
import { join } from "path";
import { Pool, type QueryResultRow } from "pg";
import { createId, normalizeEmail, nowIso } from "../ids";
import { emptyPermissions } from "../rbac";
import type {
  AuditLog,
  BrandingSettings,
  Campaign,
  CampaignRecipient,
  Contact,
  EmailBlock,
  MediaAsset,
  ModuleName,
  PermissionMatrix,
  ProviderSettings,
  PublicUser,
  Role,
  Segment,
  SendLog,
  User,
} from "../types";
import { MODULES } from "../types";
import {
  applyContactFilters,
  computeStats,
  contactMatchesSegment,
  importIntoContacts,
  toPublicUser,
  withMemberCounts,
} from "./helpers";
import { createSeedState, defaultBranding, defaultProviders, withZcashDefaults } from "./seed";
import type { ContactInput, Store } from "./store";

let pool: Pool | null = null;
let ready: Promise<void> | null = null;

function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL manquant.");
    pool = new Pool({
      connectionString,
      ssl: connectionString.includes("localhost") ? undefined : { rejectUnauthorized: false },
      // Serverless : peu de connexions par instance, libérées vite, pour ne pas
      // saturer le pooler Supabase en mode session (15 clients max).
      max: 2,
      idleTimeoutMillis: 5_000,
      connectionTimeoutMillis: 10_000,
      allowExitOnIdle: true,
    });
    pool.on("error", () => {
      // Une connexion inactive coupée par le pooler ne doit pas faire planter la fonction.
    });
  }
  return pool;
}

async function query<T extends QueryResultRow>(text: string, params: unknown[] = []) {
  return getPool().query<T>(text, params);
}

function asIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  return [];
}

async function ensureSchema() {
  const sql = readFileSync(join(process.cwd(), "supabase/schema.sql"), "utf8");
  await query(sql);
  await query(`ALTER TABLE branding_settings ADD COLUMN IF NOT EXISTS organization_name TEXT NOT NULL DEFAULT 'Zcash Afrique'`);
  await query(`ALTER TABLE branding_settings ADD COLUMN IF NOT EXISTS slogan TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE branding_settings ADD COLUMN IF NOT EXISTS mission TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE branding_settings ADD COLUMN IF NOT EXISTS audience TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE branding_settings ADD COLUMN IF NOT EXISTS social_whatsapp TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE branding_settings ADD COLUMN IF NOT EXISTS social_telegram TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE branding_settings ADD COLUMN IF NOT EXISTS social_medium TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE branding_settings ADD COLUMN IF NOT EXISTS social_substack TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE branding_settings ADD COLUMN IF NOT EXISTS social_gleyo TEXT NOT NULL DEFAULT ''`);
}

async function seedIfEmpty() {
  const users = await query<{ count: string }>("SELECT COUNT(*)::text AS count FROM users");
  if (Number(users.rows[0]?.count || 0) > 0) return;
  const seed = createSeedState();

  for (const role of seed.roles) {
    await query(
      `INSERT INTO roles (id, name, slug, description, is_system, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
      [role.id, role.name, role.slug, role.description, role.isSystem, role.createdAt, role.updatedAt],
    );
    for (const moduleName of MODULES) {
      const perm = role.permissions[moduleName];
      await query(
        `INSERT INTO role_permissions (role_id, module, can_create, can_read, can_update, can_delete)
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (role_id, module) DO NOTHING`,
        [role.id, moduleName, perm.create, perm.read, perm.update, perm.delete],
      );
    }
  }

  for (const user of seed.users) {
    await query(
      `INSERT INTO users (id, email, email_normalized, name, password_hash, role_id, status, last_login_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
      [
        user.id,
        user.email,
        normalizeEmail(user.email),
        user.name,
        user.passwordHash,
        user.roleId,
        user.status,
        user.lastLoginAt,
        user.createdAt,
        user.updatedAt,
      ],
    );
  }

  for (const contact of seed.contacts) {
    await query(
      `INSERT INTO contacts (id, email, email_normalized, first_name, last_name, tags, source, status, unsubscribed_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
      [
        contact.id,
        contact.email,
        normalizeEmail(contact.email),
        contact.firstName,
        contact.lastName,
        contact.tags,
        contact.source,
        contact.status,
        contact.unsubscribedAt,
        contact.createdAt,
        contact.updatedAt,
      ],
    );
  }

  for (const segment of seed.segments) {
    await query(
      `INSERT INTO segments (id, name, description, filter_status, filter_tags, filter_source, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
      [
        segment.id,
        segment.name,
        segment.description,
        segment.filterStatus,
        segment.filterTags,
        segment.filterSource,
        segment.createdAt,
        segment.updatedAt,
      ],
    );
  }

  for (const campaign of seed.campaigns) {
    await query(
      `INSERT INTO campaigns (id, name, subject, preheader, from_name, from_email, reply_to, html_content, blocks, segment_ids, status, send_mode, timezone, scheduled_at, ends_at, recurrence, next_run_at, last_run_at, created_by, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21) ON CONFLICT (id) DO NOTHING`,
      [
        campaign.id,
        campaign.name,
        campaign.subject,
        campaign.preheader,
        campaign.fromName,
        campaign.fromEmail,
        campaign.replyTo,
        campaign.htmlContent,
        JSON.stringify(campaign.blocks),
        campaign.segmentIds,
        campaign.status,
        campaign.sendMode,
        campaign.timezone,
        campaign.scheduledAt,
        campaign.endsAt,
        campaign.recurrence,
        campaign.nextRunAt,
        campaign.lastRunAt,
        campaign.createdBy,
        campaign.createdAt,
        campaign.updatedAt,
      ],
    );
  }

  for (const recipient of seed.recipients) {
    await query(
      `INSERT INTO campaign_recipients (id, campaign_id, contact_id, email, status, provider, error_message, queued_at, sent_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
      [
        recipient.id,
        recipient.campaignId,
        recipient.contactId,
        recipient.email,
        recipient.status,
        recipient.provider,
        recipient.errorMessage,
        recipient.queuedAt,
        recipient.sentAt,
      ],
    );
  }

  const branding = seed.branding;
  await query(
    `INSERT INTO branding_settings (id, organization_name, slogan, mission, audience, logo_url, primary_color, accent_color, background_color, font_family, sender_name, sender_email, reply_to, signature, footer_text, website_url, social_x, social_whatsapp, social_telegram, social_medium, social_substack, social_gleyo, social_linkedin, social_instagram, updated_at)
     VALUES ('default',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
     ON CONFLICT (id) DO NOTHING`,
    [
      branding.organizationName,
      branding.slogan,
      branding.mission,
      branding.audience,
      branding.logoUrl,
      branding.primaryColor,
      branding.accentColor,
      branding.backgroundColor,
      branding.fontFamily,
      branding.senderName,
      branding.senderEmail,
      branding.replyTo,
      branding.signature,
      branding.footerText,
      branding.websiteUrl,
      branding.socialX,
      branding.socialWhatsapp,
      branding.socialTelegram,
      branding.socialMedium,
      branding.socialSubstack,
      branding.socialGleyo,
      branding.socialLinkedin,
      branding.socialInstagram,
      branding.updatedAt,
    ],
  );

  const providers = seed.providers;
  await query(
    `INSERT INTO provider_settings (id, active_provider, live_sending_enabled, kit_api_key, kit_api_secret, ses_access_key, ses_secret_key, ses_region, ses_from_email, smtp_host, smtp_port, smtp_user, smtp_password, smtp_secure, batch_size, updated_at)
     VALUES ('default',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     ON CONFLICT (id) DO NOTHING`,
    [
      providers.activeProvider,
      providers.liveSendingEnabled,
      providers.kitApiKey,
      providers.kitApiSecret,
      providers.sesAccessKey,
      providers.sesSecretKey,
      providers.sesRegion,
      providers.sesFromEmail,
      providers.smtpHost,
      providers.smtpPort,
      providers.smtpUser,
      providers.smtpPassword,
      providers.smtpSecure,
      providers.batchSize,
      providers.updatedAt,
    ],
  );

  for (const log of seed.auditLogs) {
    await query(
      `INSERT INTO audit_logs (id, user_id, user_email, module, action, entity_id, entity_label, details, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9) ON CONFLICT (id) DO NOTHING`,
      [log.id, log.userId, log.userEmail, log.module, log.action, log.entityId, log.entityLabel, JSON.stringify(log.details), log.createdAt],
    );
  }

  for (const log of seed.sendLogs) {
    await query(
      `INSERT INTO send_logs (id, campaign_id, campaign_name, recipient_id, contact_id, email, status, provider, error_message, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
      [log.id, log.campaignId, log.campaignName, log.recipientId, log.contactId, log.email, log.status, log.provider, log.errorMessage, log.createdAt],
    );
  }
}

async function init() {
  if (!ready) {
    ready = (async () => {
      await ensureSchema();
      await seedIfEmpty();
    })();
  }
  await ready;
}

function mapUser(row: QueryResultRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
    roleId: row.role_id,
    status: row.status,
    lastLoginAt: asIso(row.last_login_at),
    createdAt: asIso(row.created_at) || nowIso(),
    updatedAt: asIso(row.updated_at) || nowIso(),
  };
}

function mapContact(row: QueryResultRow): Contact {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    tags: asStringArray(row.tags),
    source: row.source,
    status: row.status,
    unsubscribedAt: asIso(row.unsubscribed_at),
    createdAt: asIso(row.created_at) || nowIso(),
    updatedAt: asIso(row.updated_at) || nowIso(),
  };
}

function mapSegment(row: QueryResultRow): Segment {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    filterStatus: row.filter_status,
    filterTags: asStringArray(row.filter_tags),
    filterSource: row.filter_source,
    memberCount: 0,
    createdAt: asIso(row.created_at) || nowIso(),
    updatedAt: asIso(row.updated_at) || nowIso(),
  };
}

function mapCampaign(row: QueryResultRow): Campaign {
  return {
    id: row.id,
    name: row.name,
    subject: row.subject,
    preheader: row.preheader,
    fromName: row.from_name,
    fromEmail: row.from_email,
    replyTo: row.reply_to,
    htmlContent: row.html_content,
    blocks: (typeof row.blocks === "string" ? JSON.parse(row.blocks) : row.blocks || []) as EmailBlock[],
    segmentIds: asStringArray(row.segment_ids),
    status: row.status,
    sendMode: row.send_mode,
    timezone: row.timezone,
    scheduledAt: asIso(row.scheduled_at),
    endsAt: asIso(row.ends_at),
    recurrence: row.recurrence,
    nextRunAt: asIso(row.next_run_at),
    lastRunAt: asIso(row.last_run_at),
    createdBy: row.created_by,
    createdAt: asIso(row.created_at) || nowIso(),
    updatedAt: asIso(row.updated_at) || nowIso(),
  };
}

function mapRecipient(row: QueryResultRow): CampaignRecipient {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    contactId: row.contact_id,
    email: row.email,
    status: row.status,
    provider: row.provider,
    errorMessage: row.error_message,
    queuedAt: asIso(row.queued_at) || nowIso(),
    sentAt: asIso(row.sent_at),
  };
}

function mapMedia(row: QueryResultRow): MediaAsset {
  return {
    id: row.id,
    filename: row.filename,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    storageProvider: row.storage_provider,
    publicUrl: row.public_url,
    storageKey: row.storage_key,
    width: row.width,
    height: row.height,
    altText: row.alt_text,
    uploadedBy: row.uploaded_by,
    createdAt: asIso(row.created_at) || nowIso(),
  };
}

function mapBranding(row: QueryResultRow | undefined): BrandingSettings {
  const fallback = defaultBranding();
  if (!row) return fallback;
  return {
    organizationName: row.organization_name || fallback.organizationName,
    slogan: row.slogan || fallback.slogan,
    mission: row.mission || fallback.mission,
    audience: row.audience || fallback.audience,
    logoUrl: row.logo_url || "",
    primaryColor: row.primary_color || fallback.primaryColor,
    accentColor: row.accent_color || fallback.accentColor,
    backgroundColor: row.background_color || fallback.backgroundColor,
    fontFamily: row.font_family || fallback.fontFamily,
    senderName: row.sender_name || fallback.senderName,
    senderEmail: row.sender_email || fallback.senderEmail,
    replyTo: row.reply_to || fallback.replyTo,
    signature: row.signature || fallback.signature,
    footerText: row.footer_text || fallback.footerText,
    websiteUrl: row.website_url || fallback.websiteUrl,
    socialX: row.social_x || fallback.socialX,
    socialWhatsapp: row.social_whatsapp || fallback.socialWhatsapp,
    socialTelegram: row.social_telegram || fallback.socialTelegram,
    socialMedium: row.social_medium || fallback.socialMedium,
    socialSubstack: row.social_substack || fallback.socialSubstack,
    socialGleyo: row.social_gleyo || fallback.socialGleyo,
    socialLinkedin: row.social_linkedin || "",
    socialInstagram: row.social_instagram || "",
    updatedAt: asIso(row.updated_at) || nowIso(),
  };
}

function mapProviders(row: QueryResultRow | undefined): ProviderSettings {
  const fallback = defaultProviders();
  if (!row) return fallback;
  return {
    activeProvider: row.active_provider || "sandbox",
    liveSendingEnabled: Boolean(row.live_sending_enabled),
    kitApiKey: row.kit_api_key || "",
    kitApiSecret: row.kit_api_secret || "",
    sesAccessKey: row.ses_access_key || "",
    sesSecretKey: row.ses_secret_key || "",
    sesRegion: row.ses_region || "eu-west-1",
    sesFromEmail: row.ses_from_email || "",
    smtpHost: row.smtp_host || "",
    smtpPort: Number(row.smtp_port || 587),
    smtpUser: row.smtp_user || "",
    smtpPassword: row.smtp_password || "",
    smtpSecure: Boolean(row.smtp_secure),
    batchSize: Number(row.batch_size || 50),
    updatedAt: asIso(row.updated_at) || nowIso(),
  };
}

async function loadRoles(): Promise<Role[]> {
  const roles = await query("SELECT * FROM roles ORDER BY created_at ASC");
  const perms = await query("SELECT * FROM role_permissions");
  return roles.rows.map((row) => {
    const permissions = emptyPermissions();
    for (const perm of perms.rows.filter((item) => item.role_id === row.id)) {
      const moduleName = perm.module as ModuleName;
      if (permissions[moduleName]) {
        permissions[moduleName] = {
          create: perm.can_create,
          read: perm.can_read,
          update: perm.can_update,
          delete: perm.can_delete,
        };
      }
    }
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      isSystem: row.is_system,
      permissions,
      createdAt: asIso(row.created_at) || nowIso(),
      updatedAt: asIso(row.updated_at) || nowIso(),
    };
  });
}

async function savePermissions(roleId: string, permissions: PermissionMatrix) {
  for (const moduleName of MODULES) {
    const perm = permissions[moduleName];
    await query(
      `INSERT INTO role_permissions (role_id, module, can_create, can_read, can_update, can_delete)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (role_id, module) DO UPDATE SET can_create=$3, can_read=$4, can_update=$5, can_delete=$6`,
      [roleId, moduleName, perm.create, perm.read, perm.update, perm.delete],
    );
  }
}

export function createPostgresStore(): Store {
  return {
    mode: "postgres",
    async getPublicUser(id) {
      await init();
      const users = await query("SELECT * FROM users WHERE id=$1 AND status='active'", [id]);
      const user = users.rows[0] ? mapUser(users.rows[0]) : null;
      if (!user) return null;
      return toPublicUser(user, await loadRoles());
    },
    async findUserByEmail(email) {
      await init();
      const result = await query("SELECT * FROM users WHERE email_normalized=$1", [normalizeEmail(email)]);
      return result.rows[0] ? mapUser(result.rows[0]) : null;
    },
    async listUsers() {
      await init();
      const roles = await loadRoles();
      const users = await query("SELECT * FROM users ORDER BY created_at ASC");
      return users.rows
        .map((row) => toPublicUser(mapUser(row), roles))
        .filter((user): user is PublicUser => Boolean(user));
    },
    async createUser(input) {
      await init();
      const stamp = nowIso();
      const id = createId("user");
      await query(
        `INSERT INTO users (id, email, email_normalized, name, password_hash, role_id, status, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,'active',$7,$7)`,
        [id, input.email, normalizeEmail(input.email), input.name, input.passwordHash, input.roleId, stamp],
      );
      return (await this.getPublicUser(id))!;
    },
    async updateUser(id, patch) {
      await init();
      const current = await query("SELECT * FROM users WHERE id=$1", [id]);
      if (!current.rows[0]) return null;
      const user = mapUser(current.rows[0]);
      const next = { ...user, ...patch, updatedAt: nowIso() };
      await query(
        `UPDATE users SET email=$2, email_normalized=$3, name=$4, password_hash=$5, role_id=$6, status=$7, last_login_at=$8, updated_at=$9 WHERE id=$1`,
        [
          id,
          next.email,
          normalizeEmail(next.email),
          next.name,
          next.passwordHash,
          next.roleId,
          next.status,
          next.lastLoginAt,
          next.updatedAt,
        ],
      );
      return this.getPublicUser(id);
    },
    async deleteUser(id) {
      await init();
      const result = await query("DELETE FROM users WHERE id=$1", [id]);
      return (result.rowCount || 0) > 0;
    },
    async listRoles() {
      await init();
      return loadRoles();
    },
    async createRole(input) {
      await init();
      const stamp = nowIso();
      const role: Role = {
        id: createId("role"),
        name: input.name,
        slug: input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: input.description,
        isSystem: false,
        permissions: input.permissions,
        createdAt: stamp,
        updatedAt: stamp,
      };
      await query(
        `INSERT INTO roles (id, name, slug, description, is_system, created_at, updated_at) VALUES ($1,$2,$3,$4,false,$5,$5)`,
        [role.id, role.name, role.slug, role.description, stamp],
      );
      await savePermissions(role.id, role.permissions);
      return role;
    },
    async updateRole(id, patch) {
      await init();
      const roles = await loadRoles();
      const role = roles.find((item) => item.id === id);
      if (!role) return null;
      const next = { ...role, ...patch, updatedAt: nowIso() };
      await query(`UPDATE roles SET name=$2, description=$3, updated_at=$4 WHERE id=$1`, [
        id,
        next.name,
        next.description,
        next.updatedAt,
      ]);
      if (patch.permissions) await savePermissions(id, patch.permissions);
      return { ...next, permissions: patch.permissions || role.permissions };
    },
    async deleteRole(id) {
      await init();
      const roles = await loadRoles();
      const role = roles.find((item) => item.id === id);
      if (!role || role.isSystem) return false;
      const used = await query("SELECT 1 FROM users WHERE role_id=$1 LIMIT 1", [id]);
      if (used.rows[0]) return false;
      await query("DELETE FROM roles WHERE id=$1", [id]);
      return true;
    },
    async listContacts(filters) {
      await init();
      const contacts = (await query("SELECT * FROM contacts")).rows.map(mapContact);
      const segments = (await query("SELECT * FROM segments")).rows.map(mapSegment);
      return applyContactFilters(contacts, filters, segments);
    },
    async getContact(id) {
      await init();
      const result = await query("SELECT * FROM contacts WHERE id=$1", [id]);
      return result.rows[0] ? mapContact(result.rows[0]) : null;
    },
    async createContact(input) {
      await init();
      const email = normalizeEmail(input.email);
      const existing = await query("SELECT id FROM contacts WHERE email_normalized=$1", [email]);
      if (existing.rows[0]) {
        throw Object.assign(new Error("Un contact avec cet email existe déjà."), { status: 409 });
      }
      const stamp = nowIso();
      const contact: Contact = {
        id: createId("contact"),
        email,
        firstName: input.firstName?.trim() || "",
        lastName: input.lastName?.trim() || "",
        tags: input.tags || [],
        source: input.source || "manuel",
        status: input.status || "active",
        unsubscribedAt: null,
        createdAt: stamp,
        updatedAt: stamp,
      };
      await query(
        `INSERT INTO contacts (id, email, email_normalized, first_name, last_name, tags, source, status, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)`,
        [contact.id, contact.email, email, contact.firstName, contact.lastName, contact.tags, contact.source, contact.status, stamp],
      );
      return contact;
    },
    async updateContact(id, patch) {
      await init();
      const current = await this.getContact(id);
      if (!current) return null;
      const next = {
        ...current,
        email: patch.email ? normalizeEmail(patch.email) : current.email,
        firstName: patch.firstName ?? current.firstName,
        lastName: patch.lastName ?? current.lastName,
        tags: patch.tags ?? current.tags,
        source: patch.source ?? current.source,
        status: patch.status ?? current.status,
        unsubscribedAt: patch.status === "unsubscribed" ? nowIso() : current.unsubscribedAt,
        updatedAt: nowIso(),
      };
      await query(
        `UPDATE contacts SET email=$2, email_normalized=$3, first_name=$4, last_name=$5, tags=$6, source=$7, status=$8, unsubscribed_at=$9, updated_at=$10 WHERE id=$1`,
        [id, next.email, next.email, next.firstName, next.lastName, next.tags, next.source, next.status, next.unsubscribedAt, next.updatedAt],
      );
      return next;
    },
    async deleteContact(id) {
      await init();
      const result = await query("DELETE FROM contacts WHERE id=$1", [id]);
      return (result.rowCount || 0) > 0;
    },
    async importContacts(rows: ContactInput[]) {
      await init();
      const contacts = (await query("SELECT * FROM contacts")).rows.map(mapContact);
      const result = importIntoContacts(contacts, rows);
      const existingIds = new Set(contacts.map((contact) => contact.id));
      for (const contact of result.contacts) {
        if (existingIds.has(contact.id)) continue;
        await query(
          `INSERT INTO contacts (id, email, email_normalized, first_name, last_name, tags, source, status, created_at, updated_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)`,
          [
            contact.id,
            contact.email,
            normalizeEmail(contact.email),
            contact.firstName,
            contact.lastName,
            contact.tags,
            contact.source,
            contact.status,
            contact.createdAt,
          ],
        );
      }
      return result.report;
    },
    async listSegments() {
      await init();
      const segments = (await query("SELECT * FROM segments ORDER BY created_at ASC")).rows.map(mapSegment);
      const contacts = (await query("SELECT * FROM contacts")).rows.map(mapContact);
      return withMemberCounts(segments, contacts);
    },
    async getSegment(id) {
      const segments = await this.listSegments();
      return segments.find((segment) => segment.id === id) || null;
    },
    async createSegment(input) {
      await init();
      const stamp = nowIso();
      const id = createId("seg");
      await query(
        `INSERT INTO segments (id, name, description, filter_status, filter_tags, filter_source, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$7)`,
        [id, input.name, input.description, input.filterStatus, input.filterTags, input.filterSource, stamp],
      );
      return (await this.getSegment(id))!;
    },
    async updateSegment(id, patch) {
      await init();
      const current = await this.getSegment(id);
      if (!current) return null;
      const next = { ...current, ...patch, updatedAt: nowIso() };
      await query(
        `UPDATE segments SET name=$2, description=$3, filter_status=$4, filter_tags=$5, filter_source=$6, updated_at=$7 WHERE id=$1`,
        [id, next.name, next.description, next.filterStatus, next.filterTags, next.filterSource, next.updatedAt],
      );
      return this.getSegment(id);
    },
    async deleteSegment(id) {
      await init();
      const result = await query("DELETE FROM segments WHERE id=$1", [id]);
      return (result.rowCount || 0) > 0;
    },
    async contactsForSegments(segmentIds) {
      await init();
      const contacts = (await query("SELECT * FROM contacts WHERE status='active'")).rows.map(mapContact);
      if (segmentIds.length === 0) return contacts;
      const segments = (await this.listSegments()).filter((segment) => segmentIds.includes(segment.id));
      return contacts.filter((contact) => segments.some((segment) => contactMatchesSegment(contact, segment)));
    },
    async listCampaigns() {
      await init();
      return (await query("SELECT * FROM campaigns ORDER BY updated_at DESC")).rows.map(mapCampaign);
    },
    async getCampaign(id) {
      await init();
      const result = await query("SELECT * FROM campaigns WHERE id=$1", [id]);
      return result.rows[0] ? mapCampaign(result.rows[0]) : null;
    },
    async createCampaign(input) {
      await init();
      const stamp = nowIso();
      const campaign: Campaign = {
        id: createId("camp"),
        name: input.name,
        subject: input.subject || "",
        preheader: input.preheader || "",
        fromName: input.fromName || "",
        fromEmail: input.fromEmail || "",
        replyTo: input.replyTo || "",
        htmlContent: input.htmlContent || "",
        blocks: input.blocks || [],
        segmentIds: input.segmentIds || [],
        status: input.status || "draft",
        sendMode: input.sendMode || "immediate",
        timezone: input.timezone || "Africa/Lome",
        scheduledAt: input.scheduledAt || null,
        endsAt: input.endsAt || null,
        recurrence: input.recurrence || "unique",
        nextRunAt: input.nextRunAt || null,
        lastRunAt: input.lastRunAt || null,
        createdBy: input.createdBy,
        createdAt: stamp,
        updatedAt: stamp,
      };
      await query(
        `INSERT INTO campaigns (id, name, subject, preheader, from_name, from_email, reply_to, html_content, blocks, segment_ids, status, send_mode, timezone, scheduled_at, ends_at, recurrence, next_run_at, last_run_at, created_by, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
        [
          campaign.id,
          campaign.name,
          campaign.subject,
          campaign.preheader,
          campaign.fromName,
          campaign.fromEmail,
          campaign.replyTo,
          campaign.htmlContent,
          JSON.stringify(campaign.blocks),
          campaign.segmentIds,
          campaign.status,
          campaign.sendMode,
          campaign.timezone,
          campaign.scheduledAt,
          campaign.endsAt,
          campaign.recurrence,
          campaign.nextRunAt,
          campaign.lastRunAt,
          campaign.createdBy,
          campaign.createdAt,
          campaign.updatedAt,
        ],
      );
      return campaign;
    },
    async updateCampaign(id, patch) {
      await init();
      const current = await this.getCampaign(id);
      if (!current) return null;
      const next = { ...current, ...patch, updatedAt: nowIso() };
      await query(
        `UPDATE campaigns SET name=$2, subject=$3, preheader=$4, from_name=$5, from_email=$6, reply_to=$7, html_content=$8, blocks=$9::jsonb, segment_ids=$10, status=$11, send_mode=$12, timezone=$13, scheduled_at=$14, ends_at=$15, recurrence=$16, next_run_at=$17, last_run_at=$18, updated_at=$19 WHERE id=$1`,
        [
          id,
          next.name,
          next.subject,
          next.preheader,
          next.fromName,
          next.fromEmail,
          next.replyTo,
          next.htmlContent,
          JSON.stringify(next.blocks),
          next.segmentIds,
          next.status,
          next.sendMode,
          next.timezone,
          next.scheduledAt,
          next.endsAt,
          next.recurrence,
          next.nextRunAt,
          next.lastRunAt,
          next.updatedAt,
        ],
      );
      return next;
    },
    async deleteCampaign(id) {
      await init();
      const result = await query("DELETE FROM campaigns WHERE id=$1", [id]);
      return (result.rowCount || 0) > 0;
    },
    async enqueueCampaign(campaignId) {
      await init();
      const campaign = await this.getCampaign(campaignId);
      if (!campaign) return 0;
      const contacts = await this.contactsForSegments(campaign.segmentIds);
      let added = 0;
      for (const contact of contacts) {
        const result = await query(
          `INSERT INTO campaign_recipients (id, campaign_id, contact_id, email, status, queued_at)
           VALUES ($1,$2,$3,$4,'queued',$5)
           ON CONFLICT (campaign_id, contact_id) DO NOTHING`,
          [createId("rcpt"), campaignId, contact.id, contact.email, nowIso()],
        );
        added += result.rowCount || 0;
      }
      return added;
    },
    async listQueuedRecipients(limit) {
      await init();
      return (await query("SELECT * FROM campaign_recipients WHERE status='queued' ORDER BY queued_at ASC LIMIT $1", [limit])).rows.map(
        mapRecipient,
      );
    },
    async updateRecipient(id, patch) {
      await init();
      const current = await query("SELECT * FROM campaign_recipients WHERE id=$1", [id]);
      if (!current.rows[0]) return;
      const recipient = { ...mapRecipient(current.rows[0]), ...patch };
      await query(
        `UPDATE campaign_recipients SET status=$2, provider=$3, error_message=$4, sent_at=$5 WHERE id=$1`,
        [id, recipient.status, recipient.provider, recipient.errorMessage, recipient.sentAt],
      );
    },
    async dueScheduledCampaigns(now) {
      await init();
      return (
        await query(
          `SELECT * FROM campaigns WHERE status='scheduled' AND next_run_at IS NOT NULL AND next_run_at <= $1 AND (ends_at IS NULL OR ends_at >= $1)`,
          [now],
        )
      ).rows.map(mapCampaign);
    },
    async listMedia() {
      await init();
      return (await query("SELECT * FROM media_assets ORDER BY created_at DESC")).rows.map(mapMedia);
    },
    async getMedia(id) {
      await init();
      const result = await query("SELECT * FROM media_assets WHERE id=$1", [id]);
      return result.rows[0] ? mapMedia(result.rows[0]) : null;
    },
    async getMediaBytes(id) {
      await init();
      const result = await query("SELECT bytes FROM media_blobs WHERE id=$1", [id]);
      const asset = await this.getMedia(id);
      if (!result.rows[0] || !asset) return null;
      return { mimeType: asset.mimeType, bytes: result.rows[0].bytes as Buffer };
    },
    async createMedia(asset, bytes) {
      await init();
      const media: MediaAsset = { ...asset, createdAt: nowIso() };
      await query(
        `INSERT INTO media_assets (id, filename, mime_type, size_bytes, storage_provider, public_url, storage_key, width, height, alt_text, uploaded_by, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          media.id,
          media.filename,
          media.mimeType,
          media.sizeBytes,
          media.storageProvider,
          media.publicUrl,
          media.storageKey,
          media.width,
          media.height,
          media.altText,
          media.uploadedBy,
          media.createdAt,
        ],
      );
      if (bytes) {
        await query(`INSERT INTO media_blobs (id, bytes) VALUES ($1,$2)`, [media.id, bytes]);
      }
      return media;
    },
    async deleteMedia(id) {
      await init();
      const result = await query("DELETE FROM media_assets WHERE id=$1", [id]);
      return (result.rowCount || 0) > 0;
    },
    async getBranding() {
      await init();
      const result = await query("SELECT * FROM branding_settings WHERE id='default'");
      return withZcashDefaults(mapBranding(result.rows[0]));
    },
    async updateBranding(patch) {
      await init();
      const next = { ...(await this.getBranding()), ...patch, updatedAt: nowIso() };
      await query(
        `INSERT INTO branding_settings (id, organization_name, slogan, mission, audience, logo_url, primary_color, accent_color, background_color, font_family, sender_name, sender_email, reply_to, signature, footer_text, website_url, social_x, social_whatsapp, social_telegram, social_medium, social_substack, social_gleyo, social_linkedin, social_instagram, updated_at)
         VALUES ('default',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
         ON CONFLICT (id) DO UPDATE SET organization_name=$1, slogan=$2, mission=$3, audience=$4, logo_url=$5, primary_color=$6, accent_color=$7, background_color=$8, font_family=$9, sender_name=$10, sender_email=$11, reply_to=$12, signature=$13, footer_text=$14, website_url=$15, social_x=$16, social_whatsapp=$17, social_telegram=$18, social_medium=$19, social_substack=$20, social_gleyo=$21, social_linkedin=$22, social_instagram=$23, updated_at=$24`,
        [
          next.organizationName,
          next.slogan,
          next.mission,
          next.audience,
          next.logoUrl,
          next.primaryColor,
          next.accentColor,
          next.backgroundColor,
          next.fontFamily,
          next.senderName,
          next.senderEmail,
          next.replyTo,
          next.signature,
          next.footerText,
          next.websiteUrl,
          next.socialX,
          next.socialWhatsapp,
          next.socialTelegram,
          next.socialMedium,
          next.socialSubstack,
          next.socialGleyo,
          next.socialLinkedin,
          next.socialInstagram,
          next.updatedAt,
        ],
      );
      return next;
    },
    async getProviders() {
      await init();
      const result = await query("SELECT * FROM provider_settings WHERE id='default'");
      return mapProviders(result.rows[0]);
    },
    async updateProviders(patch) {
      await init();
      const next = { ...(await this.getProviders()), ...patch, updatedAt: nowIso() };
      await query(
        `INSERT INTO provider_settings (id, active_provider, live_sending_enabled, kit_api_key, kit_api_secret, ses_access_key, ses_secret_key, ses_region, ses_from_email, smtp_host, smtp_port, smtp_user, smtp_password, smtp_secure, batch_size, updated_at)
         VALUES ('default',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (id) DO UPDATE SET active_provider=$1, live_sending_enabled=$2, kit_api_key=$3, kit_api_secret=$4, ses_access_key=$5, ses_secret_key=$6, ses_region=$7, ses_from_email=$8, smtp_host=$9, smtp_port=$10, smtp_user=$11, smtp_password=$12, smtp_secure=$13, batch_size=$14, updated_at=$15`,
        [
          next.activeProvider,
          next.liveSendingEnabled,
          next.kitApiKey,
          next.kitApiSecret,
          next.sesAccessKey,
          next.sesSecretKey,
          next.sesRegion,
          next.sesFromEmail,
          next.smtpHost,
          next.smtpPort,
          next.smtpUser,
          next.smtpPassword,
          next.smtpSecure,
          next.batchSize,
          next.updatedAt,
        ],
      );
      return next;
    },
    async addAudit(entry) {
      await init();
      const log: AuditLog = { ...entry, id: createId("alog"), createdAt: nowIso() };
      await query(
        `INSERT INTO audit_logs (id, user_id, user_email, module, action, entity_id, entity_label, details, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9)`,
        [log.id, log.userId, log.userEmail, log.module, log.action, log.entityId, log.entityLabel, JSON.stringify(log.details), log.createdAt],
      );
      return log;
    },
    async listAudit(filters) {
      await init();
      const result = await query("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 500");
      return result.rows
        .map(
          (row): AuditLog => ({
            id: row.id,
            userId: row.user_id,
            userEmail: row.user_email,
            module: row.module,
            action: row.action,
            entityId: row.entity_id,
            entityLabel: row.entity_label,
            details: typeof row.details === "string" ? JSON.parse(row.details) : row.details || {},
            createdAt: asIso(row.created_at) || nowIso(),
          }),
        )
        .filter((log) => {
          if (filters?.user && log.userEmail !== filters.user && log.userId !== filters.user) return false;
          if (filters?.module && log.module !== filters.module) return false;
          if (filters?.action && log.action !== filters.action) return false;
          return true;
        });
    },
    async addSendLog(entry) {
      await init();
      const log: SendLog = { ...entry, id: createId("slog"), createdAt: nowIso() };
      await query(
        `INSERT INTO send_logs (id, campaign_id, campaign_name, recipient_id, contact_id, email, status, provider, error_message, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [log.id, log.campaignId, log.campaignName, log.recipientId, log.contactId, log.email, log.status, log.provider, log.errorMessage, log.createdAt],
      );
      return log;
    },
    async listSendLogs(filters) {
      await init();
      const result = await query("SELECT * FROM send_logs ORDER BY created_at DESC LIMIT 500");
      return result.rows
        .map(
          (row): SendLog => ({
            id: row.id,
            campaignId: row.campaign_id,
            campaignName: row.campaign_name,
            recipientId: row.recipient_id,
            contactId: row.contact_id,
            email: row.email,
            status: row.status,
            provider: row.provider,
            errorMessage: row.error_message,
            createdAt: asIso(row.created_at) || nowIso(),
          }),
        )
        .filter((log) => {
          if (filters?.campaignId && log.campaignId !== filters.campaignId) return false;
          if (filters?.status && log.status !== filters.status) return false;
          return true;
        });
    },
    async unsubscribeByEmail(email, campaignId) {
      await init();
      const contact = (await query("SELECT * FROM contacts WHERE email_normalized=$1", [normalizeEmail(email)])).rows[0];
      if (!contact) return null;
      const mapped = mapContact(contact);
      await query(`UPDATE contacts SET status='unsubscribed', unsubscribed_at=$2, updated_at=$2 WHERE id=$1`, [
        mapped.id,
        nowIso(),
      ]);
      await query(
        `INSERT INTO unsubscribe_events (id, contact_id, email, campaign_id, created_at) VALUES ($1,$2,$3,$4,$5)`,
        [createId("unsub"), mapped.id, mapped.email, campaignId || null, nowIso()],
      );
      await this.addSendLog({
        campaignId: campaignId || null,
        campaignName: null,
        recipientId: null,
        contactId: mapped.id,
        email: mapped.email,
        status: "unsubscribed",
        provider: "system",
        errorMessage: null,
      });
      return { ...mapped, status: "unsubscribed", unsubscribedAt: nowIso() };
    },
    async dashboardStats() {
      await init();
      const contacts = (await query("SELECT * FROM contacts")).rows.map(mapContact);
      const campaigns = (await query("SELECT * FROM campaigns")).rows.map(mapCampaign);
      const recipients = (await query("SELECT * FROM campaign_recipients")).rows.map(mapRecipient);
      const sendLogs = await this.listSendLogs();
      return computeStats({ contacts, campaigns, recipients, sendLogs });
    },
  };
}
