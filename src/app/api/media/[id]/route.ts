import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const store = await getStore();
  const asset = await store.getMedia(id);
  if (!asset) return NextResponse.json({ error: "Média introuvable." }, { status: 404 });
  const blob = await store.getMediaBytes(id);
  if (blob) {
    return new NextResponse(new Uint8Array(blob.bytes), {
      headers: {
        "Content-Type": blob.mimeType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }
  if (asset.publicUrl) {
    return NextResponse.redirect(asset.publicUrl);
  }
  return NextResponse.json({ error: "Fichier indisponible." }, { status: 404 });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  return withAuth("media", "delete", async (user) => {
    const { id } = await context.params;
    const store = await getStore();
    const asset = await store.getMedia(id);
    const ok = await store.deleteMedia(id);
    if (!ok) return NextResponse.json({ error: "Média introuvable." }, { status: 404 });
    await audit(user, "media", "delete", id, asset?.filename || id, {});
    return NextResponse.json({ ok: true });
  });
}
