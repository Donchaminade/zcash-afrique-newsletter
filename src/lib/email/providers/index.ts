import type { ProviderSettings } from "../../types";
import { createKitProvider } from "./kit";
import { createSandboxProvider } from "./sandbox";
import { createSesProvider } from "./ses";
import { createSmtpProvider } from "./smtp";
import type { EmailProvider } from "./types";

export function resolveProvider(settings: ProviderSettings): EmailProvider {
  if (!settings.liveSendingEnabled || settings.activeProvider === "sandbox") {
    return createSandboxProvider();
  }
  if (settings.activeProvider === "kit") return createKitProvider(settings);
  if (settings.activeProvider === "ses") return createSesProvider(settings);
  if (settings.activeProvider === "smtp") return createSmtpProvider(settings);
  return createSandboxProvider();
}

export type { EmailProvider, OutboundEmail, SendResult } from "./types";
