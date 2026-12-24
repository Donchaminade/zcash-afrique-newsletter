import { NextResponse } from "next/server";
import { audit, withAuth } from "@/lib/api";
import { parseContactsCsv, contactsToCsv } from "@/lib/csv";
import { getStore } from "@/lib/db";
import { isValidEmail } from "@/lib/ids";

export async function GET(request: Request) {
  return withAuth("contacts", "read", async () => {
    const url = new URL(request.url);
    const store = await getStore();
    const contacts = await store.listContacts({
      search: url.searchParams.get("search") || undefined,
      status: url.searchParams.get("status") || undefined,
      tag: url.searchParams.get("tag") || undefined,
      segmentId: url.searchParams.get("segmentId") || undefined,
    });
    if (url.searchParams.get("export") === "csv") {
      return new NextResponse(contactsToCsv(contacts), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": "attachment; filename=contacts-zcash-afrique.csv",
        },
      });
    }
    return NextResponse.json({ contacts });
  });
}

export async function POST(request: Request) {
  return withAuth("contacts", "create", async (user) => {
    const store = await getStore();
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("text/csv") || contentType.includes("multipart/form-data")) {
      let text = "";
      if (contentType.includes("multipart/form-data")) {
        const form = await request.formData();
        const file = form.get("file");
        if (!(file instanceof File)) {
          return NextResponse.json({ error: "Fichier CSV manquant." }, { status: 400 });
        }
        text = await file.text();
      } else {
        text = await request.text();
      }
      const parsed = parseContactsCsv(text);
      const report = await store.importContacts(parsed.rows);
      report.invalid += parsed.invalid.length;
      report.invalidRows = [...parsed.invalid, ...report.invalidRows];
      await audit(user, "contacts", "create", "import", "Import CSV", report);
      return NextResponse.json({ report, mapping: parsed.mapping, headers: parsed.headers });
    }

    const body = (await request.json()) as {
      email?: string;
      firstName?: string;
      lastName?: string;
      tags?: string[];
      source?: string;
    };
    if (!body.email || !isValidEmail(body.email)) {
      return NextResponse.json({ error: "Email invalide." }, { status: 400 });
    }
    const contact = await store.createContact(body as { email: string });
    await audit(user, "contacts", "create", contact.id, contact.email, { source: contact.source });
    return NextResponse.json({ contact });
  });
}
