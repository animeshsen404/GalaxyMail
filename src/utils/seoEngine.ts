import { SUPPORT_FAQS } from '../config/platformConfig.ts';
import type {
  BlogPost,
  CareerPosting,
  PublicSeoRouteKey,
  SiteSeoSettings,
} from '../types/galaxyMail.ts';
import { normalizeAdsensePublisherId } from './galaxyMailLogic.ts';

export interface ResolvedSeoMeta {
  httpStatus: number;
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'article';
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  ogSiteName: string;
  twitterCard: 'summary_large_image' | 'summary';
  twitterHandle: string;
  robots: string;
  keywords: string;
  googleSiteVerification: string;
  adsenseAccountMeta: string;
  adsenseScriptClient: string;
  articlePublishedTime?: string;
  articleModifiedTime?: string;
  articleSection?: string;
  jsonLdBlocks: Record<string, unknown>[];
  matchedPost: BlogPost | null;
}

export const PUBLIC_PAGE_PATHS: readonly PublicSeoRouteKey[] = [
  '/',
  '/features',
  '/dashboard',
  '/pricing',
  '/careers',
  '/blog',
  '/support',
  '/about',
  '/privacy-policy',
  '/terms',
  '/editorial-policy',
];

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export function resolveSiteOrigin(
  seo: SiteSeoSettings,
  requestOrigin?: string
): string {
  const configured = seo.baseUrl.trim();
  if (
    configured &&
    (configured.startsWith('https://') || configured.startsWith('http://'))
  ) {
    return stripTrailingSlash(configured);
  }
  if (
    requestOrigin &&
    (requestOrigin.startsWith('https://') || requestOrigin.startsWith('http://'))
  ) {
    return stripTrailingSlash(requestOrigin);
  }
  return 'https://scriptgalaxy.in';
}

