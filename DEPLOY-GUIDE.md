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
