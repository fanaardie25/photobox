import { getPhoto } from "@/lib/photo-store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const dataUrl = getPhoto(id);

  if (!dataUrl) {
    return Response.json(
      { error: "Foto tidak ditemukan atau sudah expired." },
      { status: 404 }
    );
  }

  // Convert data URL to binary response
  const base64 = dataUrl.split(",")[1];
  const mimeMatch = dataUrl.match(/data:(image\/\w+);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/png";
  const buffer = Buffer.from(base64, "base64");

  return new Response(buffer, {
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `inline; filename="photobox-${id}.png"`,
      "Cache-Control": "no-store",
    },
  });
}
