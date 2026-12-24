import type { EmailProvider, OutboundEmail, SendResult } from "./types";

export function createSandboxProvider(): EmailProvider {
  return {
    id: "sandbox",
    label: "Mode Simulation / Sandbox",
    async send(message: OutboundEmail): Promise<SendResult> {
      return {
        ok: true,
        provider: "sandbox",
        simulated: true,
        messageId: `sandbox_${Date.now()}_${message.to}`,
      };
    },
  };
}
