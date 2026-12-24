import { NextResponse } from "next/server";
import { getCurrentUser, isDemoMode } from "@/lib/auth";
import { detectStorageProvider } from "@/lib/storage";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null, demo: isDemoMode() }, { status: 401 });
  return NextResponse.json({
    user,
    demo: isDemoMode(),
    storage: detectStorageProvider(),
  });
}
