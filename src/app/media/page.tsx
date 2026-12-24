"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Modal } from "@/components/ui";
import type { MediaAsset } from "@/lib/types";

export default function MediaPage() {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [storage, setStorage] = useState("fallback");
  const [pending, setPending] = useState<MediaAsset | null>(null);

  async function load() {
    const response = await fetch("/api/media");
    const data = await response.json();
    setMedia(data.media || []);
    setStorage(data.storage || "fallback");
  }

  useEffect(() => {
    fetch("/api/media")
      .then((response) => response.json())
      .then((data) => {
        setMedia(data.media || []);
        setStorage(data.storage || "fallback");
      });
  }, []);

  async function upload(file: File) {
    const form = new FormData();
    form.append("file", file);
    await fetch("/api/media/upload", { method: "POST", body: form });
    load();
  }

  async function remove() {
    if (!pending) return;
    await fetch(`/api/media/${pending.id}`, { method: "DELETE" });
    setPending(null);
    load();
  }

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Médias</h1>
          <p className="text-sm text-[#5F6368]">Stockage actif : {storage === "supabase" ? "Supabase Storage" : storage}</p>
        </div>
        <label className="cursor-pointer rounded-lg bg-[#F4B728] px-3.5 py-2 text-sm font-semibold text-[#111214] hover:bg-[#E9AC1C]">
          Ajouter une image
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) upload(file);
            }}
          />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {media.map((asset) => (
          <Card key={asset.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset.publicUrl} alt={asset.altText} className="h-32 w-full rounded-lg object-cover" />
            <p className="mt-3 truncate text-sm font-medium">{asset.filename}</p>
            <p className="break-all text-xs text-[#5F6368]">{asset.publicUrl}</p>
            <Button variant="ghost" className="mt-2" onClick={() => setPending(asset)}>
              Supprimer
            </Button>
          </Card>
        ))}
      </div>
      <Modal open={Boolean(pending)} title="Supprimer le média" onClose={() => setPending(null)}>
        <p className="text-sm text-[#4B4F54]">Confirmer la suppression de {pending?.filename} ?</p>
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
