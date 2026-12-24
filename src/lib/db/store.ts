import type {
  AuditLog,
  BrandingSettings,
  Campaign,
  CampaignRecipient,
  Contact,
  DashboardStats,
  ImportReport,
  MediaAsset,
  ProviderSettings,
  PublicUser,
  Role,
  Segment,
  SendLog,
  User,
} from "../types";

export type ContactInput = {
  email: string;
  firstName?: string;
  lastName?: string;
  tags?: string[];
  source?: string;
  status?: Contact["status"];
};

export type Store = {
  mode: "demo" | "postgres";
  getPublicUser(id: string): Promise<PublicUser | null>;
  findUserByEmail(email: string): Promise<User | null>;
  listUsers(): Promise<PublicUser[]>;
  createUser(input: {
    email: string;
    name: string;
    passwordHash: string;
    roleId: string;
  }): Promise<PublicUser>;
  updateUser(
    id: string,
    patch: Partial<Pick<User, "name" | "email" | "roleId" | "status" | "passwordHash" | "lastLoginAt">>,
  ): Promise<PublicUser | null>;
  deleteUser(id: string): Promise<boolean>;
  listRoles(): Promise<Role[]>;
  createRole(input: { name: string; description: string; permissions: Role["permissions"] }): Promise<Role>;
  updateRole(
    id: string,
    patch: Partial<Pick<Role, "name" | "description" | "permissions">>,
  ): Promise<Role | null>;
  deleteRole(id: string): Promise<boolean>;
  listContacts(query?: {
    search?: string;
    status?: string;
    tag?: string;
    segmentId?: string;
  }): Promise<Contact[]>;
  getContact(id: string): Promise<Contact | null>;
  createContact(input: ContactInput): Promise<Contact>;
  updateContact(id: string, patch: Partial<ContactInput> & { status?: Contact["status"] }): Promise<Contact | null>;
  deleteContact(id: string): Promise<boolean>;
  importContacts(rows: ContactInput[]): Promise<ImportReport>;
  listSegments(): Promise<Segment[]>;
  getSegment(id: string): Promise<Segment | null>;
  createSegment(input: Omit<Segment, "id" | "memberCount" | "createdAt" | "updatedAt">): Promise<Segment>;
  updateSegment(
    id: string,
    patch: Partial<Omit<Segment, "id" | "memberCount" | "createdAt" | "updatedAt">>,
  ): Promise<Segment | null>;
  deleteSegment(id: string): Promise<boolean>;
  contactsForSegments(segmentIds: string[]): Promise<Contact[]>;
  listCampaigns(): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | null>;
  createCampaign(input: Partial<Campaign> & { name: string; createdBy: string | null }): Promise<Campaign>;
  updateCampaign(id: string, patch: Partial<Campaign>): Promise<Campaign | null>;
  deleteCampaign(id: string): Promise<boolean>;
  enqueueCampaign(campaignId: string): Promise<number>;
  listQueuedRecipients(limit: number): Promise<CampaignRecipient[]>;
  updateRecipient(
    id: string,
    patch: Partial<Pick<CampaignRecipient, "status" | "provider" | "errorMessage" | "sentAt">>,
  ): Promise<void>;
  dueScheduledCampaigns(nowIso: string): Promise<Campaign[]>;
  listMedia(): Promise<MediaAsset[]>;
  getMedia(id: string): Promise<MediaAsset | null>;
  getMediaBytes(id: string): Promise<{ mimeType: string; bytes: Buffer } | null>;
  createMedia(
    asset: Omit<MediaAsset, "createdAt">,
    bytes?: Buffer,
  ): Promise<MediaAsset>;
  deleteMedia(id: string): Promise<boolean>;
  getBranding(): Promise<BrandingSettings>;
  updateBranding(patch: Partial<BrandingSettings>): Promise<BrandingSettings>;
  getProviders(): Promise<ProviderSettings>;
  updateProviders(patch: Partial<ProviderSettings>): Promise<ProviderSettings>;
  addAudit(entry: Omit<AuditLog, "id" | "createdAt">): Promise<AuditLog>;
  listAudit(filters?: { user?: string; module?: string; action?: string }): Promise<AuditLog[]>;
  addSendLog(entry: Omit<SendLog, "id" | "createdAt">): Promise<SendLog>;
  listSendLogs(filters?: { campaignId?: string; status?: string }): Promise<SendLog[]>;
  unsubscribeByEmail(email: string, campaignId?: string | null): Promise<Contact | null>;
  dashboardStats(): Promise<DashboardStats>;
};
