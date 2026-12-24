import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("segments", "update", async (user) => {
    const { id } = await context.params;
    const body = await request.json();
    const store = await getStore();
    const segment = await store.updateSegment(id, body);
    if (!segment) return NextResponse.json({ error: "Segment introuvable." }, { status: 404 });
    await audit(user, "segments", "update", segment.id, segment.name, body);
    return NextResponse.json({ segment });
  });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("segments", "delete", async (user) => {
    const { id } = await context.params;
    const store = await getStore();
    const segment = await store.getSegment(id);
    const ok = await store.deleteSegment(id);
    if (!ok) return NextResponse.json({ error: "Segment introuvable." }, { status: 404 });
    await audit(user, "segments", "delete", id, segment?.name || id, {});
    return NextResponse.json({ ok: true });
  });
}
