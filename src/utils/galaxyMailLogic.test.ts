import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePricingSummary,
  computeDashboardMetrics,
  convertMarkdownToEditorHtml,
  countArticleWordsAndChars,
  createDocumentSlug,
  DEMO_ADMIN_CREDENTIALS,
  estimateReadTimeMinutes,
  extractMergeTags,
  filterCampaigns,
  formatCompactNumber,
  formatInrAmount,
  formatProductBillingLabel,
  getAuthorInitials,
  getBlogSlugFromRoute,
  getLogoFrameClasses,
  getPublishedBlogPosts,
  getRouteTitle,
  isCustomSiteBranding,
  isValidEmailAddress,
  mergeCareerEnquiries,
  mergeCareerPostings,
  mergeSupportEnquiries,
  normalizeAdsensePublisherId,
  normalizeCareerSettings,
  normalizeLogoShape,
  normalizeLogoSize,
  normalizeRoute,
  normalizeSiteBranding,
  normalizeSupportSettings,
  parseFirestoreTimestamp,
  renderEmailPreview,
  resolveEffectiveSiteBranding,
  slugifyBlogTitle,
  sortCareerPostings,
  sortCatalogProducts,
  sortDashboardPhotos,
  sortPricingTiers,
  sortTestimonials,
  stripRichContentToPlainText,
  upgradeLegacyCatalogProducts,
  upgradeLegacyPricingTiers,
  validateAdminUserInput,
  validateBlogPostInput,
  validateCampaignDraft,
  validateCareerEnquiryInput,
  validateCareerEnquiryUpdateInput,
  validateCareerPostingInput,
  validateCareerSettingsInput,
  validateCatalogProductInput,
  validateDashboardPhotoInput,
  validateEnquiryUpdateInput,
  validatePricingTierInput,
  validateSiteBrandingInput,
  validateSiteSeoSettingsInput,
  validateSupportEnquiryInput,
  validateSupportForm,
  validateSupportSettingsInput,
  validateTestimonialInput,
} from './galaxyMailLogic';
import {
  buildAdsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  evaluateGoogleSerpPreview,
  injectSeoIntoHtmlTemplate,
  resolveRouteSeoMeta,
} from './seoEngine';
import { renderCrawlerRootHtml } from './ssrRenderer';
import {
  DEFAULT_CAREER_SETTINGS,
  DEFAULT_SITE_BRANDING,
  DEFAULT_SITE_SEO,
  DEFAULT_SUPPORT_SETTINGS,
  INITIAL_BLOG_POSTS,
  INITIAL_CAMPAIGNS,
  INITIAL_CAREER_POSTINGS,
  INITIAL_CATALOG_PRODUCTS,
  INITIAL_DASHBOARD_PHOTOS,
  PRICING_TIERS,
  TESTIMONIALS,
} from '../config/platformConfig';
import {
  buildCareerEnquiryEmailPayload,
  buildSupportEnquiryEmailPayload,
  DEFAULT_ENQUIRY_INBOX,
  escapeHtml,
  resolveEnquiryRecipients,
  sanitizeHeaderValue,
} from '../services/enquiryMailer';

test('normalizeRoute and getRouteTitle resolve all application routes cleanly', () => {
  assert.equal(normalizeRoute('/'), '/');
  assert.equal(normalizeRoute('/features/'), '/features');
  assert.equal(normalizeRoute('/dashboard'), '/dashboard');
  assert.equal(normalizeRoute('/pricing/'), '/pricing');
  assert.equal(normalizeRoute('/support'), '/support');
  assert.equal(normalizeRoute('/admin/'), '/admin');
  assert.equal(normalizeRoute('/unknown-page'), '/');

  assert.equal(getRouteTitle('/'), 'GalaxyMail — Email Marketing & Automation');
  assert.equal(getRouteTitle('/pricing'), 'Pricing — GalaxyMail Email Platform');
  assert.equal(getRouteTitle('/admin'), 'Admin Console — GalaxyMail');
});

test('filterCampaigns and computeDashboardMetrics calculate accurate workspace totals', () => {
  const metrics = computeDashboardMetrics(INITIAL_CAMPAIGNS);
  assert.equal(metrics.totalSentVolume, 22530);
  assert.equal(metrics.scheduledOrDraftCount, 2);
  assert.equal(formatCompactNumber(metrics.totalSentVolume), '22,530');

  assert.equal(filterCampaigns(INITIAL_CAMPAIGNS, '', 'all').length, 4);
  assert.equal(filterCampaigns(INITIAL_CAMPAIGNS, '', 'scheduled').length, 1);
  assert.equal(filterCampaigns(INITIAL_CAMPAIGNS, 'renewal', 'sent').length, 1);
  assert.equal(filterCampaigns(INITIAL_CAMPAIGNS, 'renewal', 'draft').length, 0);
});

test('extractMergeTags, renderEmailPreview, and validateCampaignDraft handle merge syntax', () => {
  const tags = extractMergeTags('Hi {{first_name}} at {{company}} ({{first_name}})');
  assert.deepEqual(tags, ['{{first_name}}', '{{company}}']);

  const preview = renderEmailPreview('Hello {{first_name}} from {{company}}', {
    first_name: 'Ananya',
    company: 'CartPulse',
  });
  assert.equal(preview, 'Hello Ananya from CartPulse');

  const badDraft = validateCampaignDraft({
    name: 'Hi',
    fromName: '',
    subject: 'Test',
    segment: 'Active Customers (18,420)',
    body: 'Too short',
  });
  assert.ok(badDraft.name);
  assert.ok(badDraft.fromName);
  assert.ok(badDraft.subject);
  assert.ok(badDraft.body);

  assert.deepEqual(
    validateCampaignDraft({
      name: 'Release Announcement',
      fromName: 'Ananya',
      subject: 'New CSV validator is live',
      segment: 'Active Customers (18,420)',
      body: 'Your workspace now validates uploaded recipient CSV lists prior to scheduling.',
    }),
    {}
  );
});

test('calculatePricingSummary and validateSupportForm compute billing and form checks', () => {
  const growthTier = PRICING_TIERS.find((t) => t.id === 'growth')!;
  const monthly = calculatePricingSummary(growthTier, 'monthly');
  const annual = calculatePricingSummary(growthTier, 'annual');

  assert.equal(monthly.effectiveMonthlyPrice, 5999);
  assert.equal(annual.effectiveMonthlyPrice, 4799);
  assert.equal(annual.annualSavingsAmount, 14400);
  assert.equal(formatInrAmount(11999), '11,999');
  assert.equal(formatInrAmount(250000), '2,50,000');

  assert.equal(isValidEmailAddress('ananya@cartpulse.io'), true);
  assert.equal(isValidEmailAddress('bad@domain'), false);

  const badSupport = validateSupportForm({
    fullName: 'A',
    email: 'invalid',
    topic: 'General Trial & Onboarding',
    monthlyVolume: '1,00,000 - 5,00,000 emails/mo',
    message: 'Short',
  });
  assert.ok(badSupport.fullName);
  assert.ok(badSupport.email);
  assert.ok(badSupport.message);

  assert.deepEqual(
    validateSupportForm({
      fullName: 'Ananya Sen',
      email: 'ananya@cartpulse.io',
      topic: 'Growth VPS (₹5,999/mo)',
      monthlyVolume: '1,00,000 - 5,00,000 emails/mo',
      message: 'Looking to migrate 18k verified subscribers and configure custom DKIM.',
    }),
    {}
  );
});

