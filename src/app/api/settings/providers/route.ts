import { NextResponse } from "next/server";
import { audit, maskSecret, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";
import { detectStorageProvider } from "@/lib/storage";

function publicProviders(settings: Awaited<ReturnType<Awaited<ReturnType<typeof getStore>>["getProviders"]>>) {
  return {
    ...settings,
    kitApiKey: maskSecret(settings.kitApiKey),
    kitApiSecret: maskSecret(settings.kitApiSecret),
    sesAccessKey: maskSecret(settings.sesAccessKey),
    sesSecretKey: maskSecret(settings.sesSecretKey),
    smtpPassword: maskSecret(settings.smtpPassword),
    kitConfigured: Boolean(settings.kitApiKey || settings.kitApiSecret),
    sesConfigured: Boolean(settings.sesAccessKey && settings.sesSecretKey),
    smtpConfigured: Boolean(settings.smtpHost),
  };
}

export async function GET() {
  return withAuth("providers", "read", async () => {
    const store = await getStore();
    const providers = await store.getProviders();
    return NextResponse.json({
      providers: publicProviders(providers),
      storage: detectStorageProvider(),
      recommended: {
        database: "supabase",
        storage: "supabase",
        sender: "kit",
        sandboxDefault: true,
      },
    });
  });
}

export async function PATCH(request: Request) {
  return withAuth("providers", "update", async (user) => {
    const body = await request.json();
    const store = await getStore();
    const current = await store.getProviders();
    const next = { ...body };
    for (const key of ["kitApiKey", "kitApiSecret", "sesAccessKey", "sesSecretKey", "smtpPassword"] as const) {
      if (typeof next[key] === "string" && next[key].includes("•")) {
        next[key] = current[key];
      }
    }
    if (next.liveSendingEnabled && next.activeProvider && next.activeProvider !== "sandbox") {
      if (!body.confirmLive) {
        return NextResponse.json(
          { error: "Cochez la confirmation GO pour activer un envoi réel." },
          { status: 400 },
        );
      }
    }
    if (next.activeProvider === "sandbox") {
      next.liveSendingEnabled = false;
    }
    const providers = await store.updateProviders(next);
    await audit(user, "providers", "update", "default", providers.activeProvider, {
      activeProvider: providers.activeProvider,
      liveSendingEnabled: providers.liveSendingEnabled,
    });
    return NextResponse.json({ providers: publicProviders(providers) });
  });
}
