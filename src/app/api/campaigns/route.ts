import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function GET() {
  return withAuth("campaigns", "read", async () => {
    const store = await getStore();
    return NextResponse.json({ campaigns: await store.listCampaigns() });
  });
}

export async function POST(request: Request) {
  return withAuth("campaigns", "create", async (user) => {
    const body = await request.json();
    const store = await getStore();
    const branding = await store.getBranding();
    const campaign = await store.createCampaign({
      name: body.name || "Nouvelle campagne",
      subject: body.subject || "",
      preheader: body.preheader || "",
      fromName: body.fromName || branding.senderName,
      fromEmail: body.fromEmail || branding.senderEmail,
      replyTo: body.replyTo || branding.replyTo,
      htmlContent: body.htmlContent || "",
      blocks: body.blocks || [],
      segmentIds: body.segmentIds || [],
      createdBy: user.id,
    });
    await audit(user, "campaigns", "create", campaign.id, campaign.name, { status: campaign.status });
    return NextResponse.json({ campaign });
  });
}