test('admin CRUD validators, formatting, and sorting helpers enforce blueprint constraints', () => {
  assert.equal(
    validateDashboardPhotoInput({
      title: 'Production Overview',
      caption: 'Live telemetry screen',
      imageUrl: '/assets/aistudio/image_1034b33e.png',
    }),
    null
  );
  assert.ok(
    validateDashboardPhotoInput({
      title: 'A',
      caption: 'ok',
      imageUrl: 'javascript:alert(1)',
    })
  );

  assert.equal(
    validatePricingTierInput({
      name: 'Enterprise',
      audience: 'High-volume enterprises',
      monthlyPrice: 299,
      emailsPerMonth: 2500000,
      contactsLimit: 'Unlimited contacts',
      domainsLimit: 'Unlimited domains',
      supportSla: '24/7 Engineer',
      highlights: ['2.5M emails/mo', 'Dedicated IP pool'],
    }),
    null
  );
  assert.ok(
    validatePricingTierInput({
      name: 'E',
      audience: 'SaaS',
      monthlyPrice: -5,
      emailsPerMonth: 50,
      contactsLimit: '1k',
      domainsLimit: '1',
      supportSla: 'Email',
      highlights: [],
    })
  );

  assert.equal(
    validateCatalogProductInput({
      name: 'Dedicated Sending IP',
      price: 39,
      summary: 'Isolated IPv4 sender reputation with automated warm-up.',
      features: ['Clean private IPv4', 'PTR verification'],
    }),
    null
  );
  assert.ok(
    validateCatalogProductInput({
      name: 'X',
      price: -1,
      summary: 'No',
      features: [],
    })
  );

  assert.equal(formatProductBillingLabel('monthly'), '/ month');
  assert.equal(formatProductBillingLabel('one-time'), 'one-time');
  assert.equal(formatProductBillingLabel('per-10k'), '/ 10k checks');

  const slug = createDocumentSlug('prod', 'Dedicated IP!');
  assert.match(slug, /^prod-dedicated-ip-[a-z0-9]+$/);

  const sortedPhotos = sortDashboardPhotos([
    { ...INITIAL_DASHBOARD_PHOTOS[0], id: 'b', isFeatured: false, sortOrder: 0 },
    { ...INITIAL_DASHBOARD_PHOTOS[0], id: 'a', isFeatured: true, sortOrder: 2 },
  ]);
  assert.equal(sortedPhotos[0].id, 'a');

  assert.equal(sortPricingTiers(PRICING_TIERS)[0].id, 'starter');
  assert.equal(sortCatalogProducts(INITIAL_CATALOG_PRODUCTS)[0].id, 'prod-dedicated-ip');
});

test('validateAdminUserInput and DEMO_ADMIN_CREDENTIALS enforce account rules', () => {
  assert.equal(DEMO_ADMIN_CREDENTIALS.username, 'admin');
  assert.equal(DEMO_ADMIN_CREDENTIALS.email, 'sharspireanimesh@gmail.com');
  assert.ok(DEMO_ADMIN_CREDENTIALS.password.length >= 6);

  assert.equal(
    validateAdminUserInput(
      {
        username: 'ops_manager',
        email: 'ops@galaxymail.io',
        displayName: 'Operations Lead',
        role: 'Editor',
        password: 'StrongPassword123',
      },
      true
    ),
    null
  );

  // Edit without changing password is valid
  assert.equal(
    validateAdminUserInput(
      {
        username: 'ops.lead',
        email: 'ops2@galaxymail.io',
        displayName: 'Ops Lead',
        role: 'Owner',
        password: '',
      },
      false
    ),
    null
  );

  // Short password rejected on create
  assert.ok(
    validateAdminUserInput(
      {
        username: 'ops_lead',
        email: 'ops@galaxymail.io',
        displayName: 'Ops Lead',
        role: 'Editor',
        password: '123',
      },
      true
    )
  );
});

test('validateSiteBrandingInput, logo shapes, logo sizes, brand name lockup, validateTestimonialInput, sortTestimonials, and getAuthorInitials', () => {
  assert.equal(normalizeLogoShape('pill'), 'pill');
  assert.equal(normalizeLogoShape('circle'), 'circle');
  assert.equal(normalizeLogoShape('invalid-shape'), 'rounded');

  assert.equal(normalizeLogoSize('sm'), 'sm');
  assert.equal(normalizeLogoSize('lg'), 'lg');
  assert.equal(normalizeLogoSize('huge'), 'md');

  const circleClasses = getLogoFrameClasses('circle', 'navbar', 'lg');
  assert.match(circleClasses.containerClass, /rounded-full/);
  assert.match(circleClasses.containerClass, /h-14 w-14/);
  assert.match(circleClasses.imageClass, /rounded-full/);

  const smCircleClasses = getLogoFrameClasses('circle', 'navbar', 'sm');
  assert.match(smCircleClasses.containerClass, /h-10 w-10/);

  const rectClasses = getLogoFrameClasses('rectangle', 'footer', 'md');
  assert.match(rectClasses.containerClass, /rounded-none/);
  assert.match(rectClasses.containerClass, /h-14/);

  assert.equal(
    validateSiteBrandingInput({
      logoUrl: '/assets/aistudio/image_4f7167ad.png',
      brandAlt: 'GalaxyMail — Email Marketing & Automation',
      logoShape: 'pill',
      logoSize: 'lg',
      showBrandName: true,
      brandName: 'GalaxyMail Pro',
      brandTagline: 'Enterprise Delivery',
    }),
    null
  );
  assert.ok(
    validateSiteBrandingInput({
      logoUrl: '/assets/aistudio/image_4f7167ad.png',
      brandAlt: 'GalaxyMail',
      logoShape: 'circle',
      logoSize: 'md',
      showBrandName: true,
      brandName: '',
    })
  );
  assert.ok(
    validateSiteBrandingInput({
      logoUrl: '/assets/aistudio/image_4f7167ad.png',
      brandAlt: 'GalaxyMail',
      logoShape: 'circle',
      logoSize: 'md',
      showBrandName: true,
      brandName: 'X'.repeat(41),
    })
  );
  assert.ok(
    validateSiteBrandingInput({
      logoUrl: '/assets/aistudio/image_4f7167ad.png',
      brandAlt: 'GalaxyMail',
      logoShape: 'circle',
      logoSize: 'md',
      showBrandName: true,
      brandName: 'GalaxyMail',
      brandTagline: 'T'.repeat(61),
    })
  );
  assert.ok(
    validateSiteBrandingInput({
      logoUrl: '/assets/aistudio/image_4f7167ad.png',
      brandAlt: 'GalaxyMail',
      logoShape: 'hexagon' as never,
    })
  );
  assert.ok(
    validateSiteBrandingInput({
      logoUrl: '/assets/aistudio/image_4f7167ad.png',
      brandAlt: 'GalaxyMail',
      logoSize: 'xl' as never,
    })
  );
  assert.ok(
    validateSiteBrandingInput({
      logoUrl: 'javascript:alert(1)',
      brandAlt: 'GalaxyMail',
    })
  );

  assert.equal(
    validateTestimonialInput({
      authorName: 'Priya Nair',
      role: 'VP of Marketing',
      company: 'Northstar Cloud',
      quote: 'Our inbox placement jumped above 99% within three weeks of migrating to GalaxyMail.',
      avatarUrl: 'https://example.com/priya.jpg',
      rating: 5,
      beforeMetric: '81% inbox',
      afterMetric: '99.4% inbox',
      timeframe: '21 days',
      sortOrder: 0,
    }),
    null
  );

  assert.ok(
    validateTestimonialInput({
      authorName: 'P',
      role: 'VP',
      company: 'Co',
      quote: 'Short',
      avatarUrl: '',
      rating: 6,
      beforeMetric: '',
      afterMetric: '',
      timeframe: '',
      sortOrder: 0,
    })
  );

  const sorted = sortTestimonials([
    {
      id: 'b',
      authorName: 'Second User',
      role: 'Lead',
      company: 'B',
      quote: 'Great reliability for transactional alerts.',
      rating: 4,
      beforeMetric: '',
      afterMetric: '',
      timeframe: '',
      sortOrder: 2,
    },
    {
      id: 'a',
      authorName: 'First User',
      role: 'CTO',
      company: 'A',
      quote: 'Cleanest DNS diagnostics we have ever used.',
      rating: 5,
      beforeMetric: '',
      afterMetric: '',
      timeframe: '',
      sortOrder: 0,
    },
  ]);
  assert.equal(sorted[0].id, 'a');

  assert.equal(getAuthorInitials('Priya Nair'), 'PN');
  assert.equal(getAuthorInitials('Ananya'), 'AN');
  assert.equal(getAuthorInitials(''), 'GM');
});

