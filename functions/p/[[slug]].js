// /p/<id>/ serves the generic product page; app.js reads the id from the URL.
export async function onRequestGet({ request, env }) {
  const res = await env.ASSETS.fetch(new Request(new URL("/p/", request.url), { headers: request.headers }));
  return new Response(res.body, { status: res.status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
}
