"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Card, Input, StatusPill } from "@/components/ui";
import type { AuditLog, SendLog } from "@/lib/types";

export default function LogsPage() {
  const [tab, setTab] = useState<"audit" | "sends">("audit");
  const [audit, setAudit] = useState<AuditLog[]>([]);
  const [sends, setSends] = useState<SendLog[]>([]);
  const [user, setUser] = useState("");
  const [module, setModule] = useState("");
  const [action, setAction] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (user) params.set("user", user);
    if (module) params.set("module", module);
    if (action) params.set("action", action);
    fetch(`/api/logs?${params.toString()}`)
      .then((response) => response.json())
      .then((data) => {
        setAudit(data.audit || []);
        setSends(data.sends || []);
      });
  }, [user, module, action]);

  return (
    <AppShell>
      <h1 className="mb-4 text-2xl font-semibold">Journal d&apos;audit</h1>
      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => setTab("audit")}
          className={`rounded-full px-3 py-1.5 text-sm ${tab === "audit" ? "bg-[#111214] text-white" : "border border-[#E5E7EB] bg-white"}`}
        >
          Actions utilisateurs
        </button>
        <button
          type="button"
          onClick={() => setTab("sends")}
          className={`rounded-full px-3 py-1.5 text-sm ${tab === "sends" ? "bg-[#111214] text-white" : "border border-[#E5E7EB] bg-white"}`}
        >
          Logs d&apos;envois
        </button>
      </div>
      {tab === "audit" ? (
        <Card>
          <div className="mb-4 grid gap-3 md:grid-cols-3">
            <Input value={user} onChange={(event) => setUser(event.target.value)} placeholder="Utilisateur" />
            <Input value={module} onChange={(event) => setModule(event.target.value)} placeholder="Module" />
            <Input value={action} onChange={(event) => setAction(event.target.value)} placeholder="Action" />
          </div>
          <div className="space-y-3">
            {audit.map((log) => (
              <article key={log.id} className="rounded-xl border border-[#E5E7EB] p-3">
                <p className="text-sm font-medium">
                  {log.userEmail} · {log.module} · {log.action}
                </p>
                <p className="text-xs text-[#5F6368]">
                  {log.entityLabel} · {new Date(log.createdAt).toLocaleString("fr-FR")}
                </p>
                <pre className="mt-2 overflow-x-auto text-xs text-[#4B4F54]">{JSON.stringify(log.details, null, 2)}</pre>
              </article>
            ))}
          </div>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[#5F6368]">
                <tr>
                  <th className="pb-2 font-medium">Campagne</th>
                  <th className="pb-2 font-medium">Destinataire</th>
                  <th className="pb-2 font-medium">Statut</th>
                  <th className="pb-2 font-medium">Fournisseur</th>
                  <th className="pb-2 font-medium">Erreur</th>
                </tr>
              </thead>
              <tbody>
                {sends.map((log) => (
                  <tr key={log.id} className="border-t border-[#E5E7EB]">
                    <td className="py-3">{log.campaignName || "—"}</td>
                    <td className="py-3">{log.email}</td>
                    <td className="py-3">
                      <StatusPill value={log.status} />
                    </td>
                    <td className="py-3">{log.provider}</td>
                    <td className="py-3 text-xs text-[#5F6368]">{log.errorMessage || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </AppShell>
  );
}
