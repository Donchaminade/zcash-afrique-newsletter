import { createId, isValidEmail, normalizeEmail, nowIso } from "../ids";
import type {
  Contact,
  DashboardStats,
  ImportReport,
  PermissionMatrix,
  PublicUser,
  Role,
  Segment,
  User,
} from "../types";
import type { ContactInput } from "./store";
import type { DemoState } from "./seed";

export function toPublicUser(user: User, roles: Role[]): PublicUser | null {
  const role = roles.find((item) => item.id === user.roleId);
  if (!role) return null;
  const rest = {
    id: user.id,
    email: user.email,
    name: user.name,
    roleId: user.roleId,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
  return { ...rest, roleName: role.name, permissions: role.permissions };
}

export function contactMatchesSegment(contact: Contact, segment: Segment): boolean {
  if (segment.filterStatus && contact.status !== segment.filterStatus) return false;
  if (segment.filterSource && contact.source !== segment.filterSource) return false;
  if (segment.filterTags.length > 0) {
    const tags = contact.tags.map((tag) => tag.toLowerCase());
    if (!segment.filterTags.every((tag) => tags.includes(tag.toLowerCase()))) return false;
  }
  return true;
}

export function withMemberCounts(segments: Segment[], contacts: Contact[]): Segment[] {
  return segments.map((segment) => ({
    ...segment,
    memberCount: contacts.filter((contact) => contactMatchesSegment(contact, segment)).length,
  }));
}

export function applyContactFilters(
  contacts: Contact[],
  query?: { search?: string; status?: string; tag?: string; segmentId?: string },
  segments?: Segment[],
): Contact[] {
  let result = [...contacts];
  if (query?.search) {
    const needle = query.search.trim().toLowerCase();
    result = result.filter((contact) =>
      [contact.email, contact.firstName, contact.lastName, contact.tags.join(" "), contact.source]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }
  if (query?.status) result = result.filter((contact) => contact.status === query.status);
  if (query?.tag) {
    const tag = query.tag.toLowerCase();
    result = result.filter((contact) => contact.tags.map((item) => item.toLowerCase()).includes(tag));
  }
  if (query?.segmentId && segments) {
    const segment = segments.find((item) => item.id === query.segmentId);
    if (segment) result = result.filter((contact) => contactMatchesSegment(contact, segment));
  }
  return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function importIntoContacts(
  contacts: Contact[],
  rows: ContactInput[],
  invalid: ImportReport["invalidRows"] = [],
): { contacts: Contact[]; report: ImportReport } {
  const existing = new Set(contacts.map((contact) => normalizeEmail(contact.email)));
  const addedEmails: string[] = [];
  const duplicateEmails: string[] = [];
  const next = [...contacts];

  for (const row of rows) {
    const email = normalizeEmail(row.email || "");
    if (!isValidEmail(email)) {
      invalid.push({ row: invalid.length + 1, reason: "Email invalide", value: row.email || "" });
      continue;
    }
    if (existing.has(email)) {
      duplicateEmails.push(email);
      continue;
    }
    existing.add(email);
    addedEmails.push(email);
    const stamp = nowIso();
    next.push({
      id: createId("contact"),
      email,
      firstName: row.firstName?.trim() || "",
      lastName: row.lastName?.trim() || "",
      tags: row.tags || [],
      source: row.source || "csv",
      status: row.status || "active",
      unsubscribedAt: null,
      createdAt: stamp,
      updatedAt: stamp,
    });
  }

  return {
    contacts: next,
    report: {
      added: addedEmails.length,
      duplicates: duplicateEmails.length,
      invalid: invalid.length,
      addedEmails,
      duplicateEmails,
      invalidRows: invalid,
    },
  };
}

export function computeStats(state: Pick<DemoState, "contacts" | "campaigns" | "recipients" | "sendLogs">): DashboardStats {
  const today = new Date().toISOString().slice(0, 10);
  return {
    contacts: state.contacts.length,
    activeContacts: state.contacts.filter((contact) => contact.status === "active").length,
    unsubscribed: state.contacts.filter((contact) => contact.status === "unsubscribed").length,
    campaigns: state.campaigns.length,
    sentCampaigns: state.campaigns.filter((campaign) => campaign.status === "sent").length,
    scheduledCampaigns: state.campaigns.filter((campaign) => campaign.status === "scheduled").length,
    queued: state.recipients.filter((recipient) => recipient.status === "queued").length,
    sentToday: state.sendLogs.filter(
      (log) => log.status === "sent" && log.createdAt.slice(0, 10) === today,
    ).length,
    failed: state.sendLogs.filter((log) => log.status === "failed").length,
  };
}

export function mergePermissions(
  current: PermissionMatrix,
  patch?: PermissionMatrix,
): PermissionMatrix {
  return patch || current;
}
