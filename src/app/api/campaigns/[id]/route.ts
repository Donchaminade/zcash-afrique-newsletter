import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";
import { renderCampaignHtml } from "@/lib/email/render";
import { getRequestOrigin } from "@/lib/auth";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("campaigns", "read", async () => {
    const { id } = await context.params;
    const store = await getStore();
    const campaign = await store.getCampaign(id);
    if (!campaign) return NextResponse.json({ error: "Campagne introuvable." }, { status: 404 });
    const branding = await store.getBranding();
    const origin = getRequestOrigin(request);
    const html = renderCampaignHtml({
      campaign,
      branding,
      unsubscribeUrl: `${origin}/unsubscribe/apercu`,
    });
    return NextResponse.json({ campaign, branding, html });
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("campaigns", "update", async (user) => {
    const { id } = await context.params;
    const body = await request.json();
    const store = await getStore();
    const campaign = await store.updateCampaign(id, body);
    if (!campaign) return NextResponse.json({ error: "Campagne introuvable." }, { status: 404 });
    await audit(user, "campaigns", "update", campaign.id, campaign.name, body);
    return NextResponse.json({ campaign });
  });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("campaigns", "delete", async (user) => {
    const { id } = await context.params;
    const store = await getStore();
    const campaign = await store.getCampaign(id);
    const ok = await store.deleteCampaign(id);
    if (!ok) return NextResponse.json({ error: "Campagne introuvable." }, { status: 404 });
    await audit(user, "campaigns", "delete", id, campaign?.name || id, {});
    return NextResponse.json({ ok: true });
  });
}
