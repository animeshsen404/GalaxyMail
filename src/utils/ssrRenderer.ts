import {
  DEFAULT_CAREER_SETTINGS,
  FEATURE_CAPABILITIES,
  PROOF_METRICS,
  SUPPORT_FAQS,
} from '../config/platformConfig.ts';
import type {
  BlogPost,
  CareerPosting,
  CareerSettings,
  CatalogProduct,
  DashboardPhoto,
  PricingTier,
  SiteBranding,
  SiteSeoSettings,
  SupportSettings,
  TestimonialItem,
} from '../types/galaxyMail.ts';
import {
  convertMarkdownToEditorHtml,
  formatCompactNumber,
  formatInrAmount,
  formatProductBillingLabel,
  getPublishedBlogPosts,
} from './galaxyMailLogic.ts';

export interface SsrRenderInput {
  pathname: string;
  branding: SiteBranding;
  seoSettings: SiteSeoSettings;
  supportSettings: SupportSettings;
  careerSettings?: CareerSettings;
  careerPostings?: CareerPosting[];
  dashboardPhotos: DashboardPhoto[];
  pricingTiers: PricingTier[];
  catalogProducts: CatalogProduct[];
  testimonials: TestimonialItem[];
  blogPosts: BlogPost[];
  matchedPost: BlogPost | null;
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeArticleHtmlForCrawler(raw: string): string {
  const html = raw.trim().startsWith('<')
    ? raw
    : convertMarkdownToEditorHtml(raw);
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '');
}

function renderCrawlerHeader(branding: SiteBranding): string {
  const brandName = branding.brandName || 'GalaxyMail';
  return `<header class="border-b border-[#E7E1D3] bg-[#FBF9F4]">
  <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
    <a href="/" class="text-lg font-semibold text-[#111528]">${esc(brandName)}</a>
    <nav aria-label="Primary navigation" class="flex flex-wrap gap-5 text-sm font-medium text-[#4D5366]">
      <a href="/">Home</a>
      <a href="/features">Features</a>
      <a href="/dashboard">Dashboard</a>
      <a href="/pricing">Pricing</a>
      <a href="/careers">Careers</a>
      <a href="/blog">Blog</a>
      <a href="/about">About Us</a>
      <a href="/support">Support</a>
    </nav>
  </div>
</header>`;
}

function renderCrawlerFooter(
  branding: SiteBranding,
  support: SupportSettings
): string {
  const brandName = branding.brandName || 'GalaxyMail';
  const primaryEmail = support.emailIds[0]?.email || 'support@scriptgalaxy.in';
  const primaryPhone = support.mobileNumbers[0]?.number || '';
  return `<footer class="border-t border-[#1D243C] bg-[#0D111F] px-4 py-10 text-[#E8E4D8] sm:px-6 lg:px-8">
  <div class="mx-auto grid max-w-7xl grid-cols-1 gap-8 md:grid-cols-4">
    <div>
      <p class="text-base font-semibold text-white">${esc(brandName)}</p>
      <p class="mt-2 text-sm text-[#98A2BE]">Own-domain email marketing and customer engagement platform built for verified inbox placement, opt-in contact hygiene, and transparent delivery telemetry.</p>
    </div>
    <div>
      <h3 class="text-sm font-semibold text-white">Pages</h3>
      <ul class="mt-3 space-y-2 text-sm text-[#B8C0D6]">
        <li><a href="/">Home</a></li>
        <li><a href="/features">Features</a></li>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/pricing">Pricing</a></li>
        <li><a href="/careers">Careers</a></li>
        <li><a href="/blog">Blog</a></li>
      </ul>
    </div>
    <div>
      <h3 class="text-sm font-semibold text-white">Company &amp; Policies</h3>
      <ul class="mt-3 space-y-2 text-sm text-[#B8C0D6]">
        <li><a href="/about">About Us</a></li>
        <li><a href="/careers">Careers &amp; Internships</a></li>
        <li><a href="/editorial-policy">Editorial Policy</a></li>
        <li><a href="/privacy-policy">Privacy Policy</a></li>
        <li><a href="/terms">Terms of Service</a></li>
        <li><a href="/support">Support Desk</a></li>
      </ul>
    </div>
    <div>
      <h3 class="text-sm font-semibold text-white">Contact</h3>
      <p class="mt-3 text-sm text-[#B8C0D6]">Email: <a href="mailto:${esc(primaryEmail)}">${esc(primaryEmail)}</a></p>
      ${primaryPhone ? `<p class="mt-1 text-sm text-[#B8C0D6]">Phone: <a href="tel:${esc(primaryPhone)}">${esc(primaryPhone)}</a></p>` : ''}
      <p class="mt-1 text-xs text-[#98A2BE]">Support hours: ${esc(support.supportHours)}</p>
    </div>
  </div>
</footer>`;
}

