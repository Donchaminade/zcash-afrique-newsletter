import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { createSessionToken, isDemoMode, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { DEMO_ADMIN_EMAIL } from "@/lib/db/seed";

export async function POST(request: Request) {
  const body = (await request.json()) as { email?: string; password?: string };
  const email = body.email?.trim() || "";
  const password = body.password || "";
  const store = await getStore();
  const user = await store.findUserByEmail(email);
  if (!user || user.status !== "active" || !(await compare(password, user.passwordHash))) {
    return NextResponse.json({ error: "Identifiants incorrects." }, { status: 401 });
  }
  await store.updateUser(user.id, { lastLoginAt: new Date().toISOString() });
  await store.addAudit({
    userId: user.id,
    userEmail: user.email,
    module: "users",
    action: "login",
    entityId: user.id,
    entityLabel: user.email,
    details: { demo: isDemoMode() },
  });
  const response = NextResponse.json({
    ok: true,
    demo: isDemoMode(),
    hint: isDemoMode() ? DEMO_ADMIN_EMAIL : undefined,
  });
  response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions());
  return response;
}
