import type {
  AdminUserInput,
  BillingCycle,
  BlogCategory,
  BlogGalleryImage,
  BlogPost,
  BlogPostSeo,
  BlogPostStatus,
  CampaignDraftErrors,
  CampaignDraftValues,
  CampaignRecord,
  CampaignStatus,
  CareerEnquiry,
  CareerEnquiryStatus,
  CareerEnquiryType,
  CareerFormErrors,
  CareerFormValues,
  CareerOpportunityType,
  CareerPosting,
  CareerPostingStatus,
  CareerSettings,
  CareerWorkMode,
  CatalogProduct,
  DashboardMetrics,
  DashboardPhoto,
  EnquiryDepartment,
  EnquiryStatus,
  LogoShape,
  LogoSize,
  PricingSummary,
  PricingTier,
  ProductBillingUnit,
  PublicSeoRouteKey,
  RoutePath,
  SiteBranding,
  SiteSeoSettings,
  SupportEmailContact,
  SupportEnquiry,
  SupportFormErrors,
  SupportFormValues,
  SupportMobileContact,
  SupportSettings,
  TestimonialItem,
  TopLevelRoutePath,
} from '../types/galaxyMail.ts';
import {
  INITIAL_CATALOG_PRODUCTS,
  PRICING_TIERS,
} from '../config/platformConfig.ts';

const VALID_TOP_LEVEL_ROUTES: readonly TopLevelRoutePath[] = [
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
  '/admin',
];