function renderHomeBody(input: SsrRenderInput): string {
  const metricsHtml = PROOF_METRICS.map(
    (m) => `<div><dt class="text-xs font-semibold text-[#5D6478]">${esc(m.label)}</dt><dd class="text-2xl font-semibold text-[#111528]">${esc(m.value)}</dd></div>`
  ).join('');

  const featuresHtml = FEATURE_CAPABILITIES.map(
    (cap) => `<article class="py-4">
      <h3 class="text-lg font-semibold text-[#111528]">${esc(cap.title)}</h3>
      <p class="mt-1 text-sm text-[#4D5366]">${esc(cap.summary)}</p>
    </article>`
  ).join('');

  const faqsHtml = SUPPORT_FAQS.map(
    (faq) => `<article class="py-3">
      <h3 class="text-base font-medium text-[#111528]">${esc(faq.q)}</h3>
      <p class="mt-1 text-sm text-[#4D5366]">${esc(faq.a)}</p>
    </article>`
  ).join('');

  const testimonialsHtml = input.testimonials
    .map(
      (t) => `<blockquote class="rounded-lg border border-[#DED7C6] bg-white p-5">
      <p class="text-sm text-[#282D40]">${esc(t.quote)}</p>
      <footer class="mt-2 text-xs text-[#5D6478]">${esc(t.authorName)} — ${esc(t.role)}, ${esc(t.company)} (${esc(t.afterMetric)})</footer>
    </blockquote>`
    )
    .join('');

  const latestPosts = getPublishedBlogPosts(input.blogPosts).slice(0, 6);
  const blogLinksHtml = latestPosts
    .map(
      (post) => `<article class="py-3">
      <h3 class="text-base font-semibold text-[#111528]"><a href="/blog/${esc(post.slug)}">${esc(post.title)}</a></h3>
      <p class="mt-1 text-sm text-[#4D5366]">${esc(post.excerpt)}</p>
    </article>`
    )
    .join('');

  return `<section class="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
  <div>
    <p class="text-xs font-semibold text-[#85691B]">Own-domain email &amp; campaigns</p>
    <h1 class="mt-2 text-4xl font-semibold text-[#111528]">Send your newsletters and announcements from your own domain.</h1>
    <p class="mt-3 max-w-2xl text-base text-[#4D5366]">Verified sender authentication (SPF, 2048-bit DKIM, DMARC), pre-scrubbed contact lists, and transparent delivery logs unified inside one workspace.</p>
    <div class="mt-5 flex flex-wrap gap-4 text-sm font-semibold">
      <a href="/support">Start Free Trial</a>
      <a href="/features">Explore Features</a>
      <a href="/pricing">View Pricing</a>
      <a href="/blog">Read Deliverability Guides</a>
    </div>
    <dl class="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">${metricsHtml}</dl>
  </div>
  <div>
    <h2 class="text-2xl font-semibold text-[#111528]">Platform Capabilities</h2>
    <div class="mt-4 divide-y divide-[#E7E1D3]">${featuresHtml}</div>
  </div>
  <div>
    <h2 class="text-2xl font-semibold text-[#111528]">FAQ</h2>
    <div class="mt-4 divide-y divide-[#E7E1D3]">${faqsHtml}</div>
  </div>
  <div>
    <h2 class="text-2xl font-semibold text-[#111528]">Recent Deliverability Journal Guides</h2>
    <div class="mt-4 divide-y divide-[#E7E1D3]">${blogLinksHtml}</div>
  </div>
  <div>
    <h2 class="text-2xl font-semibold text-[#111528]">Proven Inbox Placement at Scale</h2>
    <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">${testimonialsHtml}</div>
  </div>
</section>`;
}

