import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getRequestOrigin } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { createId } from "@/lib/ids";
import { storeImage } from "@/lib/storage";

export async function POST(request: Request) {
  return withAuth("media", "create", async (user) => {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Fichier manquant." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Seules les images sont acceptées." }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const id = createId("media");
    const stored = await storeImage({
      id,
      filename: file.name,
      mimeType: file.type,
      bytes,
      origin: getRequestOrigin(request),
    });
    const store = await getStore();
    const asset = await store.createMedia(
      {
        id,
        filename: file.name,
        mimeType: file.type,
        sizeBytes: bytes.length,
        storageProvider: stored.provider,
        publicUrl: stored.publicUrl,
        storageKey: stored.storageKey,
        width: null,
        height: null,
        altText: String(form.get("alt") || file.name),
        uploadedBy: user.id,
      },
      stored.bytes,
    );
    await audit(user, "media", "create", asset.id, asset.filename, { url: asset.publicUrl });
    return NextResponse.json({ asset });
  });
}
