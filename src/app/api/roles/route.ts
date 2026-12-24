import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";
import { emptyPermissions } from "@/lib/rbac";

export async function GET() {
  return withAuth("users", "read", async () => {
    const store = await getStore();
    return NextResponse.json({ roles: await store.listRoles() });
  });
}

export async function POST(request: Request) {
  return withAuth("users", "create", async (user) => {
    const body = await request.json();
    const store = await getStore();
    const role = await store.createRole({
      name: body.name,
      description: body.description || "",
      permissions: body.permissions || emptyPermissions(),
    });
    await audit(user, "users", "create", role.id, role.name, { type: "role" });
    return NextResponse.json({ role });
  });
}
