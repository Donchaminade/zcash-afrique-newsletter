import type { BrandingSettings, Campaign, EmailBlock } from "../types";
import { getSiteUrl } from "../site-url";

function luminance(hex: string): number | null {
  const value = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return null;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function readableOn(hex: string): string {
  const lum = luminance(hex);
  return lum === null || lum > 0.45 ? "#111214" : "#ffffff";
}

function readableLink(hex: string): string {
  const lum = luminance(hex);
  return lum === null || lum > 0.45 ? "#9A6700" : hex;
}


function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderBlock(block: EmailBlock, branding: BrandingSettings): string {
  if (block.type === "heading") {
    return `<h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;color:${branding.primaryColor};font-family:${branding.fontFamily};">${escapeHtml(block.text)}</h1>`;
  }
  if (block.type === "paragraph") {
    return `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#111214;font-family:${branding.fontFamily};">${escapeHtml(block.text)}</p>`;
  }
  if (block.type === "list") {
    const items = block.items
      .map((item) => `<li style="margin:0 0 8px;">${escapeHtml(item)}</li>`)
      .join("");
    return `<ul style="margin:0 0 16px;padding-left:20px;color:#111214;font-family:${branding.fontFamily};font-size:16px;line-height:1.6;">${items}</ul>`;
  }
  if (block.type === "button") {
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr><td style="background:${branding.accentColor};border-radius:8px;"><a href="${escapeHtml(block.href)}" style="display:inline-block;padding:12px 18px;color:${readableOn(branding.accentColor)};text-decoration:none;font-family:Arial,sans-serif;font-size:15px;font-weight:700;">${escapeHtml(block.label)}</a></td></tr></table>`;
  }
  if (block.type === "divider") {
    return `<hr style="border:none;border-top:1px solid #E5E7EB;margin:20px 0;" />`;
  }
  return `<img src="${escapeHtml(block.src)}" alt="${escapeHtml(block.alt)}" width="${block.width || 560}" style="display:block;width:100%;max-width:${block.width || 560}px;height:auto;border:0;margin:0 0 16px;" />`;
}

function socialLinks(branding: BrandingSettings): string {
  const links = [
    ["WhatsApp", branding.socialWhatsapp],
    ["Telegram", branding.socialTelegram],
    ["X", branding.socialX],
    ["Medium", branding.socialMedium],
    ["Substack", branding.socialSubstack],
    ["Gleyo", branding.socialGleyo],
    ["Site", branding.websiteUrl],
    ["LinkedIn", branding.socialLinkedin],
    ["Instagram", branding.socialInstagram],
  ].filter(([, href]) => Boolean(href));

  if (links.length === 0) return "";
  return `<p style="margin:12px 0 0;font-size:13px;line-height:1.6;color:#4B4F54;font-family:Arial,sans-serif;">${links
    .map(([label, href]) => `<a href="${escapeHtml(href)}" style="color:${readableLink(branding.accentColor)};text-decoration:none;margin-right:10px;">${label}</a>`)
    .join("")}</p>`;
}

export function renderCampaignHtml(options: {
  campaign: Pick<Campaign, "subject" | "preheader" | "blocks" | "htmlContent">;
  branding: BrandingSettings;
  unsubscribeUrl: string;
}): string {
  const { campaign, branding, unsubscribeUrl } = options;
  const body =
    campaign.blocks.length > 0
      ? campaign.blocks.map((block) => renderBlock(block, branding)).join("")
      : campaign.htmlContent || "";

  const logo = branding.logoUrl
    ? `<img src="${escapeHtml(branding.logoUrl)}" alt="${escapeHtml(branding.organizationName)}" width="140" style="display:block;width:140px;height:auto;border:0;margin:0 0 12px;" />`
    : `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 12px;"><tr><td style="vertical-align:middle;padding-right:10px;"><img src="${escapeHtml(getSiteUrl())}/logo-zcash-afrique.png" alt="${escapeHtml(branding.organizationName)}" width="44" height="44" style="display:block;width:44px;height:44px;border:0;" /></td><td style="vertical-align:middle;font-family:${branding.fontFamily};font-size:20px;font-weight:700;color:${branding.primaryColor};">${escapeHtml(branding.organizationName)}</td></tr></table>`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(campaign.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${branding.backgroundColor};">
  <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(campaign.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${branding.backgroundColor};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #E5E7EB;border-radius:12px;">
          <tr>
            <td style="padding:28px 28px 8px;border-bottom:3px solid ${branding.accentColor};">
              ${logo}
              <p style="margin:8px 0 16px;font-size:14px;color:#4B4F54;font-family:${branding.fontFamily};">${escapeHtml(branding.slogan)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;">
              ${body}
              <p style="margin:24px 0 0;white-space:pre-line;font-size:15px;line-height:1.6;color:#111214;font-family:${branding.fontFamily};">${escapeHtml(branding.signature)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px 28px;border-top:1px solid #E5E7EB;background:#F7F7F5;">
              <p style="margin:0;font-size:12px;line-height:1.6;color:#5F6368;font-family:Arial,sans-serif;">${escapeHtml(branding.footerText)}</p>
              ${socialLinks(branding)}
              <p style="margin:12px 0 0;font-size:12px;font-family:Arial,sans-serif;"><a href="${escapeHtml(unsubscribeUrl)}" style="color:#5F6368;">Se désinscrire</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
