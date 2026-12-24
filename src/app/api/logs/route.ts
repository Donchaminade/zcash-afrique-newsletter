import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function GET(request: Request) {
  return withAuth("logs", "read", async () => {
    const url = new URL(request.url);
    const store = await getStore();
    const [audit, sends] = await Promise.all([
      store.listAudit({
        user: url.searchParams.get("user") || undefined,
        module: url.searchParams.get("module") || undefined,
        action: url.searchParams.get("action") || undefined,
      }),
      store.listSendLogs({
        campaignId: url.searchParams.get("campaignId") || undefined,
        status: url.searchParams.get("status") || undefined,
      }),
    ]);
    return NextResponse.json({ audit, sends });
  });
}
