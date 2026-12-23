import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  DEFAULT_CAREER_SETTINGS,
  DEFAULT_SITE_BRANDING,
  DEFAULT_SITE_SEO,
  DEFAULT_SUPPORT_SETTINGS,
  INITIAL_BLOG_POSTS,
  INITIAL_CAREER_POSTINGS,
  INITIAL_CATALOG_PRODUCTS,
  INITIAL_DASHBOARD_PHOTOS,
  PRICING_TIERS,
  TESTIMONIALS,
} from './src/config/platformConfig.ts';
import type {
  AdminRole,
  AdminUser,
  BlogCategory,
  BlogGalleryImage,
  BlogPost,
  BlogPostStatus,
  CareerEnquiry,
  CareerEnquiryStatus,
  CareerEnquiryType,
  CareerFormValues,
  CareerOpportunityType,
  CareerPosting,
  CareerPostingStatus,
  CareerSettings,
  CareerWorkMode,
  CatalogProduct,
  DashboardPhoto,
  DashboardPhotoCategory,
  EnquiryDepartment,
  EnquiryStatus,
  PricingTier,
  ProductBillingUnit,
  ProductCategory,
  PublicSeoRouteKey,
  SiteBranding,
  SiteSeoSettings,
  SupportEnquiry,
  SupportFormValues,
  SupportSettings,
  TestimonialItem,
} from './src/types/galaxyMail.ts';
import {
  BLOG_CATEGORIES,
  CAREER_ENQUIRY_TYPES,
  CAREER_OPPORTUNITY_TYPES,
  CAREER_POSTING_STATUSES,
  CAREER_WORK_MODES,
  normalizeAdsensePublisherId,
  normalizeCareerSettings,
  normalizeLogoShape,
  normalizeLogoSize,
  normalizeSiteBranding,
  normalizeSupportSettings,
  slugifyBlogTitle,
  sortBlogPosts,
  sortCareerEnquiries,
  sortCareerPostings,
  sortSupportEnquiries,
  upgradeLegacyCatalogProducts,
  upgradeLegacyPricingTiers,
  validateBlogPostInput,
  validateCareerEnquiryInput,
  validateCareerEnquiryUpdateInput,
  validateCareerPostingInput,
  validateCareerSettingsInput,
  validateEnquiryUpdateInput,
  validateSiteBrandingInput,
  validateSiteSeoSettingsInput,
  validateSupportEnquiryInput,
  validateSupportSettingsInput,
} from './src/utils/galaxyMailLogic.ts';
import {
  buildAdsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoIntoHtmlTemplate,
  resolveRouteSeoMeta,
} from './src/utils/seoEngine.ts';
import { renderCrawlerRootHtml } from './src/utils/ssrRenderer.ts';
import {
  sendCareerEnquiryEmail,
  sendSupportEnquiryEmail,
} from './src/services/enquiryMailer.ts';

interface StoredAdminUser extends AdminUser {
  salt: string;
  passwordHash: string;
}

interface GalaxyMailStoreData {
  users: StoredAdminUser[];
  branding: SiteBranding;
  dashboardPhotos: DashboardPhoto[];
  pricingTiers: PricingTier[];
  catalogProducts: CatalogProduct[];
  testimonials: TestimonialItem[];
  blogPosts: BlogPost[];
  seoSettings: SiteSeoSettings;
  supportSettings: SupportSettings;
  supportEnquiries: SupportEnquiry[];
  careerSettings: CareerSettings;
  careerPostings: CareerPosting[];
  careerEnquiries: CareerEnquiry[];
}

interface AuthenticatedRequest extends Request {
  adminUser?: StoredAdminUser;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'galaxymail-store.json');
const SECRET_PATH = path.join(DATA_DIR, '.session-secret');
const SESSION_COOKIE_NAME = 'gm_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]+$/;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getSessionSecret(): string {
  ensureDataDir();
  if (fs.existsSync(SECRET_PATH)) {
    const existing = fs.readFileSync(SECRET_PATH, 'utf8').trim();
    if (existing.length >= 32) {
      return existing;
    }
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_PATH, generated, { mode: 0o600 });
  return generated;
}

