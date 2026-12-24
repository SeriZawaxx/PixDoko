# PixDoko — Free Image Tools by 8848 Designs

An iLoveIMG-inspired image-tools site built for Google AdSense monetisation.
**Key difference:** every tool runs 100% in the visitor's browser (Canvas API).
No server, no uploads, no storage costs — it can run free on Vercel/Netlify/
Cloudflare Pages forever, and "your photos never leave your device" is the
marketing angle competitors can't honestly claim.

## Tools (12)
Compress · Resize (social presets) · Crop · Convert JPG/PNG/WebP · Photo Editor ·
Upscale 2–4× · Remove Background (solid colour → transparent PNG) · Watermark ·
Meme Generator · Rotate & Flip · Blur Face/Plate · Photo Collage.
Batch processing + download-all-as-ZIP on the multi-file tools. Paste (Ctrl+V)
and drag-and-drop supported. Mobile responsive.

## Structure
- `index.html` — home with all tools
- `tools/*.html` — one SEO page per tool (guide text + FAQ + FAQ schema)
- `guides/*.html` — 4 original articles (AdSense/SEO content)
- `about/contact/privacy/terms.html` — required trust pages
- `assets/app.js` — all image processing · `assets/adsense.js` — ad config
- `sitemap.xml`, `robots.txt`, `ads.txt`, `vercel.json`

## Deploy (5 minutes)
1. Push this folder to a GitHub repo (e.g. `SeriZawaxx/PixDoko`).
2. Import it in Vercel (framework: Other / static). No build command, no env vars.
3. Buy a domain (e.g. pixdoko.com — check availability) and attach it in Vercel.
   **AdSense will not approve a `*.vercel.app` subdomain — a custom domain is required.**
4. Replace `https://pixdoko.example.com` in `sitemap.xml`, `robots.txt` and the
   canonical tags with your real domain (find-and-replace across the folder).
5. Replace the placeholder email in `contact.html` with a real inbox.

## Turn on AdSense
See `ADSENSE-GUIDE.md`. Short version: set `PIXDOKO_SHOW_PLACEHOLDERS = false`
in `assets/adsense.js`, apply, and after approval paste your `ca-pub-…` ID in
the same file and your publisher ID into `ads.txt`. Ad slots are already placed
(home top/mid, each tool top/mid, guides top/bottom) — never inside the tool
controls or next to download buttons, which keeps you policy-safe.
