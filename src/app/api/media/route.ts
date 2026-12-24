import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";
import { detectStorageProvider } from "@/lib/storage";

export async function GET() {
  return withAuth("media", "read", async () => {
    const store = await getStore();
    return NextResponse.json({
      media: await store.listMedia(),
      storage: detectStorageProvider(),
    });
  });
}
