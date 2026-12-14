import json, os, shutil, html, re
R = os.path.dirname(os.path.abspath(__file__))
C = json.load(open(f"{R}/config.json"))
PR = json.load(open(f"{R}/products.json"))
D = f"{R}/dist"
warn = [k for k, v in C.items() if "YOUR" in str(v)]
E = lambda s: html.escape(str(s))
URL = "https://" + C["domain"]
CSS = open(f"{R}/site.css").read()
import hashlib
JSV = hashlib.sha256(open(f"{R}/app.js","rb").read()).hexdigest()[:10]
ADMV = hashlib.sha256(open(f"{R}/admin.js","rb").read()).hexdigest()[:10]
DL = C["discord_url"] if "YOUR" not in C["discord_url"] else "#"
TD = C["trial_days"]; RD = C["refund_days"]
LIVE = "YOUR" not in C["buy_url"]
EM = C["support_email"]
em = f'<a href="mailto:{EM}">{EM}</a>'
mail = f'<a data-discord href="{DL}" rel="noopener">our Discord server</a> or by email at {em}'
def li(*a): return "<ul>" + "".join(f"<li>{x}</li>" for x in a) + "</ul>"
P = lambda *a: "".join(f"<p>{x}</p>" for x in a)

def ico(n, s=18):
    d = {"arr": '<path d="M5 12h14M13 6l6 6-6 6"/>', "back": '<path d="M19 12H5M11 6l-6 6 6 6"/>', "plus": '<path d="M12 5v14M5 12h14"/>',
         "menu": '<path d="M4 8h16M4 16h16"/>', "chat": '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', "x": '<path d="M6 6l12 12M18 6 6 18"/>'}[n]
    return f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
LOGO = '<svg width="30" height="30" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="zvg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5AA2FF"/><stop offset="1" stop-color="#1A4FD6"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#zvg)"/><path d="M12.5 13h15L13 27h14.5" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'

FB = json.dumps({p["id"]: [p["usd"], p["inr"]] for p in PR})
JS = "document.documentElement.classList.add('js');window.ZV_FALLBACK=" + FB + ";"

