import { streamObject } from "../_lib.js";
// Public media: product covers and preview videos only (keys start with "pub/").
export async function onRequestGet({ request, env, params }) {
  const key = [].concat(params.path || []).join("/");
  if (!key.startsWith("pub/")) return new Response("Not found", { status: 404 });
  return streamObject(env, key, request, { "cache-control": "public, max-age=3600" });
}
