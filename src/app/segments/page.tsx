"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Input, Label, Modal } from "@/components/ui";
import type { Segment } from "@/lib/types";

export default function SegmentsPage() {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [pending, setPending] = useState<Segment | null>(null);

  async function load() {
    const response = await fetch("/api/segments");
    const data = await response.json();
    setSegments(data.segments || []);
  }

  useEffect(() => {
    fetch("/api/segments")
      .then((response) => response.json())
      .then((data) => setSegments(data.segments || []));
  }, []);

  async function create() {
    await fetch("/api/segments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description: tag ? `Filtre tag ${tag}` : "Tous les actifs",
        filterStatus: "active",
        filterTags: tag ? [tag] : [],
      }),
    });
    setName("");
    setTag("");
    load();
  }

  async function rename(segment: Segment) {
    const next = window.prompt("Nouveau nom", segment.name);
    if (!next) return;
    await fetch(`/api/segments/${segment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: next }),
    });
    load();
  }

  async function remove() {
    if (!pending) return;
    await fetch(`/api/segments/${pending.id}`, { method: "DELETE" });
    setPending(null);
    load();
  }

  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold">Segments</h1>
      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <div>
            <Label>Nom</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div>
            <Label>Tag</Label>
            <Input value={tag} onChange={(event) => setTag(event.target.value)} placeholder="atelier, luma..." />
          </div>
          <div className="flex items-end">
            <Button onClick={create}>Créer</Button>
          </div>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        {segments.map((segment) => (
          <Card key={segment.id}>
            <h2 className="text-lg font-semibold">{segment.name}</h2>
            <p className="mt-1 text-sm text-[#64748B]">{segment.description}</p>
            <p className="mt-3 text-sm">{segment.memberCount} contacts</p>
            <div className="mt-4 flex gap-2">
              <Button variant="secondary" onClick={() => rename(segment)}>
                Renommer
              </Button>
              <Button variant="ghost" onClick={() => setPending(segment)}>
                Supprimer
              </Button>
            </div>
          </Card>
        ))}
      </div>
      <Modal open={Boolean(pending)} title="Supprimer le segment" onClose={() => setPending(null)}>
        <p className="text-sm text-[#475569]">Confirmer la suppression de {pending?.name} ?</p>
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
