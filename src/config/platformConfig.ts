import type {
  BlogPost,
  CampaignRecord,
  CareerPosting,
  CareerSettings,
  CatalogProduct,
  DashboardPhoto,
  FeatureCapability,
  PricingTier,
  SiteBranding,
  SiteSeoSettings,
  SupportSettings,
  TestimonialItem,
} from '../types/galaxyMail.ts';

export const DEFAULT_SITE_BRANDING: SiteBranding = {
  logoUrl: '/assets/aistudio/image_4f7167ad.png',
  brandAlt: 'GalaxyMail — Email Marketing & Automation',
  logoShape: 'rounded',
  logoSize: 'md',
  showBrandName: true,
  brandName: 'GalaxyMail',
  brandTagline: 'Email Marketing & Automation',
};

export const INITIAL_DASHBOARD_PHOTOS: DashboardPhoto[] = [
  {
    id: 'photo-overview-main',
    title: 'Live Delivery Overview — All Domains',
    category: 'Overview',
    caption:
      'Production GalaxyMail console showing 100% delivery rate, mail provider telemetry, SMTP/API modules, and hourly send statistics.',
    imageUrl: '/assets/aistudio/image_1034b33e.png',
    isFeatured: true,
    sortOrder: 0,
  },
];

export const PROOF_METRICS: readonly { label: string; value: string }[] = [
  { label: 'Average Inbox Placement', value: '99.4%' },
  { label: 'Domain DNS Setup', value: '< 3 mins' },
  { label: 'Hard Bounce Ceiling', value: '0.18%' },
  { label: 'Team Workspace Seats', value: 'Unlimited' },
];

export const FEATURE_CAPABILITIES: FeatureCapability[] = [
  {
    id: 'dns-auth',
    index: '01',
    title: 'Domain DNS & Authentication',
    summary:
      'Connect your custom sending domain with automated SPF, 2048-bit DKIM, and DMARC alignment verification.',
    outcome: 'Strict alignment verified prior to any campaign dispatch.',
    details: [
      'One-click TXT/CNAME inspection for SPF, DKIM, and DMARC records.',
      'Automated 2048-bit RSA selector rotation without queue interruption.',
      'Dedicated bounce and tracking subdomain isolation per workspace.',
    ],
  },
  {
    id: 'list-hygiene',
    index: '02',
    title: 'Pre-Send CSV List Hygiene',
    summary:
      'Scrub recipient CSV uploads for syntax typos, dead MX records, role accounts, and global suppressions before sending.',
    outcome: 'Holds hard bounces consistently under 0.2% across customer campaigns.',
    details: [
      'Live MX server verification prior to campaign scheduling.',
      'Automatic domain typo detection and role-address suppression.',
      'Downloadable pre-dispatch hygiene audit report for compliance.',
    ],
  },
  {
    id: 'composer',
    index: '03',
    title: 'Campaign Composer & Merge Tags',
    summary:
      'Draft newsletters and product updates with live personalization previews, merge-tag checks, and fallback values.',
    outcome: 'Zero broken variables or malformed subjects in production.',
    details: [
      'Automatic detection of {{first_name}}, {{company}}, and custom attributes.',
      'Live side-by-side recipient preview before queuing.',
      'Per-ISP send throttling and quiet-window scheduling.',
    ],
  },
  {
    id: 'telemetry',
    index: '04',
    title: 'Live Delivery & Event Logs',
    summary:
      'Inspect per-recipient delivery, deferred queue depth, opens, clicks, and SMTP bounce codes in real time.',
    outcome: 'Full visibility into Gmail, Microsoft 365, and corporate MX responses.',
    details: [
      'Provider-by-provider acceptance rate breakdown.',
      'Searchable 90-day to 365-day recipient event ledger.',
      'Instant bounce code diagnostics with remediation guidance.',
    ],
  },
  {
    id: 'smtp-api',
    index: '05',
    title: 'Dedicated SMTP & Send API',
    summary:
      'Trigger transactional alerts and batch announcements over TLS SMTP or REST with HMAC-signed webhooks.',
    outcome: 'Sub-second transactional relay isolated from promotional campaign traffic.',
    details: [
      'Scoped per-domain API keys with role-based permissions.',
      'HMAC-SHA256 signed JSON webhooks for delivered, bounced, and complained events.',
      'Drop-in SMTP credentials compatible with Node, Python, Go, and Rails.',
    ],
  },
];

