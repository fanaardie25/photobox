import { NextRequest } from "next/server";
import { storePhoto } from "@/lib/photo-store";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.imageDataUrl || !body.imageDataUrl.startsWith("data:image/")) {
      return Response.json({ error: "Data gambar tidak valid." }, { status: 400 });
    }

    // Check image size (max ~10MB base64)
    if (body.imageDataUrl.length > 15_000_000) {
      return Response.json({ error: "Ukuran gambar terlalu besar." }, { status: 413 });
    }

    const id = storePhoto(body.imageDataUrl);

    // Build the share URL
    const host = request.headers.get("host") || "localhost:3000";
    const proto = request.headers.get("x-forwarded-proto") || "http";
    const shareUrl = `${proto}://${host}/share/${id}`;

    return Response.json({
      success: true,
      id,
      shareUrl,
      expiresInMinutes: 30,
    });
  } catch (err) {
    console.error("Share API error:", err);
    return Response.json(
      { error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
