import { NextResponse } from "next/server";
import { getStore } from "./db";
import { jsonError, requirePermission, requireUser } from "./auth";
import type { CrudAction, ModuleName, PublicUser } from "./types";

export async function withAuth(
  module: ModuleName,
  action: CrudAction,
  handler: (user: PublicUser) => Promise<NextResponse>,
) {
  try {
    const user = await requirePermission(module, action);
    return await handler(user);
  } catch (error) {
    return jsonError(error);
  }
}

export async function withUser(handler: (user: PublicUser) => Promise<NextResponse>) {
  try {
    const user = await requireUser();
    return await handler(user);
  } catch (error) {
    return jsonError(error);
  }
}

export async function audit(
  user: PublicUser,
  module: string,
  action: string,
  entityId: string | null,
  entityLabel: string | null,
  details: Record<string, unknown> = {},
) {
  const store = await getStore();
  await store.addAudit({
    userId: user.id,
    userEmail: user.email,
    module,
    action,
    entityId,
    entityLabel,
    details,
  });
}

export function maskSecret(value: string): string {
  if (!value) return "";
  if (value.length <= 4) return "••••";
  return `${"•".repeat(Math.min(12, value.length - 4))}${value.slice(-4)}`;
}
