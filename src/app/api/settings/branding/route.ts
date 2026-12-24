import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function GET() {
  return withAuth("branding", "read", async () => {
    const store = await getStore();
    return NextResponse.json({ branding: await store.getBranding() });
  });
}

export async function PATCH(request: Request) {
  return withAuth("branding", "update", async (user) => {
    const body = await request.json();
    const store = await getStore();
    const branding = await store.updateBranding(body);
    await audit(user, "branding", "update", "default", branding.organizationName, body);
    return NextResponse.json({ branding });
  });
}
