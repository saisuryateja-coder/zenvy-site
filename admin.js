(function () {
  "use strict";
  var d = document, app = d.getElementById("app"), PR = [], editing = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function toast(m, bad) { var r = d.getElementById("toasts"), e = d.createElement("div"); e.className = "toast" + (bad ? " bad" : ""); e.textContent = m; r.appendChild(e); requestAnimationFrame(function () { e.classList.add("show"); }); setTimeout(function () { e.remove(); }, 3800); }
  function api(path, opt) {
    opt = opt || {};
    return fetch("/api/admin/" + path, opt).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Failed"); return j; }); });
  }
  function put(path, method, body) { return api(path, { method: method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }
  function fdate(t) { return new Date(t).toLocaleString(); }

  function load() {
    api("whoami").then(function (w) {
      return Promise.all([api("products"), api("leads"), fetch("/api/settings").then(function (r) { return r.json(); })]).then(function (a) { PR = a[0].products; view(w.email, a[1], a[2].discord); });
    }).catch(function () { app.innerHTML = '<div class="panelx"><h2>No access</h2><p class="sub2">Sign in through Cloudflare Access with the admin email. If you did, check the ACCESS settings in the deploy guide (ACCESS_TEAM_DOMAIN, ACCESS_AUD, ADMIN_EMAILS).</p></div>'; });
  }
  function view(email, leads, discord) {
    var rows = PR.map(function (p) {
      return '<div class="prow"><div><b>' + esc(p.name) + '</b> <span class="st ' + (p.status === "live" ? "live" : "") + '">' + (p.status === "live" ? "Live" : "Draft") + '</span><small>' + esc(p.type) + " · " + (p.free ? "Free" : "$" + p.usd + " / ₹" + p.inr) + " · " + p.files.length + ' file(s)</small></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm2 ghost" data-e="' + esc(p.id) + '">Edit</button><button class="btn sm2 ghost" data-t="' + esc(p.id) + '">' + (p.status === "live" ? "Unpublish" : "Publish") + '</button><button class="btn sm2 ghost" data-x="' + esc(p.id) + '">Delete</button></div></div>';
    }).join("") || '<p class="sub2">No products yet.</p>';
    var tr = leads.trials.map(function (t) { return "<tr><td>" + esc(t.email) + "</td><td>" + esc(t.product) + "</td><td>" + fdate(t.started) + "</td><td>" + fdate(t.ends) + "</td></tr>"; }).join("") || '<tr><td colspan="4">None yet</td></tr>';
    var wl = leads.waitlist.map(function (t) { return "<tr><td>" + esc(t.email) + "</td><td>" + esc(t.product) + "</td><td>" + fdate(t.at) + "</td></tr>"; }).join("") || '<tr><td colspan="3">None yet</td></tr>';
    app.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h1>Admin</h1><span class="sub2">' + esc(email) + '</span></div>' +
      '<div class="panelx"><div style="display:flex;justify-content:space-between;align-items:center"><h2>Products</h2><button class="btn sm2" id="new">+ New product</button></div>' + rows + '</div>' +
      '<div class="panelx hide" id="formbox"></div>' +
      '<div class="panelx"><h2>Discord invite link</h2><div style="display:flex;gap:10px;flex-wrap:wrap"><input class="field" id="disc" style="flex:1 1 280px" placeholder="https://discord.gg/…" value="' + esc(discord) + '"><button class="btn sm2" id="savedisc">Save</button></div></div>' +
      '<div class="panelx"><h2>Trial sign-ups (' + leads.trials.length + ')</h2><div style="overflow:auto"><table><tr><th>Email</th><th>Product</th><th>Started</th><th>Ends</th></tr>' + tr + '</table></div></div>' +
      '<div class="panelx"><h2>Waitlist (' + leads.waitlist.length + ')</h2><div style="overflow:auto"><table><tr><th>Email</th><th>Product</th><th>Joined</th></tr>' + wl + '</table></div></div>';
    d.getElementById("new").onclick = function () { edit(null); };
    d.getElementById("savedisc").onclick = function () { put("settings", "PUT", { discord: d.getElementById("disc").value }).then(function () { toast("Saved"); }).catch(function (e) { toast(e.message, true); }); };
    [].forEach.call(app.querySelectorAll("[data-e]"), function (b) { b.onclick = function () { edit(PR.filter(function (p) { return p.id === b.getAttribute("data-e"); })[0]); }; });
    [].forEach.call(app.querySelectorAll("[data-t]"), function (b) { b.onclick = function () { var p = PR.filter(function (x) { return x.id === b.getAttribute("data-t"); })[0]; put("status/" + p.id, "POST", { status: p.status === "live" ? "draft" : "live" }).then(load).catch(function (e) { toast(e.message, true); }); }; });
    [].forEach.call(app.querySelectorAll("[data-x]"), function (b) { b.onclick = function () { if (confirm("Delete this product? This cannot be undone.")) api("products/" + b.getAttribute("data-x"), { method: "DELETE" }).then(load).catch(function (e) { toast(e.message, true); }); }; });
  }
  function opt(v, cur) { return '<option' + (v === cur ? " selected" : "") + ">" + v + "</option>"; }
  function edit(p) {
    p = p || { id: "new", name: "", type: "Presets", tagline: "", desc: "", features: [], compat: "Premiere Pro", licence: "", free: true, usd: 0, inr: 0, status: "draft", cover: "", video: "", files: [], buyUrl: "" };
    editing = JSON.parse(JSON.stringify(p));
    var b = d.getElementById("formbox"); b.classList.remove("hide");
    b.innerHTML = '<h2>' + (p.id === "new" ? "New product" : "Edit " + esc(p.name)) + '</h2><div class="g2"><label class="lab">Name<input class="field" id="f_name" value="' + esc(p.name) + '"></label><label class="lab">Type<select class="field" id="f_type">' + ["Plugin", "Presets", "MOGRT", "Project file"].map(function (t) { return opt(t, p.type); }).join("") + '</select></label></div>' +
      '<label class="lab">Tagline (one line)<input class="field" id="f_tag" value="' + esc(p.tagline) + '"></label><label class="lab">Description<textarea class="field" id="f_desc">' + esc(p.desc) + '</textarea></label>' +
      '<label class="lab">Features (one per line)<textarea class="field" id="f_feat">' + esc(p.features.join("\n")) + '</textarea></label>' +
      '<div class="g2"><label class="lab">Works with<input class="field" id="f_compat" value="' + esc(p.compat) + '"></label><label class="lab">Licence<input class="field" id="f_lic" value="' + esc(p.licence) + '"></label></div>' +
      '<label class="chk"><input type="checkbox" id="f_free"' + (p.free ? " checked" : "") + '><span>This product is free</span></label>' +
      '<div class="g2" id="prices"><label class="lab">Price USD<input class="field" id="f_usd" type="number" min="0" step="0.01" value="' + p.usd + '"></label><label class="lab">Price INR<input class="field" id="f_inr" type="number" min="0" step="1" value="' + p.inr + '"></label></div>' +
      '<label class="lab">People who bought last month (paid products; 0 hides the line)<input class="field" id="f_sold" type="number" min="0" value="' + esc(p.sold || 0) + '"></label>' +
      '<div class="row2"><label class="lab">Star rating (0 to 5, e.g. 4.8; 0 hides the stars)<input class="field" id="f_rating" type="number" min="0" max="5" step="0.1" value="' + esc(p.rating || 0) + '"></label>' +
      '<label class="lab">Number of reviews<input class="field" id="f_reviews" type="number" min="0" value="' + esc(p.reviews || 0) + '"></label></div>' +
      '<label class="lab" id="buyrow">Checkout link (from Dodo; leave empty until it exists)<input class="field" id="f_buy" placeholder="https://…" value="' + esc(p.buyUrl) + '"></label>' +
      '<div class="g2"><label class="lab">Cover image<input type="file" id="u_cover" accept="image/*"><small id="s_cover" class="sub2">' + (p.cover ? "Uploaded" : "None") + '</small></label><label class="lab">Preview video (under 95 MB)<input type="file" id="u_video" accept="video/*"><small id="s_video" class="sub2">' + (p.video ? "Uploaded" : "None") + '</small></label></div>' +
      '<label class="lab">Hero loop video: plays silently on repeat at the top of the product page (MP4, under 95 MB). Without one, the cover image shows.<input type="file" id="u_loop" accept="video/mp4,video/webm,video/*"><small id="s_loop" class="sub2">' + (p.loop ? "Uploaded" : "None") + '</small><button type="button" class="btn sm2 ghost" id="rm_loop" style="margin-top:6px' + (p.loop ? "" : ";display:none") + '">Remove loop video</button></label>' +
      '<label class="lab">Product file(s): the download (under 95 MB each)<input type="file" id="u_file"><small id="s_file" class="sub2"></small></label><div id="flist"></div>' +
      '<label class="lab">Buyer extras: videos and files added to the buyer\'s zip (any size; trial users don\'t get these)<input type="file" id="u_extra"><small id="s_extra" class="sub2"></small></label><div id="xlist"></div>' +
      '<label class="lab">Status<select class="field" id="f_status">' + opt("draft", p.status) + opt("live", p.status) + '</select></label><div class="err" id="ferr"></div>' +
      '<div style="display:flex;gap:10px"><button class="btn" id="save">Save product</button><button class="btn ghost" id="cancel">Cancel</button></div>';
    var fl = function () { d.getElementById("flist").innerHTML = editing.files.map(function (f, i) { return '<div class="dl"><span>' + esc(f.name) + '</span><button type="button" class="btn sm2 ghost" data-rm="' + i + '">Remove</button></div>'; }).join(""); [].forEach.call(d.querySelectorAll("[data-rm]"), function (x) { x.onclick = function () { editing.files.splice(+x.getAttribute("data-rm"), 1); fl(); }; }); };
    fl();
    editing.extras = (p.extras || []).slice();
    var xl = function () { d.getElementById("xlist").innerHTML = editing.extras.map(function (f, i) { return '<div class="dl"><span>' + esc(f.name) + (f.size ? " · " + Math.round(f.size / 1048576) + " MB" : "") + '</span><button type="button" class="btn sm2 ghost" data-xrm="' + i + '">Remove</button></div>'; }).join(""); [].forEach.call(d.querySelectorAll("[data-xrm]"), function (x) { x.onclick = function () { editing.extras.splice(+x.getAttribute("data-xrm"), 1); xl(); }; }); };
    xl();
    d.getElementById("u_extra").onchange = function (e) {
      var f = e.target.files[0]; if (!f) return; var s = d.getElementById("s_extra"), PART = 50 * 1048576;
      var call = function (q, body, ct) { return fetch("/api/admin/mpu?" + q, { method: "POST", headers: { "content-type": ct || "application/octet-stream" }, body: body }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Upload failed"); return j; }); }); };
      s.textContent = "Starting upload of " + f.name + "…";
      call("step=start&name=" + encodeURIComponent(f.name), "").then(function (st) {
        var n = Math.ceil(f.size / PART) || 1, parts = [], i = 0;
        var next = function () {
          if (i >= n) return call("step=done&key=" + encodeURIComponent(st.key) + "&uploadId=" + encodeURIComponent(st.uploadId), JSON.stringify({ parts: parts }), "application/json");
          var k = i + 1; s.textContent = "Uploading " + f.name + ": part " + k + " of " + n + "…";
          return call("step=part&n=" + k + "&key=" + encodeURIComponent(st.key) + "&uploadId=" + encodeURIComponent(st.uploadId), f.slice(i * PART, (i + 1) * PART)).then(function (pt) { parts.push(pt); i++; return next(); });
        };
        return next().then(function () { editing.extras.push({ key: st.key, name: f.name, size: f.size }); xl(); s.textContent = "Uploaded: " + f.name + ". Click Save product to keep it."; });
      }).catch(function (er) { s.textContent = "Upload failed: " + er.message; });
    };
    var fr = d.getElementById("f_free"), sync = function () { d.getElementById("prices").classList.toggle("hide", fr.checked); d.getElementById("buyrow").classList.toggle("hide", fr.checked); };
    fr.onchange = sync; sync();
    function up(inputId, kind, statusId, done) {
      d.getElementById(inputId).onchange = function (e) {
        var f = e.target.files[0]; if (!f) return; var s = d.getElementById(statusId); s.textContent = "Uploading " + f.name + "…";
        fetch("/api/admin/upload?kind=" + kind + "&name=" + encodeURIComponent(f.name), { method: "POST", headers: { "content-type": f.type || "application/octet-stream" }, body: f }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); return j; }); }).then(function (j) { done(j); s.textContent = "Uploaded: " + f.name; }).catch(function (er) { s.textContent = "Failed: " + er.message; });
      };
    }
    up("u_cover", "cover", "s_cover", function (j) { editing.cover = j.key; });
    up("u_video", "video", "s_video", function (j) { editing.video = j.key; });
    editing.loop = p.loop || "";
    up("u_loop", "loop", "s_loop", function (j) { editing.loop = j.key; d.getElementById("rm_loop").style.display = ""; });
    d.getElementById("rm_loop").onclick = function () { editing.loop = ""; d.getElementById("s_loop").textContent = "Removed. Click Save product."; this.style.display = "none"; };
    up("u_file", "file", "s_file", function (j) { editing.files.push({ key: j.key, name: j.name, size: j.size }); fl(); });
    d.getElementById("cancel").onclick = function () { b.classList.add("hide"); };
    d.getElementById("save").onclick = function () {
      var v = function (i) { return d.getElementById(i).value; };
      var body = { name: v("f_name"), type: v("f_type"), tagline: v("f_tag"), desc: v("f_desc"), features: v("f_feat").split("\n"), compat: v("f_compat"), licence: v("f_lic"), free: fr.checked, usd: v("f_usd"), inr: v("f_inr"), buyUrl: v("f_buy"), sold: v("f_sold"), rating: v("f_rating"), reviews: v("f_reviews"), loop: editing.loop || "", extras: editing.extras, status: v("f_status"), cover: editing.cover, video: editing.video, files: editing.files };
      put("products/" + p.id, "PUT", body).then(function () { toast("Saved"); load(); }).catch(function (e) { d.getElementById("ferr").textContent = e.message; });
    };
    b.scrollIntoView({ behavior: "smooth" });
  }
  load();
})();
