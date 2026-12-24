import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("campaigns", "update", async (user) => {
    const { id } = await context.params;
    const body = (await request.json()) as { action?: "pause" | "resume" | "cancel" };
    const store = await getStore();
    const campaign = await store.getCampaign(id);
    if (!campaign) return NextResponse.json({ error: "Campagne introuvable." }, { status: 404 });
    const status = body.action === "pause" ? "paused" : body.action === "resume" ? "scheduled" : "cancelled";
    const updated = await store.updateCampaign(id, { status });
    await audit(user, "campaigns", "update", id, campaign.name, { action: body.action });
    return NextResponse.json({ campaign: updated });
  });
}