def page(path, title, desc, body, nav=""):
    canon = URL + ("/" if path in ("", "404") else f"/{path}/")
    t = title if path == "" else f"{title} · Zenvy Studio"
    dsc = html.unescape(re.sub("<[^>]+>", "", desc))
    on = lambda k: " on" if nav == k else ""
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(t)}</title><meta name="description" content="{E(dsc)}">
<link rel="canonical" href="{canon}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:title" content="{E(t)}"><meta property="og:description" content="{E(dsc)}"><meta property="og:image" content="{URL}/binsync-poster.jpg"><meta name="theme-color" content="#05121B">
<link rel="preload" href="/fonts/manrope-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>{CSS}</style></head><body>
<a class="skip" href="#main">Skip to content</a>
<div class="wrap">
<header class="nav" id="nav"><a class="logo" href="/" aria-label="Zenvy Studio home">{LOGO}<span><b>zenvy</b><small>studio</small></span></a>
<div class="links"><a class="l{on('store')}" href="/store/">Store</a><a class="l" href="/#how">How it works</a><a class="l{on('help')}" href="/help/">Support</a><a class="btn sm ghost" href="/binsync/">Get BinSync</a></div>
<button class="burger" id="burger" type="button" aria-label="Open menu">{ico('menu',20)}</button></header>
<main id="main">{body}</main>
<footer class="foot"><div class="ctn"><div class="fcols">
<div class="fbrand"><span class="logo">{LOGO}<span><b>zenvy</b><small>studio</small></span></span><p class="sub2">Tools and assets for Premiere Pro and After Effects editors.</p><p class="fine">Adobe, Premiere Pro and After Effects are trademarks of Adobe Inc. Zenvy Studio is an independent creator and is not made by, or affiliated with, Adobe.</p></div>
<div class="fcol"><b>Store</b><a href="/store/">All products</a><a href="/binsync/">BinSync</a><a href="/#how">How it works</a></div>
<div class="fcol"><b>Help</b><a href="/help/">Support</a><a href="/refund-policy/">Refund policy</a><a href="/terms/">Terms of service</a><a href="/privacy/">Privacy policy</a><a href="/license/">Licence agreement</a></div>
<div class="fcol"><b>Contact</b><a href="mailto:{EM}">{EM}</a><a class="btn sm nd" data-discord href="{DL}" rel="noopener">{ico('chat',16)}Join the Discord</a></div>
</div><div class="legalbar">© 2026 Zenvy Studio, an independent creator.</div></div></footer></div>
<div class="drawer" id="drawer"><nav aria-label="Menu"><a href="/">Home</a><a href="/store/">Store</a><a href="/#how">How it works</a><a href="/help/">Support</a><a href="/terms/">Terms</a><a href="/privacy/">Privacy</a></nav></div>
<script>{JS}</script><script src="/app.js?v={JSV}" defer></script></body></html>"""

LEGAL = [("terms", "Terms of service"), ("privacy", "Privacy policy"), ("refund-policy", "Refund policy"), ("license", "Licence agreement")]
def prose(title, sub, sections, key):
    slug = lambda h: re.sub(r"[^a-z0-9]+", "-", html.unescape(re.sub("<[^>]+>", "", h)).lower()).strip("-")
    s = "".join(f'<h2 id="{slug(h)}">{h}</h2>{b}' for h, b in sections)
    tabs = "".join(f'<a href="/{k}/"{" class=on" if k == key else ""}>{t}</a>' for k, t in LEGAL).replace("class=on", 'class="on"')
    toc = "".join(f'<a href="#{slug(h)}">{h}</a>' for h, _ in sections)
    return page(key, title, sub, f'<section class="hero phero"><div class="ctn"><span class="label ld">Legal</span><h1 class="ld" style="--d:.08s">{E(title)}</h1></div></section><section class="sec" style="padding-top:40px"><div class="legal"><aside><nav class="ltabs" aria-label="Legal pages">{tabs}</nav><nav class="toc" aria-label="On this page"><b>On this page</b>{toc}</nav></aside><div class="prose"><p class="lead">{sub}</p><p class="fine">Effective {C["effective"]}</p>{s}</div></div></section>', key)

def panel():
    return '<div class="panel" aria-label="BinSync panel preview"><div class="top"><span><span style="font-weight:300">Bin</span><b>Sync</b></span><span class="st"><i></i>Synced</span></div><div class="cnt"><b id="pcnt">248</b><span>files in sync</span></div><div class="fr"><span>Footage</span><span>/Project/Footage · 186</span></div><div class="fr"><span>SFX</span><span>/Project/SFX · 41</span></div><div class="fr"><span>Music</span><span>/Project/Music · 21</span></div><div class="act" id="pact"><div class="arow old">interview_b02.mov → Footage</div></div></div>'

def card(p, i=0):
    return f'<a class="pcard rv" style="--d:{i*80}ms" href="/{p["id"]}/" data-type="{E(p["type"])}" data-app="{E(p["compat"])}"><div class="cover"><img src="{p["poster"]}" alt="" loading="lazy"><span class="tag">{E(p["type"])}</span></div><div class="pb"><h3>{E(p["name"])}</h3><p>{E(p["tagline"])}</p><div class="pf"><span class="price" data-price="{p["id"]}">&nbsp;</span><span class="go">View<span>{ico("arr",15)}</span></span></div></div></a>'
SOON = '<div class="pcard soon-card rv" style="--d:80ms"><div class="cover soon"><span class="tag">More to come</span><span class="cv-t">Presets · MOGRTs · Projects</span></div><div class="pb"><h3>More tools on the way</h3><p>Presets, MOGRTs, project files and plugins, some of them free. New releases land here first.</p></div></div>'
CHIPS = [("all", "All products"), ("plugin", "Plugins"), ("preset", "Presets"), ("mogrt", "MOGRTs"), ("project", "Project files"), ("app:premiere pro", "Premiere Pro"), ("app:after effects", "After Effects")]
def chips(): return '<div class="chips" role="group" aria-label="Filter products">' + "".join(f'<button type="button" class="chip" data-f="{k}" aria-pressed="{"true" if k == "all" else "false"}">{t}</button>' for k, t in CHIPS) + '</div>'
def cta(h, sub, label, href): return f'<section class="cta"><div class="ctn"><h2 class="rv">{h}</h2><p class="rv" style="--d:80ms">{sub}</p><a class="btn ghost rv" style="--d:160ms" href="{href}">{label}</a></div></section>'
ORB = '<div class="orbcol rv" style="--d:120ms" aria-hidden="true"><div class="orbit"><div class="orb"></div><div class="ring r1"></div><div class="ring r2"></div><span class="ol o1">Folders</span><span class="ol o2">Bins</span><span class="ol o3">Premiere Pro</span></div></div>'

FAQ = [("What happens after the 7-day trial?", "The plugin pauses after 7 days. Buy it and you keep using it with a licence key. Nothing is deleted from your projects."),
 ("Can I get a refund?", "Paid plugins are refundable within 7 days of purchase. Paid assets (presets, MOGRTs, project files) and anything free are not refundable, so check the preview before you buy."),
 ("Do I pay every month?", "No. Everything here is a one-time payment. There is no subscription."),
 ("Which prices will I see?", "Visitors in India see the price in rupees (₹). Everyone else sees dollars ($). There is only ever one price shown to you."),
 ("Where do I get help?", "Join the Discord server. Questions get answered by the person who built the tools.")]
def faq(items): return '<div class="faq">' + "".join(f'<details class="qa rv" style="--d:{i*60}ms"><summary><span>{q}</span><span class="pl">{ico("plus",16)}</span></summary><p>{a}</p></details>' for i, (q, a) in enumerate(items)) + '</div>'

b = PR[0]
pages = {}
# ---------- HOME
def shop(h, link=True):
    return chips() + f'<div class="shead"><h2 class="h2">{h}</h2>' + (f'<a class="pillbtn" href="/store/">Open the store {ico("arr",14)}</a>' if link else "") + f'</div><div class="grid" data-grid="all">{card(b)}{SOON}</div>'
TILES = [(f"{TD} days", "Free trial on paid plugins"), ("Pay once", "No subscription"), ("2", "Computers per licence key"), ("Instant", "Download after payment")]
HOW = ["Drop a file into a folder on your disk.", "BinSync spots it and asks before it moves anything.", "The file shows up in the matching bin in your project."]
pages[""] = page("", "Zenvy Studio · Tools for Premiere Pro and After Effects editors",
 "Plugins, presets, MOGRTs and project files for Premiere Pro and After Effects editors. One-time payment, 7-day free trial on plugins.", f"""
