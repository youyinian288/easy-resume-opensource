// Pure TypeScript ZIP reader/writer (zero external dependencies).
// Supports creating valid UTF-8 ZIP archives (STORE) and reading STORE + DEFLATE ZIPs
// in both browser (DecompressionStream) and Node.js runtimes.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipInputEntry {
  name: string;
  data: Uint8Array | string;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder("utf-8", { fatal: false });

export function createZipBytes(entries: ZipInputEntry[]): Uint8Array {
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBytes = textEncoder.encode(entry.name.replace(/^\/+/, ""));
    const dataBytes =
      typeof entry.data === "string"
        ? textEncoder.encode(entry.data)
        : entry.data;
    const checksum = crc32(dataBytes);
    const size = dataBytes.length;

    // Local file header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // STORE method
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, dataBytes);

    // Central directory header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralChunks.reduce((sum, c) => sum + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let cursor = 0;
  for (const chunk of localChunks) {
    output.set(chunk, cursor);
    cursor += chunk.length;
  }
  for (const chunk of centralChunks) {
    output.set(chunk, cursor);
    cursor += chunk.length;
  }
  output.set(eocd, cursor);
  return output;
}

const MAX_ZIP_ENTRIES = 500;
const MAX_ENTRY_UNCOMPRESSED_BYTES = 20 * 1024 * 1024;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;

async function inflateRaw(
  compressed: Uint8Array,
  maxBytes: number = MAX_ENTRY_UNCOMPRESSED_BYTES
): Promise<Uint8Array> {
  if (typeof DecompressionStream !== "undefined") {
    const stream = new DecompressionStream("deflate-raw");
    const reader = stream.readable.getReader();
    const writer = stream.writable.getWriter();
    let limitExceeded = false;

    const readPromise = (async () => {
      const chunks: Uint8Array[] = [];
      let totalLength = 0;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value) {
            totalLength += value.byteLength;
            if (totalLength > maxBytes) {
              limitExceeded = true;
              await reader.cancel();
              throw new Error("ZIP entry exceeds maximum decompressed size");
            }
            chunks.push(value);
          }
        }
      } finally {
        reader.releaseLock();
      }

      const merged = new Uint8Array(totalLength);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return merged;
    })();

    const writePromise = (async () => {
      try {
        await writer.write(new Uint8Array(compressed));
        await writer.close();
      } catch (error) {
        if (!limitExceeded) {
          throw error;
        }
      } finally {
        writer.releaseLock();
      }
    })();

    const [, output] = await Promise.all([writePromise, readPromise]);
    return output;
  }

  const zlib = await import("node:zlib");
  return new Uint8Array(zlib.inflateRawSync(compressed, { maxOutputLength: maxBytes }));
}

export async function readZipEntries(
  buffer: ArrayBuffer | Uint8Array
): Promise<Map<string, Uint8Array>> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.length < 22) {
    throw new Error("Invalid ZIP archive: file too small");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // Locate End of Central Directory (EOCD)
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error("Invalid ZIP archive: EOCD signature not found");
  }

  const entryCount = view.getUint16(eocdOffset + 10, true);
  if (entryCount > MAX_ZIP_ENTRIES) {
    throw new Error(`Invalid ZIP archive: entry count exceeds limit (${MAX_ZIP_ENTRIES})`);
  }
  const cdSize = view.getUint32(eocdOffset + 12, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  if (cdOffset > eocdOffset || cdOffset + cdSize > eocdOffset) {
    throw new Error("Invalid ZIP archive: central directory out of bounds");
  }

  const files = new Map<string, Uint8Array>();
  let totalUncompressedBytes = 0;

  for (let i = 0; i < entryCount; i += 1) {
    if (cdOffset + 46 > eocdOffset) {
      throw new Error("Invalid ZIP archive: truncated central directory entry");
    }
    if (view.getUint32(cdOffset, true) !== 0x02014b50) {
      throw new Error("Invalid ZIP archive: invalid central directory signature");
    }
    const method = view.getUint16(cdOffset + 10, true);
    const expectedCrc = view.getUint32(cdOffset + 16, true);
    const compressedSize = view.getUint32(cdOffset + 20, true);
    const uncompressedSize = view.getUint32(cdOffset + 24, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localOffset = view.getUint32(cdOffset + 42, true);

    const nextCdOffset = cdOffset + 46 + nameLen + extraLen + commentLen;
    if (cdOffset + 46 + nameLen > bytes.length || nextCdOffset > eocdOffset) {
      throw new Error("Invalid ZIP archive: central directory entry exceeds bounds");
    }

    const name = textDecoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
    cdOffset = nextCdOffset;

    if (name.endsWith("/")) continue;

    if (localOffset + 30 > bytes.length) {
      throw new Error("Invalid ZIP archive: local file header out of bounds");
    }
    if (view.getUint32(localOffset, true) !== 0x04034b50) {
      throw new Error("Invalid ZIP archive: invalid local file header signature");
    }

    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    if (dataStart > bytes.length || dataStart + compressedSize > bytes.length) {
      throw new Error("Invalid ZIP archive: entry data out of bounds");
    }

    const remainingTotalBudget = MAX_TOTAL_UNCOMPRESSED_BYTES - totalUncompressedBytes;
    const entryBudget = Math.min(MAX_ENTRY_UNCOMPRESSED_BYTES, remainingTotalBudget);
    if (uncompressedSize > entryBudget) {
      throw new Error("ZIP archive exceeds maximum decompressed size");
    }

    const rawSlice = bytes.subarray(dataStart, dataStart + compressedSize);

    if (method === 0) {
      if (rawSlice.byteLength > entryBudget) {
        throw new Error("ZIP archive exceeds maximum decompressed size");
      }
      const extracted = rawSlice.slice();
      if (extracted.byteLength !== uncompressedSize) {
        throw new Error(`Invalid ZIP archive: size mismatch for ${name}`);
      }
      if (crc32(extracted) !== expectedCrc) {
        throw new Error(`Invalid ZIP archive: CRC-32 checksum mismatch for ${name}`);
      }
      totalUncompressedBytes += extracted.byteLength;
      files.set(name, extracted);
    } else if (method === 8) {
      const inflated = await inflateRaw(rawSlice, entryBudget);
      if (inflated.byteLength !== uncompressedSize) {
        throw new Error(`Invalid ZIP archive: size mismatch for ${name}`);
      }
      if (crc32(inflated) !== expectedCrc) {
        throw new Error(`Invalid ZIP archive: CRC-32 checksum mismatch for ${name}`);
      }
      totalUncompressedBytes += inflated.byteLength;
      files.set(name, inflated);
    }
  }

  return files;
}

export function decodeUtf8(bytes: Uint8Array): string {
  return textDecoder.decode(bytes);
}
