import { listParcels } from "./store";
import type { ParcelRow } from "./parcels";

/** All published parcels, in the admin's chosen order. */
export async function getPublishedParcels(): Promise<ParcelRow[]> {
  return (await listParcels()).filter((p) => p.is_active);
}

/** One published parcel by its code (case-insensitive), or null. */
export async function getParcelByCode(code: string): Promise<ParcelRow | null> {
  const wanted = code.toLowerCase();
  return (await getPublishedParcels()).find((p) => p.code.toLowerCase() === wanted) ?? null;
}
