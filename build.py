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

def page(path, title, desc, body, nav="", head="", ogimg=None, ogtype="website"):
    canon = URL + ("/" if path in ("", "404") else f"/{path}/")
    t = title if path == "" else f"{title} · Zenvy Studio"
    dsc = html.unescape(re.sub("<[^>]+>", "", desc))
    on = lambda k: " on" if nav == k else ""
    if path == "": head += ld({"@context": "https://schema.org", "@graph": [{"@type": "Organization", "@id": URL + "/#org", "name": "Zenvy Studio", "url": URL + "/", "logo": URL + "/favicon.svg", "email": EM, "description": "Plugins, assets, presets, templates and project files that save video editors time and help them level up."}, {"@type": "WebSite", "name": "Zenvy Studio", "url": URL + "/", "publisher": {"@id": URL + "/#org"}}]})
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(t)}</title><meta name="description" content="{E(dsc)}">
<link rel="canonical" href="{canon}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:title" content="{E(t)}"><meta property="og:description" content="{E(dsc)}"><meta property="og:image" content="{URL}{ogimg or "/binsync-explainer-poster.jpg"}"><meta property="og:type" content="{ogtype}"><meta property="og:url" content="{canon}"><meta name="twitter:card" content="summary_large_image">{head}<meta name="theme-color" content="#05121B">
<link rel="preload" href="/fonts/manrope-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>{CSS}</style></head><body>
<a class="skip" href="#main">Skip to content</a>
<div class="wrap">
<header class="nav" id="nav"><a class="logo" href="/" aria-label="Zenvy Studio home">{LOGO}<span><b>zenvy</b><small>studio</small></span></a>
<div class="links"><a class="l{on('store')}" href="/store/">Store</a><a class="l" href="/#how">How it works</a><a class="l{on('guides')}" href="/guides/">Guides</a><a class="l{on('help')}" href="/help/">Support</a><a class="btn sm ghost" href="/binsync/">Get BinSync</a></div>
<button class="burger" id="burger" type="button" aria-label="Open menu">{ico('menu',20)}</button></header>
<main id="main">{body}</main>
<footer class="foot"><div class="ctn"><div class="fcols">
<div class="fbrand"><span class="logo">{LOGO}<span><b>zenvy</b><small>studio</small></span></span><p class="sub2">Plugins, assets, presets and templates that save editors time and help them level up.</p><p class="fine">Adobe, Premiere Pro and After Effects are trademarks of Adobe Inc. Zenvy Studio is an independent creator and is not made by, or affiliated with, Adobe.</p></div>
<div class="fcol"><b>Store</b><a href="/store/">All products</a><a href="/binsync/">BinSync</a><a href="/#how">How it works</a><a href="/guides/">Guides</a></div>
<div class="fcol"><b>Help</b><a href="/help/">Support</a><a href="/refund-policy/">Refund policy</a><a href="/terms/">Terms of service</a><a href="/privacy/">Privacy policy</a><a href="/license/">Licence agreement</a></div>
<div class="fcol"><b>Contact</b><a href="mailto:{EM}">{EM}</a><a class="btn sm nd" data-discord href="{DL}" rel="noopener">{ico('chat',16)}Join the Discord</a></div>
</div><div class="legalbar">© 2026 Zenvy Studio, an independent creator.</div></div></footer></div>
<div class="drawer" id="drawer"><nav aria-label="Menu"><a href="/">Home</a><a href="/store/">Store</a><a href="/#how">How it works</a><a href="/guides/">Guides</a><a href="/help/">Support</a><a href="/terms/">Terms</a><a href="/privacy/">Privacy</a></nav></div>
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


import json as _json
def ld(obj): return '<script type="application/ld+json">' + _json.dumps(obj, ensure_ascii=False).replace("</", "<\\/") + '</script>'
_strip = lambda h: html.unescape(re.sub("<[^>]+>", "", h))
PFAQ = [("Is BinSync a Premiere Pro folder sync plugin?", "Yes. BinSync is a Premiere Pro folder sync plugin that syncs your folders automatically. It links each folder on your drive to a bin in your project, and new files are imported into the right bin on their own, with no Sync button to press."),
 ("Does BinSync import files automatically?", "Yes. BinSync watches the folders you choose. When a new file lands in one of them, it is imported into the matching bin in your Premiere Pro project within seconds. There is no Sync button to press."),
 ("Can I choose which folders sync?", "Yes. Pick your project folder and BinSync lists every folder inside it. Tick the ones you want. Export and render folders start unticked. Each folder can also be set to Track only, which watches it without importing anything."),
 ("What happens when I delete or move a clip in Premiere?", "A clip you delete stays deleted and is not imported again, and one click brings it back. Move a clip to another bin and BinSync asks whether to move the file on your drive too. BinSync never deletes a file from your drive."),
 ("Does it fix missing or offline media?", "BinSync lists files that went missing from your drive and lets you Relink, Locate, Remove or Ignore them. If a file was only renamed, it finds the match by size and date."),
 ("Which Premiere Pro version do I need?", "Premiere Pro 25.6 or later. BinSync is a native Premiere Pro panel, installed with a double-click through Creative Cloud.")]

