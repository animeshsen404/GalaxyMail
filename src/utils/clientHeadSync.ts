import type { ResolvedSeoMeta } from './seoEngine';

function upsertMetaByName(name: string, content: string): void {
  const existing = document.head.querySelector(`meta[name="${name}"]`);
  if (!content) {
    if (existing) existing.remove();
    return;
  }
  const el = existing ?? document.createElement('meta');
  el.setAttribute('name', name);
  el.setAttribute('content', content);
  if (!existing) {
    document.head.appendChild(el);
  }
}

function upsertMetaByProperty(property: string, content: string): void {
  const existing = document.head.querySelector(`meta[property="${property}"]`);
  if (!content) {
    if (existing) existing.remove();
    return;
  }
  const el = existing ?? document.createElement('meta');
  el.setAttribute('property', property);
  el.setAttribute('content', content);
  if (!existing) {
    document.head.appendChild(el);
  }
}

function upsertCanonicalLink(href: string): void {
  const existing = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    if (existing) existing.remove();
    return;
  }
  const el = existing ?? document.createElement('link');
  el.setAttribute('rel', 'canonical');
  el.setAttribute('href', href);
  if (!existing) {
    document.head.appendChild(el);
  }
}

export function syncDocumentSeoHead(meta: ResolvedSeoMeta): void {
  if (typeof document === 'undefined') return;

  document.title = meta.title;
  upsertMetaByName('description', meta.description);
  upsertMetaByName('robots', meta.robots);
  upsertMetaByName('keywords', meta.keywords);
  upsertMetaByName('google-site-verification', meta.googleSiteVerification);

  upsertCanonicalLink(meta.canonicalUrl);

  upsertMetaByProperty('og:type', meta.ogType);
  upsertMetaByProperty('og:site_name', meta.ogSiteName);
  upsertMetaByProperty('og:url', meta.canonicalUrl);
  upsertMetaByProperty('og:title', meta.ogTitle);
  upsertMetaByProperty('og:description', meta.ogDescription);
  upsertMetaByProperty('og:image', meta.ogImageUrl);

  upsertMetaByName('twitter:card', meta.twitterCard);
  upsertMetaByName('twitter:title', meta.ogTitle);
  upsertMetaByName('twitter:description', meta.ogDescription);
  upsertMetaByName('twitter:image', meta.ogImageUrl);
  upsertMetaByName('twitter:site', meta.twitterHandle);
  upsertMetaByName('google-adsense-account', meta.adsenseAccountMeta);

  const existingAdsenseScript = document.head.querySelector(
    'script[data-galaxymail-adsense="true"]'
  ) as HTMLScriptElement | null;
  if (meta.adsenseScriptClient) {
    const desiredSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      meta.adsenseScriptClient
    )}`;
    if (!existingAdsenseScript) {
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = desiredSrc;
      script.setAttribute('data-galaxymail-adsense', 'true');
      document.head.appendChild(script);
    } else if (existingAdsenseScript.src !== desiredSrc) {
      existingAdsenseScript.src = desiredSrc;
    }
  } else if (existingAdsenseScript) {
    existingAdsenseScript.remove();
  }

  if (meta.ogType === 'article' && meta.articlePublishedTime) {
    upsertMetaByProperty('article:published_time', meta.articlePublishedTime);
    upsertMetaByProperty('article:modified_time', meta.articleModifiedTime ?? '');
    upsertMetaByProperty('article:section', meta.articleSection ?? '');
  } else {
    upsertMetaByProperty('article:published_time', '');
    upsertMetaByProperty('article:modified_time', '');
    upsertMetaByProperty('article:section', '');
  }

  const existingScripts = document.head.querySelectorAll('script[type="application/ld+json"]');
  existingScripts.forEach((node) => node.remove());

  for (const block of meta.jsonLdBlocks) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-galaxymail-seo', 'true');
    script.textContent = JSON.stringify(block);
    document.head.appendChild(script);
  }
}