test('blog routing, slugify, read time, and blog/SEO validators enforce rules', () => {
  assert.equal(normalizeRoute('/blog/'), '/blog');
  assert.equal(
    normalizeRoute('/blog/Complete-SPF-Checklist/'),
    '/blog/complete-spf-checklist'
  );
  assert.equal(normalizeRoute('/blog/invalid slug!'), '/blog');
  assert.equal(getBlogSlugFromRoute('/blog'), null);
  assert.equal(
    getBlogSlugFromRoute('/blog/complete-spf-checklist'),
    'complete-spf-checklist'
  );
  assert.equal(
    getRouteTitle('/blog'),
    'Blog — GalaxyMail Deliverability & DNS Guides'
  );

  assert.equal(
    slugifyBlogTitle('How SPF, DKIM & DMARC Work in 2026!'),
    'how-spf-dkim-dmarc-work-in-2026'
  );
  assert.equal(estimateReadTimeMinutes('word '.repeat(360)), 2);

  const published = getPublishedBlogPosts([
    ...INITIAL_BLOG_POSTS,
    {
      ...INITIAL_BLOG_POSTS[0],
      id: 'draft-test',
      slug: 'hidden-draft',
      status: 'draft',
    },
  ]);
  assert.equal(published.some((p) => p.slug === 'hidden-draft'), false);

  assert.equal(
    validateBlogPostInput({
      title: 'DNS Alignment Guide for Own Domains',
      slug: 'dns-alignment-guide',
      excerpt: 'Learn how to align SPF and DKIM domains cleanly.',
      content: 'This comprehensive engineering guide covers SPF, DKIM, and DMARC alignment.',
      coverImageUrl: '/src/assets/images/blog_dns_authentication_1795167555304.jpg',
      category: 'DNS & Auth',
      authorName: 'Ananya Sen',
      authorRole: 'Deliverability Architect',
      readTimeMinutes: 4,
      status: 'published',
      seo: {
        metaTitle: 'DNS Alignment Guide',
        metaDescription: 'Align SPF and DKIM domains for primary inbox delivery.',
        focusKeyword: 'DNS alignment',
        ogImageUrl: '',
        canonicalUrl: '',
        noIndex: false,
      },
    }),
    null
  );

  assert.ok(
    validateBlogPostInput({
      title: 'Hi',
      slug: 'a',
      excerpt: 'Too short',
      content: 'Short body',
      coverImageUrl: 'javascript:alert(1)',
      category: 'DNS & Auth',
      authorName: 'A',
      authorRole: 'B',
      readTimeMinutes: 0,
      status: 'published',
      seo: {
        metaTitle: '',
        metaDescription: '',
        focusKeyword: '',
      },
    })
  );

  assert.equal(validateSiteSeoSettingsInput(DEFAULT_SITE_SEO), null);
  assert.ok(
    validateSiteSeoSettingsInput({
      ...DEFAULT_SITE_SEO,
      baseUrl: 'ftp://bad-domain.com',
    })
  );
});

