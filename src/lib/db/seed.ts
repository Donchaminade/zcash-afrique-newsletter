import { hashSync } from "bcryptjs";
import {
  COMMUNITY_ACTIVITIES,
  COMMUNITY_AUDIENCE,
  COMMUNITY_LINK_ITEMS,
  COMMUNITY_LINKS,
  COMMUNITY_MISSION,
  COMMUNITY_NAME,
  COMMUNITY_SLOGAN,
} from "../community";
import { nowIso } from "../ids";
import { systemRoles } from "../rbac";
import type {
  AuditLog,
  BrandingSettings,
  Campaign,
  CampaignRecipient,
  Contact,
  MediaAsset,
  ProviderSettings,
  Segment,
  SendLog,
  User,
} from "../types";

export const DEMO_ADMIN_EMAIL = "admin@zcashafrique.demo";
export const DEMO_ADMIN_PASSWORD = "ZcashAfrique2026!";

export {
  COMMUNITY_ACTIVITIES,
  COMMUNITY_AUDIENCE,
  COMMUNITY_LINKS,
  COMMUNITY_MISSION,
};

const DEMO_HASH = hashSync(DEMO_ADMIN_PASSWORD, 10);

export type DemoState = {
  roles: ReturnType<typeof systemRoles>;
  users: User[];
  contacts: Contact[];
  segments: Segment[];
  contactSegments: { contactId: string; segmentId: string }[];
  campaigns: Campaign[];
  recipients: CampaignRecipient[];
  media: MediaAsset[];
  mediaBytes: Record<string, { mimeType: string; base64: string }>;
  branding: BrandingSettings;
  providers: ProviderSettings;
  auditLogs: AuditLog[];
  sendLogs: SendLog[];
  unsubscribeEvents: {
    id: string;
    contactId: string | null;
    email: string;
    campaignId: string | null;
    createdAt: string;
  }[];
};

function daysAgo(days: number, hours = 0): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  date.setUTCHours(date.getUTCHours() - hours);
  return date.toISOString();
}

export function defaultBranding(): BrandingSettings {
  return {
    organizationName: COMMUNITY_NAME,
    slogan: COMMUNITY_SLOGAN,
    mission: COMMUNITY_MISSION,
    audience: COMMUNITY_AUDIENCE,
    logoUrl: "",
    primaryColor: "#111214",
    accentColor: "#F4B728",
    backgroundColor: "#F7F7F5",
    fontFamily: "Georgia, 'Times New Roman', serif",
    senderName: COMMUNITY_NAME,
    senderEmail: "communaute@zcashafrique.demo",
    replyTo: "contact@zcashafrique.demo",
    signature: `${COMMUNITY_SLOGAN}\nL'équipe ${COMMUNITY_NAME}`,
    footerText:
      "Zcash Afrique — communauté francophone autour de Zcash et de la confidentialité financière. Vous recevez ce message car vous êtes inscrit à notre lettre d'information.",
    websiteUrl: COMMUNITY_LINKS.medium,
    socialX: COMMUNITY_LINKS.x,
    socialWhatsapp: COMMUNITY_LINKS.whatsapp,
    socialTelegram: COMMUNITY_LINKS.telegram,
    socialMedium: COMMUNITY_LINKS.medium,
    socialSubstack: COMMUNITY_LINKS.substack,
    socialGleyo: COMMUNITY_LINKS.gleyo,
    socialLinkedin: "",
    socialInstagram: "",
    updatedAt: nowIso(),
  };
}

// Anciennes valeurs par défaut (avant la charte Zcash) : on les remplace par la charte officielle.
const LEGACY_DEFAULTS: Record<string, string[]> = {
  primaryColor: ["#0F172A", "#0f172a"],
  accentColor: ["#C88A1E", "#c88a1e"],
  backgroundColor: ["#F8FAFC", "#f8fafc"],
};

export function withZcashDefaults(branding: BrandingSettings): BrandingSettings {
  const next = { ...branding };
  const defaults = defaultBranding();
  for (const key of ["primaryColor", "accentColor", "backgroundColor"] as const) {
    if (!next[key] || LEGACY_DEFAULTS[key].includes(next[key])) next[key] = defaults[key];
  }
  return next;
}

