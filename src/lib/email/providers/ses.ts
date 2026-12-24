import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import type { ProviderSettings } from "../../types";
import type { EmailProvider, OutboundEmail, SendResult } from "./types";

export function createSesProvider(settings: ProviderSettings): EmailProvider {
  return {
    id: "ses",
    label: "Amazon SES",
    async send(message: OutboundEmail): Promise<SendResult> {
      try {
        if (!settings.sesAccessKey || !settings.sesSecretKey) {
          return { ok: false, provider: "ses", error: "Identifiants Amazon SES manquants." };
        }
        const client = new SESClient({
          region: settings.sesRegion || "eu-west-1",
          credentials: {
            accessKeyId: settings.sesAccessKey,
            secretAccessKey: settings.sesSecretKey,
          },
        });
        const fromEmail = settings.sesFromEmail || message.fromEmail;
        const result = await client.send(
          new SendEmailCommand({
            Source: `${message.fromName} <${fromEmail}>`,
            Destination: { ToAddresses: [message.to] },
            ReplyToAddresses: message.replyTo ? [message.replyTo] : undefined,
            Message: {
              Subject: { Data: message.subject, Charset: "UTF-8" },
              Body: {
                Html: { Data: message.html, Charset: "UTF-8" },
                Text: { Data: message.text || message.subject, Charset: "UTF-8" },
              },
            },
          }),
        );
        return { ok: true, provider: "ses", messageId: result.MessageId };
      } catch (error) {
        return { ok: false, provider: "ses", error: error instanceof Error ? error.message : "Erreur SES" };
      }
    },
  };
}
