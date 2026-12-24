"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Input, Label, Textarea } from "@/components/ui";
import type { BrandingSettings, ProviderSettings } from "@/lib/types";

type ProviderView = ProviderSettings & {
  kitConfigured?: boolean;
  sesConfigured?: boolean;
  smtpConfigured?: boolean;
};

export default function SettingsPage() {
  const [tab, setTab] = useState<"branding" | "providers">("branding");
  const [branding, setBranding] = useState<BrandingSettings | null>(null);
  const [providers, setProviders] = useState<ProviderView | null>(null);
  const [storage, setStorage] = useState("fallback");
  const [confirmLive, setConfirmLive] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/settings/branding")
      .then((response) => response.json())
      .then((data) => setBranding(data.branding));
    fetch("/api/settings/providers")
      .then((response) => response.json())
      .then((data) => {
        setProviders(data.providers);
        setStorage(data.storage);
      });
  }, []);

  async function saveBranding() {
    if (!branding) return;
    const response = await fetch("/api/settings/branding", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(branding),
    });
    const data = await response.json();
    setBranding(data.branding);
    setMessage("Branding enregistré. Les aperçus utilisent désormais ces valeurs.");
  }

  async function uploadLogo(file: File) {
    const form = new FormData();
    form.append("file", file);
    const response = await fetch("/api/media/upload", { method: "POST", body: form });
    const data = await response.json();
    if (data.asset && branding) {
      setBranding({ ...branding, logoUrl: data.asset.publicUrl });
    }
  }

  async function saveProviders() {
    if (!providers) return;
    const response = await fetch("/api/settings/providers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...providers, confirmLive }),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error);
      return;
    }
    setProviders(data.providers);
    setMessage("Moteur d'envoi enregistré.");
  }

  return (
    <AppShell>
      <h1 className="mb-4 text-2xl font-semibold">Paramètres</h1>
      <div className="mb-4 flex gap-2">
        <Button variant={tab === "branding" ? "primary" : "secondary"} onClick={() => setTab("branding")}>
          Branding
        </Button>
        <Button variant={tab === "providers" ? "primary" : "secondary"} onClick={() => setTab("providers")}>
          Moteur d&apos;envoi
        </Button>
      </div>

      {tab === "branding" && branding ? (
        <Card>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label>Nom</Label>
              <Input value={branding.organizationName} onChange={(event) => setBranding({ ...branding, organizationName: event.target.value })} />
            </div>
            <div>
              <Label>Slogan / signature courte</Label>
              <Input value={branding.slogan} onChange={(event) => setBranding({ ...branding, slogan: event.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>Mission</Label>
              <Textarea rows={4} value={branding.mission} onChange={(event) => setBranding({ ...branding, mission: event.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>Public</Label>
              <Textarea rows={3} value={branding.audience} onChange={(event) => setBranding({ ...branding, audience: event.target.value })} />
            </div>
            <div>
              <Label>Logo</Label>
              <Input value={branding.logoUrl} onChange={(event) => setBranding({ ...branding, logoUrl: event.target.value })} />
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-medium">
                Choisir un logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) uploadLogo(file);
                }}
              />
              </label>
            </div>
            <div>
              <Label>Typographie</Label>
              <Input value={branding.fontFamily} onChange={(event) => setBranding({ ...branding, fontFamily: event.target.value })} />
            </div>
            <div>
              <Label>Couleur primaire</Label>
              <Input value={branding.primaryColor} onChange={(event) => setBranding({ ...branding, primaryColor: event.target.value })} />
            </div>
            <div>
              <Label>Couleur d&apos;accent</Label>
              <Input value={branding.accentColor} onChange={(event) => setBranding({ ...branding, accentColor: event.target.value })} />
            </div>
            <div>
              <Label>Couleur de fond</Label>
              <Input value={branding.backgroundColor} onChange={(event) => setBranding({ ...branding, backgroundColor: event.target.value })} />
            </div>
            <div>
              <Label>Nom d&apos;expéditeur</Label>
              <Input value={branding.senderName} onChange={(event) => setBranding({ ...branding, senderName: event.target.value })} />
            </div>
            <div>
              <Label>Adresse d&apos;expéditeur</Label>
              <Input value={branding.senderEmail} onChange={(event) => setBranding({ ...branding, senderEmail: event.target.value })} />
            </div>
            <div>
              <Label>Reply-to</Label>
              <Input value={branding.replyTo} onChange={(event) => setBranding({ ...branding, replyTo: event.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>Signature</Label>
              <Textarea rows={3} value={branding.signature} onChange={(event) => setBranding({ ...branding, signature: event.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>Pied de page</Label>
              <Textarea rows={3} value={branding.footerText} onChange={(event) => setBranding({ ...branding, footerText: event.target.value })} />
            </div>
            {(
              [
                ["websiteUrl", "Site / Medium"],
                ["socialWhatsapp", "WhatsApp"],
                ["socialTelegram", "Telegram"],
                ["socialX", "X"],
                ["socialMedium", "Medium"],
                ["socialSubstack", "Substack"],
                ["socialGleyo", "Gleyo"],
                ["socialLinkedin", "LinkedIn"],
                ["socialInstagram", "Instagram"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <Label>{label}</Label>
                <Input value={branding[key]} onChange={(event) => setBranding({ ...branding, [key]: event.target.value })} />
              </div>
            ))}
          </div>
          <Button className="mt-4" onClick={saveBranding}>
            Enregistrer le branding
          </Button>
        </Card>
      ) : null}

      {tab === "providers" && providers ? (
        <div className="space-y-4">
          <Card>
            <h2 className="text-lg font-semibold">Base et stockage recommandés</h2>
            <p className="mt-2 text-sm text-[#4B4F54]">
              Production prioritaire : <strong>Supabase</strong> (PostgreSQL + Storage tout-en-un). Neon et Cloudflare R2 restent
              disponibles via variables d&apos;environnement. Stockage actuellement détecté : <strong>{storage}</strong>.
            </p>
          </Card>
          <Card>
            <h2 className="text-lg font-semibold">Moteur d&apos;envoi</h2>
            <p className="mt-2 text-sm text-[#4B4F54]">
              Kit est le moteur principal recommandé (gratuit jusqu&apos;à 10 000 contacts). Amazon SES est prêt dans le même
              sélecteur. Le mode Sandbox reste actif par défaut : aucun envoi réel sans GO explicite.
            </p>
            <div className="mt-4 grid gap-2">
              {[
                ["sandbox", "Sandbox / Simulation (défaut)"],
                ["kit", "Kit (ConvertKit) — recommandé"],
                ["ses", "Amazon SES"],
                ["smtp", "SMTP générique"],
              ].map(([id, label]) => (
                <label key={id} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="provider"
                    checked={providers.activeProvider === id}
                    onChange={() =>
                      setProviders({
                        ...providers,
                        activeProvider: id as ProviderSettings["activeProvider"],
                        liveSendingEnabled: id === "sandbox" ? false : providers.liveSendingEnabled,
                      })
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div>
                <Label>Kit API Key (v4)</Label>
                <Input value={providers.kitApiKey} onChange={(event) => setProviders({ ...providers, kitApiKey: event.target.value })} />
              </div>
              <div>
                <Label>Kit API Secret (v3)</Label>
                <Input value={providers.kitApiSecret} onChange={(event) => setProviders({ ...providers, kitApiSecret: event.target.value })} />
              </div>
              <div>
                <Label>SES Access Key</Label>
                <Input value={providers.sesAccessKey} onChange={(event) => setProviders({ ...providers, sesAccessKey: event.target.value })} />
              </div>
              <div>
                <Label>SES Secret Key</Label>
                <Input value={providers.sesSecretKey} onChange={(event) => setProviders({ ...providers, sesSecretKey: event.target.value })} />
              </div>
              <div>
                <Label>SES Region</Label>
                <Input value={providers.sesRegion} onChange={(event) => setProviders({ ...providers, sesRegion: event.target.value })} />
              </div>
              <div>
                <Label>SES From Email</Label>
                <Input value={providers.sesFromEmail} onChange={(event) => setProviders({ ...providers, sesFromEmail: event.target.value })} />
              </div>
              <div>
                <Label>SMTP host</Label>
                <Input value={providers.smtpHost} onChange={(event) => setProviders({ ...providers, smtpHost: event.target.value })} />
              </div>
              <div>
                <Label>SMTP port</Label>
                <Input
                  type="number"
                  value={providers.smtpPort}
                  onChange={(event) => setProviders({ ...providers, smtpPort: Number(event.target.value) })}
                />
              </div>
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={providers.liveSendingEnabled}
                onChange={(event) => setProviders({ ...providers, liveSendingEnabled: event.target.checked })}
              />
              Activer l&apos;envoi réel
            </label>
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={confirmLive} onChange={(event) => setConfirmLive(event.target.checked)} />
              GO — je confirme l&apos;activation d&apos;un envoi réel
            </label>
            <Button className="mt-4" onClick={saveProviders}>
              Enregistrer le moteur
            </Button>
          </Card>
        </div>
      ) : null}
      {message ? <p className="mt-4 text-sm text-[#4B4F54]">{message}</p> : null}
    </AppShell>
  );
}