const SESSION_SECRET = getSessionSecret();

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function signSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: userId,
      exp: Date.now() + SESSION_TTL_MS,
    }),
    'utf8'
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, signature] = parts;
  if (!payloadB64 || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { uid?: string; exp?: number };
    if (!parsed.uid || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

function createInitialSeedUsers(): StoredAdminUser[] {
  const now = new Date().toISOString();
  const { salt, hash } = hashPassword('GalaxyAdmin@2026');
  return [
    {
      id: 'admin-owner',
      username: 'admin',
      email: 'sharspireanimesh@gmail.com',
      displayName: 'GalaxyMail Admin',
      role: 'Owner',
      salt,
      passwordHash: hash,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function sortPhotos(photos: DashboardPhoto[]): DashboardPhoto[] {
  return [...photos].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });
}

function sortTiers(tiers: PricingTier[]): PricingTier[] {
  return [...tiers].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
}

function sortProducts(products: CatalogProduct[]): CatalogProduct[] {
  return [...products].sort((a, b) => a.sortOrder - b.sortOrder);
}

function sortTestimonials(items: TestimonialItem[]): TestimonialItem[] {
  return [...items].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
}

function normalizeSeoSettings(raw: Partial<SiteSeoSettings> | undefined): SiteSeoSettings {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SITE_SEO);
  }
  const routeKeys: PublicSeoRouteKey[] = [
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
  const pages = { ...DEFAULT_SITE_SEO.pages };
  if (raw.pages && typeof raw.pages === 'object') {
    for (const key of routeKeys) {
      const candidate = raw.pages[key];
      if (candidate && typeof candidate === 'object') {
        pages[key] = {
          title:
            typeof candidate.title === 'string' && candidate.title.trim()
              ? candidate.title.trim()
              : DEFAULT_SITE_SEO.pages[key].title,
          description:
            typeof candidate.description === 'string' && candidate.description.trim()
              ? candidate.description.trim()
              : DEFAULT_SITE_SEO.pages[key].description,
          ogImageUrl:
            typeof candidate.ogImageUrl === 'string'
              ? candidate.ogImageUrl.trim()
              : DEFAULT_SITE_SEO.pages[key].ogImageUrl,
          keywords:
            typeof candidate.keywords === 'string'
              ? candidate.keywords.trim()
              : DEFAULT_SITE_SEO.pages[key].keywords,
        };
      }
    }
  }

  return {
    siteName:
      typeof raw.siteName === 'string' && raw.siteName.trim()
        ? raw.siteName.trim()
        : DEFAULT_SITE_SEO.siteName,
    baseUrl:
      typeof raw.baseUrl === 'string' && raw.baseUrl.trim()
        ? raw.baseUrl.trim()
        : DEFAULT_SITE_SEO.baseUrl,
    titleSuffix:
      typeof raw.titleSuffix === 'string'
        ? raw.titleSuffix.trim()
        : DEFAULT_SITE_SEO.titleSuffix,
    defaultDescription:
      typeof raw.defaultDescription === 'string' && raw.defaultDescription.trim()
        ? raw.defaultDescription.trim()
        : DEFAULT_SITE_SEO.defaultDescription,
    defaultOgImageUrl:
      typeof raw.defaultOgImageUrl === 'string' && raw.defaultOgImageUrl.trim()
        ? raw.defaultOgImageUrl.trim()
        : DEFAULT_SITE_SEO.defaultOgImageUrl,
    twitterHandle:
      typeof raw.twitterHandle === 'string'
        ? raw.twitterHandle.trim()
        : DEFAULT_SITE_SEO.twitterHandle,
    googleSiteVerification:
      typeof raw.googleSiteVerification === 'string'
        ? raw.googleSiteVerification.trim()
        : '',
    adsensePublisherId: normalizeAdsensePublisherId(raw.adsensePublisherId),
    adsenseAutoAdsEnabled:
      typeof raw.adsenseAutoAdsEnabled === 'boolean'
        ? raw.adsenseAutoAdsEnabled
        : false,
    adsTxtCustomEntries:
      typeof raw.adsTxtCustomEntries === 'string'
        ? raw.adsTxtCustomEntries.trim().slice(0, 2000)
        : '',
    allowIndexing:
      typeof raw.allowIndexing === 'boolean'
        ? raw.allowIndexing
        : DEFAULT_SITE_SEO.allowIndexing,
    organizationName:
      typeof raw.organizationName === 'string' && raw.organizationName.trim()
        ? raw.organizationName.trim()
        : DEFAULT_SITE_SEO.organizationName,
    organizationEmail:
      typeof raw.organizationEmail === 'string' && raw.organizationEmail.trim()
        ? raw.organizationEmail.trim()
        : DEFAULT_SITE_SEO.organizationEmail,
    pages,
  };
}

function upgradeLegacyPricingDefaults(data: GalaxyMailStoreData): boolean {
  const tierUpgrade = upgradeLegacyPricingTiers(data.pricingTiers);
  const productUpgrade = upgradeLegacyCatalogProducts(data.catalogProducts);
  let changed = tierUpgrade.changed || productUpgrade.changed;

  data.pricingTiers = tierUpgrade.tiers;
  data.catalogProducts = productUpgrade.products;

  const pricingSeo = data.seoSettings?.pages?.['/pricing'];
  if (
    pricingSeo &&
    (pricingSeo.description.includes('starting at $19/mo') ||
      pricingSeo.description.includes('starting at ₹999/mo'))
  ) {
    data.seoSettings.pages['/pricing'] = { ...DEFAULT_SITE_SEO.pages['/pricing'] };
    changed = true;
  }

  return changed;
}

function loadStore(): GalaxyMailStoreData {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    const initial: GalaxyMailStoreData = {
      users: createInitialSeedUsers(),
      branding: { ...DEFAULT_SITE_BRANDING },
      dashboardPhotos: sortPhotos(INITIAL_DASHBOARD_PHOTOS),
      pricingTiers: sortTiers(PRICING_TIERS),
      catalogProducts: sortProducts(INITIAL_CATALOG_PRODUCTS),
      testimonials: sortTestimonials(TESTIMONIALS),
      blogPosts: sortBlogPosts(INITIAL_BLOG_POSTS),
      seoSettings: structuredClone(DEFAULT_SITE_SEO),
      supportSettings: structuredClone(DEFAULT_SUPPORT_SETTINGS),
      supportEnquiries: [],
      careerSettings: structuredClone(DEFAULT_CAREER_SETTINGS),
      careerPostings: sortCareerPostings(INITIAL_CAREER_POSTINGS),
      careerEnquiries: [],
    };
    saveStore(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<GalaxyMailStoreData>;
    const users =
      Array.isArray(parsed.users) && parsed.users.length > 0
        ? parsed.users
        : createInitialSeedUsers();
    const branding: SiteBranding = normalizeSiteBranding(
      parsed.branding,
      DEFAULT_SITE_BRANDING
    );

    const data: GalaxyMailStoreData = {
      users,
      branding,
      dashboardPhotos: Array.isArray(parsed.dashboardPhotos)
        ? sortPhotos(parsed.dashboardPhotos)
        : sortPhotos(INITIAL_DASHBOARD_PHOTOS),
      pricingTiers: Array.isArray(parsed.pricingTiers)
        ? sortTiers(parsed.pricingTiers)
        : sortTiers(PRICING_TIERS),
      catalogProducts: Array.isArray(parsed.catalogProducts)
        ? sortProducts(parsed.catalogProducts)
        : sortProducts(INITIAL_CATALOG_PRODUCTS),
      testimonials: Array.isArray(parsed.testimonials)
        ? sortTestimonials(parsed.testimonials)
        : sortTestimonials(TESTIMONIALS),
      blogPosts: Array.isArray(parsed.blogPosts)
        ? sortBlogPosts(parsed.blogPosts)
        : sortBlogPosts(INITIAL_BLOG_POSTS),
      seoSettings: normalizeSeoSettings(parsed.seoSettings),
      supportSettings: normalizeSupportSettings(
        parsed.supportSettings,
        DEFAULT_SUPPORT_SETTINGS
      ),
      supportEnquiries: Array.isArray(parsed.supportEnquiries)
        ? sortSupportEnquiries(parsed.supportEnquiries)
        : [],
      careerSettings: normalizeCareerSettings(
        parsed.careerSettings,
        DEFAULT_CAREER_SETTINGS
      ),
      careerPostings: Array.isArray(parsed.careerPostings)
        ? sortCareerPostings(parsed.careerPostings)
        : sortCareerPostings(INITIAL_CAREER_POSTINGS),
      careerEnquiries: Array.isArray(parsed.careerEnquiries)
        ? sortCareerEnquiries(parsed.careerEnquiries)
        : [],
    };
    if (upgradeLegacyPricingDefaults(data)) {
      saveStore(data);
    }
    return data;
  } catch {
    const fallback: GalaxyMailStoreData = {
      users: createInitialSeedUsers(),
      branding: { ...DEFAULT_SITE_BRANDING },
      dashboardPhotos: sortPhotos(INITIAL_DASHBOARD_PHOTOS),
      pricingTiers: sortTiers(PRICING_TIERS),
      catalogProducts: sortProducts(INITIAL_CATALOG_PRODUCTS),
      testimonials: sortTestimonials(TESTIMONIALS),
      blogPosts: sortBlogPosts(INITIAL_BLOG_POSTS),
      seoSettings: structuredClone(DEFAULT_SITE_SEO),
      supportSettings: structuredClone(DEFAULT_SUPPORT_SETTINGS),
      supportEnquiries: [],
      careerSettings: structuredClone(DEFAULT_CAREER_SETTINGS),
      careerPostings: sortCareerPostings(INITIAL_CAREER_POSTINGS),
      careerEnquiries: [],
    };
    saveStore(fallback);
    return fallback;
  }
}

function saveStore(data: GalaxyMailStoreData): void {
  ensureDataDir();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function sanitizeUser(user: StoredAdminUser): AdminUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function createSlug(prefix: string, label: string): string {
  const safe = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return `${prefix}-${safe || 'item'}-${crypto.randomBytes(3).toString('hex')}`;
}

function extractCookies(header: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    result[key] = decodeURIComponent(val);
  }
  return result;
}

function getTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = extractCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    isHttps ? 'SameSite=None; Secure' : 'SameSite=Lax',
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None; Secure' : 'SameSite=Lax',
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function resolveSessionUser(req: Request, store: GalaxyMailStoreData): StoredAdminUser | null {
  const token = getTokenFromRequest(req);
  if (!token) return null;
  const uid = verifySessionToken(token);
  if (!uid) return null;
  return store.users.find((u) => u.id === uid) || null;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const store = loadStore();
  const user = resolveSessionUser(req, store);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in to the Admin Portal.' });
    return;
  }
  req.adminUser = user;
  next();
}

function validatePhotoPayload(body: Record<string, unknown>): {
  error?: string;
  value?: Omit<DashboardPhoto, 'id'>;
} {
  const title = String(body.title ?? '').trim();
  const category = String(body.category ?? 'Overview') as DashboardPhotoCategory;
  const caption = String(body.caption ?? '').trim();
  const imageUrl = String(body.imageUrl ?? '').trim();
  const isFeatured = Boolean(body.isFeatured);
  const sortOrder = Number(body.sortOrder ?? 0);

  if (title.length < 2 || title.length > 120) {
    return { error: 'Title must be between 2 and 120 characters.' };
  }
  if (!['Overview', 'Campaigns', 'Deliverability', 'SMTP'].includes(category)) {
    return { error: 'Invalid dashboard photo category.' };
  }
  if (caption.length > 400) {
    return { error: 'Caption must be 400 characters or fewer.' };
  }
  if (imageUrl.length < 5 || imageUrl.length > 380000) {
    return { error: 'Image URL or upload payload must be between 5 bytes and 380KB.' };
  }
  if (
    !imageUrl.startsWith('/') &&
    !imageUrl.startsWith('https://') &&
    !imageUrl.startsWith('http://') &&
    !imageUrl.startsWith('data:image/')
  ) {
    return { error: 'Invalid image source format.' };
  }

  return {
    value: {
      title,
      category,
      caption,
      imageUrl,
      isFeatured,
      sortOrder: Number.isFinite(sortOrder) ? Math.max(0, Math.min(1000, sortOrder)) : 0,
    },
  };
}

function validateTierPayload(body: Record<string, unknown>): {
  error?: string;
  value?: Omit<PricingTier, 'id'>;
} {
  const name = String(body.name ?? '').trim();
  const audience = String(body.audience ?? '').trim();
  const monthlyPrice = Number(body.monthlyPrice);
  const emailsPerMonth = Number(body.emailsPerMonth);
  const contactsLimit = String(body.contactsLimit ?? '').trim();
  const domainsLimit = String(body.domainsLimit ?? '').trim();
  const supportSla = String(body.supportSla ?? '').trim();
  const recommended = Boolean(body.recommended);
  const sortOrder = Number(body.sortOrder ?? 0);
  const highlights = Array.isArray(body.highlights)
    ? body.highlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 8)
    : [];

  if (name.length < 2 || name.length > 60) {
    return { error: 'Plan name must be between 2 and 60 characters.' };
  }
  if (audience.length < 2 || audience.length > 120) {
    return { error: 'Audience description must be between 2 and 120 characters.' };
  }
  if (!Number.isFinite(monthlyPrice) || monthlyPrice < 0 || monthlyPrice > 100000) {
    return { error: 'Monthly price must be between $0 and $100,000.' };
  }
  if (!Number.isFinite(emailsPerMonth) || emailsPerMonth < 100 || emailsPerMonth > 100000000) {
    return { error: 'Monthly emails must be at least 100.' };
  }
  if (contactsLimit.length < 2 || domainsLimit.length < 2 || supportSla.length < 2) {
    return { error: 'Contacts Limit, Domains Limit, and Support SLA are required.' };
  }
  if (highlights.length === 0) {
    return { error: 'Include at least 1 plan highlight.' };
  }

  return {
    value: {
      name,
      audience,
      monthlyPrice,
      emailsPerMonth,
      contactsLimit,
      domainsLimit,
      supportSla,
      recommended,
      highlights,
      sortOrder: Number.isFinite(sortOrder) ? Math.max(0, Math.min(1000, sortOrder)) : 0,
    },
  };
}

