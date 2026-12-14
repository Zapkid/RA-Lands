"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { isAdminEmail } from "@/lib/admin";
import { challengeEmail, completeChallenge, endSession, requireAdmin, startChallenge, startDecoyChallenge, isAuthConfigured, CODE_LENGTH } from "@/lib/auth";
import { isMailConfigured, sendMail } from "@/lib/mail";
import type { ParcelRow } from "@/lib/parcels";
import { deletePhotos, listParcels, saveParcels } from "@/lib/store";

export type LoginState = { step: "email" | "code"; email?: string; error?: string };

// Per-instance throttle (best effort; add a Vercel WAF rate limit for /ra-admin too).
const hits = new Map<string, number[]>();
function throttled(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > max;
}
async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** Step 1: email a one-time code, but only to the allowed admin addresses. */
export async function requestCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  if (!isAuthConfigured()) {
    return { step: "email", error: "Admin login is not set up yet (ADMIN_SESSION_SECRET is missing)." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { step: "email", error: "Enter a valid email address." };
  const ip = await clientIp();
  if (throttled(`req:${ip}`, 5, 10 * 60_000) || throttled(`req:${email}`, 3, 10 * 60_000)) {
    return { step: "email", error: "Too many requests. Please wait a few minutes and try again." };
  }
  if (isAdminEmail(email)) {
    const code = await startChallenge(email);
    const sent = await sendMail({
      to: email,
      subject: `Your RA Lands admin code: ${code}`,
      text: `Your sign-in code is ${code}\n\nIt expires in 10 minutes. If you didn't ask for it, ignore this email.`,
    });
    if (!sent) {
      if (process.env.NODE_ENV !== "production" && !isMailConfigured()) {
        console.warn(`[admin login] email not configured; code for ${email}: ${code}`);
      } else {
        return { step: "email", error: "Couldn't send the code. Check the SMTP2GO settings and try again." };
      }
    }
  } else {
    // Same response as for an admin, but nothing is sent and no code can match.
    await startDecoyChallenge(email);
  }
  return { step: "code", email };
}

/** Step 2: check the code and start the session. */
export async function verifyCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const code = String(form.get("code") ?? "").replace(/\s+/g, "");
  const email = (await challengeEmail()) ?? undefined;
  if (!email) return { step: "email", error: "That code has expired. Request a new one." };
  const ip = await clientIp();
  if (throttled(`ver:${ip}`, 8, 10 * 60_000) || throttled(`ver:${email}`, 8, 10 * 60_000)) {
    return { step: "code", email, error: "Too many attempts. Wait a few minutes, then try again." };
  }
  if (code.length !== CODE_LENGTH || !(await completeChallenge(code))) {
    return { step: "code", email, error: "That code isn't right. Check the email and try again." };
  }
  revalidatePath("/ra-admin");
  return { step: "email" };
}

export async function signOut() {
  await endSession();
  revalidatePath("/ra-admin");
}

// The pattern form ("/properties/[code]") does not refresh listing pages that were already
// generated, so each listing's literal path (old and new code) is revalidated as well.
function revalidateSite(codes: string[]) {
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/properties/[code]", "page");
  for (const code of new Set(codes.map((c) => c.toLowerCase()))) {
    revalidatePath(`/properties/${encodeURIComponent(code)}`);
  }
  revalidatePath("/sitemap.xml");
}

type Result = { ok: true; parcels: ParcelRow[] } | { ok: false; error: string };

async function run(fn: (rows: ParcelRow[]) => ParcelRow[] | Promise<ParcelRow[]>): Promise<Result> {
  try {
    await requireAdmin();
    const before = await listParcels();
    const next = await fn(before);
    // Keep display order contiguous.
    next.sort((a, b) => a.sort_order - b.sort_order);
    next.forEach((p, i) => (p.sort_order = i + 1));
    await saveParcels(next);
    revalidateSite([...before, ...next].map((p) => p.code));
    return { ok: true, parcels: next };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Something went wrong." };
  }
}

export type ParcelInput = Omit<ParcelRow, "id" | "created_at" | "updated_at"> & { id?: string };

/** Create or update a listing; photos removed in the editor are deleted from storage. */
export async function saveParcel(input: ParcelInput, removedPhotos: string[]): Promise<Result> {
  const result = await run((rows) => {
    const code = input.code.trim();
    if (rows.some((r) => r.id !== input.id && r.code.toLowerCase() === code.toLowerCase())) {
      throw new Error("Another listing already uses that code.");
    }
    if (input.payment_url && !/^https:\/\//i.test(input.payment_url)) {
      throw new Error("The payment link must start with https://");
    }
    const now = new Date().toISOString();
    const existing = rows.find((r) => r.id === input.id);
    if (existing) {
      return rows.map((r) => (r.id === input.id ? { ...r, ...input, id: r.id, code, updated_at: now } : r));
    }
    const sort_order = rows.length ? Math.max(...rows.map((r) => r.sort_order)) + 1 : 1;
    return [...rows, { ...input, id: input.id || randomUUID(), code, sort_order, created_at: now, updated_at: now }];
  });
  if (result.ok && removedPhotos.length) await deletePhotos(removedPhotos);
  return result;
}

export async function setParcelActive(id: string, is_active: boolean): Promise<Result> {
  return run((rows) => rows.map((r) => (r.id === id ? { ...r, is_active } : r)));
}

/** Swap a listing with its neighbour in the display order. */
export async function moveParcel(id: string, delta: -1 | 1): Promise<Result> {
  return run((rows) => {
    rows.sort((a, b) => a.sort_order - b.sort_order);
    const i = rows.findIndex((r) => r.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= rows.length) return rows;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    rows.forEach((r, k) => (r.sort_order = k + 1));
    return rows;
  });
}

export async function deleteParcel(id: string): Promise<Result> {
  let photos: string[] = [];
  const result = await run((rows) => {
    photos = rows.find((r) => r.id === id)?.photos ?? [];
    return rows.filter((r) => r.id !== id);
  });
  if (result.ok) await deletePhotos(photos);
  return result;
}
