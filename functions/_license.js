// Licence checks used by the BinSync plugin. Trial keys live in our database; purchase keys are checked with Dodo.
import { json, DAY } from "./_lib.js";

const TRIAL_DEVICES = 2;
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);
const dodoBase = (env) => (env.DODO_API_BASE || "https://live.dodopayments.com").replace(/\/+$/, "");

async function dodo(env, path, body) {
  const r = await fetch(dodoBase(env) + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  let data = null;
  try { data = await r.json(); } catch (e) {}
  return { status: r.status, data };
}
async function findTrial(env, key) {
  let t = await env.DB.prepare("SELECT * FROM trials WHERE token=?").bind(key).first();
  if (!t) t = await env.DB.prepare("SELECT * FROM trials WHERE token=?").bind(key.toUpperCase()).first();
  return t;
}
const trialOut = (t) => ({ ok: true, type: "trial", ends: t.ends, daysLeft: Math.max(0, Math.ceil((t.ends - Date.now()) / DAY)) });

export async function licenseRoute(action, request, env) {
  const body = await request.json().catch(() => ({}));
  const key = clip(body.key, 120).trim();
  const device = clip(body.device, 80).trim();
  const name = clip(body.name || "Computer", 80);
  if (!key || !device) return json({ ok: false, error: "missing" }, 400);
  if (!["activate", "check", "deactivate"].includes(action)) return json({ error: "Not found" }, 404);

  const trial = /^TRIAL-/i.test(key) || (!key.includes("-") && key.length === 48) ? await findTrial(env, key) : null;

  // ----- trial keys -----
  if (trial) {
    const act = await env.DB.prepare("SELECT * FROM activations WHERE key=? AND device=?").bind(trial.token, device).first();
    if (action === "deactivate") {
      await env.DB.prepare("DELETE FROM activations WHERE key=? AND device=?").bind(trial.token, device).run();
      return json({ ok: true });
    }
    if (trial.ends < Date.now()) return json({ ok: false, error: "trial_ended", ends: trial.ends });
    if (!act) {
      if (action === "check") return json({ ok: false, error: "not_activated" });
      const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM activations WHERE key=?").bind(trial.token).first()).n;
      if (n >= TRIAL_DEVICES) return json({ ok: false, error: "limit_reached" });
      await env.DB.prepare("INSERT INTO activations (key,device,name,instance,kind,at) VALUES (?,?,?,?,?,?)").bind(trial.token, device, name, "", "trial", Date.now()).run();
    }
    return json(trialOut(trial));
  }

  // ----- purchase keys (Dodo) -----
  const act = await env.DB.prepare("SELECT * FROM activations WHERE key=? AND device=?").bind(key, device).first();
  try {
    if (action === "deactivate") {
      if (act && act.instance) await dodo(env, "/licenses/deactivate", { license_key: key, license_key_instance_id: act.instance });
      await env.DB.prepare("DELETE FROM activations WHERE key=? AND device=?").bind(key, device).run();
      return json({ ok: true });
    }
    if (act) {
      const v = await dodo(env, "/licenses/validate", { license_key: key, license_key_instance_id: act.instance });
      if (v.status === 200 && v.data && v.data.valid) return json({ ok: true, type: "paid" });
      if (v.status >= 500) return json({ ok: false, error: "unavailable" }, 502);
      await env.DB.prepare("DELETE FROM activations WHERE key=? AND device=?").bind(key, device).run();
      return json({ ok: false, error: "invalid_key" });
    }
    if (action === "check") return json({ ok: false, error: "not_activated" });
    const a = await dodo(env, "/licenses/activate", { license_key: key, name: name });
    if (a.status === 201 || a.status === 200) {
      const id = a.data && a.data.id ? String(a.data.id) : "";
      await env.DB.prepare("INSERT OR REPLACE INTO activations (key,device,name,instance,kind,at) VALUES (?,?,?,?,?,?)").bind(key, device, name, id, "paid", Date.now()).run();
      return json({ ok: true, type: "paid", customer: a.data && a.data.customer ? clip(a.data.customer.name, 60) : "" });
    }
    if (a.status === 404) return json({ ok: false, error: "invalid_key" });
    if (a.status === 422) return json({ ok: false, error: "limit_reached" });
    if (a.status === 403) return json({ ok: false, error: "inactive" });
    return json({ ok: false, error: "unavailable" }, 502);
  } catch (e) {
    return json({ ok: false, error: "unavailable" }, 502);
  }
}
