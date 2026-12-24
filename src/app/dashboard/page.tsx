"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarClock, Mail, Send, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Card, StatusPill } from "@/components/ui";
import type { Campaign, DashboardStats } from "@/lib/types";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [sandbox, setSandbox] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((response) => response.json())
      .then((data) => {
        setStats(data.stats);
        setCampaigns(data.campaigns || []);
        setSandbox(Boolean(data.sandbox));
      });
  }, []);

  const cards = [
    { label: "Contacts actifs", value: stats?.activeContacts ?? "—", icon: Users },
    { label: "Campagnes envoyées", value: stats?.sentCampaigns ?? "—", icon: Send },
    { label: "Programmées", value: stats?.scheduledCampaigns ?? "—", icon: CalendarClock },
    { label: "En file", value: stats?.queued ?? "—", icon: Mail },
  ];

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Tableau de bord</h1>
          <p className="text-sm text-[#5F6368]">
            {sandbox ? "Mode sandbox actif — aucun email réel n'est envoyé." : "Envoi réel activé."}
          </p>
        </div>
        <Link href="/campaigns/new" className="rounded-lg bg-[#F4B728] px-3.5 py-2 text-sm font-semibold text-[#111214] hover:bg-[#E9AC1C]">
          Nouvelle campagne
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#5F6368]">{card.label}</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4B728]"><card.icon className="h-4 w-4 text-[#111214]" strokeWidth={1.75} /></span>
            </div>
            <p className="mt-3 text-3xl font-semibold">{card.value}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Campagnes récentes</h2>
          <Link href="/campaigns" className="text-sm text-[#9A6700]">
            Tout voir
          </Link>
        </div>
        <div className="space-y-3 md:hidden">
          {campaigns.map((campaign) => (
            <article key={campaign.id} className="rounded-xl border border-[#E5E7EB] p-3">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/campaigns/${campaign.id}`} className="font-medium">
                  {campaign.name}
                </Link>
                <StatusPill value={campaign.status} />
              </div>
              <p className="mt-2 text-xs text-[#5F6368]">
                {campaign.nextRunAt ? new Date(campaign.nextRunAt).toLocaleString("fr-FR") : "Pas de prochaine exécution"}
              </p>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="text-[#5F6368]">
              <tr>
                <th className="pb-2 font-medium whitespace-nowrap">Nom</th>
                <th className="pb-2 font-medium whitespace-nowrap">Statut</th>
                <th className="pb-2 font-medium whitespace-nowrap">Prochaine exécution</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((campaign) => (
                <tr key={campaign.id} className="border-t border-[#E5E7EB]">
                  <td className="py-3">
                    <Link href={`/campaigns/${campaign.id}`} className="font-medium">
                      {campaign.name}
                    </Link>
                  </td>
                  <td className="py-3">
                    <StatusPill value={campaign.status} />
                  </td>
                  <td className="py-3 text-[#5F6368]">
                    {campaign.nextRunAt ? new Date(campaign.nextRunAt).toLocaleString("fr-FR") : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppShell>
  );
}
