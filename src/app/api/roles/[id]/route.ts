import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("users", "update", async (user) => {
    const { id } = await context.params;
    const body = await request.json();
    const store = await getStore();
    const role = await store.updateRole(id, body);
    if (!role) return NextResponse.json({ error: "Rôle introuvable." }, { status: 404 });
    await audit(user, "users", "update", role.id, role.name, { type: "role" });
    return NextResponse.json({ role });
  });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("users", "delete", async (user) => {
    const { id } = await context.params;
    const store = await getStore();
    const ok = await store.deleteRole(id);
    if (!ok) return NextResponse.json({ error: "Impossible de supprimer ce rôle." }, { status: 400 });
    await audit(user, "users", "delete", id, id, { type: "role" });
    return NextResponse.json({ ok: true });
  });
}