export const INITIAL_CAMPAIGNS: CampaignRecord[] = [
  {
    id: 'cmp-release-nov',
    name: 'November Product Release Notes',
    subject: 'Faster CSV imports and custom tracking domains are live',
    segment: 'Active Customers (18,420)',
    status: 'sent',
    sentCount: 18420,
    deliveredRate: 99.6,
    openRate: 46.8,
    clickRate: 8.9,
    updatedAt: 'Nov 16, 09:30',
  },
  {
    id: 'cmp-q4-renewal',
    name: 'Q4 Renewal Reminder — Annual Accounts',
    subject: 'Your annual workspace summary and 2027 rate lock',
    segment: 'Annual Subscribers (4,110)',
    status: 'sent',
    sentCount: 4110,
    deliveredRate: 99.8,
    openRate: 61.2,
    clickRate: 14.3,
    updatedAt: 'Nov 14, 14:15',
  },
  {
    id: 'cmp-holiday-schedule',
    name: 'Holiday Dispatch Schedule Notice',
    subject: 'Plan your November send windows ahead of peak traffic',
    segment: 'All Verified Contacts (9,850)',
    status: 'scheduled',
    sentCount: 9850,
    deliveredRate: 0,
    openRate: 0,
    clickRate: 0,
    updatedAt: 'Nov 19, 08:00',
  },
  {
    id: 'cmp-onboarding-week2',
    name: 'Onboarding Checklist — Week 2',
    subject: '{{first_name}}, finish verifying your sending domain',
    segment: 'New Signups (2,640)',
    status: 'draft',
    sentCount: 2640,
    deliveredRate: 0,
    openRate: 0,
    clickRate: 0,
    updatedAt: 'Nov 18, 01:45',
  },
];

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'starter',
    name: 'Starter VPS',
    audience: '1 Dedicated IP + Managed VPS + Software Setup',
    monthlyPrice: 2999,
    emailsPerMonth: 100000,
    contactsLimit: 'Unlimited contacts',
    domainsLimit: '3 domains · 1 Dedicated IP',
    supportSla: 'Setup + Desk (< 12h)',
    sortOrder: 0,
    highlights: [
      'GalaxyMail software installed on Dedicated Cloud VPS',
      '1 Dedicated IPv4 + PTR/rDNS + SSL pre-configured',
      '2 vCPU · 4 GB RAM · 60 GB NVMe VPS server',
      'SPF, 2048-bit DKIM, DMARC & bounce handler setup',
    ],
  },
  {
    id: 'growth',
    name: 'Growth VPS',
    audience: '2 Dedicated IPs + High-Speed VPS + IP Rotation',
    monthlyPrice: 5999,
    emailsPerMonth: 500000,
    contactsLimit: 'Unlimited contacts',
    domainsLimit: '10 domains · 2 Dedicated IPs',
    supportSla: 'Priority (< 2h · Phone & Desk)',
    recommended: true,
    sortOrder: 1,
    highlights: [
      '4 vCPU · 8 GB RAM · 120 GB NVMe Managed VPS',
      '2 Dedicated IPv4s with automated IP rotation',
      '14-day guided IP warm-up & blacklist monitoring',
      'SMTP + REST API keys & CRM webhook sync',
    ],
  },
  {
    id: 'scale',
    name: 'Scale Cluster',
    audience: '4 Dedicated IPs + Enterprise VPS + CRM Ready',
    monthlyPrice: 11999,
    emailsPerMonth: 2000000,
    contactsLimit: 'Unlimited contacts',
    domainsLimit: 'Unlimited domains · 4 Dedicated IPs',
    supportSla: 'Dedicated DevOps engineer',
    sortOrder: 2,
    highlights: [
      '8 vCPU · 16 GB RAM · 240 GB NVMe Enterprise VPS',
      '4 Dedicated IPv4s + custom IP pools & rDNS',
      'Server optimization, daily backups & GST invoice',
      '365-day audit logs & custom CRM module ready',
    ],
  },
];