function validateProductPayload(body: Record<string, unknown>): {
  error?: string;
  value?: Omit<CatalogProduct, 'id'>;
} {
  const name = String(body.name ?? '').trim();
  const category = String(body.category ?? 'Add-on') as ProductCategory;
  const price = Number(body.price);
  const billingUnit = String(body.billingUnit ?? 'monthly') as ProductBillingUnit;
  const summary = String(body.summary ?? '').trim();
  const featured = Boolean(body.featured);
  const sortOrder = Number(body.sortOrder ?? 0);
  const features = Array.isArray(body.features)
    ? body.features.map((f) => String(f).trim()).filter(Boolean).slice(0, 6)
    : [];

  if (name.length < 2 || name.length > 80) {
    return { error: 'Product name must be between 2 and 80 characters.' };
  }
  if (!['Core Module', 'Add-on', 'Infrastructure'].includes(category)) {
    return { error: 'Invalid product category.' };
  }
  if (!Number.isFinite(price) || price < 0 || price > 100000) {
    return { error: 'Price must be between $0 and $100,000.' };
  }
  if (!['monthly', 'one-time', 'per-10k'].includes(billingUnit)) {
    return { error: 'Invalid billing unit.' };
  }
  if (summary.length < 5 || summary.length > 280) {
    return { error: 'Product summary must be between 5 and 280 characters.' };
  }
  if (features.length === 0) {
    return { error: 'Include at least 1 product capability bullet.' };
  }

  return {
    value: {
      name,
      category,
      price,
      billingUnit,
      summary,
      features,
      featured,
      sortOrder: Number.isFinite(sortOrder) ? Math.max(0, Math.min(1000, sortOrder)) : 0,
    },
  };
}

function validateUserPayload(
  body: Record<string, unknown>,
  requirePassword: boolean
): {
  error?: string;
  value?: {
    username: string;
    email: string;
    displayName: string;
    role: AdminRole;
    password?: string;
  };
} {
  const username = String(body.username ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const displayName = String(body.displayName ?? '').trim();
  const role: AdminRole = body.role === 'Editor' ? 'Editor' : 'Owner';
  const password = body.password !== undefined ? String(body.password) : '';

  if (username.length < 3 || username.length > 32 || !USERNAME_REGEX.test(username)) {
    return {
      error:
        'Username must be 3-32 characters (letters, numbers, ".", "_", "-").',
    };
  }
  if (!EMAIL_REGEX.test(email)) {
    return { error: 'Enter a valid email address.' };
  }
  if (displayName.length < 2 || displayName.length > 60) {
    return { error: 'Display name must be between 2 and 60 characters.' };
  }
  if (requirePassword || password.trim().length > 0) {
    if (password.length < 6 || password.length > 128) {
      return { error: 'Password must be between 6 and 128 characters.' };
    }
  }

  return {
    value: {
      username,
      email,
      displayName,
      role,
      password: password.trim().length > 0 ? password : undefined,
    },
  };
}

function isValidImageSource(imageUrl: string): boolean {
  return (
    imageUrl.startsWith('/') ||
    imageUrl.startsWith('https://') ||
    imageUrl.startsWith('http://') ||
    imageUrl.startsWith('data:image/')
  );
}

function validateBrandingPayload(body: Record<string, unknown>): {
  error?: string;
  value?: SiteBranding;
} {
  const logoUrl = String(body.logoUrl ?? '').trim();
  const brandAlt = String(body.brandAlt ?? '').trim();
  const logoShape = normalizeLogoShape(body.logoShape);
  const logoSize = normalizeLogoSize(body.logoSize);
  const showBrandName = body.showBrandName !== false;
  const brandName = String(
    body.brandName ?? (showBrandName ? DEFAULT_SITE_BRANDING.brandName ?? 'GalaxyMail' : '')
  ).trim();
  const brandTagline = String(body.brandTagline ?? '').trim();

  const candidate: SiteBranding = {
    logoUrl,
    brandAlt,
    logoShape,
    logoSize,
    showBrandName,
    brandName,
    brandTagline,
  };

  const validationError = validateSiteBrandingInput(candidate);
  if (validationError) {
    return { error: validationError };
  }
  if (!isValidImageSource(logoUrl)) {
    return { error: 'Logo must be an uploaded image, /assets path, or HTTP(S) URL.' };
  }

  return { value: candidate };
}

function validateTestimonialPayload(body: Record<string, unknown>): {
  error?: string;
  value?: Omit<TestimonialItem, 'id'>;
} {
  const authorName = String(body.authorName ?? '').trim();
  const role = String(body.role ?? '').trim();
  const company = String(body.company ?? '').trim();
  const quote = String(body.quote ?? '').trim();
  const avatarUrl = String(body.avatarUrl ?? '').trim();
  const rating = Number(body.rating ?? 5);
  const beforeMetric = String(body.beforeMetric ?? '').trim().slice(0, 60);
  const afterMetric = String(body.afterMetric ?? '').trim().slice(0, 60);
  const timeframe = String(body.timeframe ?? '').trim().slice(0, 60);
  const sortOrder = Number(body.sortOrder ?? 0);

  if (authorName.length < 2 || authorName.length > 80) {
    return { error: 'Customer name must be between 2 and 80 characters.' };
  }
  if (role.length < 2 || role.length > 80) {
    return { error: 'Customer position/role must be between 2 and 80 characters.' };
  }
  if (company.length < 1 || company.length > 80) {
    return { error: 'Company name must be between 1 and 80 characters.' };
  }
  if (quote.length < 10 || quote.length > 500) {
    return { error: 'Customer review quote must be between 10 and 500 characters.' };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: 'Star rating must be an integer between 1 and 5.' };
  }
  if (avatarUrl.length > 0) {
    if (avatarUrl.length > 380000) {
      return { error: 'Customer image payload exceeds 380KB limit.' };
    }
    if (!isValidImageSource(avatarUrl)) {
      return { error: 'Invalid customer image format.' };
    }
  }

  return {
    value: {
      authorName,
      role,
      company,
      quote,
      avatarUrl: avatarUrl || undefined,
      rating,
      beforeMetric,
      afterMetric,
      timeframe,
      sortOrder: Number.isFinite(sortOrder) ? Math.max(0, Math.min(1000, sortOrder)) : 0,
    },
  };
}

