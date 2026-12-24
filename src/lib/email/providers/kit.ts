import type { ProviderSettings } from "../../types";
import type { EmailProvider, OutboundEmail, SendResult } from "./types";

export function createKitProvider(settings: ProviderSettings): EmailProvider {
  return {
    id: "kit",
    label: "Kit (ConvertKit)",
    async send(message: OutboundEmail): Promise<SendResult> {
      try {
        if (settings.kitApiKey) {
          const response = await fetch("https://api.kit.com/v4/broadcasts", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Kit-Api-Key": settings.kitApiKey,
            },
            body: JSON.stringify({
              subject: message.subject,
              preview_text: message.previewText || "",
              content: message.html,
              description: `Envoi transactionnel vers ${message.to}`,
              public: false,
              published_at: new Date().toISOString(),
              send_at: new Date().toISOString(),
              email_address: message.fromEmail,
              subscriber_filter: [],
            }),
          });
          if (!response.ok) {
            const detail = await response.text();
            return { ok: false, provider: "kit", error: `Kit v4: ${response.status} ${detail}` };
          }
          const data = (await response.json()) as { broadcast?: { id?: number } };
          return { ok: true, provider: "kit", messageId: String(data.broadcast?.id || "") };
        }

        if (settings.kitApiSecret) {
          const response = await fetch("https://api.convertkit.com/v3/broadcasts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              api_secret: settings.kitApiSecret,
              subject: message.subject,
              content: message.html,
              description: `Envoi vers ${message.to}`,
              email_address: message.fromEmail,
            }),
          });
          if (!response.ok) {
            const detail = await response.text();
            return { ok: false, provider: "kit", error: `Kit v3: ${response.status} ${detail}` };
          }
          return { ok: true, provider: "kit" };
        }

        return { ok: false, provider: "kit", error: "Clé API Kit manquante." };
      } catch (error) {
        return { ok: false, provider: "kit", error: error instanceof Error ? error.message : "Erreur Kit" };
      }
    },
  };
}