const ROUTE_TITLES: Record<TopLevelRoutePath, string> = {
  '/': 'GalaxyMail — Email Marketing & Automation',
  '/features': 'Features — GalaxyMail Email Platform',
  '/dashboard': 'Dashboard — GalaxyMail Email Platform',
  '/pricing': 'Pricing — GalaxyMail Email Platform',
  '/careers': 'Careers & Internships — GalaxyMail',
  '/blog': 'Blog — GalaxyMail Deliverability & DNS Guides',
  '/support': 'Support — GalaxyMail Email Platform',
  '/about': 'About Us — GalaxyMail',
  '/privacy-policy': 'Privacy Policy — GalaxyMail',
  '/terms': 'Terms of Service — GalaxyMail',
  '/editorial-policy': 'Editorial Policy — GalaxyMail',
  '/admin': 'Admin Console — GalaxyMail',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const BLUEPRINT_LIMITS = {
  photoTitleMin: 2,
  photoTitleMax: 120,
  photoCaptionMax: 400,
  photoImageUrlMin: 5,
  photoImageUrlMax: 380000,
  tierNameMin: 2,
  tierNameMax: 60,
  tierAudienceMin: 2,
  tierAudienceMax: 120,
  tierLimitMax: 60,
  tierHighlightsMax: 8,
  productNameMin: 2,
  productNameMax: 80,
  productSummaryMin: 5,
  productSummaryMax: 280,
  productFeaturesMax: 6,
  usernameMin: 3,
  usernameMax: 32,
  passwordMin: 6,
  passwordMax: 128,
} as const;

export const DEMO_ADMIN_CREDENTIALS = {
  username: 'admin',
  email: 'sharspireanimesh@gmail.com',
  password: 'GalaxyAdmin@2026',
  displayName: 'GalaxyMail Admin',
} as const;

const USERNAME_REGEX = /^[a-zA-Z0-9._-]+$/;

export function normalizeRoute(pathname: string): RoutePath {
  const pathOnly = pathname.split('?')[0].split('#')[0] || '/';
  const cleaned = pathOnly.replace(/\/+$/, '') || '/';
  if (VALID_TOP_LEVEL_ROUTES.includes(cleaned as TopLevelRoutePath)) {
    return cleaned as TopLevelRoutePath;
  }
  if (cleaned.startsWith('/blog/')) {
    const rawSlug = cleaned.slice('/blog/'.length).trim();
    if (rawSlug && /^[a-zA-Z0-9-]+$/.test(rawSlug)) {
      return `/blog/${rawSlug.toLowerCase()}`;
    }
    return '/blog';
  }
  return '/';
}

export function getBlogSlugFromRoute(route: RoutePath): string | null {
  if (route.startsWith('/blog/')) {
    return route.slice('/blog/'.length) || null;
  }
  return null;
}

export function getRouteTitle(route: RoutePath): string {
  if (route.startsWith('/blog/')) {
    return ROUTE_TITLES['/blog'];
  }
  return ROUTE_TITLES[route as TopLevelRoutePath] ?? ROUTE_TITLES['/'];
}

export function isValidEmailAddress(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatInrAmount(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatProductBillingLabel(billingUnit: ProductBillingUnit): string {
  switch (billingUnit) {
    case 'monthly':
      return '/ month';
    case 'one-time':
      return 'one-time';
    case 'per-10k':
      return '/ 10k checks';
  }
}

export function createDocumentSlug(prefix: string, label: string): string {
  const safeSlug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${safeSlug || 'item'}-${suffix}`;
}

export function validateDashboardPhotoInput(input: {
  title: string;
  caption: string;
  imageUrl: string;
}): string | null {
  const title = input.title.trim();
  const caption = input.caption.trim();
  const imageUrl = input.imageUrl.trim();

  if (
    title.length < BLUEPRINT_LIMITS.photoTitleMin ||
    title.length > BLUEPRINT_LIMITS.photoTitleMax
  ) {
    return `Title must be between ${BLUEPRINT_LIMITS.photoTitleMin} and ${BLUEPRINT_LIMITS.photoTitleMax} characters.`;
  }
  if (caption.length > BLUEPRINT_LIMITS.photoCaptionMax) {
    return `Caption must be ${BLUEPRINT_LIMITS.photoCaptionMax} characters or fewer.`;
  }
  if (imageUrl.length < BLUEPRINT_LIMITS.photoImageUrlMin) {
    return 'Upload a screenshot file or enter a valid image URL.';
  }
  if (imageUrl.length > BLUEPRINT_LIMITS.photoImageUrlMax) {
    return 'Image payload exceeds 380KB limit. Choose a smaller screenshot or link an HTTPS URL.';
  }
  if (
    !imageUrl.startsWith('/') &&
    !imageUrl.startsWith('https://') &&
    !imageUrl.startsWith('http://') &&
    !imageUrl.startsWith('data:image/')
  ) {
    return 'Image source must be an uploaded image, /assets path, or HTTP(S) URL.';
  }
  return null;
}

export function validatePricingTierInput(input: {
  name: string;
  audience: string;
  monthlyPrice: number;
  emailsPerMonth: number;
  contactsLimit: string;
  domainsLimit: string;
  supportSla: string;
  highlights: string[];
}): string | null {
  if (
    input.name.trim().length < BLUEPRINT_LIMITS.tierNameMin ||
    input.name.trim().length > BLUEPRINT_LIMITS.tierNameMax
  ) {
    return `Plan name must be between ${BLUEPRINT_LIMITS.tierNameMin} and ${BLUEPRINT_LIMITS.tierNameMax} characters.`;
  }
  if (
    input.audience.trim().length < BLUEPRINT_LIMITS.tierAudienceMin ||
    input.audience.trim().length > BLUEPRINT_LIMITS.tierAudienceMax
  ) {
    return 'Enter a short target audience description.';
  }
  if (!Number.isFinite(input.monthlyPrice) || input.monthlyPrice < 0 || input.monthlyPrice > 100000) {
    return 'Monthly price must be between ₹0 and ₹1,00,000.';
  }
  if (
    !Number.isFinite(input.emailsPerMonth) ||
    input.emailsPerMonth < 100 ||
    input.emailsPerMonth > 100000000
  ) {
    return 'Monthly email allowance must be at least 100.';
  }
  if (
    input.contactsLimit.trim().length < 2 ||
    input.domainsLimit.trim().length < 2 ||
    input.supportSla.trim().length < 2
  ) {
    return 'Fill in Contacts Limit, Domains Limit, and Support SLA.';
  }
  if (input.highlights.length === 0 || input.highlights.length > BLUEPRINT_LIMITS.tierHighlightsMax) {
    return `Include 1 to ${BLUEPRINT_LIMITS.tierHighlightsMax} plan highlights.`;
  }
  return null;
}

export function validateCatalogProductInput(input: {
  name: string;
  price: number;
  summary: string;
  features: string[];
}): string | null {
  if (
    input.name.trim().length < BLUEPRINT_LIMITS.productNameMin ||
    input.name.trim().length > BLUEPRINT_LIMITS.productNameMax
  ) {
    return `Product name must be between ${BLUEPRINT_LIMITS.productNameMin} and ${BLUEPRINT_LIMITS.productNameMax} characters.`;
  }
  if (!Number.isFinite(input.price) || input.price < 0 || input.price > 100000) {
    return 'Product price must be between ₹0 and ₹1,00,000.';
  }
  if (
    input.summary.trim().length < BLUEPRINT_LIMITS.productSummaryMin ||
    input.summary.trim().length > BLUEPRINT_LIMITS.productSummaryMax
  ) {
    return `Product summary must be between ${BLUEPRINT_LIMITS.productSummaryMin} and ${BLUEPRINT_LIMITS.productSummaryMax} characters.`;
  }
  if (input.features.length === 0 || input.features.length > BLUEPRINT_LIMITS.productFeaturesMax) {
    return `Include 1 to ${BLUEPRINT_LIMITS.productFeaturesMax} product specification bullets.`;
  }
  return null;
}

export function validateAdminUserInput(
  input: AdminUserInput,
  requirePassword: boolean
): string | null {
  const username = input.username.trim();
  const email = input.email.trim();
  const displayName = input.displayName.trim();
  const password = input.password ?? '';

  if (
    username.length < BLUEPRINT_LIMITS.usernameMin ||
    username.length > BLUEPRINT_LIMITS.usernameMax ||
    !USERNAME_REGEX.test(username)
  ) {
    return `Username must be ${BLUEPRINT_LIMITS.usernameMin}-${BLUEPRINT_LIMITS.usernameMax} characters (letters, numbers, ".", "_", "-").`;
  }
  if (!isValidEmailAddress(email)) {
    return 'Enter a valid email address.';
  }
  if (displayName.length < 2 || displayName.length > 60) {
    return 'Display name must be between 2 and 60 characters.';
  }
  if (requirePassword || password.trim().length > 0) {
    if (
      password.length < BLUEPRINT_LIMITS.passwordMin ||
      password.length > BLUEPRINT_LIMITS.passwordMax
    ) {
      return `Password must be between ${BLUEPRINT_LIMITS.passwordMin} and ${BLUEPRINT_LIMITS.passwordMax} characters.`;
    }
  }
  return null;
}

export const LOGO_SHAPES: readonly LogoShape[] = [
  'rectangle',
  'rounded',
  'pill',
  'square',
  'circle',
];

export const LOGO_SHAPE_OPTIONS: readonly {
  id: LogoShape;
  label: string;
  hint: string;
}[] = [
  { id: 'rectangle', label: 'Sharp Rectangle', hint: 'Crisp editorial frame' },
  { id: 'rounded', label: 'Rounded Badge', hint: 'Balanced architectural radius' },
  { id: 'pill', label: 'Capsule Pill', hint: 'Smooth stadium pill edges' },
  { id: 'square', label: 'Square Emblem', hint: '1:1 compact icon frame' },
  { id: 'circle', label: 'Circle Emblem', hint: 'Circular avatar seal' },
];

export const LOGO_SIZES: readonly LogoSize[] = ['sm', 'md', 'lg'];

export const LOGO_SIZE_OPTIONS: readonly {
  id: LogoSize;
  label: string;
  hint: string;
}[] = [
  { id: 'sm', label: 'Compact', hint: '40px header emblem' },
  { id: 'md', label: 'Standard', hint: '48px crisp balance' },
  { id: 'lg', label: 'Large', hint: '56px prominent mark' },
];

export function normalizeLogoShape(shape: unknown): LogoShape {
  if (typeof shape === 'string' && LOGO_SHAPES.includes(shape as LogoShape)) {
    return shape as LogoShape;
  }
  return 'rounded';
}

export function normalizeLogoSize(size: unknown): LogoSize {
  if (typeof size === 'string' && LOGO_SIZES.includes(size as LogoSize)) {
    return size as LogoSize;
  }
  return 'md';
}

export function getLogoFrameClasses(
  shape: LogoShape | undefined,
  variant: 'navbar' | 'footer' | 'admin' = 'navbar',
  size: LogoSize | undefined = 'md'
): { containerClass: string; imageClass: string } {
  const resolved = normalizeLogoShape(shape);
  const resolvedSize = normalizeLogoSize(size);
  const isFooter = variant === 'footer';
  const isAdmin = variant === 'admin';

  // Size tokens for square/circle emblems vs horizontal/pill logos
  const boxDim = isAdmin
    ? resolvedSize === 'lg'
      ? 'h-12 w-12'
      : resolvedSize === 'sm'
      ? 'h-9 w-9'
      : 'h-11 w-11'
    : isFooter
    ? resolvedSize === 'lg'
      ? 'h-16 w-16'
      : resolvedSize === 'sm'
      ? 'h-12 w-12'
      : 'h-14 w-14'
    : resolvedSize === 'lg'
    ? 'h-14 w-14'
    : resolvedSize === 'sm'
    ? 'h-10 w-10'
    : 'h-12 w-12';

  const wideHeight = isAdmin
    ? resolvedSize === 'lg'
      ? 'h-12'
      : resolvedSize === 'sm'
      ? 'h-9'
      : 'h-11'
    : isFooter
    ? resolvedSize === 'lg'
      ? 'h-16'
      : resolvedSize === 'sm'
      ? 'h-12'
      : 'h-14'
    : resolvedSize === 'lg'
    ? 'h-14'
    : resolvedSize === 'sm'
    ? 'h-10'
    : 'h-12';

  const wideImgHeight = isAdmin
    ? resolvedSize === 'lg'
      ? 'h-10 max-w-[135px] sm:max-w-[200px]'
      : resolvedSize === 'sm'
      ? 'h-7.5 max-w-[115px] sm:max-w-[150px]'
      : 'h-9 max-w-[125px] sm:max-w-[180px]'
    : isFooter
    ? resolvedSize === 'lg'
      ? 'h-13.5 max-w-[210px] sm:max-w-[240px]'
      : resolvedSize === 'sm'
      ? 'h-10 max-w-[165px] sm:max-w-[180px]'
      : 'h-12 max-w-[190px] sm:max-w-[215px]'
    : resolvedSize === 'lg'
    ? 'h-11 max-w-[130px] sm:h-12 sm:max-w-[225px]'
    : resolvedSize === 'sm'
    ? 'h-8.5 max-w-[115px] sm:max-w-[165px]'
    : 'h-9.5 max-w-[125px] sm:h-10 sm:max-w-[196px]';

  switch (resolved) {
    case 'rectangle':
      return {
        containerClass: isFooter
          ? `inline-flex ${wideHeight} shrink-0 items-center overflow-hidden rounded-none border border-[#242C47] bg-[#13182B] px-2`
          : isAdmin
          ? `inline-flex ${wideHeight} shrink-0 items-center overflow-hidden rounded-none border border-[#242C47] bg-[#151B2E] px-2`
          : `inline-flex ${wideHeight} shrink-0 items-center overflow-hidden rounded-none border border-[#242C47] bg-[#0D111F] px-2 shadow-[0_4px_14px_-4px_rgba(13,17,31,0.28)] transition-colors duration-200 group-hover:border-[#9A7B22]`,
        imageClass: `${wideImgHeight} w-auto object-contain transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]`,
      };
    case 'pill':
      return {
        containerClass: isFooter
          ? `inline-flex ${wideHeight} shrink-0 items-center overflow-hidden rounded-full border border-[#242C47] bg-[#13182B] px-3.5`
          : isAdmin
          ? `inline-flex ${wideHeight} shrink-0 items-center overflow-hidden rounded-full border border-[#242C47] bg-[#151B2E] px-3`
          : `inline-flex ${wideHeight} shrink-0 items-center overflow-hidden rounded-full border border-[#242C47] bg-[#0D111F] px-3.5 shadow-[0_4px_14px_-4px_rgba(13,17,31,0.28)] transition-colors duration-200 group-hover:border-[#9A7B22]`,
        imageClass: `${wideImgHeight} w-auto object-contain transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]`,
      };
    case 'square':
      return {
        containerClass: isFooter
          ? `inline-flex ${boxDim} shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#242C47] bg-[#13182B] p-0.5`
          : isAdmin
          ? `inline-flex ${boxDim} shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#242C47] bg-[#151B2E] p-0.5`
          : `inline-flex ${boxDim} shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#242C47] bg-[#0D111F] p-0.5 shadow-[0_4px_14px_-4px_rgba(13,17,31,0.28)] transition-colors duration-200 group-hover:border-[#9A7B22]`,
        imageClass:
          'h-full w-full rounded-[4px] object-cover transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]',
      };
    case 'circle':
      return {
        containerClass: isFooter
          ? `inline-flex ${boxDim} shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#242C47] bg-[#13182B] p-0.5`
          : isAdmin
          ? `inline-flex ${boxDim} shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#242C47] bg-[#151B2E] p-0.5`
          : `inline-flex ${boxDim} shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#242C47] bg-[#0D111F] p-0.5 shadow-[0_4px_14px_-4px_rgba(13,17,31,0.28)] transition-colors duration-200 group-hover:border-[#9A7B22]`,
        imageClass:
          'h-full w-full rounded-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]',
      };
    case 'rounded':
    default:
      return {
        containerClass: isFooter
          ? `inline-flex ${wideHeight} shrink-0 items-center overflow-hidden rounded-lg border border-[#242C47] bg-[#13182B] px-2`
          : isAdmin
          ? `inline-flex ${wideHeight} shrink-0 items-center overflow-hidden rounded-lg border border-[#242C47] bg-[#151B2E] px-2`
          : `inline-flex ${wideHeight} shrink-0 items-center overflow-hidden rounded-lg border border-[#242C47] bg-[#0D111F] px-2 shadow-[0_4px_14px_-4px_rgba(13,17,31,0.28)] transition-colors duration-200 group-hover:border-[#9A7B22]`,
        imageClass: `${wideImgHeight} w-auto object-contain transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]`,
      };
  }
}

export function isValidImageReference(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  );
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  );
}