function renderFeaturesBody(): string {
  const items = FEATURE_CAPABILITIES.map(
    (f) => `<article class="py-6">
    <h2 class="text-2xl font-semibold text-[#111528]">${esc(f.index)}. ${esc(f.title)}</h2>
    <p class="mt-2 text-base text-[#4D5366]">${esc(f.summary)}</p>
    <ul class="mt-3 list-disc space-y-1 pl-6 text-sm text-[#282D40]">
      ${f.details.map((d) => `<li>${esc(d)}</li>`).join('')}
    </ul>
    <p class="mt-2 text-xs text-[#5D6478]">Outcome: ${esc(f.outcome)}</p>
  </article>`
  ).join('');

  return `<section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
  <h1 class="text-4xl font-semibold text-[#111528]">Platform features</h1>
  <p class="mt-3 max-w-2xl text-base text-[#4D5366]">Connect your domain, scrub CSV contact lists, compose campaigns, read delivery logs, and send over SMTP or the Send API.</p>
  <div class="mt-8 divide-y divide-[#E7E1D3]">${items}</div>
  <p class="mt-6"><a href="/dashboard">Open dashboard</a> · <a href="/pricing">Compare monthly plans</a></p>
</section>`;
}

function renderDashboardBody(input: SsrRenderInput): string {
  const photosHtml = input.dashboardPhotos
    .map(
      (p) => `<article class="rounded-lg border border-[#DED7C6] bg-white p-5">
      <h2 class="text-xl font-semibold text-[#111528]">${esc(p.title)}</h2>
      <p class="mt-1 text-xs font-semibold text-[#85691B]">${esc(p.category)}</p>
      <p class="mt-2 text-sm text-[#4D5366]">${esc(p.caption)}</p>
    </article>`
    )
    .join('');

  return `<section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
  <h1 class="text-4xl font-semibold text-[#111528]">Live workspace console</h1>
  <p class="mt-3 max-w-2xl text-base text-[#4D5366]">Monitor domain DNS verification (SPF, DKIM, DMARC), pre-send MX hygiene segments, campaign dispatch status, and per-provider delivery telemetry.</p>
  <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">${photosHtml}</div>
  <p class="mt-8"><a href="/features">Inspect platform features</a> · <a href="/support">Request onboarding support</a></p>
</section>`;
}

