// Shared helpers for Zenvy Studio functions.
export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...extra } });

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, tagline TEXT DEFAULT '', descr TEXT DEFAULT '', features TEXT DEFAULT '[]', compat TEXT DEFAULT '', licence TEXT DEFAULT '', free INTEGER DEFAULT 0, usd REAL DEFAULT 0, inr REAL DEFAULT 0, status TEXT DEFAULT 'draft', cover TEXT DEFAULT '', video TEXT DEFAULT '', files TEXT DEFAULT '[]', buy_url TEXT DEFAULT '', sort INTEGER DEFAULT 0, created INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS trials (token TEXT PRIMARY KEY, email TEXT NOT NULL, product TEXT NOT NULL, started INTEGER NOT NULL, ends INTEGER NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS trials_one ON trials(email, product)`,
  `CREATE TABLE IF NOT EXISTS waitlist (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, product TEXT NOT NULL, at INTEGER NOT NULL, UNIQUE(email, product))`,
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS activations (key TEXT NOT NULL, device TEXT NOT NULL, name TEXT DEFAULT '', instance TEXT DEFAULT '', kind TEXT DEFAULT 'trial', at INTEGER NOT NULL, PRIMARY KEY (key, device))`,

  `CREATE TABLE IF NOT EXISTS rl (b TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS rl_b ON rl(b, at)`,
  `CREATE TABLE IF NOT EXISTS seen (key TEXT NOT NULL, device TEXT NOT NULL, ip TEXT NOT NULL, cc TEXT DEFAULT '', at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS seen_k ON seen(key, at)`,
  `CREATE TABLE IF NOT EXISTS flags (key TEXT PRIMARY KEY, kind TEXT, reason TEXT, at INTEGER, blocked INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS buyer_dl (token TEXT PRIMARY KEY, key TEXT NOT NULL, product TEXT NOT NULL, ends INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS trial_devices (device TEXT PRIMARY KEY, key TEXT NOT NULL, at INTEGER NOT NULL)`,
];
let ready = null;
export function ensureSchema(env) {
  if (!ready) {
    ready = (async () => {
      await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM products").first();
      if (!n.n) {
        await env.DB.prepare(
          "INSERT INTO products (id,name,type,tagline,descr,features,compat,licence,free,usd,inr,status,sort,created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
        ).bind("binsync", "BinSync", "Plugin",
          "Your disk folders and your Premiere bins, always in sync.",
          "Keeps your Premiere Pro bins in step with the folders on your disk, so your project always matches your files. Drop a file in a folder and it shows up in the bin.",
          JSON.stringify(["Folder to bin, automatically", "Asks before it moves anything", "Built for real projects", "Native Premiere Pro panel"]),
          "Premiere Pro 25.6 or later", "One key, 2 computers", 0, 15, 499, "live", 1, Date.now()).run();
      }
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

export const isIndia = (request) => ((request.cf && request.cf.country) || "") === "IN";
export const priceFor = (p, india) => (p.free ? 0 : india ? p.inr : p.usd);
export const priceText = (p, india) => (p.free ? "Free" : india ? "₹" + trim(p.inr) : "$" + trim(p.usd));
const trim = (n) => String(Number(n)).replace(/\.0+$/, "");

// Dodo checkout links send the buyer back to our thanks page, which starts the download.
export function withReturn(url, id) {
  if (!url || !/^https:\/\/([a-z0-9-]+\.)*dodopayments\.com\//i.test(url) || /[?&]redirect_url=/.test(url)) return url;
  return url + (url.includes("?") ? "&" : "?") + "redirect_url=" + encodeURIComponent("https://zenvystudio.com/thanks/?p=" + id);
}
export function publicProduct(r, india) {
  const files = JSON.parse(r.files || "[]");
  const cover = r.cover ? "/media/" + r.cover : "";
  const video = r.video ? "/media/" + r.video : "";
  return {
    id: r.id, name: r.name, type: r.type, tagline: r.tagline, desc: r.descr,
    features: JSON.parse(r.features || "[]"), compat: r.compat, licence: r.licence,
    free: !!r.free, price: priceText(r, india), cover, video,
    plugin: r.type === "Plugin",
    hasFile: files.length > 0,
    buyable: !r.free && !!r.buy_url,
    buyUrl: !r.free ? withReturn(r.buy_url || "", r.id) : "",
    files: r.free ? files.map((f, i) => ({ name: f.name, size: f.size, url: `/dl/${r.id}/${i}` })) : [],
  };
}
export function adminProduct(r) {
  return {
    id: r.id, name: r.name, type: r.type, tagline: r.tagline, desc: r.descr,
    features: JSON.parse(r.features || "[]"), compat: r.compat, licence: r.licence,
    free: !!r.free, usd: r.usd, inr: r.inr, status: r.status, cover: r.cover, video: r.video,
    files: JSON.parse(r.files || "[]"), buyUrl: r.buy_url, sort: r.sort,
  };
}

const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
const dec = (s) => new TextDecoder().decode(b64u(s));
let jwks = null;
// Returns the admin's email if the request carries a valid Cloudflare Access token, otherwise null.
export async function adminEmail(request, env) {
  try {
    const tok = request.headers.get("Cf-Access-Jwt-Assertion");
    const team = env.ACCESS_TEAM_DOMAIN, aud = env.ACCESS_AUD, allow = (env.ADMIN_EMAILS || "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
    if (!tok || !team || !aud || !allow.length) return null;
    const [h, p, s] = tok.split(".");
    const head = JSON.parse(dec(h)), pay = JSON.parse(dec(p));
    if (head.alg !== "RS256") return null;
    const certsUrl = env.ACCESS_CERTS_URL || `https://${team}/cdn-cgi/access/certs`;
    if (!jwks || Date.now() - jwks.at > 3600e3) jwks = { at: Date.now(), keys: (await (await fetch(certsUrl)).json()).keys };
    const jwk = jwks.keys.find((k) => k.kid === head.kid);
    if (!jwk) { jwks = null; return null; }
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(s), new TextEncoder().encode(h + "." + p));
    if (!ok) return null;
    const now = Date.now() / 1000;
    if (!pay.exp || pay.exp < now || (pay.nbf && pay.nbf > now + 60)) return null;
    if (pay.iss !== `https://${team}`) return null;
    const auds = Array.isArray(pay.aud) ? pay.aud : [pay.aud];
    if (!auds.includes(aud)) return null;
    const email = String(pay.email || "").toLowerCase();
    return allow.includes(email) ? email : null;
  } catch (e) { return null; }
}

export const emailOk = (e) => typeof e === "string" && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
export const slugify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
export const randHex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
export const DAY = 86400000;

// Stream an R2 object (supports Range requests so videos can seek).
export async function streamObject(env, key, request, extraHeaders = {}) {
  const range = request.headers.get("range");
  const obj = await env.BUCKET.get(key, range ? { range: request.headers } : undefined);
  if (!obj) return new Response("Not found", { status: 404 });
  const h = new Headers(extraHeaders);
  obj.writeHttpMetadata(h);
  h.set("etag", obj.httpEtag);
  h.set("accept-ranges", "bytes");
  h.set("x-content-type-options", "nosniff");
  let status = 200;
  if (obj.range && range) {
    const { offset = 0, length = obj.size - offset } = obj.range;
    h.set("content-range", `bytes ${offset}-${offset + length - 1}/${obj.size}`);
    h.set("content-length", String(length));
    status = 206;
  } else h.set("content-length", String(obj.size));
  return new Response(obj.body, { status, headers: h });
}
