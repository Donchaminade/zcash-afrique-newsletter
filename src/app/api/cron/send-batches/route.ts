import { NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/auth";
import { processSendBatch } from "@/lib/email/queue";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production" || !process.env.DATABASE_URL;
  const header = request.headers.get("authorization") || "";
  const query = new URL(request.url).searchParams.get("secret");
  return header === `Bearer ${secret}` || query === secret;
}

async function handle(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "CRON_SECRET invalide." }, { status: 401 });
  }
  const result = await processSendBatch(getRequestOrigin(request));
  return NextResponse.json({ ok: true, ...result });
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
