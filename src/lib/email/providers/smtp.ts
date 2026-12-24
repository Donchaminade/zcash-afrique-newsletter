import nodemailer from "nodemailer";
import type { ProviderSettings } from "../../types";
import type { EmailProvider, OutboundEmail, SendResult } from "./types";

export function createSmtpProvider(settings: ProviderSettings): EmailProvider {
  return {
    id: "smtp",
    label: "SMTP générique",
    async send(message: OutboundEmail): Promise<SendResult> {
      try {
        if (!settings.smtpHost) {
          return { ok: false, provider: "smtp", error: "Hôte SMTP manquant." };
        }
        const transporter = nodemailer.createTransport({
          host: settings.smtpHost,
          port: settings.smtpPort,
          secure: settings.smtpSecure,
          auth: settings.smtpUser
            ? { user: settings.smtpUser, pass: settings.smtpPassword }
            : undefined,
        });
        const info = await transporter.sendMail({
          from: `${message.fromName} <${message.fromEmail}>`,
          to: message.to,
          replyTo: message.replyTo,
          subject: message.subject,
          html: message.html,
          headers: {
            "List-Unsubscribe": `<${message.unsubscribeUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        });
        return { ok: true, provider: "smtp", messageId: info.messageId };
      } catch (error) {
        return { ok: false, provider: "smtp", error: error instanceof Error ? error.message : "Erreur SMTP" };
      }
    },
  };
}
