import { seedIfEmpty, ensureSuperAdmin } from "./seed";
import { NextResponse } from "next/server";

let seedOnce: Promise<void> | null = null;

/** Seeds on first use in this process; later calls reuse the same promise. */
export function ensureSeed(): Promise<void> {
  if (!seedOnce) {
    seedOnce = (async () => {
      await seedIfEmpty();
      await ensureSuperAdmin();
    })().catch((e) => {
      seedOnce = null;
      throw e;
    });
  }
  return seedOnce;
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function err(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