<section class="hero"><div class="ctn"><a class="badge ld" href="/binsync/"><em>New</em>BinSync for Premiere Pro<span class="ar">{ico('arr',12)}</span></a>
<h1 class="ld" style="--d:.08s">Everything an editor needs, ready to download.</h1>
<p class="sub ld" style="--d:.18s">Plugins, presets, MOGRTs and project files for Premiere Pro and After Effects. Pay once and download straight away.</p>
<div class="row ld" style="--d:.28s;margin-top:34px"><a class="btn" href="/binsync/">Try BinSync free<span class="dot">{ico('arr',16)}</span></a><a class="btn ghost" href="#browse">Browse all</a></div>
<div class="tiles">{"".join(f'<div class="tile ld" style="--d:{.38 + i * .07:.2f}s"><b>{a}</b><span>{c}</span></div>' for i, (a, c) in enumerate(TILES))}</div></div></section>
<section class="feature" id="featured"><div class="ctn fgrid"><div class="ftext rv"><span class="label">Featured plugin</span><h2 class="h2">{E(b["name"])}</h2><p>{E(b["tagline"])} Drop a file in a folder and it shows up in the bin.</p>
<ul class="ticks">{"".join(f"<li>{E(f)}</li>" for f in b["features"])}</ul><p class="fine">{E(b["compat"])}. {E(C["ccx_note"])}.</p>
<div class="pricerow"><span class="big" data-price="{b["id"]}">&nbsp;</span><span class="sub2">one-time</span></div>
<div class="row" data-product="{b["id"]}"><a class="btn" href="/binsync/">Get BinSync<span class="dot">{ico('arr',16)}</span></a></div>
<a class="lnk" href="/binsync/">See everything BinSync does {ico('arr',14)}</a></div>{ORB}</div></section>
<section class="sec" id="browse">{shop("Browse all products")}</section>
<section class="sec" id="how"><h2 class="h2 ctr rv">How BinSync works</h2><div class="steps3">{"".join(f'<div class="gcard rv" style="--d:{i * 90}ms"><span class="num">{i + 1}</span><p class="lead2">{t}</p></div>' for i, t in enumerate(HOW))}</div></section>
{cta(f"Try BinSync free for {TD} days.", f"Paid plugins come with a {RD}-day refund.", "Get BinSync", "/binsync/")}""", "home")

# ---------- STORE
pages["store"] = page("store", "Store", "Premiere Pro and After Effects plugins, presets, MOGRTs and project files.", f"""
<section class="hero phero"><div class="ctn"><span class="label ld">The store</span><h1 class="ld" style="--d:.08s">Everything for the cut.</h1><p class="sub ld" style="--d:.18s">Plugins, presets, MOGRTs and project files for Premiere Pro and After Effects. One-time payment, no subscription.</p></div></section>
<section class="sec" style="padding-top:48px">{shop("All products", False)}</section>""", "store")

# ---------- PRODUCT
def product_page(p):
    buybtn = (f'<a class="btn" href="{E(C["buy_url"])}" rel="noopener">Buy {E(p["name"])}<span class="dot">{ico("arr",18)}</span></a>' if LIVE
              else f'<span class="btn off" aria-disabled="true">Buy BinSync</span>')
    notes = [f"{TD}-day free trial, no card needed", f"One payment, no subscription", f"{RD}-day refund on paid plugins", "Support on Discord"]
    feats = "".join(f'<div class="feat rv" style="--d:{i*90}ms"><h3>{E(f)}</h3></div>' for i, f in enumerate(p["features"]))
    return page(p["id"], f'{p["name"]} · Premiere Pro folder sync plugin', f'{p["tagline"]} One-time payment, {TD}-day free trial, 2 computers per licence.', f"""