export function defaultProviders(): ProviderSettings {
  return {
    activeProvider: "sandbox",
    liveSendingEnabled: false,
    kitApiKey: "",
    kitApiSecret: "",
    sesAccessKey: "",
    sesSecretKey: "",
    sesRegion: "eu-west-1",
    sesFromEmail: "",
    smtpHost: "",
    smtpPort: 587,
    smtpUser: "",
    smtpPassword: "",
    smtpSecure: false,
    batchSize: 50,
    updatedAt: nowIso(),
  };
}

export function createSeedState(): DemoState {
  const now = nowIso();
  const roles = systemRoles(now);

  const users: User[] = [
    {
      id: "user_admin",
      email: DEMO_ADMIN_EMAIL,
      name: "Afi Super Admin",
      passwordHash: DEMO_HASH,
      roleId: "role_super_admin",
      status: "active",
      lastLoginAt: daysAgo(0, 2),
      createdAt: daysAgo(40),
      updatedAt: now,
    },
    {
      id: "user_editor",
      email: "editeur@zcashafrique.demo",
      name: "Kossi Éditeur",
      passwordHash: DEMO_HASH,
      roleId: "role_editor",
      status: "active",
      lastLoginAt: daysAgo(1),
      createdAt: daysAgo(30),
      updatedAt: now,
    },
    {
      id: "user_contacts",
      email: "contacts@zcashafrique.demo",
      name: "Ama Contacts",
      passwordHash: DEMO_HASH,
      roleId: "role_contacts",
      status: "active",
      lastLoginAt: daysAgo(2),
      createdAt: daysAgo(28),
      updatedAt: now,
    },
    {
      id: "user_reader",
      email: "lecteur@zcashafrique.demo",
      name: "Yao Lecteur",
      passwordHash: DEMO_HASH,
      roleId: "role_reader",
      status: "active",
      lastLoginAt: daysAgo(5),
      createdAt: daysAgo(20),
      updatedAt: now,
    },
  ];

  const contacts: Contact[] = [
    ["ama.koffi@example.tg", "Ama", "Koffi", ["luma", "atelier"], "luma", "active"],
    ["kossi.mensah@example.tg", "Kossi", "Mensah", ["luma"], "luma", "active"],
    ["afi.dossou@example.tg", "Afi", "Dossou", ["partenaire"], "csv", "active"],
    ["yao.agbeko@example.tg", "Yao", "Agbeko", ["atelier"], "manuel", "active"],
    ["esi.adjovi@example.tg", "Esi", "Adjovi", ["newsletter"], "csv", "active"],
    ["komi.lawson@example.tg", "Komi", "Lawson", ["luma", "vip"], "luma", "active"],
    ["abla.sossou@example.tg", "Abla", "Sossou", ["newsletter"], "csv", "unsubscribed"],
    ["kodjo.amegan@example.tg", "Kodjo", "Amegan", ["partenaire"], "manuel", "active"],
    ["akosua.nyarko@example.tg", "Akosua", "Nyarko", ["atelier"], "csv", "bounced"],
    ["selom.gakpe@example.tg", "Sélom", "Gakpé", ["vip"], "manuel", "active"],
    ["mawuli.tetteh@example.tg", "Mawuli", "Tetteh", ["newsletter"], "luma", "active"],
    ["dela.fiagbe@example.tg", "Déla", "Fiagbé", ["luma"], "luma", "active"],
  ].map((row, index) => ({
    id: `contact_${index + 1}`,
    email: row[0] as string,
    firstName: row[1] as string,
    lastName: row[2] as string,
    tags: row[3] as string[],
    source: row[4] as string,
    status: row[5] as Contact["status"],
    unsubscribedAt: row[5] === "unsubscribed" ? daysAgo(3) : null,
    createdAt: daysAgo(18 - index),
    updatedAt: daysAgo(2),
  }));

  const segments: Segment[] = [
    {
      id: "seg_all",
      name: "Tous les actifs",
      description: "Contacts au statut actif.",
      filterStatus: "active",
      filterTags: [],
      filterSource: null,
      memberCount: 0,
      createdAt: daysAgo(20),
      updatedAt: now,
    },
    {
      id: "seg_luma",
      name: "Invités Luma",
      description: "Contacts importés depuis Luma.",
      filterStatus: "active",
      filterTags: ["luma"],
      filterSource: "luma",
      memberCount: 0,
      createdAt: daysAgo(16),
      updatedAt: now,
    },
    {
      id: "seg_atelier",
      name: "Ateliers Zcash",
      description: "Participants aux ateliers pratiques et sessions de découverte.",
      filterStatus: "active",
      filterTags: ["atelier"],
      filterSource: null,
      memberCount: 0,
      createdAt: daysAgo(12),
      updatedAt: now,
    },
  ];

  const campaigns: Campaign[] = [
    {
      id: "camp_welcome",
      name: "Bienvenue — Zcash Afrique",
      subject: "Bienvenue dans Zcash Afrique",
      preheader: "La confidentialité n'a pas de frontières. Construisons ensemble.",
      fromName: "Zcash Afrique",
      fromEmail: "communaute@zcashafrique.demo",
      replyTo: "contact@zcashafrique.demo",
      htmlContent: "",
      blocks: [
        { id: "b1", type: "heading", text: "Bienvenue dans Zcash Afrique" },
        {
          id: "b2",
          type: "paragraph",
          text: "La confidentialité n'a pas de frontières. Construisons ensemble.",
        },
        {
          id: "b3",
          type: "paragraph",
          text: COMMUNITY_MISSION,
        },
        { id: "b4", type: "list", items: COMMUNITY_ACTIVITIES },
        {
          id: "b5",
          type: "paragraph",
          text: COMMUNITY_AUDIENCE,
        },
        { id: "b6", type: "button", label: "Rejoindre le Telegram", href: COMMUNITY_LINKS.telegram },
      ],
      segmentIds: ["seg_all"],
      status: "sent",
      sendMode: "immediate",
      timezone: "Africa/Lome",
      scheduledAt: null,
      endsAt: null,
      recurrence: "unique",
      nextRunAt: null,
      lastRunAt: daysAgo(6),
      createdBy: "user_admin",
      createdAt: daysAgo(8),
      updatedAt: daysAgo(6),
    },
    {
      id: "camp_atelier",
      name: "Atelier de découverte Zcash",
      subject: "Inscription à l'atelier de découverte Zcash",
      preheader: "Session pratique ouverte aux débutants.",
      fromName: "Zcash Afrique",
      fromEmail: "communaute@zcashafrique.demo",
      replyTo: "contact@zcashafrique.demo",
      htmlContent: "",
      blocks: [
        { id: "b1", type: "heading", text: "Atelier de découverte Zcash" },
        {
          id: "b2",
          type: "paragraph",
          text: "Nous ouvrons les inscriptions pour un atelier pratique. Aucune expérience blockchain n'est requise.",
        },
        {
          id: "b3",
          type: "list",
          items: ["Accueil à 9h00", "Session pratique", "Échanges libres"],
        },
      ],
      segmentIds: ["seg_atelier"],
      status: "scheduled",
      sendMode: "scheduled",
      timezone: "Africa/Lome",
      scheduledAt: new Date(Date.now() + 3 * 86400000).toISOString(),
      endsAt: null,
      recurrence: "unique",
      nextRunAt: new Date(Date.now() + 3 * 86400000).toISOString(),
      lastRunAt: null,
      createdBy: "user_editor",
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    },
    {
      id: "camp_draft",
      name: "Modèle d'accueil — Zcash Afrique",
      subject: "Bienvenue dans Zcash Afrique",
      preheader: "La confidentialité n'a pas de frontières. Construisons ensemble.",
      fromName: "Zcash Afrique",
      fromEmail: "communaute@zcashafrique.demo",
      replyTo: "contact@zcashafrique.demo",
      htmlContent: "",
      blocks: [
        { id: "b1", type: "heading", text: "Bienvenue dans Zcash Afrique" },
        {
          id: "b2",
          type: "paragraph",
          text: "La confidentialité n'a pas de frontières. Construisons ensemble.",
        },
        { id: "b3", type: "paragraph", text: COMMUNITY_MISSION },
        { id: "b4", type: "heading", text: "Ce que nous faisons ensemble" },
        { id: "b5", type: "list", items: COMMUNITY_ACTIVITIES },
        { id: "b6", type: "heading", text: "À qui s'adresse la communauté" },
        { id: "b7", type: "paragraph", text: COMMUNITY_AUDIENCE },
        { id: "b8", type: "heading", text: "Liens utiles" },
        {
          id: "b9",
          type: "list",
          items: COMMUNITY_LINK_ITEMS,
        },
        { id: "b10", type: "button", label: "Rejoindre WhatsApp", href: COMMUNITY_LINKS.whatsapp },
      ],
      segmentIds: ["seg_all"],
      status: "draft",
      sendMode: "immediate",
      timezone: "Africa/Lome",
      scheduledAt: null,
      endsAt: null,
      recurrence: "unique",
      nextRunAt: null,
      lastRunAt: null,
      createdBy: "user_editor",
      createdAt: daysAgo(1),
      updatedAt: daysAgo(0, 4),
    },
    {
      id: "camp_weekly",
      name: "Veille confidentialité",
      subject: "La veille Zcash Afrique",
      preheader: "Ressources et rendez-vous de la communauté.",
      fromName: "Zcash Afrique",
      fromEmail: "communaute@zcashafrique.demo",
      replyTo: "contact@zcashafrique.demo",
      htmlContent: "",
      blocks: [
        { id: "b1", type: "heading", text: "Veille Zcash Afrique" },
        {
          id: "b2",
          type: "paragraph",
          text: "Une sélection courte de ressources sur Zcash, la confidentialité financière et les rendez-vous de la communauté.",
        },
      ],
      segmentIds: ["seg_luma"],
      status: "paused",
      sendMode: "scheduled",
      timezone: "Africa/Lome",
      scheduledAt: daysAgo(10),
      endsAt: null,
      recurrence: "weekly",
      nextRunAt: new Date(Date.now() + 5 * 86400000).toISOString(),
      lastRunAt: daysAgo(9),
      createdBy: "user_admin",
      createdAt: daysAgo(21),
      updatedAt: daysAgo(4),
    },
  ];

  const recipients: CampaignRecipient[] = contacts
    .filter((contact) => contact.status === "active")
    .slice(0, 8)
    .map((contact, index) => ({
      id: `rcpt_${index + 1}`,
      campaignId: "camp_welcome",
      contactId: contact.id,
      email: contact.email,
      status: "sent" as const,
      provider: "sandbox",
      errorMessage: null,
      queuedAt: daysAgo(6, 1),
      sentAt: daysAgo(6),
    }));

  const sendLogs: SendLog[] = recipients.map((recipient, index) => ({
    id: `slog_${index + 1}`,
    campaignId: "camp_welcome",
    campaignName: "Bienvenue — Zcash Afrique",
    recipientId: recipient.id,
    contactId: recipient.contactId,
    email: recipient.email,
    status: "sent",
    provider: "sandbox",
    errorMessage: null,
    createdAt: daysAgo(6),
  }));

  sendLogs.push({
    id: "slog_fail",
    campaignId: "camp_welcome",
    campaignName: "Bienvenue — Zcash Afrique",
    recipientId: null,
    contactId: "contact_9",
    email: "akosua.nyarko@example.tg",
    status: "failed",
    provider: "sandbox",
    errorMessage: "Boîte indisponible (simulation de rebond).",
    createdAt: daysAgo(6),
  });

  const auditLogs: AuditLog[] = [
    {
      id: "alog_1",
      userId: "user_admin",
      userEmail: DEMO_ADMIN_EMAIL,
      module: "campaigns",
      action: "create",
      entityId: "camp_welcome",
      entityLabel: "Bienvenue — Zcash Afrique",
      details: { status: "draft" },
      createdAt: daysAgo(8),
    },
    {
      id: "alog_2",
      userId: "user_admin",
      userEmail: DEMO_ADMIN_EMAIL,
      module: "campaigns",
      action: "update",
      entityId: "camp_welcome",
      entityLabel: "Bienvenue — Zcash Afrique",
      details: { status: "sent", mode: "sandbox" },
      createdAt: daysAgo(6),
    },
    {
      id: "alog_3",
      userId: "user_contacts",
      userEmail: "contacts@zcashafrique.demo",
      module: "contacts",
      action: "create",
      entityId: "import_luma",
      entityLabel: "Import Luma",
      details: { added: 5, duplicates: 1, invalid: 0 },
      createdAt: daysAgo(5),
    },
    {
      id: "alog_4",
      userId: "user_editor",
      userEmail: "editeur@zcashafrique.demo",
      module: "campaigns",
      action: "create",
      entityId: "camp_atelier",
      entityLabel: "Atelier de découverte Zcash",
      details: { status: "scheduled" },
      createdAt: daysAgo(2),
    },
  ];

  return {
    roles,
    users,
    contacts,
    segments,
    contactSegments: [],
    campaigns,
    recipients,
    media: [],
    mediaBytes: {},
    branding: defaultBranding(),
    providers: defaultProviders(),
    auditLogs,
    sendLogs,
    unsubscribeEvents: [],
  };
}