export function validateSiteBrandingInput(input: SiteBranding): string | null {
  const logoUrl = input.logoUrl.trim();
  const brandAlt = input.brandAlt.trim();
  const brandName = (input.brandName ?? '').trim();
  const brandTagline = (input.brandTagline ?? '').trim();

  if (logoUrl.length < 5 || logoUrl.length > BLUEPRINT_LIMITS.photoImageUrlMax) {
    return 'Upload a logo image or enter a valid logo URL (max 380KB).';
  }
  if (!isValidImageReference(logoUrl)) {
    return 'Logo must be an uploaded image, /assets path, or HTTP(S) URL.';
  }
  if (brandAlt.length < 2 || brandAlt.length > 100) {
    return 'Brand alt text must be between 2 and 100 characters.';
  }
  if (input.logoShape !== undefined && !LOGO_SHAPES.includes(input.logoShape)) {
    return 'Select a valid website logo shape.';
  }
  if (input.logoSize !== undefined && !LOGO_SIZES.includes(input.logoSize)) {
    return 'Select a valid website logo size.';
  }
  if (input.showBrandName && brandName.length < 1) {
    return 'Enter a Brand Name when "Show Brand Name beside Logo" is enabled.';
  }
  if (brandName.length > 40) {
    return 'Brand Name must be 40 characters or fewer.';
  }
  if (brandTagline.length > 60) {
    return 'Brand tagline must be 60 characters or fewer.';
  }
  return null;
}

export function normalizeSiteBranding(
  raw: Partial<SiteBranding> | null | undefined,
  fallback: SiteBranding
): SiteBranding {
  const logoUrl =
    typeof raw?.logoUrl === 'string' && raw.logoUrl.trim().length >= 5
      ? raw.logoUrl.trim()
      : fallback.logoUrl;
  const rawAlt =
    typeof raw?.brandAlt === 'string' && raw.brandAlt.trim().length >= 2
      ? raw.brandAlt.trim().slice(0, 100)
      : fallback.brandAlt;
  const brandAlt = /\bmass[\s-]*mailing\b/i.test(rawAlt)
    ? fallback.brandAlt
    : rawAlt;
  const showBrandName =
    typeof raw?.showBrandName === 'boolean'
      ? raw.showBrandName
      : fallback.showBrandName !== false;
  const rawName =
    typeof raw?.brandName === 'string'
      ? raw.brandName.trim().slice(0, 40)
      : (fallback.brandName ?? 'GalaxyMail').trim();
  const brandName =
    showBrandName && rawName.length === 0
      ? (fallback.brandName ?? 'GalaxyMail').trim() || 'GalaxyMail'
      : rawName;
  const rawTagline =
    typeof raw?.brandTagline === 'string'
      ? raw.brandTagline.trim().slice(0, 60)
      : (fallback.brandTagline ?? '').trim();
  const brandTagline = /\bmass[\s-]*mailing\b/i.test(rawTagline)
    ? (fallback.brandTagline ?? '').trim()
    : rawTagline;

  return {
    logoUrl,
    brandAlt,
    logoShape: normalizeLogoShape(raw?.logoShape ?? fallback.logoShape),
    logoSize: normalizeLogoSize(raw?.logoSize ?? fallback.logoSize),
    showBrandName,
    brandName,
    brandTagline,
  };
}

export function isCustomSiteBranding(
  branding: SiteBranding | null | undefined,
  defaultBranding: SiteBranding
): boolean {
  if (!branding) return false;
  const norm = normalizeSiteBranding(branding, defaultBranding);
  const def = normalizeSiteBranding(defaultBranding, defaultBranding);
  return (
    norm.logoUrl !== def.logoUrl ||
    norm.brandAlt !== def.brandAlt ||
    norm.logoShape !== def.logoShape ||
    norm.logoSize !== def.logoSize ||
    norm.showBrandName !== def.showBrandName ||
    norm.brandName !== def.brandName ||
    norm.brandTagline !== def.brandTagline
  );
}

export function resolveEffectiveSiteBranding(options: {
  firestoreBranding?: SiteBranding | null;
  serverBranding?: SiteBranding | null;
  cachedBranding?: SiteBranding | null;
  defaultBranding: SiteBranding;
}): SiteBranding {
  const { firestoreBranding, serverBranding, cachedBranding, defaultBranding } = options;

  if (firestoreBranding && !validateSiteBrandingInput(firestoreBranding)) {
    return normalizeSiteBranding(firestoreBranding, defaultBranding);
  }

  const validServer =
    serverBranding && !validateSiteBrandingInput(serverBranding)
      ? normalizeSiteBranding(serverBranding, defaultBranding)
      : null;
  const validCache =
    cachedBranding && !validateSiteBrandingInput(cachedBranding)
      ? normalizeSiteBranding(cachedBranding, defaultBranding)
      : null;

  if (validServer && isCustomSiteBranding(validServer, defaultBranding)) {
    return validServer;
  }
  if (validCache && isCustomSiteBranding(validCache, defaultBranding)) {
    return validCache;
  }

  return validServer ?? validCache ?? normalizeSiteBranding(defaultBranding, defaultBranding);
}


