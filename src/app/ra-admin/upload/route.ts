import { getAdminEmail } from "@/lib/auth";
import { savePhoto } from "@/lib/store";

const MAX_BYTES = 4 * 1024 * 1024; // Vercel functions accept ~4.5 MB bodies; the admin resizes first.

export async function POST(request: Request) {
  if (!(await getAdminEmail())) return Response.json({ error: "Not authorized" }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  const parcelId = String(form.get("parcelId") ?? "parcel");
  if (!(file instanceof File) || !file.type.startsWith("image/")) {
    return Response.json({ error: "Choose an image file." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return Response.json({ error: "That photo is too large (max 4 MB)." }, { status: 413 });
  try {
    return Response.json({ url: await savePhoto(file, parcelId) });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "Upload failed." }, { status: 500 });
  }
}
