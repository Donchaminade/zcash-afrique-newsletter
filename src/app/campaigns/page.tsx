"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Modal, StatusPill } from "@/components/ui";
import type { Campaign } from "@/lib/types";

function recurrenceLabel(value: Campaign["recurrence"]) {
  return { unique: "Unique", daily: "Quotidienne", weekly: "Hebdomadaire", monthly: "Mensuelle" }[value];
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [pending, setPending] = useState<Campaign | null>(null);

  async function load() {
    const response = await fetch("/api/campaigns");
    const data = await response.json();
    setCampaigns(data.campaigns || []);
  }

  useEffect(() => {
    fetch("/api/campaigns")
      .then((response) => response.json())
      .then((data) => setCampaigns(data.campaigns || []));
  }, []);

  async function control(id: string, action: "pause" | "resume" | "cancel") {
    await fetch(`/api/campaigns/${id}/control`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    load();
  }

  async function remove() {
    if (!pending) return;
    await fetch(`/api/campaigns/${pending.id}`, { method: "DELETE" });
    setPending(null);
    load();
  }

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Campagnes</h1>
        <Link href="/campaigns/new" className="rounded-lg bg-[#F4B728] px-3.5 py-2 text-sm font-semibold text-[#111214] hover:bg-[#E9AC1C]">
          Nouvelle campagne
        </Link>
      </div>
      <Card>
        <div className="space-y-3 md:hidden">
          {campaigns.map((campaign) => (
            <article key={campaign.id} className="rounded-xl border border-[#E5E7EB] p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link href={`/campaigns/${campaign.id}`} className="font-medium">
                    {campaign.name}
                  </Link>
                  <p className="text-xs text-[#5F6368]">{campaign.subject}</p>
                </div>
                <StatusPill value={campaign.status} />
              </div>
              <p className="mt-2 text-xs text-[#5F6368]">{recurrenceLabel(campaign.recurrence)}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {campaign.status === "scheduled" ? (
                  <Button variant="secondary" onClick={() => control(campaign.id, "pause")}>
                    Pause
                  </Button>
                ) : null}
                {campaign.status === "paused" ? (
                  <Button variant="secondary" onClick={() => control(campaign.id, "resume")}>
                    Reprendre
                  </Button>
                ) : null}
                {["scheduled", "paused"].includes(campaign.status) ? (
                  <Button variant="secondary" onClick={() => control(campaign.id, "cancel")}>
                    Annuler
                  </Button>
                ) : null}
                <Button variant="ghost" onClick={() => setPending(campaign)}>
                  Supprimer
                </Button>
              </div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="text-[#5F6368]">
              <tr>
                <th className="pb-2 font-medium">Campagne</th>
                <th className="pb-2 font-medium">Statut</th>
                <th className="pb-2 font-medium">Récurrence</th>
                <th className="pb-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((campaign) => (
                <tr key={campaign.id} className="border-t border-[#E5E7EB]">
                  <td className="py-3">
                    <Link href={`/campaigns/${campaign.id}`} className="font-medium">
                      {campaign.name}
                    </Link>
                    <p className="text-xs text-[#5F6368]">{campaign.subject}</p>
                  </td>
                  <td className="py-3">
                    <StatusPill value={campaign.status} />
                  </td>
                  <td className="py-3">{recurrenceLabel(campaign.recurrence)}</td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      {campaign.status === "scheduled" ? (
                        <Button variant="secondary" onClick={() => control(campaign.id, "pause")}>
                          Pause
                        </Button>
                      ) : null}
                      {campaign.status === "paused" ? (
                        <Button variant="secondary" onClick={() => control(campaign.id, "resume")}>
                          Reprendre
                        </Button>
                      ) : null}
                      {["scheduled", "paused"].includes(campaign.status) ? (
                        <Button variant="secondary" onClick={() => control(campaign.id, "cancel")}>
                          Annuler
                        </Button>
                      ) : null}
                      <Button variant="ghost" onClick={() => setPending(campaign)}>
                        Supprimer
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Modal open={Boolean(pending)} title="Supprimer la campagne" onClose={() => setPending(null)}>
        <p className="text-sm text-[#4B4F54]">Cette action retire définitivement {pending?.name}.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setPending(null)}>
            Annuler
          </Button>
          <Button variant="danger" onClick={remove}>
            Confirmer
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