export function validateTestimonialInput(
  input: Omit<TestimonialItem, 'id'>
): string | null {
  const authorName = input.authorName.trim();
  const role = input.role.trim();
  const company = input.company.trim();
  const quote = input.quote.trim();
  const avatarUrl = (input.avatarUrl ?? '').trim();

  if (authorName.length < 2 || authorName.length > 80) {
    return 'Customer name must be between 2 and 80 characters.';
  }
  if (role.length < 2 || role.length > 80) {
    return 'Customer position/role must be between 2 and 80 characters.';
  }
  if (company.length < 1 || company.length > 80) {
    return 'Company name must be between 1 and 80 characters.';
  }
  if (quote.length < 10 || quote.length > 500) {
    return 'Customer review quote must be between 10 and 500 characters.';
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return 'Star rating must be between 1 and 5.';
  }
  if (avatarUrl.length > 0) {
    if (avatarUrl.length > BLUEPRINT_LIMITS.photoImageUrlMax) {
      return 'Customer photo exceeds 380KB limit.';
    }
    if (!isValidImageReference(avatarUrl)) {
      return 'Customer photo must be an uploaded image, /assets path, or HTTP(S) URL.';
    }
  }
  return null;
}

export function sortTestimonials(items: TestimonialItem[]): TestimonialItem[] {
  return [...items].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
}

export function getAuthorInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'GM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sortDashboardPhotos(photos: DashboardPhoto[]): DashboardPhoto[] {
  return [...photos].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });
}

export function sortPricingTiers(tiers: PricingTier[]): PricingTier[] {
  return [...tiers].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
}

export function sortCatalogProducts(products: CatalogProduct[]): CatalogProduct[] {
  return [...products].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function computeDashboardMetrics(campaigns: CampaignRecord[]): DashboardMetrics {
  const sentCampaigns = campaigns.filter((c) => c.status === 'sent');
  const totalSentVolume = sentCampaigns.reduce((sum, c) => sum + c.sentCount, 0);

  const weightedDelivered =
    totalSentVolume > 0
      ? sentCampaigns.reduce((sum, c) => sum + c.deliveredRate * c.sentCount, 0) /
        totalSentVolume
      : 99.4;

  const weightedOpen =
    totalSentVolume > 0
      ? sentCampaigns.reduce((sum, c) => sum + c.openRate * c.sentCount, 0) / totalSentVolume
      : 48.2;

  const scheduledOrDraftCount = campaigns.filter(
    (c) => c.status === 'scheduled' || c.status === 'draft'
  ).length;

  return {
    totalSentVolume,
    averageDeliveredRate: weightedDelivered.toFixed(1),
    averageOpenRate: weightedOpen.toFixed(1),
    scheduledOrDraftCount,
  };
}

export function filterCampaigns(
  campaigns: CampaignRecord[],
  searchQuery: string,
  statusFilter: 'all' | CampaignStatus
): CampaignRecord[] {
  const q = searchQuery.trim().toLowerCase();
  return campaigns.filter((item) => {
    const statusOk = statusFilter === 'all' || item.status === statusFilter;
    if (!statusOk) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.subject.toLowerCase().includes(q) ||
      item.segment.toLowerCase().includes(q)
    );
  });
}

export function extractMergeTags(content: string): string[] {
  const matches = content.match(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g);
  if (!matches) return [];
  const unique = new Set<string>();
  for (const raw of matches) {
    const cleaned = raw.replace(/^\{\{\s*|\s*\}\}$/g, '');
    if (cleaned) unique.add(`{{${cleaned}}}`);
  }
  return Array.from(unique);
}

export function renderEmailPreview(
  template: string,
  variables: Record<string, string>
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key: string) => {
    return Object.prototype.hasOwnProperty.call(variables, key)
      ? variables[key]
      : match;
  });
}

export function validateCampaignDraft(
  draft: CampaignDraftValues
): CampaignDraftErrors {
  const errors: CampaignDraftErrors = {};
  if (draft.name.trim().length < 3) {
    errors.name = 'Campaign name must be at least 3 characters.';
  }
  if (draft.fromName.trim().length < 2) {
    errors.fromName = 'Enter a sender display name.';
  }
  if (draft.subject.trim().length < 5) {
    errors.subject = 'Subject line must be at least 5 characters.';
  }
  if (draft.body.trim().length < 20) {
    errors.body = 'Email body must be at least 20 characters.';
  }
  return errors;
}

export function calculatePricingSummary(
  tier: PricingTier,
  billingCycle: BillingCycle
): PricingSummary {
  const effectiveMonthlyPrice =
    billingCycle === 'annual' ? Math.round(tier.monthlyPrice * 0.8) : tier.monthlyPrice;
  const annualBilledTotal = effectiveMonthlyPrice * 12;
  const annualSavingsAmount =
    billingCycle === 'annual' ? tier.monthlyPrice * 12 - annualBilledTotal : 0;

  const divisor = tier.emailsPerMonth > 0 ? tier.emailsPerMonth : 1000;
  const costPerThousandEmails = ((effectiveMonthlyPrice / divisor) * 1000).toFixed(2);

  return {
    effectiveMonthlyPrice,
    annualBilledTotal,
    annualSavingsAmount,
    costPerThousandEmails,
  };
}

export function validateSupportForm(values: SupportFormValues): SupportFormErrors {
  const errors: SupportFormErrors = {};

  if (values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!isValidEmailAddress(values.email)) {
    errors.email = 'Please enter a valid work email address.';
  }
  const phone = (values.phone ?? '').trim();
  if (phone.length > 0 && (phone.length < 6 || phone.length > 28 || !/^[+0-9()\-\s.]+$/.test(phone))) {
    errors.phone = 'Enter a valid mobile/phone number (6-28 digits/symbols) or leave blank.';
  }
  if (values.message.trim().length < 15) {
    errors.message = 'Please include at least 15 characters describing how we can help.';
  }

  return errors;
}

export const BLOG_CATEGORIES: readonly BlogCategory[] = [
  'Deliverability',
  'DNS & Auth',
  'Campaign Strategy',
  'Product Updates',
];

export function slugifyBlogTitle(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function stripRichContentToPlainText(content: string): string {
  return content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countArticleWordsAndChars(content: string): {
  words: number;
  characters: number;
} {
  const plain = stripRichContentToPlainText(content);
  if (!plain) return { words: 0, characters: 0 };
  const words = plain.split(/\s+/).filter(Boolean).length;
  return { words, characters: plain.length };
}

export function estimateReadTimeMinutes(content: string): number {
  const { words } = countArticleWordsAndChars(content);
  return Math.max(1, Math.min(60, Math.ceil(words / 180)));
}

export function isRichHtmlContent(content: string): boolean {
  return /<\s*(p|div|h1|h2|h3|h4|ul|ol|li|blockquote|table|figure|img|strong|b|em|i|u|hr|pre)\b[^>]*>/i.test(
    content
  );
}

function escapeInlineHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

export function convertMarkdownToEditorHtml(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return '<p></p>';
  if (isRichHtmlContent(trimmed)) {
    return trimmed;
  }

  const lines = trimmed.replace(/\r\n/g, '\n').split('\n');
  const htmlChunks: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }

    if (line.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      const escapedCode = codeLines
        .join('\n')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      htmlChunks.push(`<pre><code>${escapedCode}</code></pre>`);
      continue;
    }

    if (line.startsWith('## ')) {
      htmlChunks.push(`<h2>${escapeInlineHtml(line.slice(3).trim())}</h2>`);
      i += 1;
      continue;
    }
    if (line.startsWith('### ')) {
      htmlChunks.push(`<h3>${escapeInlineHtml(line.slice(4).trim())}</h3>`);
      i += 1;
      continue;
    }
    if (line.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      htmlChunks.push(
        `<blockquote>${escapeInlineHtml(quoteLines.join(' '))}</blockquote>`
      );
      continue;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))
      ) {
        items.push(`<li>${escapeInlineHtml(lines[i].trim().slice(2).trim())}</li>`);
        i += 1;
      }
      htmlChunks.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('- ') &&
      !lines[i].trim().startsWith('* ') &&
      !lines[i].trim().startsWith('> ')
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      htmlChunks.push(`<p>${escapeInlineHtml(paraLines.join(' '))}</p>`);
    }
  }

  return htmlChunks.join('') || '<p></p>';
}

