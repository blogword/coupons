// Builds the static deals site from data/*.json into dist/.
// No dependencies: run with `node build.js`.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site.json'), 'utf8'));
const deals = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/deals.json'), 'utf8'));

// ---------- validation ----------
const catSlugs = new Set(site.categories.map(c => c.slug));
const seen = new Set();
const errors = [];
for (const d of deals) {
  for (const k of ['slug', 'name', 'category', 'headline', 'summary', 'go_url', 'review_url']) {
    if (!d[k]) errors.push(`${d.slug || '?'}: missing "${k}"`);
  }
  if (seen.has(d.slug)) errors.push(`${d.slug}: duplicate slug`);
  seen.add(d.slug);
  if (!catSlugs.has(d.category)) errors.push(`${d.slug}: unknown category "${d.category}"`);
  if (!/^https:\/\/onlinedecoded\.com\//.test(d.review_url)) errors.push(`${d.slug}: review_url must be an onlinedecoded.com URL`);
  if (d.badge && !d.source) errors.push(`${d.slug}: a badge needs a "source" so the offer can be traced`);
}
if (errors.length) {
  console.error('Data errors:\n  ' + errors.join('\n  '));
  process.exit(1);
}

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const base = site.basePath.replace(/\/$/, '');
const href = p => `${base}${p}`;
const abs = p => `${site.siteUrl.replace(/\/$/, '')}${base}${p}`;
const catName = slug => site.categories.find(c => c.slug === slug).name;
const fmtDate = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
const hasDeal = d => Boolean(d.badge);
const ctaLabel = d => (d.go_is_affiliate === false ? 'Visit site' : hasDeal(d) ? 'Get deal' : 'See current price');
const ctaRel = d => (d.go_is_affiliate === false ? 'nofollow noopener' : 'sponsored nofollow noopener');

// Product logo: src/img/logos/<slug>.<ext> if present, else a letter mark.
const LOGO_DIR = path.join(ROOT, 'src/img/logos');
const logoFiles = fs.existsSync(LOGO_DIR) ? fs.readdirSync(LOGO_DIR) : [];
function hue(str) { let h = 0; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
function logo(d, size = 'md') {
  const file = logoFiles.find(f => f.replace(/\.[^.]+$/, '') === d.slug);
  if (file) return `<span class="logo logo-${size} logo-img"><img src="${href(`/img/logos/${file}`)}" alt="${esc(d.name)} logo" width="48" height="48" loading="lazy"></span>`;
  const letters = d.name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return `<span class="logo logo-${size}" style="--h:${hue(d.slug)}" aria-hidden="true">${esc(letters)}</span>`;
}

function sourceLine(d) {
  if (!d.source) return 'We could not confirm a current offer, so no price or discount is shown.';
  const who = d.source.type === 'vendor' ? 'the official pricing page' : 'our review';
  return `Checked on ${fmtDate(d.source.checked)} from <a href="${esc(d.source.url)}" rel="nofollow noopener" target="_blank">${who}</a>.${d.source.note ? ' ' + esc(d.source.note) : ''}`;
}

function layout({ title, description, canonical, body, schema, ogType = 'website' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(site.siteName)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="${href('/img/favicon-32x32.png')}" sizes="32x32">
<link rel="icon" href="${href('/img/favicon-192x192.png')}" sizes="192x192">
<link rel="apple-touch-icon" href="${href('/img/favicon-180x180.png')}">
<link rel="stylesheet" href="${href('/assets/style.css')}">
${schema.map(s => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n')}
</head>
<body>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${href('/')}"><img class="brand-mark" src="${href('/img/favicon-192x192.png')}" alt="" width="36" height="36"><span>OnlineDecoded <strong>Deals</strong></span></a>
    <nav class="top-nav" aria-label="Main">
      <a href="${href('/')}">All deals</a>
      <a href="${esc(site.mainSite)}/">Reviews</a>
    </nav>
  </div>
</header>
<main>
${body}
<section class="wrap ended">
  <div class="ended-box">
    <div>
      <h2>Found an offer that has ended?</h2>
      <p>Let us know and we will work to bring it back as soon as possible.</p>
    </div>
    <a class="btn btn-secondary" href="${esc(site.mainSite)}/contact-us/">Report an ended offer</a>
  </div>
</section>
</main>
<footer class="site-footer">
  <div class="wrap">
    <nav class="footer-links" aria-label="OnlineDecoded">
      <a href="${esc(site.mainSite)}/about/">About</a>
      <a href="${esc(site.mainSite)}/contact-us/">Contact</a>
      <a href="https://tools.onlinedecoded.com/">Free Tools</a>
      <a href="${href('/')}">Deals &amp; Coupons</a>
      <a href="https://blackfriday.onlinedecoded.com/">Black Friday Deals</a>
    </nav>
    <p><strong>How we list deals.</strong> Every product here has a full review on <a href="${esc(site.mainSite)}/">OnlineDecoded</a>. Prices and discounts come from the vendor's own pricing page or from our review, and each deal shows when it was checked. Offers change often, so the vendor's checkout price is the one that counts.</p>
    <p><strong>Affiliate disclosure.</strong> Some links on this site are affiliate links. If you buy through them, we may earn a commission at no extra cost to you.</p>
    <p class="muted">&copy; ${new Date().getUTCFullYear()} OnlineDecoded</p>
  </div>
</footer>
</body>
</html>
`;
}

function card(d) {
  return `<article class="card" data-category="${esc(d.category)}" data-name="${esc(d.name.toLowerCase())}">
  <div class="card-top">
    ${logo(d)}
    <div>
      <h3 class="card-title"><a href="${href(`/deals/${d.slug}/`)}">${esc(d.name)}</a></h3>
      <span class="card-cat">${esc(catName(d.category))}</span>
    </div>
    ${hasDeal(d) ? `<span class="badge">${esc(d.badge)}</span>` : ''}
  </div>
  <p class="card-headline">${esc(d.headline)}</p>
  <p class="card-summary">${esc(d.summary)}</p>
  <div class="card-actions">
    <a class="btn ${hasDeal(d) ? 'btn-primary' : 'btn-secondary'}" href="${esc(d.go_url)}" rel="${ctaRel(d)}" target="_blank">${ctaLabel(d)}</a>
    <a class="link-more" href="${href(`/deals/${d.slug}/`)}">Deal details</a>
  </div>
</article>`;
}

// ---------- build ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'src/style.css'), path.join(OUT, 'assets/style.css'));
fs.copyFileSync(path.join(ROOT, 'src/filter.js'), path.join(OUT, 'assets/filter.js'));
fs.cpSync(path.join(ROOT, 'src/img'), path.join(OUT, 'img'), { recursive: true });

// Deals with a confirmed offer first, then alphabetical.
const sorted = [...deals].sort((a, b) => (hasDeal(b) - hasDeal(a)) || a.name.localeCompare(b.name));
const dealCount = deals.filter(hasDeal).length;
const lastChecked = deals.map(d => d.source?.checked).filter(Boolean).sort().pop();

// Index
{
  const counts = Object.fromEntries(site.categories.map(c => [c.slug, deals.filter(d => d.category === c.slug).length]));
  const body = `
<section class="hero">
  <div class="wrap">
    <h1>Deals on tools we have actually reviewed</h1>
    <p class="lead">Hosting, WordPress, SEO and blogging tools, each backed by a full OnlineDecoded review. No made-up coupons: when we can't confirm an offer, we say so.</p>
  </div>
</section>
<section class="wrap deals">
  <div class="toolbar">
    <div class="filters" role="group" aria-label="Filter by category">
      <button type="button" class="chip is-active" data-filter="all" aria-pressed="true">All <span>${deals.length}</span></button>
      ${site.categories.map(c => `<button type="button" class="chip" data-filter="${c.slug}" aria-pressed="false">${esc(c.name)} <span>${counts[c.slug]}</span></button>`).join('\n      ')}
    </div>
    <label class="search"><span class="sr-only">Search deals</span><input type="search" id="deal-search" placeholder="Search a product" autocomplete="off"></label>
  </div>
  <div class="grid" id="deal-grid">
${sorted.map(card).join('\n')}
  </div>
  <p class="empty" id="no-results" hidden>No products match. Try another category or search.</p>
</section>
<script src="${href('/assets/filter.js')}" defer></script>`;
  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: site.siteName, url: abs('/') },
    {
      '@context': 'https://schema.org', '@type': 'ItemList', name: 'Software and hosting deals',
      itemListElement: sorted.map((d, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/deals/${d.slug}/`), name: d.name }))
    }
  ];
  fs.writeFileSync(path.join(OUT, 'index.html'), layout({
    title: `Hosting, WordPress & SEO Tool Deals (${new Date(lastChecked + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}) | ${site.siteName}`,
    description: site.description,
    canonical: abs('/'),
    body, schema
  }));
}