export function toAbsoluteAssetUrl(url: string, origin: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  if (trimmed.startsWith('data:')) {
    return `${stripTrailingSlash(origin)}/assets/aistudio/image_1034b33e.png`;
  }
  return `${stripTrailingSlash(origin)}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatFullTitle(rawTitle: string, seo: SiteSeoSettings): string {
  const clean = rawTitle.trim();
  const suffix = seo.titleSuffix.trim();
  if (!suffix) return clean;
  if (clean.toLowerCase().includes(seo.siteName.trim().toLowerCase())) {
    return clean;
  }
  return `${clean} ${suffix}`;
}

export function resolveRouteSeoMeta(params: {
  pathname: string;
  seo: SiteSeoSettings;
  blogPosts: BlogPost[];
  careerPostings?: CareerPosting[];
  origin?: string;
}): ResolvedSeoMeta {
  const origin = resolveSiteOrigin(params.seo, params.origin);
  const rawPath = params.pathname.split('?')[0].split('#')[0] || '/';
  const cleanedPath = rawPath.replace(/\/+$/, '') || '/';
  const seo = params.seo;
  const normalizedPubId = normalizeAdsensePublisherId(seo.adsensePublisherId);
  const validPubId = /^ca-pub-\d{10,20}$/.test(normalizedPubId) ? normalizedPubId : '';
  const defaultOgAbs = toAbsoluteAssetUrl(
    seo.defaultOgImageUrl || '/assets/aistudio/image_1034b33e.png',
    origin
  );

  // Admin Portal must never be indexed by Google or serve AdSense ads
  if (cleanedPath === '/admin') {
    return {
      httpStatus: 200,
      title: `Admin Console — ${seo.siteName}`,
      description: 'Protected GalaxyMail Admin Studio.',
      canonicalUrl: `${origin}/admin`,
      ogType: 'website',
      ogTitle: `Admin Console — ${seo.siteName}`,
      ogDescription: 'Protected GalaxyMail Admin Studio.',
      ogImageUrl: defaultOgAbs,
      ogSiteName: seo.siteName,
      twitterCard: 'summary',
      twitterHandle: seo.twitterHandle,
      robots: 'noindex, nofollow',
      keywords: '',
      googleSiteVerification: '',
      adsenseAccountMeta: '',
      adsenseScriptClient: '',
      jsonLdBlocks: [],
      matchedPost: null,
    };
  }

  // Blog detail permalink: /blog/:slug
  if (cleanedPath.startsWith('/blog/')) {
    const slug = cleanedPath.slice('/blog/'.length).trim().toLowerCase();
    const post =
      params.blogPosts.find(
        (p) => p.status === 'published' && p.slug.toLowerCase() === slug
      ) ?? null;

    if (post) {
      const pageTitle = formatFullTitle(
        post.seo.metaTitle?.trim() || post.title,
        seo
      );
      const description =
        post.seo.metaDescription?.trim() || post.excerpt || seo.defaultDescription;
      const canonicalUrl = post.seo.canonicalUrl?.trim()
        ? post.seo.canonicalUrl.trim()
        : `${origin}/blog/${post.slug}`;
      const ogImageUrl = toAbsoluteAssetUrl(
        post.seo.ogImageUrl?.trim() || post.coverImageUrl || seo.defaultOgImageUrl,
        origin
      );
      const allowPostIndex = seo.allowIndexing && !post.seo.noIndex;

      const blogPostingSchema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description,
        image: ogImageUrl ? [ogImageUrl] : undefined,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt || post.publishedAt,
        articleSection: post.category,
        keywords: post.seo.focusKeyword || post.category,
        author: {
          '@type': 'Person',
          name: post.authorName,
          jobTitle: post.authorRole,
        },
        publisher: {
          '@type': 'Organization',
          name: seo.organizationName || seo.siteName,
          email: seo.organizationEmail,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
      };

      const breadcrumbSchema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${origin}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blog',
            item: `${origin}/blog`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: canonicalUrl,
          },
        ],
      };

      return {
        httpStatus: 200,
        title: pageTitle,
        description,
        canonicalUrl,
        ogType: 'article',
        ogTitle: pageTitle,
        ogDescription: description,
        ogImageUrl,
        ogSiteName: seo.siteName,
        twitterCard: 'summary_large_image',
        twitterHandle: seo.twitterHandle,
        robots: allowPostIndex
          ? 'index, follow, max-image-preview:large, max-snippet:-1'
          : 'noindex, nofollow',
        keywords: post.seo.focusKeyword || post.category,
        googleSiteVerification: seo.googleSiteVerification,
        adsenseAccountMeta: allowPostIndex ? validPubId : '',
        adsenseScriptClient:
          allowPostIndex && seo.adsenseAutoAdsEnabled && validPubId ? validPubId : '',
        articlePublishedTime: post.publishedAt,
        articleModifiedTime: post.updatedAt || post.publishedAt,
        articleSection: post.category,
        jsonLdBlocks: [blogPostingSchema, breadcrumbSchema],
        matchedPost: post,
      };
    }

    // Missing blog slug: return HTTP 404 + noindex so Googlebot does not record soft-404 errors or serve ads on missing pages
    return {
      httpStatus: 404,
      title: `Article Not Found — ${seo.siteName}`,
      description: seo.pages['/blog']?.description || seo.defaultDescription,
      canonicalUrl: `${origin}/blog`,
      ogType: 'website',
      ogTitle: `Article Not Found — ${seo.siteName}`,
      ogDescription: seo.pages['/blog']?.description || seo.defaultDescription,
      ogImageUrl: defaultOgAbs,
      ogSiteName: seo.siteName,
      twitterCard: 'summary',
      twitterHandle: seo.twitterHandle,
      robots: 'noindex, follow',
      keywords: '',
      googleSiteVerification: seo.googleSiteVerification,
      adsenseAccountMeta: '',
      adsenseScriptClient: '',
      jsonLdBlocks: [],
      matchedPost: null,
    };
  }

  const isKnownRoute = PUBLIC_PAGE_PATHS.includes(cleanedPath as PublicSeoRouteKey);
  const routeKey: PublicSeoRouteKey = isKnownRoute
    ? (cleanedPath as PublicSeoRouteKey)
    : '/';

  const pageOverride = seo.pages[routeKey] ?? seo.pages['/'];
  const canonicalPath = routeKey === '/' ? '/' : routeKey;
  const canonicalUrl = `${origin}${canonicalPath}`;
  const title = formatFullTitle(pageOverride.title, seo);
  const description = pageOverride.description || seo.defaultDescription;
  const ogImageUrl = toAbsoluteAssetUrl(
    pageOverride.ogImageUrl?.trim() || seo.defaultOgImageUrl,
    origin
  );

  const organizationSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: seo.organizationName || seo.siteName,
    url: `${origin}/`,
    email: seo.organizationEmail,
  };

  const websiteSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: seo.siteName,
    url: `${origin}/`,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${origin}/blog?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  const jsonLdBlocks: Record<string, unknown>[] = [organizationSchema, websiteSchema];

  if (routeKey === '/' || routeKey === '/features' || routeKey === '/pricing') {
    jsonLdBlocks.push({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: seo.siteName,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: `${origin}/`,
      description,
      offers: {
        '@type': 'Offer',
        price: '2999',
        priceCurrency: 'INR',
      },
    });
  }

  if (routeKey === '/' || routeKey === '/support') {
    jsonLdBlocks.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: SUPPORT_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    });
  }

  if (routeKey === '/about') {
    jsonLdBlocks.push({
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: pageOverride.title,
      description,
      url: canonicalUrl,
    });
  }

  if (routeKey === '/blog') {
    const published = params.blogPosts.filter((p) => p.status === 'published');
    jsonLdBlocks.push({
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: `${seo.siteName} Editorial Blog`,
      description,
      url: `${origin}/blog`,
      blogPost: published.slice(0, 12).map((post) => ({
        '@type': 'BlogPosting',
        headline: post.title,
        url: `${origin}/blog/${post.slug}`,
        datePublished: post.publishedAt,
      })),
    });
  }

  if (routeKey === '/careers') {
    const openRoles = (params.careerPostings ?? []).filter((role) => role.status === 'open');
    jsonLdBlocks.push({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${seo.siteName} Careers & Internships`,
      description,
      url: canonicalUrl,
    });
    for (const role of openRoles.slice(0, 12)) {
      jsonLdBlocks.push({
        '@context': 'https://schema.org',
        '@type': 'JobPosting',
        title: role.title,
        description: role.summary,
        datePosted: (role.createdAt || new Date().toISOString()).split('T')[0],
        employmentType:
          role.opportunityType === 'internship' ? 'INTERN' : 'FULL_TIME',
        hiringOrganization: {
          '@type': 'Organization',
          name: seo.organizationName || seo.siteName,
          sameAs: `${origin}/`,
        },
        jobLocationType: role.workMode === 'Remote' ? 'TELECOMMUTE' : undefined,
        jobLocation: {
          '@type': 'Place',
          address: {
            '@type': 'PostalAddress',
            addressLocality: role.location,
          },
        },
        url: `${origin}/careers#${role.slug}`,
      });
    }
  }

  if (routeKey !== '/') {
    const routeLabelMap: Record<Exclude<PublicSeoRouteKey, '/'>, string> = {
      '/features': 'Features',
      '/dashboard': 'Dashboard',
      '/pricing': 'Pricing',
      '/careers': 'Careers',
      '/blog': 'Blog',
      '/support': 'Support',
      '/about': 'About Us',
      '/privacy-policy': 'Privacy Policy',
      '/terms': 'Terms of Service',
      '/editorial-policy': 'Editorial Policy',
    };
    jsonLdBlocks.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${origin}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: routeLabelMap[routeKey],
          item: canonicalUrl,
        },
      ],
    });
  }

  const allowIndex = isKnownRoute && seo.allowIndexing;

  return {
    httpStatus: isKnownRoute ? 200 : 404,
    title,
    description,
    canonicalUrl,
    ogType: 'website',
    ogTitle: title,
    ogDescription: description,
    ogImageUrl,
    ogSiteName: seo.siteName,
    twitterCard: 'summary_large_image',
    twitterHandle: seo.twitterHandle,
    robots: allowIndex
      ? 'index, follow, max-image-preview:large, max-snippet:-1'
      : 'noindex, nofollow',
    keywords: pageOverride.keywords || '',
    googleSiteVerification: seo.googleSiteVerification,
    adsenseAccountMeta: allowIndex ? validPubId : '',
    adsenseScriptClient:
      allowIndex && seo.adsenseAutoAdsEnabled && validPubId ? validPubId : '',
    jsonLdBlocks,
    matchedPost: null,
  };
}