function validateBlogPayload(body: Record<string, unknown>): {
  error?: string;
  value?: Omit<BlogPost, 'id' | 'publishedAt' | 'updatedAt'> & { publishedAt?: string };
} {
  const title = String(body.title ?? '').trim();
  const slug = slugifyBlogTitle(String(body.slug ?? title));
  const excerpt = String(body.excerpt ?? '').trim();
  const content = String(body.content ?? '').trim();
  const coverImageUrl = String(body.coverImageUrl ?? '').trim();
  const categoryRaw = String(body.category ?? 'Deliverability') as BlogCategory;
  const category = BLOG_CATEGORIES.includes(categoryRaw)
    ? categoryRaw
    : 'Deliverability';
  const authorName = String(body.authorName ?? 'GalaxyMail Editorial').trim();
  const authorRole = String(body.authorRole ?? 'Deliverability Team').trim();
  const readTimeMinutes = Math.max(
    1,
    Math.min(120, Math.round(Number(body.readTimeMinutes) || 3))
  );
  const status: BlogPostStatus = body.status === 'draft' ? 'draft' : 'published';
  const featured = Boolean(body.featured);
  const publishedAt =
    typeof body.publishedAt === 'string' && body.publishedAt.trim()
      ? body.publishedAt.trim()
      : undefined;

  const rawSeo =
    body.seo && typeof body.seo === 'object'
      ? (body.seo as Record<string, unknown>)
      : {};
  const seo = {
    metaTitle: String(rawSeo.metaTitle ?? '').trim(),
    metaDescription: String(rawSeo.metaDescription ?? '').trim(),
    focusKeyword: String(rawSeo.focusKeyword ?? '').trim().slice(0, 80),
    ogImageUrl: String(rawSeo.ogImageUrl ?? '').trim(),
    canonicalUrl: String(rawSeo.canonicalUrl ?? '').trim(),
    noIndex: Boolean(rawSeo.noIndex),
  };

  const rawGallery = Array.isArray(body.galleryImages) ? body.galleryImages : [];
  const galleryImages: BlogGalleryImage[] = rawGallery
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 12)
    .map((item, idx) => ({
      id: String(item.id ?? `img-${idx + 1}`).trim() || `img-${idx + 1}`,
      url: String(item.url ?? '').trim(),
      caption: String(item.caption ?? '').trim().slice(0, 200),
    }))
    .filter((item) => item.url.length > 0);

  const payload = {
    slug,
    title,
    excerpt,
    content,
    coverImageUrl,
    galleryImages,
    category,
    authorName,
    authorRole,
    readTimeMinutes,
    status,
    featured,
    publishedAt,
    seo,
  };

  const validationError = validateBlogPostInput(payload);
  if (validationError) {
    return { error: validationError };
  }

  return { value: payload };
}

function validateCareerPostingPayload(body: Record<string, unknown>): {
  error?: string;
  value?: Omit<CareerPosting, 'id' | 'createdAt' | 'updatedAt'>;
} {
  const title = String(body.title ?? '').trim();
  const slug = slugifyBlogTitle(String(body.slug ?? title));
  const rawType = String(body.opportunityType ?? 'job').trim() as CareerOpportunityType;
  const opportunityType = CAREER_OPPORTUNITY_TYPES.includes(rawType) ? rawType : 'job';
  const department = String(body.department ?? '').trim();
  const location = String(body.location ?? '').trim();
  const rawWorkMode = String(body.workMode ?? 'Remote').trim() as CareerWorkMode;
  const workMode = CAREER_WORK_MODES.includes(rawWorkMode) ? rawWorkMode : 'Remote';
  const employmentType = String(
    body.employmentType ?? (opportunityType === 'internship' ? 'Paid Internship' : 'Full-Time')
  ).trim();
  const compensation = String(body.compensation ?? '').trim();
  const duration = String(body.duration ?? '').trim();
  const summary = String(body.summary ?? '').trim();
  const rawStatus = String(body.status ?? 'open').trim() as CareerPostingStatus;
  const status = CAREER_POSTING_STATUSES.includes(rawStatus) ? rawStatus : 'open';
  const featured = Boolean(body.featured);
  const sortOrderNum = Number(body.sortOrder ?? 0);
  const sortOrder = Number.isFinite(sortOrderNum)
    ? Math.max(0, Math.min(1000, Math.round(sortOrderNum)))
    : 0;

  const responsibilities = Array.isArray(body.responsibilities)
    ? body.responsibilities.map((item) => String(item ?? '').trim()).filter(Boolean).slice(0, 10)
    : [];
  const requirements = Array.isArray(body.requirements)
    ? body.requirements.map((item) => String(item ?? '').trim()).filter(Boolean).slice(0, 10)
    : [];

  const payload: Omit<CareerPosting, 'id' | 'createdAt' | 'updatedAt'> = {
    title,
    slug,
    opportunityType,
    department,
    location,
    workMode,
    employmentType,
    compensation,
    duration,
    summary,
    responsibilities,
    requirements,
    status,
    featured,
    sortOrder,
  };

  const validationError = validateCareerPostingInput(payload);
  if (validationError) {
    return { error: validationError };
  }
  return { value: payload };
}

