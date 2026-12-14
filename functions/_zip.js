// Streams a ZIP (stored, no compression) of in-memory text files and R2 objects, without holding files in memory.
const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crcUpd = (c, b) => { for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return c; };
const enc = new TextEncoder();
function hdr(size) { const b = new Uint8Array(size); return [b, new DataView(b.buffer)]; }
// entries: [{ name, text } | { name, key }]
export function zipStream(env, entries) {
  const { readable, writable } = new TransformStream();
  (async () => {
    const w = writable.getWriter();
    let off = 0; const cd = [];
    const put = async (b) => { await w.write(b); off += b.length; };
    const now = new Date(), dt = ((now.getFullYear() - 1980) << 25) | ((now.getMonth() + 1) << 21) | (now.getDate() << 16) | (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    try {
      for (const e of entries) {
        const name = enc.encode(e.name), start = off;
        const [l, lv] = hdr(30);
        lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0808, true); lv.setUint16(8, 0, true);
        lv.setUint32(10, dt, true); lv.setUint16(26, name.length, true);
        await put(l); await put(name);
        let crc = 0xffffffff, size = 0;
        if (e.text != null) { const b = enc.encode(e.text); crc = crcUpd(crc, b); size = b.length; await put(b); }
        else {
          const obj = await env.BUCKET.get(e.key); if (!obj) continue;
          const r = obj.body.getReader();
          for (;;) { const { done, value } = await r.read(); if (done) break; crc = crcUpd(crc, value); size += value.length; await put(value); }
        }
        crc = (crc ^ 0xffffffff) >>> 0;
        const [dd, dv] = hdr(16); dv.setUint32(0, 0x08074b50, true); dv.setUint32(4, crc, true); dv.setUint32(8, size, true); dv.setUint32(12, size, true); await put(dd);
        cd.push({ name, crc, size, start });
      }
      const cdStart = off;
      for (const c of cd) {
        const [h, v] = hdr(46);
        v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); v.setUint16(6, 20, true); v.setUint16(8, 0x0808, true);
        v.setUint32(12, dt, true); v.setUint32(16, c.crc, true); v.setUint32(20, c.size, true); v.setUint32(24, c.size, true);
        v.setUint16(28, c.name.length, true); v.setUint32(42, c.start, true);
        await put(h); await put(c.name);
      }
      const [e, ev] = hdr(22);
      ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, cd.length, true); ev.setUint16(10, cd.length, true);
      ev.setUint32(12, off - cdStart, true); ev.setUint32(16, cdStart, true);
      await put(e); await w.close();
    } catch (err) { try { await w.abort(err); } catch (x) {} }
  })();
  return readable;
}
