import { createDemoStore } from "./demo";
import { createPostgresStore } from "./postgres";
import type { Store } from "./store";

let cached: Store | null = null;

export async function getStore(): Promise<Store> {
  if (cached) return cached;
  cached = process.env.DATABASE_URL ? createPostgresStore() : createDemoStore();
  return cached;
}

export type { Store } from "./store";