function renderPricingBody(input: SsrRenderInput): string {
  const tiersHtml = input.pricingTiers
    .map(
      (t) => `<article class="rounded-lg border border-[#DED7C6] bg-white p-6">
      <h2 class="text-2xl font-semibold text-[#111528]">${esc(t.name)} — ₹${formatInrAmount(t.monthlyPrice)}/month</h2>
      <p class="mt-1 text-sm text-[#4D5366]">${esc(t.audience)}</p>
      <p class="mt-2 text-sm text-[#282D40]">${formatCompactNumber(t.emailsPerMonth)} emails/month · ${esc(t.contactsLimit)} · ${esc(t.domainsLimit)} · SLA: ${esc(t.supportSla)}</p>
      <ul class="mt-3 list-disc space-y-1 pl-6 text-sm text-[#282D40]">
        ${t.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}
      </ul>
      <p class="mt-4"><a href="/support">Get started with ${esc(t.name)}</a></p>
    </article>`
    )
    .join('');

  const addonsHtml = input.catalogProducts
    .map(
      (p) => `<article class="rounded-lg border border-[#DED7C6] bg-white p-5">
      <h3 class="text-lg font-semibold text-[#111528]">${esc(p.name)} — ₹${formatInrAmount(p.price)} ${esc(formatProductBillingLabel(p.billingUnit))}</h3>
      <p class="mt-1 text-sm text-[#4D5366]">${esc(p.summary)}</p>
    </article>`
    )
    .join('');

  return `<section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
  <h1 class="text-4xl font-semibold text-[#111528]">Dedicated VPS &amp; IP Email Software Pricing</h1>
  <p class="mt-3 max-w-2xl text-base text-[#4D5366]">Every plan installs GalaxyMail software on an isolated Cloud VPS with Dedicated IPv4, SPF/DKIM/DMARC setup, and unlimited contacts.</p>
  <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">${tiersHtml}</div>
  <h2 class="mt-12 text-2xl font-semibold text-[#111528]">Infrastructure Modules &amp; Setup Add-Ons</h2>
  <div class="mt-4 grid grid-cols-1 gap-6 md:grid-cols-3">${addonsHtml}</div>
</section>`;
}

function renderBlogIndexBody(posts: BlogPost[]): string {
  const published = getPublishedBlogPosts(posts);
  const cards = published
    .map(
      (post) => `<article class="rounded-lg border border-[#DED7C6] bg-white p-6">
      <p class="text-xs font-semibold text-[#85691B]">${esc(post.category)} · ${post.readTimeMinutes} min read</p>
      <h2 class="mt-2 text-2xl font-semibold text-[#111528]"><a href="/blog/${esc(post.slug)}">${esc(post.title)}</a></h2>
      <p class="mt-2 text-sm text-[#4D5366]">${esc(post.excerpt)}</p>
      <p class="mt-3 text-xs text-[#5D6478]">By ${esc(post.authorName)} (${esc(post.authorRole)})</p>
      <p class="mt-3 text-xs font-semibold"><a href="/blog/${esc(post.slug)}">Read full article</a></p>
    </article>`
    )
    .join('');

  return `<section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
  <h1 class="text-4xl font-semibold text-[#111528]">Deliverability Journal: Guides on DNS alignment, warm-up &amp; inbox placement</h1>
  <p class="mt-3 max-w-2xl text-base text-[#4D5366]">Practical engineering notes from the GalaxyMail team on authenticating domains, cleaning lists, and operating reliable email delivery pipelines.</p>
  <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">${cards}</div>
</section>`;
}

function renderBlogDetailBody(post: BlogPost | null, allPosts: BlogPost[]): string {
  if (!post) {
    return `<section class="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
    <h1 class="text-3xl font-semibold text-[#111528]">Article not found</h1>
    <p class="mt-3 text-base text-[#4D5366]">The requested deliverability guide could not be found or is no longer published.</p>
    <p class="mt-6"><a href="/blog">Return to all blog guides</a></p>
  </section>`;
  }

  const bodyHtml = sanitizeArticleHtmlForCrawler(post.content);
  const related = getPublishedBlogPosts(allPosts)
    .filter((p) => p.id !== post.id)
    .slice(0, 3);

  return `<article class="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
  <nav aria-label="Breadcrumb" class="text-xs text-[#5D6478]">
    <a href="/">Home</a> / <a href="/blog">Blog</a> / <span>${esc(post.category)}</span>
  </nav>
  <h1 class="mt-4 text-4xl font-semibold text-[#111528]">${esc(post.title)}</h1>
  <p class="mt-3 text-base text-[#4D5366]">${esc(post.excerpt)}</p>
  <p class="mt-3 text-xs text-[#5D6478]">By ${esc(post.authorName)} · ${esc(post.authorRole)} · ${post.readTimeMinutes} min read</p>
  <div class="mt-8 space-y-4 text-base leading-relaxed text-[#282D40]">${bodyHtml}</div>
  ${related.length > 0 ? `<section class="mt-12 border-t border-[#E7E1D3] pt-8">
    <h2 class="text-2xl font-semibold text-[#111528]">Continue reading</h2>
    <ul class="mt-4 space-y-2 text-sm font-semibold">
      ${related.map((r) => `<li><a href="/blog/${esc(r.slug)}">${esc(r.title)}</a></li>`).join('')}
    </ul>
  </section>` : ''}
</article>`;
}

