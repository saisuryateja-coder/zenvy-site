# Zenvy Studio website

- `build.py` generates the static pages into `dist/` (commit the result). Run `python3 build.py` after editing it, `config.json`, `products.json` or `site.css`.
- `functions/` are Cloudflare Pages Functions: `/api/*` (store, trials, waitlist, admin), `/dl/*` (downloads), `/media/*` (public media), `/p/*` (product page).
- `app.js` is the storefront script, `admin.html` + `admin.js` are the private admin (protected by Cloudflare Access).
- Storage: D1 binding `DB`, R2 binding `BUCKET`. Variables: `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `ADMIN_EMAILS`.
- Deploy steps are in `DEPLOY-GUIDE.md`.
