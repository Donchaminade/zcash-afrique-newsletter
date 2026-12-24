"use client";

import { useEffect, useState } from "react";
import { Download, Upload } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Input, Label, Modal, StatusPill } from "@/components/ui";
import type { Contact, ImportReport } from "@/lib/types";

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [report, setReport] = useState<ImportReport | null>(null);
  const [pending, setPending] = useState<Contact | null>(null);
  const [drag, setDrag] = useState(false);

  async function load() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    const response = await fetch(`/api/contacts?${params.toString()}`);
    const data = await response.json();
    setContacts(data.contacts || []);
  }

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    fetch(`/api/contacts?${params.toString()}`)
      .then((response) => response.json())
      .then((data) => setContacts(data.contacts || []));
  }, [search, status]);

  async function importFile(file: File) {
    const form = new FormData();
    form.append("file", file);
    const response = await fetch("/api/contacts", { method: "POST", body: form });
    const data = await response.json();
    setReport(data.report);
    load();
  }

  async function remove() {
    if (!pending) return;
    await fetch(`/api/contacts/${pending.id}`, { method: "DELETE" });
    setPending(null);
    load();
  }

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Contacts</h1>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm"
          onClick={async () => {
            const response = await fetch("/api/contacts?export=csv");
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "contacts-zcash-afrique.csv";
            link.click();
            URL.revokeObjectURL(url);
          }}
        >
          <Download className="h-4 w-4" strokeWidth={1.75} />
          Export CSV
        </button>
      </div>
      <Card
        className={`mb-4 ${drag ? "border-[#9A6700]" : ""}`}
      >
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDrag(false);
            const file = event.dataTransfer.files[0];
            if (file) importFile(file);
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Import CSV</h2>
              <p className="text-sm text-[#5F6368]">Exports Luma et CSV standards. Déduplication insensible à la casse.</p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#F4B728] px-3.5 py-2 text-sm font-semibold text-[#111214] hover:bg-[#E9AC1C]">
              <Upload className="h-4 w-4" strokeWidth={1.75} />
              Choisir un fichier
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) importFile(file);
                }}
              />
            </label>
          </div>
        </div>
        {report ? (
          <div className="mt-4 rounded-lg bg-[#F7F7F5] p-3 text-sm">
            Ajoutés : {report.added} · Doublons ignorés : {report.duplicates} · Invalides : {report.invalid}
          </div>
        ) : null}
      </Card>
      <Card>
        <div className="mb-4 grid gap-3 md:grid-cols-2">
          <div>
            <Label>Recherche instantanée</Label>
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="email, nom, tag..." />
          </div>
          <div>
            <Label>Statut</Label>
            <select className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">Tous</option>
              <option value="active">Actif</option>
              <option value="unsubscribed">Désinscrit</option>
              <option value="bounced">Rebond</option>
            </select>
          </div>
        </div>
        <div className="space-y-3 md:hidden">
          {contacts.map((contact) => (
            <article key={contact.id} className="rounded-xl border border-[#E5E7EB] p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {contact.firstName} {contact.lastName}
                  </p>
                  <p className="text-xs text-[#5F6368]">{contact.email}</p>
                </div>
                <StatusPill value={contact.status} />
              </div>
              <p className="mt-2 text-xs text-[#5F6368]">
                {contact.tags.join(", ") || "Sans tag"} · {contact.source}
              </p>
              <Button className="mt-2" variant="ghost" onClick={() => setPending(contact)}>
                Supprimer
              </Button>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="text-[#5F6368]">
              <tr>
                <th className="pb-2 font-medium whitespace-nowrap">Contact</th>
                <th className="pb-2 font-medium whitespace-nowrap">Tags</th>
                <th className="pb-2 font-medium whitespace-nowrap">Source</th>
                <th className="pb-2 font-medium whitespace-nowrap">Statut</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr key={contact.id} className="border-t border-[#E5E7EB]">
                  <td className="py-3 pr-4">
                    <p className="font-medium whitespace-nowrap">
                      {contact.firstName} {contact.lastName}
                    </p>
                    <p className="text-xs text-[#5F6368] whitespace-nowrap">{contact.email}</p>
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">{contact.tags.join(", ")}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">{contact.source}</td>
                  <td className="py-3 pr-4">
                    <StatusPill value={contact.status} />
                  </td>
                  <td className="py-3">
                    <Button variant="ghost" onClick={() => setPending(contact)}>
                      Supprimer
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Modal open={Boolean(pending)} title="Supprimer le contact" onClose={() => setPending(null)}>
        <p className="text-sm text-[#4B4F54]">Confirmer la suppression de {pending?.email} ?</p>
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