function renderSupportBody(support: SupportSettings): string {
  const emailsHtml = support.emailIds
    .map(
      (e) => `<li>${esc(e.label)}: <a href="mailto:${esc(e.email)}">${esc(e.email)}</a></li>`
    )
    .join('');
  const phonesHtml = support.mobileNumbers
    .map(
      (m) => `<li>${esc(m.label)}: <a href="tel:${esc(m.number)}">${esc(m.number)}</a></li>`
    )
    .join('');
  const faqsHtml = SUPPORT_FAQS.map(
    (f) => `<div class="py-3"><h3 class="font-semibold text-[#111528]">${esc(f.q)}</h3><p class="mt-1 text-sm text-[#4D5366]">${esc(f.a)}</p></div>`
  ).join('');

  return `<section class="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
  <h1 class="text-4xl font-semibold text-[#111528]">Support &amp; Onboarding Desk</h1>
  <p class="mt-3 text-base text-[#4D5366]">Ask about domain DNS setup, CSV list migration, or starting your GalaxyMail workspace.</p>
  <ul class="mt-6 space-y-2 text-sm text-[#282D40]">
    ${emailsHtml}
    ${phonesHtml}
    <li>Hours: ${esc(support.supportHours)}</li>
  </ul>
  ${support.responseNote ? `<p class="mt-3 text-sm text-[#5D6478]">${esc(support.responseNote)}</p>` : ''}
  <h2 class="mt-10 text-2xl font-semibold text-[#111528]">FAQ</h2>
  <div class="mt-4 divide-y divide-[#E7E1D3]">${faqsHtml}</div>
</section>`;
}

function renderAboutBody(
  branding: SiteBranding,
  support: SupportSettings
): string {
  const brandName = branding.brandName || 'GalaxyMail';
  const primaryEmail = support.emailIds[0]?.email || 'support@scriptgalaxy.in';
  return `<section class="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
  <h1 class="text-4xl font-semibold text-[#111528]">About ${esc(brandName)}</h1>
  <p class="text-base text-[#4D5366]">${esc(brandName)} builds permission-based email marketing software, transactional SMTP/REST relays, and automated DNS authentication diagnostics—engineered as a foundation for unified customer communication and upcoming CRM workflows.</p>
  <h2 class="text-2xl font-semibold text-[#111528]">Editorial &amp; Deliverability Team</h2>
  <ul class="list-disc space-y-2 pl-6 text-sm text-[#282D40]">
    <li><strong>Ananya Sen</strong> — Deliverability Architect &amp; Managing Editor</li>
    <li><strong>Marcus Vance</strong> — Infrastructure &amp; SMTP Lead</li>
    <li><strong>Priya Nair</strong> — Email Operations &amp; List Hygiene Lead</li>
  </ul>
  <p class="text-sm text-[#282D40]">Direct Contact: <a href="mailto:${esc(primaryEmail)}">${esc(primaryEmail)}</a> · Hours: ${esc(support.supportHours)}</p>
</section>`;
}