export function sortBlogPosts(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    const timeA = Date.parse(a.publishedAt || a.updatedAt || '') || 0;
    const timeB = Date.parse(b.publishedAt || b.updatedAt || '') || 0;
    return timeB - timeA;
  });
}

export function getPublishedBlogPosts(posts: BlogPost[]): BlogPost[] {
  return sortBlogPosts(posts.filter((post) => post.status === 'published'));
}

export function validateBlogPostInput(input: {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  galleryImages?: BlogGalleryImage[];
  category: BlogCategory;
  authorName: string;
  authorRole: string;
  readTimeMinutes: number;
  status: BlogPostStatus;
  seo: BlogPostSeo;
}): string | null {
  const title = input.title.trim();
  const slug = slugifyBlogTitle(input.slug);
  const excerpt = input.excerpt.trim();
  const content = input.content.trim();
  const plainText = stripRichContentToPlainText(content);
  const coverImageUrl = input.coverImageUrl.trim();
  const galleryImages = Array.isArray(input.galleryImages) ? input.galleryImages : [];

  if (title.length < 4 || title.length > 140) {
    return 'Blog post title must be between 4 and 140 characters.';
  }
  if (slug.length < 3 || slug.length > 80) {
    return 'URL slug must be at least 3 URL-safe characters (letters, numbers, hyphens).';
  }
  if (!BLOG_CATEGORIES.includes(input.category)) {
    return 'Select a valid blog category.';
  }
  if (excerpt.length < 15 || excerpt.length > 320) {
    return 'Post summary excerpt must be between 15 and 320 characters.';
  }
  if (plainText.length < 25 || content.length > 1800000) {
    return 'Article body must contain at least 25 characters of readable text (max 1.8MB total with embedded images).';
  }
  if (coverImageUrl.length > 0) {
    if (coverImageUrl.length > BLUEPRINT_LIMITS.photoImageUrlMax) {
      return 'Cover image payload exceeds 380KB limit. Use a smaller file or HTTPS URL.';
    }
    if (!isValidImageReference(coverImageUrl)) {
      return 'Cover image must be an uploaded image, /assets path, or HTTP(S) URL.';
    }
  }
  if (galleryImages.length > 12) {
    return 'You can attach up to 12 images in the article gallery.';
  }
  for (let i = 0; i < galleryImages.length; i += 1) {
    const img = galleryImages[i];
    const url = (img?.url ?? '').trim();
    const caption = (img?.caption ?? '').trim();
    if (!url || url.length > BLUEPRINT_LIMITS.photoImageUrlMax) {
      return `Gallery image #${i + 1} is empty or exceeds the 380KB payload limit.`;
    }
    if (!isValidImageReference(url)) {
      return `Gallery image #${i + 1} must be an uploaded image, /assets path, or HTTP(S) URL.`;
    }
    if (caption.length > 200) {
      return `Gallery image #${i + 1} caption must be 200 characters or fewer.`;
    }
  }
  if (input.authorName.trim().length < 2 || input.authorName.trim().length > 80) {
    return 'Author name must be between 2 and 80 characters.';
  }
  if (input.authorRole.trim().length < 2 || input.authorRole.trim().length > 80) {
    return 'Author role must be between 2 and 80 characters.';
  }
  if (
    !Number.isFinite(input.readTimeMinutes) ||
    input.readTimeMinutes < 1 ||
    input.readTimeMinutes > 120
  ) {
    return 'Reading time must be between 1 and 120 minutes.';
  }
  if (input.seo.metaTitle.trim().length > 100) {
    return 'SEO meta title must be 100 characters or fewer.';
  }
  if (input.seo.metaDescription.trim().length > 300) {
    return 'SEO meta description must be 300 characters or fewer.';
  }
  const canonical = (input.seo.canonicalUrl ?? '').trim();
  if (
    canonical.length > 0 &&
    !canonical.startsWith('https://') &&
    !canonical.startsWith('http://')
  ) {
    return 'Custom canonical URL must start with https:// or http://.';
  }
  return null;
}