export const INITIAL_CATALOG_PRODUCTS: CatalogProduct[] = [
  {
    id: 'prod-dedicated-ip',
    name: 'Additional Dedicated IPv4 + rDNS',
    category: 'Infrastructure',
    price: 1299,
    billingUnit: 'monthly',
    summary:
      'Add an extra clean dedicated IPv4 address to any GalaxyMail VPS deployment with PTR/rDNS setup and rotation pool binding.',
    features: [
      'Clean private IPv4 assignment',
      'Custom PTR & rDNS configuration',
      'Automated IP pool rotation binding',
    ],
    featured: true,
    sortOrder: 0,
  },
  {
    id: 'prod-list-scrubber',
    name: 'Contact List Hygiene & MX Pack',
    category: 'Add-on',
    price: 499,
    billingUnit: 'per-10k',
    summary:
      'Deep pre-send recipient validation scrubbing syntax errors, role accounts, and dead mail servers before VPS dispatch.',
    features: [
      'Real-time MX record verification',
      'Disposable domain filtering',
      'CSV audit export before dispatch',
    ],
    featured: false,
    sortOrder: 1,
  },
  {
    id: 'prod-smtp-relay',
    name: 'BYO VPS One-Time Software Setup',
    category: 'Core Module',
    price: 4999,
    billingUnit: 'one-time',
    summary:
      'Full installation and hardening of GalaxyMail software on your own Contabo, Hetzner, AWS, or DigitalOcean VPS with SSL and DNS records.',
    features: [
      'Complete VPS OS & mail server hardening',
      'SPF, 2048-bit DKIM, DMARC & SSL setup',
      'Signed JSON bounce & CRM webhook setup',
    ],
    featured: false,
    sortOrder: 2,
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 't-1',
    quote:
      'GalaxyMail cut our weekly release bounces in three weeks through automated list scrubbing and warm-up pacing.',
    authorName: 'Ananya Sen',
    role: 'Head of Growth',
    company: 'CartPulse',
    avatarUrl: '',
    rating: 5,
    beforeMetric: '3.4% bounce',
    afterMetric: '0.14% bounce · 99.2% inbox',
    timeframe: '90 days',
    sortOrder: 0,
  },
  {
    id: 't-2',
    quote:
      'Pre-send merge tag checks turned a four-hour QA routine into a twenty-minute dispatch workflow.',
    authorName: 'Marcus Vance',
    role: 'Co-Founder',
    company: 'LedgerFlow',
    avatarUrl: '',
    rating: 5,
    beforeMetric: '4 hrs QA',
    afterMetric: '20 mins dispatch',
    timeframe: 'Weekly sends',
    sortOrder: 1,
  },
  {
    id: 't-3',
    quote:
      'Running 420k monthly alerts across four regional domains in one clean workspace cut support tickets in half.',
    authorName: 'Priya Nair',
    role: 'Operations Lead',
    company: 'Northstar Logistics',
    avatarUrl: '',
    rating: 5,
    beforeMetric: '4 separate relays',
    afterMetric: '420k/mo · 99.6% delivered',
    timeframe: '11 months',
    sortOrder: 2,
  },
];

export const SUPPORT_FAQS: readonly { q: string; a: string }[] = [
  {
    q: 'How quickly can I verify my own sending domain?',
    a: 'Most DNS providers propagate SPF, 2048-bit DKIM, and DMARC TXT records within 3 to 15 minutes. GalaxyMail checks live propagation every 30 seconds.',
  },
  {
    q: 'Do you scrub uploaded CSV contact lists automatically?',
    a: 'Yes. Every uploaded CSV is checked for malformed addresses, dead MX hosts, role accounts, and existing global suppressions before any message enters the send queue.',
  },
  {
    q: 'Can I isolate transactional emails from marketing newsletters?',
    a: 'Yes. Create separate verified subdomains or scoped API keys so transactional password resets and receipts never share queue limits with scheduled marketing campaigns.',
  },
  {
    q: 'Are team members billed per seat?',
    a: 'No. Every plan includes unlimited workspace members with Owner and Editor access roles.',
  },
  {
    q: 'Does GalaxyMail support SMTP relay and CRM webhooks?',
    a: 'Yes. Both TLS SMTP credentials and the REST Send API emit HMAC-SHA256 signed delivery, open, bounce, and complaint webhooks so you can keep external apps and upcoming CRM modules in sync.',
  },
];

export const DEFAULT_SUPPORT_SETTINGS: SupportSettings = {
  supportHours: 'Mon–Sat, 10:00 AM – 6:30 PM',
  mobileNumbers: [
    {
      id: 'mob-support-1',
      label: 'Support Helpline',
      number: '+1 (555) 014-8820',
    },
    {
      id: 'mob-sales-1',
      label: 'Sales Desk',
      number: '+1 (555) 014-8895',
    },
  ],
  emailIds: [
    {
      id: 'email-support-1',
      label: 'Support Desk',
      email: 'support@scriptgalaxy.in',
    },
  ],
  responseNote: 'Deliverability engineers typically reply within 2 business hours.',
};

