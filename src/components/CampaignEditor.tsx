"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Copy, ImagePlus, Monitor, Smartphone, Trash2 } from "lucide-react";
import { Button, Card, Input, Label, Modal, Textarea } from "./ui";
import {
  COMMUNITY_ACTIVITIES,
  COMMUNITY_AUDIENCE,
  COMMUNITY_LINK_ITEMS,
  COMMUNITY_LINKS,
  COMMUNITY_MISSION,
  COMMUNITY_NAME,
  COMMUNITY_SLOGAN,
} from "@/lib/community";
import type { BrandingSettings, Campaign, EmailBlock, MediaAsset, Segment } from "@/lib/types";

function newId() {
  return `b_${Math.random().toString(36).slice(2, 9)}`;
}

const WELCOME_BLOCKS: EmailBlock[] = [
  { id: "w1", type: "heading", text: `Bienvenue dans ${COMMUNITY_NAME}` },
  { id: "w2", type: "paragraph", text: COMMUNITY_SLOGAN },
  { id: "w3", type: "paragraph", text: COMMUNITY_MISSION },
  { id: "w4", type: "heading", text: "Ce que nous faisons ensemble" },
  { id: "w5", type: "list", items: COMMUNITY_ACTIVITIES },
  { id: "w6", type: "heading", text: "À qui s'adresse la communauté" },
  { id: "w7", type: "paragraph", text: COMMUNITY_AUDIENCE },
  { id: "w8", type: "heading", text: "Liens utiles" },
  { id: "w9", type: "list", items: COMMUNITY_LINK_ITEMS },
  { id: "w10", type: "button", label: "Rejoindre WhatsApp", href: COMMUNITY_LINKS.whatsapp },
];

const BLOCK_LABELS: Record<string, string> = {
  heading: "Titre",
  paragraph: "Paragraphe",
  list: "Liste",
  button: "Bouton",
  divider: "Séparateur",
  image: "Image",
};

