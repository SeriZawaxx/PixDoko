# PixDoko → Google AdSense: approval & money guide

## Honest expectations first
Tool sites *can* earn well with AdSense, but Google rejects thin tool sites
for "low value content." PixDoko is built to pass: every tool page has original
guide text + FAQs, there are 4 full articles, and About/Contact/Privacy/Terms
pages exist. Approval is still Google's decision — nobody can guarantee it.
Revenue depends on traffic, not the site: roughly, image-tool traffic from
Nepal/South Asia often earns ~$1–5 per 1,000 pageviews (RPM), US/EU traffic
can be several times that. 10,000 pageviews/month might mean ~$10–50/month;
100,000/month is where it becomes real money. Traffic is the whole game.

## Before you apply (checklist)
- [ ] Custom domain attached and HTTPS working (not *.vercel.app)
- [ ] Real domain replaced in sitemap.xml / robots.txt / canonical tags
- [ ] Real contact email in contact.html
- [ ] `PIXDOKO_SHOW_PLACEHOLDERS = false` in assets/adsense.js
      (Google should review a clean site, not dashed "ad space" boxes)
- [ ] Site added to Google Search Console, sitemap submitted
- [ ] Some real traffic first — share tools on Sumit Codes / Facebook,
      post the guides; applying with zero visitors risks a "low value" rejection
- [ ] You are 18+ and the AdSense account details match your bank/tax info
      (Nepal: AdSense pays by wire transfer after $100 threshold + PIN verification)

## Apply
1. adsense.google.com → add your domain → paste the verification code snippet
   into `<head>` of index.html (or use the ads.txt / meta-tag method offered).
2. Wait for review (days to a few weeks). Don't click your own ads, ever —
   that is the fastest permanent ban.
3. After approval: put `ca-pub-XXXXXXXXXXXXXXXX` in assets/adsense.js,
   put `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0` in ads.txt,
   create ad units if you want slot IDs, or just enable Auto Ads.
4. Redeploy. Ads appear in the pre-placed slots within an hour.

## Traffic plan (what actually makes money)
1. **SEO pages already built** target searches like "compress image online",
   "passport photo size Nepal", "instagram image size" — submit to Search
   Console and add 1 guide/week (e.g. "resize photo for Lok Sewa form",
   "compress image to 50kb", "photo size for driving licence Nepal").
   Specific, local, form-related searches are low-competition gold.
2. **Your existing audience**: post each tool on Sumit Codes + your Facebook
   pages as short demo reels ("compress photo without uploading it").
3. **Backlinks**: link PixDoko from KhajaOS and DokoFlow footers.
4. Later: a Premium tier (no ads, bigger batches) via eSewa/Khalti merchant
   accounts — only after traffic proves demand. Ads first, as planned.

## Policy traps to avoid
- Never place ads touching Download/Process buttons (already avoided).
- No incentivised clicks ("click ads to support us" = ban).
- No copied text from iLoveIMG or others (all PixDoko copy is original).
- Keep the privacy policy accurate — it already discloses AdSense cookies.