function renderPrivacyBody(
  branding: SiteBranding,
  support: SupportSettings
): string {
  const brandName = branding.brandName || 'GalaxyMail';
  const contactEmail = support.emailIds[0]?.email || 'support@scriptgalaxy.in';
  return `<article class="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
  <h1 class="text-4xl font-semibold text-[#111528]">Privacy Policy</h1>
  <p class="text-sm text-[#5D6478]">Effective Date: December 1, 2026 · Contact: ${esc(contactEmail)}</p>
  <h2 class="text-2xl font-semibold text-[#111528]">1. Information We Collect</h2>
  <p class="text-base text-[#282D40]">${esc(brandName)} collects information you voluntarily submit through support or sales enquiry forms, along with standard server security logs.</p>
  <h2 class="text-2xl font-semibold text-[#111528]">2. Cookies &amp; Google AdSense Disclosure</h2>
  <p class="text-base text-[#282D40]">Third-party vendors, including Google, use cookies to serve ads based on prior visits to ${esc(brandName)} or other websites. Visitors may opt out of personalized advertising by visiting Google Ads Settings (https://adssettings.google.com/) or www.aboutads.info/choices/.</p>
  <h2 class="text-2xl font-semibold text-[#111528]">3. GDPR &amp; CCPA Privacy Rights</h2>
  <p class="text-base text-[#282D40]">Users in the EEA, UK, and California may request access, correction, or deletion of personal information by contacting ${esc(contactEmail)}.</p>
</article>`;
}

function renderTermsBody(
  branding: SiteBranding,
  support: SupportSettings
): string {
  const brandName = branding.brandName || 'GalaxyMail';
  const contactEmail = support.emailIds[0]?.email || 'support@scriptgalaxy.in';
  return `<article class="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
  <h1 class="text-4xl font-semibold text-[#111528]">Terms of Service</h1>
  <p class="text-sm text-[#5D6478]">Effective Date: December 1, 2026 · Contact: ${esc(contactEmail)}</p>
  <h2 class="text-2xl font-semibold text-[#111528]">1. Strict Anti-Spam &amp; Permission Policy</h2>
  <p class="text-base text-[#282D40]">All outbound newsletters sent through ${esc(brandName)} require verifiable opt-in consent, CAN-SPAM and GDPR compliance, and functional one-click unsubscribe headers. Purchased or scraped contact lists are prohibited.</p>
  <h2 class="text-2xl font-semibold text-[#111528]">2. Intellectual Property &amp; Acceptable Use</h2>
  <p class="text-base text-[#282D40]">All documentation and technical guides remain the intellectual property of ${esc(brandName)} and are provided for informational reference.</p>
</article>`;
}

function renderEditorialPolicyBody(
  branding: SiteBranding,
  support: SupportSettings
): string {
  const brandName = branding.brandName || 'GalaxyMail';
  const contactEmail = support.emailIds[0]?.email || 'support@scriptgalaxy.in';
  return `<article class="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
  <h1 class="text-4xl font-semibold text-[#111528]">Editorial Policy</h1>
  <p class="text-base text-[#282D40]">Every deliverability guide published on ${esc(brandName)} is written by email infrastructure engineers and checked against RFC 7208 (SPF), RFC 6376 (DKIM), RFC 7489 (DMARC), and RFC 8058 standards.</p>
  <p class="text-base text-[#282D40]">Editorial advice is independent of advertising placements. Corrections or technical feedback can be sent to ${esc(contactEmail)}.</p>
</article>`;
}