export function CampaignEditor({ campaignId }: { campaignId?: string }) {
  const [campaign, setCampaign] = useState<Partial<Campaign>>({
    name: `Modèle d'accueil — ${COMMUNITY_NAME}`,
    subject: `Bienvenue dans ${COMMUNITY_NAME}`,
    preheader: COMMUNITY_SLOGAN,
    fromName: COMMUNITY_NAME,
    fromEmail: "communaute@zcashafrique.demo",
    replyTo: "contact@zcashafrique.demo",
    blocks: WELCOME_BLOCKS,
    segmentIds: [],
    timezone: "Africa/Lome",
    recurrence: "unique",
  });
  const [segments, setSegments] = useState<Segment[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [html, setHtml] = useState("");
  const [preview, setPreview] = useState<"desktop" | "mobile">("desktop");
  const [testEmail, setTestEmail] = useState("");
  const [message, setMessage] = useState("");
  const [confirmSend, setConfirmSend] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [recurrence, setRecurrence] = useState<Campaign["recurrence"]>("unique");
  const [branding, setBranding] = useState<BrandingSettings | null>(null);

  const id = campaign.id || campaignId;

  async function refreshPreview(next = campaign) {
    const response = await fetch("/api/campaigns/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    const data = await response.json();
    setHtml(data.html || "");
    if (data.branding) setBranding(data.branding);
  }

  useEffect(() => {
    fetch("/api/segments")
      .then((response) => response.json())
      .then((data) => setSegments(data.segments || []));
    fetch("/api/media")
      .then((response) => response.json())
      .then((data) => setMedia(data.media || []));
    if (campaignId) {
      fetch(`/api/campaigns/${campaignId}`)
        .then((response) => response.json())
        .then((data) => {
          if (data.campaign) {
            setCampaign(data.campaign);
            setHtml(data.html || "");
            setBranding(data.branding);
          }
        });
    } else {
      fetch("/api/campaigns/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(campaign),
      })
        .then((response) => response.json())
        .then((data) => {
          setHtml(data.html || "");
          if (data.branding) setBranding(data.branding);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId]);

  useEffect(() => {
    const timer = setTimeout(() => refreshPreview(campaign), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign.subject, campaign.preheader, campaign.blocks, campaign.htmlContent]);

  function updateBlock(blockId: string, patch: Partial<EmailBlock>) {
    setCampaign((current) => ({
      ...current,
      blocks: (current.blocks || []).map((block) => (block.id === blockId ? ({ ...block, ...patch } as EmailBlock) : block)),
    }));
  }

  function moveBlock(blockId: string, direction: -1 | 1) {
    setCampaign((current) => {
      const blocks = [...(current.blocks || [])];
      const index = blocks.findIndex((block) => block.id === blockId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= blocks.length) return current;
      [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
      return { ...current, blocks };
    });
  }

  function duplicateBlock(blockId: string) {
    setCampaign((current) => {
      const blocks = [...(current.blocks || [])];
      const index = blocks.findIndex((block) => block.id === blockId);
      if (index < 0) return current;
      const source = blocks[index];
      const copy = { ...source, id: newId(), ...(source.type === "list" ? { items: [...source.items] } : {}) } as EmailBlock;
      blocks.splice(index + 1, 0, copy);
      return { ...current, blocks };
    });
  }

  function removeBlock(blockId: string) {
    setCampaign((current) => ({
      ...current,
      blocks: (current.blocks || []).filter((block) => block.id !== blockId),
      // Un contenu HTML hérité ne doit pas réapparaître quand tous les blocs sont retirés.
      htmlContent: "",
    }));
  }

  function addBlock(type: EmailBlock["type"]) {
    const block: EmailBlock =
      type === "heading"
        ? { id: newId(), type, text: "Nouveau titre" }
        : type === "paragraph"
          ? { id: newId(), type, text: "Nouveau paragraphe" }
          : type === "list"
            ? { id: newId(), type, items: ["Élément"] }
            : type === "button"
              ? { id: newId(), type, label: "En savoir plus", href: COMMUNITY_LINKS.telegram }
              : type === "image"
                ? { id: newId(), type, src: "", alt: "", width: 560 }
                : { id: newId(), type: "divider" };
    setCampaign((current) => ({ ...current, blocks: [...(current.blocks || []), block] }));
  }

  async function save() {
    if (id) {
      const response = await fetch(`/api/campaigns/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(campaign),
      });
      const data = await response.json();
      setCampaign(data.campaign);
      setMessage("Campagne enregistrée.");
      return data.campaign as Campaign;
    }
    const response = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(campaign),
    });
    const data = await response.json();
    setCampaign(data.campaign);
    setMessage("Campagne créée.");
    window.history.replaceState(null, "", `/campaigns/${data.campaign.id}`);
    return data.campaign as Campaign;
  }

  async function uploadImage(file: File) {
    const form = new FormData();
    form.append("file", file);
    const response = await fetch("/api/media/upload", { method: "POST", body: form });
    const data = await response.json();
    if (data.asset) {
      setMedia((current) => [data.asset, ...current]);
      setCampaign((current) => ({
        ...current,
        blocks: [
          ...(current.blocks || []),
          { id: newId(), type: "image", src: data.asset.publicUrl, alt: data.asset.altText, width: 560 },
        ],
      }));
      setMessage("Image ajoutée avec une URL publique HTTPS.");
    } else {
      setMessage(data.error || "Upload impossible.");
    }
  }

  async function sendTest() {
    const saved = await save();
    const response = await fetch(`/api/campaigns/${saved.id}/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail }),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error || "Envoi du mail de test impossible.");
    } else if (data.sandbox || data.result?.simulated) {
      setMessage("Mail de test simulé en mode sandbox pour " + testEmail + ". Aucun email réel n'est parti.");
    } else if (data.result?.ok) {
      setMessage("Mail de test envoyé à " + testEmail + " uniquement.");
    } else {
      setMessage(data.result?.error || "Échec de l'envoi du mail de test.");
    }
  }

  async function sendNow() {
    const saved = await save();
    const response = await fetch(`/api/campaigns/${saved.id}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: true, mode: "immediate" }),
    });
    const data = await response.json();
    setConfirmSend(false);
    setMessage(data.sandbox ? "Envoi placé en file sandbox. Aucun email réel." : "Envoi lancé.");
  }

  async function schedule() {
    const saved = await save();
    const response = await fetch(`/api/campaigns/${saved.id}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        confirm: true,
        mode: "scheduled",
        scheduledAt: new Date(scheduledAt).toISOString(),
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
        recurrence,
        timezone: "Africa/Lome",
      }),
    });
    const data = await response.json();
    setScheduleOpen(false);
    setMessage(data.campaign ? "Campagne programmée." : data.error);
  }

  const previewWidth = preview === "desktop" ? 600 : 375;
  const nextRuns = useMemo(() => {
    if (!scheduledAt) return [];
    const start = new Date(scheduledAt);
    return [0, 1, 2].map((index) => {
      const date = new Date(start);
      if (recurrence === "daily") date.setDate(date.getDate() + index);
      if (recurrence === "weekly") date.setDate(date.getDate() + index * 7);
      if (recurrence === "monthly") date.setMonth(date.getMonth() + index);
      return date.toLocaleString("fr-FR");
    });
  }, [scheduledAt, recurrence]);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,640px)]">
      <div className="space-y-4">
        <Card>
          <h1 className="text-2xl font-semibold">Éditeur de newsletter</h1>
          <p className="mt-1 text-sm text-[#5F6368]">Le branding Zcash Afrique s&apos;applique automatiquement à l&apos;aperçu.</p>
          <div className="mt-4 grid gap-3">
            <div>
              <Label>Nom interne</Label>
              <Input value={campaign.name || ""} onChange={(event) => setCampaign({ ...campaign, name: event.target.value })} />
            </div>
            <div>
              <Label>Objet</Label>
              <Input value={campaign.subject || ""} onChange={(event) => setCampaign({ ...campaign, subject: event.target.value })} />
            </div>
            <div>
              <Label>Pré-en-tête</Label>
              <Input value={campaign.preheader || ""} onChange={(event) => setCampaign({ ...campaign, preheader: event.target.value })} />
            </div>
            <div className="grid gap-3">
              <div>
                <Label>Expéditeur</Label>
                <Input value={campaign.fromName || ""} onChange={(event) => setCampaign({ ...campaign, fromName: event.target.value })} />
              </div>
              <div>
                <Label>Email d&apos;envoi</Label>
                <Input value={campaign.fromEmail || ""} onChange={(event) => setCampaign({ ...campaign, fromEmail: event.target.value })} />
              </div>
              <div>
                <Label>Reply-to</Label>
                <Input value={campaign.replyTo || ""} onChange={(event) => setCampaign({ ...campaign, replyTo: event.target.value })} />
              </div>
            </div>
            <div>
              <Label>Segments cibles</Label>
              <div className="flex flex-wrap gap-2">
                {segments.length === 0 ? <p className="text-sm text-[#5F6368]">Aucun segment disponible.</p> : null}
                {segments.map((segment) => {
                  const checked = (campaign.segmentIds || []).includes(segment.id);
                  return (
                    <button
                      key={segment.id}
                      type="button"
                      onClick={() =>
                        setCampaign({
                          ...campaign,
                          segmentIds: checked
                            ? (campaign.segmentIds || []).filter((item) => item !== segment.id)
                            : [...(campaign.segmentIds || []), segment.id],
                        })
                      }
                      className={`rounded-full border px-3 py-1 text-sm ${checked ? "border-[#111214] bg-[#111214] text-white" : "border-[#E5E7EB] bg-white"}`}
                    >
                      {segment.name}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-[#5F6368]">
                {(campaign.segmentIds || []).length === 0
                  ? "Aucun segment sélectionné : « Envoyer maintenant » viserait tous les contacts actifs. Pour tester, utilise « Envoyer un mail de test » avec une seule adresse."
                  : "La campagne sera envoyée uniquement aux contacts des segments sélectionnés."}
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex flex-wrap gap-2">
            {(["heading", "paragraph", "list", "button", "divider"] as const).map((type) => (
              <Button key={type} variant="secondary" onClick={() => addBlock(type)}>
                {BLOCK_LABELS[type]}
              </Button>
            ))}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-medium">
              <ImagePlus className="h-4 w-4" strokeWidth={1.75} />
              Ajouter une image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) uploadImage(file);
                }}
              />
            </label>
          </div>
          <div className="space-y-3">
            {(campaign.blocks || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D6D8DB] bg-[#F7F7F5] px-4 py-8 text-center">
                <p className="text-sm font-medium text-[#111214]">Aucun bloc dans cette newsletter</p>
                <p className="mt-1 text-sm text-[#5F6368]">Ajoute un titre, un paragraphe, une liste, un bouton, un séparateur ou une image avec les boutons ci-dessus.</p>
              </div>
            ) : null}
            {(campaign.blocks || []).map((block, index, all) => (
              <div key={block.id} data-block-id={block.id} data-block-type={block.type} className="rounded-xl border border-[#E5E7EB] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs uppercase tracking-wide text-[#5F6368]">
                    {index + 1}. {BLOCK_LABELS[block.type] ?? block.type}
                  </p>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveBlock(block.id, -1)}
                      disabled={index === 0}
                      aria-label={"Monter le bloc " + (BLOCK_LABELS[block.type] ?? block.type)}
                      title="Monter"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#111214] transition-colors hover:border-[#C98A00] hover:bg-[#F7F7F5] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveBlock(block.id, 1)}
                      disabled={index === all.length - 1}
                      aria-label={"Descendre le bloc " + (BLOCK_LABELS[block.type] ?? block.type)}
                      title="Descendre"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#111214] transition-colors hover:border-[#C98A00] hover:bg-[#F7F7F5] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowDown className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateBlock(block.id)}
                      aria-label={"Dupliquer le bloc " + (BLOCK_LABELS[block.type] ?? block.type)}
                      title="Dupliquer"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#111214] transition-colors hover:border-[#C98A00] hover:bg-[#F7F7F5]"
                    >
                      <Copy className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBlock(block.id)}
                      aria-label={"Retirer le bloc " + (BLOCK_LABELS[block.type] ?? block.type)}
                      title="Retirer"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#5F6368] transition-colors hover:border-[#F1C4C4] hover:bg-[#FDF2F2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
                {block.type === "heading" || block.type === "paragraph" ? (
                  <Textarea
                    aria-label={block.type === "heading" ? "Texte du titre" : "Texte du paragraphe"}
                    value={block.text}
                    onChange={(event) => updateBlock(block.id, { text: event.target.value })}
                    rows={3}
                  />
                ) : null}
                {block.type === "list" ? (
                  <div>
                    <Textarea
                      aria-label="Éléments de la liste"
                      value={block.items.join("\n")}
                      onChange={(event) => updateBlock(block.id, { items: event.target.value.split("\n") })}
                      rows={4}
                    />
                    <p className="mt-1 text-xs text-[#5F6368]">Un élément par ligne. Efface une ligne pour retirer cet élément.</p>
                  </div>
                ) : null}
                {block.type === "button" ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <Label>Texte du bouton</Label>
                      <Input aria-label="Texte du bouton" value={block.label} onChange={(event) => updateBlock(block.id, { label: event.target.value })} />
                    </div>
                    <div>
                      <Label>Lien du bouton</Label>
                      <Input aria-label="Lien du bouton" value={block.href} onChange={(event) => updateBlock(block.id, { href: event.target.value })} />
                    </div>
                  </div>
                ) : null}
                {block.type === "divider" ? <p className="text-sm text-[#5F6368]">Ligne de séparation horizontale.</p> : null}
                {block.type === "image" ? (
                  <div className="space-y-2">
                    {block.src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={block.src} alt={block.alt} className="max-h-40 rounded-lg border border-[#E5E7EB] object-contain" />
                    ) : (
                      <p className="text-sm text-[#5F6368]">Aucune image choisie.</p>
                    )}
                    <Input
                      aria-label="Texte alternatif de l'image"
                      value={block.alt}
                      onChange={(event) => updateBlock(block.id, { alt: event.target.value })}
                      placeholder="Texte alternatif"
                    />
                    {media.length > 0 ? (
                      <select
                        aria-label="Remplacer l'image"
                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
                        value={block.src}
                        onChange={(event) => {
                          const asset = media.find((item) => item.publicUrl === event.target.value);
                          if (asset) updateBlock(block.id, { src: asset.publicUrl, alt: block.alt || asset.altText });
                        }}
                      >
                        <option value={block.src}>Remplacer par une image de la bibliothèque…</option>
                        {media.map((asset) => (
                          <option key={asset.id} value={asset.publicUrl}>
                            {asset.filename}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    <p className="break-all text-xs text-[#5F6368]">{block.src}</p>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold">Bibliothèque média</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            {media.map((asset) => (
              <button
                key={asset.id}
                type="button"
                className="rounded-xl border border-[#E5E7EB] p-2 text-left"
                onClick={() =>
                  setCampaign((current) => ({
                    ...current,
                    blocks: [
                      ...(current.blocks || []),
                      { id: newId(), type: "image", src: asset.publicUrl, alt: asset.altText, width: 560 },
                    ],
                  }))
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset.publicUrl} alt={asset.altText} className="h-20 w-full rounded-lg object-cover" />
                <p className="mt-2 truncate text-xs">{asset.filename}</p>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex flex-wrap gap-2">
            <Button onClick={save}>Enregistrer</Button>
            <Button variant="secondary" onClick={() => setConfirmSend(true)}>
              Envoyer maintenant
            </Button>
            <Button variant="secondary" onClick={() => setScheduleOpen(true)}>
              Programmer
            </Button>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Input value={testEmail} onChange={(event) => setTestEmail(event.target.value)} placeholder="email de test" />
            <Button variant="secondary" onClick={sendTest} disabled={!testEmail} className="whitespace-nowrap">
              Envoyer un mail de test
            </Button>
          </div>
          {message ? <p className="mt-3 text-sm text-[#4B4F54]">{message}</p> : null}
        </Card>
      </div>

      <Card className="h-fit">
        <div className="mb-4 flex gap-2">
          <Button variant={preview === "desktop" ? "primary" : "secondary"} onClick={() => setPreview("desktop")}>
            <Monitor className="h-4 w-4" strokeWidth={1.75} />
            Desktop
          </Button>
          <Button variant={preview === "mobile" ? "primary" : "secondary"} onClick={() => setPreview("mobile")}>
            <Smartphone className="h-4 w-4" strokeWidth={1.75} />
            Mobile
          </Button>
        </div>
        <div className="overflow-auto rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-3">
          <iframe
            title="Aperçu de la newsletter"
            srcDoc={html}
            style={{ width: previewWidth, maxWidth: "100%", height: 720, border: 0, background: branding?.backgroundColor || "#F7F7F5" }}
          />
        </div>
      </Card>

      <Modal open={confirmSend} title="Confirmer l'envoi" onClose={() => setConfirmSend(false)}>
        <p className="text-sm text-[#4B4F54]">
          L&apos;envoi immédiat place les destinataires en file
          {(campaign.segmentIds || []).length === 0 ? " (tous les contacts actifs, car aucun segment n'est sélectionné)" : " (contacts des segments sélectionnés)"}.
          Tant que le mode sandbox est actif, aucun email réel n&apos;est envoyé. Pour un essai sur une seule adresse, utilise plutôt « Envoyer un mail de test ».
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmSend(false)}>
            Annuler
          </Button>
          <Button onClick={sendNow}>Confirmer l&apos;envoi</Button>
        </div>
      </Modal>

      <Modal open={scheduleOpen} title="Programmer la campagne" onClose={() => setScheduleOpen(false)}>
        <div className="space-y-3">
          <div>
            <Label>Début (Africa/Lome, UTC+0)</Label>
            <Input type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} />
          </div>
          <div>
            <Label>Fin optionnelle</Label>
            <Input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} />
          </div>
          <div>
            <Label>Récurrence</Label>
            <select
              className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
              value={recurrence}
              onChange={(event) => setRecurrence(event.target.value as Campaign["recurrence"])}
            >
              <option value="unique">Unique</option>
              <option value="daily">Quotidienne</option>
              <option value="weekly">Hebdomadaire</option>
              <option value="monthly">Mensuelle</option>
            </select>
          </div>
          {nextRuns.length > 0 ? (
            <ul className="text-sm text-[#4B4F54]">
              {nextRuns.map((item) => (
                <li key={item}>Prochaine exécution : {item}</li>
              ))}
            </ul>
          ) : null}
          <Button onClick={schedule}>Confirmer la programmation</Button>
        </div>
      </Modal>
    </div>
  );
}
