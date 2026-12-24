import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { put } from "@vercel/blob";
import { createClient } from "@supabase/supabase-js";
import { createId } from "../ids";

export type StoredFile = {
  provider: string;
  publicUrl: string;
  storageKey: string | null;
  bytes?: Buffer;
};

function extensionFor(mimeType: string, filename: string): string {
  const fromName = filename.split(".").pop();
  if (fromName && fromName.length <= 5) return fromName.toLowerCase();
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  if (mimeType === "image/gif") return "gif";
  return "jpg";
}

export function detectStorageProvider(): "supabase" | "r2" | "blob" | "fallback" {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return "supabase";
  if (
    process.env.R2_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET
  ) {
    return "r2";
  }
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  return "fallback";
}

export async function storeImage(options: {
  id?: string;
  filename: string;
  mimeType: string;
  bytes: Buffer;
  origin: string;
}): Promise<StoredFile> {
  const id = options.id || createId("media");
  const ext = extensionFor(options.mimeType, options.filename);
  const key = `newsletters/${id}.${ext}`;
  const provider = detectStorageProvider();

  if (provider === "supabase") {
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "newsletter-media";
    const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { error } = await client.storage.from(bucket).upload(key, options.bytes, {
      contentType: options.mimeType,
      upsert: true,
    });
    if (error) throw new Error(`Supabase Storage: ${error.message}`);
    const { data } = client.storage.from(bucket).getPublicUrl(key);
    return { provider, publicUrl: data.publicUrl, storageKey: key };
  }

  if (provider === "r2") {
    const client = new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    });
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: key,
        Body: options.bytes,
        ContentType: options.mimeType,
      }),
    );
    const base = (process.env.R2_PUBLIC_URL || "").replace(/\/$/, "");
    return { provider, publicUrl: `${base}/${key}`, storageKey: key };
  }

  if (provider === "blob") {
    const blob = await put(key, options.bytes, {
      access: "public",
      contentType: options.mimeType,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return { provider, publicUrl: blob.url, storageKey: blob.pathname };
  }

  return {
    provider: "fallback",
    publicUrl: `${options.origin.replace(/\/$/, "")}/api/media/${id}`,
    storageKey: id,
    bytes: options.bytes,
  };
}