export const DEFAULT_SITE_SEO: SiteSeoSettings = {
  siteName: 'GalaxyMail',
  baseUrl: 'https://scriptgalaxy.in',
  titleSuffix: '— GalaxyMail',
  defaultDescription:
    'Own-domain email marketing and transactional automation platform with verified SPF, DKIM & DMARC authentication, pre-send list hygiene, and transparent delivery logs.',
  defaultOgImageUrl: '/assets/aistudio/image_1034b33e.png',
  twitterHandle: '@galaxymailio',
  googleSiteVerification: '',
  adsensePublisherId: '',
  adsenseAutoAdsEnabled: false,
  adsTxtCustomEntries: '',
  allowIndexing: true,
  organizationName: 'GalaxyMail',
  organizationEmail: 'support@scriptgalaxy.in',
  pages: {
    '/': {
      title: 'GalaxyMail — Email Marketing & Automation',
      description:
        'Send opted-in newsletters and transactional alerts from your own domain with 99.4% inbox placement, list hygiene, and live telemetry.',
      ogImageUrl: '/assets/aistudio/image_1034b33e.png',
      keywords:
        'own domain email marketing, email automation platform, SPF DKIM DMARC, transactional SMTP API, customer communications',
    },
    '/features': {
      title: 'Platform Features',
      description:
        'Explore domain DNS verification, pre-send MX list hygiene, merge-tag composer previews, live delivery event logs, and dedicated SMTP/REST API endpoints.',
      ogImageUrl: '/assets/aistudio/image_1034b33e.png',
      keywords:
        'email authentication, CSV list hygiene, email campaign composer, SMTP webhooks',
    },
    '/dashboard': {
      title: 'Live Workspace Console',
      description:
        'Inspect real-time delivery rates, audience hygiene segments, SPF/DKIM/DMARC DNS status, and interactive campaign drafting inside GalaxyMail.',
      ogImageUrl: '/assets/aistudio/image_1034b33e.png',
      keywords:
        'email analytics dashboard, delivery telemetry, domain DNS status, campaign console',
    },
    '/pricing': {
      title: 'Dedicated VPS & IP Pricing',
      description:
        'Managed dedicated VPS email software plans in INR starting at ₹2,999/mo. Every plan includes Dedicated IPv4, complete VPS setup, unlimited contacts, and GST invoicing.',
      ogImageUrl: '/assets/aistudio/image_1034b33e.png',
      keywords:
        'dedicated IP email VPS pricing INR, private email server setup India, managed SMTP VPS plans',
    },
    '/careers': {
      title: 'Careers & Internships',
      description:
        'Explore full-time engineering jobs and paid internships at GalaxyMail. Help teams build reliable own-domain email deliverability and SMTP infrastructure.',
      ogImageUrl: '/assets/aistudio/image_1034b33e.png',
      keywords:
        'GalaxyMail careers, email infrastructure jobs, deliverability internship, remote engineering jobs',
    },
    '/blog': {
      title: 'Deliverability Journal & DNS Guides',
      description:
        'Engineering guides on SPF, DKIM, DMARC alignment, 14-day domain warm-up schedules, list hygiene, and webhook architecture from the GalaxyMail team.',
      ogImageUrl: '/src/assets/images/blog_dns_authentication_1795167555304.jpg',
      keywords:
        'email deliverability blog, SPF DKIM DMARC guide, domain warmup schedule, bounce reduction',
    },
    '/support': {
      title: 'Support & Onboarding Desk',
      description:
        'Connect with GalaxyMail deliverability engineers for DNS configuration, suppression list migration, and custom sending volume plans.',
      ogImageUrl: '/assets/aistudio/image_1034b33e.png',
      keywords:
        'GalaxyMail support, DNS setup assistance, email migration onboarding',
    },
    '/about': {
      title: 'About GalaxyMail & Editorial Team',
      description:
        'Learn about GalaxyMail, our deliverability engineering team, transparent sender verification standards, and how we help teams reach primary inboxes.',
      ogImageUrl: '/assets/aistudio/image_1034b33e.png',
      keywords:
        'about GalaxyMail, email deliverability engineers, own-domain email company',
    },
    '/privacy-policy': {
      title: 'Privacy Policy & Cookie Disclosure',
      description:
        'Read how GalaxyMail collects, protects, and handles visitor data, support enquiries, advertising cookies, Google AdSense disclosures, and user privacy rights.',
      ogImageUrl: '/assets/aistudio/image_1034b33e.png',
      keywords:
        'GalaxyMail privacy policy, cookie disclosure, GDPR, CCPA, Google AdSense privacy',
    },
    '/terms': {
      title: 'Terms of Service & Anti-Spam Policy',
      description:
        'Review GalaxyMail acceptable use standards, mandatory CAN-SPAM and GDPR permission rules, domain sending requirements, and service terms.',
      ogImageUrl: '/assets/aistudio/image_1034b33e.png',
      keywords:
        'GalaxyMail terms of service, anti-spam policy, CAN-SPAM, acceptable use',
    },
    '/editorial-policy': {
      title: 'Editorial Standards & Verification Policy',
      description:
        'How GalaxyMail deliverability guides are researched, benchmarked on live mail servers, reviewed against RFC standards, and updated for accuracy.',
      ogImageUrl: '/assets/aistudio/image_1034b33e.png',
      keywords:
        'editorial policy, RFC email verification, deliverability research standards',
    },
  },
};

