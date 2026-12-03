import sys
from playwright.sync_api import sync_playwright
H="http://localhost:8788"; tok=open('/tmp/tok_ok').read(); bad=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,vw in [("desktop",{"width":1280,"height":900}),("phone",{"width":390,"height":800})]:
        pg=b.new_page(viewport=vw); errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
        pg.goto(H+"/store/"); pg.wait_for_selector(".pcard a, a.pcard"); 
        n=pg.locator("a.pcard").count(); assert n==2,("cards",n)
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),name+" store overflow"
        pg.goto(H+"/binsync/"); pg.wait_for_selector("[data-product] .btn"); t=pg.inner_text("[data-product]"); print(name,"binsync actions:",t.replace("\n"," | "))
        pg.click("[data-act=trial]"); pg.fill("input[type=email]","t@e.co"); pg.click(".md button[type=submit]"); pg.wait_for_selector(".err",state="attached"); print(" err:",pg.inner_text(".err"))
        pg.check("input[name=agree]"); pg.click(".md button[type=submit]"); pg.wait_for_selector(".okc"); print(" modal:",pg.inner_text("#mbody").replace("\n"," | ")[:120])
        pg.click("[data-act=close]"); pg.wait_for_timeout(400); print(" after:",pg.inner_text("[data-product]").replace("\n"," | "))
        pg.goto(H+"/p/cinematic-luts/"); pg.wait_for_selector(".pgrid"); print(" free page:",pg.inner_text("h1"),"|",pg.inner_text("[data-product]").replace("\n"," | "))
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),name+" p overflow"
        pg.click("[data-act=files]"); pg.wait_for_selector(".dl"); print(" dl href:",pg.get_attribute(".dl","href"))
        pg.goto(H+"/p/nope/"); pg.wait_for_selector(".empty"); 
        pg.goto(H+"/"); pg.wait_for_selector("a.pcard"); 
        if name=="desktop": pg.screenshot(path="/tmp/shot_store.png"); 
        print(name,"errors:",errs); bad+=errs
    ctx=b.new_context(viewport={"width":1280,"height":900},extra_http_headers={"Cf-Access-Jwt-Assertion":tok}); pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(H+"/admin/"); pg.wait_for_selector("#new"); print("admin rows:",pg.locator(".prow").count()); pg.click("#new"); pg.wait_for_selector("#f_name"); pg.fill("#f_name","Test MOGRT"); pg.uncheck("#f_free"); pg.fill("#f_usd","5"); pg.fill("#f_inr","199")
    pg.click("#save"); pg.wait_for_timeout(1200); print("admin rows after save:",pg.locator(".prow").count(),errs)
    pg.screenshot(path="/tmp/shot_admin.png",full_page=True)
    pg2=b.new_page(); pg2.goto(H+"/admin/"); pg2.wait_for_selector("text=No access"); print("no-token admin shows: No access")
    b.close()
print("BAD" if bad else "OK")
