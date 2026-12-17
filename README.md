# OnlineDecoded Deals

A static deals and coupons site for products reviewed on [onlinedecoded.com](https://onlinedecoded.com/). Every deal links to its OnlineDecoded review.

It is plain HTML, CSS and a little JavaScript, built by one Node script with no dependencies. It runs on any free static host: GitHub Pages, Netlify or Cloudflare Pages.

## Run it locally

You need Node 18 or newer.

```
npm run preview
```

Then open http://localhost:4321. `npm run build` only builds the site into `dist/`.

## Files

| Path | What it is |
| --- | --- |
| `data/deals.json` | One entry per product. This is the file you edit. |
| `data/site.json` | Site name, live URL, categories. |
| `build.js` | Turns the data into `dist/`: home page, one page per deal, sitemap, robots.txt, 404. |
| `src/` | Stylesheet, filter script, favicons (from onlinedecoded.com) and product logos in `src/img/logos/`. |
| `serve.js` | Small local server for previews. |

## Rules for deals

1. **Only products with a review on onlinedecoded.com.** `review_url` must point to that review.
2. **Never invent an offer.** A price, discount or coupon must come from the vendor's own pricing page or from our review. Record where you saw it in `source`.
3. **No confirmed offer? No badge.** Set `"badge": null`. The card then shows a "See current price" button and no discount.
4. **Don't link competitor review or deal sites.** Link only to the vendor, onlinedecoded.com or our other network sites.
5. Affiliate buttons get `rel="sponsored nofollow"` automatically. Set `"go_is_affiliate": false` for a plain, non-affiliate link.

## Add a deal

Add an object to `data/deals.json`:

```json
{
  "slug": "example-tool",
  "name": "Example Tool",
  "category": "wordpress-plugins",
  "badge": "50% off",
  "headline": "Pro plan $49/year (normally $99)",
  "details": "One or two plain sentences about the offer, including the renewal price if known.",
  "plans": [
    { "name": "Pro", "price": "$49/year", "note": "Normally $99" }
  ],
  "perks": ["14-day money-back guarantee"],
  "coupon": null,
  "summary": "One or two sentences on what the product is and who it suits.",
  "best_for": "Who should buy it",
  "go_url": "https://onlinedecoded.com/go/exampletool/",
  "review_url": "https://onlinedecoded.com/example-tool-review/",
  "source": { "type": "vendor", "url": "https://example.com/pricing/", "checked": "2026-12-17" }
}
```

Field notes:

- `slug` becomes the page address: `/deals/example-tool/`.
- `category` must be one of the slugs in `data/site.json`.
- `badge` is the short label on the card ("50% off", "Free trial", "Lifetime $249"). Use `null` when there is no confirmed offer.
- `plans` lists the exact deal price for each plan, copied from the vendor's pricing page. It shows as a table on the deal page. Use `[]` when the vendor shows no clear prices.
- `coupon` is a code shoppers type at checkout, or `null`.
- **Logo:** save the vendor's own icon as `src/img/logos/<slug>.png` (or `.svg`, `.webp`, `.ico`). Without one, the card shows a letter mark.
- `go_url` is the affiliate link. Use the site's `/go/` redirect when one exists.
- `source.type` is `"vendor"` or `"review"`. `source.checked` is the date you checked it (YYYY-MM-DD). It shows on the page. `source.note` is optional.

Then run `npm run build`. The build stops with a message if a required field is missing, a slug repeats, a category doesn't exist, the review link isn't on onlinedecoded.com, or a badge has no source.

## Update a deal

Open the vendor's pricing page, change `badge`, `headline`, `details` and `perks` to match, and set `source.checked` to today's date. If the offer has ended, set `badge` to `null` and rewrite `headline` and `details` without a price.

## Deploy

- **Live URL:** set `siteUrl` in `data/site.json` (used for canonical tags, schema and the sitemap). If the site lives in a subfolder, such as `https://onlinedecoded.com/deals`, set `siteUrl` to the domain and `basePath` to `/deals`.
- **Netlify or Cloudflare Pages:** build command `npm run build`, output folder `dist`.
- **GitHub Pages:** use a GitHub Actions workflow that runs `npm run build` and publishes `dist/`.
