import { mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname } from "path";
import { createId, normalizeEmail, nowIso } from "../ids";
import type {
  AuditLog,
  BrandingSettings,
  Campaign,
  CampaignRecipient,
  Contact,
  MediaAsset,
  ProviderSettings,
  PublicUser,
  Role,
  Segment,
  SendLog,
  User,
} from "../types";
import {
  applyContactFilters,
  computeStats,
  contactMatchesSegment,
  importIntoContacts,
  toPublicUser,
  withMemberCounts,
} from "./helpers";
import { createSeedState, withZcashDefaults, type DemoState } from "./seed";
import type { ContactInput, Store } from "./store";

const DEMO_FILE = "/tmp/zcash-afrique-demo-store.json";

type GlobalDemo = {
  state: DemoState;
};

const globalStore = globalThis as typeof globalThis & { __zcashAfriqueDemo?: GlobalDemo };

function persist(state: DemoState) {
  try {
    mkdirSync(dirname(DEMO_FILE), { recursive: true });
    writeFileSync(DEMO_FILE, JSON.stringify(state));
  } catch {
    // Le système de fichiers peut être en lecture seule hors /tmp.
  }
}

function loadState(): DemoState {
  if (globalStore.__zcashAfriqueDemo?.state) return globalStore.__zcashAfriqueDemo.state;
  try {
    const raw = readFileSync(DEMO_FILE, "utf8");
    const parsed = JSON.parse(raw) as DemoState;
    globalStore.__zcashAfriqueDemo = { state: parsed };
    return parsed;
  } catch {
    const state = createSeedState();
    globalStore.__zcashAfriqueDemo = { state };
    persist(state);
    return state;
  }
}

function save(mutator: (state: DemoState) => void): DemoState {
  const state = loadState();
  mutator(state);
  persist(state);
  return state;
}

