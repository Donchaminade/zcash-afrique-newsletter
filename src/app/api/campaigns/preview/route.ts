import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { getRequestOrigin } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { renderCampaignHtml } from "@/lib/email/render";
import type { EmailBlock } from "@/lib/types";

export async function POST(request: Request) {
  return withAuth("campaigns", "read", async () => {
    const body = (await request.json()) as {
      subject?: string;
      preheader?: string;
      blocks?: EmailBlock[];
      htmlContent?: string;
    };
    const store = await getStore();
    const branding = await store.getBranding();
    const origin = getRequestOrigin(request);
    const html = renderCampaignHtml({
      campaign: {
        subject: body.subject || "",
        preheader: body.preheader || "",
        blocks: body.blocks || [],
        htmlContent: body.htmlContent || "",
      },
      branding,
      unsubscribeUrl: `${origin}/unsubscribe/apercu`,
    });
    return NextResponse.json({ html, branding });
  });
}
