import { NextRequest, NextResponse } from "next/server";
import { getStorageDriver } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  const joined = key.join("/");
  try {
    const storage = getStorageDriver();
    const asset = await storage.get(joined);
    if (!asset) {
      return NextResponse.json({ error: "Media not found" }, { status: 404 });
    }
    const isHashed =
      joined.startsWith("uploads/") ||
      joined.startsWith("youtube_thumbnails/") ||
      joined.startsWith("certificates/");
    return new NextResponse(new Uint8Array(asset.buffer), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "Cache-Control": isHashed
          ? "public, max-age=31536000, immutable"
          : "public, max-age=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
        ...(asset.mimeType === "image/svg+xml"
          ? { "Content-Security-Policy": "default-src 'none'; sandbox" }
          : {}),
      },
    });
  } catch {
    return NextResponse.json({ error: "Invalid media key" }, { status: 400 });
  }
}
