import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, list, put } from "@vercel/blob";
import type { ParcelRow } from "./parcels";
import { SAMPLE_PARCELS, SEED_PARCELS } from "./sample-parcels";

/**
 * Listings storage on Vercel Blob (one JSON file plus the photo files).
 * Needs BLOB_READ_WRITE_TOKEN (Vercel adds it when a Blob store is connected
 * to the project). Locally, without the token, files go to .data/ and
 * public/dev-uploads/ instead. Until the first save the three Golden Valley
 * seed listings are served.
 */
// Every save is written to a NEW pathname (data/parcels-<time>.json) and older versions are
// deleted. A fresh URL can never be served stale by the Blob CDN, which overwrites would be.
const JSON_PREFIX = "data/parcels-";
const hasBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const DEV_FILE = path.join(process.cwd(), ".data", "parcels.json");
const DEV_UPLOADS = path.join(process.cwd(), "public", "dev-uploads");

export const isStorageWritable = () => hasBlob() || process.env.NODE_ENV !== "production";

const sampleMode = () => process.env.NEXT_PUBLIC_USE_SAMPLE_PARCELS === "1";

const sorted = (rows: ParcelRow[]) =>
  [...rows].sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));

async function readRaw(): Promise<ParcelRow[] | null> {
  if (hasBlob()) {
    const { blobs } = await list({ prefix: JSON_PREFIX });
    const latest = blobs.sort((x, y) => y.pathname.localeCompare(x.pathname))[0];
    if (!latest) return null;
    const res = await fetch(latest.url); // immutable URL, safe to cache
    if (!res.ok) throw new Error(`Could not read listings (${res.status})`);
    return (await res.json()) as ParcelRow[];
  }
  try {
    return JSON.parse(await readFile(DEV_FILE, "utf8")) as ParcelRow[];
  } catch {
    return null;
  }
}

/** Every parcel (published or not), in display order. */
export async function listParcels(): Promise<ParcelRow[]> {
  if (sampleMode()) return sorted(SAMPLE_PARCELS);
  try {
    const stored = await readRaw();
    return sorted(stored ?? SEED_PARCELS);
  } catch (err) {
    console.error("Failed to load parcels", err);
    return sorted(SEED_PARCELS);
  }
}

export async function saveParcels(rows: ParcelRow[]): Promise<void> {
  if (!isStorageWritable()) {
    throw new Error("Storage is not connected. Add a Vercel Blob store to the project (see the README).");
  }
  const json = JSON.stringify(sorted(rows));
  if (hasBlob()) {
    const name = `${JSON_PREFIX}${String(Date.now()).padStart(15, "0")}.json`;
    await put(name, json, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      cacheControlMaxAge: 31536000,
    });
    try {
      const { blobs } = await list({ prefix: JSON_PREFIX });
      const old = blobs.filter((b) => b.pathname !== name).map((b) => b.url);
      if (old.length) await del(old);
    } catch (err) {
      console.error("Old listing versions not cleaned up", err);
    }
    return;
  }
  await mkdir(path.dirname(DEV_FILE), { recursive: true });
  await writeFile(DEV_FILE, json);
}

/** Stores an uploaded photo and returns the URL/path to save on the parcel. */
export async function savePhoto(file: File, parcelId: string): Promise<string> {
  const ext = (file.name.split(".").pop() || "webp").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "webp";
  const name = `${parcelId.replace(/[^a-zA-Z0-9-]/g, "")}-${randomUUID()}.${ext}`;
  if (hasBlob()) {
    const blob = await put(`parcel-photos/${name}`, file, {
      access: "public",
      contentType: file.type || "image/webp",
      addRandomSuffix: false,
      cacheControlMaxAge: 31536000,
    });
    return blob.url;
  }
  if (process.env.NODE_ENV === "production") throw new Error("Storage is not connected.");
  await mkdir(DEV_UPLOADS, { recursive: true });
  await writeFile(path.join(DEV_UPLOADS, name), Buffer.from(await file.arrayBuffer()));
  return `/dev-uploads/${name}`;
}

/** Best-effort removal of uploaded photos (bundled /listings/* images are never touched). */
export async function deletePhotos(urls: string[]): Promise<void> {
  const blobs = urls.filter((u) => /^https:\/\/[^/]+\.blob\.vercel-storage\.com\//.test(u));
  try {
    if (hasBlob() && blobs.length) await del(blobs);
    for (const u of urls.filter((x) => x.startsWith("/dev-uploads/"))) {
      await unlink(path.join(DEV_UPLOADS, path.basename(u))).catch(() => {});
    }
  } catch (err) {
    console.error("Photo cleanup failed", err);
  }
}
