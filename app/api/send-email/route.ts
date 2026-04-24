import { Resend } from "resend";
import { NextRequest } from "next/server";

// Force dynamic so Next.js does not attempt to prerender this route
export const dynamic = "force-dynamic";

/** Request body from the frontend */
interface SendEmailBody {
  email: string;
  imageDataUrl: string;
}

export async function POST(request: NextRequest) {
  try {
    // Validate API key exists
    if (!process.env.RESEND_API_KEY) {
      return Response.json(
        { error: "Email service belum dikonfigurasi. Tambahkan RESEND_API_KEY di .env.local" },
        { status: 500 }
      );
    }

    // Lazily create Resend client (avoids crash at build time)
    const resend = new Resend(process.env.RESEND_API_KEY);

    // Parse request body
    const body: SendEmailBody = await request.json();

    // Validate email
    if (!body.email || !body.email.includes("@")) {
      return Response.json(
        { error: "Alamat email tidak valid." },
        { status: 400 }
      );
    }

    // Validate image data
    if (!body.imageDataUrl || !body.imageDataUrl.startsWith("data:image/")) {
      return Response.json(
        { error: "Data gambar tidak valid." },
        { status: 400 }
      );
    }

    // Convert Base64 data URL to Buffer
    // Format: "data:image/png;base64,iVBORw0KGgo..."
    const base64Data = body.imageDataUrl.split(",")[1];
    if (!base64Data) {
      return Response.json(
        { error: "Format data gambar tidak valid." },
        { status: 400 }
      );
    }

    const imageBuffer = Buffer.from(base64Data, "base64");

    // Determine file extension from MIME type
    const mimeMatch = body.imageDataUrl.match(/data:image\/(\w+);/);
    const extension = mimeMatch ? mimeMatch[1] : "png";
    const filename = `photobox-${Date.now()}.${extension}`;

    // Send email via Resend
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "PhotoBox <onboarding@resend.dev>",
      to: [body.email],
      subject: "Foto kamu dari PhotoBox! 📸",
      html: `
        <div style="font-family: 'Poppins', Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #1a1a1a; font-size: 20px; margin-bottom: 8px;">
            Hai! 👋
          </h2>
          <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
            Ini dia foto kamu dari PhotoBox! Foto terlampir di email ini.
            Semoga suka ya! 😊
          </p>
          <p style="color: #999; font-size: 12px; margin-top: 32px; border-top: 1px solid #eee; padding-top: 16px;">
            Dikirim otomatis oleh <strong>PhotoBox</strong> — Digital Photo Booth
          </p>
        </div>
      `,
      attachments: [
        {
          filename,
          content: imageBuffer,
          contentType: `image/${extension}`,
        },
      ],
    });

    if (error) {
      console.error("Resend error:", error);
      return Response.json(
        { error: `Gagal mengirim email: ${error.message}` },
        { status: 500 }
      );
    }

    return Response.json(
      { success: true, messageId: data?.id },
      { status: 200 }
    );
  } catch (err) {
    console.error("Send email error:", err);
    return Response.json(
      { error: "Terjadi kesalahan server saat mengirim email." },
      { status: 500 }
    );
  }
}