function renderCareersBody(
  settings: CareerSettings,
  postings: CareerPosting[]
): string {
  const openRoles = postings.filter((p) => p.status === 'open');
  const perksHtml = settings.perks.map((perk) => `<li>${esc(perk)}</li>`).join('');
  const rolesHtml =
    openRoles.length > 0
      ? openRoles
          .map(
            (role) => `<article id="${esc(role.slug)}" class="rounded-lg border border-[#DED7C6] bg-white p-6">
        <p class="text-xs font-semibold text-[#85691B]">${role.opportunityType === 'internship' ? 'Internship' : 'Job'} · ${esc(role.department)} · ${esc(role.workMode)}</p>
        <h2 class="mt-1 text-2xl font-semibold text-[#111528]">${esc(role.title)}</h2>
        <p class="mt-1 text-xs text-[#5D6478]">${esc(role.location)} · ${esc(role.employmentType)} · ${esc(role.compensation)}${role.duration ? ` · ${esc(role.duration)}` : ''}</p>
        <p class="mt-3 text-sm text-[#4D5366]">${esc(role.summary)}</p>
      </article>`
          )
          .join('')
      : `<p class="text-sm text-[#4D5366]">No open positions listed right now — general enquiries and internship applications remain open.</p>`;

  return `<section class="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
  <div>
    <p class="text-xs font-semibold text-[#85691B]">${esc(settings.heroEyebrow)}</p>
    <h1 class="mt-2 text-4xl font-semibold text-[#111528]">${esc(settings.heroTitle)}</h1>
    <p class="mt-3 max-w-2xl text-base text-[#4D5366]">${esc(settings.heroSubtitle)}</p>
  </div>
  <div>
    <h2 class="text-2xl font-semibold text-[#111528]">${esc(settings.cultureHeading)}</h2>
    <p class="mt-2 text-sm text-[#4D5366]">${esc(settings.cultureSummary)}</p>
    <ul class="mt-3 list-disc space-y-1 pl-6 text-sm text-[#282D40]">${perksHtml}</ul>
  </div>
  <div>
    <h2 class="text-2xl font-semibold text-[#111528]">Open Jobs &amp; Internships</h2>
    <div class="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">${rolesHtml}</div>
  </div>
</section>`;
}

export function renderCrawlerRootHtml(input: SsrRenderInput): string {
  const cleanPath = input.pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';

  if (cleanPath === '/admin') {
    return `<div class="mx-auto max-w-3xl px-4 py-16 text-center"><h1 class="text-2xl font-semibold text-[#111528]">GalaxyMail Admin Console</h1><p class="mt-2 text-sm text-[#4D5366]">Protected administrative portal.</p></div>`;
  }

  let mainBody = '';
  if (cleanPath === '/') {
    mainBody = renderHomeBody(input);
  } else if (cleanPath === '/features') {
    mainBody = renderFeaturesBody();
  } else if (cleanPath === '/dashboard') {
    mainBody = renderDashboardBody(input);
  } else if (cleanPath === '/pricing') {
    mainBody = renderPricingBody(input);
  } else if (cleanPath === '/careers') {
    mainBody = renderCareersBody(
      input.careerSettings ?? DEFAULT_CAREER_SETTINGS,
      input.careerPostings ?? []
    );
  } else if (cleanPath === '/blog') {
    mainBody = renderBlogIndexBody(input.blogPosts);
  } else if (cleanPath.startsWith('/blog/')) {
    mainBody = renderBlogDetailBody(input.matchedPost, input.blogPosts);
  } else if (cleanPath === '/support') {
    mainBody = renderSupportBody(input.supportSettings);
  } else if (cleanPath === '/about') {
    mainBody = renderAboutBody(input.branding, input.supportSettings);
  } else if (cleanPath === '/privacy-policy') {
    mainBody = renderPrivacyBody(input.branding, input.supportSettings);
  } else if (cleanPath === '/terms') {
    mainBody = renderTermsBody(input.branding, input.supportSettings);
  } else if (cleanPath === '/editorial-policy') {
    mainBody = renderEditorialPolicyBody(input.branding, input.supportSettings);
  } else {
    mainBody = renderHomeBody(input);
  }

  return `${renderCrawlerHeader(input.branding)}<main id="main-content">${mainBody}</main>${renderCrawlerFooter(input.branding, input.supportSettings)}`;
}
