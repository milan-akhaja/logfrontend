/**
 * Server-rendered <head> and fallback content for every page.
 *
 * The site is a browser-only React app, so the HTML file on its own is an empty
 * shell: search engines see no product and WhatsApp / Instagram link previews
 * show the homepage for every link. vercel.json sends page requests here. This
 * takes the built index.html, fills in the real title, description, canonical,
 * Open Graph / Twitter tags and Product structured data, and puts readable
 * content inside #root. React replaces that content as soon as it loads.
 *
 * Every figure comes from the same /api/products response the site itself uses.
 * If anything goes wrong - template missing, API slow or down - the visitor gets
 * exactly the page they got before this existed.
 */

import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://logcloth.com';
const API_URL = 'https://api.logcloth.com/api/products';
const DROP_NAME = 'No Permission 3.0';
const DROP_PIECES = 40;
const HOME_TITLE = 'logcloth | Oversized Streetwear Tees, Free Shipping & COD';
const DESCRIPTION_MAX = 155;
const PRODUCTS_TTL_MS = 60 * 1000;
const API_TIMEOUT_MS = 2500;

// Same titles and descriptions the React routes set in App.jsx, so the HTML a
// crawler reads matches what the page says once JavaScript runs.
const STATIC_PAGES = {
  '/shop': ['Shop Unisex Oversized T-Shirts & Streetwear | logcloth', 'Shop unisex oversized graphic t-shirts and streetwear in India. Heavyweight 240 GSM cotton tees for men and women. Delivered across India.'],
  '/new-in': ['New In - Latest logcloth Streetwear Drops', 'Explore the newest logcloth streetwear drops, oversized graphic T-shirts, fresh fits, and limited collection releases across India.'],
  '/our-mission': ['Our Mission - Streetwear With a Conscience | logcloth', 'logcloth is premium Indian streetwear founded in 2026 in Ahmedabad by Sahaj Rasadiya, with Rs. 23 from every product sold donated to charity.'],
  '/log-book': ['LOG Book - Streetwear Stories & Lookbook | logcloth', 'Explore the logcloth LOG Book for streetwear styling guides, drop stories, lookbook editorials, and social impact updates across India.'],
  '/reviews': ['Customer Reviews | logcloth', 'Read what customers say about logcloth oversized streetwear, or write your own review.'],
  '/refund-policy': ['Refund & Exchange Policy | logcloth', 'Read the logcloth return, refund, exchange, and charity donation policy for streetwear orders across India. 100% complimentary doorstep size exchanges.'],
  '/make-return': ['Make a Return or Exchange | logcloth', 'Request a logcloth return, refund, or size exchange for eligible orders within the return window. Free doorstep pickup and exchange across India.'],
  '/shipping-policy': ['Shipping Policy | logcloth', 'Read logcloth shipping timelines, delivery details, order dispatch estimates, and customer support information for streetwear orders across India.'],
  '/faqs': ['FAQs - Questions & Answers | logcloth', 'Answers to common logcloth questions about orders, sizing, shipping timelines, returns, exchanges, and the Rs. 23 charity donation on every item.'],
  '/terms': ['Terms & Conditions | logcloth', 'Read the official logcloth terms and conditions for streetwear orders, payments, promotional offers, returns, deliveries, and use of logcloth.com.'],
  '/privacy-policy': ['Privacy Policy | logcloth', 'Read how logcloth collects, uses, protects, and retains customer information for streetwear orders, deliveries, returns, and customer support.']
};

const BLOGS_API_URL = 'https://api.logcloth.com/api/blogs';
const HERO_API_URL = 'https://api.logcloth.com/api/hero-config';
// Matches MOBILE_BREAKPOINT in src/hooks/useIsMobile.js.
const MOBILE_MEDIA = '(max-width: 767px)';
const DESKTOP_MEDIA = '(min-width: 768px)';

let template = null;
let productsCache = null; // { at, data }
let blogsCache = null; // { at, data }
let heroCache = null; // { at, data }

function loadTemplate() {
  if (template) return template;
  const candidates = [
    path.join(process.cwd(), 'dist', 'shell.html'),
    new URL('../dist/shell.html', import.meta.url)
  ];
  for (const candidate of candidates) {
    try {
      template = fs.readFileSync(candidate, 'utf8');
      return template;
    } catch { /* try the next location */ }
  }
  return null;
}

