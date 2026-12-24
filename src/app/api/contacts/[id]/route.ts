import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("contacts", "update", async (user) => {
    const { id } = await context.params;
    const body = await request.json();
    const store = await getStore();
    const contact = await store.updateContact(id, body);
    if (!contact) return NextResponse.json({ error: "Contact introuvable." }, { status: 404 });
    await audit(user, "contacts", "update", contact.id, contact.email, body);
    return NextResponse.json({ contact });
  });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("contacts", "delete", async (user) => {
    const { id } = await context.params;
    const store = await getStore();
    const contact = await store.getContact(id);
    const ok = await store.deleteContact(id);
    if (!ok) return NextResponse.json({ error: "Contact introuvable." }, { status: 404 });
    await audit(user, "contacts", "delete", id, contact?.email || id, {});
    return NextResponse.json({ ok: true });
  });
}
