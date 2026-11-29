import json, os, shutil, html, re, sys
R = os.path.dirname(os.path.abspath(__file__))
C = json.load(open(f"{R}/config.json"))
D = f"{R}/dist"
warn = [k for k, v in C.items() if "YOUR" in str(v)]
E = lambda s: html.escape(str(s))
URL = "https://" + C["domain"]

CSS = open(f"{R}/site.css").read()

def page(path, title, desc, body, nav=""):
    canon = URL + ("/" if path == "" else f"/{path}/")
    t = title if path == "" else f"{title} · Zenvy Studio"
    nl = lambda href, label, k: f'<a class="nl{" on" if nav == k else ""}" href="{href}">{label}</a>'
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(t)}</title><meta name="description" content="{E(desc)}">
<link rel="canonical" href="{canon}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:title" content="{E(t)}"><meta property="og:description" content="{E(desc)}"><meta name="theme-color" content="#0a0a0b">
<link rel="preload" href="/fonts/geist-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>{CSS}</style></head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="wrap"><div class="navrow">
<a class="brand" href="/"><svg width="14" height="22" viewBox="0 0 14 22" aria-hidden="true"><path d="M1 1h12v7l-6 5-6-5z" fill="#c8f135"/><path d="M7 13v9" stroke="#c8f135" stroke-width="1.5"/></svg><span>Zenvy<i> Studio</i></span></a>
<nav>{nl('/#store','Store','store')}{nl('/binsync/','BinSync','binsync')}{nl('/help/','Help','help')}</nav></div></header>
<main id="main">{body}</main>
<footer class="wrap foot"><div class="frow"><div><div class="brand sm"><svg width="11" height="17" viewBox="0 0 14 22" aria-hidden="true"><path d="M1 1h12v7l-6 5-6-5z" fill="#c8f135"/><path d="M7 13v9" stroke="#c8f135" stroke-width="1.5"/></svg><span>Zenvy<i> Studio</i></span></div>
<p class="fine">Tools for Premiere Pro and After Effects editors.<br>Zenvy Studio is not affiliated with or endorsed by Adobe. Adobe, Premiere Pro and After Effects are trademarks of Adobe Inc.</p></div>
<div class="fcols"><div><a href="/binsync/">BinSync</a><a href="/help/">Help &amp; community</a></div>
<div><a href="/terms/">Terms of service</a><a href="/privacy/">Privacy policy</a><a href="/refund-policy/">Refund policy</a><a href="/license/">License agreement</a></div></div></div>
<div class="fine copy">© 2026 Zenvy Studio, an independent creator. Support lives on <a href="{DL}" rel="noopener">Discord</a>.</div></footer>
<script>{JS}</script></body></html>"""

JS = r"""
(function(){
var els=document.querySelectorAll('[data-price]');
if(!els.length)return;
function show(p){els.forEach(function(e){e.textContent=p;e.classList.add('ready')})}
function fromCountry(c){return c==='IN'?'__INR__':'__USD__'}
fetch('/api/price',{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){if(!j.price)throw 0;show(j.price)}).catch(function(){
fetch('/cdn-cgi/trace',{cache:'no-store'}).then(function(r){return r.text()}).then(function(t){var m=t.match(/loc=([A-Z]{2})/);show(fromCountry(m?m[1]:''))}).catch(function(){show('__USD__')})})
})();
""".replace("__INR__", C["price_inr"]).replace("__USD__", C["price_usd"])

def prose(title, sub, sections, key):
    s = "".join(f'<section><h2>{E(h)}</h2>{b}</section>' for h, b in sections)
    return page(key, title, sub, f"""<div class="wrap"><div class="spine"><div class="legal">
