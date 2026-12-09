import { ensureSchema, streamObject } from "../_lib.js";
// /dl/<product>/<fileIndex>[?t=<trial token>]
// Free products: anyone. Paid plugins: a valid trial token, or a buyer token from /api/buyer (30 minutes).
export async function onRequestGet({ request, env, params }) {
  await ensureSchema(env);
  const [id, idx] = [].concat(params.path || []);
  const p = await env.DB.prepare("SELECT * FROM products WHERE id=? AND status='live'").bind(id).first();
  if (!p) return new Response("Not found", { status: 404 });
  const files = JSON.parse(p.files || "[]");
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
