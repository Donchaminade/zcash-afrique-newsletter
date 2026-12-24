import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getRequestOrigin } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { resolveProvider } from "@/lib/email/providers";
import { renderCampaignHtml } from "@/lib/email/render";
import { isValidEmail } from "@/lib/ids";
import { createUnsubscribeToken } from "@/lib/unsubscribe";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("campaigns", "update", async (user) => {
    const { id } = await context.params;
    const body = (await request.json()) as { email?: string };
    if (!body.email || !isValidEmail(body.email)) {
      return NextResponse.json({ error: "Adresse de test invalide." }, { status: 400 });
    }
    const store = await getStore();
    const campaign = await store.getCampaign(id);
    if (!campaign) return NextResponse.json({ error: "Campagne introuvable." }, { status: 404 });
    const branding = await store.getBranding();
    const providers = await store.getProviders();
    const origin = getRequestOrigin(request);
    const token = createUnsubscribeToken("test", body.email, campaign.id);
    const unsubscribeUrl = `${origin}/unsubscribe/${token}`;
    const html = renderCampaignHtml({ campaign, branding, unsubscribeUrl });
    const engine = resolveProvider(providers);
    const result = await engine.send({
      to: body.email,
      subject: `[Test] ${campaign.subject}`,
      html,
      fromName: campaign.fromName || branding.senderName,
      fromEmail: campaign.fromEmail || branding.senderEmail,
      replyTo: campaign.replyTo || branding.replyTo,
      unsubscribeUrl,
      previewText: campaign.preheader,
    });
    await store.addSendLog({
      campaignId: campaign.id,
      campaignName: campaign.name,
      recipientId: null,
      contactId: null,
      email: body.email,
      status: result.ok ? "sent" : "failed",
      provider: result.provider,
      errorMessage: result.simulated
        ? "Mail de test simulé — aucun envoi externe."
        : result.error || null,
    });
    await audit(user, "campaigns", "update", campaign.id, campaign.name, {
      action: "test",
      email: body.email,
      provider: result.provider,
    });
    return NextResponse.json({ result, sandbox: !providers.liveSendingEnabled });
  });
}
