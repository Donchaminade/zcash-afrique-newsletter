import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";

export async function GET() {
  return withAuth("segments", "read", async () => {
    const store = await getStore();
    return NextResponse.json({ segments: await store.listSegments() });
  });
}

export async function POST(request: Request) {
  return withAuth("segments", "create", async (user) => {
    const body = await request.json();
    const store = await getStore();
    const segment = await store.createSegment({
      name: body.name,
      description: body.description || "",
      filterStatus: body.filterStatus || null,
      filterTags: body.filterTags || [],
      filterSource: body.filterSource || null,
    });
    await audit(user, "segments", "create", segment.id, segment.name, body);
    return NextResponse.json({ segment });
  });
}
