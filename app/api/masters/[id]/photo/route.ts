import { withErrorHandling } from "@/shared/utils/route-handler.util";
import { getMasterPhoto, getMasterProfile } from "@/entities/master";
import { avatarSvg } from "@/shared/utils/avatar.util";

export const GET = withErrorHandling(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const photo = await getMasterPhoto(id);
  if (photo) {
    return new Response(new Uint8Array(photo.data), {
      headers: { "Content-Type": photo.mime, "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" },
    });
  }
  const master = await getMasterProfile(id);
  return new Response(avatarSvg(master?.name ?? "?"), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" },
  });
});