export function validateSiteSeoSettingsInput(input: SiteSeoSettings): string | null {
  if (input.siteName.trim().length < 2 || input.siteName.trim().length > 60) {
    return 'Site name must be between 2 and 60 characters.';
  }
  const baseUrl = input.baseUrl.trim();
  if (
    baseUrl.length > 0 &&
    !baseUrl.startsWith('https://') &&
    !baseUrl.startsWith('http://')
  ) {
    return 'Canonical site URL must start with https:// or http:// (or leave blank for automatic domain detection).';
  }
  if (
    input.defaultDescription.trim().length < 20 ||
    input.defaultDescription.trim().length > 300
  ) {
    return 'Default meta description must be between 20 and 300 characters.';
  }
  if (input.defaultOgImageUrl.trim().length > BLUEPRINT_LIMITS.photoImageUrlMax) {
    return 'Default OpenGraph image exceeds 380KB limit.';
  }
  if (
    input.defaultOgImageUrl.trim().length > 0 &&
    !isValidImageReference(input.defaultOgImageUrl.trim())
  ) {
    return 'Default OpenGraph image must be an /assets path, uploaded image, or HTTP(S) URL.';
  }
  if (!isValidEmailAddress(input.organizationEmail)) {
    return 'Enter a valid organization contact email.';
  }

  const rawPub = (input.adsensePublisherId ?? '').trim();
  if (rawPub.length > 0 && !/^(ca-)?pub-\d{10,20}$/.test(rawPub)) {
    return 'Google AdSense Publisher ID must look like "ca-pub-1234567890123456" (or leave blank).';
  }
  if ((input.adsTxtCustomEntries ?? '').length > 2000) {
    return 'Custom ads.txt entries must be 2,000 characters or fewer.';
  }

  const requiredRoutes: PublicSeoRouteKey[] = [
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
  for (const key of requiredRoutes) {
    const page = input.pages[key];
    if (!page || page.title.trim().length < 3 || page.title.trim().length > 100) {
      return `SEO title for "${key}" must be between 3 and 100 characters.`;
    }
    if (page.description.trim().length < 20 || page.description.trim().length > 300) {
      return `SEO meta description for "${key}" must be between 20 and 300 characters.`;
    }
  }
  return null;
}

export function normalizeAdsensePublisherId(raw?: string): string {
  const clean = (raw ?? '').trim().toLowerCase();
  if (!clean) return '';
  if (/^pub-\d{10,20}$/.test(clean)) {
    return `ca-${clean}`;
  }
  if (/^ca-pub-\d{10,20}$/.test(clean)) {
    return clean;
  }
  return clean;
}

export const ENQUIRY_DEPARTMENTS: readonly EnquiryDepartment[] = ['support', 'sales'];

export const ENQUIRY_STATUSES: readonly EnquiryStatus[] = [
  'new',
  'in_progress',
  'resolved',
  'closed',
];

const PHONE_REGEX = /^[+0-9()\-\s.]{6,28}$/;

export function normalizeSupportSettings(
  raw: Partial<SupportSettings> | null | undefined,
  fallback: SupportSettings
): SupportSettings {
  const supportHours =
    typeof raw?.supportHours === 'string' && raw.supportHours.trim().length >= 3
      ? raw.supportHours.trim().slice(0, 120)
      : fallback.supportHours;

  const rawEmails = Array.isArray(raw?.emailIds) ? raw.emailIds : fallback.emailIds;
  const emailIds: SupportEmailContact[] = rawEmails
    .filter((item): item is SupportEmailContact => Boolean(item && typeof item === 'object'))
    .slice(0, 10)
    .map((item, index) => ({
      id:
        typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(item.id.trim())
          ? item.id.trim()
          : `email-${index + 1}`,
      label: String(item.label ?? 'Support Desk').trim().slice(0, 40) || 'Support Desk',
      email: String(item.email ?? '').trim().slice(0, 120),
    }))
    .filter((item) => item.email.length > 0);

  const safeEmailIds = emailIds.length > 0 ? emailIds : fallback.emailIds;

  const rawMobiles = Array.isArray(raw?.mobileNumbers)
    ? raw.mobileNumbers
    : fallback.mobileNumbers;
  const mobileNumbers: SupportMobileContact[] = rawMobiles
    .filter((item): item is SupportMobileContact => Boolean(item && typeof item === 'object'))
    .slice(0, 10)
    .map((item, index) => ({
      id:
        typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(item.id.trim())
          ? item.id.trim()
          : `mob-${index + 1}`,
      label: String(item.label ?? 'Helpline').trim().slice(0, 40) || 'Helpline',
      number: String(item.number ?? '').trim().slice(0, 28),
    }))
    .filter((item) => item.number.length > 0);

  const responseNote =
    typeof raw?.responseNote === 'string'
      ? raw.responseNote.trim().slice(0, 200)
      : (fallback.responseNote ?? '');

  return {
    supportHours,
    mobileNumbers,
    emailIds: safeEmailIds,
    responseNote,
  };
}

export function validateSupportSettingsInput(input: SupportSettings): string | null {
  const supportHours = input.supportHours.trim();
  if (supportHours.length < 3 || supportHours.length > 120) {
    return 'Support hours must be between 3 and 120 characters.';
  }

  if (!Array.isArray(input.emailIds) || input.emailIds.length < 1 || input.emailIds.length > 10) {
    return 'Include between 1 and 10 support/sales email IDs.';
  }
  for (let i = 0; i < input.emailIds.length; i += 1) {
    const entry = input.emailIds[i];
    const label = (entry?.label ?? '').trim();
    const email = (entry?.email ?? '').trim();
    if (label.length < 1 || label.length > 40) {
      return `Email #${i + 1} label must be between 1 and 40 characters.`;
    }
    if (!isValidEmailAddress(email) || email.length > 120) {
      return `Email #${i + 1} ("${email || 'blank'}") is not a valid email address.`;
    }
  }

  if (!Array.isArray(input.mobileNumbers) || input.mobileNumbers.length > 10) {
    return 'You can configure up to 10 mobile/phone numbers.';
  }
  for (let i = 0; i < input.mobileNumbers.length; i += 1) {
    const entry = input.mobileNumbers[i];
    const label = (entry?.label ?? '').trim();
    const number = (entry?.number ?? '').trim();
    if (label.length < 1 || label.length > 40) {
      return `Mobile number #${i + 1} label must be between 1 and 40 characters.`;
    }
    if (!PHONE_REGEX.test(number)) {
      return `Mobile number #${i + 1} ("${number || 'blank'}") must be 6-28 valid phone characters.`;
    }
  }

  if ((input.responseNote ?? '').trim().length > 200) {
    return 'Response SLA note must be 200 characters or fewer.';
  }
  return null;
}

export function validateSupportEnquiryInput(input: SupportFormValues): string | null {
  const department = input.department ?? 'support';
  if (!ENQUIRY_DEPARTMENTS.includes(department)) {
    return 'Select a valid enquiry department (Support or Sales).';
  }
  const fullName = input.fullName.trim();
  if (fullName.length < 2 || fullName.length > 100) {
    return 'Full name must be between 2 and 100 characters.';
  }
  const email = input.email.trim();
  if (!isValidEmailAddress(email) || email.length > 120) {
    return 'Enter a valid work email address.';
  }
  const phone = (input.phone ?? '').trim();
  if (phone.length > 0 && !PHONE_REGEX.test(phone)) {
    return 'Enter a valid mobile/phone number or leave it blank.';
  }
  const topic = input.topic.trim();
  if (topic.length < 2 || topic.length > 120) {
    return 'Topic must be between 2 and 120 characters.';
  }
  const monthlyVolume = input.monthlyVolume.trim();
  if (monthlyVolume.length < 2 || monthlyVolume.length > 80) {
    return 'Monthly volume must be between 2 and 80 characters.';
  }
  const message = input.message.trim();
  if (message.length < 15 || message.length > 2000) {
    return 'Message must be between 15 and 2,000 characters.';
  }
  return null;
}

export function validateEnquiryUpdateInput(input: {
  status?: EnquiryStatus;
  department?: EnquiryDepartment;
  adminNotes?: string;
}): string | null {
  if (input.status !== undefined && !ENQUIRY_STATUSES.includes(input.status)) {
    return 'Select a valid enquiry status.';
  }
  if (input.department !== undefined && !ENQUIRY_DEPARTMENTS.includes(input.department)) {
    return 'Select a valid enquiry department.';
  }
  if (input.adminNotes !== undefined && input.adminNotes.trim().length > 1000) {
    return 'Admin notes must be 1,000 characters or fewer.';
  }
  return null;
}

export function sortSupportEnquiries(items: SupportEnquiry[]): SupportEnquiry[] {
  return [...items].sort((a, b) => {
    const timeA = Date.parse(a.createdAt || a.updatedAt || '') || 0;
    const timeB = Date.parse(b.createdAt || b.updatedAt || '') || 0;
    return timeB - timeA;
  });
}

export function mergeSupportEnquiries(
  primary: SupportEnquiry[],
  secondary: SupportEnquiry[]
): SupportEnquiry[] {
  const byId = new Map<string, SupportEnquiry>();
  for (const item of secondary) {
    if (item && item.id) {
      byId.set(item.id, item);
    }
  }
  for (const item of primary) {
    if (!item || !item.id) continue;
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
    } else {
      const existingUpdated = Date.parse(existing.updatedAt || existing.createdAt || '') || 0;
      const incomingUpdated = Date.parse(item.updatedAt || item.createdAt || '') || 0;
      byId.set(item.id, incomingUpdated >= existingUpdated ? item : existing);
    }
  }
  return sortSupportEnquiries(Array.from(byId.values()));
}

export function parseFirestoreTimestamp(value: unknown, fallbackIso: string): string {
  if (!value) {
    return fallbackIso;
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? fallbackIso : value.toISOString();
  }

  if (typeof value === 'object') {
    const obj = value as {
      toDate?: () => Date;
      toMillis?: () => number;
      seconds?: number;
      _seconds?: number;
    };
    try {
      if (typeof obj.toDate === 'function') {
        const d = obj.toDate();
        return d instanceof Date && !Number.isNaN(d.getTime()) ? d.toISOString() : fallbackIso;
      }
      if (typeof obj.toMillis === 'function') {
        const ms = obj.toMillis();
        return Number.isFinite(ms) ? new Date(ms).toISOString() : fallbackIso;
      }
      const secs =
        typeof obj.seconds === 'number'
          ? obj.seconds
          : typeof obj._seconds === 'number'
            ? obj._seconds
            : null;
      if (secs !== null && Number.isFinite(secs)) {
        return new Date(secs * 1000).toISOString();
      }
    } catch {
      return fallbackIso;
    }
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }

  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? fallbackIso : new Date(parsed).toISOString();
  }

  return fallbackIso;
}

