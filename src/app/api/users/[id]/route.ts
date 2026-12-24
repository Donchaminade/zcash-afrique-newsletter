import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("users", "update", async (user) => {
    const { id } = await context.params;
    const body = await request.json();
    const store = await getStore();
    const patch = { ...body };
    if (body.password) {
      patch.passwordHash = await hash(body.password, 10);
      delete patch.password;
    }
    const updated = await store.updateUser(id, patch);
    if (!updated) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
    await audit(user, "users", "update", id, updated.email, { roleId: updated.roleId, status: updated.status });
    return NextResponse.json({ user: updated });
  });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("users", "delete", async (user) => {
    const { id } = await context.params;
    if (id === user.id) {
      return NextResponse.json({ error: "Vous ne pouvez pas supprimer votre propre compte." }, { status: 400 });
    }
    const store = await getStore();
    const target = (await store.listUsers()).find((item) => item.id === id);
    const ok = await store.deleteUser(id);
    if (!ok) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
    await audit(user, "users", "delete", id, target?.email || id, {});
    return NextResponse.json({ ok: true });
  });
}