export function createDemoStore(): Store {
  return {
    mode: "demo",
    async getPublicUser(id) {
      const state = loadState();
      const user = state.users.find((item) => item.id === id && item.status === "active");
      return user ? toPublicUser(user, state.roles) : null;
    },
    async findUserByEmail(email) {
      const needle = normalizeEmail(email);
      return loadState().users.find((user) => normalizeEmail(user.email) === needle) || null;
    },
    async listUsers() {
      const state = loadState();
      return state.users
        .map((user) => toPublicUser(user, state.roles))
        .filter((user): user is PublicUser => Boolean(user));
    },
    async createUser(input) {
      const stamp = nowIso();
      const user: User = {
        id: createId("user"),
        email: normalizeEmail(input.email),
        name: input.name,
        passwordHash: input.passwordHash,
        roleId: input.roleId,
        status: "active",
        lastLoginAt: null,
        createdAt: stamp,
        updatedAt: stamp,
      };
      save((state) => {
        state.users.push(user);
      });
      return toPublicUser(user, loadState().roles)!;
    },
    async updateUser(id, patch) {
      let updated: User | null = null;
      save((state) => {
        const user = state.users.find((item) => item.id === id);
        if (!user) return;
        Object.assign(user, patch, { updatedAt: nowIso() });
        if (patch.email) user.email = normalizeEmail(patch.email);
        updated = user;
      });
      return updated ? toPublicUser(updated, loadState().roles) : null;
    },
    async deleteUser(id) {
      let removed = false;
      save((state) => {
        const before = state.users.length;
        state.users = state.users.filter((user) => user.id !== id);
        removed = state.users.length < before;
      });
      return removed;
    },
    async listRoles() {
      return loadState().roles;
    },
    async createRole(input) {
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
      save((state) => {
        state.roles.push(role);
      });
      return role;
    },
    async updateRole(id, patch) {
      let updated: Role | null = null;
      save((state) => {
        const role = state.roles.find((item) => item.id === id);
        if (!role) return;
        Object.assign(role, patch, { updatedAt: nowIso() });
        updated = role;
      });
      return updated;
    },
    async deleteRole(id) {
      const state = loadState();
      const role = state.roles.find((item) => item.id === id);
      if (!role || role.isSystem) return false;
      if (state.users.some((user) => user.roleId === id)) return false;
      save((draft) => {
        draft.roles = draft.roles.filter((item) => item.id !== id);
      });
      return true;
    },
    async listContacts(query) {
      const state = loadState();
      return applyContactFilters(state.contacts, query, state.segments);
    },
    async getContact(id) {
      return loadState().contacts.find((contact) => contact.id === id) || null;
    },
    async createContact(input) {
      const email = normalizeEmail(input.email);
      const existing = loadState().contacts.find((contact) => normalizeEmail(contact.email) === email);
      if (existing) {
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
      save((state) => {
        state.contacts.push(contact);
      });
      return contact;
    },
    async updateContact(id, patch) {
      let updated: Contact | null = null;
      save((state) => {
        const contact = state.contacts.find((item) => item.id === id);
        if (!contact) return;
        if (patch.email) contact.email = normalizeEmail(patch.email);
        if (patch.firstName !== undefined) contact.firstName = patch.firstName;
        if (patch.lastName !== undefined) contact.lastName = patch.lastName;
        if (patch.tags) contact.tags = patch.tags;
        if (patch.source) contact.source = patch.source;
        if (patch.status) {
          contact.status = patch.status;
          contact.unsubscribedAt = patch.status === "unsubscribed" ? nowIso() : contact.unsubscribedAt;
        }
        contact.updatedAt = nowIso();
        updated = contact;
      });
      return updated;
    },
    async deleteContact(id) {
      let removed = false;
      save((state) => {
        const before = state.contacts.length;
        state.contacts = state.contacts.filter((contact) => contact.id !== id);
        removed = state.contacts.length < before;
      });
      return removed;
    },
    async importContacts(rows: ContactInput[]) {
      let report = importIntoContacts([], []).report;
      save((state) => {
        const result = importIntoContacts(state.contacts, rows);
        state.contacts = result.contacts;
        report = result.report;
      });
      return report;
    },
    async listSegments() {
      const state = loadState();
      return withMemberCounts(state.segments, state.contacts);
    },
    async getSegment(id) {
      const segments = await this.listSegments();
      return segments.find((segment) => segment.id === id) || null;
    },
    async createSegment(input) {
      const stamp = nowIso();
      const segment: Segment = {
        id: createId("seg"),
        ...input,
        memberCount: 0,
        createdAt: stamp,
        updatedAt: stamp,
      };
      save((state) => {
        state.segments.push(segment);
      });
      return (await this.getSegment(segment.id))!;
    },
    async updateSegment(id, patch) {
      save((state) => {
        const segment = state.segments.find((item) => item.id === id);
        if (!segment) return;
        Object.assign(segment, patch, { updatedAt: nowIso() });
      });
      return this.getSegment(id);
    },
    async deleteSegment(id) {
      let removed = false;
      save((state) => {
        const before = state.segments.length;
        state.segments = state.segments.filter((segment) => segment.id !== id);
        removed = state.segments.length < before;
      });
      return removed;
    },
    async contactsForSegments(segmentIds) {
      const state = loadState();
      const active = state.contacts.filter((contact) => contact.status === "active");
      if (segmentIds.length === 0) return active;
      const segments = state.segments.filter((segment) => segmentIds.includes(segment.id));
      const ids = new Set<string>();
      const result: Contact[] = [];
      for (const contact of active) {
        if (segments.some((segment) => contactMatchesSegment(contact, segment)) && !ids.has(contact.id)) {
          ids.add(contact.id);
          result.push(contact);
        }
      }
      return result;
    },
    async listCampaigns() {
      return [...loadState().campaigns].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async getCampaign(id) {
      return loadState().campaigns.find((campaign) => campaign.id === id) || null;
    },
    async createCampaign(input) {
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
      save((state) => {
        state.campaigns.push(campaign);
      });
      return campaign;
    },
    async updateCampaign(id, patch) {
      let updated: Campaign | null = null;
      save((state) => {
        const campaign = state.campaigns.find((item) => item.id === id);
        if (!campaign) return;
        Object.assign(campaign, patch, { updatedAt: nowIso() });
        updated = campaign;
      });
      return updated;
    },
    async deleteCampaign(id) {
      let removed = false;
      save((state) => {
        const before = state.campaigns.length;
        state.campaigns = state.campaigns.filter((campaign) => campaign.id !== id);
        state.recipients = state.recipients.filter((recipient) => recipient.campaignId !== id);
        removed = state.campaigns.length < before;
      });
      return removed;
    },
    async enqueueCampaign(campaignId) {
      const campaign = await this.getCampaign(campaignId);
      if (!campaign) return 0;
      const contacts = await this.contactsForSegments(campaign.segmentIds);
      let added = 0;
      save((state) => {
        for (const contact of contacts) {
          const exists = state.recipients.some(
            (recipient) => recipient.campaignId === campaignId && recipient.contactId === contact.id,
          );
          if (exists) continue;
          const recipient: CampaignRecipient = {
            id: createId("rcpt"),
            campaignId,
            contactId: contact.id,
            email: contact.email,
            status: "queued",
            provider: null,
            errorMessage: null,
            queuedAt: nowIso(),
            sentAt: null,
          };
          state.recipients.push(recipient);
          added += 1;
        }
      });
      return added;
    },
    async listQueuedRecipients(limit) {
      return loadState()
        .recipients.filter((recipient) => recipient.status === "queued")
        .slice(0, limit);
    },
    async updateRecipient(id, patch) {
      save((state) => {
        const recipient = state.recipients.find((item) => item.id === id);
        if (recipient) Object.assign(recipient, patch);
      });
    },
    async dueScheduledCampaigns(now) {
      return loadState().campaigns.filter((campaign) => {
        if (campaign.status !== "scheduled" || !campaign.nextRunAt) return false;
        if (campaign.endsAt && campaign.endsAt < now) return false;
        return campaign.nextRunAt <= now;
      });
    },
    async listMedia() {
      return [...loadState().media].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async getMedia(id) {
      return loadState().media.find((item) => item.id === id) || null;
    },
    async getMediaBytes(id) {
      const blob = loadState().mediaBytes[id];
      if (!blob) return null;
      return { mimeType: blob.mimeType, bytes: Buffer.from(blob.base64, "base64") };
    },
    async createMedia(asset, bytes) {
      const media: MediaAsset = { ...asset, createdAt: nowIso() };
      save((state) => {
        state.media.push(media);
        if (bytes) {
          state.mediaBytes[media.id] = {
            mimeType: media.mimeType,
            base64: bytes.toString("base64"),
          };
        }
      });
      return media;
    },
    async deleteMedia(id) {
      let removed = false;
      save((state) => {
        const before = state.media.length;
        state.media = state.media.filter((item) => item.id !== id);
        delete state.mediaBytes[id];
        removed = state.media.length < before;
      });
      return removed;
    },
    async getBranding() {
      return withZcashDefaults(loadState().branding);
    },
    async updateBranding(patch) {
      let branding: BrandingSettings = loadState().branding;
      save((state) => {
        state.branding = { ...state.branding, ...patch, updatedAt: nowIso() };
        branding = state.branding;
      });
      return branding;
    },
    async getProviders() {
      return loadState().providers;
    },
    async updateProviders(patch) {
      let providers: ProviderSettings = loadState().providers;
      save((state) => {
        state.providers = { ...state.providers, ...patch, updatedAt: nowIso() };
        providers = state.providers;
      });
      return providers;
    },
    async addAudit(entry) {
      const log: AuditLog = { ...entry, id: createId("alog"), createdAt: nowIso() };
      save((state) => {
        state.auditLogs.unshift(log);
      });
      return log;
    },
    async listAudit(filters) {
      return loadState().auditLogs.filter((log) => {
        if (filters?.user && log.userEmail !== filters.user && log.userId !== filters.user) return false;
        if (filters?.module && log.module !== filters.module) return false;
        if (filters?.action && log.action !== filters.action) return false;
        return true;
      });
    },
    async addSendLog(entry) {
      const log: SendLog = { ...entry, id: createId("slog"), createdAt: nowIso() };
      save((state) => {
        state.sendLogs.unshift(log);
      });
      return log;
    },
    async listSendLogs(filters) {
      return loadState().sendLogs.filter((log) => {
        if (filters?.campaignId && log.campaignId !== filters.campaignId) return false;
        if (filters?.status && log.status !== filters.status) return false;
        return true;
      });
    },
    async unsubscribeByEmail(email, campaignId) {
      const needle = normalizeEmail(email);
      let contact: Contact | null = null;
      save((state) => {
        const found = state.contacts.find((item) => normalizeEmail(item.email) === needle);
        if (!found) return;
        found.status = "unsubscribed";
        found.unsubscribedAt = nowIso();
        found.updatedAt = nowIso();
        contact = found;
        state.unsubscribeEvents.unshift({
          id: createId("unsub"),
          contactId: found.id,
          email: found.email,
          campaignId: campaignId || null,
          createdAt: nowIso(),
        });
        state.sendLogs.unshift({
          id: createId("slog"),
          campaignId: campaignId || null,
          campaignName: null,
          recipientId: null,
          contactId: found.id,
          email: found.email,
          status: "unsubscribed",
          provider: "system",
          errorMessage: null,
          createdAt: nowIso(),
        });
      });
      return contact;
    },
    async dashboardStats() {
      return computeStats(loadState());
    },
  };
}
