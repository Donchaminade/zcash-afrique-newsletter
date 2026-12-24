"use client";

import { use } from "react";
import { AppShell } from "@/components/AppShell";
import { CampaignEditor } from "@/components/CampaignEditor";

export default function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <AppShell>
      <CampaignEditor campaignId={id} />
    </AppShell>
  );
}
