/** A .zip made here, its files stored or packed. `times`: the list names each file that often, as a file made to do harm does. */
export async function zip(files: { name: string; text: string }[], packed: boolean, times = 1): Promise<File> {
  const u16 = (n: number) => [n & 255, n >> 8];
  const u32 = (n: number) => [...u16(n & 0xffff), ...u16(n >>> 16)];
  const body: number[] = [];
  const list: number[] = [];
  for (const { name, text } of files) {
    const raw = new TextEncoder().encode(text);
    const data = packed ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()) : raw;
    const head = [...u16(20), ...u16(0), ...u16(packed ? 8 : 0), ...u32(0), ...u32(0), ...u32(data.length), ...u32(raw.length), ...u16(name.length), ...u16(0)];
    const at = body.length;
    body.push(0x50, 0x4b, 3, 4, ...head, ...new TextEncoder().encode(name), ...data);
    for (let i = 0; i < times; i++) list.push(0x50, 0x4b, 1, 2, ...u16(20), ...head, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(at), ...new TextEncoder().encode(name));
  }
  return new File([new Uint8Array([...body, ...list, 0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length * times), ...u16(files.length * times), ...u32(list.length), ...u32(body.length), ...u16(0)])], "WhatsApp Chat - John Smith.zip");
}
