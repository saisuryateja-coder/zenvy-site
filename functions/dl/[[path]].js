import { ensureSchema, streamObject } from "../_lib.js";
// /dl/<product>/<fileIndex>[?t=<trial token>]
// Free products: anyone. Paid plugins: only with a valid, unexpired trial token for that product.
export async function onRequestGet({ request, env, params }) {
  await ensureSchema(env);
  const [id, idx] = [].concat(params.path || []);
  const p = await env.DB.prepare("SELECT * FROM products WHERE id=? AND status='live'").bind(id).first();
  if (!p) return new Response("Not found", { status: 404 });
  const files = JSON.parse(p.files || "[]");
  const f = files[Number(idx)];
  if (!f) return new Response("Not found", { status: 404 });
  if (!p.free) {
    const t = new URL(request.url).searchParams.get("t") || "";
    const tr = t ? await env.DB.prepare("SELECT * FROM trials WHERE token=? AND product=?").bind(t, id).first() : null;
    if (!tr || tr.ends < Date.now()) return new Response("Your trial has ended or the link is not valid.", { status: 403 });
  }
  return streamObject(env, f.key, request, {
    "content-disposition": `attachment; filename="${String(f.name).replace(/[^\w.\- ]/g, "_")}"`,
    "cache-control": "private, no-store",
  });
}
