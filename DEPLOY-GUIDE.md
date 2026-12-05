# Deploy Zenvy Studio (step by step)

You do this once, about 30 minutes. After that, every change is: edit, push to GitHub, the site updates itself.

What you need open: your Cloudflare dashboard and this GitHub repo (`saisuryateja-coder/zenvy-site`).

---

## Step 1. Create the website project (from GitHub)

1. Cloudflare dashboard, **Workers & Pages**, **Create**, **Pages**, **Connect to Git**.
2. Pick the repo `zenvy-site`, branch `main`.
3. Settings on the next screen:
   - Framework preset: **None**
   - Build command: **leave empty**
   - Build output directory: **dist**
4. Click **Save and Deploy**. Wait for the green tick.

You now have a `something.pages.dev` address. The shop pages load, but storage is not connected yet, so products will not show. That is next.

> If you already have an older "Direct Upload" project, leave it. A new Git project is needed. You can delete the old one later.

## Step 2. Create the storage (database and file bucket)

1. **Storage & databases**, **D1 SQL database**, **Create**. Name: `zenvy`.
2. **R2 object storage**, **Create bucket**. Name: `zenvy-files`. (R2 asks for a card to switch on. The free allowance is 10 GB and you will not be charged inside it.)

## Step 3. Connect the storage to the website

1. Workers & Pages, open your Pages project, **Settings**, **Bindings**, **Add**.
2. Add **D1 database**: Variable name `DB` exactly, database `zenvy`.
3. Add **R2 bucket**: Variable name `BUCKET` exactly, bucket `zenvy-files`.
4. Save for **Production** (and Preview if you like).

The tables and the BinSync product are created automatically the first time the site is opened. You do not run any commands.

## Step 4. Put your domain on it

1. Pages project, **Custom domains**, **Set up a custom domain**.
2. Enter `zenvystudio.com`, continue. Cloudflare adds the DNS record for you because the domain is already on Cloudflare.
3. Repeat for `www.zenvystudio.com`.

## Step 5. Lock the admin so only you can open it

1. Cloudflare dashboard, **Zero Trust**. If it asks you to choose a team name, pick one (for example `zenvy`). Choose the **Free** plan.
   Your team domain is then `zenvy.cloudflareaccess.com`. Write it down.
2. **Access**, **Applications**, **Add an application**, **Self-hosted**.
3. Name: `Zenvy admin`. Add two public hostnames (paths):
   - `zenvystudio.com` with path `admin`
   - `zenvystudio.com` with path `api/admin`
