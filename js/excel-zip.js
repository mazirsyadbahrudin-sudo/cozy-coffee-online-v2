/* ============================================================
   COZY COFFEE — Minimal Offline ZIP Helper for .xlsx Files
   - Writer: ZIP store (method 0), UTF-8 filenames, valid CRC-32
   - Reader: Supports stored (0) and deflate-raw (8) via browser
             native DecompressionStream API (zero dependencies)
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8');

  // Compute standard CRC-32 checksum table once
  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let val = i;
    for (let b = 0; b < 8; b++) {
      val = (val & 1) ? (0xEDB88320 ^ (val >>> 1)) : (val >>> 1);
    }
    CRC_TABLE[i] = val >>> 0;
  }

  function crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  // Convert JS Date to DOS date/time fields
  function dosDateTime(date) {
    const d = date || new Date();
    const dosTime = ((d.getHours() & 0x1F) << 11) | ((d.getMinutes() & 0x3F) << 5) | ((d.getSeconds() >> 1) & 0x1F);
    const dosDate = (((d.getFullYear() - 1980) & 0x7F) << 9) | (((d.getMonth() + 1) & 0x0F) << 5) | (d.getDate() & 0x1F);
    return { dosTime, dosDate };
  }

  // Build an uncompressed .zip Blob from array of { name: string, data: string | Uint8Array }
  function buildZipBlob(files, mimeType) {
    const localParts = [];
    const centralParts = [];
    const { dosTime, dosDate } = dosDateTime(new Date());
    let offset = 0;

    for (const file of files) {
      const nameBytes = encoder.encode(file.name);
      const bodyBytes = (file.data instanceof Uint8Array) ? file.data : encoder.encode(String(file.data));
      const crc = crc32(bodyBytes);
      const size = bodyBytes.length;

      // Local file header (30 bytes + filename)
      const localHdr = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHdr.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);           // version needed
      lv.setUint16(6, 0x0800, true);       // UTF-8 flag
      lv.setUint16(8, 0, true);            // method: store
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);        // compressed size
      lv.setUint32(22, size, true);        // uncompressed size
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);           // extra len
      localHdr.set(nameBytes, 30);

      localParts.push(localHdr, bodyBytes);

      // Central directory header (46 bytes + filename)
      const cdHdr = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cdHdr.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);           // version made by
      cv.setUint16(6, 20, true);           // version needed
      cv.setUint16(8, 0x0800, true);       // UTF-8 flag
      cv.setUint16(10, 0, true);           // method: store
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);           // extra len
      cv.setUint16(32, 0, true);           // comment len
      cv.setUint16(34, 0, true);           // disk start
      cv.setUint16(36, 0, true);           // internal attr
      cv.setUint32(38, 0, true);           // external attr
      cv.setUint32(42, offset, true);      // local header offset
      cdHdr.set(nameBytes, 46);

      centralParts.push(cdHdr);
      offset += localHdr.length + bodyBytes.length;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], {
      type: mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  }

  // Decompress deflate-raw bytes using native browser DecompressionStream
  async function inflateRaw(compressedBytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser ini tidak mendukung dekompresi file .xlsx terkompresi. Gunakan Chrome/Edge versi terbaru.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([compressedBytes]).stream().pipeThrough(ds);
    const buffer = await new Response(stream).arrayBuffer();
    return new Uint8Array(buffer);
  }

  // Read all entries from a .zip / .xlsx ArrayBuffer -> Map<entryName, string>
  async function readZipEntries(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // Locate End of Central Directory (EOCD) signature backwards
    let eocdPos = -1;
    const minPos = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos === -1) {
      throw new Error('File bukan format Excel (.xlsx) yang valid.');
    }

    const totalEntries = view.getUint16(eocdPos + 10, true);
    const cdOffset = view.getUint32(eocdPos + 16, true);
    const entries = new Map();

    let ptr = cdOffset;
    for (let i = 0; i < totalEntries; i++) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      const method = view.getUint16(ptr + 10, true);
      const compSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localOffset = view.getUint32(ptr + 42, true);
      const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;

      // Read local header to find exact data start
      if (view.getUint32(localOffset, true) !== 0x04034b50) continue;
      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const rawSlice = bytes.subarray(dataStart, dataStart + compSize);

      if (method === 0) {
        entries.set(name, decoder.decode(rawSlice));
      } else if (method === 8) {
        const inflated = await inflateRaw(rawSlice);
        entries.set(name, decoder.decode(inflated));
      }
    }
    return entries;
  }

  CC.Zip = { buildZipBlob, readZipEntries };
})(window.CC);