<section class="hero phero prod"><div class="ctn"><a class="pillbtn back ld" href="/store/">{ico('back',14)}Back to the store</a>
<div class="pgrid"><div class="media ld" style="--d:.1s;padding:0"><video class="hloop" autoplay muted loop playsinline preload="auto" poster="/binsync-loop-3d-poster.jpg" aria-label="BinSync animation: downloads become Premiere bins"><source src="/binsync-loop-3d.mp4" type="video/mp4"></video></div>
<div class="buy"><div class="ld" style="--d:.16s"><span class="pill">{E(p["type"])}</span></div><h1 class="ld" style="--d:.22s">{E(p["name"])}</h1><p class="sub2 ld" style="--d:.28s;font-size:18px">{E(p["desc"])}</p>
<div class="pricerow ld" style="--d:.34s"><span class="big" data-price="{p["id"]}">&nbsp;</span><span class="sub2">one-time payment</span></div>
<div class="row ld" style="--d:.4s" data-product="{p["id"]}">{buybtn}</div>
<div class="note ld" style="--d:.46s">{"".join(f"<span>{E(n)}</span>" for n in notes)}</div></div></div></div></section>
<section class="sec"><span class="label rv">Watch it work</span><div class="vid rv"><video controls preload="metadata" poster="{p['poster']}" playsinline><source src="{p['video']}" type="video/mp4"></video></div></section>
<section class="sec"><span class="label rv">What you get</span><div class="feats">{feats}</div></section>
<section class="sec"><span class="label rv">Details</span><div class="spec rv"><div><span>Works with</span><span>{E(p["compat"])}</span></div><div><span>Version</span><span>{E(p["version"])}</span></div><div><span>Licence</span><span>{E(p["licence"])}</span></div><div><span>Free trial</span><span>{TD} days</span></div><div><span>Payment</span><span>One time, no subscription</span></div></div></section>
<section class="sec"><span class="label rv">Questions</span><h2 class="h2 rv" style="margin-top:20px">Before you buy.</h2><div style="margin-top:28px;max-width:820px">{faq(FAQ)}</div></section>
{cta("Stop dragging files into bins.", f"Try {E(p['name'])} free for {TD} days. One payment, no subscription.", "Browse the store", "/store/")}""", "store")
for p in PR: pages[p["id"]] = product_page(p)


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
("9. Support", P("Support is provided through our Discord server or by email at "+em+", on a best-effort basis. Be kind to the community.")),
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


FAQ_HELP = FAQ + [("How do I install a plugin?", "Download the .ccx file and double-click it. Adobe Creative Cloud installs it, then open it in Premiere Pro from Window, Extensions."), ("My download link expired", "Links expire for security. Open your customer portal from the order email to get a fresh link, or ask on Discord."), ("How do I move my key to a new computer?", "A key works on 2 computers. Deactivate one from the plugin panel, then activate the new one.")]
pages["help"] = page("help", "Support", "Get help with Zenvy Studio products on our Discord server.", f"""
<section class="hero phero"><div class="ctn"><span class="label ld">Support</span><h1 class="ld" style="--d:.08s">We&rsquo;re a message away.</h1><p class="sub ld" style="--d:.18s">Ask on Discord or by email. You&rsquo;ll hear back from the person who built the tools.</p></div></section>
<section class="sec" style="padding-top:48px"><div class="two"><div class="a rv"><div class="gcard" style="display:flex;flex-direction:column;gap:16px;align-items:flex-start"><h3 style="margin:0">Talk to us</h3><p class="sub2" style="margin:0">Ask anything on Discord and you&rsquo;ll hear back from the person who built the tools.</p><a class="btn nd" data-discord href="{DL}" rel="noopener">{ico('chat',18)}Join the Discord server</a><p class="sub2" style="margin:0">Prefer email? Write to <a href="mailto:{EM}" style="color:#8FC0FF;text-decoration:underline">{EM}</a>.</p></div></div>
<div class="b">{faq(FAQ_HELP)}</div></div></section>""", "help")

THX = [("Install the plugin", "Double-click the downloaded .ccx file. Adobe Creative Cloud installs it for you."),
       ("Paste your licence key", "In Premiere Pro open Window, Extensions, BinSync. Paste the key from your purchase email and press Activate."),
       ("Need a hand?", f'One key works on 2 computers. Email <a href="mailto:{EM}">{EM}</a> or ask in our Discord server.')]
pages["thanks"] = page("thanks", "Thank you", "Thanks for your purchase. Your download starts here.", f"""
<section class="hero phero"><div class="ctn"><span class="label ld">Order complete</span><h1 class="ld" style="--d:.08s">Thank you.</h1><div id="buyer" class="buyer ld" style="--d:.2s"><p class="sub2">Getting your download ready&hellip;</p></div></div></section>
<section class="sec"><div class="steps3">{"".join(f'<div class="gcard step rv" style="--d:{i * 90}ms"><span class="num">{i + 1}</span><h3>{t}</h3><p>{d}</p></div>' for i, (t, d) in enumerate(THX))}</div>
<div class="row ctr" style="margin-top:40px"><a class="btn nd" data-discord href="{DL}" rel="noopener">{ico('chat',18)}Join the Discord server</a><a class="btn ghost" href="/store/">Back to the store</a></div></section>""")

pages["404"] = page("404", "Page not found", "That page doesn&rsquo;t exist.", f"""
<section class="hero"><div class="ctn"><h1 class="ld">Nothing on this frame.</h1><p class="sub ld" style="--d:.1s">The page you wanted isn&rsquo;t here. It may have moved.</p><div class="frame404 ld" style="--d:.2s" aria-hidden="true"><i class="tc">00:00:00:00</i><i class="nf">404</i></div><div class="row ld" style="--d:.3s;margin-top:36px"><a class="btn" href="/"><span class="dot">{ico('back',16)}</span>Back home</a></div></div></section>""")

pages["p"] = page("p", "Product", "Zenvy Studio product.", '<div id="pp"><section class="sec first"><div class="empty"><b>Loading</b></div></section></div>', "store")
ADMIN = open(f"{R}/admin.html").read()

# ---------- WRITE
os.makedirs(D, exist_ok=True)
for f in os.listdir(D):
    p = f"{D}/{f}"
    if f in ("binsync-loop-3d.mp4", "binsync-loop-3d-poster.jpg", "binsync-explainer-1080p60.mp4", "binsync-explainer-poster.jpg", "binsync-explainer.mp4", "binsync-poster.jpg", "binsync-loop.mp4", "binsync-loop-poster.jpg"): continue
    shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
os.makedirs(f"{D}/fonts")
for k, v in pages.items():
    if k == "p": v = v.replace("<head>", '<head><meta name="robots" content="noindex">') if False else v
    if k == "404": open(f"{D}/404.html", "w").write(v); continue
    d = f"{D}/{k}" if k else D
    os.makedirs(d, exist_ok=True); open(f"{d}/index.html", "w").write(v)
FS = "node_modules/@fontsource/manrope/files"
for x in [400, 500, 600, 700, 800]:
    n = f"manrope-latin-{x}-normal.woff2"; shutil.copy(f"{R}/{FS}/{n}", f"{D}/fonts/{n}")
open(f"{D}/favicon.svg", "w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5AA2FF"/><stop offset="1" stop-color="#1A4FD6"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#g)"/><path d="M12.5 13h15L13 27h14.5" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>')
open(f"{D}/robots.txt", "w").write(f"User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /dl/\nDisallow: /thanks/\nSitemap: {URL}/sitemap.xml\n")
urls = ["", "store", "binsync", "terms", "privacy", "refund-policy", "license", "help"]
open(f"{D}/sitemap.xml", "w").write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{URL}/{u}{'/' if u else ''}</loc></url>" for u in urls) + "</urlset>")
import hashlib as _h, base64 as _b
JSH = _b.b64encode(_h.sha256(JS.encode()).digest()).decode()
CSP = ("default-src 'self'; script-src 'self' 'sha256-" + JSH + "'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; "
       "font-src 'self'; connect-src 'self'; frame-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
open(f"{D}/_headers", "w").write("""/*
  Content-Security-Policy: """ + CSP + """
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Cross-Origin-Opener-Policy: same-origin
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/api/*
  Cache-Control: no-store
/admin/*
  X-Robots-Tag: noindex
  Cache-Control: no-store
""")
shutil.copy(f"{R}/app.js", f"{D}/app.js")
os.makedirs(f"{D}/admin", exist_ok=True)
open(f"{D}/admin/index.html", "w").write(ADMIN.replace("__CSS__", CSS).replace('src="/admin/admin.js"', f'src="/admin/admin.js?v={ADMV}"'))
shutil.copy(f"{R}/admin.js", f"{D}/admin/admin.js")
print("built", len(pages), "pages")
if warn: print("PLACEHOLDERS to fill in config.json:", ", ".join(warn))
