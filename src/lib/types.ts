export const MODULES = [
  "campaigns",
  "contacts",
  "segments",
  "media",
  "branding",
  "providers",
  "users",
  "logs",
] as const;

export type ModuleName = (typeof MODULES)[number];
export type CrudAction = "create" | "read" | "update" | "delete";

export type PermissionMatrix = Record<
  ModuleName,
  { create: boolean; read: boolean; update: boolean; delete: boolean }
>;

export type ContactStatus = "active" | "unsubscribed" | "bounced";
export type CampaignStatus =
  | "draft"
  | "scheduled"
  | "sending"
  | "sent"
  | "paused"
  | "cancelled";
export type Recurrence = "unique" | "daily" | "weekly" | "monthly";
export type RecipientStatus = "queued" | "sent" | "failed" | "unsubscribed";
export type ProviderId = "sandbox" | "kit" | "ses" | "smtp";

export type Role = {
  id: string;
  name: string;
  slug: string;
  description: string;
  isSystem: boolean;
  permissions: PermissionMatrix;
  createdAt: string;
  updatedAt: string;
};

export type User = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  roleId: string;
  status: "active" | "disabled";
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PublicUser = Omit<User, "passwordHash"> & {
  roleName: string;
  permissions: PermissionMatrix;
};

export type Contact = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  tags: string[];
  source: string;
  status: ContactStatus;
  unsubscribedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Segment = {
  id: string;
  name: string;
  description: string;
  filterStatus: ContactStatus | null;
  filterTags: string[];
  filterSource: string | null;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
};

export type EmailBlock =
  | { id: string; type: "heading"; text: string }
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "list"; items: string[] }
  | { id: string; type: "button"; label: string; href: string }
  | { id: string; type: "divider" }
  | { id: string; type: "image"; src: string; alt: string; width: number };

export type Campaign = {
  id: string;
  name: string;
  subject: string;
  preheader: string;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  htmlContent: string;
  blocks: EmailBlock[];
  segmentIds: string[];
  status: CampaignStatus;
  sendMode: "immediate" | "scheduled";
  timezone: string;
  scheduledAt: string | null;
  endsAt: string | null;
  recurrence: Recurrence;
  nextRunAt: string | null;
  lastRunAt: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CampaignRecipient = {
  id: string;
  campaignId: string;
  contactId: string;
  email: string;
  status: RecipientStatus;
  provider: string | null;
  errorMessage: string | null;
  queuedAt: string;
  sentAt: string | null;
};

export type MediaAsset = {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storageProvider: string;
  publicUrl: string;
  storageKey: string | null;
  width: number | null;
  height: number | null;
  altText: string;
  uploadedBy: string | null;
  createdAt: string;
};

export type BrandingSettings = {
  organizationName: string;
  slogan: string;
  mission: string;
  audience: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  fontFamily: string;
  senderName: string;
  senderEmail: string;
  replyTo: string;
  signature: string;
  footerText: string;
  websiteUrl: string;
  socialX: string;
  socialWhatsapp: string;
  socialTelegram: string;
  socialMedium: string;
  socialSubstack: string;
  socialGleyo: string;
  socialLinkedin: string;
  socialInstagram: string;
  updatedAt: string;
};

export type ProviderSettings = {
  activeProvider: ProviderId;
  liveSendingEnabled: boolean;
  kitApiKey: string;
  kitApiSecret: string;
  sesAccessKey: string;
  sesSecretKey: string;
  sesRegion: string;
  sesFromEmail: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword: string;
  smtpSecure: boolean;
  batchSize: number;
  updatedAt: string;
};

export type AuditLog = {
  id: string;
  userId: string | null;
  userEmail: string | null;
  module: string;
  action: string;
  entityId: string | null;
  entityLabel: string | null;
  details: Record<string, unknown>;
  createdAt: string;
};

export type SendLog = {
  id: string;
  campaignId: string | null;
  campaignName: string | null;
  recipientId: string | null;
  contactId: string | null;
  email: string;
  status: RecipientStatus | "simulated";
  provider: string;
  errorMessage: string | null;
  createdAt: string;
};

export type ImportReport = {
  added: number;
  duplicates: number;
  invalid: number;
  addedEmails: string[];
  duplicateEmails: string[];
  invalidRows: { row: number; reason: string; value: string }[];
};

export type DashboardStats = {
  contacts: number;
  activeContacts: number;
  unsubscribed: number;
  campaigns: number;
  sentCampaigns: number;
  scheduledCampaigns: number;
  queued: number;
  sentToday: number;
  failed: number;
};
