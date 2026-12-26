// The text files in a .zip (PQ-67): an iPhone always saves a WhatsApp chat as one. The browser's own decompression, no package.

const TEXT = /(^|\/)(?!\.|__MACOSX)[^/]+\.(txt|vtt|srt|csv|tsv|eml|md)$/i;

export const isZip = (bytes: Uint8Array): boolean => bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4;

/** Unpacks no more than `most` bytes: a small file can hold a very large one. */
async function inflate(packed: Uint8Array<ArrayBuffer>, most: number): Promise<Uint8Array | null> {
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.length;
    if (size > most) {
      await reader.cancel();
      return null;
    }
    parts.push(next.value);
  }
  const whole = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  return whole;
}

/** Each text file with its bytes, or null in their place when it is larger than `most`. Throws when the file is damaged. */
export async function textsIn(bytes: Uint8Array<ArrayBuffer>, most: number): Promise<{ name: string; bytes: Uint8Array | null }[]> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // The list of files stands at the end: it is found from its closing mark, which a comment of up to 65,535 bytes may follow.
  let end = bytes.length - 22;
  while (end >= 0 && end >= bytes.length - 65_557 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) throw new Error("zip-no-list");
  const found: { name: string; bytes: Uint8Array | null }[] = [];
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error("zip-damaged-list");
    const [method, packed, nameSize, extra, comment, start] = [view.getUint16(at + 10, true), view.getUint32(at + 20, true), view.getUint16(at + 28, true), view.getUint16(at + 30, true), view.getUint16(at + 32, true), view.getUint32(at + 42, true)];
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameSize));
    at += 46 + nameSize + extra + comment;
    if (!TEXT.test(name)) continue;
    if (view.getUint32(start, true) !== 0x04034b50 || (method !== 0 && method !== 8)) throw new Error("zip-not-unpacked");
    const from = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
    const data = bytes.slice(from, from + packed);
    found.push({ name: name.split("/").at(-1)!, bytes: method === 0 ? (data.length > most ? null : data) : await inflate(data, most) });
  }
  return found;
}
