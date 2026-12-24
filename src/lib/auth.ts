import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { can } from "./rbac";
import { getStore } from "./db";
import {
  createSessionToken,
  isDemoMode,
  readSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "./session";
import type { CrudAction, ModuleName, PublicUser } from "./types";

export {
  createSessionToken,
  isDemoMode,
  readSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions,
};

export async function getCurrentUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const payload = readSessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  const store = await getStore();
  return store.getPublicUser(payload.userId);
}

export async function requireUser(): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw Object.assign(new Error("Non authentifié"), { status: 401 });
  }
  return user;
}

export async function requirePermission(
  module: ModuleName,
  action: CrudAction,
): Promise<PublicUser> {
  const user = await requireUser();
  if (!can(user.permissions, module, action)) {
    throw Object.assign(new Error("Droit insuffisant"), { status: 403 });
  }
  return user;
}

export function jsonError(error: unknown) {
  const status = typeof error === "object" && error && "status" in error ? Number(error.status) : 500;
  const message = error instanceof Error ? error.message : "Erreur interne";
  return NextResponse.json({ error: message }, { status: status || 500 });
}

export function getRequestOrigin(request: Request): string {
  const envUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl) return envUrl.replace(/\/$/, "");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "https";
  if (host) return `${proto}://${host}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
