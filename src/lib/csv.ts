import { isValidEmail, normalizeEmail } from "./ids";
import type { ContactInput } from "./db/store";

const EMAIL_KEYS = ["email", "e-mail", "mail", "email_address", "email address", "guest_email"];
const FIRST_KEYS = ["first_name", "firstname", "first name", "prenom", "prénom", "given_name"];
const LAST_KEYS = ["last_name", "lastname", "last name", "nom", "family_name", "surname"];
const NAME_KEYS = ["name", "full_name", "full name", "guest_name"];
const TAG_KEYS = ["tags", "tag", "labels"];
const SOURCE_KEYS = ["source", "origin", "utm_source"];

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if ((char === "," || char === ";") && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function normalizeHeader(value: string): string {
  return value.replace(/^\uFEFF/, "").trim().toLowerCase();
}

function findIndex(headers: string[], keys: string[]): number {
  return headers.findIndex((header) => keys.includes(header));
}

export type ParsedCsv = {
  headers: string[];
  mapping: {
    email: number;
    firstName: number;
    lastName: number;
    name: number;
    tags: number;
    source: number;
  };
  rows: ContactInput[];
  invalid: { row: number; reason: string; value: string }[];
};

export function parseContactsCsv(text: string, defaultSource = "csv"): ParsedCsv {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((line) => line.trim().length > 0);

  if (lines.length === 0) {
    return {
      headers: [],
      mapping: { email: -1, firstName: -1, lastName: -1, name: -1, tags: -1, source: -1 },
      rows: [],
      invalid: [{ row: 0, reason: "Fichier vide", value: "" }],
    };
  }

  const headers = splitCsvLine(lines[0]).map(normalizeHeader);
  const mapping = {
    email: findIndex(headers, EMAIL_KEYS),
    firstName: findIndex(headers, FIRST_KEYS),
    lastName: findIndex(headers, LAST_KEYS),
    name: findIndex(headers, NAME_KEYS),
    tags: findIndex(headers, TAG_KEYS),
    source: findIndex(headers, SOURCE_KEYS),
  };

  const lumaLike = headers.some((header) =>
    ["guest_email", "approval_status", "ticket_name", "checked_in_at"].includes(header),
  );

  const rows: ContactInput[] = [];
  const invalid: { row: number; reason: string; value: string }[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i]);
    const email = mapping.email >= 0 ? cells[mapping.email] || "" : cells[0] || "";
    if (!isValidEmail(email)) {
      invalid.push({ row: i + 1, reason: "Email invalide", value: email });
      continue;
    }

    let firstName = mapping.firstName >= 0 ? cells[mapping.firstName] || "" : "";
    let lastName = mapping.lastName >= 0 ? cells[mapping.lastName] || "" : "";
    if (!firstName && !lastName && mapping.name >= 0) {
      const parts = (cells[mapping.name] || "").split(/\s+/).filter(Boolean);
      firstName = parts[0] || "";
      lastName = parts.slice(1).join(" ");
    }

    const tags =
      mapping.tags >= 0
        ? (cells[mapping.tags] || "")
            .split(/[|,]/)
            .map((tag) => tag.trim())
            .filter(Boolean)
        : lumaLike
          ? ["luma"]
          : [];

    const source =
      mapping.source >= 0 && cells[mapping.source]
        ? cells[mapping.source]
        : lumaLike
          ? "luma"
          : defaultSource;

    rows.push({
      email: normalizeEmail(email),
      firstName,
      lastName,
      tags,
      source,
    });
  }

  return { headers, mapping, rows, invalid };
}

export function contactsToCsv(contacts: { email: string; firstName: string; lastName: string; tags: string[]; source: string; status: string }[]): string {
  const header = "email,first_name,last_name,tags,source,status";
  const lines = contacts.map((contact) =>
    [
      contact.email,
      contact.firstName,
      contact.lastName,
      contact.tags.join("|"),
      contact.source,
      contact.status,
    ]
      .map((value) => `"${String(value).replace(/"/g, '""')}"`)
      .join(","),
  );
  return [header, ...lines].join("\n");
}