export const CAREER_OPPORTUNITY_TYPES: readonly CareerOpportunityType[] = ['job', 'internship'];

export const CAREER_ENQUIRY_TYPES: readonly CareerEnquiryType[] = [
  'job',
  'internship',
  'general',
];

export const CAREER_WORK_MODES: readonly CareerWorkMode[] = ['Remote', 'Hybrid', 'On-site'];

export const CAREER_POSTING_STATUSES: readonly CareerPostingStatus[] = [
  'open',
  'paused',
  'closed',
];

export const CAREER_ENQUIRY_STATUSES: readonly CareerEnquiryStatus[] = [
  'new',
  'reviewing',
  'shortlisted',
  'rejected',
  'hired',
];

export function normalizeCareerSettings(
  raw: Partial<CareerSettings> | null | undefined,
  fallback: CareerSettings
): CareerSettings {
  const heroEyebrow =
    typeof raw?.heroEyebrow === 'string' && raw.heroEyebrow.trim().length >= 2
      ? raw.heroEyebrow.trim().slice(0, 80)
      : fallback.heroEyebrow;
  const heroTitle =
    typeof raw?.heroTitle === 'string' && raw.heroTitle.trim().length >= 3
      ? raw.heroTitle.trim().slice(0, 140)
      : fallback.heroTitle;
  const heroSubtitle =
    typeof raw?.heroSubtitle === 'string' && raw.heroSubtitle.trim().length >= 10
      ? raw.heroSubtitle.trim().slice(0, 400)
      : fallback.heroSubtitle;
  const cultureHeading =
    typeof raw?.cultureHeading === 'string' && raw.cultureHeading.trim().length >= 2
      ? raw.cultureHeading.trim().slice(0, 120)
      : fallback.cultureHeading;
  const cultureSummary =
    typeof raw?.cultureSummary === 'string' && raw.cultureSummary.trim().length >= 10
      ? raw.cultureSummary.trim().slice(0, 600)
      : fallback.cultureSummary;

  const rawPerks = Array.isArray(raw?.perks) ? raw.perks : fallback.perks;
  const perks = rawPerks
    .map((item) => String(item ?? '').trim().slice(0, 160))
    .filter((item) => item.length > 0)
    .slice(0, 8);

  const applicationNote =
    typeof raw?.applicationNote === 'string'
      ? raw.applicationNote.trim().slice(0, 240)
      : fallback.applicationNote;

  return {
    heroEyebrow,
    heroTitle,
    heroSubtitle,
    cultureHeading,
    cultureSummary,
    perks: perks.length > 0 ? perks : fallback.perks,
    applicationNote,
  };
}

export function validateCareerSettingsInput(input: CareerSettings): string | null {
  if (input.heroEyebrow.trim().length < 2 || input.heroEyebrow.trim().length > 80) {
    return 'Careers eyebrow label must be between 2 and 80 characters.';
  }
  if (input.heroTitle.trim().length < 3 || input.heroTitle.trim().length > 140) {
    return 'Careers hero title must be between 3 and 140 characters.';
  }
  if (input.heroSubtitle.trim().length < 10 || input.heroSubtitle.trim().length > 400) {
    return 'Careers hero subtitle must be between 10 and 400 characters.';
  }
  if (input.cultureHeading.trim().length < 2 || input.cultureHeading.trim().length > 120) {
    return 'Culture heading must be between 2 and 120 characters.';
  }
  if (input.cultureSummary.trim().length < 10 || input.cultureSummary.trim().length > 600) {
    return 'Culture overview summary must be between 10 and 600 characters.';
  }
  if (!Array.isArray(input.perks) || input.perks.length < 1 || input.perks.length > 8) {
    return 'Include 1 to 8 benefits/perks items.';
  }
  for (let i = 0; i < input.perks.length; i += 1) {
    const p = (input.perks[i] ?? '').trim();
    if (p.length < 1 || p.length > 160) {
      return `Perk #${i + 1} must be between 1 and 160 characters.`;
    }
  }
  if ((input.applicationNote ?? '').trim().length > 240) {
    return 'Application review note must be 240 characters or fewer.';
  }
  return null;
}

export function validateCareerPostingInput(input: {
  title: string;
  slug: string;
  opportunityType: CareerOpportunityType;
  department: string;
  location: string;
  workMode: CareerWorkMode;
  employmentType: string;
  compensation: string;
  duration: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  status: CareerPostingStatus;
  sortOrder: number;
}): string | null {
  const title = input.title.trim();
  const slug = slugifyBlogTitle(input.slug || title);

  if (title.length < 2 || title.length > 120) {
    return 'Role title must be between 2 and 120 characters.';
  }
  if (slug.length < 3 || slug.length > 90 || !/^[a-z0-9-]+$/.test(slug)) {
    return 'Role slug must be 3-90 lowercase URL-safe characters.';
  }
  if (!CAREER_OPPORTUNITY_TYPES.includes(input.opportunityType)) {
    return 'Select a valid opportunity type (Job or Internship).';
  }
  if (input.department.trim().length < 2 || input.department.trim().length > 60) {
    return 'Department must be between 2 and 60 characters.';
  }
  if (input.location.trim().length < 2 || input.location.trim().length > 80) {
    return 'Location must be between 2 and 80 characters.';
  }
  if (!CAREER_WORK_MODES.includes(input.workMode)) {
    return 'Select a valid work mode (Remote, Hybrid, or On-site).';
  }
  if (input.employmentType.trim().length < 2 || input.employmentType.trim().length > 50) {
    return 'Employment type must be between 2 and 50 characters.';
  }
  if (input.compensation.trim().length < 2 || input.compensation.trim().length > 80) {
    return 'Compensation or stipend label must be between 2 and 80 characters.';
  }
  if (input.duration.trim().length > 60) {
    return 'Duration must be 60 characters or fewer.';
  }
  if (input.summary.trim().length < 10 || input.summary.trim().length > 500) {
    return 'Role summary must be between 10 and 500 characters.';
  }
  if (
    !Array.isArray(input.responsibilities) ||
    input.responsibilities.length < 1 ||
    input.responsibilities.length > 10
  ) {
    return 'Include 1 to 10 key responsibilities.';
  }
  for (let i = 0; i < input.responsibilities.length; i += 1) {
    const line = (input.responsibilities[i] ?? '').trim();
    if (line.length < 1 || line.length > 220) {
      return `Responsibility #${i + 1} must be between 1 and 220 characters.`;
    }
  }
  if (
    !Array.isArray(input.requirements) ||
    input.requirements.length < 1 ||
    input.requirements.length > 10
  ) {
    return 'Include 1 to 10 candidate requirements.';
  }
  for (let i = 0; i < input.requirements.length; i += 1) {
    const line = (input.requirements[i] ?? '').trim();
    if (line.length < 1 || line.length > 220) {
      return `Requirement #${i + 1} must be between 1 and 220 characters.`;
    }
  }
  if (!CAREER_POSTING_STATUSES.includes(input.status)) {
    return 'Select a valid posting status (open, paused, or closed).';
  }
  if (!Number.isFinite(input.sortOrder) || input.sortOrder < 0 || input.sortOrder > 1000) {
    return 'Sort order must be between 0 and 1000.';
  }
  return null;
}