<div class="tc">Legal</div><h1>{E(title)}</h1><p class="lead">{sub}</p>
<p class="fine">Effective {C['effective']}</p>{s}</div></div></div>""")

def li(*a): return "<ul>" + "".join(f"<li>{x}</li>" for x in a) + "</ul>"
P = lambda *a: "".join(f"<p>{x}</p>" for x in a)
DL = C["discord_url"] if "YOUR" not in C["discord_url"] else "#"
mail = f'<a href="{DL}" rel="noopener">our Discord server</a>'
TD = C["trial_days"]
LIVE = "YOUR" not in C["buy_url"]
RD = C["refund_days"]
pages = {}

# ---------- HOME
pages[""] = page("", "Zenvy Studio · Tools for Premiere Pro and After Effects editors",
 "Plugins, presets, MOGRTs and project files for Premiere Pro and After Effects editors.", f"""
<div class="wrap"><div class="spine">
<section class="sec hero"><i class="dot on"></i><div class="tc">00:00 &nbsp;/&nbsp; Intro</div>
<h1 class="big">Tools for editors who&rsquo;d rather be <span class="lime">cutting.</span></h1>
<p class="lead">Plugins, presets, MOGRTs and project files for Premiere Pro and After Effects. Built by an editor, for editors.</p>
<div class="btns"><a class="btn" href="#store">Browse the store</a><a class="btn ghost" href="/binsync/">See BinSync</a></div></section>
<div class="ruler" aria-hidden="true"></div>
<section id="store" class="sec"><i class="dot"></i><div class="tc">00:06 &nbsp;/&nbsp; Store</div>
<h2 class="h2">Everything for the cut.</h2>
<div class="grid">
<a class="card" href="/binsync/"><div class="cover"><img src="/binsync-poster.jpg" alt="" loading="lazy"><span class="tag">Premiere Pro plugin</span></div>
<div class="cb"><div class="cn">BinSync</div><div class="cd">Keeps your Premiere Pro bins in step with the folders on your disk.</div>
<div class="cf"><span class="pr" data-price>&nbsp;</span><span class="go">View details</span></div></div></a>
<div class="card soon"><div class="cover empty"><span class="tag">Coming soon</span></div><div class="cb"><div class="cn">More tools on the way</div><div class="cd">Presets, MOGRTs, project files and plugins, some of them free. New releases land here first.</div></div></div>
</div></section>
<section class="sec" id="how"><i class="dot"></i><div class="tc">00:18 &nbsp;/&nbsp; How it works</div>
<h2 class="h2">Pick it, get it, keep it.</h2>
<div class="steps"><div><b>01</b><h3>Pick what you need</h3><p>Plugins come with a 7-day free trial. Every product has its own page with a video preview, so you see what you&rsquo;re getting before you pay.</p></div>
<div><b>02</b><h3>Pay once</h3><p>One payment, no subscription. Checkout is secure and shows your local price.</p></div>
<div><b>03</b><h3>Files land in your inbox</h3><p>Your download link and licence key arrive by email, and you can fetch them again whenever you need. Questions? Ask in our Discord.</p></div></div></section>
</div></div>""", "store")

# ---------- BINSYNC
feat = [("Folder to bin, automatically","Link a folder on your disk to a bin in your project. New files show up in the bin without a manual import."),
("Asks before it moves anything","When files change on disk, BinSync shows you what it found and lets you move them or leave them."),
("Built for real projects","Works with the way editors organise footage, music, graphics and exports, in one panel."),
("Native Premiere Pro panel","Runs inside Premiere Pro as a docked panel using Adobe&rsquo;s UXP platform.")]
fh = "".join(f'<div class="feat"><h3>{a}</h3><p>{b}</p></div>' for a, b in feat)
faq = [(f"How many computers can I use?","One licence key activates on 2 computers. You can deactivate one to move to another."),
("Is there a free trial?",f"Yes. Every plugin comes with a {TD}-day free trial, no payment needed to start."),
("Is it a subscription?","No. It&rsquo;s a one-time payment and the version you buy keeps working."),
("Which Premiere Pro versions work?",f"Premiere Pro 25.6 or later. {E(C['ccx_note'])}."),
("What if it doesn&rsquo;t work for me?",f"Ask in {mail} and we&rsquo;ll help. Paid plugins can be refunded within {RD} days, see the <a href='/refund-policy/'>refund policy</a>.")]
fq = "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in faq)
buy = C["buy_url"]
BUYBTN = f'<a class="btn full" href="{E(buy)}" rel="noopener">Buy BinSync</a>' if LIVE else '<span class="btn full off" aria-disabled="true">Opening soon</span>'
pages["binsync"] = page("binsync", "BinSync · Premiere Pro folder sync plugin",
 "BinSync keeps your Premiere Pro bins in step with the folders on your disk. One-time payment, 2 computers per licence.", f"""
