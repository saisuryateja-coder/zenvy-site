import { licenseRoute } from "../_license.js";
import { ip as ipOf, allow, hit, cleanEmail, isDisposable } from "../_guard.js";
import { json, ensureSchema, isIndia, publicProduct, adminProduct, priceText, adminEmail, emailOk, slugify, randHex, DAY } from "../_lib.js";

const TYPES = ["Plugin", "Presets", "MOGRT", "Project file"];
const MAX_UPLOAD = 95 * 1024 * 1024; // Cloudflare request body limit is 100 MB
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);


const soldMap = async (env) => { const m = {}; try { const { results } = await env.DB.prepare("SELECT k,v FROM settings WHERE k LIKE 'sold:%' OR k LIKE 'rating:%' OR k LIKE 'loop:%'").all(); for (const r of results) { if (r.k.startsWith("sold:")) m[r.k.slice(5)] = Number(r.v) || 0; else if (r.k.startsWith("loop:")) m[r.k] = r.v; else { try { m[r.k] = JSON.parse(r.v); } catch (e) {} } } } catch (e) {} return m; };
const withSold = (o, m, r) => { if (!r.free && m[r.id] > 0) o.sold = m[r.id]; const rt = m["rating:" + r.id]; if (rt && rt.r > 0 && rt.n > 0) { o.rating = rt.r; o.reviews = rt.n; } const lp = m["loop:" + r.id]; if (lp && lp.startsWith("pub/")) o.loop = "/media/" + lp; return o; };
export async function onRequest({ request, env, params }) {
  const route = [].concat(params.route || []);
  const method = request.method;
  try {
    if (!env.DB || !env.BUCKET) return json({ error: "Storage is not connected yet. See the deploy guide, step 'Connect storage'." }, 503);
    await ensureSchema(env);
    const india = isIndia(request);
    const [a, b, c] = route;

    // ---------- public ----------
    if (a === "price" && method === "GET") {
      const r = await env.DB.prepare("SELECT * FROM products WHERE status='live' ORDER BY sort LIMIT 1").first();
      return json({ price: r ? priceText(r, india) : "" });
    }
    if (a === "settings" && method === "GET") {
      const r = await env.DB.prepare("SELECT v FROM settings WHERE k='discord'").first();
      return json({ discord: r ? r.v : "" });
    }
    if (a === "products" && !b && method === "GET") {
      const { results } = await env.DB.prepare("SELECT * FROM products WHERE status='live' ORDER BY sort, created").all();
      const sm = await soldMap(env);
      return json({ products: results.map((r) => withSold(publicProduct(r, india), sm, r)) });
    }
    if (a === "products" && b && method === "GET") {
      const r = await env.DB.prepare("SELECT * FROM products WHERE id=? AND status='live'").bind(b).first();
      return r ? json({ product: withSold(publicProduct(r, india), await soldMap(env), r) }) : json({ error: "Not found" }, 404);
    }
    if (a === "trial" && !b && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const typed = clip(body.email, 254).trim().toLowerCase();
      if (!emailOk(typed)) return json({ error: "Enter a valid email address." }, 400);
      const ce = cleanEmail(typed), email = ce.email;
      if (isDisposable(ce.domain)) return json({ error: "Please use a real email address, not a temporary one." }, 400);
      const p = await env.DB.prepare("SELECT * FROM products WHERE id=? AND status='live' AND type='Plugin' AND free=0").bind(clip(body.product, 60)).first();
      if (!p) return json({ error: "That product has no free trial." }, 404);
      const files = JSON.parse(p.files || "[]");
      if (!files.length) return json({ error: "The trial download is not ready yet. Please check back soon." }, 409);
      let t = await env.DB.prepare("SELECT * FROM trials WHERE (email=? OR email=?) AND product=?").bind(email, typed, p.id).first();
      // One free trial per email per product. A repeat request gets no new key and no download.
      if (t) return json({ used: true, ends: t.ends, active: t.ends > Date.now() });
      {
        // New trials: at most 3 per address per day, so nobody can mass-produce them.
        if (!(await allow(env, "trial:" + ipOf(request), 3, 86400e3))) return json({ error: "Too many trial requests from your network today. Try again tomorrow." }, 429);
        const now = Date.now();
        t = { token: "TRIAL-" + randHex(10).toUpperCase(), email, product: p.id, started: now, ends: now + 7 * DAY };
        await env.DB.prepare("INSERT INTO trials (token,email,product,started,ends) VALUES (?,?,?,?,?)").bind(t.token, t.email, t.product, t.started, t.ends).run();
      }
      return json({ token: t.token, ends: t.ends, active: t.ends > Date.now(), files: files.map((f, i) => ({ name: f.name, url: `/dl/${p.id}/${i}?t=${t.token}` })) });
    }

    // Buyers straight from checkout: find the licence key for this payment and unlock the zip. No pasting.
    if (a === "buyer" && b === "auto" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const pid = clip(body.payment_id, 80).trim();
      const who = ipOf(request);
      if (!(await allow(env, "buyerauto:" + who, 40, 600e3))) return json({ error: "Too many tries. Wait a few minutes and try again." }, 429);
      if (!/^pay_[A-Za-z0-9_-]{6,70}$/.test(pid)) return json({ error: "That payment link isn't valid." }, 400);
      if (!env.DODO_API_KEY) return json({ manual: true, error: "Paste the licence key from your purchase email to download." }, 501);
      const base = (env.DODO_API_BASE || "https://live.dodopayments.com").replace(/\/+$/, "");
      const H = { authorization: "Bearer " + env.DODO_API_KEY };
      let pay;
      try {
        const r = await fetch(base + "/payments/" + encodeURIComponent(pid), { headers: H });
        if (r.status === 404) return json({ error: "We couldn't find that payment." }, 404);
        if (!r.ok) return json({ error: "Our payment partner is busy. Try again in a minute." }, 503);
        pay = await r.json();
      } catch (e) { return json({ error: "Couldn't reach our payment partner. Try again in a minute." }, 503); }
      const st = String(pay.status || "").toLowerCase();
      if (st === "processing" || st === "requires_capture" || st === "requires_confirmation") return json({ pending: true }, 202);
      if (st !== "succeeded") return json({ error: "This payment wasn't completed." }, 402);
      const at = Date.parse(pay.created_at || "") || Date.now();
      if (Date.now() - at > 60 * 86400e3) return json({ manual: true, error: "This download link has expired. Paste the licence key from your purchase email." }, 410);
      // the key is created a few seconds after payment
      let lk = null;
      try {
        const since = new Date(at - 10 * 60e3).toISOString();
        for (let page = 0; page < 5 && !lk; page++) {
          const r = await fetch(base + "/license_keys?page_size=100&page_number=" + page + "&created_at_gte=" + encodeURIComponent(since), { headers: H });
          if (!r.ok) break;
          const d = await r.json().catch(() => ({}));
          const items = d.items || [];
          lk = items.find((x) => x.payment_id === pid && x.key) || null;
          if (items.length < 100) break;
        }
      } catch (e) {}
      if (!lk) return json({ pending: true }, 202);
      const live = (await env.DB.prepare("SELECT * FROM products WHERE status='live' AND type='Plugin' AND free=0").all()).results.filter((x) => JSON.parse(x.files || "[]").length);
      const p = live.find((x) => x.id === clip(body.product, 60)) || (live.length === 1 ? live[0] : null) || live[0];
      if (!p) return json({ error: "Email hellozenvystudios@gmail.com and we'll send your download." }, 404);
      const tok = "B" + randHex(16);
      await env.DB.prepare("INSERT INTO buyer_dl (token,key,product,ends) VALUES (?,?,?,?)").bind(tok, lk.key, p.id, Date.now() + 30 * 60000).run();
      return json({ product: p.name, key: lk.key, pack: `/dl/${p.id}/pack?b=${tok}` });
    }
    // Buyers: a valid Dodo licence key unlocks the plugin download for 30 minutes.
    if (a === "buyer" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const key = clip(body.key, 120).trim();
      const who = ipOf(request);
      if (!(await allow(env, "buyer:" + who, 20, 600e3)) || !(await allow(env, "buyerfail:" + who, 10, 600e3, false))) return json({ error: "Too many tries. Wait a few minutes and try again." }, 429);
      if (!key) return json({ error: "Paste your licence key." }, 400);
      if (/^TRIAL-/i.test(key)) return json({ error: "That is a free trial key. Use the licence key from your purchase email." }, 400);
      const live = (await env.DB.prepare("SELECT * FROM products WHERE status='live' AND type='Plugin' AND free=0").all()).results.filter((p) => JSON.parse(p.files || "[]").length);
      const p = live.find((x) => x.id === clip(body.product, 60)) || (live.length === 1 ? live[0] : null);
      if (!p) return json({ error: "Tell us which plugin you bought: email hellozenvystudios@gmail.com." }, 404);
      let ok = false;
      try {
        const conf = (env.DODO_API_BASE || "https://live.dodopayments.com").replace(/\/+$/, "");
        for (const base of [conf, conf.includes("test.") ? "https://live.dodopayments.com" : "https://test.dodopayments.com"]) {
          const r = await fetch(base + "/licenses/validate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ license_key: key }) });
          const d = await r.json().catch(() => null);
          if (r.status >= 500) return json({ error: "Our payment partner is busy. Try again in a minute." }, 503);
          if (r.status === 200 && d && d.valid) { ok = true; break; }
        }
      } catch (e) { return json({ error: "Couldn't check the key right now. Try again in a minute." }, 503); }
      if (!ok) { await hit(env, "buyerfail:" + who); return json({ error: "That licence key wasn't found. Copy it again from your purchase email." }, 400); }
      const tok = "B" + randHex(16);
      await env.DB.prepare("INSERT INTO buyer_dl (token,key,product,ends) VALUES (?,?,?,?)").bind(tok, key, p.id, Date.now() + 30 * 60000).run();
      const files = JSON.parse(p.files || "[]");
      return json({ product: p.name, pack: `/dl/${p.id}/pack?b=${tok}`, files: files.map((f, i) => ({ name: f.name, url: `/dl/${p.id}/${i}?b=${tok}` })) });
    }
    if (a === "trial" && b === "status" && method === "GET") {
      const tok = new URL(request.url).searchParams.get("token") || "";
      const t = tok ? await env.DB.prepare("SELECT * FROM trials WHERE token=?").bind(tok).first() : null;
      if (!t) return json({ active: false, found: false });
      return json({ found: true, product: t.product, ends: t.ends, active: t.ends > Date.now(), daysLeft: Math.max(0, Math.ceil((t.ends - Date.now()) / DAY)) });
    }
    if (a === "waitlist" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const email = clip(body.email, 254).trim().toLowerCase();
      if (!emailOk(email)) return json({ error: "Enter a valid email address." }, 400);
      const p = await env.DB.prepare("SELECT id FROM products WHERE id=? AND status='live'").bind(clip(body.product, 60)).first();
      if (!p) return json({ error: "Not found" }, 404);
      await env.DB.prepare("INSERT OR IGNORE INTO waitlist (email,product,at) VALUES (?,?,?)").bind(email, p.id, Date.now()).run();
      return json({ ok: true });
    }

    if (a === "license" && method === "POST") return licenseRoute(b, request, env);

    // ---------- admin (Cloudflare Access + email allow-list) ----------
    if (a === "admin") {
      const me = await adminEmail(request, env);
      if (!me) return json({ error: "Not allowed" }, 403);
      if (b === "whoami") return json({ email: me });
      if (b === "products" && !c && method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM products ORDER BY sort, created").all();
        const sm = await soldMap(env);
        const ex = {}; try { const q = await env.DB.prepare("SELECT k,v FROM settings WHERE k LIKE 'extras:%'").all(); for (const r of q.results) ex[r.k.slice(7)] = JSON.parse(r.v); } catch (e) {}
        return json({ products: results.map((r) => Object.assign(adminProduct(r), { sold: sm[r.id] || 0, rating: (sm["rating:" + r.id] || {}).r || 0, reviews: (sm["rating:" + r.id] || {}).n || 0, loop: sm["loop:" + r.id] || "", extras: ex[r.id] || [] })) });
      }
      if (b === "products" && c && method === "PUT") {
        const d = await request.json().catch(() => null);
        if (!d) return json({ error: "Bad request" }, 400);
        const name = clip(d.name, 80).trim();
        if (!name) return json({ error: "Give the product a name." }, 400);
        const type = TYPES.includes(d.type) ? d.type : "Presets";
        const free = d.free ? 1 : 0, usd = Number(d.usd) || 0, inr = Number(d.inr) || 0;
        if (!free && !(usd > 0 && inr > 0)) return json({ error: "Enter both prices, USD and INR." }, 400);
        const buyUrl = clip(d.buyUrl, 500).trim();
        if (buyUrl && !/^https:\/\//.test(buyUrl)) return json({ error: "The checkout link must start with https://" }, 400);
        const status = d.status === "live" ? "live" : "draft";
        const features = (Array.isArray(d.features) ? d.features : []).map((x) => clip(x, 120).trim()).filter(Boolean).slice(0, 12);
        const okKey = (k, pre) => (typeof k === "string" && k.startsWith(pre) ? k : "");
        const files = (Array.isArray(d.files) ? d.files : []).filter((f) => f && okKey(f.key, "files/")).slice(0, 10).map((f) => ({ key: f.key, name: clip(f.name, 120), size: Number(f.size) || 0 }));
        let id = clip(c, 60);
        const existing = await env.DB.prepare("SELECT * FROM products WHERE id=?").bind(id).first();
        if (!existing) {
          id = slugify(name) || "p" + Date.now();
          let base = id, n = 2;
          while (await env.DB.prepare("SELECT 1 FROM products WHERE id=?").bind(id).first()) id = base + "-" + n++;
        }
        const sort = existing ? existing.sort : ((await env.DB.prepare("SELECT MAX(sort) AS m FROM products").first()).m || 0) + 1;
        await env.DB.prepare(
          "INSERT INTO products (id,name,type,tagline,descr,features,compat,licence,free,usd,inr,status,cover,video,files,buy_url,sort,created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) " +
          "ON CONFLICT(id) DO UPDATE SET name=excluded.name,type=excluded.type,tagline=excluded.tagline,descr=excluded.descr,features=excluded.features,compat=excluded.compat,licence=excluded.licence,free=excluded.free,usd=excluded.usd,inr=excluded.inr,status=excluded.status,cover=excluded.cover,video=excluded.video,files=excluded.files,buy_url=excluded.buy_url"
        ).bind(id, name, type, clip(d.tagline, 160), clip(d.desc, 2000), JSON.stringify(features), clip(d.compat, 120), clip(d.licence, 120), free, usd, inr, status,
          okKey(d.cover, "pub/"), okKey(d.video, "pub/"), JSON.stringify(files), buyUrl, sort, existing ? existing.created : Date.now()).run();
        const sold = Math.max(0, Math.min(10000000, Math.floor(Number(d.sold) || 0)));
        await env.DB.prepare("INSERT INTO settings (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind("sold:" + id, String(sold)).run();
        const rating = Math.max(0, Math.min(5, Math.round((Number(d.rating) || 0) * 10) / 10)), reviews = Math.max(0, Math.min(10000000, Math.floor(Number(d.reviews) || 0)));
        await env.DB.prepare("INSERT INTO settings (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind("rating:" + id, JSON.stringify({ r: rating, n: reviews })).run();
        const loop = typeof d.loop === "string" && /^pub\/[a-f0-9]{24}\.[A-Za-z0-9]{1,8}$/.test(d.loop) ? d.loop : "";
        await env.DB.prepare("INSERT INTO settings (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind("loop:" + id, loop).run();
        const extras = (Array.isArray(d.extras) ? d.extras : []).filter((f) => f && okKey(f.key, "extras/")).slice(0, 10).map((f) => ({ key: f.key, name: clip(f.name, 120), size: Number(f.size) || 0 }));
        await env.DB.prepare("INSERT INTO settings (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind("extras:" + id, JSON.stringify(extras)).run();
        return json({ ok: true, id });
      }
      if (b === "products" && c && method === "DELETE") {
        await env.DB.prepare("DELETE FROM products WHERE id=?").bind(c).run();
        return json({ ok: true });
      }
      if (b === "status" && c && method === "POST") {
        const d = await request.json().catch(() => ({}));
        await env.DB.prepare("UPDATE products SET status=? WHERE id=?").bind(d.status === "live" ? "live" : "draft", c).run();
        return json({ ok: true });
      }
      if (b === "flags" && method === "GET") {
        const f = await env.DB.prepare("SELECT key,kind,reason,at,blocked FROM flags ORDER BY at DESC LIMIT 200").all();
        return json({ flags: f.results });
      }
      if (b === "flags" && c && method === "DELETE") {
        await env.DB.prepare("DELETE FROM flags WHERE key=?").bind(decodeURIComponent(c)).run();
        await env.DB.prepare("DELETE FROM seen WHERE key=?").bind(decodeURIComponent(c)).run();
        return json({ ok: true });
      }
      if (b === "leads" && method === "GET") {
        const t = await env.DB.prepare("SELECT email,product,started,ends FROM trials ORDER BY started DESC LIMIT 500").all();
        const w = await env.DB.prepare("SELECT email,product,at FROM waitlist ORDER BY at DESC LIMIT 500").all();
        return json({ trials: t.results, waitlist: w.results });
      }
      if (b === "settings" && method === "PUT") {
        const d = await request.json().catch(() => ({}));
        const v = clip(d.discord, 300).trim();
        if (v && !/^https:\/\//.test(v)) return json({ error: "The link must start with https://" }, 400);
        await env.DB.prepare("INSERT INTO settings (k,v) VALUES ('discord',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(v).run();
        return json({ ok: true });
      }
      // Big buyer extras (videos): R2 multipart upload in 50 MB parts.
      if (b === "mpu" && method === "POST") {
        const u = new URL(request.url), step = u.searchParams.get("step");
        if (step === "start") {
          const name = clip(u.searchParams.get("name") || "file", 120).replace(/[^\w.\- ]/g, "_");
          const ext = (name.match(/\.[A-Za-z0-9]{1,8}$/) || [""])[0];
          const key = "extras/" + randHex(12) + ext;
          const up = await env.BUCKET.createMultipartUpload(key, { httpMetadata: { contentType: "application/octet-stream" } });
          return json({ key, uploadId: up.uploadId, name });
        }
        const key = u.searchParams.get("key") || "", uploadId = u.searchParams.get("uploadId") || "";
        if (!key.startsWith("extras/") || !uploadId) return json({ error: "Bad upload" }, 400);
        const up = env.BUCKET.resumeMultipartUpload(key, uploadId);
        if (step === "part") {
          const n = Number(u.searchParams.get("n"));
          if (!(n >= 1 && n <= 200)) return json({ error: "Bad part" }, 400);
          const part = await up.uploadPart(n, request.body);
          return json({ partNumber: part.partNumber, etag: part.etag });
        }
        if (step === "done") {
          const d = await request.json().catch(() => ({}));
          await up.complete(Array.isArray(d.parts) ? d.parts : []);
          return json({ ok: true });
        }
        return json({ error: "Bad step" }, 400);
      }
      if (b === "upload" && method === "POST") {
        const u = new URL(request.url);
        const kind = u.searchParams.get("kind");
        const name = clip(u.searchParams.get("name") || "file", 120).replace(/[^\w.\- ]/g, "_");
        const type = request.headers.get("content-type") || "application/octet-stream";
        const len = Number(request.headers.get("content-length") || 0);
        if (!["cover", "video", "loop", "file"].includes(kind)) return json({ error: "Bad kind" }, 400);
        if (len > MAX_UPLOAD) return json({ error: "That file is over 95 MB. Compress it or split it." }, 413);
        if (kind === "cover" && !type.startsWith("image/")) return json({ error: "The cover must be an image." }, 400);
        if ((kind === "video" || kind === "loop") && !type.startsWith("video/")) return json({ error: "The preview must be a video." }, 400);
        const ext = (name.match(/\.[A-Za-z0-9]{1,8}$/) || [""])[0];
        const key = (kind === "file" ? "files/" : "pub/") + randHex(12) + ext;
        await env.BUCKET.put(key, request.body, { httpMetadata: { contentType: kind === "file" ? "application/octet-stream" : type } });
        return json({ key, name, size: len });
      }
      return json({ error: "Not found" }, 404);
    }
    return json({ error: "Not found" }, 404);
  } catch (e) {
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
