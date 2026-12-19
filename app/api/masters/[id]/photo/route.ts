import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { withErrorHandling } from "@/shared/utils/route-handler.util";
import { getMasterPhoto, getMasterProfile } from "@/entities/master";
import { stockPortraitPath } from "@/shared/utils/portrait.util";

function etagFor(parts: (string | Uint8Array)[]) {
  const hash = createHash("sha1");
  for (const part of parts) hash.update(part);
  return `"${hash.digest("hex").slice(0, 20)}"`;
}

// Always revalidate: a changed photo shows up immediately, an unchanged one costs a 304.
const revalidateHeaders = { "Cache-Control": "public, max-age=0, must-revalidate", "X-Content-Type-Options": "nosniff" };

export const GET = withErrorHandling(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const photo = await getMasterPhoto(id);
  if (photo) {
    const etag = etagFor([photo.mime, photo.data]);
    if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { ETag: etag, ...revalidateHeaders } });
    return new Response(new Uint8Array(photo.data), { headers: { "Content-Type": photo.mime, ETag: etag, ...revalidateHeaders } });
  }
  const master = await getMasterProfile(id);
  // No uploaded photo: serve a gender-matched stock portrait (read from /public, so it also works behind the CDN-less runtime).
  const file = await readFile(path.join(process.cwd(), "public", stockPortraitPath(id, master?.name ?? "")));
  const etag = etagFor(["stock", file]);
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { ETag: etag, ...revalidateHeaders } });
  return new Response(new Uint8Array(file), { headers: { "Content-Type": "image/jpeg", ETag: etag, ...revalidateHeaders } });
});
