/**
 * URL publique canonique du site.
 * Priorité : APP_URL > domaine de production Vercel > alias de production connu.
 */
export function getSiteUrl(): string {
  const explicit = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "https://zcash-afrique-newsletter.vercel.app";
}
