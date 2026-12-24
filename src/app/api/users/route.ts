import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { getStore } from "@/lib/db";
import { isValidEmail } from "@/lib/ids";

export async function GET() {
  return withAuth("users", "read", async () => {
    const store = await getStore();
    const [users, roles] = await Promise.all([store.listUsers(), store.listRoles()]);
    return NextResponse.json({ users, roles });
  });
}

export async function POST(request: Request) {
  return withAuth("users", "create", async (user) => {
    const body = (await request.json()) as {
      email?: string;
      name?: string;
      password?: string;
      roleId?: string;
    };
    if (!body.email || !isValidEmail(body.email) || !body.password || !body.roleId || !body.name) {
      return NextResponse.json({ error: "Champs utilisateur incomplets." }, { status: 400 });
    }
    const store = await getStore();
    const created = await store.createUser({
      email: body.email,
      name: body.name,
      passwordHash: await hash(body.password, 10),
      roleId: body.roleId,
    });
    await audit(user, "users", "create", created.id, created.email, { roleId: created.roleId });
    return NextResponse.json({ user: created });
  });
}
