import { NextResponse } from "next/server";

import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/constants";
import { assertCloudinaryConfigured, cloudinary } from "@/lib/cloudinary";
import { rateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, jsonError, requestIdentity } from "@/lib/security";
import { requireAdmin } from "@/server/authz";
import { localStoreEnabled } from "@/server/local-store";
import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

type CloudinaryUploadResult = {
  secure_url: string;
  public_id: string;
};

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  try {
    assertSameOrigin(request);
    const limited = await rateLimit(requestIdentity(request, "upload"), { limit: 20, windowMs: 60_000 });
    if (!limited.success) return jsonError("Too many uploads. Please wait.", 429);

    const formData = await request.formData();
    const file = formData.get("file");
    const type = formData.get("type");

    if (!(file instanceof File)) return jsonError("Image file is required.");
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return jsonError("Only JPEG, PNG, WebP, and AVIF images are allowed.");
    if (file.size > MAX_UPLOAD_BYTES) return jsonError("Image must be 5MB or smaller.");

    const buffer = Buffer.from(await file.arrayBuffer());

    if (localStoreEnabled() && !process.env.CLOUDINARY_CLOUD_NAME) {
      const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${extension}`;
      const uploadDir = path.join(process.cwd(), ".local-data", "uploads");
      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(path.join(uploadDir, fileName), buffer);
      return NextResponse.json({ url: `/api/uploads/${fileName}`, publicId: fileName });
    }

    assertCloudinaryConfigured();
    const folder = process.env.CLOUDINARY_UPLOAD_FOLDER ?? "wallmax-wallpapers";
    const upload = await new Promise<CloudinaryUploadResult>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
          tags: ["wallmax", String(type ?? "wallpaper")],
          transformation: [{ quality: "auto", fetch_format: "auto" }]
        },
        (error, result) => {
          if (error || !result) reject(error ?? new Error("Upload failed."));
          else resolve({ secure_url: result.secure_url, public_id: result.public_id });
        }
      );
      stream.end(buffer);
    });

    return NextResponse.json({ url: upload.secure_url, publicId: upload.public_id });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to upload image.", 400);
  }
}