b = PR[0]
pages = {}
# ---------- HOME
def shop(h, link=True):
    return chips() + f'<div class="shead"><h2 class="h2">{h}</h2>' + (f'<a class="pillbtn" href="/store/">Open the store {ico("arr",14)}</a>' if link else "") + f'</div><div class="grid" data-grid="all">{card(b)}{SOON}</div>'
TILES = [(f"{TD} days", "Free trial on paid plugins"), ("Pay once", "No subscription"), ("2", "Computers per licence key"), ("Instant", "Download after payment")]
HOW = ["Drop a file into a folder on your disk.", "BinSync spots it and asks before it moves anything.", "The file shows up in the matching bin in your project."]
pages[""] = page("", "Zenvy Studio · Tools for Premiere Pro and After Effects editors",
 "Plugins, assets, presets, templates and project files for Premiere Pro and After Effects editors. Save time on repetitive work and level up your editing. 7-day free trial on plugins.", f"""
<section class="hero"><div class="ctn"><a class="badge ld" href="/binsync/"><em>New</em>BinSync for Premiere Pro<span class="ar">{ico('arr',12)}</span></a>
<h1 class="ld" style="--d:.08s">Everything an editor needs, ready to download.</h1>
<p class="sub ld" style="--d:.18s">Plugins, presets, MOGRTs and project files for Premiere Pro and After Effects. Pay once and download straight away.</p>
<div class="row ld" style="--d:.28s;margin-top:34px"><a class="btn" href="/binsync/">Try BinSync free<span class="dot">{ico('arr',16)}</span></a><a class="btn ghost" href="#browse">Browse all</a></div>
<div class="tiles">{"".join(f'<div class="tile ld" style="--d:{.38 + i * .07:.2f}s"><b>{a}</b><span>{c}</span></div>' for i, (a, c) in enumerate(TILES))}</div></div></section>
<section class="feature" id="featured"><div class="ctn fgrid"><div class="ftext rv"><span class="label">Featured plugin</span><h2 class="h2">{E(b["name"])}</h2><p>{E(b["tagline"])} Drop a file in a folder and it shows up in the bin.</p>
<ul class="ticks">{"".join(f"<li>{E(f)}</li>" for f in b["features"])}</ul><p class="fine">{E(b["compat"])}. {E(C["ccx_note"])}.</p>
<div class="pricerow"{(f' data-was-inr="{E(C["sale"]["was_inr"])}" data-was-usd="{E(C["sale"].get("was_usd",""))}"' if C.get("sale",{}).get("on") else "")}><s class="was" data-was hidden></s><span class="big" data-price="{b["id"]}">&nbsp;</span><span class="sub2">one-time</span></div>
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
    purl = f"{URL}/{p['id']}/"
    inr = int(re.sub(r"[^0-9]", "", p["inr"]) or 0); usd = float(re.sub(r"[^0-9.]", "", p["usd"]) or 0)
    allfaq = PFAQ + FAQ
    head = ld({"@context": "https://schema.org", "@type": "SoftwareApplication", "name": p["name"], "url": purl,
        "description": p["desc"], "applicationCategory": "MultimediaApplication", "applicationSubCategory": "Adobe Premiere Pro plugin",
        "operatingSystem": "Windows", "softwareRequirements": p["compat"], "softwareVersion": p["version"], "image": URL + p["poster"],
        "publisher": {"@type": "Organization", "name": "Zenvy Studio", "url": URL + "/"},
        "offers": [{"@type": "Offer", "price": str(inr), "priceCurrency": "INR", "url": purl, "availability": "https://schema.org/InStock", "priceValidUntil": "2027-01-31"},
                   {"@type": "Offer", "price": f"{usd:.2f}", "priceCurrency": "USD", "url": purl, "availability": "https://schema.org/InStock"}]})
    head += ld({"@context": "https://schema.org", "@type": "VideoObject", "name": f"{p['name']} for Premiere Pro: product explainer",
        "description": "How BinSync keeps your drive folders and Premiere Pro bins in sync: auto-import, Track only, relinking missing media and more.",
        "thumbnailUrl": [URL + p["poster"]], "uploadDate": "2026-12-14T21:00:00+05:30", "duration": "PT2M19S", "contentUrl": URL + p["video"], "embedUrl": purl})
    head += ld({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": _strip(q), "acceptedAnswer": {"@type": "Answer", "text": _strip(a)}} for q, a in allfaq]})
    head += ld({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Store", "item": URL + "/store/"}, {"@type": "ListItem", "position": 2, "name": p["name"], "item": purl}]})
    return page(p["id"], f'{p["name"]}: Auto-import files into Premiere Pro bins · Folder sync plugin', f'{p["name"]} is a Premiere Pro folder sync plugin that syncs folders automatically: new files are imported into the matching bins. Relink missing media, skip unsupported files. One-time payment, {TD}-day free trial.', f"""
<section class="hero phero prod"><div class="ctn"><a class="pillbtn back ld" href="/store/">{ico('back',14)}Back to the store</a>
<div class="pgrid"><div class="media ld" style="--d:.1s;padding:0"><video class="hloop" autoplay muted loop playsinline preload="auto" poster="/binsync-loop-3d-poster.jpg" aria-label="BinSync animation: downloads become Premiere bins"><source src="/binsync-loop-3d.mp4" type="video/mp4"></video></div>
<div class="buy"><div class="ld" style="--d:.16s"><span class="pill">{E(p["type"])}</span></div><h1 class="ld" style="--d:.22s">{E(p["name"])}<span class="h1sub">Auto-import files into Premiere Pro bins</span></h1><p class="sub2 ld" style="--d:.28s;font-size:18px">{E(p["desc"])}</p>
<div class="social ld" style="--d:.3s" data-social="{p["id"]}"></div>
<div class="pricerow ld" style="--d:.34s"{(f' data-was-inr="{E(C["sale"]["was_inr"])}" data-was-usd="{E(C["sale"].get("was_usd",""))}"' if C.get("sale",{}).get("on") else "")}>{(f'<span class="salebadge" data-sale hidden>{E(C["sale"]["label"])}</span><span class="salebrk"></span>' if C.get("sale",{}).get("on") else "")}<s class="was" data-was hidden></s><span class="big" data-price="{p["id"]}">&nbsp;</span><span class="sub2">one-time payment</span></div>
<div class="row ld" style="--d:.4s" data-product="{p["id"]}">{buybtn}</div>
<div class="note ld" style="--d:.46s">{"".join(f"<span>{E(n)}</span>" for n in notes)}</div></div></div></div></section>
<section class="sec"><span class="label rv">Watch it work</span><div class="vid rv"><video controls preload="metadata" poster="{p['poster']}" playsinline><source src="{p['video']}" type="video/mp4"></video></div></section>
<section class="sec"><span class="label rv">What you get</span><div class="feats">{feats}</div></section>
<section class="sec"><span class="label rv">Details</span><div class="spec rv"><div><span>Works with</span><span>{E(p["compat"])}</span></div><div><span>Version</span><span>{E(p["version"])}</span></div><div><span>Licence</span><span>{E(p["licence"])}</span></div><div><span>Free trial</span><span>{TD} days</span></div><div><span>Payment</span><span>One time, no subscription</span></div></div></section>
<section class="sec"><span class="label rv">Questions</span><h2 class="h2 rv" style="margin-top:20px">Before you buy.</h2><div style="margin-top:28px;max-width:820px">{faq(allfaq)}</div></section>
{cta("Stop dragging files into bins.", f"Try {E(p['name'])} free for {TD} days. One payment, no subscription.", "Browse the store", "/store/")}""", "store", head=head, ogimg=p["poster"], ogtype="product")
for p in PR: pages[p["id"]] = product_page(p)


# ---------- LEGAL

# ---------- GUIDES (search-friendly how-to articles)
GUIDES = [
 ("auto-import-files-premiere-pro", "How to automatically import files into Premiere Pro",
  "Premiere Pro has no built-in watch folder for importing. Here are your options, from manual tricks to fully automatic.",
  [("Does Premiere Pro have a watch folder?", "<p>Not for importing. Adobe Media Encoder has <b>watch folders</b>, but they only <i>encode</i> files dropped into them. They don&rsquo;t bring files into your Premiere Pro project. Premiere itself has no setting that imports new files on its own, so every new download has to be imported by hand.</p>"),
   ("Option 1: Import a whole folder at once", "<p>The fastest built-in way:</p><ol><li>In Premiere Pro, open the <b>Media Browser</b> panel (Window › Media Browser).</li><li>Find your project folder on your drive.</li><li>Right-click a folder and choose <b>Import</b>. Premiere creates a bin with the folder&rsquo;s name and imports everything inside, including subfolders as nested bins.</li></ol><p>The catch: it&rsquo;s a one-time copy. Files you add to that folder later won&rsquo;t appear. You import again, and Premiere may create duplicates.</p>"),
   ("Option 2: Drag and drop", "<p>Drag files from File Explorer or Finder straight into a bin in the Project panel. Fine for a few files, slow when you&rsquo;re downloading assets all day, and easy to drop them into the wrong bin.</p>"),
   ("Option 3: Automatic import with a plugin", "<p><a href=\"/binsync/\">BinSync</a> is a Premiere Pro panel that watches the folders you choose. When a new file lands in one of them, it&rsquo;s imported into the matching bin within seconds. It waits until a download has finished, skips files Premiere can&rsquo;t open, and never imports a clip you deleted. You pick the folders once and keep working.</p>"),
   ("Which should you use?", "<p>For a small project you set up once, <b>Import a folder</b> from the Media Browser is enough. If you keep adding files while you edit, from downloads, client deliveries or stock sites, an automatic import saves the most time and keeps your bins tidy.</p>")]),
 ("sync-folders-premiere-pro-bins", "How to sync folders with Premiere Pro bins",
  "Keep the folders on your drive and the bins in your Premiere Pro project matching, so your project stays organised without manual importing.",
  [("Why folders and bins drift apart", "<p>Premiere Pro bins aren&rsquo;t linked to folders on your drive. When you import a folder, Premiere copies its structure once. After that, new files, renamed files and moved files on your drive don&rsquo;t show up in your project, and bins you reorganise in Premiere don&rsquo;t change your drive.</p>"),
   ("Mirror your folder structure first", "<p>Whatever tool you use, start with a clear folder layout for each project, for example <code>Footage</code>, <code>Audio</code>, <code>Music</code>, <code>Graphics</code>, <code>Exports</code>. Use the same names for your bins. A consistent layout makes every project faster to open, hand over and archive.</p>"),
   ("Sync them by hand", "<ol><li>Import each folder through the Media Browser so the bins match the folders.</li><li>Each time you add files to a folder, import them into the bin with the same name.</li><li>Before handing the project over, use <b>File › Project Manager</b> to collect all media into one place.</li></ol><p>It works, but it&rsquo;s easy to forget a file, import it twice or drop it in the wrong bin.</p>"),
   ("Sync them automatically with a plugin", "<p>A Premiere Pro folder sync plugin removes the manual steps. <a href=\"/binsync/\">BinSync</a> syncs your folders automatically: it links each folder to a bin and keeps them in step. Pick your project folder, tick the subfolders you want, and each one becomes a bin, with nested folders as nested bins. New files appear in the right bin on their own. You can set big dump folders to <b>Track only</b>, so BinSync shows what&rsquo;s there without filling your project, and BinSync asks before moving any file on your drive.</p>")]),
 ("fix-missing-media-premiere-pro", "How to fix missing media (offline files) in Premiere Pro",
  "Why clips go offline in Premiere Pro, how to relink them, and how to stop it happening when you move or share a project.",
  [("Why media goes offline", "<p>Premiere Pro doesn&rsquo;t store your footage inside the project file. It stores the path to each file. If a file is moved, renamed, deleted, or sits on a drive that isn&rsquo;t connected, Premiere can&rsquo;t find it and shows <b>Media Offline</b>.</p>"),
   ("Relink missing files", "<ol><li>When you open the project, Premiere shows the <b>Link Media</b> dialog. Click <b>Locate</b>.</li><li>Browse to the file&rsquo;s new location. If several files moved together, Premiere relinks the others in the same folder automatically.</li><li>Later, you can right-click any offline clip in the Project panel and choose <b>Link Media</b>.</li></ol><p>If a file was renamed, turn off &ldquo;Display only exact name matches&rdquo; in the Locate window so you can pick the new name.</p>"),
   ("Stop it happening when you share projects", "<ul><li>Keep every asset inside the project folder, including music and sound effects you downloaded elsewhere.</li><li>Before sending a project, use <b>File › Project Manager › Collect files and copy to new location</b>.</li><li>Don&rsquo;t rename or move files on your drive once they&rsquo;re in the edit.</li></ul>"),
   ("Let a plugin keep track for you", "<p><a href=\"/binsync/\">BinSync</a> lists files that went missing from your synced folders and lets you <b>Relink</b>, <b>Locate</b>, <b>Remove</b> or <b>Ignore</b> each one. It spots renamed files by size and date. Moved a whole folder to another drive? Point BinSync to the new location and every clip relinks in one go. When you drag in a file from outside your project folder, BinSync copies it into the matching folder, so the project folder you share has everything in it.</p>")]),
]
def guide_page(slug, title, sub, sections):
    gurl = f"{URL}/guides/{slug}/"
    body = "".join(f"<h2>{h}</h2>{b}" for h, b in sections)
    more = "".join(f'<a class="gcard" href="/guides/{s2}/"><b>{t2}</b><span>{d2}</span></a>' for s2, t2, d2, _ in GUIDES if s2 != slug)
    head = ld({"@context": "https://schema.org", "@type": "Article", "headline": title, "description": _strip(sub), "url": gurl,
        "datePublished": "2026-12-17T01:00:00+05:30", "dateModified": "2026-12-17T01:00:00+05:30", "image": URL + "/binsync-explainer-poster.jpg",
        "author": {"@type": "Organization", "name": "Zenvy Studio", "url": URL + "/"}, "publisher": {"@type": "Organization", "name": "Zenvy Studio", "logo": {"@type": "ImageObject", "url": URL + "/favicon.svg"}}})
    head += ld({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Guides", "item": URL + "/guides/"}, {"@type": "ListItem", "position": 2, "name": title, "item": gurl}]})
    return page(f"guides/{slug}", title, sub, f"""<section class="hero phero"><div class="ctn"><a class="pillbtn back ld" href="/guides/">{ico('back',14)}All guides</a><h1 class="ld" style="--d:.08s;margin-top:22px">{E(title)}</h1><p class="sub2 ld" style="--d:.14s;font-size:19px;max-width:720px;margin:16px auto 0">{sub}</p></div></section>
<section class="sec" style="padding-top:32px"><article class="prose guide">{body}</article></section>
<section class="sec"><span class="label rv">More guides</span><div class="glist" style="margin-top:22px">{more}</div></section>
{cta("Stop dragging files into bins.", f"Try BinSync free for {TD} days. One payment, no subscription.", "See BinSync", "/binsync/")}""", "guides", head=head, ogtype="article")
for slug, title, sub, sections in GUIDES: pages[f"guides/{slug}"] = guide_page(slug, title, sub, sections)
pages["guides"] = page("guides", "Premiere Pro workflow guides", "Practical guides for Premiere Pro editors: importing, organising bins and fixing missing media.", f"""<section class="hero phero"><div class="ctn"><span class="label ld">Guides</span><h1 class="ld" style="--d:.08s">Premiere Pro workflow guides</h1><p class="sub2 ld" style="--d:.14s;font-size:19px;max-width:720px;margin:16px auto 0">Practical, step-by-step fixes for everyday editing problems.</p></div></section>
<section class="sec" style="padding-top:32px"><div class="glist">{"".join(f'<a class="gcard" href="/guides/{s2}/"><b>{t2}</b><span>{d2}</span></a>' for s2, t2, d2, _ in GUIDES)}</div></section>""", "guides")

pages["terms"] = prose("Terms of service", "The rules for using this website and buying from Zenvy Studio.", [
("1. Who we are", P("Zenvy Studio is an independent creator (&ldquo;we&rdquo;, &ldquo;us&rdquo;). The best way to reach us is "+mail+".")),
("2. What we sell", P("We sell and share digital products for Adobe Premiere Pro and After Effects, such as plugins, assets, presets, templates, MOGRTs and project files. Some are free, some are paid. Zenvy Studio is not affiliated with Adobe.")),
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
urls = ["", "store", "binsync", "guides"] + [f"guides/{g[0]}" for g in GUIDES] + ["terms", "privacy", "refund-policy", "license", "help"]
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