export function sortCareerPostings(items: CareerPosting[]): CareerPosting[] {
  return [...items].sort((a, b) => {
    const statusWeight = (status: CareerPostingStatus) =>
      status === 'open' ? 0 : status === 'paused' ? 1 : 2;
    const statusDiff = statusWeight(a.status) - statusWeight(b.status);
    if (statusDiff !== 0) return statusDiff;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return (a.sortOrder ?? 99) - (b.sortOrder ?? 99);
  });
}

export function mergeCareerPostings(
  primary: CareerPosting[],
  secondary: CareerPosting[]
): CareerPosting[] {
  const byId = new Map<string, CareerPosting>();
  for (const item of secondary) {
    if (item && item.id) byId.set(item.id, item);
  }
  for (const item of primary) {
    if (!item || !item.id) continue;
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
    } else {
      const existingUpdated = Date.parse(existing.updatedAt || existing.createdAt || '') || 0;
      const incomingUpdated = Date.parse(item.updatedAt || item.createdAt || '') || 0;
      byId.set(item.id, incomingUpdated >= existingUpdated ? item : existing);
    }
  }
  return sortCareerPostings(Array.from(byId.values()));
}

export function validateCareerApplicationForm(values: CareerFormValues): CareerFormErrors {
  const errors: CareerFormErrors = {};

  if (values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!isValidEmailAddress(values.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  const phone = values.phone.trim();
  if (phone.length > 0 && !PHONE_REGEX.test(phone)) {
    errors.phone = 'Enter a valid mobile/phone number (6-28 characters) or leave blank.';
  }
  const portfolioUrl = values.portfolioUrl.trim();
  if (
    portfolioUrl.length > 0 &&
    (!/^https?:\/\/\S+$/i.test(portfolioUrl) || portfolioUrl.length > 300)
  ) {
    errors.portfolioUrl = 'Enter a valid https:// or http:// LinkedIn, GitHub, or resume URL.';
  }
  if (values.experienceSummary.trim().length < 2 || values.experienceSummary.trim().length > 120) {
    errors.experienceSummary =
      'Enter your experience or academic status (2-120 characters, e.g. "B.Tech CS Final Year" or "4 yrs Backend").';
  }
  if (values.coverMessage.trim().length < 15) {
    errors.coverMessage = 'Please share at least 15 characters about your background and interest.';
  }

  return errors;
}

export function validateCareerEnquiryInput(input: CareerFormValues): string | null {
  if (!CAREER_ENQUIRY_TYPES.includes(input.opportunityType)) {
    return 'Select a valid opportunity type (Job, Internship, or General Enquiry).';
  }
  if (input.postingId.trim().length > 128) {
    return 'Invalid posting reference.';
  }
  if (input.postingTitle.trim().length < 2 || input.postingTitle.trim().length > 120) {
    return 'Role or enquiry subject must be between 2 and 120 characters.';
  }
  if (input.fullName.trim().length < 2 || input.fullName.trim().length > 100) {
    return 'Full name must be between 2 and 100 characters.';
  }
  if (!isValidEmailAddress(input.email) || input.email.trim().length > 120) {
    return 'Enter a valid email address.';
  }
  const phone = input.phone.trim();
  if (phone.length > 0 && !PHONE_REGEX.test(phone)) {
    return 'Enter a valid mobile/phone number or leave blank.';
  }
  if (input.location.trim().length > 80) {
    return 'City / location must be 80 characters or fewer.';
  }
  const portfolioUrl = input.portfolioUrl.trim();
  if (
    portfolioUrl.length > 0 &&
    (!/^https?:\/\/\S+$/i.test(portfolioUrl) || portfolioUrl.length > 300)
  ) {
    return 'Portfolio / resume link must start with https:// or http:// (max 300 characters).';
  }
  if (input.experienceSummary.trim().length < 2 || input.experienceSummary.trim().length > 120) {
    return 'Experience / academic summary must be between 2 and 120 characters.';
  }
  if (input.coverMessage.trim().length < 15 || input.coverMessage.trim().length > 2000) {
    return 'Cover note / message must be between 15 and 2,000 characters.';
  }
  return null;
}

export function validateCareerEnquiryUpdateInput(input: {
  status?: CareerEnquiryStatus;
  opportunityType?: CareerEnquiryType;
  adminNotes?: string;
}): string | null {
  if (input.status !== undefined && !CAREER_ENQUIRY_STATUSES.includes(input.status)) {
    return 'Select a valid applicant status.';
  }
  if (
    input.opportunityType !== undefined &&
    !CAREER_ENQUIRY_TYPES.includes(input.opportunityType)
  ) {
    return 'Select a valid opportunity type.';
  }
  if (input.adminNotes !== undefined && input.adminNotes.trim().length > 1000) {
    return 'Admin notes must be 1,000 characters or fewer.';
  }
  return null;
}

export function sortCareerEnquiries(items: CareerEnquiry[]): CareerEnquiry[] {
  return [...items].sort((a, b) => {
    const timeA = Date.parse(a.createdAt || a.updatedAt || '') || 0;
    const timeB = Date.parse(b.createdAt || b.updatedAt || '') || 0;
    return timeB - timeA;
  });
}

export function mergeCareerEnquiries(
  primary: CareerEnquiry[],
  secondary: CareerEnquiry[]
): CareerEnquiry[] {
  const byId = new Map<string, CareerEnquiry>();
  for (const item of secondary) {
    if (item && item.id) byId.set(item.id, item);
  }
  for (const item of primary) {
    if (!item || !item.id) continue;
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
    } else {
      const existingUpdated = Date.parse(existing.updatedAt || existing.createdAt || '') || 0;
      const incomingUpdated = Date.parse(item.updatedAt || item.createdAt || '') || 0;
      byId.set(item.id, incomingUpdated >= existingUpdated ? item : existing);
    }
  }
  return sortCareerEnquiries(Array.from(byId.values()));
}

const LEGACY_TIER_DEFAULTS: Record<string, { names: string[]; prices: number[] }> = {
  starter: { names: ['Starter'], prices: [19, 999] },
  growth: { names: ['Growth'], prices: [59, 2499] },
  scale: { names: ['Scale'], prices: [149, 6999] },
};

const LEGACY_PRODUCT_DEFAULTS: Record<string, { names: string[]; prices: number[] }> = {
  'prod-dedicated-ip': { names: ['Dedicated Sending IP'], prices: [39, 1999] },
  'prod-list-scrubber': { names: ['Contact List Hygiene & MX Pack'], prices: [15] },
  'prod-smtp-relay': { names: ['SMTP & Send API Relay'], prices: [29, 1499] },
};

export function upgradeLegacyPricingTiers(tiers: PricingTier[]): {
  tiers: PricingTier[];
  changed: boolean;
} {
  let changed = false;
  const upgraded = tiers.map((tier) => {
    const legacy = LEGACY_TIER_DEFAULTS[tier.id];
    const replacement = PRICING_TIERS.find((item) => item.id === tier.id);
    if (
      legacy &&
      replacement &&
      legacy.names.includes(tier.name) &&
      legacy.prices.includes(tier.monthlyPrice)
    ) {
      changed = true;
      return { ...replacement, highlights: [...replacement.highlights] };
    }
    return tier;
  });
  return { tiers: sortPricingTiers(upgraded), changed };
}

export function upgradeLegacyCatalogProducts(products: CatalogProduct[]): {
  products: CatalogProduct[];
  changed: boolean;
} {
  let changed = false;
  const upgraded = products.map((product) => {
    const legacy = LEGACY_PRODUCT_DEFAULTS[product.id];
    const replacement = INITIAL_CATALOG_PRODUCTS.find((item) => item.id === product.id);
    if (
      legacy &&
      replacement &&
      legacy.names.includes(product.name) &&
      legacy.prices.includes(product.price)
    ) {
      changed = true;
      return { ...replacement, features: [...replacement.features] };
    }
    return product;
  });
  return { products: sortCatalogProducts(upgraded), changed };
}

