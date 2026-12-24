import { ZcashMark } from "@/components/ZcashLogo";
import { getStore } from "@/lib/db";
import { readUnsubscribeToken } from "@/lib/unsubscribe";

export default async function UnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (token === "apercu") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F7F5] px-4">
        <section className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div className="mb-4 flex items-center gap-2.5"><ZcashMark size={36} /><span className="text-sm font-semibold">Zcash Afrique</span></div>
          <h1 className="text-xl font-semibold">Lien de désinscription</h1>
          <p className="mt-2 text-sm text-[#4B4F54]">Ceci est un aperçu. Le lien réel désinscrit le contact.</p>
        </section>
      </main>
    );
  }
  const payload = readUnsubscribeToken(token);
  let message = "Ce lien de désinscription est invalide ou expiré.";
  if (payload) {
    const store = await getStore();
    const contact = await store.unsubscribeByEmail(payload.email, payload.campaignId);
    message = contact
      ? `${contact.email} a été désinscrit de la lettre Zcash Afrique.`
      : "Aucun contact correspondant n'a été trouvé.";
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7F5] px-4">
      <section className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="mb-4 flex items-center gap-2.5"><ZcashMark size={36} /><span className="text-sm font-semibold">Zcash Afrique</span></div>
          <h1 className="text-xl font-semibold">Désinscription</h1>
        <p className="mt-2 text-sm text-[#4B4F54]">{message}</p>
      </section>
    </main>
  );
}
