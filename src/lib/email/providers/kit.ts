import type { ProviderSettings } from "../../types";
import type { EmailProvider, OutboundEmail, SendResult } from "./types";

const KIT_API = "https://api.kit.com/v4";
// Tag dédié : un broadcast Kit filtré sur ce tag n'atteint QUE le destinataire
// unique qui y est placé au moment de l'envoi. Sans filtre, Kit envoie à TOUS
// les abonnés, c'est pourquoi un filtre est toujours exigé ici.
const SINGLE_TAG_NAME = "Zcash Afrique — Envoi individuel";

type KitSubscriber = { id: number; email_address: string; state?: string };

async function kitFetch(apiKey: string, path: string, init?: RequestInit) {
  const response = await fetch(KIT_API + path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Kit-Api-Key": apiKey,
      ...(init?.headers || {}),
    },
  });
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { ok: response.ok, status: response.status, data, text };
}

function fail(error: string): SendResult {
  return { ok: false, provider: "kit", error };
}

async function findSubscriber(apiKey: string, email: string): Promise<KitSubscriber | null> {
  const result = await kitFetch(
    apiKey,
    "/subscribers?email_address=" + encodeURIComponent(email) + "&status=all&per_page=100",
  );
  if (!result.ok) throw new Error("Kit v4 (abonnés): " + result.status + " " + result.text);
  const list = ((result.data as { subscribers?: KitSubscriber[] })?.subscribers || []).filter(
    (item) => item.email_address?.toLowerCase() === email.toLowerCase(),
  );
  return list[0] || null;
}

async function ensureSingleTag(apiKey: string): Promise<number> {
  const list = await kitFetch(apiKey, "/tags?per_page=1000");
  if (!list.ok) throw new Error("Kit v4 (tags): " + list.status + " " + list.text);
  const found = ((list.data as { tags?: { id: number; name: string }[] })?.tags || []).find(
    (tag) => tag.name === SINGLE_TAG_NAME,
  );
  if (found) return found.id;
  const created = await kitFetch(apiKey, "/tags", { method: "POST", body: JSON.stringify({ name: SINGLE_TAG_NAME }) });
  if (!created.ok) throw new Error("Kit v4 (création tag): " + created.status + " " + created.text);
  const id = (created.data as { tag?: { id?: number } })?.tag?.id;
  if (!id) throw new Error("Kit v4 : tag d'envoi individuel introuvable.");
  return id;
}

type KitPage = { has_next_page?: boolean; end_cursor?: string | null };

// Chez Kit, GET /tags/{id}/subscribers et le filtre par identifiant de tag
// peuvent renvoyer une liste vide alors que le tag est bien appliqué.
// On détermine donc les membres en lisant les tags de chaque abonné
// (GET /subscribers/{id}/tags), qui reflète fidèlement l'appartenance.
async function listAllSubscribers(apiKey: string): Promise<KitSubscriber[]> {
  const all: KitSubscriber[] = [];
  let after: string | null = null;
  for (let page = 0; page < 50; page++) {
    const query = "?status=all&per_page=500" + (after ? "&after=" + encodeURIComponent(after) : "");
    const result = await kitFetch(apiKey, "/subscribers" + query);
    if (!result.ok) throw new Error("Kit v4 (abonnés): " + result.status + " " + result.text);
    const data = result.data as { subscribers?: KitSubscriber[]; pagination?: KitPage };
    all.push(...(data?.subscribers || []));
    if (!data?.pagination?.has_next_page || !data.pagination.end_cursor) break;
    after = data.pagination.end_cursor;
  }
  return all;
}

async function subscriberTagIds(apiKey: string, subscriberId: number): Promise<number[]> {
  const ids: number[] = [];
  let after: string | null = null;
  for (let page = 0; page < 20; page++) {
    const query = "?per_page=500" + (after ? "&after=" + encodeURIComponent(after) : "");
    const result = await kitFetch(apiKey, "/subscribers/" + subscriberId + "/tags" + query);
    if (!result.ok) throw new Error("Kit v4 (tags de l'abonné): " + result.status + " " + result.text);
    const data = result.data as { tags?: { id: number }[]; pagination?: KitPage };
    ids.push(...(data?.tags || []).map((tag) => Number(tag.id)));
    if (!data?.pagination?.has_next_page || !data.pagination.end_cursor) break;
    after = data.pagination.end_cursor;
  }
  return ids;
}

async function tagMembers(apiKey: string, tagId: number): Promise<KitSubscriber[]> {
  const members: KitSubscriber[] = [];
  for (const subscriber of await listAllSubscribers(apiKey)) {
    const tags = await subscriberTagIds(apiKey, subscriber.id);
    if (tags.includes(Number(tagId))) members.push(subscriber);
  }
  return members;
}

/**
 * Envoie un email à UN seul destinataire via un broadcast Kit filtré sur un tag
 * dédié qui ne contient que ce destinataire. Si la moindre vérification échoue,
 * aucun broadcast n'est créé.
 */
