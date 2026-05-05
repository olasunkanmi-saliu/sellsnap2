import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import sharp from "sharp";
import { createId } from "@paralleldrive/cuid2";

import { requireSession } from "@/lib/auth";
import { logger } from "@/lib/utils/logger";

export async function POST(request: Request): Promise<NextResponse> {
  const session = await requireSession();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ ok: false, error: "No file provided" }, { status: 400 });
    }

    // Validate MIME type — server-side per security.md §5
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { ok: false, error: "Only JPEG, PNG, and WebP images are allowed" },
        { status: 400 },
      );
    }

    // Validate size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, error: "Image must be smaller than 5MB" },
        { status: 400 },
      );
    }

    // Re-encode through sharp — strips EXIF, neutralizes malicious payloads
    const buffer = Buffer.from(await file.arrayBuffer());
    const processed = await sharp(buffer)
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();

    // Store with random UUID filename — never user-provided filename
    const filename = `${createId()}.webp`;

    // Mock upload if using dummy token
    if (process.env.BLOB_READ_WRITE_TOKEN?.includes("mock")) {
      const fs = await import("fs/promises");
      const path = await import("path");
      const filePath = path.join(process.cwd(), "public", "uploads", filename);
      await fs.writeFile(filePath, processed);
      
      const host = request.headers.get("host") || "localhost:3000";
      const protocol = host.includes("localhost") || host.includes("127.0.0.1") || host.startsWith("10.") || host.startsWith("192.") ? "http" : "https";
      const baseUrl = `${protocol}://${host}`;
      
      return NextResponse.json(
        { ok: true, data: { url: `${baseUrl}/uploads/${filename}` } },
        { status: 201 },
      );
    }

    const blob = await put(`products/${filename}`, processed, {
      access: "public",
      contentType: "image/webp",
    });

    return NextResponse.json({ ok: true, data: { url: blob.url } }, { status: 201 });
  } catch (err) {
    logger.error("uploads.failed", { error: String(err) });
    return NextResponse.json({ ok: false, error: "Upload failed" }, { status: 500 });
  }
}
