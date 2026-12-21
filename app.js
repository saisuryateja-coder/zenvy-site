/* Zenvy Studio storefront script (no dependencies). */
(function () {
  "use strict";
  function starsLine(p, cls) {
    if (!(p.rating > 0 && p.reviews > 0)) return "";
    var r = Math.max(0, Math.min(5, Number(p.rating))), pct = (r / 5 * 100).toFixed(1);
    return '<div class="stars' + (cls ? " " + cls : "") + '" title="' + r.toFixed(1) + ' out of 5"><span class="st"><span class="st0">\u2605\u2605\u2605\u2605\u2605</span><span class="st1" style="width:' + pct + '%">\u2605\u2605\u2605\u2605\u2605</span></span><b>' + r.toFixed(1) + '</b><span class="rv2">(' + Number(p.reviews).toLocaleString("en-IN") + (p.reviews == 1 ? " review" : " reviews") + ')</span></div>';
  }
  function fillSocial() {
    $$("[data-social]").forEach(function (el) { var p = byId(el.getAttribute("data-social")); el.innerHTML = p ? starsLine(p) + soldLine(p) : ""; });
  }
  function soldLine(p, cls) { return (!p.free && p.sold > 0) ? '<div class="sold' + (cls ? " " + cls : "") + '"><span class="sdot"></span>' + Number(p.sold).toLocaleString("en-IN") + " people bought last month</div>" : ""; }
  var d = document, $ = function (s, e) { return (e || d).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || d).querySelectorAll(s)); };
  var FALLBACK = window.ZV_FALLBACK || {};
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function safe(u) { return typeof u === "string" && (u.indexOf("/") === 0 && u.indexOf("//") !== 0 || u.indexOf("https://") === 0) ? u : ""; }
  var ARR = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var ARR15 = ARR.replace(/16/g, "15");
  var PLUS = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>';
  var DLI = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>';
  var CHECK = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>';

  /* ---- nav, drawer, reveal ---- */
  var nav = $("#nav"); if (nav) addEventListener("scroll", function () { nav.classList.toggle("scrolled", scrollY > 24); }, { passive: true });
  var dr = $("#drawer"), bg = $("#burger");
  if (dr && bg) {
    bg.addEventListener("click", function () { dr.classList.add("show"); });
    dr.addEventListener("click", function (e) { if (e.target === dr || e.target.tagName === "A") dr.classList.remove("show"); });
  }
  d.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (dr) dr.classList.remove("show"); closeModal(); } });
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { threshold: .1, rootMargin: "0px 0px -30px 0px" }) : null;
  function reveal() { $$(".rv:not(.in)").forEach(function (e) { if (io) io.observe(e); else e.classList.add("in"); }); }

  /* ---- panel animation ---- */
  var cnt = $("#pcnt"), act = $("#pact");
  if (cnt && act && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
    var names = [["interview_b03.mov", "Footage"], ["whoosh_12.wav", "SFX"], ["lofi_loop.mp3", "Music"], ["broll_street.mp4", "Footage"], ["riser_04.wav", "SFX"], ["outro_theme.mp3", "Music"]], i = 0, n = 248;
    setInterval(function () {
      var x = names[i++ % names.length]; n++; cnt.textContent = n; cnt.classList.add("pulse"); setTimeout(function () { cnt.classList.remove("pulse"); }, 400);
      [].forEach.call(act.children, function (r) { r.classList.add("old"); });
      var e = d.createElement("div"); e.className = "arow"; e.textContent = "+ " + x[0] + " → " + x[1]; act.insertBefore(e, act.firstChild);
      while (act.children.length > 3) act.removeChild(act.lastChild);
    }, 2200);
  }

  /* ---- toast + modal ---- */
  function toast(msg, bad) {
    var r = $("#toasts"); if (!r) { r = d.createElement("div"); r.id = "toasts"; r.setAttribute("aria-live", "polite"); d.body.appendChild(r); }
    var el = d.createElement("div"); el.className = "toast" + (bad ? " bad" : ""); el.textContent = msg; r.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("show"); }); });
    setTimeout(function () { el.classList.remove("show"); setTimeout(function () { el.remove(); }, 400); }, 3600);
  }
  var lastFocus = null;
  function openModal(inner, label) {
    lastFocus = d.activeElement;
    var root = $("#modalRoot"); if (!root) { root = d.createElement("div"); root.id = "modalRoot"; d.body.appendChild(root); }
    root.innerHTML = '<div class="ov" data-close="1"><div class="md" role="dialog" aria-modal="true" aria-label="' + esc(label) + '"><button class="mx" type="button" data-close="1" aria-label="Close">✕</button><div class="mb" id="mbody">' + inner + "</div></div></div>";
    d.body.style.overflow = "hidden";
    requestAnimationFrame(function () { var o = $(".ov"); if (o) o.classList.add("show"); var f = $(".md input[type=email]"); if (f) setTimeout(function () { f.focus(); }, 250); });
  }
  function closeModal() {
    var o = $(".ov"); if (!o) return; o.classList.remove("show");
    setTimeout(function () { var r = $("#modalRoot"); if (r) r.innerHTML = ""; d.body.style.overflow = ""; if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} }, 250);
  }
  function setModal(inner) { var m = $("#mbody"); if (m) m.innerHTML = inner; }
  d.addEventListener("click", function (e) {
    var t = e.target.closest("[data-close]"); if (t && (t.classList.contains("mx") || e.target === t)) closeModal();
    var a = e.target.closest("[data-act]"); if (!a) return;
    var p = byId(a.getAttribute("data-id"));
    var act2 = a.getAttribute("data-act");
    if (act2 === "trial" && p) trialModal(p);
    else if (act2 === "waitlist" && p) waitModal(p);
    else if (act2 === "files" && p) filesModal(p);
    else if (act2 === "close") closeModal();
  });

  /* ---- data ---- */
  var S = { products: null, api: false, discord: "" };
  function byId(id) { return (S.products || []).filter(function (p) { return p.id === id; })[0]; }
  function href(p) { return p.id === "binsync" ? "/binsync/" : "/p/" + p.id + "/"; }
  function getJSON(u) { return fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function post(u, body) { return fetch(u, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Something went wrong."); return j; }); }); }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } }

  function setDiscord(u) {
    if (!u || u.indexOf("https://") !== 0) return;
    $$("[data-discord]").forEach(function (a) { a.setAttribute("href", u); a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); });
  }
  function markSale(el) {
    var row = el.closest ? el.closest(".pricerow") : null; if (!row) return;
    var t = el.textContent || "", was = t.indexOf("\u20B9") === 0 ? row.getAttribute("data-was-inr") : row.getAttribute("data-was-usd");
    var w = row.querySelector("[data-was]"), b = row.querySelector("[data-sale]");
    if (was && was !== t) { if (w) { w.textContent = was; w.hidden = false; } if (b) b.hidden = false; row.classList.add("onsale"); }
    else { if (w) w.hidden = true; if (b) b.hidden = true; row.classList.remove("onsale"); }
  }
  function fillPrices() {
    $$("[data-price]").forEach(function (el) {
      var p = byId(el.getAttribute("data-price")); if (p) { el.textContent = p.price; markSale(el); }
    });
    fillSocial();
  }
  function fallbackPrices() {
    // No server available: pick the price from Cloudflare's country trace.
    fetch("/cdn-cgi/trace", { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/loc=([A-Z]{2})/), india = m && m[1] === "IN";
      $$("[data-price]").forEach(function (el) { var f = FALLBACK[el.getAttribute("data-price")]; el.textContent = f ? (india ? f[1] : f[0]) : ""; markSale(el); });
    }).catch(function () { $$("[data-price]").forEach(function (el) { var f = FALLBACK[el.getAttribute("data-price")]; el.textContent = f ? f[0] : ""; }); });
  }

  /* ---- category chips: filter the grid right after them ---- */
  function applyChips(box, anim) {
    var on = box.querySelector('[aria-pressed="true"]'), f = on ? on.getAttribute("data-f") : "all";
    var g = box.parentNode.querySelector("[data-grid]"); if (!g) return;
    $$("a.pcard", g).forEach(function (c) {
      var t = (c.getAttribute("data-type") || "").toLowerCase(), ap = (c.getAttribute("data-app") || "").toLowerCase();
      var show = f === "all" || (f.indexOf("app:") === 0 ? ap.indexOf(f.slice(4)) > -1 : t.indexOf(f) === 0);
      c.classList.toggle("hid", !show);
      if (show && anim) { c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); }
    });
  }
  $$(".chips").forEach(function (box) {
    box.addEventListener("click", function (e) {
      var btn = e.target.closest(".chip"); if (!btn) return;
      $$(".chip", box).forEach(function (x) { x.setAttribute("aria-pressed", x === btn ? "true" : "false"); });
      applyChips(box, true);
    });
  });

  /* ---- store grid ---- */
  var SOON = '<div class="pcard soon-card rv"><div class="cover soon"><span class="tag">More to come</span><span class="cv-t">Presets · MOGRTs · Projects</span></div><div class="pb"><h3>More tools on the way</h3><p>Presets, MOGRTs, project files and plugins, some of them free. New releases land here first.</p></div></div>';
  function card(p, i) {
    var cover = safe(p.cover);
    return '<a class="pcard rv" style="--d:' + (i * 80) + 'ms" href="' + esc(href(p)) + '" data-type="' + esc(p.type || "") + '" data-app="' + esc(p.compat || "") + '"><div class="cover">' + (cover ? '<img src="' + esc(cover) + '" alt="" loading="lazy">' : '<span class="cv-t">' + esc(p.type) + "</span>") + '<span class="tag">' + esc(p.type) + '</span></div><div class="pb"><h3>' + esc(p.name) + "</h3><p>" + esc(p.tagline) + "</p>" + starsLine(p, "sm") + soldLine(p, "sm") + '<div class="pf">' + (p.free ? '<span class="free">Free</span>' : '<span class="price">' + esc(p.price) + "</span>") + '<span class="go">' + (p.free ? "Get it" : "View") + "<span>" + ARR15 + "</span></span></div></div></a>";
  }
  function renderGrids() {
    $$("[data-grid]").forEach(function (g) {
      var limit = g.getAttribute("data-grid") === "latest" ? 3 : 999, list = S.products.slice(0, limit);
      g.innerHTML = list.length ? list.map(card).join("") + (list.length < limit ? SOON : "") : '<div class="empty"><b>No products yet</b>Check back soon.</div>';
    });
    $$(".chips").forEach(function (b) { applyChips(b, false); });
    reveal();
  }

  /* ---- product actions ---- */
  function trialInfo(id) { try { return JSON.parse(localStorage.getItem("zv_trial_" + id) || "null"); } catch (e) { return null; } }
  function actionsHTML(p) {
    var h = "";
    if (p.free) {
      if (p.files.length) h += '<button type="button" class="btn" data-act="files" data-id="' + esc(p.id) + '">Download free<span class="dot">' + DLI + "</span></button>";
      else h += '<span class="btn off" aria-disabled="true">Download coming soon</span>';
    } else {
      var t = p.plugin ? trialInfo(p.id) : null;
      if (p.plugin) {
        if (t && t.ends > Date.now()) {
          var left = Math.ceil((t.ends - Date.now()) / 86400000);
          h += '<div class="trialbar">Trial active · ' + left + (left === 1 ? " day" : " days") + " left (ends " + esc(fmtDate(t.ends)) + ')</div><button type="button" class="btn" data-act="trial" data-id="' + esc(p.id) + '">Download ' + esc(p.name) + '<span class="dot">' + DLI + "</span></button>";
        } else if (t) {
          h += '<div class="trialbar end">Your trial ended on ' + esc(fmtDate(t.ends)) + "</div>";
        } else if (p.hasFile) {
          h += '<button type="button" class="btn" data-act="trial" data-id="' + esc(p.id) + '">Start 7-day free trial<span class="dot">' + ARR + "</span></button>";
        } else h += '<span class="btn off" aria-disabled="true">Free trial opening soon</span>';
      }
      if (p.buyable) h += '<a class="btn ' + (p.plugin ? "ghost" : "") + '" href="' + esc(safe(p.buyUrl)) + '" rel="noopener">Buy now · ' + esc(p.price) + (p.plugin ? "" : '<span class="dot">' + ARR + "</span>") + "</a>";
      else h += '<button type="button" class="btn ghost" data-act="waitlist" data-id="' + esc(p.id) + '">Buy now · ' + esc(p.price) + "</button>";
    }
    return h;
  }
  function renderActions() {
    $$("[data-product]").forEach(function (el) { var p = byId(el.getAttribute("data-product")); if (p) el.innerHTML = actionsHTML(p); });
  }
  function ok(title, msg, extra) { return '<div class="okc">' + CHECK + "</div><h2>" + title + "</h2><p>" + msg + "</p>" + (extra || ""); }
  function fileLinks(files) { return files.map(function (f) { return '<a class="dl" href="' + esc(safe(f.url)) + '"><span>' + esc(f.name) + "</span>" + DLI + "</a>"; }).join(""); }
  function keyBox(t) { return '<div class="keybox"><span>Your trial key</span><code>' + esc(t) + '</code><small>Paste it into BinSync the first time you open it.</small></div>'; }
  function filesModal(p) { openModal("<h2>" + esc(p.name) + "</h2><p>Your download is ready.</p>" + fileLinks(p.files), "Download"); }
  function emailForm(kind, p, intro, cta, withAgree) {
    return "<h2>" + esc(kind === "trial" ? "Start your 7-day free trial" : "Get your purchase link") + "</h2><p>" + intro + '</p><form id="zvform" novalidate style="display:flex;flex-direction:column;gap:14px"><input class="field" type="email" name="email" placeholder="you@example.com" autocomplete="email" aria-label="Email address">' +
      (withAgree ? '<label class="chk"><input type="checkbox" name="agree"><span>I agree to the <a href="/terms/">Terms</a> and <a href="/privacy/">Privacy policy</a>.</span></label>' : "") +
      '<div class="err" role="alert"></div><button class="btn" type="submit">' + cta + '<span class="dot">' + ARR + "</span></button></form>";
  }
  function trialModal(p) {
    var t = trialInfo(p.id);
    if (t && t.ends > Date.now() && t.files) { openModal("<h2>" + esc(p.name) + "</h2><p>Your trial runs until <b>" + esc(fmtDate(t.ends)) + "</b>.</p>" + keyBox(t.token) + fileLinks(t.files), "Download"); return; }
    openModal(emailForm("trial", p, "Enter your email and download " + esc(p.name) + " right away. No card needed. After 7 days the plugin pauses until you buy it.", "Start free trial", true), "Start free trial");
    wire(function (email, f, err, btn) {
      if (!f.agree.checked) { err.textContent = "Please tick the box to continue."; return; }
      btn.disabled = true;
      post("/api/trial", { product: p.id, email: email }).then(function (r) {
        if (r.used) {
          var buy = p.buyable ? '<a class="btn" href="' + esc(safe(p.buyUrl)) + '" rel="noopener">Buy ' + esc(p.name) + " · " + esc(p.price) + '<span class="dot">' + ARR + "</span></a>" : "";
          var msg = r.active
            ? "This email already started its free trial of " + esc(p.name) + ". It runs until <b>" + esc(fmtDate(r.ends)) + "</b>. Use the key you got then, or buy " + esc(p.name) + " to keep using it."
            : "This email already used its 7-day free trial of " + esc(p.name) + ". Buy " + esc(p.name) + " to keep using it.";
          setModal("<h2>" + (r.active ? "Free trial already started" : "Your free trial is over") + "</h2><p>" + msg + "</p>" + buy + '<button type="button" class="btn ghost" data-act="close">Close</button>');
          return;
        }
        try { localStorage.setItem("zv_trial_" + p.id, JSON.stringify({ token: r.token, ends: r.ends, files: r.files })); } catch (e) {}
        if (!r.active) { setModal(ok("Your trial has ended", "The 7-day trial for this email finished on " + esc(fmtDate(r.ends)) + ".", '<button type="button" class="btn ghost" data-act="close">Close</button>')); renderActions(); return; }
        setModal(ok("You’re in", "Your trial runs until <b>" + esc(fmtDate(r.ends)) + "</b>. Download " + esc(p.name) + " below, then paste your key into the plugin.", keyBox(r.token) + fileLinks(r.files) + '<button type="button" class="btn ghost" data-act="close">Done</button>'));
        renderActions();
      }).catch(function (e) { err.textContent = e.message; btn.disabled = false; });
    });
  }
  function waitModal(p) {
    openModal(emailForm("wait", p, "Leave your email and we’ll send you the purchase link for <b>" + esc(p.name) + "</b>.", "Send me the link", false), "Get your purchase link");
    wire(function (email, f, err, btn) {
      btn.disabled = true;
      post("/api/waitlist", { product: p.id, email: email }).then(function () {
        setModal(ok("You’re on the list", "We’ll email <b>" + esc(email) + "</b> your purchase link for " + esc(p.name) + ".", '<button type="button" class="btn ghost" data-act="close">Done</button>'));
      }).catch(function (e) { err.textContent = e.message; btn.disabled = false; });
    });
  }
  function wire(fn) {
    var f = $("#zvform"); if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = f.email.value.trim(), err = $(".err", f), btn = $("button[type=submit]", f);
      f.email.classList.remove("bad");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = "Enter a valid email address."; f.email.classList.add("bad"); f.email.focus(); return; }
      err.textContent = ""; fn(email, f, err, btn);
    });
  }

  /* ---- generic product page (/p/<id>/) ---- */
  function productPage(p) {
    var cover = safe(p.cover), video = safe(p.video);
    var loop = safe(p.loop);
    var demo = (loop && video) ? '<section class="sec"><span class="label rv">Watch the demo</span><div class="media demo rv" style="margin-top:22px;padding:0"><video controls playsinline preload="metadata" ' + (cover ? 'poster="' + esc(cover) + '" ' : "") + 'src="' + esc(video) + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000"></video></div></section>' : "";
    var media = loop ? '<div class="media" style="padding:0"><video class="hloop" autoplay muted loop playsinline preload="auto" ' + (cover ? 'poster="' + esc(cover) + '" ' : "") + 'src="' + esc(loop) + '" aria-label="' + esc(p.name) + ' animation"></video></div>'
      : video ? '<div class="media"><video controls playsinline preload="metadata" ' + (cover ? 'poster="' + esc(cover) + '" ' : "") + 'src="' + esc(video) + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video></div>'
      : cover ? '<div class="media" style="padding:0"><img src="' + esc(cover) + '" alt="' + esc(p.name) + ' cover" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></div>'
      : '<div class="media"><span class="cv-t" style="font-size:20px">' + esc(p.type) + "</span></div>";
    var notes = p.free ? ["Free to download and use in your edits", "No sign-up needed", "Support on Discord"]
      : p.plugin ? ["7-day free trial, no card needed", "One payment, no subscription", "Refundable within 7 days (paid plugins)", "Support on Discord"]
      : ["Download link arrives by email", "Final sale: paid assets aren’t refundable", "Questions? Ask on Discord"];
    var feats = (p.features || []).map(function (f, i) { return '<div class="feat rv" style="--d:' + (i * 90) + 'ms"><span class="n">0' + (i + 1) + "</span><h3>" + esc(f) + "</h3></div>"; }).join("");
    return '<section class="hero phero prod"><div class="ctn"><a class="pillbtn back ld" href="/store/"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Back to the store</a><div class="pgrid">' + media + '<div class="buy"><div class="row"><span class="pill">' + esc(p.type) + "</span></div><h1>" + esc(p.name) + '</h1><p class="sub2" style="font-size:18px">' + esc(p.desc || p.tagline) + '</p><div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><span class="big">' + esc(p.price) + "</span>" + (p.free ? "" : '<span class="sub2" style="font-weight:500">one-time payment</span>') + '</div>' + starsLine(p) + soldLine(p) + '<div class="row" data-product="' + esc(p.id) + '"></div><div class="note">' + notes.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div></div></div></div></section>" +
      demo + (feats ? '<section class="sec"><span class="label rv">What you get</span><div class="feats">' + feats + "</div></section>" : "") +
      '<section class="sec"><span class="label rv">Details</span><div class="spec rv"><div><span>Works with</span><span>' + esc(p.compat || "Premiere Pro") + "</span></div><div><span>Licence</span><span>" + esc(p.licence || "Use in your own and client work") + "</span></div><div><span>Payment</span><span>" + (p.free ? "Free" : "One time, no subscription") + "</span></div></div></section>";
  }
  function renderProductPage() {
    var root = $("#pp"); if (!root) return;
    var id = decodeURIComponent((location.pathname.match(/^\/p\/([^\/]+)/) || [])[1] || "");
    var p = byId(id);
    if (!p) { root.innerHTML = '<section class="sec first"><div class="empty"><b>We couldn’t find that product</b><a class="btn" style="margin-top:20px" href="/store/">Back to the store</a></div></section>'; return; }
    d.title = p.name + " · Zenvy Studio";
    root.innerHTML = productPage(p); renderActions(); reveal();
  }

  function render() { fillPrices(); renderGrids(); renderActions(); renderProductPage(); reveal(); }


  /* ---- thanks page: start the buyer's download ---- */
  function buyerPage() {
    var box = $("#buyer"); if (!box) return;
    var raw = location.search.replace(/^\?/, "").replace(/\?/g, "&"), q = {};
    raw.split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) { try { q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " ")); } catch (e) {} } });
    var prod = q.p || "", key = (q.license_key || "").split(",")[0].trim();
    function form(msg) {
      box.innerHTML = (msg ? '<p class="sub2">' + msg + "</p>" : "") + '<h3 style="margin:18px 0 10px">Download with your licence key</h3><form id="bform" novalidate style="display:flex;flex-direction:column;gap:12px;max-width:520px"><input class="field" name="key" placeholder="Licence key from your purchase email" autocomplete="off" aria-label="Licence key"><div class="err" role="alert"></div><button class="btn" type="submit">Download the plugin<span class="dot">' + ARR + "</span></button></form>";
      var f = $("#bform"); f.addEventListener("submit", function (e) { e.preventDefault(); var k = f.key.value.trim(), err = f.querySelector(".err"); if (!k) { err.textContent = "Paste your licence key."; return; } err.textContent = ""; go(k, err); });
    }
    function go(k, err) {
      box.querySelector("button") && (box.querySelector("button").disabled = true);
      post("/api/buyer", { key: k, product: prod }).then(function (r) {
        var f = r.pack ? { url: r.pack, name: r.product + " - Your Copy.zip" } : r.files[0];
        box.innerHTML = '<p class="sub2" style="font-size:18px;color:inherit"><b>Your download has started.</b></p><p class="sub2">If it didn’t start, <a href="' + esc(safe(f.url)) + '">click here to download ' + esc(r.product) + "</a>. You can also find the plugin file in your purchase email.</p>" +
          '<div class="keybox" style="margin-top:18px"><span>Your licence key</span><code>' + esc(k) + "</code><small>Paste it into " + esc(r.product) + " when you open it in Premiere Pro.</small></div>";
        setTimeout(function () { location.href = f.url; }, 400);
      }).catch(function (e) { if (err) { err.textContent = e.message; var b = box.querySelector("button"); if (b) b.disabled = false; } else form(esc(e.message)); });
    }
    if (q.status && !/^(succeeded|success|active)$/i.test(q.status)) { box.innerHTML = '<p class="sub2"><b>Your payment wasn’t completed.</b> Please try again from the product page. If money left your account, email <a href="mailto:hellozenvystudios@gmail.com">hellozenvystudios@gmail.com</a>.</p>'; return; }
    function auto(pid, tries) {
      box.innerHTML = '<p class="sub2" style="font-size:18px;color:inherit"><b>Payment received. Preparing your download…</b></p><p class="sub2">Your plugin, your licence key and the videos are being packed into one zip. This takes a few seconds.</p><div class="bar2"><i></i></div>';
      post("/api/buyer/auto", { payment_id: pid, product: prod }).then(function (r) {
        if (r.pending) { if (tries < 20) setTimeout(function () { auto(pid, tries + 1); }, 3000); else form("Your payment went through, but your key is taking longer than usual. Paste the licence key from your purchase email below, or try again in a minute."); return; }
        var url = r.pack;
        box.innerHTML = '<p class="sub2" style="font-size:18px;color:inherit"><b>Your download has started.</b></p><p class="sub2">If it didn’t start, <a href="' + esc(safe(url)) + '">click here to download ' + esc(r.product) + ' - Your Copy.zip</a>. The zip has the plugin, your licence key and the tutorial videos.</p>' +
          '<div class="keybox" style="margin-top:18px"><span>Your licence key</span><code>' + esc(r.key) + "</code><small>It’s also in “Your licence key.txt” inside the zip and in your purchase email.</small></div>";
        setTimeout(function () { location.href = url; }, 400);
      }).catch(function (e) { form(esc(e.message)); });
    }
    if (key) go(key, null); else if (q.payment_id && /^pay_/.test(q.payment_id)) auto(q.payment_id, 0); else form("");
  }
  buyerPage();
  /* ---- boot ---- */
  reveal();
  getJSON("/api/settings").then(function (j) { S.discord = j.discord; setDiscord(j.discord); }).catch(function () {});
  getJSON("/api/products").then(function (j) { S.products = j.products; S.api = true; render(); }).catch(function () {
    S.products = []; fallbackPrices();
    var root = $("#pp"); if (root) root.innerHTML = '<section class="sec first"><div class="empty"><b>This page isn’t available right now</b><a class="btn" style="margin-top:20px" href="/store/">Back to the store</a></div></section>';
  });
})();
