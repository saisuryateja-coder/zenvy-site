import json, re, subprocess
from playwright.sync_api import sync_playwright
B="http://localhost:8766"
pages=["/","/store/","/binsync/","/terms/","/privacy/","/refund-policy/","/license/","/help/","/nope"]
res=[]
with sync_playwright() as p:
    br=p.chromium.launch()
    for name,vp in [("desktop",{"width":1366,"height":850}),("phone",{"width":390,"height":844})]:
        ctx=br.new_context(viewport=vp)
        pg=ctx.new_page(); errs=[]
        pg.on("console",lambda m:errs.append(m.text) if m.type=="error" and "404" not in m.text else None)
        pg.on("pageerror",lambda e:errs.append(str(e)))
        for u in pages:
            pg.goto(B+u); pg.wait_for_timeout(400)
            ov=pg.evaluate("document.documentElement.scrollWidth>innerWidth+1")
            res.append((name,u,"overflow" if ov else "ok"))
        # price tests
        for country,exp in [("IN","₹499"),("US","$15"),("DE","$15")]:
            pg2=ctx.new_page()
            pg2.route("**/api/price",(lambda c:(lambda r,*a:r.fulfill(json={"price":"₹499" if c=="IN" else "$15"})))(country))
            pg2.goto(B+"/binsync/"); pg2.wait_for_timeout(500)
            got=pg2.inner_text(".big"); body=pg2.content()
            other="$15" if exp=="₹499" else "₹499"
            res.append((name,f"price {country}",f"{got} {'PASS' if got==exp and other not in pg2.inner_text('body') else 'FAIL'}"))
            pg2.close()
        # fallback via trace
        pg3=ctx.new_page(); pg3.route("**/cdn-cgi/trace",lambda r:r.fulfill(body="fl=1\nloc=IN\n"))
        pg3.goto(B+"/"); pg3.wait_for_timeout(500)
        res.append((name,"fallback IN",pg3.inner_text(".price")))
        res.append((name,"errors",str(errs)))
        pg.goto(B+"/"); pg.screenshot(path=f"/tmp/home_{name}.png",full_page=True)
        pg.goto(B+"/binsync/"); pg.screenshot(path=f"/tmp/bs_{name}.png",full_page=True)
        pg.goto(B+"/privacy/"); pg.screenshot(path=f"/tmp/priv_{name}.png",full_page=True)
        ctx.close()
    br.close()
for r in res: print(*r)