export const DEFAULT_CAREER_SETTINGS: CareerSettings = {
  heroEyebrow: 'Careers at GalaxyMail',
  heroTitle: 'Build reliable email infrastructure with us.',
  heroSubtitle:
    'Join an engineering-led team building own-domain DNS authentication, pre-send hygiene, and transparent SMTP telemetry at scriptgalaxy.in.',
  cultureHeading: 'High-ownership engineering, zero bureaucracy',
  cultureSummary:
    'We operate lean, ship tested code every week, and publish honest deliverability benchmarks. Both full-time engineers and paid interns work directly with production SMTP queues, DNS diagnostics, and customer-facing tooling.',
  perks: [
    'Remote-first collaboration with async-friendly engineering hours',
    'Competitive base salary or paid monthly internship stipend',
    'Home-office workstation, testing domains, and RFC tooling budget',
    'Direct mentorship on distributed mail queues, DNS auth, and TypeScript',
  ],
  applicationNote:
    'Applications and internship enquiries are reviewed directly by our hiring team within 3 business days.',
};

export const INITIAL_CAREER_POSTINGS: CareerPosting[] = [
  {
    id: 'career-smtp-engineer',
    title: 'Senior Deliverability & SMTP Systems Engineer',
    slug: 'senior-deliverability-smtp-systems-engineer',
    opportunityType: 'job',
    department: 'Infrastructure',
    location: 'Remote (India / Global)',
    workMode: 'Remote',
    employmentType: 'Full-Time',
    compensation: '$85k – $115k / yr',
    duration: '',
    summary:
      'Own MTA queue pacing, automated SPF/DKIM/DMARC verification pipelines, and feedback-loop webhook ingestion across high-volume custom domains.',
    responsibilities: [
      'Architect per-ISP concurrency and backoff rules for Gmail, Yahoo, and Microsoft 365 MX routes.',
      'Build real-time DNS verification and automated 2048-bit DKIM selector rotation workflows.',
      'Partner directly with enterprise senders on 14-day IP warm-up diagnostics and bounce mitigation.',
    ],
    requirements: [
      '4+ years operating high-throughput SMTP relays, Postfix/MTA workers, or TypeScript/Go services.',
      'Deep practical knowledge of SPF, DKIM, DMARC alignment, and RFC 8058 one-click unsubscribe.',
      'Strong habit of instrumenting clear latency, bounce, and deferred-queue metrics.',
    ],
    status: 'open',
    featured: true,
    sortOrder: 0,
    createdAt: '2026-11-15T09:00:00.000Z',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'career-fullstack-ts',
    title: 'Full-Stack TypeScript Product Engineer',
    slug: 'full-stack-typescript-product-engineer',
    opportunityType: 'job',
    department: 'Product Engineering',
    location: 'Bengaluru / Remote',
    workMode: 'Hybrid',
    employmentType: 'Full-Time',
    compensation: '₹18L – ₹28L / yr',
    duration: '',
    summary:
      'Design and ship fast campaign composers, CSV list-hygiene inspectors, and responsive workspace telemetry dashboards in React and Node.js.',
    responsibilities: [
      'Build accessible, mobile-compatible React + TypeScript interfaces and live merge-tag preview tools.',
      'Design clean Express REST endpoints and Firestore schemas with strict validation rules.',
      'Write automated unit and end-to-end verification tests covering edge-case CSV and template payloads.',
    ],
    requirements: [
      '2+ years shipping production TypeScript, React, and Node.js applications.',
      'Eye for clean editorial typography, tabular data clarity, and responsive layout discipline.',
      'Comfort owning features end-to-end from schema design through production verification.',
    ],
    status: 'open',
    featured: false,
    sortOrder: 1,
    createdAt: '2026-11-14T09:00:00.000Z',
    updatedAt: '2026-11-14T09:00:00.000Z',
  },
  {
    id: 'career-infra-intern',
    title: 'Email Infrastructure & Full-Stack Intern',
    slug: 'email-infrastructure-full-stack-intern',
    opportunityType: 'internship',
    department: 'Engineering',
    location: 'Remote (India)',
    workMode: 'Remote',
    employmentType: 'Paid Internship',
    compensation: '₹25,000 / month',
    duration: '3 – 6 Months',
    summary:
      'Hands-on paid internship working alongside senior engineers on pre-send MX validation checks, React dashboard modules, and DNS test automation.',
    responsibilities: [
      'Implement and benchmark CSV email syntax, disposable domain, and MX lookup helpers in TypeScript.',
      'Assist in building admin portal analytics widgets and Playwright cross-device UI checks.',
      'Document deliverability benchmarks and publish technical walkthrough drafts for the engineering blog.',
    ],
    requirements: [
      'Final-year CS/IT student or recent graduate with solid JavaScript/TypeScript fundamentals.',
      'GitHub portfolio or live web project showing clean modular code and API integration.',
      'Curiosity about internet protocols (DNS, HTTP, SMTP) and clear written communication.',
    ],
    status: 'open',
    featured: true,
    sortOrder: 2,
    createdAt: '2026-11-12T09:00:00.000Z',
    updatedAt: '2026-11-12T09:00:00.000Z',
  },
];

