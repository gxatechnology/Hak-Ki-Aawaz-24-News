import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

export const ALLOWED_MEDIA_MIMES = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
  ["video/mp4", ".mp4"],
  ["application/pdf", ".pdf"],
]);

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function sanitizeStorageKey(key: string): string {
  const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (
    !normalized ||
    normalized.includes("..") ||
    normalized.includes("\0") ||
    !/^[a-zA-Z0-9._/-]+$/.test(normalized)
  ) {
    throw new Error("Invalid storage key");
  }
  return normalized;
}

export function validateUploadBuffer(
  buffer: Buffer,
  mimeType: string
): { valid: boolean; reason?: string } {
  if (!ALLOWED_MEDIA_MIMES.has(mimeType)) {
    return { valid: false, reason: `Unsupported MIME type: ${mimeType}` };
  }
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    return { valid: false, reason: "File size exceeds 10MB limit or is empty" };
  }
  // Magic byte verification for common binary image formats
  if (mimeType === "image/png") {
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
    if (!buffer.subarray(0, 4).equals(pngSig)) {
      return { valid: false, reason: "Invalid PNG magic bytes" };
    }
  } else if (mimeType === "image/jpeg") {
    if (buffer[0] !== 0xff || buffer[1] !== 0xd8) {
      return { valid: false, reason: "Invalid JPEG magic bytes" };
    }
  } else if (mimeType === "image/webp") {
    const riff = buffer.subarray(0, 4).toString("ascii");
    const webp = buffer.subarray(8, 12).toString("ascii");
    if (riff !== "RIFF" || webp !== "WEBP") {
      return { valid: false, reason: "Invalid WEBP magic bytes" };
    }
  } else if (mimeType === "application/pdf") {
    if (buffer.subarray(0, 4).toString("ascii") !== "%PDF") {
      return { valid: false, reason: "Invalid PDF magic bytes" };
    }
  }
  return { valid: true };
}

export interface StorageDriver {
  put(key: string, buffer: Buffer, mimeType: string): Promise<{ storageKey: string; publicUrl: string; sha256: string }>;
  get(key: string): Promise<{ buffer: Buffer; mimeType: string } | null>;
  remove(key: string): Promise<void>;
}

function guessMimeFromExt(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".svg":
      return "image/svg+xml";
    case ".gif":
      return "image/gif";
    case ".mp4":
      return "video/mp4";
    case ".ico":
      return "image/x-icon";
    case ".pdf":
      return "application/pdf";
    default:
      return "application/octet-stream";
  }
}

class LocalStorageDriver implements StorageDriver {
  private baseDir: string;
  private phase1MediaDir: string;

  constructor() {
    this.baseDir = path.resolve(
      process.cwd(),
      process.env.LOCAL_STORAGE_DIR || ".storage/media"
    );
    this.phase1MediaDir = path.resolve(process.cwd(), "media");
  }

  async put(key: string, buffer: Buffer) {
    const safeKey = sanitizeStorageKey(key);
    const fullPath = path.resolve(this.baseDir, safeKey);
    if (!fullPath.startsWith(this.baseDir)) {
      throw new Error("Path traversal blocked");
    }
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);
    const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
    return {
      storageKey: safeKey,
      publicUrl: `/api/media/${safeKey}`,
      sha256,
    };
  }

  async get(key: string) {
    const safeKey = sanitizeStorageKey(key);
    const candidates = [
      path.resolve(this.baseDir, safeKey),
      path.resolve(this.phase1MediaDir, safeKey),
    ];
    for (const candidate of candidates) {
      const allowedRoot = candidate.startsWith(this.baseDir) || candidate.startsWith(this.phase1MediaDir);
      if (!allowedRoot) continue;
      try {
        const buf = await fs.readFile(candidate);
        return { buffer: buf, mimeType: guessMimeFromExt(candidate) };
      } catch {
        continue;
      }
    }
    return null;
  }

  async remove(key: string) {
    const safeKey = sanitizeStorageKey(key);
    const fullPath = path.resolve(this.baseDir, safeKey);
    if (!fullPath.startsWith(this.baseDir)) return;
    await fs.rm(fullPath, { force: true });
  }
}

class S3StorageDriver implements StorageDriver {
  private client: S3Client;
  private bucket: string;
  private publicBaseUrl: string;

  constructor() {
    this.bucket = process.env.S3_BUCKET || "";
    this.publicBaseUrl = (process.env.S3_PUBLIC_BASE_URL || "").replace(/\/$/, "");
    this.client = new S3Client({
      region: process.env.S3_REGION || "ap-south-1",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: Boolean(process.env.S3_ENDPOINT),
      credentials:
        process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
          ? {
              accessKeyId: process.env.S3_ACCESS_KEY_ID,
              secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
            }
          : undefined,
    });
  }

  async put(key: string, buffer: Buffer, mimeType: string) {
    const safeKey = sanitizeStorageKey(key);
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
        Body: buffer,
        ContentType: mimeType,
      })
    );
    const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
    return {
      storageKey: safeKey,
      publicUrl: this.publicBaseUrl ? `${this.publicBaseUrl}/${safeKey}` : `/api/media/${safeKey}`,
      sha256,
    };
  }

  async get(key: string) {
    const safeKey = sanitizeStorageKey(key);
    try {
      const res = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: safeKey })
      );
      if (!res.Body) return null;
      const bytes = await res.Body.transformToByteArray();
      return {
        buffer: Buffer.from(bytes),
        mimeType: res.ContentType || guessMimeFromExt(safeKey),
      };
    } catch {
      return null;
    }
  }

  async remove(key: string) {
    const safeKey = sanitizeStorageKey(key);
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: safeKey })
    );
  }
}

let cachedDriver: StorageDriver | null = null;

export function getStorageDriver(): StorageDriver {
  if (cachedDriver) return cachedDriver;
  if (process.env.STORAGE_DRIVER === "s3" && process.env.S3_BUCKET) {
    cachedDriver = new S3StorageDriver();
  } else {
    cachedDriver = new LocalStorageDriver();
  }
  return cachedDriver;
}