4. Add a policy: name `Me`, action **Allow**, rule **Emails**, value: **your email address**.
5. Under login methods, keep **One-time PIN** on.
6. Save. Open the application again and copy the **Application Audience (AUD) tag** (a long string).
7. Back in your Pages project, **Settings**, **Variables and Secrets**, add three variables (Production):

   | Name | Value |
   |---|---|
   | `ACCESS_TEAM_DOMAIN` | `zenvy.cloudflareaccess.com` (your team domain, no https://) |
   | `ACCESS_AUD` | the AUD tag you copied |
   | `ADMIN_EMAILS` | your email address |

8. **Deployments**, open the latest one, **Retry deployment** (variables apply on the next deploy).

Two locks protect the admin: Cloudflare asks for your email and a one-time code, and the server also checks that the sign-in is really yours. Nobody else can open it or call its API.

## Step 6. Fill the store from the admin

Open `https://zenvystudio.com/admin/`, enter your email, enter the code Cloudflare emails you.

1. **Discord invite link**: paste your server invite (`https://discord.gg/...`), Save. It appears everywhere on the site.
2. **BinSync, Edit**: upload the plugin file (`BinSync.ccx`, must be under 95 MB). Optionally upload a cover image and the preview video. Set **Status** to Live, Save.
   This switches on the **Start 7-day free trial** button on the BinSync page.
3. **+ New product** for anything else (presets, MOGRTs, project files):
   - Tick **free** and upload the file: visitors get a Download button, no payment needed.
   - Not free: enter both prices (USD and INR), upload the preview video and cover. The file for paid assets is added when checkout is ready.
   - Keep it on **Draft** until it is ready, then Publish. Each product gets its own page at `/p/<name>/` with the video on the left and details on the right.
4. **Dodo checkout link**: once Dodo finishes verifying you, create the product in Dodo, copy its checkout link, and paste it into **Checkout link** on the product in admin. The "Buy now" button then opens checkout. Until then it collects emails for a waitlist, which you can see at the bottom of the admin.

## Step 7. Check everything (5 minutes)

- `zenvystudio.com` loads, price shows in rupees from India and dollars elsewhere (test with a VPN if you like).
- Store shows your products. A product page plays the video.
- BinSync: **Start 7-day free trial**, enter an email, tick the box, the download appears.
- `/admin/` asks for your email. A private window on your phone should be blocked.
- In admin, the trial email you just used shows under **Trial sign-ups**.

## Updating the site later

Text, design and legal pages: edit files in the repo (or ask me), push to `main`, Cloudflare redeploys in about a minute.
Products, prices, files, Discord and checkout links: use `/admin/`, no deploy needed.

## Things to know

- **Uploads are limited to 95 MB per file.** Compress videos (H.264 MP4, around 1080p) or ask me for a bigger-upload route.
- **The 7-day trial is tracked by email on the website, but the plugin itself does not check it yet.** The plugin needs a small licence module so it pauses after 7 days and checks the key. That is the next job.
- **Refunds and legal pages** are drafts written for a solo creator. Have them reviewed once before you take real payments.
- **Dodo:** after the sale you also need Dodo to deliver the licence key and file. We set that up when verification is done.
- To remove a trial or refund an email, delete the row in the D1 console (Storage, D1, `zenvy`, Console): `DELETE FROM trials WHERE email='x@y.com';`

---

# Part 2. Trial keys and purchase keys (test first, then live)

## How it works
- **Free trial:** the website gives the visitor a **trial key** (looks like `TRIAL-1A2B3C4D5E6F7A8B9C0D`) and the download. The plugin asks for the key on first launch. After 7 days the plugin stops until a purchase key is entered. One trial key works on 2 computers.
- **Purchase:** the customer pays on Dodo, Dodo creates a **licence key** and emails it. The customer pastes it into the plugin. One key works on 2 computers. The customer can deactivate a computer from the plugin to move the key.
- The plugin only talks to `zenvystudio.com`. The website checks purchase keys with Dodo.

## Test everything before Dodo verifies you (Dodo Test Mode)
Test Mode uses fake cards, no real money, and needs no verification.

1. **Dodo dashboard:** switch **Live Mode off** (the toggle in the left sidebar). Everything you do next is test data.
2. **Create the product** (Products, Create): name `BinSync`, one-time payment, price `$15`. Turn on **License keys**, set **activation limit to 2**, no expiry. If there is a "redirect / return URL" field, enter `https://zenvystudio.com/thanks/`.
3. **Copy the product's checkout (payment) link.**
4. **Admin on your site** (`/admin/`): edit BinSync, paste the link into **Checkout link**, Save. "Buy now" now opens Dodo.
5. **Tell the website you are testing:** Cloudflare, Pages project, Settings, Variables and Secrets, add `DODO_API_BASE` = `https://test.dodopayments.com`. Then **Retry deployment**.
   (Test keys only work against Dodo's test server. This variable is how the website knows.)
6. **Buy it:** open the BinSync page in a private window, click Buy now, pay with card `4242 4242 4242 4242`, any future date, any 3 digits, any name and address.
7. **Get the key:** in the confirmation email, or Dodo dashboard, Licenses.
8. **Install plugin v0.5.0** (`BinSync-0.5.0_premierepro.ccx`): upload it in `/admin/` on BinSync (replace the old file), or double-click it on your PC with Premiere closed. Open Premiere, Window, Extensions, BinSync.
9. **Test list:**
   - The plugin shows **Activate BinSync**. Paste the trial key from the website: it works and shows "FREE TRIAL · 7 DAYS LEFT".
   - Click **Remove key**, then paste the **purchase key** from step 7: it works and shows "Licensed on this computer".
   - Paste a wrong key: you get "That key wasn't found".

## Go live (after Dodo approves you)
1. Dodo dashboard: Live Mode **on**. Create the same product again in live mode (licence keys on, limit 2). Copy its checkout link.
2. `/admin/`: replace the **Checkout link** with the live link.
3. Pages variables: **delete `DODO_API_BASE`** (or set it to `https://live.dodopayments.com`). Retry deployment.
4. Buy once yourself with a real card if you want a final check, then refund it in Dodo.

## Limits to know
- Keys are checked when the plugin opens and about every 6 hours. If the customer is offline, it keeps working for 7 days since the last good check.
- Someone technical could still bypass a plugin check. This stops casual sharing, not determined cracking, which is normal for small plugins.
- Prices: one checkout link gives one price. Showing ₹499 in India and $15 elsewhere needs two Dodo products, or Dodo's local-currency conversion. Tell me which you want and I will wire it.

## Licence security (one-time setup, 5 minutes)

1. Cloudflare, Pages project, **Settings, Variables and Secrets**: add a **secret** named `LICENSE_SIGN_KEY` and paste the contents of `private.key.txt` (the long text, one line). Keep that file private; never put it in GitHub. Then **Retry deployment**.
2. Upload `BinSync-0.6.0_premierepro.ccx` in `/admin/` as the BinSync plugin file (this is what trial users download).
3. Only after step 1 and 2 are live, tell existing customers to update. The new plugin refuses unsigned replies, so without the secret it would not activate.
4. After a few weeks, add a plain variable `REQUIRE_SIGNED` = `1` and retry deployment. Old plugin versions (which can be cracked by editing one file) then stop working.
5. In Dodo, set the licence key activation limit to **2** for BinSync so one purchased key can't be used on a crowd of computers.
6. Keys that look shared show up at `/api/admin/flags` (while logged in to /admin/). Trial keys used from many places are blocked automatically; purchase keys are only flagged for you to review.
