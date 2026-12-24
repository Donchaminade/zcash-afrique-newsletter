import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { readUnsubscribeToken } from "@/lib/unsubscribe";

export async function POST(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const payload = readUnsubscribeToken(token);
  if (!payload) return NextResponse.json({ error: "Lien invalide." }, { status: 400 });
  const store = await getStore();
  const contact = await store.unsubscribeByEmail(payload.email, payload.campaignId);
  return NextResponse.json({ ok: true, email: contact?.email || payload.email });
}

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  return POST(request, context);
}
