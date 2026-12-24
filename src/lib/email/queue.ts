import { getStore } from "../db";
import { nowIso } from "../ids";
import { createUnsubscribeToken } from "../unsubscribe";
import { resolveProvider } from "./providers";
import { renderCampaignHtml } from "./render";
import type { Recurrence } from "../types";

function addRecurrence(iso: string, recurrence: Recurrence): string | null {
  if (recurrence === "unique") return null;
  const date = new Date(iso);
  if (recurrence === "daily") date.setUTCDate(date.getUTCDate() + 1);
  if (recurrence === "weekly") date.setUTCDate(date.getUTCDate() + 7);
  if (recurrence === "monthly") date.setUTCMonth(date.getUTCMonth() + 1);
  return date.toISOString();
}

export async function processDueCampaigns() {
  const store = await getStore();
  const due = await store.dueScheduledCampaigns(nowIso());
  for (const campaign of due) {
    await store.enqueueCampaign(campaign.id);
    const next = addRecurrence(campaign.nextRunAt || nowIso(), campaign.recurrence);
    const stillOpen = next && (!campaign.endsAt || next <= campaign.endsAt);
    await store.updateCampaign(campaign.id, {
      status: stillOpen ? "scheduled" : "sending",
      lastRunAt: nowIso(),
      nextRunAt: stillOpen ? next : null,
    });
  }
  return due.length;
}

export async function processSendBatch(origin: string) {
  const store = await getStore();
  await processDueCampaigns();
  const providers = await store.getProviders();
  const branding = await store.getBranding();
  const batchSize = providers.batchSize || 50;
  const queued = await store.listQueuedRecipients(batchSize);
  const engine = resolveProvider(providers);
  let sent = 0;
  let failed = 0;

  if (engine.id === "kit" && queued.length > 0) {
    const campaign = await store.getCampaign(queued[0].campaignId);
    if (campaign) {
      const token = createUnsubscribeToken("kit-broadcast", "broadcast@zcashafrique.demo", campaign.id);
      const unsubscribeUrl = `${origin.replace(/\/$/, "")}/unsubscribe/${token}`;
      const html = renderCampaignHtml({ campaign, branding, unsubscribeUrl });
      const result = await engine.send({
        to: "broadcast",
        subject: campaign.subject,
        html,
        fromName: campaign.fromName || branding.senderName,
        fromEmail: campaign.fromEmail || branding.senderEmail,
        replyTo: campaign.replyTo || branding.replyTo,
        unsubscribeUrl,
        previewText: campaign.preheader,
      });
      for (const recipient of queued.filter((item) => item.campaignId === campaign.id)) {
        await store.updateRecipient(recipient.id, {
          status: result.ok ? "sent" : "failed",
          provider: "kit",
          sentAt: result.ok ? nowIso() : null,
          errorMessage: result.ok ? null : result.error || "Échec Kit",
        });
        await store.addSendLog({
          campaignId: campaign.id,
          campaignName: campaign.name,
          recipientId: recipient.id,
          contactId: recipient.contactId,
          email: recipient.email,
          status: result.ok ? "sent" : "failed",
          provider: "kit",
          errorMessage: result.ok ? "Broadcast Kit créé pour la campagne." : result.error || "Échec Kit",
        });
        if (result.ok) sent += 1;
        else failed += 1;
      }
      return { processed: queued.length, sent, failed, provider: "kit", sandbox: false };
    }
  }

  for (const recipient of queued) {
    const campaign = await store.getCampaign(recipient.campaignId);
    const contact = await store.getContact(recipient.contactId);
    if (!campaign || !contact || contact.status !== "active") {
      await store.updateRecipient(recipient.id, {
        status: contact?.status === "unsubscribed" ? "unsubscribed" : "failed",
        provider: engine.id,
        errorMessage: contact?.status === "unsubscribed" ? "Contact désinscrit" : "Campagne ou contact introuvable",
      });
      continue;
    }

    const token = createUnsubscribeToken(contact.id, contact.email, campaign.id);
    const unsubscribeUrl = `${origin.replace(/\/$/, "")}/unsubscribe/${token}`;
    const html = renderCampaignHtml({ campaign, branding, unsubscribeUrl });
    const result = await engine.send({
      to: contact.email,
      subject: campaign.subject,
      html,
      fromName: campaign.fromName || branding.senderName,
      fromEmail: campaign.fromEmail || branding.senderEmail,
      replyTo: campaign.replyTo || branding.replyTo,
      unsubscribeUrl,
      previewText: campaign.preheader,
    });

    if (result.ok) {
      await store.updateRecipient(recipient.id, {
        status: "sent",
        provider: result.provider,
        sentAt: nowIso(),
        errorMessage: null,
      });
      await store.addSendLog({
        campaignId: campaign.id,
        campaignName: campaign.name,
        recipientId: recipient.id,
        contactId: contact.id,
        email: contact.email,
        status: "sent",
        provider: result.provider,
        errorMessage: result.simulated ? "Simulation sandbox — aucun email externe envoyé." : null,
      });
      sent += 1;
    } else {
      await store.updateRecipient(recipient.id, {
        status: "failed",
        provider: result.provider,
        errorMessage: result.error || "Échec d'envoi",
      });
      await store.addSendLog({
        campaignId: campaign.id,
        campaignName: campaign.name,
        recipientId: recipient.id,
        contactId: contact.id,
        email: contact.email,
        status: "failed",
        provider: result.provider,
        errorMessage: result.error || "Échec d'envoi",
      });
      failed += 1;
    }
  }

  const campaigns = await store.listCampaigns();
  for (const campaign of campaigns.filter((item) => item.status === "sending")) {
    const remaining = (await store.listQueuedRecipients(1000)).filter((item) => item.campaignId === campaign.id);
    if (remaining.length === 0) {
      await store.updateCampaign(campaign.id, { status: "sent", lastRunAt: nowIso() });
    }
  }

  return { processed: queued.length, sent, failed, provider: engine.id, sandbox: !providers.liveSendingEnabled };
}
