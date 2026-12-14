import { ensureSchema, streamObject } from "../_lib.js";
import { zipStream } from "../_zip.js";
// /dl/<product>/<fileIndex>[?t=<trial token>]
// Free products: anyone. Paid plugins: a valid trial token, or a buyer token from /api/buyer (30 minutes).
export async function onRequestGet({ request, env, params }) {
  await ensureSchema(env);
  const [id, idx] = [].concat(params.path || []);
  const p = await env.DB.prepare("SELECT * FROM products WHERE id=? AND status='live'").bind(id).first();
  if (!p) return new Response("Not found", { status: 404 });
  const files = JSON.parse(p.files || "[]");
  if (idx === "pack" && !p.free) {
    const bt = new URL(request.url).searchParams.get("b") || "";
    const by = bt ? await env.DB.prepare("SELECT * FROM buyer_dl WHERE token=? AND product=?").bind(bt, id).first() : null;
    if (!by || by.ends < Date.now()) return new Response("This download link has expired. Open zenvystudio.com/thanks/ and enter your licence key to get a new one.", { status: 403 });
    let extras = [];
    try { const r = await env.DB.prepare("SELECT v FROM settings WHERE k=?").bind("extras:" + id).first(); extras = r ? JSON.parse(r.v) : []; } catch (e) {}
    const safeName = (n) => String(n).replace(/[\\/:*?"<>|]/g, "_");
    const nl = "\r\n";
    const keyTxt = [p.name + " licence key", "", by.key, "", "How to activate:", "1. Install " + p.name + " (see How to install.txt).", "2. In Premiere Pro, open Window > Extensions > " + p.name + ".", "3. Paste this key and click Activate.", "", "One key works on 2 computers. To move it, open the menu in the panel and choose Deactivate this computer.", "Keep this file safe. Help: hellozenvystudios@gmail.com"].join(nl);
    const plugin = files.find((f) => /\.(ccx|zxp)$/i.test(f.name)) || files[0];
    const install = ["How to install " + p.name, "", "1. Close Premiere Pro.", "2. Double-click " + (plugin ? plugin.name : "the .ccx file") + ". Creative Cloud installs it.", "   If nothing happens, open the Creative Cloud app > Stock & Marketplace > Plugins > Manage plugins, and install it from there.", "3. Open Premiere Pro, then Window > Extensions > " + p.name + ".", "4. Paste your key from Your licence key.txt.", "", "Videos in this folder show how everything works."].join(nl);
    const entries = [];
    for (const f of files) entries.push({ name: safeName(f.name), key: f.key });
    entries.push({ name: "Your licence key.txt", text: keyTxt }, { name: "How to install.txt", text: install });
    extras.forEach((x) => entries.push({ name: safeName(x.name), key: x.key }));
    return new Response(zipStream(env, entries), { headers: { "content-type": "application/zip", "content-disposition": `attachment; filename="${safeName(p.name)} - Your Copy.zip"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
  }
  const f = files[Number(idx)];
  if (!f) return new Response("Not found", { status: 404 });
  if (!p.free) {
    const q = new URL(request.url).searchParams;
    const t = q.get("t") || "", bt = q.get("b") || "";
    const tr = t ? await env.DB.prepare("SELECT * FROM trials WHERE token=? AND product=?").bind(t, id).first() : null;
    const by = bt ? await env.DB.prepare("SELECT * FROM buyer_dl WHERE token=? AND product=?").bind(bt, id).first() : null;
    const okTrial = tr && tr.ends >= Date.now(), okBuyer = by && by.ends >= Date.now();
    if (!okTrial && !okBuyer) return new Response("This download link has expired. Open zenvystudio.com/thanks/ and enter your licence key to get a new one.", { status: 403 });
  }
  return streamObject(env, f.key, request, {
    "content-disposition": `attachment; filename="${String(f.name).replace(/[^\w.\- ]/g, "_")}"`,
    "cache-control": "private, no-store",
  });
}