export type SerpLengthStatus = 'short' | 'optimal' | 'long';

export interface GoogleSerpPreviewEvaluation {
  displayBreadcrumb: string;
  domainLabel: string;
  titleLength: number;
  descriptionLength: number;
  titleStatus: SerpLengthStatus;
  descriptionStatus: SerpLengthStatus;
  previewTitle: string;
  previewDescription: string;
}

function clipAtWordBoundary(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > Math.floor(maxLen * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${base.trimEnd()}…`;
}

export function evaluateGoogleSerpPreview(
  meta: Pick<ResolvedSeoMeta, 'title' | 'description' | 'canonicalUrl'>
): GoogleSerpPreviewEvaluation {
  const cleanTitle = meta.title.trim();
  const cleanDescription = meta.description.trim();

  let domainLabel = 'scriptgalaxy.in';
  let displayBreadcrumb = meta.canonicalUrl || 'https://scriptgalaxy.in';
  try {
    const parsed = new URL(meta.canonicalUrl || 'https://scriptgalaxy.in');
    domainLabel = parsed.hostname;
    const segments = parsed.pathname.split('/').filter(Boolean);
    displayBreadcrumb =
      segments.length > 0
        ? `${parsed.origin} › ${segments.join(' › ')}`
        : parsed.origin;
  } catch {
    // Fallback to raw canonicalUrl if URL parsing fails
  }

  const titleLength = cleanTitle.length;
  const descriptionLength = cleanDescription.length;

  const titleStatus: SerpLengthStatus =
    titleLength < 25 ? 'short' : titleLength <= 60 ? 'optimal' : 'long';
  const descriptionStatus: SerpLengthStatus =
    descriptionLength < 70
      ? 'short'
      : descriptionLength <= 160
      ? 'optimal'
      : 'long';

  return {
    displayBreadcrumb,
    domainLabel,
    titleLength,
    descriptionLength,
    titleStatus,
    descriptionStatus,
    previewTitle: clipAtWordBoundary(cleanTitle, 60),
    previewDescription: clipAtWordBoundary(cleanDescription, 160),
  };
}

export function buildSeoHeadTagsHtml(meta: ResolvedSeoMeta): string {
  const tags: string[] = [
    `<title>${escapeHtmlText(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(meta.canonicalUrl)}" />`,
    `<meta property="og:type" content="${meta.ogType}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(meta.ogSiteName)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(meta.canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.ogDescription)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(meta.ogImageUrl)}" />`,
    `<meta name="twitter:card" content="${meta.twitterCard}" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.ogDescription)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.ogImageUrl)}" />`,
  ];

  if (meta.keywords) {
    tags.push(`<meta name="keywords" content="${escapeHtmlAttr(meta.keywords)}" />`);
  }
  if (meta.twitterHandle) {
    tags.push(
      `<meta name="twitter:site" content="${escapeHtmlAttr(meta.twitterHandle)}" />`
    );
  }
  if (meta.googleSiteVerification) {
    tags.push(
      `<meta name="google-site-verification" content="${escapeHtmlAttr(
        meta.googleSiteVerification
      )}" />`
    );
  }
  if (meta.adsenseAccountMeta) {
    tags.push(
      `<meta name="google-adsense-account" content="${escapeHtmlAttr(
        meta.adsenseAccountMeta
      )}" />`
    );
  }
  if (meta.adsenseScriptClient) {
    tags.push(
      `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        meta.adsenseScriptClient
      )}" crossorigin="anonymous"></script>`
    );
  }
  if (meta.ogType === 'article' && meta.articlePublishedTime) {
    tags.push(
      `<meta property="article:published_time" content="${escapeHtmlAttr(
        meta.articlePublishedTime
      )}" />`
    );
    if (meta.articleModifiedTime) {
      tags.push(
        `<meta property="article:modified_time" content="${escapeHtmlAttr(
          meta.articleModifiedTime
        )}" />`
      );
    }
    if (meta.articleSection) {
      tags.push(
        `<meta property="article:section" content="${escapeHtmlAttr(
          meta.articleSection
        )}" />`
      );
    }
  }

  for (const block of meta.jsonLdBlocks) {
    const safeJson = JSON.stringify(block).replace(/</g, '\\u003c');
    tags.push(`<script type="application/ld+json">${safeJson}</script>`);
  }

  return `<!-- GALAXYMAIL_SEO_START -->\n    ${tags.join('\n    ')}\n    <!-- GALAXYMAIL_SEO_END -->`;
}

export function injectSeoIntoHtmlTemplate(
  htmlTemplate: string,
  meta: ResolvedSeoMeta,
  preRenderedRootHtml?: string
): string {
  const seoBlock = buildSeoHeadTagsHtml(meta);
  let output =
    htmlTemplate.includes('<!-- GALAXYMAIL_SEO_START -->') &&
    htmlTemplate.includes('<!-- GALAXYMAIL_SEO_END -->')
      ? htmlTemplate.replace(
          /<!-- GALAXYMAIL_SEO_START -->[\s\S]*?<!-- GALAXYMAIL_SEO_END -->/,
          seoBlock
        )
      : htmlTemplate.replace('</head>', `  ${seoBlock}\n  </head>`);

  if (preRenderedRootHtml) {
    output = output.replace(
      /<div\s+id=["']?root["']?\s*><\/div>/i,
      `<div id="root">${preRenderedRootHtml}</div>`
    );
  }
  return output;
}

export function buildSitemapXml(
  origin: string,
  seo: SiteSeoSettings,
  blogPosts: BlogPost[]
): string {
  const base = stripTrailingSlash(origin);
  const nowDate = new Date().toISOString().split('T')[0];

  const staticEntries: {
    path: string;
    changefreq: string;
    priority: string;
    lastmod: string;
  }[] = [
    { path: '/', changefreq: 'weekly', priority: '1.0', lastmod: nowDate },
    { path: '/features', changefreq: 'monthly', priority: '0.8', lastmod: nowDate },
    { path: '/dashboard', changefreq: 'monthly', priority: '0.8', lastmod: nowDate },
    { path: '/pricing', changefreq: 'weekly', priority: '0.9', lastmod: nowDate },
    { path: '/careers', changefreq: 'weekly', priority: '0.8', lastmod: nowDate },
    { path: '/blog', changefreq: 'daily', priority: '0.9', lastmod: nowDate },
    { path: '/support', changefreq: 'monthly', priority: '0.7', lastmod: nowDate },
    { path: '/about', changefreq: 'monthly', priority: '0.7', lastmod: nowDate },
    { path: '/editorial-policy', changefreq: 'monthly', priority: '0.6', lastmod: nowDate },
    { path: '/privacy-policy', changefreq: 'yearly', priority: '0.5', lastmod: nowDate },
    { path: '/terms', changefreq: 'yearly', priority: '0.5', lastmod: nowDate },
  ];

  const postEntries = seo.allowIndexing
    ? blogPosts
        .filter((post) => post.status === 'published' && !post.seo.noIndex)
        .map((post) => ({
          path: `/blog/${post.slug}`,
          changefreq: 'monthly',
          priority: post.featured ? '0.8' : '0.7',
          lastmod: (post.updatedAt || post.publishedAt || nowDate).split('T')[0],
        }))
    : [];

  const allEntries = seo.allowIndexing ? [...staticEntries, ...postEntries] : [];

  const urlsXml = allEntries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(`${base}${entry.path}`)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>
`;
}

export function buildRobotsTxt(origin: string, seo: SiteSeoSettings): string {
  const base = stripTrailingSlash(origin);
  if (!seo.allowIndexing) {
    return `User-agent: *
Disallow: /

Sitemap: ${base}/sitemap.xml
`;
  }

  return `User-agent: Mediapartners-Google
Allow: /

User-agent: Googlebot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/

Sitemap: ${base}/sitemap.xml
`;
}

export function buildAdsTxt(seo: SiteSeoSettings): string {
  const lines: string[] = [];
  const pubId = normalizeAdsensePublisherId(seo.adsensePublisherId);
  if (/^ca-pub-\d{10,20}$/.test(pubId)) {
    const barePubId = pubId.replace(/^ca-/, '');
    lines.push(`google.com, ${barePubId}, DIRECT, f08c47fec0942fa0`);
  }

  const customLines = (seo.adsTxtCustomEntries ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('<'));

  for (const custom of customLines) {
    if (!lines.includes(custom)) {
      lines.push(custom);
    }
  }

  if (lines.length === 0) {
    return '# ads.txt placeholder — Configure your Google AdSense Publisher ID (ca-pub-...) in Admin > Site SEO & AdSense\n';
  }

  return `${lines.join('\n')}\n`;
}
