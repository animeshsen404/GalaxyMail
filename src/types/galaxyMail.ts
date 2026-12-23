export type TopLevelRoutePath =
  | '/'
  | '/features'
  | '/dashboard'
  | '/pricing'
  | '/careers'
  | '/blog'
  | '/support'
  | '/about'
  | '/privacy-policy'
  | '/terms'
  | '/editorial-policy'
  | '/admin';

export type PublicSeoRouteKey =
  | '/'
  | '/features'
  | '/dashboard'
  | '/pricing'
  | '/careers'
  | '/blog'
  | '/support'
  | '/about'
  | '/privacy-policy'
  | '/terms'
  | '/editorial-policy';

export type RoutePath = TopLevelRoutePath | `/blog/${string}`;

export type BillingCycle = 'monthly' | 'annual';

export type CampaignStatus = 'sent' | 'scheduled' | 'draft';

export type DashboardPhotoCategory = 'Overview' | 'Campaigns' | 'Deliverability' | 'SMTP';

export type AdminRole = 'Owner' | 'Editor';

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
  role: AdminRole;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserInput {
  id?: string;
  username: string;
  email: string;
  displayName: string;
  role: AdminRole;
  password?: string;
}

export interface DashboardPhoto {
  id: string;
  title: string;
  category: DashboardPhotoCategory;
  caption: string;
  imageUrl: string;
  isFeatured: boolean;
  sortOrder: number;
}

export type ProductCategory = 'Core Module' | 'Add-on' | 'Infrastructure';

export type ProductBillingUnit = 'monthly' | 'one-time' | 'per-10k';

export interface CatalogProduct {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  billingUnit: ProductBillingUnit;
  summary: string;
  features: string[];
  featured: boolean;
  sortOrder: number;
}

export interface FeatureCapability {
  id: string;
  index: string;
  title: string;
  summary: string;
  outcome: string;
  details: string[];
  span?: 'wide' | 'normal';
}

export interface CampaignRecord {
  id: string;
  name: string;
  subject: string;
  segment: string;
  status: CampaignStatus;
  sentCount: number;
  deliveredRate: number;
  openRate: number;
  clickRate: number;
  updatedAt: string;
}

export interface AudienceSegment {
  id: string;
  name: string;
  totalContacts: number;
  verifiedContacts: number;
  suppressedCount: number;
  lastSynced: string;
}

export interface DnsRecordCheck {
  id: string;
  recordType: string;
  host: string;
  expectedValue: string;
  verified: boolean;
  checkedAt: string;
}

export interface PricingTier {
  id: string;
  name: string;
  audience: string;
  monthlyPrice: number;
  emailsPerMonth: number;
  contactsLimit: string;
  domainsLimit: string;
  supportSla: string;
  recommended?: boolean;
  highlights: string[];
  sortOrder?: number;
}

export interface PricingSummary {
  effectiveMonthlyPrice: number;
  annualBilledTotal: number;
  annualSavingsAmount: number;
  costPerThousandEmails: string;
}

export type LogoShape = 'rectangle' | 'rounded' | 'pill' | 'square' | 'circle';

export type LogoSize = 'sm' | 'md' | 'lg';

export interface SiteBranding {
  logoUrl: string;
  brandAlt: string;
  logoShape?: LogoShape;
  logoSize?: LogoSize;
  showBrandName?: boolean;
  brandName?: string;
  brandTagline?: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  authorName: string;
  role: string;
  company: string;
  avatarUrl?: string;
  rating: number;
  beforeMetric: string;
  afterMetric: string;
  timeframe: string;
  sortOrder?: number;
}

export type BlogCategory =
  | 'Deliverability'
  | 'DNS & Auth'
  | 'Campaign Strategy'
  | 'Product Updates';

export type BlogPostStatus = 'draft' | 'published';

export interface BlogPostSeo {
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  ogImageUrl?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
}

export interface BlogGalleryImage {
  id: string;
  url: string;
  caption: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  galleryImages?: BlogGalleryImage[];
  category: BlogCategory;
  authorName: string;
  authorRole: string;
  readTimeMinutes: number;
  status: BlogPostStatus;
  featured: boolean;
  publishedAt: string;
  updatedAt: string;
  seo: BlogPostSeo;
}

export interface PageSeoOverride {
  title: string;
  description: string;
  ogImageUrl?: string;
  keywords?: string;
}

export interface SiteSeoSettings {
  siteName: string;
  baseUrl: string;
  titleSuffix: string;
  defaultDescription: string;
  defaultOgImageUrl: string;
  twitterHandle: string;
  googleSiteVerification: string;
  adsensePublisherId?: string;
  adsenseAutoAdsEnabled?: boolean;
  adsTxtCustomEntries?: string;
  allowIndexing: boolean;
  organizationName: string;
  organizationEmail: string;
  pages: Record<PublicSeoRouteKey, PageSeoOverride>;
}

export interface CampaignDraftValues {
  name: string;
  subject: string;
  fromName: string;
  segment: string;
  body: string;
}

export interface CampaignDraftErrors {
  name?: string;
  fromName?: string;
  subject?: string;
  body?: string;
}

export type EnquiryDepartment = 'support' | 'sales';

export type EnquiryStatus = 'new' | 'in_progress' | 'resolved' | 'closed';

export interface SupportEmailContact {
  id: string;
  label: string;
  email: string;
}

export interface SupportMobileContact {
  id: string;
  label: string;
  number: string;
}

export interface SupportSettings {
  supportHours: string;
  mobileNumbers: SupportMobileContact[];
  emailIds: SupportEmailContact[];
  responseNote?: string;
}

export interface SupportEnquiry {
  id: string;
  ticketId: string;
  department: EnquiryDepartment;
  status: EnquiryStatus;
  fullName: string;
  email: string;
  phone?: string;
  topic: string;
  monthlyVolume: string;
  message: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportFormValues {
  department?: EnquiryDepartment;
  fullName: string;
  email: string;
  phone?: string;
  topic: string;
  monthlyVolume: string;
  message: string;
}

export interface SupportFormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  message?: string;
}

export type CareerOpportunityType = 'job' | 'internship';

export type CareerEnquiryType = 'job' | 'internship' | 'general';

export type CareerWorkMode = 'Remote' | 'Hybrid' | 'On-site';

export type CareerPostingStatus = 'open' | 'paused' | 'closed';

export type CareerEnquiryStatus =
  | 'new'
  | 'reviewing'
  | 'shortlisted'
  | 'rejected'
  | 'hired';

export interface CareerSettings {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  cultureHeading: string;
  cultureSummary: string;
  perks: string[];
  applicationNote: string;
}

export interface CareerPosting {
  id: string;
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
  featured: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CareerEnquiry {
  id: string;
  referenceId: string;
  opportunityType: CareerEnquiryType;
  postingId: string;
  postingTitle: string;
  status: CareerEnquiryStatus;
  fullName: string;
  email: string;
  phone?: string;
  location?: string;
  portfolioUrl?: string;
  experienceSummary: string;
  coverMessage: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CareerFormValues {
  opportunityType: CareerEnquiryType;
  postingId: string;
  postingTitle: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  portfolioUrl: string;
  experienceSummary: string;
  coverMessage: string;
}

export interface CareerFormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  portfolioUrl?: string;
  experienceSummary?: string;
  coverMessage?: string;
}

export interface DashboardMetrics {
  totalSentVolume: number;
  averageDeliveredRate: string;
  averageOpenRate: string;
  scheduledOrDraftCount: number;
}