async function loadProducts() {
  if (productsCache && Date.now() - productsCache.at < PRODUCTS_TTL_MS) return productsCache.data;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetch(API_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`products ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('products not a list');
    productsCache = { at: Date.now(), data };
    return data;
  } catch {
    // A stale list beats no list; null means "unknown", never "empty shop".
    return productsCache ? productsCache.data : null;
  } finally {
    clearTimeout(timer);
  }
}

async function loadBlogs() {
  if (blogsCache && Date.now() - blogsCache.at < PRODUCTS_TTL_MS) return blogsCache.data;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetch(BLOGS_API_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`blogs ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('blogs not a list');
    blogsCache = { at: Date.now(), data };
    return data;
  } catch {
    return blogsCache ? blogsCache.data : null;
  } finally {
    clearTimeout(timer);
  }
}

async function loadHero() {
  if (heroCache && Date.now() - heroCache.at < PRODUCTS_TTL_MS) return heroCache.data;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetch(HERO_API_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`hero ${response.status}`);
    const data = await response.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('hero not an object');
    heroCache = { at: Date.now(), data };
    return data;
  } catch {
    return heroCache ? heroCache.data : null;
  } finally {
    clearTimeout(timer);
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function jsonLdScript(data) {
  // "<" escaped so product text can never close the script tag.
  return `<script type="application/ld+json" data-seo="page-jsonld">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

function truncate(text, max) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : cut.length)}…`;
}

function formatInr(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

// Must stay identical to productSlug in src/lib/products.js.
function productSlug(product) {
  const slug = String(product?.name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || String(product?.id ?? '');
}

function productPath(product) {
  return `/product/${encodeURIComponent(productSlug(product))}`;
}

function colourOf(product) {
  const colour = Array.isArray(product.colors) ? product.colors.find(Boolean) : '';
  return colour ? String(colour).trim().toLowerCase() : '';
}

function isDropProduct(product) {
  return Number(product?.piecesTotal || 0) > 0;
}

function productImages(product) {
  const list = Array.isArray(product.imageUrls) && product.imageUrls.length ? product.imageUrls : [product.imageUrl];
  return [...new Set(list.filter((url) => typeof url === 'string' && /^https?:\/\//.test(url)))];
}

// What the customer pays right now: the pre-order price inside the window.
function currentPrice(product) {
  return product.preorderPrice !== null && product.preorderPrice !== undefined
    ? Number(product.preorderPrice)
    : Number(product.price || 0);
}

// PreOrder for the whole drop until the window closes, InStock after it,
// SoldOut once every numbered piece is claimed. Keep in step with
// ProductDetail.jsx, which sets the same data once JavaScript runs.
function availabilityOf(product) {
  if (product.isPreorder === true) {
    if (product.soldOut === true) return 'SoldOut';
    return product.preorderPhase === 'after' ? 'InStock' : 'PreOrder';
  }
  return Number(product.stock || 0) > 0 ? 'InStock' : 'OutOfStock';
}

const AVAILABILITY_LABEL = { PreOrder: 'Pre-order', InStock: 'In stock', SoldOut: 'Sold out', OutOfStock: 'Out of stock' };

function availabilityLabelOf(product) {
  const availability = availabilityOf(product);
  if (isDropProduct(product) && product.preorderPhase === 'after' && availability === 'InStock') {
    return 'New Drop';
  }
  return AVAILABILITY_LABEL[availability] || 'In stock';
}

function productTitle(product) {
  return isDropProduct(product)
    ? `${product.name} — ${/oversized/i.test(product.name) ? '240 GSM' : 'Oversized 240 GSM Tee'} | logcloth`
    : `${product.name} | logcloth`;
}

function productDescription(product) {
  const colour = colourOf(product);
  if (isDropProduct(product)) {
    const total = Number(product.piecesTotal || DROP_PIECES);
    return truncate(
      `${product.name} — ${/oversized/i.test(product.name) ? `unisex fit${colour ? ` in ${colour}` : ''}` : `unisex oversized ${colour ? `${colour} ` : ''}tee`}, 240 GSM cotton, for men and women. One of ${total} numbered pieces from the ${DROP_NAME} drop.`,
      DESCRIPTION_MAX
    );
  }
  return truncate(
    `${product.name}${colour ? ` in ${colour}` : ''} — unisex tee from logcloth. Heavyweight 240 GSM cotton streetwear for men and women. ${product.description || product.desc || ''}`,
    DESCRIPTION_MAX
  );
}

function imageAlt(product) {
  const colour = colourOf(product);
  return colour ? `${product.name} – ${colour}` : product.name;
}

// Shipping and returns, exactly as the policy states and nothing more.
// Drop pieces are exchange-only: schema.org has no "exchange only" category,
// and a 7-day window with an exchange refund type can be shown by Google as
// "7-day returns", which would be false. NotPermitted is the honest choice;
// the size exchange is explained on the page itself.
// Normal products: 7-day window; the ₹23 kept from a customer-initiated
// refund is the closest thing schema.org has to it, a restocking fee; a
// defective item comes back free (full refund when the fault is ours).
// Delivery time and return method are left out - the policy does not state them.
function offerPolicies(product) {
  const returnPolicy = product.isPreorder === true
    ? {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'IN',
      returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
      merchantReturnLink: `${SITE_URL}/refund-policy`
    }
    : {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'IN',
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 7,
      restockingFee: { '@type': 'MonetaryAmount', value: 23, currency: 'INR' },
      itemDefectReturnFees: 'https://schema.org/FreeReturn',
      merchantReturnLink: `${SITE_URL}/refund-policy`
    };
  return {
    shippingDetails: {
      '@type': 'OfferShippingDetails',
      shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'INR' },
      shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' }
    },
    hasMerchantReturnPolicy: returnPolicy
  };
}

function productJsonLd(product, url) {
  const images = productImages(product);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: images.length ? images : [`${SITE_URL}/logo-512.png`],
    description: productDescription(product),
    sku: String(product.id),
    audience: {
      '@type': 'PeopleAudience',
      suggestedGender: 'unisex'
    },
    ...(colourOf(product) ? { color: colourOf(product) } : {}),
    brand: { '@type': 'Brand', name: 'logcloth' },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'INR',
      price: currentPrice(product),
      availability: `https://schema.org/${availabilityOf(product)}`,
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${SITE_URL}/#organization` },
      ...offerPolicies(product)
    }
  };
}

function breadcrumbJsonLd(product, url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'logcloth', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_URL}/shop` },
      { '@type': 'ListItem', position: 3, name: product.name, item: url }
    ]
  };
}

// Same phone-sized copies the app asks for (src/lib/urls.js), so the browser
// downloads one image here and reuses it when React takes over the page.
function srcSetAttr(url) {
  if (!/\/uploads\/[^?#]+\.webp$/i.test(url) || /-\d+w\.webp$/i.test(url)) return '';
  const set = [400, 800]
    .map((width) => `${url.replace(/\.webp$/i, `-${width}w.webp`)} ${width}w`)
    .concat(`${url} 1600w`)
    .join(', ');
  return ` srcset="${escapeHtml(set)}" sizes="(max-width: 768px) 100vw, 50vw"`;
}

function productBody(product) {
  const price = currentPrice(product);
  const original = Number(product.price || 0);
  const alt = imageAlt(product);
  const details = String(product.details || '').split('\n').map((line) => line.trim()).filter(Boolean);
  const dropTotal = Number(product.piecesTotal || 0);
  // Offline sales only reduce size stock, so cap the pieces left at the stock.
  const sizeStock = product.sizes && typeof product.sizes === 'object' && !Array.isArray(product.sizes)
    ? Object.values(product.sizes).reduce((sum, count) => sum + Math.max(0, Number(count) || 0), 0)
    : Number(product.stock ?? Infinity);
  const left = Math.min(Math.max(0, dropTotal - Number(product.piecesClaimed || 0)), sizeStock);
  const claimed = dropTotal > 0
    ? `<p>${left} of ${dropTotal} left</p>`
    : '';
  return `<main>
  <p><a href="/">logcloth</a></p>
  <article>
    <h1>${escapeHtml(product.name)}</h1>
    <p>${escapeHtml(formatInr(price))}${price !== original ? ` <s>${escapeHtml(formatInr(original))}</s>` : ''} · ${escapeHtml(availabilityLabelOf(product))}</p>
    ${isDropProduct(product) ? `<p>Unisex oversized tee · 240 GSM · ${dropTotal || DROP_PIECES} numbered pieces · ${escapeHtml(DROP_NAME)} · For men and women</p>${claimed}` : '<p>Unisex graphic tee · Heavyweight 240 GSM cotton · For men and women</p>'}
    ${product.description ? `<p>${escapeHtml(product.description)}</p>` : ''}
    ${details.length ? `<ul>${details.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>` : ''}
    ${productImages(product).map((url, index) => `<img src="${escapeHtml(url)}"${srcSetAttr(url)} alt="${escapeHtml(alt)}"${index ? ' loading="lazy"' : ' fetchpriority="high"'}>`).join('\n    ')}
  </article>
</main>`;
}

function homeBody(products, description, heading = 'logcloth') {
  const items = (products || []).map((product) => {
    const price = currentPrice(product);
    return `<li><a href="${productPath(product)}">${escapeHtml(product.name)}</a> — ${escapeHtml(formatInr(price))} · ${escapeHtml(availabilityLabelOf(product))}</li>`;
  });
  return `<main>
  <h1>${escapeHtml(heading)}</h1>
  <p>${escapeHtml(description)}</p>
  ${items.length ? `<ul>${items.join('')}</ul>` : ''}
</main>`;
}

// The product list on the home and shop pages, as Google reads it.
function itemListJsonLd(products, url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    url,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${SITE_URL}${productPath(product)}`,
      name: product.name
    }))
  };
}

