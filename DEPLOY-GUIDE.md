# Deploy Zenvy Studio on Cloudflare (no coding)

## 1. Fill in your details (2 minutes)
Open `config.json` in Notepad and replace:
- `domain` is already set to zenvystudio.com
- `discord_url` -> your Discord invite link (Server settings -> Invites -> never expires)
- `buy_url` -> your Dodo Payments checkout link for BinSync
- `refund_days` is 7 (paid plugins only).
Then tell me and I rebuild the `dist` folder for you (or send me the values here in chat).

## 2. Upload the site
1. Cloudflare dashboard -> Workers & Pages -> Create application -> Pages -> Upload assets (drag and drop).
2. Name the project (e.g. zenvy-studio), then drag the whole `dist` folder (or the zip) in.
3. Click Deploy. You get a free `zenvy-studio.pages.dev` link to test.

## 3. Connect your domain
Pages project -> Custom domains -> Set up a domain -> enter your domain -> Activate.
Since the domain is already on Cloudflare, DNS is set up for you.

## 4. Test
- Open your link: Home, BinSync, Terms, Privacy, Refunds, License, Help.
- Price: India shows only ₹499, everyone else only $15 (test with a VPN).
- Play the video. Click Buy BinSync and check the Dodo checkout.

## 5. Support
Domain -> Email -> (Skip: you are using Discord for support.)

## Updating later
Re-upload the new `dist` folder: Pages project -> Create deployment.