export const INITIAL_BLOG_POSTS: BlogPost[] = [
  {
    id: 'blog-spf-dkim-dmarc',
    slug: 'complete-spf-dkim-dmarc-checklist-own-domain',
    title: 'Complete SPF, DKIM & DMARC Checklist for Own-Domain Email Sending',
    excerpt:
      'Step-by-step DNS alignment rules required by Gmail and Microsoft 365 before launching high-volume customer newsletters.',
    content:
      '## Why DNS Authentication Decides Primary Inbox Placement\n\nModern mailbox providers reject or quarantine unauthenticated domain mail automatically. Before dispatching your first campaign from a custom subdomain, verify that all three authentication layers align under your organizational domain.\n\n## 1. Publish a Scoped SPF Record\n\nKeep your SPF lookup count under 10 DNS queries and authorize only the relays that actually send on your behalf.\n\n```dns\nTXT  mail.yourdomain.com  "v=spf1 include:spf.scriptgalaxy.in ~all"\n```\n\n- Avoid chaining multiple legacy marketing tools into a single bloated TXT record.\n- Never publish two separate `v=spf1` records on the same host—merge includes into one line.\n\n## 2. Enable 2048-Bit DKIM Signing\n\nDKIM attaches a cryptographic signature to every outbound message header, proving payload integrity even when mail passes through forwarding servers.\n\n- Use 2048-bit RSA keys whenever your DNS provider supports 256+ character TXT segments.\n- Rotate selector keys cleanly every 6 to 12 months without interrupting live queues.\n\n## 3. Enforce DMARC Alignment Gradually\n\nStart with monitoring (`p=none`), review aggregate XML reports for 7 days, and step up to `p=quarantine` or `p=reject` once every legitimate sender passes alignment.\n\n```dns\nTXT  _dmarc.yourdomain.com  "v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com"\n```',
    coverImageUrl: '/src/assets/images/blog_dns_authentication_1795167555304.jpg',
    galleryImages: [],
    category: 'DNS & Auth',
    authorName: 'Ananya Sen',
    authorRole: 'Deliverability Architect',
    readTimeMinutes: 5,
    status: 'published',
    featured: true,
    publishedAt: '2026-11-12T09:00:00.000Z',
    updatedAt: '2026-11-12T09:00:00.000Z',
    seo: {
      metaTitle: 'SPF, DKIM & DMARC Checklist for Own-Domain Email',
      metaDescription:
        'Configure SPF, 2048-bit DKIM, and DMARC alignment correctly so Gmail and Microsoft 365 deliver your customer campaigns to the primary inbox.',
      focusKeyword: 'SPF DKIM DMARC checklist',
      ogImageUrl: '/src/assets/images/blog_dns_authentication_1795167555304.jpg',
      canonicalUrl: '',
      noIndex: false,
    },
  },
  {
    id: 'blog-14-day-warmup',
    slug: '14-day-domain-warmup-schedule-inbox-placement',
    title: 'How a 14-Day Domain Warm-Up Schedule Protects Gmail & Outlook Placement',
    excerpt:
      'Ramp sending volume from 200 to 50,000+ daily messages without triggering ISP rate limits or sudden spam-folder placement.',
    content:
      '## Reputation Is Built Through Consistent Daily Pacing\n\nSending 50,000 emails on day one from a brand-new subdomain or dedicated IP signals automated spam behavior to ISP filters. Automated warm-up pacing builds positive engagement signals with your most active recipients first.\n\n## Recommended 14-Day Volume Curve\n\n- Days 1–3: Dispatch 200–500 messages daily strictly to subscribers who opened within the past 30 days.\n- Days 4–7: Double daily volume every 24 hours while monitoring soft bounces per MX host.\n- Days 8–14: Expand to full active segments with per-ISP hourly throttling enabled.\n\n> Keeping bounce rates below 0.3% during week one establishes a strong sender score that carries into seasonal traffic peaks.\n\n## Signals to Watch Live\n\nTrack deferred queue depth and Gmail vs. Microsoft 365 acceptance rates separately. If a single provider throttles connections, pause volume expansion on that specific MX route for 12 hours rather than halting the entire campaign.',
    coverImageUrl: '/src/assets/images/blog_domain_warmup_1795167555782.jpg',
    galleryImages: [],
    category: 'Deliverability',
    authorName: 'Marcus Vance',
    authorRole: 'Infrastructure Lead',
    readTimeMinutes: 4,
    status: 'published',
    featured: false,
    publishedAt: '2026-11-08T09:00:00.000Z',
    updatedAt: '2026-11-08T09:00:00.000Z',
    seo: {
      metaTitle: '14-Day Domain Warm-Up Schedule for Email Deliverability',
      metaDescription:
        'Follow a proven 14-day domain and IP warm-up ramp to build sender reputation and maintain 99%+ inbox placement across major providers.',
      focusKeyword: 'domain warm-up schedule',
      ogImageUrl: '/src/assets/images/blog_domain_warmup_1795167555782.jpg',
      canonicalUrl: '',
      noIndex: false,
    },
  },
  {
    id: 'blog-list-hygiene',
    slug: 'pre-send-list-hygiene-keep-bounces-below-02-percent',
    title: 'Pre-Send List Hygiene: Keeping Hard Bounces Under 0.2% at Scale',
    excerpt:
      'Eliminate dead MX domains, role accounts, and typo traps before your campaign touches an outbound SMTP queue.',
    content:
      '## Why Post-Send Bounce Cleanup Is Already Too Late\n\nEvery hard bounce recorded by Gmail or Outlook lowers your domain reputation score before your suppression list updates. Pre-send verification catches invalid mailboxes prior to dispatch.\n\n## Four Checks Before Every Dispatch\n\n- Syntax & typo normalization for common consumer domain misspellings.\n- Live MX record lookup to confirm the recipient domain accepts mail.\n- Role-account filtering (`noreply@`, `postmaster@`, `abuse@`) to avoid automated traps.\n- Global suppression preservation across CSV imports from legacy tools.\n\n## Measuring Impact Over 90 Days\n\nTeams enforcing pre-send MX hygiene alongside sunsetting unengaged 180-day contacts consistently hold hard bounces under 0.2% while raising unique open rates by 8 to 14 percentage points.',
    coverImageUrl: '/src/assets/images/blog_list_hygiene_1795167555642.jpg',
    galleryImages: [],
    category: 'Campaign Strategy',
    authorName: 'Priya Nair',
    authorRole: 'Email Operations Lead',
    readTimeMinutes: 4,
    status: 'published',
    featured: false,
    publishedAt: '2026-11-02T09:00:00.000Z',
    updatedAt: '2026-11-02T09:00:00.000Z',
    seo: {
      metaTitle: 'Pre-Send Email List Hygiene Guide: Under 0.2% Bounces',
      metaDescription:
        'Learn how MX lookups, role-address filtering, and suppression list enforcement keep customer email hard bounces below 0.2%.',
      focusKeyword: 'email list hygiene',
      ogImageUrl: '/src/assets/images/blog_list_hygiene_1795167555642.jpg',
      canonicalUrl: '',
      noIndex: false,
    },
  },
  {
    id: 'blog-smtp-webhooks',
    slug: 'dedicated-smtp-send-api-signed-webhooks-guide',
    title: 'Integrating GalaxyMail SMTP & Send API with Signed Bounce Webhooks',
    excerpt:
      'Wire transactional alerts and scheduled product updates to per-domain API keys with HMAC-verified delivery event callbacks.',
    content:
      '## Unified Transactional & Lifecycle Infrastructure\n\nSeparating transactional password resets from scheduled customer newsletters keeps mission-critical alerts fast even during major product launches. With per-domain API keys, each sending stream stays isolated.\n\n## Verifying Webhook Payloads\n\n```json\n{\n  "event": "message.delivered",\n  "domain": "mail.yourdomain.com",\n  "recipient": "alex@customer.io",\n  "provider": "google",\n  "latencyMs": 310\n}\n```\n\n- Validate the `X-GalaxyMail-Signature` HMAC-SHA256 header against your raw request body.\n- Automatically sync `message.bounced` and `message.complained` events back into your CRM suppression table in real time.',
    coverImageUrl: '/src/assets/images/blog_smtp_webhooks_1795167555634.jpg',
    galleryImages: [],
    category: 'Product Updates',
    authorName: 'Ananya Sen',
    authorRole: 'Deliverability Architect',
    readTimeMinutes: 4,
    status: 'published',
    featured: false,
    publishedAt: '2026-10-27T09:00:00.000Z',
    updatedAt: '2026-10-27T09:00:00.000Z',
    seo: {
      metaTitle: 'SMTP & Send API with Signed Bounce Webhooks',
      metaDescription:
        'Connect transactional and lifecycle email streams to GalaxyMail SMTP or REST API with HMAC-SHA256 verified delivery webhooks.',
      focusKeyword: 'SMTP API signed webhooks',
      ogImageUrl: '/src/assets/images/blog_smtp_webhooks_1795167555634.jpg',
      canonicalUrl: '',
      noIndex: false,
    },
  },
  {
    id: 'blog-gmail-yahoo-compliance',
    slug: 'google-yahoo-bulk-sender-requirements-compliance-guide',
    title: 'Meeting Google & Yahoo Sender Rules: One-Click Unsubscribe & 0.3% Complaint Ceiling',
    excerpt:
      'Practical engineering blueprint for RFC 8058 one-click unsubscribe headers, DMARC enforcement, and Postmaster Tools complaint monitoring.',
    content:
      '## Mandatory Standards for High-Volume Domain Senders\n\nBoth Gmail and Yahoo Mail require organizations sending 5,000+ daily messages to publish valid SPF and DKIM records, maintain strict DMARC alignment on the visible From header, and keep user-reported spam rates below 0.3% in Google Postmaster Tools.\n\n## Implementing RFC 8058 One-Click Unsubscribe\n\nInclude both `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers on every marketing dispatch so recipients can opt out in a single tap without hunting for footer links.\n\n- Honor automated one-click opt-out POST requests within 48 hours—ideally immediately inside your suppression table.\n- Separate promotional digests from password resets on distinct subdomains (`news.yourdomain.com` vs `auth.yourdomain.com`).\n- Monitor daily complaint telemetry in Google Postmaster Tools and pause segments exceeding 0.15% complaints before hitting the 0.3% enforcement ceiling.',
    coverImageUrl: '/src/assets/images/blog_dns_authentication_1795167555304.jpg',
    galleryImages: [],
    category: 'Deliverability',
    authorName: 'Ananya Sen',
    authorRole: 'Deliverability Architect',
    readTimeMinutes: 5,
    status: 'published',
    featured: false,
    publishedAt: '2026-10-20T09:00:00.000Z',
    updatedAt: '2026-10-20T09:00:00.000Z',
    seo: {
      metaTitle: 'Google & Yahoo Sender Rules: Compliance Guide',
      metaDescription:
        'Implement RFC 8058 one-click unsubscribe, DMARC alignment, and spam complaint thresholds below 0.3% for Gmail and Yahoo inboxes.',
      focusKeyword: 'email sender compliance guide',
      ogImageUrl: '/src/assets/images/blog_dns_authentication_1795167555304.jpg',
      canonicalUrl: '',
      noIndex: false,
    },
  },
  {
    id: 'blog-dmarc-xml-bimi',
    slug: 'reading-dmarc-xml-reports-and-bimi-brand-logos',
    title: 'How to Read DMARC Aggregate XML Reports and Prepare for BIMI Logos',
    excerpt:
      'Audit third-party senders hiding in your DNS, fix misaligned Return-Path headers, and qualify your verified domain for BIMI inbox avatars.',
    content:
      '## Turning Raw DMARC Reports Into Actionable DNS Fixes\n\nPublishing `_dmarc.yourdomain.com` with a `rua=` address instructs receiving mail servers worldwide to send daily XML summaries of every IP address claiming your domain.\n\n## Three Checks When Moving From p=none to p=reject\n\n- Inventory every CRM, helpdesk, invoicing tool, and marketing relay appearing in your `source_ip` blocks.\n- Ensure both SPF (`MailFrom`) or DKIM (`d=`) align with the exact organizational domain shown in the `From:` header.\n- Once legitimate traffic passes 99.5%+ alignment over two full billing cycles, enforce `p=reject` and publish a square SVG Tiny PS logo with your VMC certificate for BIMI inbox display.',
    coverImageUrl: '/src/assets/images/blog_domain_warmup_1795167555782.jpg',
    galleryImages: [],
    category: 'DNS & Auth',
    authorName: 'Marcus Vance',
    authorRole: 'Infrastructure Lead',
    readTimeMinutes: 5,
    status: 'published',
    featured: false,
    publishedAt: '2026-10-14T09:00:00.000Z',
    updatedAt: '2026-10-14T09:00:00.000Z',
    seo: {
      metaTitle: 'Read DMARC XML Reports & Prepare for BIMI Logos',
      metaDescription:
        'Learn how to audit DMARC aggregate XML reports, eliminate unauthorized spoofing, move to p=reject, and configure BIMI logos.',
      focusKeyword: 'DMARC XML reports BIMI',
      ogImageUrl: '/src/assets/images/blog_domain_warmup_1795167555782.jpg',
      canonicalUrl: '',
      noIndex: false,
    },
  },
];
