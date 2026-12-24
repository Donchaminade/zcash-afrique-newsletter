import { NextResponse } from "next/server";
import { withUser } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function GET() {
  return withUser(async () => {
    const store = await getStore();
    const [stats, campaigns, branding, providers] = await Promise.all([
      store.dashboardStats(),
      store.listCampaigns(),
      store.getBranding(),
      store.getProviders(),
    ]);
    return NextResponse.json({
      stats,
      campaigns: campaigns.slice(0, 8),
      branding,
      sandbox: !providers.liveSendingEnabled || providers.activeProvider === "sandbox",
      provider: providers.activeProvider,
    });
  });
}