<div class="wrap"><div class="spine">
<section class="sec pd"><i class="dot on"></i>
<div class="crumb"><a href="/">Store</a> / <span>BinSync</span></div>
<div class="pgrid">
<div class="pleft"><div class="player"><video controls preload="metadata" poster="/binsync-poster.jpg" playsinline><source src="/binsync-explainer.mp4" type="video/mp4"></video></div>
<div class="tags"><span>Premiere Pro</span><span>Plugin</span><span>UXP panel</span><span>Windows</span><span>macOS</span></div></div>
<aside class="pright"><div class="tc">Plugin</div><h1 class="h1">BinSync</h1><div class="by">By Zenvy Studio</div>
<p class="lead sm">Keeps your Premiere Pro bins in step with the folders on your disk, so your project always matches your files.</p>
<div class="spec"><div><span>Works in</span><b>Premiere Pro 25.6+</b></div><div><span>Version</span><b>{E(C['version'])}</b></div><div><span>Licence</span><b>1 key, 2 computers</b></div><div><span>Free trial</span><b>7 days</b></div></div>
<div class="buybox"><div class="price"><span data-price>&nbsp;</span><small>one-time</small></div>
{BUYBTN}
<p class="fine">{TD}-day free trial. One payment, no subscription. {RD}-day refund on paid plugins.</p></div></aside></div></section>
<section class="sec"><i class="dot"></i><div class="tc">00:40 &nbsp;/&nbsp; What it does</div><h2 class="h2">Stop importing by hand.</h2><div class="feats">{fh}</div></section>
<section class="sec"><i class="dot"></i><div class="tc">01:10 &nbsp;/&nbsp; Questions</div><h2 class="h2">Before you buy.</h2><div class="faq">{fq}</div></section>
</div></div>""", "binsync")

# ---------- LEGAL
pages["terms"] = prose("Terms of service", "The rules for using this website and buying from Zenvy Studio.", [
("1. Who we are", P("Zenvy Studio is an independent creator (&ldquo;we&rdquo;, &ldquo;us&rdquo;). The best way to reach us is "+mail+".")),
("2. What we sell", P("We sell and share digital products for Adobe Premiere Pro and After Effects, such as plugins, presets, MOGRTs and project files. Some are free, some are paid. Zenvy Studio is not affiliated with Adobe.")),
(f"3. Free trial", P(f"Every plugin comes with a {TD}-day free trial. Trials are for evaluation, one per person and computer, and may stop working after {TD} days until you buy a licence.")),
("4. Orders and payment", P("Payments are handled by a third-party payment provider that acts as the Merchant of Record for paid orders. Prices are shown in your local currency where available, and taxes are included or added at checkout as required. The provider&rsquo;s own terms apply to the payment.")),
("5. Delivery", P("Paid products are delivered digitally by email after payment. Licence keys and download links are for the buyer only.")),
("6. Licence", P("Use of our products is governed by the <a href='/license/'>licence agreement</a>.")),
("7. Refunds", P("Refunds are available for paid plugins only, as set out in the <a href='/refund-policy/'>refund policy</a>. Paid assets, presets, MOGRTs, project files and free products are not refundable.")),
("8. Acceptable use", li("Don&rsquo;t share, resell or publish licence keys or product files.", "Don&rsquo;t reverse engineer, or bypass licence checks or the free trial.", "Don&rsquo;t use the site in a way that harms it or other users.")),
("9. Support", P("Support is provided through our Discord server on a best-effort basis. Be kind to the community.")),
("10. Updates and availability", P("We may update products and this site. We aim to keep paid products working with current Premiere Pro releases but can&rsquo;t promise compatibility with every future Adobe version.")),
("11. Warranty and liability", P("Products are provided &ldquo;as is&rdquo;. Back up your projects before using any tool on them. To the extent the law allows, our total liability for any claim is limited to the amount you paid for the product, and we are not liable for lost projects, data, or income.")),
("12. Governing law", P("These terms are governed by the laws of India, subject to any consumer rights that cannot be waived where you live.")),
("13. Changes", P("We may change these terms. The date at the top shows the latest version. Changes apply to purchases made after that date.")),
], "terms")

pages["privacy"] = prose("Privacy policy", "What we collect, why, and who sees it.", [
("What we collect", li("<b>Purchase details.</b> Your name, email, country and billing details are collected by our payment provider to process the order. We receive your email, country and order details so we can deliver the product and support you.",
 "<b>Licence and trial checks.</b> When you start a trial or activate a plugin, the licence key and a device identifier are checked with our licensing service so we can enforce the trial and the 2-computer limit.",
 "<b>Discord.</b> If you join our Discord server, Discord&rsquo;s privacy policy applies, and anything you post there is visible to other members.",
 "<b>Basic site analytics.</b> Aggregated, cookie-free visit counts from our hosting provider, Cloudflare.")),
("Your country and prices", P("We use the country your connection appears to be in, as detected by Cloudflare, only to show you the right price. We don&rsquo;t store it.")),
("How we use it", li("Deliver products, trials and licence keys.", "Provide support and process refunds.", "Prevent key sharing and fraud.", "Meet tax and legal duties.")),
("Who we share it with", P("Our payment provider (payments, tax, delivery), Cloudflare (hosting and security) and Discord (community support). We don&rsquo;t sell your data or use it for advertising.")),
("Cookies", P("This site doesn&rsquo;t set tracking or advertising cookies. Our payment provider may set cookies on its checkout pages under its own policy.")),
("How long we keep it", P("Order and licence records are kept as long as needed for support, accounting and legal requirements.")),
("Your rights", P(f"You can ask to see, correct or delete your personal data by messaging us on {mail}. We&rsquo;ll respond within 30 days. Some records must be kept for tax reasons.")),
("Contact", P("Zenvy Studio, an independent creator based in India. Reach us on "+mail+".")),
], "privacy")

pages["refund-policy"] = prose("Refund policy", f"Paid plugins can be refunded within {RD} days. Nothing else is refundable.", [
("What this covers", P(f"Refunds apply to <b>paid plugins only</b>. Every plugin comes with a {TD}-day free trial, so please try it before you buy.")),
("Paid plugins", P(f"If a paid plugin doesn&rsquo;t work for you, ask for a refund within <b>{RD} days</b> of purchase. Message us on {mail} with the email you bought with and, if you can, what went wrong so we can try to fix it.")),
("Not refundable", li("Paid assets, presets, MOGRTs and project files.", "Free products of any kind.", "Free trials, which cost nothing.", "Requests made after "+str(RD)+" days.", "Cases of key sharing, abuse or chargeback fraud.")),
("How it works", li("We confirm the request, usually within 2 business days.", "Refunds go back to the original payment method.", "Banks can take 5 to 10 business days to show the money.", "Your licence key is deactivated once a refund is issued.")),
("Before you ask", P("Most problems are quick to fix. Ask in our Discord first and we&rsquo;ll try to solve it.")),
], "refund-policy")

pages["license"] = prose("Licence agreement", "What you can and can&rsquo;t do with the products you get from us.", [
("Your licence", P("When you buy or download a product you receive a personal, non-exclusive, non-transferable licence to use it. For plugins, one licence key can be active on up to 2 computers at the same time.")),
("You may", li("Use the product on your own projects, including paid client work.", "Install plugins on up to 2 of your own computers per key.", "Deactivate a computer to move your key to another.")),
("You may not", li("Share, sell, rent or publish the product, its files or your key.", "Copy, modify or reverse engineer it, or remove or bypass licence checks.", "Redistribute assets from a pack as a standalone asset.")),
("Ownership", P("We own the products. You own the work you make with them.")),
("Updates", P("Your licence covers the version you bought and updates released for that version. Major new versions may be sold separately.")),
("Ending the licence", P("The licence ends if you breach it or if you receive a refund. Keys used on more than the allowed computers may be disabled.")),
("Disclaimer", P("Products are provided &ldquo;as is&rdquo;, see the <a href='/terms/'>terms of service</a> for limits of liability.")),
], "license")

pages["help"] = page("help", "Help and community", "Get help with BinSync or your order on our Discord server.", f"""
<div class="wrap"><div class="spine"><div class="legal"><div class="tc">Help</div><h1>Help and community</h1>
<p class="lead">Join our Discord server to ask questions, report problems and get help directly.</p>
<p><a class="btn" href="{DL}" rel="noopener">Join the Discord server</a></p>
<section><h2>Common questions</h2><div class="faq">
<details><summary>I didn&rsquo;t get my purchase email</summary><p>Check spam and promotions. Your download link and licence key are sent to the email you used at checkout. If it still isn&rsquo;t there, ask on Discord with your order details.</p></details>
<details><summary>My download link expired</summary><p>Links expire for security. Open your customer portal from the order email to get a fresh link, or ask on Discord.</p></details>
<details><summary>How do I install BinSync?</summary><p>Download the .ccx file and double-click it. Adobe Creative Cloud installs it, then open it in Premiere Pro from Window, Extensions.</p></details>
<details><summary>How does the free trial work?</summary><p>Every plugin includes a {TD}-day free trial. After that you need a licence key to keep using it.</p></details>
<details><summary>How do I move my key to a new computer?</summary><p>A key works on 2 computers. Deactivate one from the plugin panel, then activate the new one.</p></details>
<details><summary>Can I get a refund?</summary><p>Paid plugins can be refunded within {RD} days. Nothing else is refundable. See the <a href="/refund-policy/">refund policy</a>.</p></details>
</div></section></div></div></div>""", "help")

pages["404"] = page("404", "Page not found", "That page doesn&rsquo;t exist.", """
<div class="wrap"><div class="spine"><section class="sec hero"><i class="dot on"></i><div class="tc">00:00 &nbsp;/&nbsp; 404</div>
<h1 class="big">Nothing on this <span class="lime">frame.</span></h1><p class="lead">The page you wanted isn&rsquo;t here. It may have moved.</p>
<div class="btns"><a class="btn" href="/">Back to the store</a></div></section></div></div>""")

# ---------- WRITE
for f in os.listdir(D):
    p = f"{D}/{f}"
    if f in ("binsync-explainer.mp4", "binsync-poster.jpg", "fonts"): continue
    shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
for k, v in pages.items():
    if k == "404": open(f"{D}/404.html", "w").write(v); continue
    d = f"{D}/{k}" if k else D
    os.makedirs(d, exist_ok=True); open(f"{d}/index.html", "w").write(v)
FS = "node_modules/@fontsource"
for g, w in [("geist", [300, 400, 500, 600]), ("geist-mono", [400, 500])]:
    for x in w:
        n = f"{g}-latin-{x}-normal.woff2"; shutil.copy(f"{R}/{FS}/{g}/files/{n}", f"{D}/fonts/{n}")
open(f"{D}/favicon.svg", "w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0a0a0b"/><path d="M9 6h14v8l-7 6-7-6z" fill="#c8f135"/><path d="M16 20v7" stroke="#c8f135" stroke-width="2"/></svg>')
open(f"{D}/robots.txt", "w").write(f"User-agent: *\nAllow: /\nSitemap: {URL}/sitemap.xml\n")
urls = ["", "binsync", "terms", "privacy", "refund-policy", "license", "help"]
open(f"{D}/sitemap.xml", "w").write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{URL}/{u}{'/' if u else ''}</loc></url>" for u in urls) + "</urlset>")
open(f"{D}/_headers", "w").write("""/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/api/*
  Cache-Control: no-store
""")
shutil.copy(f"{R}/_worker.js", f"{D}/_worker.js")
print("built", len(pages), "pages")
if warn: print("PLACEHOLDERS to fill in config.json:", ", ".join(warn))
