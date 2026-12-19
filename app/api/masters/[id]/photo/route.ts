import { createHash } from "node:crypto";
import { withErrorHandling } from "@/shared/utils/route-handler.util";
import { getMasterPhoto, getMasterProfile } from "@/entities/master";
import { avatarSvg } from "@/shared/utils/avatar.util";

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
  const svg = avatarSvg(master?.name ?? "?");
  const etag = etagFor([svg]);
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { ETag: etag, ...revalidateHeaders } });
  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml", ETag: etag, ...revalidateHeaders, "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" },
  });
});