test('seoEngine generates Google SERP meta, JSON-LD, sitemap.xml, robots.txt, and HTML injection', () => {
  const origin = 'https://scriptgalaxy.in';

  const articleMeta = resolveRouteSeoMeta({
    pathname: `/blog/${INITIAL_BLOG_POSTS[0].slug}`,
    seo: {
      ...DEFAULT_SITE_SEO,
      googleSiteVerification: 'google-token-123',
    },
    blogPosts: INITIAL_BLOG_POSTS,
    origin,
  });
  assert.equal(articleMeta.ogType, 'article');
  assert.equal(
    articleMeta.canonicalUrl,
    `https://scriptgalaxy.in/blog/${INITIAL_BLOG_POSTS[0].slug}`
  );
  assert.equal(articleMeta.googleSiteVerification, 'google-token-123');
  assert.equal(articleMeta.jsonLdBlocks[0]['@type'], 'BlogPosting');
  assert.equal(articleMeta.jsonLdBlocks[1]['@type'], 'BreadcrumbList');

  const adminMeta = resolveRouteSeoMeta({
    pathname: '/admin',
    seo: DEFAULT_SITE_SEO,
    blogPosts: INITIAL_BLOG_POSTS,
    origin,
  });
  assert.equal(adminMeta.robots, 'noindex, nofollow');
  assert.equal(adminMeta.jsonLdBlocks.length, 0);

  const sampleHtml = `<html><head><!-- GALAXYMAIL_SEO_START --><title>Old</title><!-- GALAXYMAIL_SEO_END --></head><body></body></html>`;
  const injected = injectSeoIntoHtmlTemplate(sampleHtml, articleMeta);
  assert.match(injected, /<meta property="og:type" content="article"/);
  assert.match(injected, /google-site-verification" content="google-token-123"/);
  assert.match(injected, /"@type":"BlogPosting"/);

  const postsWithDraftAndNoIndex = [
    ...INITIAL_BLOG_POSTS,
    {
      ...INITIAL_BLOG_POSTS[0],
      id: 'draft-post',
      slug: 'unpublished-draft',
      status: 'draft' as const,
    },
    {
      ...INITIAL_BLOG_POSTS[0],
      id: 'noindex-post',
      slug: 'hidden-noindex-post',
      seo: { ...INITIAL_BLOG_POSTS[0].seo, noIndex: true },
    },
  ];
  const sitemap = buildSitemapXml(origin, DEFAULT_SITE_SEO, postsWithDraftAndNoIndex);
  assert.match(sitemap, /<loc>https:\/\/scriptgalaxy\.in\/<\/loc>/);
  assert.match(
    sitemap,
    /<loc>https:\/\/scriptgalaxy\.in\/blog\/complete-spf-dkim-dmarc-checklist-own-domain<\/loc>/
  );
  assert.doesNotMatch(sitemap, /\/admin/);
  assert.doesNotMatch(sitemap, /unpublished-draft/);
  assert.doesNotMatch(sitemap, /hidden-noindex-post/);

  const robotsAllow = buildRobotsTxt(origin, DEFAULT_SITE_SEO);
  assert.match(robotsAllow, /Allow: \//);
  assert.match(robotsAllow, /Disallow: \/admin/);
  assert.match(robotsAllow, /Sitemap: https:\/\/scriptgalaxy\.in\/sitemap\.xml/);

  const robotsDisallow = buildRobotsTxt(origin, {
    ...DEFAULT_SITE_SEO,
    allowIndexing: false,
  });
  assert.match(robotsDisallow, /Disallow: \/\n/);

  const homeMeta = resolveRouteSeoMeta({
    pathname: '/',
    seo: DEFAULT_SITE_SEO,
    blogPosts: INITIAL_BLOG_POSTS,
    origin,
  });
  const homeSerp = evaluateGoogleSerpPreview(homeMeta);
  assert.equal(homeSerp.displayBreadcrumb, 'https://scriptgalaxy.in');
  assert.equal(homeSerp.domainLabel, 'scriptgalaxy.in');
  assert.equal(homeSerp.titleStatus, 'optimal');
  assert.equal(homeSerp.descriptionStatus, 'optimal');

  const longSerp = evaluateGoogleSerpPreview({
    title:
      'GalaxyMail — Ultra High Deliverability Email Automation Platform With Automated DNS Verification',
    description:
      'This extremely detailed meta description explains every single aspect of email deliverability, SPF alignment, DKIM rotation, DMARC monitoring, and transactional webhooks for growing teams worldwide.',
    canonicalUrl: 'https://scriptgalaxy.in/features',
  });
  assert.equal(longSerp.displayBreadcrumb, 'https://scriptgalaxy.in › features');
  assert.equal(longSerp.titleStatus, 'long');
  assert.equal(longSerp.descriptionStatus, 'long');
  assert.ok(longSerp.previewTitle.length <= 60);
  assert.ok(longSerp.previewTitle.endsWith('…'));
  assert.ok(longSerp.previewDescription.length <= 160);
  assert.ok(longSerp.previewDescription.endsWith('…'));
});

test('rich MS Word HTML helpers and multi-image blog gallery validation work reliably', () => {
  const richHtml =
    '<h2>SPF Alignment</h2><p><strong>Check</strong> your <em>domain</em> records carefully before launching high-volume campaigns.</p><img src="/assets/aistudio/image_1034b33e.png" alt="Dashboard" />';
  const plain = stripRichContentToPlainText(richHtml);
  assert.equal(
    plain,
    'SPF Alignment Check your domain records carefully before launching high-volume campaigns.'
  );

  const counts = countArticleWordsAndChars(richHtml);
  assert.equal(counts.words, 11);
  assert.ok(counts.characters > 70);
  assert.equal(estimateReadTimeMinutes(richHtml), 1);

  const converted = convertMarkdownToEditorHtml(
    '## DNS Setup\n\n- Configure SPF\n- Sign DKIM\n\n> Monitor bounce logs'
  );
  assert.match(converted, /<h2>DNS Setup<\/h2>/);
  assert.match(converted, /<ul><li>Configure SPF<\/li><li>Sign DKIM<\/li><\/ul>/);
  assert.match(converted, /<blockquote>Monitor bounce logs<\/blockquote>/);

  // Valid rich HTML post with multiple gallery images
  assert.equal(
    validateBlogPostInput({
      title: 'Rich Formatting & Multi-Image Guide',
      slug: 'rich-formatting-multi-image-guide',
      excerpt: 'Detailed walkthrough using formatted tables, highlights, and multiple screenshots.',
      content: richHtml,
      coverImageUrl: '/src/assets/images/blog_dns_authentication_1795167555304.jpg',
      galleryImages: [
        {
          id: 'img-1',
          url: '/src/assets/images/blog_dns_authentication_1795167555304.jpg',
          caption: 'SPF and DKIM record setup',
        },
        {
          id: 'img-2',
          url: '/src/assets/images/blog_domain_warmup_1795167555782.jpg',
          caption: 'Gradual domain warm-up chart',
        },
      ],
      category: 'Deliverability',
      authorName: 'Ananya Sen',
      authorRole: 'Deliverability Architect',
      readTimeMinutes: 3,
      status: 'published',
      seo: {
        metaTitle: 'Rich Formatting Guide',
        metaDescription: 'Learn rich formatting and multi-image editorial workflows.',
        focusKeyword: 'email deliverability',
      },
    }),
    null
  );

  // Reject unsafe gallery image URL
  assert.ok(
    validateBlogPostInput({
      title: 'Unsafe Gallery Image Check',
      slug: 'unsafe-gallery-image-check',
      excerpt: 'Validation should reject non-HTTP/data image sources in gallery.',
      content: richHtml,
      coverImageUrl: '',
      galleryImages: [{ id: 'img-bad', url: 'javascript:alert(1)', caption: 'Bad' }],
      category: 'DNS & Auth',
      authorName: 'Ananya Sen',
      authorRole: 'Deliverability Architect',
      readTimeMinutes: 2,
      status: 'draft',
      seo: { metaTitle: '', metaDescription: '', focusKeyword: '' },
    })
  );

  // Reject more than 12 gallery images
  assert.ok(
    validateBlogPostInput({
      title: 'Gallery Limit Enforcement',
      slug: 'gallery-limit-enforcement',
      excerpt: 'Validation should reject more than 12 images in gallery.',
      content: richHtml,
      coverImageUrl: '',
      galleryImages: Array.from({ length: 13 }, (_, idx) => ({
        id: `img-${idx}`,
        url: '/src/assets/images/blog_dns_authentication_1795167555304.jpg',
        caption: `Slide ${idx + 1}`,
      })),
      category: 'DNS & Auth',
      authorName: 'Ananya Sen',
      authorRole: 'Deliverability Architect',
      readTimeMinutes: 2,
      status: 'draft',
      seo: { metaTitle: '', metaDescription: '', focusKeyword: '' },
    })
  );
});

test('resolveEffectiveSiteBranding prevents automatic logo reset across container restarts', () => {
  const customLogo = {
    ...DEFAULT_SITE_BRANDING,
    logoUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    logoShape: 'circle' as const,
    logoSize: 'lg' as const,
    brandName: 'GalaxyMail Custom',
  };

  assert.equal(isCustomSiteBranding(DEFAULT_SITE_BRANDING, DEFAULT_SITE_BRANDING), false);
  assert.equal(isCustomSiteBranding(customLogo, DEFAULT_SITE_BRANDING), true);

  // Normalized partial objects inherit defaults cleanly
  const normalized = normalizeSiteBranding(
    { logoUrl: customLogo.logoUrl, logoShape: 'pill' },
    DEFAULT_SITE_BRANDING
  );
  assert.equal(normalized.logoUrl, customLogo.logoUrl);
  assert.equal(normalized.logoShape, 'pill');
  assert.equal(normalized.brandName, DEFAULT_SITE_BRANDING.brandName);

  // When server restarts and resets to DEFAULT_SITE_BRANDING, cached custom logo is preserved
  const afterContainerRestart = resolveEffectiveSiteBranding({
    firestoreBranding: null,
    serverBranding: DEFAULT_SITE_BRANDING,
    cachedBranding: customLogo,
    defaultBranding: DEFAULT_SITE_BRANDING,
  });
  assert.equal(afterContainerRestart.logoUrl, customLogo.logoUrl);
  assert.equal(afterContainerRestart.logoShape, 'circle');
  assert.equal(afterContainerRestart.brandName, 'GalaxyMail Custom');

  // Cloud Firestore branding overrides everything as single durable source of truth
  const cloudLogo = {
    ...DEFAULT_SITE_BRANDING,
    logoUrl: 'https://cdn.example.com/cloud-logo.png',
    logoShape: 'pill' as const,
    brandName: 'Cloud Brand',
  };
  const fromCloud = resolveEffectiveSiteBranding({
    firestoreBranding: cloudLogo,
    serverBranding: DEFAULT_SITE_BRANDING,
    cachedBranding: customLogo,
    defaultBranding: DEFAULT_SITE_BRANDING,
  });
  assert.equal(fromCloud.logoUrl, cloudLogo.logoUrl);
  assert.equal(fromCloud.brandName, 'Cloud Brand');

  // Legacy 'Mass Mailing Platform' stored in Firestore/cache upgrades automatically while preserving custom logo
  const legacyCloud = resolveEffectiveSiteBranding({
    firestoreBranding: {
      ...cloudLogo,
      brandAlt: 'GalaxyMail — Mass Mailing Platform',
      brandTagline: 'Mass Mailing Platform',
    },
    serverBranding: DEFAULT_SITE_BRANDING,
    cachedBranding: null,
    defaultBranding: DEFAULT_SITE_BRANDING,
  });
  assert.equal(legacyCloud.logoUrl, cloudLogo.logoUrl);
  assert.equal(legacyCloud.brandTagline, DEFAULT_SITE_BRANDING.brandTagline);
  assert.equal(legacyCloud.brandAlt, DEFAULT_SITE_BRANDING.brandAlt);
});

test('support settings normalization/validation and support/sales enquiry triage helpers work reliably', () => {
  assert.equal(validateSupportSettingsInput(DEFAULT_SUPPORT_SETTINGS), null);

  const normalized = normalizeSupportSettings(
    {
      supportHours: 'Mon–Fri, 9:00 AM – 8:00 PM IST',
      emailIds: [{ id: 'em-1', label: 'Sales Desk', email: 'sales@example.com' }],
      mobileNumbers: [{ id: 'mb-1', label: 'India Support', number: '+91 98765 43210' }],
      responseNote: 'Replies within 1 hour.',
    },
    DEFAULT_SUPPORT_SETTINGS
  );
  assert.equal(normalized.supportHours, 'Mon–Fri, 9:00 AM – 8:00 PM IST');
  assert.equal(normalized.emailIds[0].email, 'sales@example.com');
  assert.equal(normalized.mobileNumbers[0].number, '+91 98765 43210');
  assert.equal(validateSupportSettingsInput(normalized), null);

  // Reject empty emails or invalid phone numbers
  assert.ok(
    validateSupportSettingsInput({
      ...DEFAULT_SUPPORT_SETTINGS,
      emailIds: [],
    })
  );
  assert.ok(
    validateSupportSettingsInput({
      ...DEFAULT_SUPPORT_SETTINGS,
      mobileNumbers: [{ id: 'bad', label: 'Support', number: '12' }],
    })
  );

  // Enquiry validation for both support and sales departments
  assert.equal(
    validateSupportEnquiryInput({
      department: 'sales',
      fullName: 'Ananya Sen',
      email: 'ananya@cartpulse.io',
      phone: '+91 98765 43210',
      topic: 'Scale Cluster (₹11,999/mo)',
      monthlyVolume: '5,00,000 - 20,00,000 emails/mo',
      message: 'Need a dedicated IP quote and custom SLA for 500k monthly sends.',
    }),
    null
  );
  assert.ok(
    validateSupportEnquiryInput({
      department: 'billing' as never,
      fullName: 'Ananya',
      email: 'ananya@cartpulse.io',
      topic: 'Scale Plan',
      monthlyVolume: '25k',
      message: 'Valid length message over fifteen chars.',
    })
  );

  // Enquiry update validation
  assert.equal(
    validateEnquiryUpdateInput({
      status: 'in_progress',
      department: 'sales',
      adminNotes: 'Sent pricing proposal and IP warm-up schedule.',
    }),
    null
  );
  assert.ok(
    validateEnquiryUpdateInput({
      status: 'invalid_status' as never,
    })
  );

  // Merge deduplicates and picks latest updatedAt
  const merged = mergeSupportEnquiries(
    [
      {
        id: 'enq-1',
        ticketId: 'GM-10001',
        department: 'sales',
        status: 'resolved',
        fullName: 'Ananya',
        email: 'a@b.co',
        topic: 'Scale Plan',
        monthlyVolume: '150k',
        message: 'Interested in annual Scale pricing.',
        adminNotes: 'Closed won',
        createdAt: '2026-12-01T10:00:00.000Z',
        updatedAt: '2026-12-01T12:00:00.000Z',
      },
    ],
    [
      {
        id: 'enq-1',
        ticketId: 'GM-10001',
        department: 'sales',
        status: 'new',
        fullName: 'Ananya',
        email: 'a@b.co',
        topic: 'Scale Plan',
        monthlyVolume: '150k',
        message: 'Interested in annual Scale pricing.',
        adminNotes: '',
        createdAt: '2026-12-01T10:00:00.000Z',
        updatedAt: '2026-12-01T10:00:00.000Z',
      },
      {
        id: 'enq-2',
        ticketId: 'GM-10002',
        department: 'support',
        status: 'new',
        fullName: 'Marcus',
        email: 'm@b.co',
        topic: 'DNS & Domain Setup',
        monthlyVolume: '25k',
        message: 'Need help verifying our DMARC TXT alignment record.',
        createdAt: '2026-12-02T09:00:00.000Z',
        updatedAt: '2026-12-02T09:00:00.000Z',
      },
    ]
  );
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'enq-2');
  assert.equal(merged[1].status, 'resolved');

  // Regression check: Firestore Timestamp.toDate() relies on `this.toMillis()`
  class MockFirestoreTimestamp {
    private readonly ms: number;
    constructor(ms: number) {
      this.ms = ms;
    }
    toMillis() {
      return this.ms;
    }
    toDate() {
      return new Date(this.toMillis());
    }
  }

  const fallback = '2026-12-02T00:00:00.000Z';
  const expectedIso = '2026-12-02T10:15:30.000Z';
  const mockTs = new MockFirestoreTimestamp(Date.parse(expectedIso));
  assert.equal(parseFirestoreTimestamp(mockTs, fallback), expectedIso);
  assert.equal(parseFirestoreTimestamp(new Date(expectedIso), fallback), expectedIso);
  assert.equal(
    parseFirestoreTimestamp({ seconds: Math.floor(Date.parse(expectedIso) / 1000) }, fallback),
    expectedIso
  );
  assert.equal(parseFirestoreTimestamp(null, fallback), fallback);
  assert.equal(parseFirestoreTimestamp(undefined, fallback), fallback);
  assert.equal(parseFirestoreTimestamp('not-a-date', fallback), fallback);
});

test('AdSense readiness: policy routes, publisher validation, ads.txt, Mediapartners-Google, 404, and SSR HTML rendering', () => {
  assert.equal(normalizeRoute('/about/'), '/about');
  assert.equal(normalizeRoute('/privacy-policy'), '/privacy-policy');
  assert.equal(normalizeRoute('/terms/'), '/terms');
  assert.equal(normalizeRoute('/editorial-policy'), '/editorial-policy');
  assert.ok(getRouteTitle('/about').includes('About'));
  assert.ok(getRouteTitle('/privacy-policy').includes('Privacy Policy'));
  assert.ok(getRouteTitle('/terms').includes('Terms'));
  assert.ok(getRouteTitle('/editorial-policy').includes('Editorial'));

  // Publisher ID normalization & validation
  assert.equal(normalizeAdsensePublisherId('pub-1234567890123456'), 'ca-pub-1234567890123456');
  assert.equal(normalizeAdsensePublisherId('CA-PUB-1234567890123456'), 'ca-pub-1234567890123456');
  assert.equal(
    validateSiteSeoSettingsInput({
      ...DEFAULT_SITE_SEO,
      adsensePublisherId: 'ca-pub-1234567890123456',
      adsenseAutoAdsEnabled: true,
    }),
    null
  );
  assert.ok(
    validateSiteSeoSettingsInput({
      ...DEFAULT_SITE_SEO,
      adsensePublisherId: 'invalid-pub-id',
    })
  );

  // AdSense meta & script only on indexable public pages — excluded on /admin & 404
  const seoWithAdsense = {
    ...DEFAULT_SITE_SEO,
    adsensePublisherId: 'ca-pub-1234567890123456',
    adsenseAutoAdsEnabled: true,
    adsTxtCustomEntries: 'example.com, 9999, RESELLER, abc123',
  };

  assert.equal(DEFAULT_SITE_SEO.baseUrl, 'https://scriptgalaxy.in');
  assert.equal(DEFAULT_SITE_SEO.organizationEmail, 'support@scriptgalaxy.in');
  assert.equal(DEFAULT_SUPPORT_SETTINGS.emailIds.length, 1);
  assert.equal(DEFAULT_SUPPORT_SETTINGS.emailIds[0].email, 'support@scriptgalaxy.in');

  const homeMeta = resolveRouteSeoMeta({
    pathname: '/',
    seo: seoWithAdsense,
    blogPosts: INITIAL_BLOG_POSTS,
    origin: 'https://scriptgalaxy.in',
  });
  assert.equal(homeMeta.httpStatus, 200);
  assert.equal(homeMeta.adsenseAccountMeta, 'ca-pub-1234567890123456');
  assert.equal(homeMeta.adsenseScriptClient, 'ca-pub-1234567890123456');

  const adminMeta = resolveRouteSeoMeta({
    pathname: '/admin',
    seo: seoWithAdsense,
    blogPosts: INITIAL_BLOG_POSTS,
    origin: 'https://scriptgalaxy.in',
  });
  assert.equal(adminMeta.adsenseAccountMeta, '');
  assert.equal(adminMeta.adsenseScriptClient, '');

  const missingBlogMeta = resolveRouteSeoMeta({
    pathname: '/blog/missing-slug-xyz',
    seo: seoWithAdsense,
    blogPosts: INITIAL_BLOG_POSTS,
    origin: 'https://scriptgalaxy.in',
  });
  assert.equal(missingBlogMeta.httpStatus, 404);
  assert.equal(missingBlogMeta.robots, 'noindex, follow');
  assert.equal(missingBlogMeta.adsenseScriptClient, '');

  // ads.txt, 10-route sitemap.xml & Mediapartners-Google in robots.txt
  const adsTxt = buildAdsTxt(seoWithAdsense);
  assert.match(adsTxt, /google\.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0/);
  assert.match(adsTxt, /example\.com, 9999, RESELLER, abc123/);

  const sitemap = buildSitemapXml('https://scriptgalaxy.in', seoWithAdsense, INITIAL_BLOG_POSTS);
  assert.match(sitemap, /<loc>https:\/\/scriptgalaxy\.in\/about<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/scriptgalaxy\.in\/privacy-policy<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/scriptgalaxy\.in\/terms<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/scriptgalaxy\.in\/editorial-policy<\/loc>/);
  assert.equal(INITIAL_BLOG_POSTS.length >= 6, true);

  const robots = buildRobotsTxt('https://scriptgalaxy.in', seoWithAdsense);
  assert.match(robots, /User-agent: Mediapartners-Google/);
  assert.match(robots, /User-agent: Googlebot/);
  assert.match(robots, /Sitemap: https:\/\/scriptgalaxy\.in\/sitemap\.xml/);

  // SSR root HTML injection populates <div id="root"> with semantic HTML & links
  const rootPrivacyHtml = renderCrawlerRootHtml({
    pathname: '/privacy-policy',
    branding: DEFAULT_SITE_BRANDING,
    seoSettings: seoWithAdsense,
    supportSettings: DEFAULT_SUPPORT_SETTINGS,
    dashboardPhotos: INITIAL_DASHBOARD_PHOTOS,
    pricingTiers: PRICING_TIERS,
    catalogProducts: INITIAL_CATALOG_PRODUCTS,
    testimonials: TESTIMONIALS,
    blogPosts: INITIAL_BLOG_POSTS,
    matchedPost: null,
  });
  assert.match(rootPrivacyHtml, /<h1[^>]*>.*Privacy Policy.*<\/h1>/);
  assert.match(rootPrivacyHtml, /Google AdSense/);
  assert.match(rootPrivacyHtml, /support@scriptgalaxy\.in/);
  assert.match(rootPrivacyHtml, /href="\/about"/);

  const templateHtml =
    '<html><head><!-- GALAXYMAIL_SEO_START --><title>Old</title><!-- GALAXYMAIL_SEO_END --></head><body><div id="root"></div></body></html>';
  const renderedHtml = injectSeoIntoHtmlTemplate(templateHtml, homeMeta, rootPrivacyHtml);
  assert.match(renderedHtml, /google-adsense-account" content="ca-pub-1234567890123456"/);
  assert.match(renderedHtml, /pagead\/js\/adsbygoogle\.js\?client=ca-pub-1234567890123456/);
  assert.match(renderedHtml, /<div id="root"><header/);
});

test('Careers page routing, validation, sorting, SEO JobPosting JSON-LD, sitemap, and SSR HTML work end-to-end', () => {
  assert.equal(normalizeRoute('/careers/'), '/careers');
  assert.ok(getRouteTitle('/careers').includes('Careers'));

  assert.equal(validateCareerSettingsInput(DEFAULT_CAREER_SETTINGS), null);
  const normalizedSettings = normalizeCareerSettings(
    {
      heroTitle: 'Build Email Delivery Systems With Us',
      perks: ['Remote-first stipends', 'Real SMTP production exposure'],
    },
    DEFAULT_CAREER_SETTINGS
  );
  assert.equal(normalizedSettings.heroTitle, 'Build Email Delivery Systems With Us');
  assert.equal(normalizedSettings.perks.length, 2);
  assert.ok(
    validateCareerSettingsInput({
      ...DEFAULT_CAREER_SETTINGS,
      perks: [],
    })
  );

  // Job & Internship posting validation
  assert.equal(
    validateCareerPostingInput({
      title: 'Backend Deliverability Intern',
      slug: 'backend-deliverability-intern',
      opportunityType: 'internship',
      department: 'Engineering',
      location: 'Remote (India)',
      workMode: 'Remote',
      employmentType: 'Paid Internship',
      compensation: 'INR 25,000 / mo',
      duration: '6 months',
      summary: 'Shadow infrastructure engineers monitoring SPF/DKIM queues and telemetry APIs.',
      responsibilities: ['Write DNS parser unit tests', 'Monitor bounce webhook logs'],
      requirements: ['TypeScript & Node.js fundamentals'],
      status: 'open',
      sortOrder: 0,
    }),
    null
  );

  assert.ok(
    validateCareerPostingInput({
      title: 'Ab',
      slug: 'x',
      opportunityType: 'job',
      department: 'Eng',
      location: 'R',
      workMode: 'Remote',
      employmentType: 'Full-Time',
      compensation: '$100k',
      duration: '',
      summary: 'Too short',
      responsibilities: [],
      requirements: [],
      status: 'open',
      sortOrder: 0,
    })
  );

  // Career enquiry validation & update checks
  assert.equal(
    validateCareerEnquiryInput({
      opportunityType: 'internship',
      postingId: 'job-deliverability-intern',
      postingTitle: 'Email Deliverability Engineering Intern',
      fullName: 'Rohan Sharma',
      email: 'rohan@scriptgalaxy.in',
      phone: '+91 98765 43210',
      location: 'Bengaluru, India',
      portfolioUrl: 'https://github.com/rohan-dev',
      experienceSummary: 'Final year CS student',
      coverMessage: 'Built custom SMTP relay diagnostics and DNS checkers in Node.js and TypeScript.',
    }),
    null
  );
  assert.ok(
    validateCareerEnquiryInput({
      opportunityType: 'internship',
      postingId: '',
      postingTitle: 'Internship',
      fullName: 'Rohan',
      email: 'rohan@scriptgalaxy.in',
      phone: '',
      location: 'India',
      portfolioUrl: 'javascript:alert(1)',
      experienceSummary: 'Student',
      coverMessage: 'Built DNS checkers and SMTP tools for transactional email systems.',
    })
  );

  assert.equal(
    validateCareerEnquiryUpdateInput({
      status: 'shortlisted',
      opportunityType: 'internship',
      adminNotes: 'Strong GitHub profile; schedule technical interview.',
    }),
    null
  );
  assert.ok(
    validateCareerEnquiryUpdateInput({
      status: 'bad_stage' as never,
    })
  );

  // Merge deduplication for postings & enquiries
  const mergedPostings = mergeCareerPostings(
    [{ ...INITIAL_CAREER_POSTINGS[0], title: 'Cloud Updated Role' }],
    INITIAL_CAREER_POSTINGS
  );
  assert.equal(mergedPostings.length, INITIAL_CAREER_POSTINGS.length);
  assert.equal(
    mergedPostings.find((item) => item.id === INITIAL_CAREER_POSTINGS[0].id)?.title,
    'Cloud Updated Role'
  );

  const sortedPostings = sortCareerPostings(INITIAL_CAREER_POSTINGS);
  assert.ok(sortedPostings.length >= 3);

  const mergedEnquiries = mergeCareerEnquiries(
    [
      {
        id: 'car-1',
        referenceId: 'CR-11001',
        opportunityType: 'internship',
        postingId: 'job-1',
        postingTitle: 'Deliverability Intern',
        status: 'shortlisted',
        fullName: 'Rohan',
        email: 'rohan@example.com',
        phone: '',
        location: 'Remote',
        portfolioUrl: '',
        experienceSummary: 'Student',
        coverMessage: 'Passionate about email infrastructure.',
        adminNotes: 'Move to tech screen',
        createdAt: '2026-12-10T09:00:00.000Z',
        updatedAt: '2026-12-10T12:00:00.000Z',
      },
    ],
    [
      {
        id: 'car-1',
        referenceId: 'CR-11001',
        opportunityType: 'internship',
        postingId: 'job-1',
        postingTitle: 'Deliverability Intern',
        status: 'new',
        fullName: 'Rohan',
        email: 'rohan@example.com',
        phone: '',
        location: 'Remote',
        portfolioUrl: '',
        experienceSummary: 'Student',
        coverMessage: 'Passionate about email infrastructure.',
        adminNotes: '',
        createdAt: '2026-12-10T09:00:00.000Z',
        updatedAt: '2026-12-10T09:00:00.000Z',
      },
    ]
  );
  assert.equal(mergedEnquiries.length, 1);
  assert.equal(mergedEnquiries[0].status, 'shortlisted');

  // SEO meta includes CollectionPage + JobPosting schema & sitemap includes /careers
  const careersMeta = resolveRouteSeoMeta({
    pathname: '/careers',
    seo: DEFAULT_SITE_SEO,
    blogPosts: INITIAL_BLOG_POSTS,
    careerPostings: INITIAL_CAREER_POSTINGS.filter((p) => p.status === 'open'),
    origin: 'https://scriptgalaxy.in',
  });
  assert.equal(careersMeta.canonicalUrl, 'https://scriptgalaxy.in/careers');
  assert.ok(careersMeta.jsonLdBlocks.some((b) => b['@type'] === 'CollectionPage'));
  assert.ok(careersMeta.jsonLdBlocks.some((b) => b['@type'] === 'JobPosting'));

  const sitemap = buildSitemapXml('https://scriptgalaxy.in', DEFAULT_SITE_SEO, INITIAL_BLOG_POSTS);
  assert.match(sitemap, /<loc>https:\/\/scriptgalaxy\.in\/careers<\/loc>/);

  // SSR Careers HTML rendering
  const rootCareersHtml = renderCrawlerRootHtml({
    pathname: '/careers',
    branding: DEFAULT_SITE_BRANDING,
    seoSettings: DEFAULT_SITE_SEO,
    supportSettings: DEFAULT_SUPPORT_SETTINGS,
    dashboardPhotos: INITIAL_DASHBOARD_PHOTOS,
    pricingTiers: PRICING_TIERS,
    catalogProducts: INITIAL_CATALOG_PRODUCTS,
    testimonials: TESTIMONIALS,
    blogPosts: INITIAL_BLOG_POSTS,
    matchedPost: null,
    careerSettings: DEFAULT_CAREER_SETTINGS,
    careerPostings: INITIAL_CAREER_POSTINGS,
  });
  assert.match(rootCareersHtml, /href="\/careers"/);
  assert.match(rootCareersHtml, /Internship/i);
  assert.match(rootCareersHtml, /Careers/i);
});

test('upgradeLegacyPricingTiers and upgradeLegacyCatalogProducts migrate legacy $19/$59/$149 defaults while preserving custom pricing', () => {
  const legacyTiers = [
    {
      ...PRICING_TIERS[0],
      name: 'Starter',
      monthlyPrice: 19,
      emailsPerMonth: 25000,
    },
    {
      ...PRICING_TIERS[1],
      name: 'Growth',
      monthlyPrice: 59,
      emailsPerMonth: 150000,
    },
    {
      ...PRICING_TIERS[2],
      name: 'Scale',
      monthlyPrice: 149,
      emailsPerMonth: 1000000,
    },
  ];
  const upgraded = upgradeLegacyPricingTiers(legacyTiers);
  assert.equal(upgraded.changed, true);
  assert.deepEqual(
    upgraded.tiers.map((t) => [t.name, t.monthlyPrice]),
    [
      ['Starter VPS', 2999],
      ['Growth VPS', 5999],
      ['Scale Cluster', 11999],
    ]
  );

  // Custom admin pricing must NOT be overwritten
  const customTiers = [
    {
      ...PRICING_TIERS[0],
      name: 'Custom Agency Plan',
      monthlyPrice: 4500,
    },
  ];
  const untouched = upgradeLegacyPricingTiers(customTiers);
  assert.equal(untouched.changed, false);
  assert.equal(untouched.tiers[0].monthlyPrice, 4500);

  const legacyProducts = [
    { ...INITIAL_CATALOG_PRODUCTS[0], name: 'Dedicated Sending IP', price: 39 },
    { ...INITIAL_CATALOG_PRODUCTS[1], name: 'Contact List Hygiene & MX Pack', price: 15 },
    { ...INITIAL_CATALOG_PRODUCTS[2], name: 'SMTP & Send API Relay', price: 29 },
  ];
  const upgradedProducts = upgradeLegacyCatalogProducts(legacyProducts);
  assert.equal(upgradedProducts.changed, true);
  assert.deepEqual(
    upgradedProducts.products.map((p) => p.price),
    [1299, 499, 4999]
  );
});

test('enquiryMailer builds sanitized HTML/text emails for job, plan purchase, and support enquiries routed to support@scriptgalaxy.in', () => {
  assert.equal(DEFAULT_ENQUIRY_INBOX, 'support@scriptgalaxy.in');
  assert.equal(escapeHtml('<script>alert("xss")</script>'), '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  assert.equal(sanitizeHeaderValue('Hello\r\nBcc: evil@attacker.com'), 'Hello Bcc: evil@attacker.com');

  assert.deepEqual(resolveEnquiryRecipients(DEFAULT_SUPPORT_SETTINGS), [
    'support@scriptgalaxy.in',
  ]);
  assert.deepEqual(
    resolveEnquiryRecipients({
      ...DEFAULT_SUPPORT_SETTINGS,
      emailIds: [{ id: 'desk', label: 'Ops', email: 'ops@scriptgalaxy.in' }],
    }),
    ['support@scriptgalaxy.in', 'ops@scriptgalaxy.in']
  );

  const planPayload = buildSupportEnquiryEmailPayload(
    {
      id: 'enq-plan-1',
      ticketId: 'GM-54321',
      department: 'sales',
      status: 'new',
      fullName: 'Vikram\r\nRao',
      email: 'vikram@company.in',
      phone: '+91 98111 22334',
      topic: 'Growth VPS Plan (₹5,999/mo)',
      monthlyVolume: '1,00,000 - 5,00,000 emails/mo',
      message: 'Need GST invoice & <img src=x onerror=alert(1)> dedicated IP setup.',
      adminNotes: '',
      createdAt: '2026-12-17T10:00:00.000Z',
      updatedAt: '2026-12-17T10:00:00.000Z',
    },
    DEFAULT_SUPPORT_SETTINGS
  );
  assert.deepEqual(planPayload.to, ['support@scriptgalaxy.in']);
  assert.equal(planPayload.replyTo, 'vikram@company.in');
  assert.match(planPayload.subject, /^\[GalaxyMail Plan & Sales\] GM-54321:/);
  assert.equal(/[\r\n]/.test(planPayload.subject), false);
  assert.doesNotMatch(planPayload.html, /<img src=x onerror=alert\(1\)>/);
  assert.match(planPayload.html, /&lt;img src=x onerror=alert\(1\)&gt;/);

  const supportPayload = buildSupportEnquiryEmailPayload(
    {
      id: 'enq-sup-1',
      ticketId: 'GM-12345',
      department: 'support',
      status: 'new',
      fullName: 'Neha Patel',
      email: 'neha@example.in',
      phone: '',
      topic: 'DNS & Domain Setup',
      monthlyVolume: 'Under 1,00,000 emails/mo',
      message: 'DKIM TXT record check help needed on our VPS.',
      adminNotes: '',
      createdAt: '2026-12-17T10:05:00.000Z',
      updatedAt: '2026-12-17T10:05:00.000Z',
    },
    DEFAULT_SUPPORT_SETTINGS
  );
  assert.match(supportPayload.subject, /^\[GalaxyMail Support\] GM-12345:/);

  const careerPayload = buildCareerEnquiryEmailPayload(
    {
      id: 'car-1',
      referenceId: 'CR-77889',
      opportunityType: 'job',
      postingId: 'job-1',
      postingTitle: 'Senior Node.js Infrastructure Engineer',
      status: 'new',
      fullName: 'Arjun Mehta',
      email: 'arjun@dev.in',
      phone: '+91 99887 76655',
      location: 'Pune, India',
      portfolioUrl: 'javascript:alert(1)',
      experienceSummary: '4 years Node.js & Postfix',
      coverMessage: 'Managed multi-IP VPS sending clusters for 10M+ emails/mo.',
      adminNotes: '',
      createdAt: '2026-12-17T10:10:00.000Z',
      updatedAt: '2026-12-17T10:10:00.000Z',
    },
    DEFAULT_SUPPORT_SETTINGS
  );
  assert.deepEqual(careerPayload.to, ['support@scriptgalaxy.in']);
  assert.match(careerPayload.subject, /^\[GalaxyMail Careers — Job Application\] CR-77889:/);
  assert.doesNotMatch(careerPayload.html, /javascript:alert/);
});




