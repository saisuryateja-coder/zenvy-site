// Abuse guards for licence and trial endpoints: rate limits, email clean-up, sharing detection, signed tokens.
import { DAY } from "./_lib.js";

export const ip = (request) => request.headers.get("CF-Connecting-IP") || "0.0.0.0";
export const country = (request) => (request.cf && request.cf.country) || "";

// Allows `max` hits per `windowMs` for a bucket. Counts the hit when allowed.
export async function allow(env, bucket, max, windowMs, count = true) {
  const now = Date.now();
  const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM rl WHERE b=? AND at>?").bind(bucket, now - windowMs).first()).n;
  if (n >= max) return false;
  if (count) await env.DB.prepare("INSERT INTO rl (b,at) VALUES (?,?)").bind(bucket, now).run();
  if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM rl WHERE at<?").bind(now - 2 * DAY).run();
  return true;
}
export async function hit(env, bucket) { await env.DB.prepare("INSERT INTO rl (b,at) VALUES (?,?)").bind(bucket, Date.now()).run(); }

const DISPOSABLE = new Set(("mailinator.com guerrillamail.com guerrillamail.net guerrillamail.org sharklasers.com grr.la 10minutemail.com 10minutemail.net tempmail.com temp-mail.org temp-mail.io " +
  "tempmail.net tempmailo.com throwawaymail.com yopmail.com yopmail.net yopmail.fr trashmail.com trashmail.net getnada.com nada.email maildrop.cc mailnesia.com dispostable.com fakeinbox.com " +
  "mintemail.com moakt.com mohmal.com emailondeck.com burnermail.io spamgourmet.com mytemp.email tempinbox.com discard.email dropmail.me anonaddy.me harakirimail.com mailcatch.com " +
  "inboxkitten.com guerrillamailblock.com spam4.me emltmp.com tmpmail.org tmpmail.net tmail.ws fexpost.com minuteinbox.com crazymailing.com 1secmail.com 1secmail.org 1secmail.net " +
  "tempr.email vomoto.com luxusmail.org mail.tm mail7.io rhyta.com dayrep.com einrot.com jourrapide.com teleworm.us armyspy.com cuvox.de fleckens.hu gustr.com superrito.com").split(/\s+/));

// Gmail ignores dots and +tags, so a+1@gmail.com, a.b@gmail.com and ab@gmail.com are one person.
export function cleanEmail(raw) {
  const e = String(raw || "").trim().toLowerCase();
  const at = e.lastIndexOf("@");
  if (at < 1) return { email: e, domain: "" };
  let local = e.slice(0, at), domain = e.slice(at + 1);
  if (domain === "googlemail.com") domain = "gmail.com";
  local = local.split("+")[0];
  if (domain === "gmail.com") local = local.replace(/\./g, "");
  return { email: local + "@" + domain, domain };
}
export const isDisposable = (domain) => DISPOSABLE.has(domain) || [...DISPOSABLE].some((d) => domain.endsWith("." + d));

// ----- signed licence tokens (Ed25519). The plugin only trusts replies carrying a valid signature. -----
const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64e = (u8) => { let s = ""; for (const b of u8) s += String.fromCharCode(b); return btoa(s); };
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
export const keyTag = async (key) => (await sha("bs1|" + String(key).trim().toUpperCase())).slice(0, 24);
export const TOKEN_LIFE = 3 * DAY;

export async function sign(env, { key, device, type, ends, nonce }) {
  if (!env.LICENSE_SIGN_KEY) return null;
  const now = Date.now();
  let exp = now + TOKEN_LIFE;
  if (type === "trial" && ends) exp = Math.min(exp, ends);
  const tok = JSON.stringify({ v: 1, k: await keyTag(key), d: device, t: type, e: ends || 0, n: nonce, i: now, x: exp });
  const pk = await crypto.subtle.importKey("pkcs8", b64d(env.LICENSE_SIGN_KEY), { name: "Ed25519" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("Ed25519", pk, new TextEncoder().encode(tok));
  return { tok, sig: b64e(new Uint8Array(sig)) };
}

// Remember who used a key. If one key shows up all over the place, flag it (trial keys are blocked, paid keys are only flagged).
export async function noteUse(env, key, device, request, kind) {
  const now = Date.now(), a = ip(request), cc = country(request);
  const last = await env.DB.prepare("SELECT at FROM seen WHERE key=? AND device=? AND ip=? AND at>?").bind(key, device, a, now - 6 * 3600e3).first();
  if (!last) await env.DB.prepare("INSERT INTO seen (key,device,ip,cc,at) VALUES (?,?,?,?,?)").bind(key, device, a, cc, now).run();
  const r = await env.DB.prepare("SELECT COUNT(DISTINCT ip) AS ips, COUNT(DISTINCT cc) AS ccs, COUNT(DISTINCT device) AS devs FROM seen WHERE key=? AND at>?").bind(key, now - DAY).first();
  const limits = kind === "trial" ? { ips: 4, ccs: 2, devs: 3 } : { ips: 10, ccs: 3, devs: 4 };
  if (r.ips > limits.ips || r.ccs > limits.ccs || r.devs > limits.devs) {
    await env.DB.prepare("INSERT OR REPLACE INTO flags (key,kind,reason,at,blocked) VALUES (?,?,?,?,?)").bind(key, kind, `${r.ips} IPs, ${r.ccs} countries, ${r.devs} devices in 24h`, now, kind === "trial" ? 1 : 0).run();
    return kind === "trial";
  }
  return false;
}
export async function isBlocked(env, key) {
  const f = await env.DB.prepare("SELECT blocked FROM flags WHERE key=?").bind(key).first();
  return !!(f && f.blocked);
}