async function sendToSingleRecipient(apiKey: string, message: OutboundEmail): Promise<SendResult> {
  const to = message.to.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return fail("Kit : destinataire unique invalide, envoi annulé.");
  }

  let subscriber = await findSubscriber(apiKey, to);
  if (!subscriber) {
    const created = await kitFetch(apiKey, "/subscribers", {
      method: "POST",
      body: JSON.stringify({ email_address: to }),
    });
    if (!created.ok) return fail("Kit v4 (création abonné): " + created.status + " " + created.text);
    subscriber = (created.data as { subscriber?: KitSubscriber })?.subscriber || (await findSubscriber(apiKey, to));
  }
  if (!subscriber) return fail("Kit : abonné destinataire introuvable, envoi annulé.");
  if (subscriber.state && subscriber.state !== "active") {
    return fail("Kit : l'adresse " + to + " est « " + subscriber.state + " » dans Kit, envoi annulé.");
  }

  const tagId = await ensureSingleTag(apiKey);

  // 1. Vider le tag de tout autre membre.
  for (const member of await tagMembers(apiKey, tagId)) {
    if (member.id === subscriber.id) continue;
    const removed = await kitFetch(apiKey, "/tags/" + tagId + "/subscribers/" + member.id, { method: "DELETE" });
    if (!removed.ok) return fail("Kit v4 (nettoyage tag): " + removed.status + " " + removed.text);
  }
  // 2. Ajouter uniquement le destinataire.
  const tagged = await kitFetch(apiKey, "/tags/" + tagId + "/subscribers/" + subscriber.id, {
    method: "POST",
    body: "{}",
  });
  if (!tagged.ok) return fail("Kit v4 (ajout au tag): " + tagged.status + " " + tagged.text);

  // 3. Vérifier que le tag contient exactement ce destinataire.
  const members = await tagMembers(apiKey, tagId);
  if (members.length !== 1 || members[0].email_address?.toLowerCase() !== to) {
    return fail(
      "Kit : le filtre d'envoi individuel ne contient pas exactement le destinataire, envoi annulé par sécurité.",
    );
  }

  // 4. Créer le broadcast en BROUILLON (send_at null), filtré sur ce tag uniquement.
  const subscriberFilter = [{ all: [{ type: "tag", ids: [tagId] }] }];
  const response = await kitFetch(apiKey, "/broadcasts", {
    method: "POST",
    body: JSON.stringify({
      subject: message.subject,
      preview_text: message.previewText || "",
      content: message.html,
      description: "Envoi individuel vers " + to,
      public: false,
      published_at: new Date().toISOString(),
      send_at: null,
      email_address: message.fromEmail,
      subscriber_filter: subscriberFilter,
    }),
  });
  if (!response.ok) return fail("Kit v4: " + response.status + " " + response.text);
  const broadcastId = (response.data as { broadcast?: { id?: number } }).broadcast?.id;
  if (!broadcastId) return fail("Kit v4 : brouillon non créé, envoi annulé.");

  // 5. Relire le brouillon et vérifier que Kit a bien enregistré le filtre sur le tag.
  //    Sinon, supprimer le brouillon : jamais de programmation sans filtre vérifié.
  const check = await kitFetch(apiKey, "/broadcasts/" + broadcastId);
  type FilterGroup = { all?: { type: string; ids: number[] }[] | null; any?: unknown; none?: unknown } | null;
  const stored = (check.data as { broadcast?: { subscriber_filter?: FilterGroup[] | null } })?.broadcast?.subscriber_filter;
  const groups = Array.isArray(stored) ? stored.filter((group) => group && Array.isArray(group.all) && group.all.length > 0) : [];
  const filterOk =
    check.ok &&
    groups.length === 1 &&
    (groups[0]?.all || []).every((entry) => entry.type === "tag" && entry.ids.length === 1 && Number(entry.ids[0]) === Number(tagId)) &&
    (groups[0]?.all || []).length === 1 &&
    Array.isArray(stored) &&
    stored.every((group) => {
      const extra = group as { any?: unknown; none?: unknown } | null;
      return !extra || (!extra.any && !extra.none);
    });
  const membersAfter = await tagMembers(apiKey, tagId);
  const membersOk = membersAfter.length === 1 && membersAfter[0].email_address?.toLowerCase() === to;
  if (!filterOk || !membersOk) {
    await kitFetch(apiKey, "/broadcasts/" + broadcastId, { method: "DELETE" });
    return fail("Kit : filtre du destinataire unique non confirmé, brouillon supprimé et envoi annulé par sécurité.");
  }

  // 6. Programmer l'envoi, toujours avec le même filtre.
  const scheduled = await kitFetch(apiKey, "/broadcasts/" + broadcastId, {
    method: "PUT",
    body: JSON.stringify({
      subject: message.subject,
      preview_text: message.previewText || "",
      content: message.html,
      description: "Envoi individuel vers " + to,
      public: false,
      send_at: new Date().toISOString(),
      subscriber_filter: subscriberFilter,
    }),
  });
  if (!scheduled.ok) {
    await kitFetch(apiKey, "/broadcasts/" + broadcastId, { method: "DELETE" });
    return fail("Kit v4 (programmation): " + scheduled.status + " " + scheduled.text);
  }
  return { ok: true, provider: "kit", messageId: String(broadcastId) };
}

export function createKitProvider(settings: ProviderSettings): EmailProvider {
  return {
    id: "kit",
    label: "Kit (ConvertKit)",
    async send(message: OutboundEmail): Promise<SendResult> {
      try {
        if (settings.kitApiKey) return await sendToSingleRecipient(settings.kitApiKey, message);
        if (settings.kitApiSecret) {
          // L'API v3 ne permet pas de restreindre un broadcast à une adresse :
          // on refuse plutôt que de risquer un envoi à toute la liste.
          return fail("Kit v3 ne permet pas d'envoi ciblé sûr. Utilise une clé API Kit v4.");
        }
        return fail("Clé API Kit manquante.");
      } catch (error) {
        return fail(error instanceof Error ? error.message : "Erreur Kit");
      }
    },
  };
}