function getRequestOrigin(req: Request): string {
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    typeof protoHeader === 'string'
      ? protoHeader.split(',')[0].trim()
      : req.protocol || 'http';
  const host = req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

async function startServer(): Promise<void> {
  loadStore();

  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  // Crawler SEO & AdSense Endpoints
  app.get('/robots.txt', (req, res) => {
    const store = loadStore();
    const origin = getRequestOrigin(req);
    const effectiveOrigin = store.seoSettings.baseUrl.trim() || origin;
    res
      .type('text/plain; charset=utf-8')
      .send(buildRobotsTxt(effectiveOrigin, store.seoSettings));
  });

  app.get('/sitemap.xml', (req, res) => {
    const store = loadStore();
    const origin = getRequestOrigin(req);
    const effectiveOrigin = store.seoSettings.baseUrl.trim() || origin;
    res
      .type('application/xml; charset=utf-8')
      .send(buildSitemapXml(effectiveOrigin, store.seoSettings, store.blogPosts));
  });

  app.get('/ads.txt', (_req, res) => {
    const store = loadStore();
    res
      .type('text/plain; charset=utf-8')
      .send(buildAdsTxt(store.seoSettings));
  });

  // Public Storefront Read Endpoint (only published blog posts & open career postings)
  app.get('/api/storefront', (_req, res) => {
    const store = loadStore();
    res.set('Cache-Control', 'no-store');
    res.json({
      branding: store.branding,
      dashboardPhotos: sortPhotos(store.dashboardPhotos),
      pricingTiers: sortTiers(store.pricingTiers),
      catalogProducts: sortProducts(store.catalogProducts),
      testimonials: sortTestimonials(store.testimonials),
      blogPosts: sortBlogPosts(
        store.blogPosts.filter((post) => post.status === 'published')
      ),
      seoSettings: store.seoSettings,
      supportSettings: store.supportSettings,
      careerSettings: store.careerSettings,
      careerPostings: sortCareerPostings(
        store.careerPostings.filter((posting) => posting.status === 'open')
      ),
    });
  });

  // Public Career Application & Internship Enquiry Submission
  app.post('/api/careers/enquiries', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawType = String(body.opportunityType ?? 'general').trim().toLowerCase() as CareerEnquiryType;
    const opportunityType: CareerEnquiryType = CAREER_ENQUIRY_TYPES.includes(rawType)
      ? rawType
      : 'general';

    const candidate: CareerFormValues = {
      opportunityType,
      postingId: String(body.postingId ?? '').trim().slice(0, 128),
      postingTitle:
        String(body.postingTitle ?? '').trim() || 'General Career / Internship Enquiry',
      fullName: String(body.fullName ?? '').trim(),
      email: String(body.email ?? '').trim(),
      phone: String(body.phone ?? '').trim(),
      location: String(body.location ?? '').trim(),
      portfolioUrl: String(body.portfolioUrl ?? '').trim(),
      experienceSummary: String(body.experienceSummary ?? '').trim(),
      coverMessage: String(body.coverMessage ?? '').trim(),
    };

    const validationError = validateCareerEnquiryInput(candidate);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const rawId = typeof body.id === 'string' ? body.id.trim() : '';
    const id = /^[a-zA-Z0-9_-]{4,64}$/.test(rawId)
      ? rawId
      : `car-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

    const rawRef = typeof body.referenceId === 'string' ? body.referenceId.trim() : '';
    const referenceId = /^[a-zA-Z0-9_-]{4,32}$/.test(rawRef)
      ? rawRef
      : `CR-${crypto.randomInt(10000, 99999)}`;

    const now = new Date().toISOString();
    const record: CareerEnquiry = {
      id,
      referenceId,
      opportunityType,
      postingId: candidate.postingId,
      postingTitle: candidate.postingTitle,
      status: 'new',
      fullName: candidate.fullName,
      email: candidate.email,
      phone: candidate.phone,
      location: candidate.location,
      portfolioUrl: candidate.portfolioUrl,
      experienceSummary: candidate.experienceSummary,
      coverMessage: candidate.coverMessage,
      adminNotes: '',
      createdAt: now,
      updatedAt: now,
    };

    const store = loadStore();
    store.careerEnquiries = sortCareerEnquiries([
      record,
      ...store.careerEnquiries.filter((item) => item.id !== id),
    ]);
    saveStore(store);

    let emailNotified = false;
    try {
      const delivery = await sendCareerEnquiryEmail(record, store.supportSettings);
      emailNotified = delivery.sent;
    } catch {
      emailNotified = false;
    }

    res.status(201).json({ enquiry: record, emailNotified });
  });

  // Public Support & Sales Enquiry Submission
  app.post('/api/support/enquiries', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const departmentRaw = String(body.department ?? 'support').trim().toLowerCase();
    const department: EnquiryDepartment = departmentRaw === 'sales' ? 'sales' : 'support';
    const candidate: SupportFormValues = {
      department,
      fullName: String(body.fullName ?? '').trim(),
      email: String(body.email ?? '').trim(),
      phone: String(body.phone ?? '').trim(),
      topic: String(body.topic ?? 'General Trial & Onboarding').trim(),
      monthlyVolume: String(body.monthlyVolume ?? '25,000 - 150,000 emails/mo').trim(),
      message: String(body.message ?? '').trim(),
    };

    const validationError = validateSupportEnquiryInput(candidate);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const rawId = typeof body.id === 'string' ? body.id.trim() : '';
    const id = /^[a-zA-Z0-9_-]{4,64}$/.test(rawId)
      ? rawId
      : `enq-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

    const rawTicket = typeof body.ticketId === 'string' ? body.ticketId.trim() : '';
    const ticketId = /^[a-zA-Z0-9_-]{4,32}$/.test(rawTicket)
      ? rawTicket
      : `GM-${crypto.randomInt(10000, 99999)}`;

    const now = new Date().toISOString();
    const record: SupportEnquiry = {
      id,
      ticketId,
      department,
      status: 'new',
      fullName: candidate.fullName,
      email: candidate.email,
      phone: candidate.phone || '',
      topic: candidate.topic,
      monthlyVolume: candidate.monthlyVolume,
      message: candidate.message,
      adminNotes: '',
      createdAt: now,
      updatedAt: now,
    };

    const store = loadStore();
    store.supportEnquiries = sortSupportEnquiries([
      record,
      ...store.supportEnquiries.filter((item) => item.id !== id),
    ]);
    saveStore(store);

    let emailNotified = false;
    try {
      const delivery = await sendSupportEnquiryEmail(record, store.supportSettings);
      emailNotified = delivery.sent;
    } catch {
      emailNotified = false;
    }

    res.status(201).json({ enquiry: record, emailNotified });
  });

  // Admin Auth Endpoints
  app.get('/api/admin/session', (req, res) => {
    const store = loadStore();
    const user = resolveSessionUser(req, store);
    res.json({
      authenticated: Boolean(user),
      user: user ? sanitizeUser(user) : null,
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const identifier = String(req.body?.identifier ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!identifier || !password) {
      res.status(400).json({ error: 'Enter both username or email and password.' });
      return;
    }

    const store = loadStore();
    const matchedUser = store.users.find(
      (u) =>
        u.username.toLowerCase() === identifier ||
        u.email.toLowerCase() === identifier
    );

    if (!matchedUser || !verifyPassword(password, matchedUser.salt, matchedUser.passwordHash)) {
      res.status(401).json({ error: 'Invalid username/email or password.' });
      return;
    }

    const token = signSessionToken(matchedUser.id);
    setSessionCookie(req, res, token);
    res.json({
      user: sanitizeUser(matchedUser),
      token,
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Admin Users CRUD Endpoints (Protected)
  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({
      users: store.users.map(sanitizeUser),
    });
  });

  app.post('/api/admin/users', requireAdmin, (req, res) => {
    const validated = validateUserPayload(req.body ?? {}, true);
    if (validated.error || !validated.value || !validated.value.password) {
      res.status(400).json({ error: validated.error || 'Invalid user payload.' });
      return;
    }

    const store = loadStore();
    const { username, email, displayName, role, password } = validated.value;

    const usernameTaken = store.users.some(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
    if (usernameTaken) {
      res.status(409).json({ error: `Username "${username}" is already in use.` });
      return;
    }

    const emailTaken = store.users.some(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
    if (emailTaken) {
      res.status(409).json({ error: `Email "${email}" is already registered.` });
      return;
    }

    const now = new Date().toISOString();
    const { salt, hash } = hashPassword(password);
    const created: StoredAdminUser = {
      id: createSlug('usr', username),
      username,
      email,
      displayName,
      role,
      salt,
      passwordHash: hash,
      createdAt: now,
      updatedAt: now,
    };

    store.users.push(created);
    saveStore(store);

    res.status(201).json({
      user: sanitizeUser(created),
      users: store.users.map(sanitizeUser),
    });
  });

  app.put('/api/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const targetId = String(req.params.id);
    const validated = validateUserPayload(req.body ?? {}, false);
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error || 'Invalid user update.' });
      return;
    }

    const store = loadStore();
    const idx = store.users.findIndex((u) => u.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Admin user not found.' });
      return;
    }

    const { username, email, displayName, role, password } = validated.value;

    const duplicateUsername = store.users.some(
      (u) => u.id !== targetId && u.username.toLowerCase() === username.toLowerCase()
    );
    if (duplicateUsername) {
      res.status(409).json({ error: `Username "${username}" belongs to another user.` });
      return;
    }

    const duplicateEmail = store.users.some(
      (u) => u.id !== targetId && u.email.toLowerCase() === email.toLowerCase()
    );
    if (duplicateEmail) {
      res.status(409).json({ error: `Email "${email}" belongs to another user.` });
      return;
    }

    const currentRecord = store.users[idx];
    if (currentRecord.role === 'Owner' && role !== 'Owner') {
      const otherOwners = store.users.filter(
        (u) => u.id !== targetId && u.role === 'Owner'
      );
      if (otherOwners.length === 0) {
        res.status(400).json({ error: 'At least one Owner account must remain active.' });
        return;
      }
    }

    let salt = currentRecord.salt;
    let passwordHash = currentRecord.passwordHash;
    if (password) {
      const nextHash = hashPassword(password);
      salt = nextHash.salt;
      passwordHash = nextHash.hash;
    }

    const updated: StoredAdminUser = {
      ...currentRecord,
      username,
      email,
      displayName,
      role,
      salt,
      passwordHash,
      updatedAt: new Date().toISOString(),
    };

    store.users[idx] = updated;
    saveStore(store);

    res.json({
      user: sanitizeUser(updated),
      users: store.users.map(sanitizeUser),
      updatedSelf: req.adminUser?.id === targetId,
    });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const targetId = String(req.params.id);
    const store = loadStore();

    if (req.adminUser?.id === targetId) {
      res.status(400).json({ error: 'You cannot delete the currently signed-in account.' });
      return;
    }
    if (store.users.length <= 1) {
      res.status(400).json({ error: 'Cannot delete the only remaining admin account.' });
      return;
    }

    const exists = store.users.some((u) => u.id === targetId);
    if (!exists) {
      res.status(404).json({ error: 'Admin user not found.' });
      return;
    }

    store.users = store.users.filter((u) => u.id !== targetId);
    saveStore(store);
    res.json({ users: store.users.map(sanitizeUser) });
  });

  // Admin Photos CRUD
  app.post('/api/admin/photos', requireAdmin, (req, res) => {
    const validated = validatePhotoPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    const id = createSlug('photo', validated.value.title);
    const nextPhoto: DashboardPhoto = { id, ...validated.value };

    if (nextPhoto.isFeatured) {
      store.dashboardPhotos = store.dashboardPhotos.map((p) => ({
        ...p,
        isFeatured: false,
      }));
    }
    store.dashboardPhotos.push(nextPhoto);
    store.dashboardPhotos = sortPhotos(store.dashboardPhotos);
    saveStore(store);
    res.status(201).json({ photo: nextPhoto, dashboardPhotos: store.dashboardPhotos });
  });

  app.put('/api/admin/photos/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const validated = validatePhotoPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    const idx = store.dashboardPhotos.findIndex((p) => p.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Dashboard photo not found.' });
      return;
    }

    if (validated.value.isFeatured) {
      store.dashboardPhotos = store.dashboardPhotos.map((p) => ({
        ...p,
        isFeatured: false,
      }));
    }
    const updated: DashboardPhoto = { id: targetId, ...validated.value };
    store.dashboardPhotos[idx] = updated;
    store.dashboardPhotos = sortPhotos(store.dashboardPhotos);
    saveStore(store);
    res.json({ photo: updated, dashboardPhotos: store.dashboardPhotos });
  });

  app.post('/api/admin/photos/:id/feature', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const store = loadStore();
    if (!store.dashboardPhotos.some((p) => p.id === targetId)) {
      res.status(404).json({ error: 'Dashboard photo not found.' });
      return;
    }

    store.dashboardPhotos = sortPhotos(
      store.dashboardPhotos.map((p) => ({
        ...p,
        isFeatured: p.id === targetId,
      }))
    );
    saveStore(store);
    res.json({ dashboardPhotos: store.dashboardPhotos });
  });

  app.delete('/api/admin/photos/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const store = loadStore();
    store.dashboardPhotos = sortPhotos(
      store.dashboardPhotos.filter((p) => p.id !== targetId)
    );
    saveStore(store);
    res.json({ dashboardPhotos: store.dashboardPhotos });
  });

  // Admin Pricing Tiers CRUD
  app.post('/api/admin/pricing', requireAdmin, (req, res) => {
    const validated = validateTierPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    const id = createSlug('tier', validated.value.name);
    const nextTier: PricingTier = { id, ...validated.value };
    store.pricingTiers.push(nextTier);
    store.pricingTiers = sortTiers(store.pricingTiers);
    saveStore(store);
    res.status(201).json({ tier: nextTier, pricingTiers: store.pricingTiers });
  });

  app.put('/api/admin/pricing/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const validated = validateTierPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    const idx = store.pricingTiers.findIndex((t) => t.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Pricing tier not found.' });
      return;
    }

    const updated: PricingTier = { id: targetId, ...validated.value };
    store.pricingTiers[idx] = updated;
    store.pricingTiers = sortTiers(store.pricingTiers);
    saveStore(store);
    res.json({ tier: updated, pricingTiers: store.pricingTiers });
  });

  app.delete('/api/admin/pricing/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const store = loadStore();
    store.pricingTiers = sortTiers(
      store.pricingTiers.filter((t) => t.id !== targetId)
    );
    saveStore(store);
    res.json({ pricingTiers: store.pricingTiers });
  });

  // Admin Catalog Products CRUD
  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const validated = validateProductPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    const id = createSlug('prod', validated.value.name);
    const nextProduct: CatalogProduct = { id, ...validated.value };
    store.catalogProducts.push(nextProduct);
    store.catalogProducts = sortProducts(store.catalogProducts);
    saveStore(store);
    res.status(201).json({ product: nextProduct, catalogProducts: store.catalogProducts });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const validated = validateProductPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    const idx = store.catalogProducts.findIndex((p) => p.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const updated: CatalogProduct = { id: targetId, ...validated.value };
    store.catalogProducts[idx] = updated;
    store.catalogProducts = sortProducts(store.catalogProducts);
    saveStore(store);
    res.json({ product: updated, catalogProducts: store.catalogProducts });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const store = loadStore();
    store.catalogProducts = sortProducts(
      store.catalogProducts.filter((p) => p.id !== targetId)
    );
    saveStore(store);
    res.json({ catalogProducts: store.catalogProducts });
  });

  // Admin Website Branding Endpoints
  app.put('/api/admin/branding', requireAdmin, (req, res) => {
    const validated = validateBrandingPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    store.branding = validated.value;
    saveStore(store);
    res.json({ branding: store.branding });
  });

  app.post('/api/admin/branding/reset', requireAdmin, (_req, res) => {
    const store = loadStore();
    store.branding = { ...DEFAULT_SITE_BRANDING };
    saveStore(store);
    res.json({ branding: store.branding });
  });

  // Admin Customer Outcomes / Testimonials CRUD
  app.post('/api/admin/testimonials', requireAdmin, (req, res) => {
    const validated = validateTestimonialPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    const id = createSlug('review', validated.value.authorName);
    const nextItem: TestimonialItem = { id, ...validated.value };
    store.testimonials.push(nextItem);
    store.testimonials = sortTestimonials(store.testimonials);
    saveStore(store);
    res.status(201).json({ testimonial: nextItem, testimonials: store.testimonials });
  });

  app.put('/api/admin/testimonials/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const validated = validateTestimonialPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    const idx = store.testimonials.findIndex((t) => t.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Customer testimonial not found.' });
      return;
    }

    const updated: TestimonialItem = { id: targetId, ...validated.value };
    store.testimonials[idx] = updated;
    store.testimonials = sortTestimonials(store.testimonials);
    saveStore(store);
    res.json({ testimonial: updated, testimonials: store.testimonials });
  });

  app.delete('/api/admin/testimonials/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const store = loadStore();
    store.testimonials = sortTestimonials(
      store.testimonials.filter((t) => t.id !== targetId)
    );
    saveStore(store);
    res.json({ testimonials: store.testimonials });
  });

  // Blog Posts Admin CRUD
  app.get('/api/admin/blog', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ blogPosts: sortBlogPosts(store.blogPosts) });
  });

  app.post('/api/admin/blog', requireAdmin, (req, res) => {
    const validated = validateBlogPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    if (
      store.blogPosts.some(
        (p) => p.slug.toLowerCase() === validated.value!.slug.toLowerCase()
      )
    ) {
      res.status(409).json({
        error: `A blog post with slug "${validated.value.slug}" already exists.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const newPost: BlogPost = {
      id: createSlug('blog', validated.value.slug),
      ...validated.value,
      publishedAt: validated.value.publishedAt || now,
      updatedAt: now,
    };

    if (newPost.featured) {
      store.blogPosts = store.blogPosts.map((p) => ({ ...p, featured: false }));
    }
    store.blogPosts = sortBlogPosts([newPost, ...store.blogPosts]);
    saveStore(store);
    res.status(201).json({ post: newPost, blogPosts: store.blogPosts });
  });

  app.put('/api/admin/blog/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const validated = validateBlogPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    const idx = store.blogPosts.findIndex((p) => p.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }

    if (
      store.blogPosts.some(
        (p) =>
          p.id !== targetId &&
          p.slug.toLowerCase() === validated.value!.slug.toLowerCase()
      )
    ) {
      res.status(409).json({
        error: `Another blog post already uses slug "${validated.value.slug}".`,
      });
      return;
    }

    const existing = store.blogPosts[idx];
    const now = new Date().toISOString();
    const updated: BlogPost = {
      ...existing,
      ...validated.value,
      id: targetId,
      publishedAt: validated.value.publishedAt || existing.publishedAt || now,
      updatedAt: now,
    };

    if (updated.featured) {
      store.blogPosts = store.blogPosts.map((p) =>
        p.id === targetId ? updated : { ...p, featured: false }
      );
    } else {
      store.blogPosts[idx] = updated;
    }

    store.blogPosts = sortBlogPosts(store.blogPosts);
    saveStore(store);
    res.json({ post: updated, blogPosts: store.blogPosts });
  });

  app.delete('/api/admin/blog/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const store = loadStore();
    store.blogPosts = sortBlogPosts(
      store.blogPosts.filter((p) => p.id !== targetId)
    );
    saveStore(store);
    res.json({ blogPosts: store.blogPosts });
  });

  // Site SEO Settings Admin Endpoints
  app.put('/api/admin/seo', requireAdmin, (req, res) => {
    const normalized = normalizeSeoSettings(req.body as Partial<SiteSeoSettings>);
    const validationError = validateSiteSeoSettingsInput(normalized);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const store = loadStore();
    store.seoSettings = normalized;
    saveStore(store);
    res.json({ seoSettings: store.seoSettings });
  });

  app.post('/api/admin/seo/reset', requireAdmin, (_req, res) => {
    const store = loadStore();
    store.seoSettings = structuredClone(DEFAULT_SITE_SEO);
    saveStore(store);
    res.json({ seoSettings: store.seoSettings });
  });

  // Support Contact Settings & Enquiries Admin Endpoints
  app.put('/api/admin/support-settings', requireAdmin, (req, res) => {
    const normalized = normalizeSupportSettings(
      req.body as Partial<SupportSettings>,
      DEFAULT_SUPPORT_SETTINGS
    );
    const validationError = validateSupportSettingsInput(normalized);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const store = loadStore();
    store.supportSettings = normalized;
    saveStore(store);
    res.json({ supportSettings: store.supportSettings });
  });

  app.post('/api/admin/support-settings/reset', requireAdmin, (_req, res) => {
    const store = loadStore();
    store.supportSettings = structuredClone(DEFAULT_SUPPORT_SETTINGS);
    saveStore(store);
    res.json({ supportSettings: store.supportSettings });
  });

  app.get('/api/admin/enquiries', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ enquiries: sortSupportEnquiries(store.supportEnquiries) });
  });

  app.put('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const body = (req.body ?? {}) as {
      status?: EnquiryStatus;
      department?: EnquiryDepartment;
      adminNotes?: string;
    };
    const validationError = validateEnquiryUpdateInput(body);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const store = loadStore();
    const idx = store.supportEnquiries.findIndex((item) => item.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Support/sales enquiry not found.' });
      return;
    }

    const current = store.supportEnquiries[idx];
    const updated: SupportEnquiry = {
      ...current,
      status: body.status ?? current.status,
      department: body.department ?? current.department,
      adminNotes:
        body.adminNotes !== undefined
          ? String(body.adminNotes).trim().slice(0, 1000)
          : current.adminNotes ?? '',
      updatedAt: new Date().toISOString(),
    };

    store.supportEnquiries[idx] = updated;
    store.supportEnquiries = sortSupportEnquiries(store.supportEnquiries);
    saveStore(store);
    res.json({ enquiry: updated, enquiries: store.supportEnquiries });
  });

  app.delete('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const store = loadStore();
    store.supportEnquiries = sortSupportEnquiries(
      store.supportEnquiries.filter((item) => item.id !== targetId)
    );
    saveStore(store);
    res.json({ enquiries: store.supportEnquiries });
  });

  // Careers Page Settings, Postings CRUD & Enquiries Admin Endpoints
  app.put('/api/admin/careers-settings', requireAdmin, (req, res) => {
    const normalized = normalizeCareerSettings(
      req.body as Partial<CareerSettings>,
      DEFAULT_CAREER_SETTINGS
    );
    const validationError = validateCareerSettingsInput(normalized);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const store = loadStore();
    store.careerSettings = normalized;
    saveStore(store);
    res.json({ careerSettings: store.careerSettings });
  });

  app.post('/api/admin/careers-settings/reset', requireAdmin, (_req, res) => {
    const store = loadStore();
    store.careerSettings = structuredClone(DEFAULT_CAREER_SETTINGS);
    saveStore(store);
    res.json({ careerSettings: store.careerSettings });
  });

  app.get('/api/admin/careers', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ careerPostings: sortCareerPostings(store.careerPostings) });
  });

  app.post('/api/admin/careers', requireAdmin, (req, res) => {
    const validated = validateCareerPostingPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    if (
      store.careerPostings.some(
        (item) => item.slug.toLowerCase() === validated.value!.slug.toLowerCase()
      )
    ) {
      res.status(409).json({
        error: `A career posting with slug "${validated.value.slug}" already exists.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const id = createSlug('career', validated.value.slug);
    const nextPosting: CareerPosting = {
      id,
      ...validated.value,
      createdAt: now,
      updatedAt: now,
    };

    store.careerPostings = sortCareerPostings([nextPosting, ...store.careerPostings]);
    saveStore(store);
    res.status(201).json({
      posting: nextPosting,
      careerPostings: store.careerPostings,
    });
  });

  app.put('/api/admin/careers/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const validated = validateCareerPostingPayload(req.body ?? {});
    if (validated.error || !validated.value) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const store = loadStore();
    const idx = store.careerPostings.findIndex((item) => item.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Career posting not found.' });
      return;
    }

    if (
      store.careerPostings.some(
        (item) =>
          item.id !== targetId &&
          item.slug.toLowerCase() === validated.value!.slug.toLowerCase()
      )
    ) {
      res.status(409).json({
        error: `Another career posting already uses slug "${validated.value.slug}".`,
      });
      return;
    }

    const existing = store.careerPostings[idx];
    const updated: CareerPosting = {
      ...existing,
      ...validated.value,
      id: targetId,
      createdAt: existing.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.careerPostings[idx] = updated;
    store.careerPostings = sortCareerPostings(store.careerPostings);
    saveStore(store);
    res.json({ posting: updated, careerPostings: store.careerPostings });
  });

  app.delete('/api/admin/careers/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const store = loadStore();
    store.careerPostings = sortCareerPostings(
      store.careerPostings.filter((item) => item.id !== targetId)
    );
    saveStore(store);
    res.json({ careerPostings: store.careerPostings });
  });

  app.get('/api/admin/career-enquiries', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ enquiries: sortCareerEnquiries(store.careerEnquiries) });
  });

  app.put('/api/admin/career-enquiries/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const body = (req.body ?? {}) as {
      status?: CareerEnquiryStatus;
      opportunityType?: CareerEnquiryType;
      adminNotes?: string;
    };
    const validationError = validateCareerEnquiryUpdateInput(body);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const store = loadStore();
    const idx = store.careerEnquiries.findIndex((item) => item.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Career application or enquiry not found.' });
      return;
    }

    const current = store.careerEnquiries[idx];
    const updated: CareerEnquiry = {
      ...current,
      status: body.status ?? current.status,
      opportunityType: body.opportunityType ?? current.opportunityType,
      adminNotes:
        body.adminNotes !== undefined
          ? String(body.adminNotes).trim().slice(0, 1000)
          : current.adminNotes ?? '',
      updatedAt: new Date().toISOString(),
    };

    store.careerEnquiries[idx] = updated;
    store.careerEnquiries = sortCareerEnquiries(store.careerEnquiries);
    saveStore(store);
    res.json({ enquiry: updated, enquiries: store.careerEnquiries });
  });

  app.delete('/api/admin/career-enquiries/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id);
    const store = loadStore();
    store.careerEnquiries = sortCareerEnquiries(
      store.careerEnquiries.filter((item) => item.id !== targetId)
    );
    saveStore(store);
    res.json({ enquiries: store.careerEnquiries });
  });

  // Sync missing defaults without erasing existing items or user changes
  app.post('/api/admin/sync-defaults', requireAdmin, (_req, res) => {
    const store = loadStore();
    let added = 0;

    for (const photo of INITIAL_DASHBOARD_PHOTOS) {
      if (!store.dashboardPhotos.some((p) => p.id === photo.id)) {
        store.dashboardPhotos.push(photo);
        added += 1;
      }
    }
    for (const tier of PRICING_TIERS) {
      if (!store.pricingTiers.some((t) => t.id === tier.id)) {
        store.pricingTiers.push(tier);
        added += 1;
      }
    }
    for (const product of INITIAL_CATALOG_PRODUCTS) {
      if (!store.catalogProducts.some((p) => p.id === product.id)) {
        store.catalogProducts.push(product);
        added += 1;
      }
    }
    for (const testimonial of TESTIMONIALS) {
      if (!store.testimonials.some((t) => t.id === testimonial.id)) {
        store.testimonials.push(testimonial);
        added += 1;
      }
    }
    for (const post of INITIAL_BLOG_POSTS) {
      if (
        !store.blogPosts.some(
          (p) => p.id === post.id || p.slug.toLowerCase() === post.slug.toLowerCase()
        )
      ) {
        store.blogPosts.push(post);
        added += 1;
      }
    }
    for (const posting of INITIAL_CAREER_POSTINGS) {
      if (
        !store.careerPostings.some(
          (item) =>
            item.id === posting.id ||
            item.slug.toLowerCase() === posting.slug.toLowerCase()
        )
      ) {
        store.careerPostings.push(posting);
        added += 1;
      }
    }

    store.dashboardPhotos = sortPhotos(store.dashboardPhotos);
    store.pricingTiers = sortTiers(store.pricingTiers);
    store.catalogProducts = sortProducts(store.catalogProducts);
    store.testimonials = sortTestimonials(store.testimonials);
    store.blogPosts = sortBlogPosts(store.blogPosts);
    store.careerPostings = sortCareerPostings(store.careerPostings);
    saveStore(store);

    res.json({
      added,
      branding: store.branding,
      dashboardPhotos: store.dashboardPhotos,
      pricingTiers: store.pricingTiers,
      catalogProducts: store.catalogProducts,
      testimonials: store.testimonials,
      blogPosts: store.blogPosts,
      seoSettings: store.seoSettings,
      supportSettings: store.supportSettings,
      careerSettings: store.careerSettings,
      careerPostings: store.careerPostings,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createServer({
      server: {
        port: PORT,
        middlewareMode: true,
        hmr: hmrDisabled ? false : true,
        ws: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'custom',
    });

    if (hmrDisabled) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result) {
            next();
            return;
          }
          const patched = result.code
            .replace(
              'console.debug("[vite] connecting...");',
              '// HMR disabled: WebSocket connection skipped'
            )
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '// HMR disabled: WebSocket connection skipped'
            );
          res.type('application/javascript; charset=utf-8').send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      try {
        if (req.method !== 'GET') {
          next();
          return;
        }
        if (req.originalUrl.startsWith('/api/')) {
          res.status(404).json({ error: 'API endpoint not found.' });
          return;
        }
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawTemplate = fs.readFileSync(indexPath, 'utf8');
        const transformed = await vite.transformIndexHtml(
          req.originalUrl,
          rawTemplate
        );
        const store = loadStore();
        const openCareerPostings = sortCareerPostings(
          store.careerPostings.filter((item) => item.status === 'open')
        );
        const meta = resolveRouteSeoMeta({
          pathname: req.originalUrl,
          seo: store.seoSettings,
          blogPosts: store.blogPosts,
          careerPostings: openCareerPostings,
          origin: getRequestOrigin(req),
        });
        const crawlerRootHtml = renderCrawlerRootHtml({
          pathname: req.originalUrl,
          branding: store.branding,
          seoSettings: store.seoSettings,
          supportSettings: store.supportSettings,
          careerSettings: store.careerSettings,
          careerPostings: openCareerPostings,
          dashboardPhotos: sortPhotos(store.dashboardPhotos),
          pricingTiers: sortTiers(store.pricingTiers),
          catalogProducts: sortProducts(store.catalogProducts),
          testimonials: sortTestimonials(store.testimonials),
          blogPosts: store.blogPosts,
          matchedPost: meta.matchedPost,
        });
        const finalHtml = injectSeoIntoHtmlTemplate(transformed, meta, crawlerRootHtml);
        res
          .status(meta.httpStatus)
          .set({ 'Content-Type': 'text/html; charset=utf-8' })
          .end(finalHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.use((req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      if (req.originalUrl.startsWith('/api/')) {
        res.status(404).json({ error: 'API endpoint not found.' });
        return;
      }
      const distIndexPath = path.join(distDir, 'index.html');
      const rawHtml = fs.readFileSync(distIndexPath, 'utf8');
      const store = loadStore();
      const openCareerPostings = sortCareerPostings(
        store.careerPostings.filter((item) => item.status === 'open')
      );
      const meta = resolveRouteSeoMeta({
        pathname: req.originalUrl,
        seo: store.seoSettings,
        blogPosts: store.blogPosts,
        careerPostings: openCareerPostings,
        origin: getRequestOrigin(req),
      });
      const crawlerRootHtml = renderCrawlerRootHtml({
        pathname: req.originalUrl,
        branding: store.branding,
        seoSettings: store.seoSettings,
        supportSettings: store.supportSettings,
        careerSettings: store.careerSettings,
        careerPostings: openCareerPostings,
        dashboardPhotos: sortPhotos(store.dashboardPhotos),
        pricingTiers: sortTiers(store.pricingTiers),
        catalogProducts: sortProducts(store.catalogProducts),
        testimonials: sortTestimonials(store.testimonials),
        blogPosts: store.blogPosts,
        matchedPost: meta.matchedPost,
      });
      const finalHtml = injectSeoIntoHtmlTemplate(rawHtml, meta, crawlerRootHtml);
      res
        .status(meta.httpStatus)
        .set({ 'Content-Type': 'text/html; charset=utf-8' })
        .end(finalHtml);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`GalaxyMail server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
