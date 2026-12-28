import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_URL = 'https://logcloth.com';
const DEFAULT_TITLE = 'logcloth | Oversized Streetwear Tees, Free Shipping & COD';
const DEFAULT_DESCRIPTION = 'Unisex oversized graphic t-shirts & streetwear in India. Heavyweight 240 GSM cotton for men and women, in limited numbered drops. logcloth.com';
const DEFAULT_IMAGE = `${SITE_URL}/logo-512.png`;

function upsertMeta(selector, attributes) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement('meta');
    document.head.appendChild(element);
  }

  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
}

function removeMeta(selector) {
  const element = document.head.querySelector(selector);
  if (element) {
    element.remove();
  }
}

function upsertLink(rel, href) {
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', rel);
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

function upsertJsonLd(id, data) {
  let element = document.head.querySelector(`script[data-seo="${id}"]`);
  if (!element) {
    element = document.createElement('script');
    element.type = 'application/ld+json';
    element.setAttribute('data-seo', id);
    document.head.appendChild(element);
  }
  element.textContent = JSON.stringify(data);
}

export default function SEO({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  keywords = [],
  image = DEFAULT_IMAGE,
  type = 'website',
  noindex = false,
  canonicalPath,
  geoTitle,
  jsonLd
}) {
  const location = useLocation();
  const path = canonicalPath || `${location.pathname}${location.search}`;
  const canonicalUrl = `${SITE_URL}${path === '/' ? '/' : path}`;
  const fullTitle = title.toLowerCase().includes('logcloth')
    ? title
    : (title.length + 11 <= 60 ? `${title} | logcloth` : title);

  useEffect(() => {
    document.title = fullTitle;

    upsertMeta('meta[name="title"]', { name: 'title', content: fullTitle });
    upsertMeta('meta[name="description"]', { name: 'description', content: description });
    upsertMeta('meta[name="keywords"]', {
      name: 'keywords',
      content: Array.isArray(keywords) ? keywords.filter(Boolean).join(', ') : String(keywords || '')
    });
    if (geoTitle) {
      upsertMeta('meta[name="geo.title"]', { name: 'geo.title', content: geoTitle });
    } else {
      removeMeta('meta[name="geo.title"]');
    }
    upsertMeta('meta[name="robots"]', { name: 'robots', content: noindex ? 'noindex, nofollow' : 'index, follow' });

    upsertLink('canonical', canonicalUrl);

    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: type });
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: 'logcloth' });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image });

    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    upsertMeta('meta[name="twitter:url"]', { name: 'twitter:url', content: canonicalUrl });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image });

    if (jsonLd) {
      upsertJsonLd('page-jsonld', jsonLd);
    }
  }, [canonicalUrl, description, fullTitle, geoTitle, image, jsonLd, keywords, noindex, type]);

  return null;
}

export { DEFAULT_DESCRIPTION, DEFAULT_IMAGE, DEFAULT_TITLE, SITE_URL };
