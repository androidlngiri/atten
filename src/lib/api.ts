import { seedIfEmpty, ensureSuperAdmin } from "./seed";
import { NextResponse } from "next/server";

export function ensureSeed() {
  seedIfEmpty();
  ensureSuperAdmin();
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function err(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}