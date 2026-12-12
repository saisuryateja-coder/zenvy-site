// Licence checks used by the BinSync plugin. Trial keys live in our database; purchase keys are checked with Dodo.
import { json, DAY } from "./_lib.js";
import { ip, allow, hit, sign, noteUse, isBlocked } from "./_guard.js";

const TRIAL_DEVICES = 2;
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);
const dodoBase = (env) => (env.DODO_API_BASE || "https://live.dodopayments.com").replace(/\/+$/, "");

const LIVE = "https://live.dodopayments.com", TEST = "https://test.dodopayments.com";
async function dodoAt(base, path, body) {
  const r = await fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  let data = null;
  try { data = await r.json(); } catch (e) {}
  return { status: r.status, data, base };
}
// Keys bought in live mode exist only on Dodo's live server and test keys only on the test server.
// Try the configured server first; if it doesn't know the key, try the other one, so a leftover
// test setting can never lock out real customers.
async function dodoAny(env, path, body) {
  const first = dodoBase(env), second = first === LIVE ? TEST : LIVE;
  const a = await dodoAt(first, path, body);
  if (a.status !== 404) return a;
  const b = await dodoAt(second, path, body);
  return b.status === 404 ? a : b;
}
const baseOf = (act, env) => (act && act.kind === "paid:test" ? TEST : act && act.kind === "paid:live" ? LIVE : dodoBase(env));
const dodo = (env, path, body, act) => dodoAt(baseOf(act, env), path, body);
async function findTrial(env, key) {
  let t = await env.DB.prepare("SELECT * FROM trials WHERE token=?").bind(key).first();
  if (!t) t = await env.DB.prepare("SELECT * FROM trials WHERE token=?").bind(key.toUpperCase()).first();
  return t;
}
// Compares the whole string every time, so timing does not hint at how much of a guess was right.
function isOwnerKey(env, key) {
  const want = String(env.ADMIN_KEY || "").trim();
  if (want.length < 24 || key.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ key.charCodeAt(i);
  return diff === 0;
}
const trialOut = (t) => ({ ok: true, type: "trial", ends: t.ends, daysLeft: Math.max(0, Math.ceil((t.ends - Date.now()) / DAY)) });

export async function licenseRoute(action, request, env) {
  const body = await request.json().catch(() => ({}));
  const key = clip(body.key, 120).trim();
  const device = clip(body.device, 80).trim();
  const name = clip(body.name || "Computer", 80);
  if (!key || !device) return json({ ok: false, error: "missing" }, 400);
  if (!["activate", "check", "deactivate"].includes(action)) return json({ error: "Not found" }, 404);
  const nonce = clip(body.nonce, 64).trim();
  if (env.REQUIRE_SIGNED === "1" && nonce.length < 16) return json({ ok: false, error: "update_required" }, 426);
  const who = ip(request);
  // Slow down guessing and hammering: 60 calls per 10 minutes per address, and 12 failed attempts per 10 minutes.
  if (!(await allow(env, "lic:" + who, 60, 600e3)) || !(await allow(env, "licfail:" + who, 12, 600e3, false))) return json({ ok: false, error: "rate_limited" }, 429);
  const fail = async (error, status = 200, extra = {}) => { if (error === "invalid_key" || error === "inactive") await hit(env, "licfail:" + who); return json({ ok: false, error, ...extra }, status); };
  const okOut = async (k, type, ends, extra = {}) => {
    const sig = nonce.length >= 16 ? await sign(env, { key: k, device, type, ends, nonce }) : null;
    return json({ ok: true, type, ...(ends ? { ends, daysLeft: Math.max(0, Math.ceil((ends - Date.now()) / DAY)) } : {}), ...extra, ...(sig || {}) });
  };

  // ----- owner key: a private key for testing, set as the ADMIN_KEY secret in Cloudflare (never in code) -----
  if (isOwnerKey(env, key)) {
    if (action === "deactivate") return json({ ok: true });
    return okOut(key, "paid", 0, { customer: "Owner" });
  }

  const trial = /^TRIAL-/i.test(key) || (!key.includes("-") && key.length === 48) ? await findTrial(env, key) : null;

  // ----- trial keys -----
  if (!trial && /^TRIAL-/i.test(key)) return fail("invalid_key");
  if (trial) {
    const act = await env.DB.prepare("SELECT * FROM activations WHERE key=? AND device=?").bind(trial.token, device).first();
    if (action === "deactivate") {
      await env.DB.prepare("DELETE FROM activations WHERE key=? AND device=?").bind(trial.token, device).run();
      return json({ ok: true });
    }
    if (await isBlocked(env, trial.token)) return json({ ok: false, error: "inactive" });
    if (trial.ends < Date.now()) return json({ ok: false, error: "trial_ended", ends: trial.ends });
    if (!act) {
      if (action === "check") return json({ ok: false, error: "not_activated" });
      // One free trial per computer, whatever email it was requested with.
      const used = await env.DB.prepare("SELECT key FROM trial_devices WHERE device=?").bind(device).first();
      if (used && used.key !== trial.token) return json({ ok: false, error: "trial_used" });
      const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM activations WHERE key=?").bind(trial.token).first()).n;
      if (n >= TRIAL_DEVICES) return json({ ok: false, error: "limit_reached" });
      await env.DB.prepare("INSERT OR IGNORE INTO trial_devices (device,key,at) VALUES (?,?,?)").bind(device, trial.token, Date.now()).run();
      await env.DB.prepare("INSERT INTO activations (key,device,name,instance,kind,at) VALUES (?,?,?,?,?,?)").bind(trial.token, device, name, "", "trial", Date.now()).run();
    }
    if (await noteUse(env, trial.token, device, request, "trial")) return json({ ok: false, error: "inactive" });
    return okOut(trial.token, "trial", trial.ends);
  }

  // ----- purchase keys (Dodo) -----
  const act = await env.DB.prepare("SELECT * FROM activations WHERE key=? AND device=?").bind(key, device).first();
  try {
    if (action === "deactivate") {
      if (act && act.instance) await dodo(env, "/licenses/deactivate", { license_key: key, license_key_instance_id: act.instance }, act);
      await env.DB.prepare("DELETE FROM activations WHERE key=? AND device=?").bind(key, device).run();
      return json({ ok: true });
    }
    if (act) {
      const v = await dodo(env, "/licenses/validate", { license_key: key, license_key_instance_id: act.instance }, act);
      if (v.status === 200 && v.data && v.data.valid) { await noteUse(env, key, device, request, "paid"); return okOut(key, "paid", 0); }
      if (v.status >= 500) return json({ ok: false, error: "unavailable" }, 502);
      await env.DB.prepare("DELETE FROM activations WHERE key=? AND device=?").bind(key, device).run();
      return json({ ok: false, error: "invalid_key" });
    }
    if (action === "check") return json({ ok: false, error: "not_activated" });
    const a = await dodoAny(env, "/licenses/activate", { license_key: key, name: name });
    if (a.status === 201 || a.status === 200) {
      const id = a.data && a.data.id ? String(a.data.id) : "";
      await env.DB.prepare("INSERT OR REPLACE INTO activations (key,device,name,instance,kind,at) VALUES (?,?,?,?,?,?)").bind(key, device, name, id, a.base === TEST ? "paid:test" : "paid:live", Date.now()).run();
      await noteUse(env, key, device, request, "paid");
      return okOut(key, "paid", 0, { customer: a.data && a.data.customer ? clip(a.data.customer.name, 60) : "" });
    }
    if (a.status === 404) return fail("invalid_key");
    if (a.status === 422) return json({ ok: false, error: "limit_reached" });
    if (a.status === 403) return json({ ok: false, error: "inactive" });
    return json({ ok: false, error: "unavailable" }, 502);
  } catch (e) {
    return json({ ok: false, error: "unavailable" }, 502);
  }
}
