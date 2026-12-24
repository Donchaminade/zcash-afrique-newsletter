import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getRequestOrigin } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { processSendBatch } from "@/lib/email/queue";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("campaigns", "update", async (user) => {
    const { id } = await context.params;
    const body = (await request.json()) as {
      confirm?: boolean;
      mode?: "immediate" | "scheduled";
      scheduledAt?: string;
      endsAt?: string | null;
      recurrence?: "unique" | "daily" | "weekly" | "monthly";
      timezone?: string;
    };
    if (!body.confirm) {
      return NextResponse.json({ error: "Confirmation explicite requise." }, { status: 400 });
    }
    const store = await getStore();
    const campaign = await store.getCampaign(id);
    if (!campaign) return NextResponse.json({ error: "Campagne introuvable." }, { status: 404 });

    if (body.mode === "scheduled") {
      if (!body.scheduledAt) {
        return NextResponse.json({ error: "Date de début requise." }, { status: 400 });
      }
      const updated = await store.updateCampaign(id, {
        status: "scheduled",
        sendMode: "scheduled",
        scheduledAt: body.scheduledAt,
        nextRunAt: body.scheduledAt,
        endsAt: body.endsAt || null,
        recurrence: body.recurrence || "unique",
        timezone: body.timezone || "Africa/Lome",
      });
      await audit(user, "campaigns", "update", id, campaign.name, { action: "schedule", ...body });
      return NextResponse.json({ campaign: updated, scheduled: true });
    }

    const queued = await store.enqueueCampaign(id);
    await store.updateCampaign(id, { status: "sending", sendMode: "immediate", lastRunAt: new Date().toISOString() });
    const batch = await processSendBatch(getRequestOrigin(request));
    await audit(user, "campaigns", "update", id, campaign.name, { action: "send", queued, batch });
    return NextResponse.json({ queued, batch, sandbox: batch.sandbox });
  });
}