// Deal pages
for (const d of deals) {
  const related = deals.filter(x => x.category === d.category && x.slug !== d.slug).slice(0, 3);
  const body = `
<div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${href('/')}">Deals</a> <span>/</span> <a href="${href(`/#${d.category}`)}">${esc(catName(d.category))}</a> <span>/</span> <span>${esc(d.name)}</span></nav>
  <article class="deal">
    <header class="deal-head">
      ${logo(d, 'lg')}
      <div>
        <h1>${esc(d.name)} ${hasDeal(d) ? 'Deal' : 'Pricing'}</h1>
        <p class="deal-headline">${esc(d.headline)}</p>
      </div>
      ${hasDeal(d) ? `<span class="badge badge-lg">${esc(d.badge)}</span>` : ''}
    </header>
    <div class="deal-body">
      <section class="deal-main">
        <h2>The offer</h2>
        <p>${esc(d.details)}</p>
        ${d.plans && d.plans.length ? `<table class="plans"><thead><tr><th>Plan</th><th>Deal price</th><th>Details</th></tr></thead><tbody>${d.plans.map(p => `<tr><td>${esc(p.name)}</td><td><strong>${esc(p.price)}</strong></td><td>${esc(p.note)}</td></tr>`).join('')}</tbody></table>` : ''}
        ${d.coupon ? `<div class="coupon"><span>Coupon code</span><code>${esc(d.coupon)}</code></div>` : ''}
        ${d.perks.length ? `<h2>What you also get</h2><ul class="perks">${d.perks.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        <h2>About ${esc(d.name)}</h2>
        <p>${esc(d.summary)}</p>
        <p><strong>Best for:</strong> ${esc(d.best_for)}</p>
        <p>Want the full picture first? Read our <a href="${esc(d.review_url)}">${esc(d.name)} review</a>.</p>
        <h2>How to claim it</h2>
        <ol class="steps">
          <li>Click <em>${ctaLabel(d)}</em> to open the official ${esc(d.name)} site.</li>
          <li>Pick the plan and billing term that fit you.${d.coupon ? ` Enter <code>${esc(d.coupon)}</code> at checkout if it isn't applied for you.` : ''}</li>
          <li>Check the final price and the renewal price before you pay.</li>
        </ol>
      </section>
      <aside class="deal-side">
        <div class="side-box">
          ${hasDeal(d) ? `<p class="side-badge">${esc(d.badge)}</p>` : '<p class="side-badge side-badge-muted">No confirmed discount</p>'}
          <p class="side-headline">${esc(d.headline)}</p>
          <a class="btn ${hasDeal(d) ? 'btn-primary' : 'btn-secondary'} btn-block" href="${esc(d.go_url)}" rel="${ctaRel(d)}" target="_blank">${ctaLabel(d)}</a>
          <a class="btn btn-ghost btn-block" href="${esc(d.review_url)}">Read the review</a>
          <p class="source">${sourceLine(d)}</p>
        </div>
      </aside>
    </div>
  </article>
  ${related.length ? `<section class="related"><h2>More ${esc(catName(d.category))} deals</h2><div class="grid">${related.map(card).join('\n')}</div></section>` : ''}
</div>`;

  const product = {
    '@context': 'https://schema.org', '@type': 'Product', name: d.name, description: d.summary,
    category: catName(d.category), url: abs(`/deals/${d.slug}/`),
    review: { '@type': 'Review', url: d.review_url, author: { '@type': 'Organization', name: 'OnlineDecoded' } }
  };
  const schema = [product, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Deals', item: abs('/') },
      { '@type': 'ListItem', position: 2, name: d.name, item: abs(`/deals/${d.slug}/`) }
    ]
  }];
  const title = hasDeal(d)
    ? `${d.name} Deal: ${d.headline} | ${site.siteName}`
    : `${d.name} Pricing: See the Current Offer | ${site.siteName}`;
  let description = `${d.headline}. ${d.summary}`;
  if (description.length > 158) description = description.slice(0, 155).replace(/[\s,.;:]+\S*$/, '') + '...';
  const dir = path.join(OUT, 'deals', d.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), layout({ title, description, canonical: abs(`/deals/${d.slug}/`), body, schema, ogType: 'article' }));
}

// 404, sitemap, robots
fs.writeFileSync(path.join(OUT, '404.html'), layout({
  title: `Page not found | ${site.siteName}`, description: 'This page does not exist.', canonical: abs('/404.html'), schema: [],
  body: `<section class="wrap notfound"><h1>Page not found</h1><p>The deal you are looking for may have ended. <a href="${href('/')}">See all current deals</a>.</p></section>`
}));
const urls = ['/', ...deals.map(d => `/deals/${d.slug}/`)];
fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${abs(u)}</loc><lastmod>${lastChecked}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);

console.log(`Built ${deals.length} deal pages (${dealCount} with confirmed offers) into dist/`);
