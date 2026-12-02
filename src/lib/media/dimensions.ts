/**
 * Extracts width and height dimensions directly from image binary headers
 * (PNG, JPEG, WEBP, GIF) in pure Node without native binaries.
 */
export function extractImageDimensions(
  buffer: Buffer,
  mimeType?: string
): { width: number | null; height: number | null } {
  try {
    if (!buffer || buffer.length < 16) return { width: null, height: null };

    // PNG: IHDR chunk starts at byte 16 (width: 4 bytes BE, height: 4 bytes BE)
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer.length >= 24
    ) {
      return {
        width: buffer.readUInt32BE(16),
        height: buffer.readUInt32BE(20),
      };
    }

    // GIF: Logical screen descriptor at offset 6..9 (LE)
    if (buffer.subarray(0, 3).toString("ascii") === "GIF" && buffer.length >= 10) {
      return {
        width: buffer.readUInt16LE(6),
        height: buffer.readUInt16LE(8),
      };
    }

    // WEBP: RIFF....WEBP followed by VP8 , VP8L, or VP8X
    if (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP" &&
      buffer.length >= 30
    ) {
      const chunk = buffer.subarray(12, 16).toString("ascii");
      if (chunk === "VP8X") {
        const w = 1 + buffer.readUIntLE(24, 3);
        const h = 1 + buffer.readUIntLE(27, 3);
        return { width: w, height: h };
      }
      if (chunk === "VP8 ") {
        const w = buffer.readUInt16LE(26) & 0x3fff;
        const h = buffer.readUInt16LE(28) & 0x3fff;
        return { width: w, height: h };
      }
      if (chunk === "VP8L") {
        const bits = buffer.readUInt32LE(21);
        const w = (bits & 0x3fff) + 1;
        const h = ((bits >> 14) & 0x3fff) + 1;
        return { width: w, height: h };
      }
    }

    // JPEG: Scan SOF0..SOF2 markers (0xFF 0xC0..0xC2)
    if (buffer[0] === 0xff && buffer[1] === 0xd8) {
      let offset = 2;
      while (offset + 8 < buffer.length) {
        if (buffer[offset] !== 0xff) break;
        const marker = buffer[offset + 1]!;
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          const height = buffer.readUInt16BE(offset + 5);
          const width = buffer.readUInt16BE(offset + 7);
          return { width, height };
        }
        const segmentLength = buffer.readUInt16BE(offset + 2);
        if (segmentLength < 2) break;
        offset += 2 + segmentLength;
      }
    }

    // Avoid unused warning if mimeType passed for future extensions
    void mimeType;
    return { width: null, height: null };
  } catch {
    return { width: null, height: null };
  }
}