function setTitle(html, title) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="title" content="[^"]*">/, `<meta name="title" content="${escapeHtml(title)}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${escapeHtml(title)}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${escapeHtml(title)}">`);
}

function setDescription(html, description) {
  return html
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeHtml(description)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${escapeHtml(description)}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${escapeHtml(description)}">`);
}

function setUrl(html, url) {
  return html
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${escapeHtml(url)}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${escapeHtml(url)}">`)
    .replace(/<meta name="twitter:url" content="[^"]*">/, `<meta name="twitter:url" content="${escapeHtml(url)}">`);
}

function setImage(html, image, alt) {
  return html
    .replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${escapeHtml(image)}">\n  <meta property="og:image:alt" content="${escapeHtml(alt)}">`)
    .replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${escapeHtml(image)}">`);
}

function setRobots(html, content) {
  return html.replace(/<meta name="robots" content="[^"]*">/, `<meta name="robots" content="${content}">`);
}

// Same phone-sized copies and "sizes" the hero <img> uses in Shop.jsx, so the
// preloaded file is the one the page picks and nothing downloads twice.
function heroPreloadTag(url, media) {
  if (typeof url !== 'string' || !/^https?:\/\//.test(url)) return '';
  const set = /\/uploads\/[^?#]+\.webp$/i.test(url) && !/-\d+w\.webp$/i.test(url)
    ? [400, 800].map((width) => `${url.replace(/\.webp$/i, `-${width}w.webp`)} ${width}w`).concat(`${url} 1600w`).join(', ')
    : '';
  return `  <link rel="preload" as="image" media="${media}" href="${escapeHtml(url)}"${set ? ` imagesrcset="${escapeHtml(set)}" imagesizes="100vw"` : ''} fetchpriority="high">`;
}

// First hero image per device, chosen with the same rules as Shop.jsx.
function heroFirstImage(hero, type, slides, single) {
  const list = Array.isArray(slides) && slides.length ? slides : [single].filter(Boolean);
  if (type === 'slideshow') return list[0] || '';
  if (type === 'image') return single || list[0] || '';
  return '';
}

// Hero data for the app's first render (Shop.jsx reads window.__LOG_HERO__),
// plus a preload for the first hero image of each device size.
function heroHeadTags(hero) {
  const mobile = heroFirstImage(hero, hero.mobileMediaType, hero.mobileSlides, hero.mobileImageUrl || hero.bgImage);
  const desktop = heroFirstImage(hero, hero.desktopMediaType, hero.desktopSlides, hero.bgImage);
  return [
    `  <script>window.__LOG_HERO__=${JSON.stringify(hero).replace(/</g, '\\u003c')}</script>`,
    heroPreloadTag(mobile, MOBILE_MEDIA),
    heroPreloadTag(desktop, DESKTOP_MEDIA)
  ].filter(Boolean).join('\n');
}

function addToHead(html, extra) {
  return html.replace('</head>', `${extra}\n</head>`);
}

// The crawler copy stays in the page but is visually hidden, so shoppers never
// see an unstyled list while the app loads; React replaces it on mount.
const CRAWLER_COPY_STYLE = '<style>.crawler-copy{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}</style>';

function setBody(html, content) {
  return addToHead(html, CRAWLER_COPY_STYLE)
    .replace('<div id="root"></div>', `<div id="root"><div class="crawler-copy">${content}</div></div>`);
}

function templateDescription(html) {
  const match = html.match(/<meta name="description" content="([^"]*)">/);
  return match ? match[1].replace(/&amp;/g, '&') : '';
}

function normalisePath(raw) {
  let value = String(raw || '/');
  try { value = decodeURIComponent(value); } catch { /* keep as sent */ }
  value = `/${value.replace(/^\/+/, '')}`.split('?')[0];
  return value.length > 1 ? value.replace(/\/+$/, '') : '/';
}

async function renderPage(pagePath) {
  const base = loadTemplate();
  if (!base) return null;

  if (pagePath === '/') {
    const heroPromise = loadHero();
    const products = await loadProducts();
    const hero = await heroPromise;
    let html = setTitle(base, HOME_TITLE);
    html = setUrl(html, `${SITE_URL}/`);
    if (hero) html = addToHead(html, heroHeadTags(hero));
    if (products && products.length) html = addToHead(html, `  ${jsonLdScript(itemListJsonLd(products, `${SITE_URL}/`))}`);
    html = setBody(html, homeBody(products, templateDescription(base)));
    return { status: 200, html };
  }

  // Shop used to reach crawlers as an empty page; give it the same product
  // list as the home page.
  if (pagePath === '/shop') {
    const [title, description] = STATIC_PAGES['/shop'];
    const products = await loadProducts();
    let html = setTitle(base, title);
    html = setDescription(html, description);
    html = setUrl(html, `${SITE_URL}/shop`);
    if (products && products.length) {
      html = addToHead(html, `  ${jsonLdScript(itemListJsonLd(products, `${SITE_URL}/shop`))}`);
      html = setBody(html, homeBody(products, description, 'Shop'));
    }
    return { status: 200, html };
  }

  const productMatch = pagePath.match(/^\/product\/([^/]+)$/);
  if (productMatch) {
    const products = await loadProducts();
    // Product list unavailable: serve the plain shell rather than a false 404.
    if (!products) return { status: 200, html: setUrl(base, `${SITE_URL}${pagePath}`) };
    const param = productMatch[1];
    const product = products.find((p) => productSlug(p) === param)
      || products.find((p) => String(p.id) === param);
    if (!product) return notFound(base);
    // Old id URL: send browsers and search engines to the name URL for good.
    if (productSlug(product) !== param) return { status: 301, location: productPath(product) };
    const url = `${SITE_URL}${productPath(product)}`;
    const images = productImages(product);
    let html = setTitle(base, productTitle(product));
    html = setDescription(html, productDescription(product));
    html = setUrl(html, url);
    if (images[0]) html = setImage(html, images[0], imageAlt(product));
    html = html.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="product">');
    html = addToHead(html, [
      `  <meta property="product:price:amount" content="${currentPrice(product)}">`,
      '  <meta property="product:price:currency" content="INR">',
      `  ${jsonLdScript(productJsonLd(product, url))}`,
      `  ${jsonLdScript(breadcrumbJsonLd(product, url))}`
    ].join('\n'));
    html = setBody(html, productBody(product));
    return { status: 200, html };
  }

  if (STATIC_PAGES[pagePath]) {
    const [title, description] = STATIC_PAGES[pagePath];
    let html = setTitle(base, title);
    html = setDescription(html, description);
    html = setUrl(html, `${SITE_URL}${pagePath}`);
    return { status: 200, html };
  }

  if (pagePath === '/admin') {
    return { status: 200, html: setRobots(setUrl(base, `${SITE_URL}/admin`), 'noindex, nofollow') };
  }

  const blogMatch = pagePath.match(/^\/blog\/([^/]+)$/);
  if (blogMatch) {
    const blogs = await loadBlogs();
    if (!blogs) return { status: 200, html: setUrl(base, `${SITE_URL}${pagePath}`) };
    const blog = blogs.find((b) => String(b.id) === blogMatch[1]);
    if (!blog) return notFound(base);
    const url = `${SITE_URL}/blog/${encodeURIComponent(blog.id)}`;
    const title = blog.metaTitle || truncate(`${blog.title} — LOG Book | logcloth`, 60);
    const desc = blog.metaDescription || truncate(
      (Array.isArray(blog.content) ? blog.content.map(c => c.text).filter(Boolean).join(' ') : String(blog.content || '')),
      DESCRIPTION_MAX
    ) || 'Read the latest logcloth streetwear story, lookbook entry, and social impact update.';
    const image = blog.coverImage || blog.image || `${SITE_URL}/logo-512.png`;
    let html = setTitle(base, title);
    html = setDescription(html, desc);
    html = setUrl(html, url);
    html = setImage(html, image, blog.title);
    html = html.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">');
    const blogJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: blog.title,
      description: desc,
      image,
      datePublished: blog.date,
      dateModified: blog.date,
      author: { '@type': 'Organization', name: blog.author || 'logcloth' },
      publisher: {
        '@type': 'Organization',
        name: 'logcloth',
        logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo-512.png` }
      },
      mainEntityOfPage: url
    };
    html = addToHead(html, `  ${jsonLdScript(blogJsonLd)}`);
    const blogBody = `<main>
  <p><a href="/log-book">LOG Book</a></p>
  <article>
    <h1>${escapeHtml(blog.title)}</h1>
    <p>${escapeHtml(desc)}</p>
  </article>
</main>`;
    html = setBody(html, blogBody);
    return { status: 200, html };
  }

  return notFound(base);
}

// Real 404 status. The body is still the app, which shows its own Not Found page.
function notFound(base) {
  let html = setTitle(base, 'Page not found | logcloth');
  html = setRobots(html, 'noindex, follow');
  html = html.replace(/\s*<link rel="canonical" href="[^"]*">/, '');
  return { status: 404, html };
}

async function renderSitemap() {
  const [products, blogs] = await Promise.all([loadProducts(), loadBlogs()]);
  const staticPaths = ['/', ...Object.keys(STATIC_PAGES).filter(p => p !== '/new-in')];
  const urls = staticPaths.map((pagePath) => `  <url><loc>${SITE_URL}${pagePath}</loc></url>`);
  for (const product of products || []) {
    const lastmod = product.updated_at ? String(product.updated_at).slice(0, 10) : '';
    urls.push(`  <url><loc>${SITE_URL}${productPath(product)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`);
  }
  for (const blog of blogs || []) {
    const lastmod = blog.date ? String(blog.date).slice(0, 10) : '';
    urls.push(`  <url><loc>${SITE_URL}/blog/${encodeURIComponent(blog.id)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

// Google Merchant Center feed: one item per size, grouped by design, built from
// the same product data as the pages. Prices are what the customer pays today,
// with no "was" price. Shipping is set in Merchant Center, not here.
// Designs still in the pre-order window are left out: Google needs a ship date
// for pre-orders and the site does not have one.
const FEED_CATEGORY = '212'; // Apparel & Accessories > Clothing > Shirts & Tops
// Kept off Google Shopping: designs that use another company's trademark in
// the name or print, which Google can reject or count against the account.
const FEED_EXCLUDED_IDS = new Set(['product-1782288338491']); // LOG Porsche 911 T-shirt

function feedColour(product) {
  const colour = colourOf(product).replace(/s$/, '');
  return colour ? colour.charAt(0).toUpperCase() + colour.slice(1) : '';
}

function feedDescription(product) {
  const text = [product.description, product.details]
    .map((part) => String(part || '').trim())
    .filter(Boolean)
    .join('\n');
  return (text || productDescription(product)).slice(0, 5000);
}

function feedItems(product) {
  if (FEED_EXCLUDED_IDS.has(String(product.id))) return [];
  const availability = availabilityOf(product);
  if (availability === 'PreOrder') return [];
  const images = productImages(product);
  if (!images.length) return [];
  // Nothing left in any size (a sold one-off): nothing to list.
  if (!(Number(product.stock || 0) > 0)) return [];
  const sizes = product.sizes && typeof product.sizes === 'object' && !Array.isArray(product.sizes)
    ? Object.entries(product.sizes)
    : [];
  const colour = feedColour(product);
  const link = `${SITE_URL}${productPath(product)}`;
  const description = feedDescription(product);
  const price = `${currentPrice(product).toFixed(2)} INR`;
  return sizes.map(([size, count]) => {
    const inStock = availability === 'InStock' && Number(count) > 0;
    const tags = [
      ['g:id', `${product.id}-${size}`],
      ['g:item_group_id', product.id],
      ['g:title', `${product.name}${colour ? ` - ${colour}` : ''} - Size ${size}`],
      ['g:description', description],
      ['g:link', link],
      ['g:image_link', images[0]],
      ...images.slice(1, 11).map((url) => ['g:additional_image_link', url]),
      ['g:availability', inStock ? 'in_stock' : 'out_of_stock'],
      ['g:price', price],
      ['g:brand', 'logcloth'],
      ['g:condition', 'new'],
      ['g:identifier_exists', 'no'],
      ['g:google_product_category', FEED_CATEGORY],
      ['g:gender', 'unisex'],
      ['g:age_group', 'adult'],
      ...(colour ? [['g:color', colour]] : []),
      ['g:size', size]
    ];
    return `    <item>\n${tags.map(([tag, value]) => `      <${tag}>${escapeHtml(value)}</${tag}>`).join('\n')}\n    </item>`;
  });
}

async function renderMerchantFeed() {
  const products = await loadProducts();
  if (!products) return null;
  const items = products.flatMap(feedItems);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>logcloth</title>
    <link>${SITE_URL}/</link>
    <description>logcloth products</description>
${items.join('\n')}
  </channel>
</rss>
`;
}

// The build renames dist/index.html to dist/shell.html so that "/" is no longer
// a static file and goes through this function like every other page.
// Last resort if the bundled copy of shell.html is ever missing: the same file
// is also served as a plain static file, so fetch it once and keep it. Without
// this a missing template would take every page down instead of just losing
// the extra tags.
async function ensureTemplate(req) {
  if (loadTemplate()) return;
  const host = req.headers?.['x-forwarded-host'] || req.headers?.host;
  if (!host) return;
  try {
    const response = await fetch(`https://${host}/shell.html`);
    if (response.ok) template = await response.text();
  } catch { /* stays null; the handler reports it */ }
}

export default async function handler(req, res) {
  const query = req.query || {};
  await ensureTemplate(req);
  try {
    if (query.sitemap) {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
      res.status(200).send(await renderSitemap());
      return;
    }

    if (query.feed) {
      const feed = await renderMerchantFeed();
      if (!feed) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(503).send('Feed unavailable');
        return;
      }
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=900, stale-while-revalidate=900');
      res.status(200).send(feed);
      return;
    }

    const page = await renderPage(normalisePath(query.p));
    if (page && page.location) {
      const search = new URLSearchParams(Object.entries(query).filter(([key]) => key !== 'p')).toString();
      res.setHeader('Location', `${page.location}${search ? `?${search}` : ''}`);
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
      res.status(page.status).end();
      return;
    }
    const html = page ? page.html : loadTemplate();
    if (!html) {
      res.status(500).send('Page unavailable');
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
    res.status(page ? page.status : 200).send(html);
  } catch {
    const fallback = loadTemplate();
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    if (fallback) {
      res.status(200).send(fallback);
    } else {
      res.status(500).send('Page unavailable');
    }
  }
}
