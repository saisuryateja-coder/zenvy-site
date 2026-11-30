# Zenvy Studio website

- `dist/` is the finished site (Cloudflare Pages output directory, no build command).
- `config.json`, `build.py`, `site.css` generate the site into `dist/`.
- `products.json` lists the store products; `site.css` is the design; `build.py` writes `dist/`.
- Run `npm install` then `python3 build.py` to rebuild after edits.
