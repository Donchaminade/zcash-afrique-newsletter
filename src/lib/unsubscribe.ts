import { createHmac, timingSafeEqual } from "crypto";
import { getSessionSecret } from "./session";

export function createUnsubscribeToken(contactId: string, email: string, campaignId?: string | null): string {
  const payload = Buffer.from(
    JSON.stringify({ contactId, email, campaignId: campaignId || null }),
  ).toString("base64url");
  const signature = createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function readUnsubscribeToken(token: string): {
  contactId: string;
  email: string;
  campaignId: string | null;
} | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      contactId: string;
      email: string;
      campaignId: string | null;
    };
    if (!data.contactId || !data.email) return null;
    return data;
  } catch {
    return null;
  }
}
