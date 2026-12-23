import { useEffect, useState } from 'react';
import { type User as FirebaseUser } from 'firebase/auth';
import {
  Briefcase,
  CheckCircle2,
  Cloud,
  CloudOff,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Headset,
  ImagePlus,
  Inbox,
  IndianRupee,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Palette,
  Pencil,
  RotateCcw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { isAuthorizedAdmin } from '../lib/firebase';
import {
  deleteAdminUser,
  deleteCatalogProduct,
  deleteDashboardPhoto,
  deletePricingTier,
  deleteTestimonial,
  fetchAdminBlogPosts,
  fetchAdminCareerEnquiries,
  fetchAdminCareerPostings,
  fetchAdminEnquiries,
  fetchAdminUsers,
  fetchCareerEnquiriesFromFirestore,
  fetchEnquiriesFromFirestore,
  loginWithCredentials,
  logoutAdminSession,
  optimizeImageFileForFirestore,
  resetSiteBranding,
  saveAdminUser,
  saveBrandingToFirestore,
  saveCatalogProduct,
  saveDashboardPhoto,
  savePricingTier,
  saveSiteBranding,
  saveSupportSettingsToFirestore,
  saveTestimonial,
  setFeaturedDashboardPhoto,
  signInWithGoogleAdmin,
  signOutGoogleAdmin,
  syncDefaultStorefrontData,
} from '../services/adminStore';
import type {
  AdminRole,
  AdminUser,
  BlogPost,
  CareerEnquiry,
  CareerPosting,
  CareerSettings,
  CatalogProduct,
  DashboardPhoto,
  DashboardPhotoCategory,
  LogoShape,
  LogoSize,
  PricingTier,
  ProductBillingUnit,
  ProductCategory,
  RoutePath,
  SiteBranding,
  SiteSeoSettings,
  SupportEnquiry,
  SupportSettings,
  TestimonialItem,
} from '../types/galaxyMail';
import {
  DEMO_ADMIN_CREDENTIALS,
  formatCompactNumber,
  formatInrAmount,
  formatProductBillingLabel,
  getAuthorInitials,
  LOGO_SHAPE_OPTIONS,
  LOGO_SIZE_OPTIONS,
  mergeCareerEnquiries,
  mergeSupportEnquiries,
  normalizeLogoShape,
  normalizeLogoSize,
} from '../utils/galaxyMailLogic';
import { AdminAllEnquiriesTab } from './AdminAllEnquiriesTab';
import { AdminBlogTab } from './AdminBlogTab';
import { AdminCareersTab } from './AdminCareersTab';
import { AdminSeoTab } from './AdminSeoTab';
import { AdminSupportTab } from './AdminSupportTab';
import { BrandLogoMark } from './BrandLogoMark';
import { GoogleSeoPreviewSection } from './GoogleSeoPreviewSection';
import { PageHeaderBand } from './PageHeaderBand';

type AdminTab =
  | 'photos'
  | 'pricing'
  | 'products'
  | 'testimonials'
  | 'enquiries'
  | 'blog'
  | 'seo'
  | 'seo-preview'
  | 'support'
  | 'careers'
  | 'branding'
  | 'users';

interface AdminPanelProps {
  currentUser: AdminUser | null;
  hasExpressSession?: boolean;
  firebaseAdminUser?: FirebaseUser | null;
  authReady: boolean;
  branding: SiteBranding;
  dashboardPhotos: DashboardPhoto[];
  pricingTiers: PricingTier[];
  catalogProducts: CatalogProduct[];
  testimonials: TestimonialItem[];
  blogPosts: BlogPost[];
  seoSettings: SiteSeoSettings;
  supportSettings: SupportSettings;
  enquiries: SupportEnquiry[];
  careerSettings: CareerSettings;
  careerPostings: CareerPosting[];
  careerEnquiries: CareerEnquiry[];
  onAuthChange: (user: AdminUser | null) => void;
  onBrandingChange: (branding: SiteBranding) => void;
  onPhotosChange: (photos: DashboardPhoto[]) => void;
  onTiersChange: (tiers: PricingTier[]) => void;
  onProductsChange: (products: CatalogProduct[]) => void;
  onTestimonialsChange: (testimonials: TestimonialItem[]) => void;
  onBlogPostsChange: (posts: BlogPost[]) => void;
  onSeoSettingsChange: (seo: SiteSeoSettings) => void;
  onSupportSettingsChange: (settings: SupportSettings) => void;
  onEnquiriesChange: (enquiries: SupportEnquiry[]) => void;
  onCareerSettingsChange: (settings: CareerSettings) => void;
  onCareerPostingsChange: (postings: CareerPosting[]) => void;
  onCareerEnquiriesChange: (enquiries: CareerEnquiry[]) => void;
  onNavigate: (route: RoutePath) => void;
}

export function AdminPanel({
  currentUser,
  hasExpressSession = false,
  firebaseAdminUser = null,
  authReady,
  branding,
  dashboardPhotos,
  pricingTiers,
  catalogProducts,
  testimonials,
  blogPosts,
  seoSettings,
  supportSettings,
  enquiries,
  careerSettings,
  careerPostings,
  careerEnquiries,
  onAuthChange,
  onBrandingChange,
  onPhotosChange,
  onTiersChange,
  onProductsChange,
  onTestimonialsChange,
  onBlogPostsChange,
  onSeoSettingsChange,
  onSupportSettingsChange,
  onEnquiriesChange,
  onCareerSettingsChange,
  onCareerPostingsChange,
  onCareerEnquiriesChange,
  onNavigate,
}: AdminPanelProps) {
  const hasCloudSync = isAuthorizedAdmin(firebaseAdminUser);
  const [activeTab, setActiveTab] = useState<AdminTab>('photos');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // --- Login Form State ---
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // --- Photo Form State ---
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCategory, setPhotoCategory] = useState<DashboardPhotoCategory>('Overview');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoImageUrl, setPhotoImageUrl] = useState('');
  const [photoIsFeatured, setPhotoIsFeatured] = useState(true);
  const [isOptimizingImage, setIsOptimizingImage] = useState(false);

  // --- Pricing Tier Form State ---
  const [editingTierId, setEditingTierId] = useState<string | null>(null);
  const [tierName, setTierName] = useState('');
  const [tierAudience, setTierAudience] = useState('');
  const [tierMonthlyPrice, setTierMonthlyPrice] = useState('2999');
  const [tierEmailsPerMonth, setTierEmailsPerMonth] = useState('500000');
  const [tierContactsLimit, setTierContactsLimit] = useState('100,000 contacts');
  const [tierDomainsLimit, setTierDomainsLimit] = useState('15 domains');
  const [tierSupportSla, setTierSupportSla] = useState('Priority (< 1h)');
  const [tierRecommended, setTierRecommended] = useState(false);
  const [tierHighlightsText, setTierHighlightsText] = useState(
    '500,000 monthly emails\nAutomated domain warm-up\nCustom tracking domains'
  );

  // --- Product Form State ---
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productName, setProductName] = useState('');
  const [productCategory, setProductCategory] = useState<ProductCategory>('Add-on');
  const [productPrice, setProductPrice] = useState('1499');
  const [productBillingUnit, setProductBillingUnit] =
    useState<ProductBillingUnit>('monthly');
  const [productSummary, setProductSummary] = useState('');
  const [productFeaturesText, setProductFeaturesText] = useState(
    'Instant activation in console\nDedicated telemetry events'
  );
  const [productFeatured, setProductFeatured] = useState(false);

  // --- Customer Outcomes (Testimonials) Form State ---
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [reviewAuthorName, setReviewAuthorName] = useState('');
  const [reviewRole, setReviewRole] = useState('');
  const [reviewCompany, setReviewCompany] = useState('');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewQuote, setReviewQuote] = useState('');
  const [reviewAvatarUrl, setReviewAvatarUrl] = useState('');
  const [reviewBeforeMetric, setReviewBeforeMetric] = useState('');
  const [reviewAfterMetric, setReviewAfterMetric] = useState('');
  const [reviewTimeframe, setReviewTimeframe] = useState('');
  const [isOptimizingAvatar, setIsOptimizingAvatar] = useState(false);

  // --- Website Logo / Branding Form State ---
  const [brandLogoUrl, setBrandLogoUrl] = useState(branding.logoUrl);
  const [brandAltText, setBrandAltText] = useState(branding.brandAlt);
  const [brandLogoShape, setBrandLogoShape] = useState<LogoShape>(
    normalizeLogoShape(branding.logoShape)
  );
  const [brandLogoSize, setBrandLogoSize] = useState<LogoSize>(
    normalizeLogoSize(branding.logoSize)
  );
  const [brandShowName, setBrandShowName] = useState<boolean>(
    branding.showBrandName !== false
  );
  const [brandNameText, setBrandNameText] = useState<string>(
    branding.brandName ?? 'GalaxyMail'
  );
  const [brandTaglineText, setBrandTaglineText] = useState<string>(
    branding.brandTagline ?? ''
  );
  const [isOptimizingLogo, setIsOptimizingLogo] = useState(false);

  // --- Admin Users State ---
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState('');
  const [userUsername, setUserUsername] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState<AdminRole>('Editor');
  const [userPassword, setUserPassword] = useState('');
  const [showUserPassword, setShowUserPassword] = useState(false);

  useEffect(() => {
    setBrandLogoUrl(branding.logoUrl);
    setBrandAltText(branding.brandAlt);
    setBrandLogoShape(normalizeLogoShape(branding.logoShape));
    setBrandLogoSize(normalizeLogoSize(branding.logoSize));
    setBrandShowName(branding.showBrandName !== false);
    setBrandNameText(branding.brandName ?? 'GalaxyMail');
    setBrandTaglineText(branding.brandTagline ?? '');
  }, [
    branding.logoUrl,
    branding.brandAlt,
    branding.logoShape,
    branding.logoSize,
    branding.showBrandName,
    branding.brandName,
    branding.brandTagline,
  ]);

  useEffect(() => {
    if (!currentUser || !hasExpressSession) {
      if (!currentUser) setAdminUsers([]);
      return;
    }
    void fetchAdminUsers()
      .then(setAdminUsers)
      .catch(() => undefined);
    void fetchAdminBlogPosts()
      .then(onBlogPostsChange)
      .catch(() => undefined);
    void fetchAdminCareerPostings()
      .then(onCareerPostingsChange)
      .catch(() => undefined);
  }, [currentUser, hasExpressSession]);

  const handleRefreshAllEnquiries = async () => {
    const [expressSupport, cloudSupport, expressCareer, cloudCareer] = await Promise.all([
      hasExpressSession ? fetchAdminEnquiries().catch(() => []) : Promise.resolve([]),
      hasCloudSync ? fetchEnquiriesFromFirestore().catch(() => []) : Promise.resolve([]),
      hasExpressSession ? fetchAdminCareerEnquiries().catch(() => []) : Promise.resolve([]),
      hasCloudSync ? fetchCareerEnquiriesFromFirestore().catch(() => []) : Promise.resolve([]),
    ]);
    onEnquiriesChange(mergeSupportEnquiries(cloudSupport, expressSupport));
    onCareerEnquiriesChange(mergeCareerEnquiries(cloudCareer, expressCareer));
  };

  const handleFillDemoCredentials = () => {
    setLoginIdentifier(DEMO_ADMIN_CREDENTIALS.username);
    setLoginPassword(DEMO_ADMIN_CREDENTIALS.password);
    setStatusNotice(null);
  };

  const handleCredentialSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const user = await loginWithCredentials(loginIdentifier, loginPassword);
      onAuthChange(user);
      setLoginPassword('');
      setStatusNotice({
        ok: true,
        message: `Signed in as ${user.displayName} (@${user.username}).`,
      });
    } catch (error) {
      setStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Sign-in failed.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleGoogleCloudSignIn = async (syncCurrentBranding = false) => {
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const fbUser = await signInWithGoogleAdmin();
      if (syncCurrentBranding) {
        const draftBranding: SiteBranding = {
          logoUrl: brandLogoUrl,
          brandAlt: brandAltText,
          logoShape: brandLogoShape,
          logoSize: brandLogoSize,
          showBrandName: brandShowName,
          brandName: brandNameText,
          brandTagline: brandTaglineText,
        };
        const result = await saveSiteBranding(draftBranding);
        onBrandingChange(result.branding);
        setStatusNotice({
          ok: true,
          message: `Connected Google Cloud Sync (${fbUser.email}) and permanently saved your website logo to Cloud Firestore.`,
        });
      } else {
        const saved = await saveBrandingToFirestore(branding);
        onBrandingChange(saved);
        void saveSupportSettingsToFirestore(supportSettings)
          .then(onSupportSettingsChange)
          .catch(() => undefined);
        setStatusNotice({
          ok: true,
          message: `Connected Google Cloud Sync (${fbUser.email}). Website logo and support settings now persist permanently in Cloud Firestore.`,
        });
      }
    } catch (error) {
      setStatusNotice({
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : 'Could not connect Google Cloud Admin account.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleSignOut = async () => {
    await Promise.allSettled([logoutAdminSession(), signOutGoogleAdmin()]);
    onAuthChange(null);
    setStatusNotice(null);
  };

  const handleSyncDefaults = async () => {
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const result = await syncDefaultStorefrontData();
      onBrandingChange(result.branding);
      onPhotosChange(result.dashboardPhotos);
      onTiersChange(result.pricingTiers);
      onProductsChange(result.catalogProducts);
      onTestimonialsChange(result.testimonials);
      onBlogPostsChange(result.blogPosts);
      onSeoSettingsChange(result.seoSettings);
      onSupportSettingsChange(result.supportSettings);
      if (result.careerSettings) onCareerSettingsChange(result.careerSettings);
      if (Array.isArray(result.careerPostings)) {
        onCareerPostingsChange(result.careerPostings);
      }
      setStatusNotice({
        ok: true,
        message:
          result.added > 0
            ? `Restored ${result.added} default storefront item(s).`
            : 'All default screenshots, plans, products, customer outcomes, careers, and blog posts are already present.',
      });
    } catch (error) {
      setStatusNotice({
        ok: false,
        message:
          error instanceof Error ? error.message : 'Failed to sync default records.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const resetPhotoForm = () => {
    setEditingPhotoId(null);
    setPhotoTitle('');
    setPhotoCategory('Overview');
    setPhotoCaption('');
    setPhotoImageUrl('');
    setPhotoIsFeatured(false);
  };

  const handlePhotoFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setStatusNotice(null);
    setIsOptimizingImage(true);
    try {
      const optimized = await optimizeImageFileForFirestore(file);
      setPhotoImageUrl(optimized);
      if (!photoTitle.trim()) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
        setPhotoTitle(cleanName.slice(0, 80) || 'Dashboard Screenshot');
      }
      setStatusNotice({
        ok: true,
        message: `Optimized "${file.name}" (${Math.round(optimized.length / 1024)} KB) ready to publish.`,
      });
    } catch (error) {
      setStatusNotice({
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : 'Could not optimize selected screenshot.',
      });
    } finally {
      setIsOptimizingImage(false);
      event.target.value = '';
    }
  };

  const handleSavePhoto = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const nextPhotos = await saveDashboardPhoto(
        {
          id: editingPhotoId ?? undefined,
          title: photoTitle,
          category: photoCategory,
          caption: photoCaption,
          imageUrl: photoImageUrl,
          isFeatured: photoIsFeatured,
          sortOrder: editingPhotoId
            ? dashboardPhotos.find((p) => p.id === editingPhotoId)?.sortOrder ?? 0
            : dashboardPhotos.length,
        },
        dashboardPhotos
      );
      onPhotosChange(nextPhotos);
      setStatusNotice({
        ok: true,
        message: editingPhotoId
          ? `Updated dashboard screenshot "${photoTitle}".`
          : `Published dashboard screenshot "${photoTitle}".`,
      });
      resetPhotoForm();
    } catch (error) {
      setStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to save screenshot.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const resetTierForm = () => {
    setEditingTierId(null);
    setTierName('');
    setTierAudience('');
    setTierMonthlyPrice('2999');
    setTierEmailsPerMonth('500000');
    setTierContactsLimit('100,000 contacts');
    setTierDomainsLimit('15 domains');
    setTierSupportSla('Priority (< 1h)');
    setTierRecommended(false);
    setTierHighlightsText(
      '500,000 monthly emails\nAutomated domain warm-up\nCustom tracking domains'
    );
  };

  const handleSaveTier = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const highlights = tierHighlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const nextTiers = await savePricingTier(
        {
          id: editingTierId ?? undefined,
          name: tierName,
          audience: tierAudience,
          monthlyPrice: Number(tierMonthlyPrice),
          emailsPerMonth: Number(tierEmailsPerMonth),
          contactsLimit: tierContactsLimit,
          domainsLimit: tierDomainsLimit,
          supportSla: tierSupportSla,
          recommended: tierRecommended,
          highlights,
          sortOrder: editingTierId
            ? pricingTiers.find((t) => t.id === editingTierId)?.sortOrder ?? 0
            : pricingTiers.length,
        },
        pricingTiers
      );
      onTiersChange(nextTiers);
      setStatusNotice({
        ok: true,
        message: editingTierId
          ? `Updated pricing tier "${tierName}".`
          : `Added pricing tier "${tierName}" to live Pricing page.`,
      });
      resetTierForm();
    } catch (error) {
      setStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to save pricing tier.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProductName('');
    setProductCategory('Add-on');
    setProductPrice('1499');
    setProductBillingUnit('monthly');
    setProductSummary('');
    setProductFeaturesText(
      'Instant activation in console\nDedicated telemetry events'
    );
    setProductFeatured(false);
  };

  const handleSaveProduct = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const features = productFeaturesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const nextProducts = await saveCatalogProduct(
        {
          id: editingProductId ?? undefined,
          name: productName,
          category: productCategory,
          price: Number(productPrice),
          billingUnit: productBillingUnit,
          summary: productSummary,
          features,
          featured: productFeatured,
          sortOrder: editingProductId
            ? catalogProducts.find((p) => p.id === editingProductId)?.sortOrder ?? 0
            : catalogProducts.length,
        },
        catalogProducts
      );
      onProductsChange(nextProducts);
      setStatusNotice({
        ok: true,
        message: editingProductId
          ? `Updated product "${productName}".`
          : `Added product "${productName}" to storefront catalog.`,
      });
      resetProductForm();
    } catch (error) {
      setStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to save product.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const resetUserForm = () => {
    setEditingUserId(null);
    setUserDisplayName('');
    setUserUsername('');
    setUserEmail('');
    setUserRole('Editor');
    setUserPassword('');
    setShowUserPassword(false);
  };

  const loadUserIntoForm = (user: AdminUser) => {
    setEditingUserId(user.id);
    setUserDisplayName(user.displayName);
    setUserUsername(user.username);
    setUserEmail(user.email);
    setUserRole(user.role);
    setUserPassword('');
    setActiveTab('users');
    setStatusNotice(null);
  };

  const handleSaveUser = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const isEdit = Boolean(editingUserId);
      const res = await saveAdminUser(
        {
          id: editingUserId ?? undefined,
          displayName: userDisplayName,
          username: userUsername,
          email: userEmail,
          role: userRole,
          password: userPassword,
        },
        isEdit
      );
      setAdminUsers(res.users);
      if (res.updatedSelf) {
        onAuthChange(res.user);
      }
      setStatusNotice({
        ok: true,
        message: isEdit
          ? `Updated credentials for @${res.user.username} (${res.user.email}).`
          : `Added admin portal user @${res.user.username} (${res.user.email}).`,
      });
      resetUserForm();
    } catch (error) {
      setStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to save user.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  // --- Customer Outcomes (Testimonials) Handlers ---
  const resetReviewForm = () => {
    setEditingReviewId(null);
    setReviewAuthorName('');
    setReviewRole('');
    setReviewCompany('');
    setReviewRating(5);
    setReviewQuote('');
    setReviewAvatarUrl('');
    setReviewBeforeMetric('');
    setReviewAfterMetric('');
    setReviewTimeframe('');
  };

  const handleReviewAvatarChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setStatusNotice(null);
    setIsOptimizingAvatar(true);
    try {
      const optimized = await optimizeImageFileForFirestore(file, {
        maxWidth: 512,
        preserveAlpha: true,
      });
      setReviewAvatarUrl(optimized);
      setStatusNotice({
        ok: true,
        message: `Prepared customer photo "${file.name}" (${Math.round(optimized.length / 1024)} KB).`,
      });
    } catch (error) {
      setStatusNotice({
        ok: false,
        message:
          error instanceof Error ? error.message : 'Could not prepare customer photo.',
      });
    } finally {
      setIsOptimizingAvatar(false);
      event.target.value = '';
    }
  };

  const handleSaveReview = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const nextReviews = await saveTestimonial(
        {
          id: editingReviewId ?? undefined,
          authorName: reviewAuthorName,
          role: reviewRole,
          company: reviewCompany,
          rating: reviewRating,
          quote: reviewQuote,
          avatarUrl: reviewAvatarUrl,
          beforeMetric: reviewBeforeMetric,
          afterMetric: reviewAfterMetric,
          timeframe: reviewTimeframe,
          sortOrder: editingReviewId
            ? testimonials.find((t) => t.id === editingReviewId)?.sortOrder ?? 0
            : testimonials.length,
        },
        testimonials
      );
      onTestimonialsChange(nextReviews);
      setStatusNotice({
        ok: true,
        message: editingReviewId
          ? `Updated customer review from ${reviewAuthorName}.`
          : `Published customer review from ${reviewAuthorName} to Home page.`,
      });
      resetReviewForm();
    } catch (error) {
      setStatusNotice({
        ok: false,
        message:
          error instanceof Error ? error.message : 'Unable to save customer review.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  // --- Website Logo / Branding Handlers ---
  const handleBrandLogoFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setStatusNotice(null);
    setIsOptimizingLogo(true);
    try {
      const optimized = await optimizeImageFileForFirestore(file, {
        maxWidth: 800,
        preserveAlpha: true,
      });
      setBrandLogoUrl(optimized);
      setStatusNotice({
        ok: true,
        message: `Prepared website logo "${file.name}" (${Math.round(optimized.length / 1024)} KB). Click Save Website Logo to publish.`,
      });
    } catch (error) {
      setStatusNotice({
        ok: false,
        message:
          error instanceof Error ? error.message : 'Could not optimize selected logo.',
      });
    } finally {
      setIsOptimizingLogo(false);
      event.target.value = '';
    }
  };

  const handleSaveBranding = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const result = await saveSiteBranding({
        logoUrl: brandLogoUrl,
        brandAlt: brandAltText,
        logoShape: brandLogoShape,
        logoSize: brandLogoSize,
        showBrandName: brandShowName,
        brandName: brandNameText,
        brandTagline: brandTaglineText,
      });
      onBrandingChange(result.branding);
      setStatusNotice({
        ok: true,
        message: result.persistedToCloud
          ? 'Website logo, size, and brand name saved permanently to Cloud Firestore and local browser cache.'
          : 'Website logo saved to browser cache & server session. Connect Google Cloud Sync above to persist across server restarts and all devices.',
      });
    } catch (error) {
      setStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to update website logo.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleResetBranding = async () => {
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const result = await resetSiteBranding();
      const restored = result.branding;
      onBrandingChange(restored);
      setBrandLogoUrl(restored.logoUrl);
      setBrandAltText(restored.brandAlt);
      setBrandLogoShape(normalizeLogoShape(restored.logoShape));
      setBrandLogoSize(normalizeLogoSize(restored.logoSize));
      setBrandShowName(restored.showBrandName !== false);
      setBrandNameText(restored.brandName ?? 'GalaxyMail');
      setBrandTaglineText(restored.brandTagline ?? '');
      setStatusNotice({
        ok: true,
        message: result.persistedToCloud
          ? 'Restored default GalaxyMail website logo across Cloud Firestore and local cache.'
          : 'Restored default GalaxyMail logo locally.',
      });
    } catch (error) {
      setStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to reset logo.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const navGroups: {
    groupLabel: string;
    items: {
      id: AdminTab;
      label: string;
      countText?: string;
      icon: typeof ImagePlus;
      subtitle: string;
      publicRoute: RoutePath;
      publicLabel: string;
    }[];
  }[] = [
    {
      groupLabel: 'Storefront',
      items: [
        {
          id: 'photos',
          label: 'Dashboard Photos',
          countText: String(dashboardPhotos.length),
          icon: ImagePlus,
          subtitle: 'Manage product screenshots showcased on Home and /dashboard.',
          publicRoute: '/dashboard',
          publicLabel: 'View Dashboard',
        },
        {
          id: 'pricing',
          label: 'Pricing Tiers',
          countText: String(pricingTiers.length),
          icon: IndianRupee,
          subtitle: 'Configure monthly INR plans, quotas, and highlighted tiers on /pricing.',
          publicRoute: '/pricing',
          publicLabel: 'View Pricing',
        },
        {
          id: 'products',
          label: 'Products & Add-Ons',
          countText: String(catalogProducts.length),
          icon: Package,
          subtitle: 'Edit add-on modules and transactional options on the storefront.',
          publicRoute: '/pricing',
          publicLabel: 'View Catalog',
        },
        {
          id: 'testimonials',
          label: 'Customer Outcomes',
          countText: String(testimonials.length),
          icon: MessageSquareQuote,
          subtitle: 'Publish measurable deliverability reviews shown on the homepage.',
          publicRoute: '/',
          publicLabel: 'View Homepage',
        },
      ],
    },
    {
      groupLabel: 'Content & Inbox',
      items: [
        {
          id: 'enquiries',
          label: 'All Enquiries',
          countText: String(enquiries.length + careerEnquiries.length),
          icon: Inbox,
          subtitle:
            'Unified inbox for Plan Purchases & Sales, Technical Support, and Job/Internship applications (also routed to support@scriptgalaxy.in).',
          publicRoute: '/support',
          publicLabel: 'Open Support',
        },
        {
          id: 'blog',
          label: 'Blog Posts',
          countText: String(blogPosts.length),
          icon: FileText,
          subtitle: 'Author editorial guides, drafts, and article-level SEO metadata.',
          publicRoute: '/blog',
          publicLabel: 'Open Blog',
        },
        {
          id: 'careers',
          label: 'Careers & Jobs',
          countText: `${careerPostings.length}/${careerEnquiries.length}`,
          icon: Briefcase,
          subtitle: 'Edit Careers copy, open jobs & internships, and triage candidate applications.',
          publicRoute: '/careers',
          publicLabel: 'Open Careers',
        },
        {
          id: 'support',
          label: 'Support & Enquiries',
          countText: String(enquiries.length),
          icon: Headset,
          subtitle: 'Review support/sales enquiries and update hours, phones, and emails.',
          publicRoute: '/support',
          publicLabel: 'Open Support',
        },
      ],
    },
    {
      groupLabel: 'Search & Brand',
      items: [
        {
          id: 'seo',
          label: 'Site SEO & Indexing',
          icon: Globe,
          subtitle: 'Configure global Google Search meta, AdSense, ads.txt, and per-route SEO.',
          publicRoute: '/',
          publicLabel: 'View Homepage',
        },
        {
          id: 'seo-preview',
          label: 'SEO Preview',
          icon: Search,
          subtitle: 'Preview and refine how your homepage title and snippet render in Google.',
          publicRoute: '/',
          publicLabel: 'View Homepage',
        },
        {
          id: 'branding',
          label: 'Website Logo',
          icon: Palette,
          subtitle: 'Upload your site emblem, adjust size/shape, and set brand wordmark lockup.',
          publicRoute: '/',
          publicLabel: 'View Live Brand',
        },
      ],
    },
    {
      groupLabel: 'Access',
      items: [
        {
          id: 'users',
          label: 'Admin Users',
          countText: String(adminUsers.length || 1),
          icon: Users,
          subtitle: 'Manage portal administrator credentials, roles, and password resets.',
          publicRoute: '/dashboard',
          publicLabel: 'View Public Site',
        },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((group) =>
    group.items.map((item) => ({ ...item, groupLabel: group.groupLabel }))
  );
  const activeNavMeta =
    allNavItems.find((item) => item.id === activeTab) ?? allNavItems[0];
  const ActiveNavIcon = activeNavMeta.icon;

  if (!authReady || !currentUser) {
    return (
      <>
        <PageHeaderBand
          eyebrow="Protected Operations"
          title="GalaxyMail Admin Studio."
          subtitle="Sign in to manage dashboard screenshots, pricing tiers, careers, blog guides, SEO, and website branding."
        />

        <section className="gm-gloss-canvas py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {!authReady ? (
              <div className="gm-glass-card rounded-lg p-8 text-sm text-[#4A4D5A] dark:text-[#C5C8D8]">
                Checking administrator session...
              </div>
            ) : (
              <div className="gm-glass-card mx-auto max-w-lg rounded-xl p-6 sm:p-8">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#A59B22]/50 bg-[#0D111F] text-[#D6BA59]">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="font-display mt-4 text-2xl font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                  Admin Portal Sign-In
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#4A4D5A] dark:text-[#C5C8D8]">
                  Sign in with your username or email and password to manage dashboard
                  photos, pricing tiers, products, careers, and admin user accounts.
                </p>

                {/* Google Admin Cloud Sign-In */}
                <div className="mt-5 rounded-lg border border-[#E2DAC3] bg-[#FBF9F4] p-4">
                  <p className="text-xs font-semibold text-[#111528]">
                    Cloud Persistence Sign-In (Recommended)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#4A4D5A]">
                    Sign in with Google (<span className="font-mono">{DEMO_ADMIN_CREDENTIALS.email}</span>) so uploaded website logos and settings persist permanently in Cloud Firestore across restarts.
                  </p>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleGoogleCloudSignIn(false)}
                    className="gm-btn gm-gloss-btn-dark mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold tracking-wider uppercase disabled:opacity-60"
                  >
                    <Cloud className="h-4 w-4 text-[#D6BA59]" aria-hidden="true" />
                    <span>Sign in with Google Admin</span>
                  </button>
                </div>

                {/* Seeded Demo Credentials Banner */}
                <div className="mt-4 rounded-lg border border-[#DED6C1] bg-[#FFFBEF] p-4 text-xs dark:border-[#2F3550] dark:bg-[#161928]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#736A0E] uppercase dark:text-[#D4C84A]">
                      Seeded Demo Login Credentials
                    </span>
                    <button
                      type="button"
                      onClick={handleFillDemoCredentials}
                      className="inline-flex items-center gap-1 rounded-md border border-[#A59B22] bg-white px-2.5 py-1 font-semibold text-[#181C2E] transition-colors hover:bg-[#F3EDE0] dark:bg-[#1D2134] dark:text-[#D4C84A]"
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Fill Demo Credentials</span>
                    </button>
                  </div>
                  <p className="font-mono mt-2 text-[#4A4D5A] dark:text-[#C5C8D8]">
                    Username: <strong className="text-[#181C2E] dark:text-white">{DEMO_ADMIN_CREDENTIALS.username}</strong>{' '}
                    · Email: <strong className="text-[#181C2E] dark:text-white">{DEMO_ADMIN_CREDENTIALS.email}</strong>
                  </p>
                  <p className="font-mono mt-1 text-[#4A4D5A] dark:text-[#C5C8D8]">
                    Password: <strong className="text-[#181C2E] dark:text-white">{DEMO_ADMIN_CREDENTIALS.password}</strong>
                  </p>
                </div>

                {statusNotice && !statusNotice.ok && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
                  >
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{statusNotice.message}</span>
                  </div>
                )}

                <form onSubmit={handleCredentialSignIn} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="admin-login-identifier"
                      className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                    >
                      Username or Email
                    </label>
                    <input
                      id="admin-login-identifier"
                      type="text"
                      autoComplete="username"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="admin or sharspireanimesh@gmail.com"
                      className="mt-1 w-full rounded-md border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2.5 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-login-password"
                      className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                    >
                      Password
                    </label>
                    <div className="relative mt-1">
                      <input
                        id="admin-login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full rounded-md border border-[#DED6C1] bg-[#FFFBEF] py-2.5 pr-10 pl-3 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-[#646775] hover:text-[#181C2E] dark:text-[#A0A5B8] dark:hover:text-white"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="gm-btn gm-gloss-btn-dark inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-md px-5 py-3 text-xs font-semibold tracking-wider uppercase disabled:opacity-60 dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]"
                    >
                      <span>{isBusy ? 'Signing In...' : 'Sign In'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('/dashboard')}
                      className="gm-btn gm-gloss-btn-light inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-md px-4 py-3 text-xs font-semibold tracking-wider uppercase"
                    >
                      <span>Back to Public Dashboard</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </section>
      </>
    );
  }

  return (
    <div className="gm-gloss-canvas mx-auto min-h-[calc(100vh-4rem)] max-w-[1680px] lg:flex">
      {/* Left Navigation Sidebar (Desktop Sticky + Mobile Collapsible Drawer) */}
      <aside
        aria-label="Admin Studio navigation"
        className="w-full shrink-0 border-b border-[#E5DEC9] bg-gradient-to-b from-white to-[#F7F3EA] lg:sticky lg:top-16 lg:flex lg:h-[calc(100vh-4rem)] lg:w-[272px] lg:flex-col lg:justify-between lg:border-r lg:border-b-0 dark:border-[#242C47] dark:from-[#141B31] dark:to-[#0E1324]"
      >
        {/* Mobile & Tablet Active Section Toggle Bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0D111F] text-[#D6BA59]">
              <ActiveNavIcon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[#7D6924] dark:text-[#D6BA59]">
                {activeNavMeta.groupLabel}
              </p>
              <p className="truncate text-sm font-semibold text-[#111528] dark:text-[#F5F2EA]">
                {activeNavMeta.label}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-expanded={mobileNavOpen}
            aria-controls="admin-sidebar-nav-list"
            className="gm-btn inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-[#DED6C1] bg-[#FBF9F4] px-3.5 py-2 text-xs font-semibold text-[#111528] hover:border-[#9A7B22] dark:border-[#242C47] dark:bg-[#171D34] dark:text-[#F5F2EA]"
          >
            {mobileNavOpen ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Close</span>
              </>
            ) : (
              <>
                <Menu className="h-4 w-4" aria-hidden="true" />
                <span>Sections</span>
              </>
            )}
          </button>
        </div>

        {/* Grouped Navigation Items */}
        <div
          id="admin-sidebar-nav-list"
          className={`${
            mobileNavOpen ? 'block border-t border-[#EAE4D2]' : 'hidden'
          } flex-1 space-y-5 overflow-y-auto px-3 py-4 lg:block lg:border-t-0 lg:px-3.5 lg:py-5 dark:border-[#242C47]`}
        >
          {navGroups.map((group) => (
            <div key={group.groupLabel}>
              <p className="px-3 text-[11px] font-semibold tracking-wider text-[#7A7E8F] uppercase dark:text-[#8E96B0]">
                {group.groupLabel}
              </p>
              <nav
                role="tablist"
                aria-label={`${group.groupLabel} sections`}
                className="mt-1.5 space-y-0.5"
              >
                {group.items.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setStatusNotice(null);
                        setMobileNavOpen(false);
                      }}
                      className={`gm-btn flex min-h-[40px] w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] ${
                        active
                          ? 'gm-gloss-btn-dark font-semibold dark:bg-[#D6BA59] dark:text-[#0B0F1E]'
                          : 'font-medium text-[#343A4F] hover:bg-white/75 hover:text-[#111528] dark:text-[#C5C8D8] dark:hover:bg-[#19203A] dark:hover:text-white'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active
                              ? 'text-[#D6BA59] dark:text-[#0B0F1E]'
                              : 'text-[#73798F] dark:text-[#8E96B0]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{tab.label}</span>
                      </span>
                      {tab.countText !== undefined && (
                        <span
                          className={`font-mono shrink-0 text-[11px] tabular-nums ${
                            active
                              ? 'text-[#D6BA59] dark:text-[#0B0F1E]'
                              : 'text-[#6D7388] dark:text-[#8E96B0]'
                          }`}
                        >
                          {tab.countText}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Sidebar Account, Cloud Sync & Session Controls */}
        <div
          className={`${
            mobileNavOpen ? 'block' : 'hidden'
          } border-t border-[#E5DEC9] bg-[#FCFBF7] p-4 lg:block dark:border-[#242C47] dark:bg-[#0D1222]`}
        >
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-semibold text-[#111528] dark:text-[#F5F2EA]">
                {currentUser.displayName}
              </p>
              <span className="font-mono shrink-0 text-[11px] font-medium text-[#85691B] dark:text-[#D6BA59]">
                {currentUser.role}
              </span>
            </div>
            <p
              title={currentUser.email}
              className="mt-0.5 truncate text-[11px] text-[#5D6478] dark:text-[#98A2BE]"
            >
              @{currentUser.username} · {currentUser.email}
            </p>
          </div>

          <div className="mt-3 space-y-2">
            {hasCloudSync ? (
              <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50/80 px-2.5 py-2 text-[11px] font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300">
                <Cloud className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                <span className="truncate">Cloud Sync Active</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleGoogleCloudSignIn(true)}
                className="gm-btn flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-md border border-[#C8B268] bg-[#FAF4DE] px-3 py-1.5 text-xs font-semibold text-[#111528] hover:bg-[#F3E9C4] disabled:opacity-60"
              >
                <Cloud className="h-3.5 w-3.5 shrink-0 text-[#85691B]" aria-hidden="true" />
                <span className="truncate">Connect Cloud Sync</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  loadUserIntoForm(currentUser);
                  setMobileNavOpen(false);
                }}
                className="gm-btn inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border border-[#DED6C1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181C2E] hover:border-[#9A7B22] dark:border-[#242C47] dark:bg-[#171D34] dark:text-[#EAE6D7]"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#85691B] dark:text-[#D6BA59]" aria-hidden="true" />
                <span>Account</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="gm-btn inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border border-[#DED6C1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4D5366] hover:border-rose-300 hover:text-rose-700 dark:border-[#242C47] dark:bg-[#171D34] dark:text-[#B8C0D6]"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace Content Area */}
      <div className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        <div className="mx-auto max-w-[1280px] space-y-6">
          {/* Compact Workspace Section Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E5DEC9] pb-5 sm:flex-row sm:items-end dark:border-[#242C47]">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#7D6924] dark:text-[#D6BA59]">
                Admin Studio · {activeNavMeta.groupLabel}
              </p>
              <h1 className="font-display mt-1 [text-wrap:balance] text-2xl font-semibold tracking-tight text-[#111528] sm:text-[1.75rem] dark:text-[#F5F2EA]">
                {activeNavMeta.label}
              </h1>
              <p className="mt-1 text-sm text-[#4D5366] dark:text-[#B8C0D6]">
                {activeNavMeta.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={handleSyncDefaults}
                disabled={isBusy}
                className="gm-btn inline-flex min-h-[40px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-md border border-[#DED6C1] bg-white px-3.5 py-2 text-xs font-semibold text-[#181C2E] hover:border-[#9A7B22] disabled:opacity-60 dark:border-[#242C47] dark:bg-[#151B2E] dark:text-[#EAE6D7]"
              >
                <Database className="h-3.5 w-3.5 text-[#85691B] dark:text-[#D6BA59]" aria-hidden="true" />
                <span>Sync Default Data</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate(activeNavMeta.publicRoute)}
                className="gm-btn inline-flex min-h-[40px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-md border border-[#9A7B22] bg-[#0D111F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1C233D] dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E]"
              >
                <span>{activeNavMeta.publicLabel}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {statusNotice && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-xs font-medium ${
                statusNotice.ok
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{statusNotice.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStatusNotice(null)}
                    className="underline underline-offset-2"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* TAB 1: DASHBOARD PHOTOS */}
              {activeTab === 'photos' && (
                <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
                  <form
                    onSubmit={handleSavePhoto}
                    className="min-w-0 space-y-4 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-5 dark:border-[#2F3550] dark:bg-[#1D2134]"
                  >
                    <h2 className="font-display text-xl font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                      {editingPhotoId ? 'Edit Dashboard Screenshot' : 'Upload Dashboard Photo'}
                    </h2>

                    <div>
                      <label
                        htmlFor="admin-photo-file"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Upload Screenshot Image (PNG, JPG, WebP)
                      </label>
                      <label
                        htmlFor="admin-photo-file"
                        className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-dashed border-[#A59B22] bg-[#FFFBEF] px-4 py-4 text-xs font-semibold text-[#181C2E] transition-colors hover:bg-[#F3EDE0] dark:border-[#D4C84A]/60 dark:bg-[#161928] dark:text-[#F7F3E9] dark:hover:bg-[#23283F]"
                      >
                        <Upload className="h-4 w-4 text-[#736A0E] dark:text-[#D4C84A]" aria-hidden="true" />
                        <span>
                          {isOptimizingImage
                            ? 'Compressing screenshot...'
                            : 'Choose Image File From Computer'}
                        </span>
                      </label>
                      <input
                        id="admin-photo-file"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handlePhotoFileChange}
                        className="sr-only"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-photo-url"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Or Paste Image URL / Path
                      </label>
                      <input
                        id="admin-photo-url"
                        type="text"
                        value={photoImageUrl}
                        onChange={(e) => setPhotoImageUrl(e.target.value)}
                        placeholder="/assets/aistudio/image_1034b33e.png or https://..."
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    {photoImageUrl && (
                      <div className="overflow-hidden rounded-sm border border-[#E5DEC9] bg-[#FFFBEF] p-2 dark:border-[#2F3550] dark:bg-[#161928]">
                        <img
                          src={photoImageUrl}
                          alt="Dashboard screenshot preview"
                          referrerPolicy="no-referrer"
                          className="aspect-video w-full rounded-sm object-cover object-top"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="admin-photo-title"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Screenshot Title
                        </label>
                        <input
                          id="admin-photo-title"
                          type="text"
                          value={photoTitle}
                          onChange={(e) => setPhotoTitle(e.target.value)}
                          placeholder="Live Delivery Overview"
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-photo-category"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Module Category
                        </label>
                        <select
                          id="admin-photo-category"
                          value={photoCategory}
                          onChange={(e) =>
                            setPhotoCategory(e.target.value as DashboardPhotoCategory)
                          }
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        >
                          <option value="Overview">Overview</option>
                          <option value="Campaigns">Campaigns</option>
                          <option value="Deliverability">Deliverability</option>
                          <option value="SMTP">SMTP</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-photo-caption"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Caption
                      </label>
                      <textarea
                        id="admin-photo-caption"
                        rows={2}
                        value={photoCaption}
                        onChange={(e) => setPhotoCaption(e.target.value)}
                        placeholder="Describe what this dashboard screen highlights..."
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] p-3 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs font-medium text-[#181C2E] dark:text-[#EAE6D7]">
                      <input
                        type="checkbox"
                        checked={photoIsFeatured}
                        onChange={(e) => setPhotoIsFeatured(e.target.checked)}
                        className="h-4 w-4 accent-[#A59B22]"
                      />
                      <span>Set as Featured Banner on Dashboard page</span>
                    </label>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={isBusy || isOptimizingImage}
                        className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-4 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60 dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]"
                      >
                        {editingPhotoId ? 'Save Screenshot Changes' : 'Publish Screenshot'}
                      </button>
                      {editingPhotoId && (
                        <button
                          type="button"
                          onClick={resetPhotoForm}
                          className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#DED6C1] px-4 py-2.5 text-xs font-semibold text-[#4A4D5A] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#C5C8D8]"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>

                  {/* Photo List */}
                  <div className="min-w-0 space-y-4 xl:col-span-7">
                    <h3 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                      Live Dashboard Gallery
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {dashboardPhotos.map((photo) => (
                        <article
                          key={photo.id}
                          className="flex flex-col justify-between overflow-hidden rounded-md border border-[#E2DAC3] bg-white dark:border-[#2F3550] dark:bg-[#1D2134]"
                        >
                          <div>
                            <div className="relative aspect-video bg-[#161928]">
                              <img
                                src={photo.imageUrl}
                                alt={photo.title}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover object-top"
                              />
                              {photo.isFeatured && (
                                <span className="absolute top-2 left-2 rounded-sm border border-[#D4C84A] bg-[#161928]/90 px-2 py-0.5 text-[11px] font-semibold text-[#D4C84A]">
                                  Featured
                                </span>
                              )}
                            </div>
                            <div className="p-4">
                              <p className="font-mono text-[11px] font-semibold text-[#736A0E] uppercase dark:text-[#D4C84A]">
                                {photo.category}
                              </p>
                              <h4 className="font-display mt-1 text-base font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                                {photo.title}
                              </h4>
                              <p className="mt-1 line-clamp-2 text-xs text-[#4A4D5A] dark:text-[#C5C8D8]">
                                {photo.caption || 'No caption provided.'}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DEC9] px-4 py-2.5 dark:border-[#2C314A]">
                            {!photo.isFeatured ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void setFeaturedDashboardPhoto(photo.id).then(onPhotosChange)
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#736A0E] hover:underline dark:text-[#D4C84A]"
                              >
                                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Set Featured</span>
                              </button>
                            ) : (
                              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                Active Banner
                              </span>
                            )}

                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPhotoId(photo.id);
                                  setPhotoTitle(photo.title);
                                  setPhotoCategory(photo.category);
                                  setPhotoCaption(photo.caption);
                                  setPhotoImageUrl(photo.imageUrl);
                                  setPhotoIsFeatured(photo.isFeatured);
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#181C2E] hover:underline dark:text-[#EAE6D7]"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  void deleteDashboardPhoto(photo.id).then((next) => {
                                    onPhotosChange(next);
                                    setStatusNotice({
                                      ok: true,
                                      message: `Removed "${photo.title}" from Dashboard Gallery.`,
                                    });
                                  });
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline dark:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PRICING TIERS */}
              {activeTab === 'pricing' && (
                <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
                  <form
                    onSubmit={handleSaveTier}
                    className="min-w-0 space-y-4 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-5 dark:border-[#2F3550] dark:bg-[#1D2134]"
                  >
                    <h2 className="font-display text-xl font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                      {editingTierId ? 'Edit Pricing Tier' : 'Add Pricing Tier'}
                    </h2>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="admin-tier-name"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Plan Name
                        </label>
                        <input
                          id="admin-tier-name"
                          type="text"
                          value={tierName}
                          onChange={(e) => setTierName(e.target.value)}
                          placeholder="Enterprise"
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="admin-tier-price"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Monthly Price (INR ₹)
                        </label>
                        <input
                          id="admin-tier-price"
                          type="number"
                          min="0"
                          step="1"
                          value={tierMonthlyPrice}
                          onChange={(e) => setTierMonthlyPrice(e.target.value)}
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-tier-audience"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Target Audience
                      </label>
                      <input
                        id="admin-tier-audience"
                        type="text"
                        value={tierAudience}
                        onChange={(e) => setTierAudience(e.target.value)}
                        placeholder="High-throughput SaaS & platforms"
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="admin-tier-emails"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Monthly Emails
                        </label>
                        <input
                          id="admin-tier-emails"
                          type="number"
                          min="100"
                          step="1000"
                          value={tierEmailsPerMonth}
                          onChange={(e) => setTierEmailsPerMonth(e.target.value)}
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="admin-tier-contacts"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Contacts Limit
                        </label>
                        <input
                          id="admin-tier-contacts"
                          type="text"
                          value={tierContactsLimit}
                          onChange={(e) => setTierContactsLimit(e.target.value)}
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="admin-tier-domains"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Domains Limit
                        </label>
                        <input
                          id="admin-tier-domains"
                          type="text"
                          value={tierDomainsLimit}
                          onChange={(e) => setTierDomainsLimit(e.target.value)}
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="admin-tier-sla"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Support SLA
                        </label>
                        <input
                          id="admin-tier-sla"
                          type="text"
                          value={tierSupportSla}
                          onChange={(e) => setTierSupportSla(e.target.value)}
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-tier-highlights"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Included Highlights (one per line)
                      </label>
                      <textarea
                        id="admin-tier-highlights"
                        rows={4}
                        value={tierHighlightsText}
                        onChange={(e) => setTierHighlightsText(e.target.value)}
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] p-3 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs font-medium text-[#181C2E] dark:text-[#EAE6D7]">
                      <input
                        type="checkbox"
                        checked={tierRecommended}
                        onChange={(e) => setTierRecommended(e.target.checked)}
                        className="h-4 w-4 accent-[#A59B22]"
                      />
                      <span>Highlight as Most Popular</span>
                    </label>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-4 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60 dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]"
                      >
                        {editingTierId ? 'Update Pricing Tier' : 'Add Pricing Tier'}
                      </button>
                      {editingTierId && (
                        <button
                          type="button"
                          onClick={resetTierForm}
                          className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#DED6C1] px-4 py-2.5 text-xs font-semibold text-[#4A4D5A] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#C5C8D8]"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>

                  {/* Pricing List */}
                  <div className="min-w-0 space-y-4 xl:col-span-7">
                    <h3 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                      Live Pricing Tiers
                    </h3>
                    <div className="space-y-3">
                      {pricingTiers.map((tier) => (
                        <div
                          key={tier.id}
                          className="flex flex-col justify-between gap-4 rounded-md border border-[#E2DAC3] bg-white p-5 sm:flex-row sm:items-center dark:border-[#2F3550] dark:bg-[#1D2134]"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                                {tier.name}
                              </h4>
                              {tier.recommended && (
                                <span className="rounded-sm bg-[#161928] px-2 py-0.5 text-[11px] font-semibold text-[#D4C84A]">
                                  Popular
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-[#4A4D5A] dark:text-[#C5C8D8]">
                              {tier.audience}
                            </p>
                            <p className="font-mono mt-2 text-sm font-semibold text-[#736A0E] dark:text-[#D4C84A]">
                              ₹{formatInrAmount(tier.monthlyPrice)}/mo · {formatCompactNumber(tier.emailsPerMonth)}{' '}
                              emails · {tier.domainsLimit}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTierId(tier.id);
                                setTierName(tier.name);
                                setTierAudience(tier.audience);
                                setTierMonthlyPrice(String(tier.monthlyPrice));
                                setTierEmailsPerMonth(String(tier.emailsPerMonth));
                                setTierContactsLimit(tier.contactsLimit);
                                setTierDomainsLimit(tier.domainsLimit);
                                setTierSupportSla(tier.supportSla);
                                setTierRecommended(Boolean(tier.recommended));
                                setTierHighlightsText(tier.highlights.join('\n'));
                              }}
                              className="inline-flex items-center gap-1 rounded-sm border border-[#DED6C1] px-3 py-1.5 text-xs font-medium text-[#181C2E] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#EAE6D7] dark:hover:bg-[#262B42]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void deletePricingTier(tier.id).then((next) => {
                                  onTiersChange(next);
                                  setStatusNotice({
                                    ok: true,
                                    message: `Removed pricing tier "${tier.name}".`,
                                  });
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-sm border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CATALOG PRODUCTS */}
              {activeTab === 'products' && (
                <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
                  <form
                    onSubmit={handleSaveProduct}
                    className="min-w-0 space-y-4 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-5 dark:border-[#2F3550] dark:bg-[#1D2134]"
                  >
                    <h2 className="font-display text-xl font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                      {editingProductId ? 'Edit Product / Add-On' : 'Add Catalog Product'}
                    </h2>

                    <div>
                      <label
                        htmlFor="admin-product-name"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Product Name
                      </label>
                      <input
                        id="admin-product-name"
                        type="text"
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        placeholder="Additional Dedicated IPv4 + rDNS"
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="admin-product-category"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Category
                        </label>
                        <select
                          id="admin-product-category"
                          value={productCategory}
                          onChange={(e) =>
                            setProductCategory(e.target.value as ProductCategory)
                          }
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        >
                          <option value="Core Module">Core Module</option>
                          <option value="Add-on">Add-on</option>
                          <option value="Infrastructure">Infrastructure</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="admin-product-price"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Price (INR ₹)
                        </label>
                        <input
                          id="admin-product-price"
                          type="number"
                          min="0"
                          step="1"
                          value={productPrice}
                          onChange={(e) => setProductPrice(e.target.value)}
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-product-unit"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Billing Unit
                        </label>
                        <select
                          id="admin-product-unit"
                          value={productBillingUnit}
                          onChange={(e) =>
                            setProductBillingUnit(e.target.value as ProductBillingUnit)
                          }
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        >
                          <option value="monthly">/ month</option>
                          <option value="one-time">one-time</option>
                          <option value="per-10k">/ 10k checks</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-product-summary"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Summary
                      </label>
                      <textarea
                        id="admin-product-summary"
                        rows={2}
                        value={productSummary}
                        onChange={(e) => setProductSummary(e.target.value)}
                        placeholder="Describe what this module or add-on includes..."
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] p-3 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-product-features"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Capabilities (one per line)
                      </label>
                      <textarea
                        id="admin-product-features"
                        rows={3}
                        value={productFeaturesText}
                        onChange={(e) => setProductFeaturesText(e.target.value)}
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] p-3 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs font-medium text-[#181C2E] dark:text-[#EAE6D7]">
                      <input
                        type="checkbox"
                        checked={productFeatured}
                        onChange={(e) => setProductFeatured(e.target.checked)}
                        className="h-4 w-4 accent-[#A59B22]"
                      />
                      <span>Feature this product card</span>
                    </label>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-4 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60 dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]"
                      >
                        {editingProductId ? 'Update Product' : 'Add Product'}
                      </button>
                      {editingProductId && (
                        <button
                          type="button"
                          onClick={resetProductForm}
                          className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#DED6C1] px-4 py-2.5 text-xs font-semibold text-[#4A4D5A] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#C5C8D8]"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>

                  {/* Product List */}
                  <div className="min-w-0 space-y-4 xl:col-span-7">
                    <h3 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                      Live Products &amp; Add-Ons
                    </h3>
                    <div className="space-y-3">
                      {catalogProducts.map((product) => (
                        <div
                          key={product.id}
                          className="flex flex-col justify-between gap-4 rounded-md border border-[#E2DAC3] bg-white p-5 sm:flex-row sm:items-center dark:border-[#2F3550] dark:bg-[#1D2134]"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] font-semibold text-[#736A0E] uppercase dark:text-[#D4C84A]">
                                {product.category}
                              </span>
                              {product.featured && (
                                <span className="rounded-sm bg-[#161928] px-2 py-0.5 text-[11px] font-semibold text-[#D4C84A]">
                                  Featured
                                </span>
                              )}
                            </div>
                            <h4 className="font-display mt-1 text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                              {product.name}
                            </h4>
                            <p className="mt-1 text-xs text-[#4A4D5A] dark:text-[#C5C8D8]">
                              {product.summary}
                            </p>
                            <p className="font-mono mt-2 text-sm font-semibold text-[#181C2E] dark:text-[#D4C84A]">
                              ₹{formatInrAmount(product.price)} {formatProductBillingLabel(product.billingUnit)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProductId(product.id);
                                setProductName(product.name);
                                setProductCategory(product.category);
                                setProductPrice(String(product.price));
                                setProductBillingUnit(product.billingUnit);
                                setProductSummary(product.summary);
                                setProductFeaturesText(product.features.join('\n'));
                                setProductFeatured(product.featured);
                              }}
                              className="inline-flex items-center gap-1 rounded-sm border border-[#DED6C1] px-3 py-1.5 text-xs font-medium text-[#181C2E] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#EAE6D7] dark:hover:bg-[#262B42]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void deleteCatalogProduct(product.id).then((next) => {
                                  onProductsChange(next);
                                  setStatusNotice({
                                    ok: true,
                                    message: `Removed product "${product.name}".`,
                                  });
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-sm border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: CUSTOMER OUTCOMES / TESTIMONIALS */}
              {activeTab === 'testimonials' && (
                <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
                  <form
                    onSubmit={handleSaveReview}
                    className="min-w-0 space-y-4 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-5 dark:border-[#2F3550] dark:bg-[#1D2134]"
                  >
                    <h2 className="font-display text-xl font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                      {editingReviewId ? 'Edit Customer Review' : 'Add Customer Outcome Review'}
                    </h2>

                    {/* Customer Photo Upload & Preview */}
                    <div>
                      <label
                        htmlFor="admin-review-avatar-file"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Customer Image / Headshot (PNG, JPG, WebP)
                      </label>
                      <div className="mt-1.5 flex items-center gap-3">
                        {reviewAvatarUrl ? (
                          <img
                            src={reviewAvatarUrl}
                            alt={reviewAuthorName || 'Customer preview'}
                            referrerPolicy="no-referrer"
                            className="h-12 w-12 shrink-0 rounded-full border border-[#DED6C1] object-cover dark:border-[#2F3550]"
                          />
                        ) : (
                          <span className="font-display inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#A59B22]/40 bg-[#161928] text-xs font-semibold text-[#D4C84A]">
                            {getAuthorInitials(reviewAuthorName)}
                          </span>
                        )}
                        <label
                          htmlFor="admin-review-avatar-file"
                          className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-sm border border-dashed border-[#A59B22] bg-[#FFFBEF] px-3 py-2.5 text-xs font-semibold text-[#181C2E] transition-colors hover:bg-[#F3EDE0] dark:border-[#D4C84A]/60 dark:bg-[#161928] dark:text-[#F7F3E9] dark:hover:bg-[#23283F]"
                        >
                          <Upload
                            className="h-3.5 w-3.5 text-[#736A0E] dark:text-[#D4C84A]"
                            aria-hidden="true"
                          />
                          <span>
                            {isOptimizingAvatar ? 'Preparing photo...' : 'Upload Customer Photo'}
                          </span>
                        </label>
                        {reviewAvatarUrl && (
                          <button
                            type="button"
                            onClick={() => setReviewAvatarUrl('')}
                            className="rounded-sm border border-[#DED6C1] px-2.5 py-2 text-xs font-medium text-[#4A4D5A] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#C5C8D8]"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <input
                        id="admin-review-avatar-file"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleReviewAvatarChange}
                        className="sr-only"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-review-avatar-url"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Or Paste Customer Image URL
                      </label>
                      <input
                        id="admin-review-avatar-url"
                        type="text"
                        value={reviewAvatarUrl}
                        onChange={(e) => setReviewAvatarUrl(e.target.value)}
                        placeholder="https://example.com/customer-photo.jpg"
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="admin-review-name"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Customer Name
                        </label>
                        <input
                          id="admin-review-name"
                          type="text"
                          value={reviewAuthorName}
                          onChange={(e) => setReviewAuthorName(e.target.value)}
                          placeholder="Priya Nair"
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-review-role"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Position / Role
                        </label>
                        <input
                          id="admin-review-role"
                          type="text"
                          value={reviewRole}
                          onChange={(e) => setReviewRole(e.target.value)}
                          placeholder="VP of Marketing"
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="admin-review-company"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Company
                        </label>
                        <input
                          id="admin-review-company"
                          type="text"
                          value={reviewCompany}
                          onChange={(e) => setReviewCompany(e.target.value)}
                          placeholder="Northstar Cloud"
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
                          Star Rating ({reviewRating} / 5)
                        </span>
                        <div
                          role="radiogroup"
                          aria-label="Customer star rating"
                          className="mt-1.5 flex items-center gap-1.5 rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-1.5 dark:border-[#2F3550] dark:bg-[#161928]"
                        >
                          {[1, 2, 3, 4, 5].map((value) => {
                            const selected = value <= reviewRating;
                            return (
                              <button
                                key={value}
                                type="button"
                                role="radio"
                                aria-checked={reviewRating === value}
                                aria-label={`Rate ${value} star${value > 1 ? 's' : ''}`}
                                onClick={() => setReviewRating(value)}
                                className="p-0.5 transition-transform hover:scale-110"
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    selected
                                      ? 'fill-[#A59B22] text-[#A59B22] dark:fill-[#D4C84A] dark:text-[#D4C84A]'
                                      : 'text-[#DED6C1] dark:text-[#2F3550]'
                                  }`}
                                  aria-hidden="true"
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-review-quote"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Customer Review Quote
                      </label>
                      <textarea
                        id="admin-review-quote"
                        rows={3}
                        value={reviewQuote}
                        onChange={(e) => setReviewQuote(e.target.value)}
                        placeholder="Share what improved after switching to GalaxyMail..."
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] p-3 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="admin-review-before"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Before Metric
                        </label>
                        <input
                          id="admin-review-before"
                          type="text"
                          value={reviewBeforeMetric}
                          onChange={(e) => setReviewBeforeMetric(e.target.value)}
                          placeholder="82% inbox"
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="admin-review-after"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          After Metric
                        </label>
                        <input
                          id="admin-review-after"
                          type="text"
                          value={reviewAfterMetric}
                          onChange={(e) => setReviewAfterMetric(e.target.value)}
                          placeholder="99.3% inbox"
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="admin-review-timeframe"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Timeframe
                        </label>
                        <input
                          id="admin-review-timeframe"
                          type="text"
                          value={reviewTimeframe}
                          onChange={(e) => setReviewTimeframe(e.target.value)}
                          placeholder="30 days"
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-2.5 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={isBusy || isOptimizingAvatar}
                        className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-4 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60 dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]"
                      >
                        {editingReviewId ? 'Update Review' : 'Publish Review'}
                      </button>
                      {editingReviewId && (
                        <button
                          type="button"
                          onClick={resetReviewForm}
                          className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#DED6C1] px-4 py-2.5 text-xs font-semibold text-[#4A4D5A] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#C5C8D8]"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>

                  {/* Customer Outcomes List */}
                  <div className="min-w-0 space-y-4 xl:col-span-7">
                    <h3 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                      Live Customer Outcomes
                    </h3>
                    <div className="space-y-3">
                      {testimonials.map((review) => (
                        <div
                          key={review.id}
                          className="flex flex-col justify-between gap-4 rounded-md border border-[#E2DAC3] bg-white p-5 sm:flex-row sm:items-start dark:border-[#2F3550] dark:bg-[#1D2134]"
                        >
                          <div className="flex min-w-0 items-start gap-3.5">
                            {review.avatarUrl ? (
                              <img
                                src={review.avatarUrl}
                                alt={review.authorName}
                                referrerPolicy="no-referrer"
                                className="h-11 w-11 shrink-0 rounded-full border border-[#DED6C1] object-cover dark:border-[#2F3550]"
                              />
                            ) : (
                              <span className="font-display inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#A59B22]/40 bg-[#161928] text-xs font-semibold text-[#D4C84A]">
                                {getAuthorInitials(review.authorName)}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="inline-flex items-center gap-0.5">
                                  {[1, 2, 3, 4, 5].map((idx) => (
                                    <Star
                                      key={idx}
                                      className={`h-3.5 w-3.5 ${
                                        idx <= (review.rating || 5)
                                          ? 'fill-[#A59B22] text-[#A59B22] dark:fill-[#D4C84A] dark:text-[#D4C84A]'
                                          : 'text-[#DED6C1] dark:text-[#2F3550]'
                                      }`}
                                      aria-hidden="true"
                                    />
                                  ))}
                                </div>
                                {review.beforeMetric && review.afterMetric && (
                                  <span className="font-mono text-[11px] text-[#646775] dark:text-[#A0A5B8]">
                                    {review.beforeMetric} -&gt; {review.afterMetric}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1.5 text-xs leading-relaxed text-[#3B3E4B] dark:text-[#D5D8E4]">
                                "{review.quote}"
                              </p>
                              <p className="mt-2 text-xs font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                                {review.authorName}{' '}
                                <span className="font-normal text-[#646775] dark:text-[#A0A5B8]">
                                  · {review.role} · {review.company}
                                  {review.timeframe ? ` · ${review.timeframe}` : ''}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingReviewId(review.id);
                                setReviewAuthorName(review.authorName);
                                setReviewRole(review.role);
                                setReviewCompany(review.company);
                                setReviewRating(review.rating || 5);
                                setReviewQuote(review.quote);
                                setReviewAvatarUrl(review.avatarUrl || '');
                                setReviewBeforeMetric(review.beforeMetric || '');
                                setReviewAfterMetric(review.afterMetric || '');
                                setReviewTimeframe(review.timeframe || '');
                              }}
                              className="inline-flex items-center gap-1 rounded-sm border border-[#DED6C1] px-3 py-1.5 text-xs font-medium text-[#181C2E] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#EAE6D7] dark:hover:bg-[#262B42]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void deleteTestimonial(review.id)
                                  .then((next) => {
                                    onTestimonialsChange(next);
                                    if (editingReviewId === review.id) {
                                      resetReviewForm();
                                    }
                                    setStatusNotice({
                                      ok: true,
                                      message: `Deleted review from ${review.authorName}.`,
                                    });
                                  })
                                  .catch((err) =>
                                    setStatusNotice({
                                      ok: false,
                                      message:
                                        err instanceof Error
                                          ? err.message
                                          : 'Failed to delete customer review.',
                                    })
                                  );
                              }}
                              className="inline-flex items-center gap-1 rounded-sm border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4.5: UNIFIED ALL ENQUIRIES INBOX */}
              {activeTab === 'enquiries' && (
                <AdminAllEnquiriesTab
                  supportEnquiries={enquiries}
                  careerEnquiries={careerEnquiries}
                  onSupportEnquiriesChange={onEnquiriesChange}
                  onCareerEnquiriesChange={onCareerEnquiriesChange}
                  onRefreshEnquiries={handleRefreshAllEnquiries}
                  isBusy={isBusy}
                  onSetBusy={setIsBusy}
                  onStatusNotice={setStatusNotice}
                />
              )}

              {/* TAB 5: BLOG POSTS & PER-POST SEO */}
              {activeTab === 'blog' && (
                <AdminBlogTab
                  blogPosts={blogPosts}
                  seoSettings={seoSettings}
                  isBusy={isBusy}
                  onSetBusy={setIsBusy}
                  onStatusNotice={setStatusNotice}
                  onBlogPostsChange={onBlogPostsChange}
                  onNavigate={onNavigate}
                />
              )}

              {/* TAB 6: GLOBAL & PER-PAGE GOOGLE SEO */}
              {activeTab === 'seo' && (
                <AdminSeoTab
                  seoSettings={seoSettings}
                  branding={branding}
                  publishedPostCount={
                    blogPosts.filter((p) => p.status === 'published' && !p.seo.noIndex)
                      .length
                  }
                  isBusy={isBusy}
                  onSetBusy={setIsBusy}
                  onStatusNotice={setStatusNotice}
                  onSeoSettingsChange={onSeoSettingsChange}
                />
              )}

              {/* TAB 7: GOOGLE SERP HOMEPAGE SEO PREVIEW */}
              {activeTab === 'seo-preview' && (
                <GoogleSeoPreviewSection
                  seoSettings={seoSettings}
                  branding={branding}
                  routeKey="/"
                  allowInlineHomepageEdit
                  isBusy={isBusy}
                  onSetBusy={setIsBusy}
                  onStatusNotice={setStatusNotice}
                  onSeoSettingsChange={onSeoSettingsChange}
                  onOpenFullSeoTab={() => {
                    setActiveTab('seo');
                    setStatusNotice(null);
                  }}
                />
              )}

              {/* TAB 8: SUPPORT SETTINGS & ENQUIRIES */}
              {activeTab === 'support' && (
                <AdminSupportTab
                  supportSettings={supportSettings}
                  enquiries={enquiries}
                  hasCloudSync={hasCloudSync}
                  adminEmailHint={DEMO_ADMIN_CREDENTIALS.email}
                  isBusy={isBusy}
                  onSetBusy={setIsBusy}
                  onStatusNotice={setStatusNotice}
                  onSupportSettingsChange={onSupportSettingsChange}
                  onEnquiriesChange={onEnquiriesChange}
                  onConnectCloudSync={() => void handleGoogleCloudSignIn(false)}
                />
              )}

              {/* TAB 8.5: CAREERS, INTERNSHIPS & APPLICATIONS */}
              {activeTab === 'careers' && (
                <AdminCareersTab
                  careerSettings={careerSettings}
                  onCareerSettingsChange={onCareerSettingsChange}
                  careerPostings={careerPostings}
                  onCareerPostingsChange={onCareerPostingsChange}
                  careerEnquiries={careerEnquiries}
                  onCareerEnquiriesChange={onCareerEnquiriesChange}
                  onRefreshEnquiries={handleRefreshAllEnquiries}
                />
              )}

              {/* TAB 9: WEBSITE LOGO / BRANDING */}
              {activeTab === 'branding' && (() => {
                const previewBranding: SiteBranding = {
                  logoUrl: brandLogoUrl,
                  brandAlt: brandAltText,
                  logoShape: brandLogoShape,
                  logoSize: brandLogoSize,
                  showBrandName: brandShowName,
                  brandName: brandNameText,
                  brandTagline: brandTaglineText,
                };
                return (
                  <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
                    <form
                      onSubmit={handleSaveBranding}
                      className="min-w-0 space-y-5 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-6 dark:border-[#2F3550] dark:bg-[#1D2134]"
                    >
                      <h2 className="font-display text-xl font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                        Website Logo, Size &amp; Brand Name
                      </h2>
                      <p className="text-xs leading-relaxed text-[#4A4D5A] dark:text-[#C5C8D8]">
                        Upload your brand logo (PNG, WebP, JPG, or SVG), set logo size and
                        frame shape, and optionally display your Brand Name &amp; Tagline
                        beside the emblem across the navbar, admin header, and footer.
                      </p>

                      {hasCloudSync ? (
                        <div className="flex items-start gap-2.5 rounded-sm border border-emerald-300 bg-emerald-50 px-3.5 py-3 text-xs text-emerald-950">
                          <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                          <div>
                            <p className="font-semibold">
                              Cloud Firestore Persistence Active
                            </p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-800">
                              Connected as <span className="font-mono">{firebaseAdminUser?.email}</span>. Saved logos persist permanently across server restarts, browsers, and deployments.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#D6BA59] bg-[#FBF6E3] px-3.5 py-3 text-xs text-[#2B240A]">
                          <div className="flex min-w-[200px] flex-1 items-start gap-2">
                            <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-[#9A7B22]" aria-hidden="true" />
                            <div>
                              <p className="font-semibold text-[#111528]">
                                Local Persistence Only — Connect Cloud Sync
                              </p>
                              <p className="mt-0.5 text-[11px] leading-relaxed text-[#4A4D5A]">
                                Right now logos save to this browser cache and temporary container disk. Connect Google Admin (<span className="font-mono">{DEMO_ADMIN_CREDENTIALS.email}</span>) to store your logo permanently in Cloud Firestore.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleGoogleCloudSignIn(true)}
                            className="gm-btn inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-sm border border-[#9A7B22] bg-[#0D111F] px-3 py-2 text-[11px] font-semibold tracking-wider text-white uppercase hover:bg-[#1C233D] disabled:opacity-60"
                          >
                            <Cloud className="h-3.5 w-3.5 text-[#D6BA59]" aria-hidden="true" />
                            <span>Connect &amp; Sync Logo</span>
                          </button>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="admin-brand-logo-file"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Upload New Logo Image
                        </label>
                        <label
                          htmlFor="admin-brand-logo-file"
                          className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-dashed border-[#A59B22] bg-[#FFFBEF] px-4 py-4 text-xs font-semibold text-[#181C2E] transition-colors hover:bg-[#F3EDE0] dark:border-[#D4C84A]/60 dark:bg-[#161928] dark:text-[#F7F3E9] dark:hover:bg-[#23283F]"
                        >
                          <Upload
                            className="h-4 w-4 text-[#736A0E] dark:text-[#D4C84A]"
                            aria-hidden="true"
                          />
                          <span>
                            {isOptimizingLogo
                              ? 'Optimizing logo image...'
                              : 'Choose Logo File From Computer'}
                          </span>
                        </label>
                        <input
                          id="admin-brand-logo-file"
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={handleBrandLogoFileChange}
                          className="sr-only"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-brand-logo-url"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Or Paste Logo Image URL / Path
                        </label>
                        <input
                          id="admin-brand-logo-url"
                          type="text"
                          value={brandLogoUrl}
                          onChange={(e) => setBrandLogoUrl(e.target.value)}
                          placeholder="/assets/aistudio/image_4f7167ad.png or https://..."
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
                          Logo Size
                        </span>
                        <div
                          role="radiogroup"
                          aria-label="Website logo size"
                          className="mt-2 grid grid-cols-3 gap-2.5"
                        >
                          {LOGO_SIZE_OPTIONS.map((option) => {
                            const selected = brandLogoSize === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                onClick={() => setBrandLogoSize(option.id)}
                                className={`flex flex-col items-start rounded-md border p-3 text-left transition-colors ${
                                  selected
                                    ? 'border-[#9A7B22] bg-[#0D111F] text-white dark:border-[#D6BA59] dark:bg-[#232942]'
                                    : 'border-[#DED6C1] bg-[#FFFBEF] text-[#181C2E] hover:border-[#9A7B22] dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#EAE6D7]'
                                }`}
                              >
                                <p className="text-xs font-semibold leading-tight">
                                  {option.label}
                                </p>
                                <p
                                  className={`mt-1 text-[11px] leading-tight ${
                                    selected
                                      ? 'text-[#C5C8D8]'
                                      : 'text-[#646775] dark:text-[#98A2BE]'
                                  }`}
                                >
                                  {option.hint}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]">
                          Logo Frame Shape
                        </span>
                        <div
                          role="radiogroup"
                          aria-label="Website logo frame shape"
                          className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3"
                        >
                          {LOGO_SHAPE_OPTIONS.map((option) => {
                            const selected = brandLogoShape === option.id;
                            const iconShapeClass =
                              option.id === 'rectangle'
                                ? 'h-5 w-9 rounded-none'
                                : option.id === 'rounded'
                                ? 'h-5 w-9 rounded-md'
                                : option.id === 'pill'
                                ? 'h-5 w-9 rounded-full'
                                : option.id === 'square'
                                ? 'h-6 w-6 rounded-md'
                                : 'h-6 w-6 rounded-full';

                            return (
                              <button
                                key={option.id}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                onClick={() => setBrandLogoShape(option.id)}
                                className={`flex flex-col items-start gap-2 rounded-md border p-3 text-left transition-colors ${
                                  selected
                                    ? 'border-[#9A7B22] bg-[#0D111F] text-white dark:border-[#D6BA59] dark:bg-[#232942]'
                                    : 'border-[#DED6C1] bg-[#FFFBEF] text-[#181C2E] hover:border-[#9A7B22] dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#EAE6D7]'
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`inline-block border ${iconShapeClass} ${
                                    selected
                                      ? 'border-[#D6BA59] bg-[#D6BA59]/25'
                                      : 'border-[#9A7B22]/60 bg-[#0D111F]/10 dark:border-[#D6BA59]/50 dark:bg-white/10'
                                  }`}
                                />
                                <div>
                                  <p className="text-xs font-semibold leading-tight">
                                    {option.label}
                                  </p>
                                  <p
                                    className={`mt-0.5 text-[11px] leading-tight ${
                                      selected
                                        ? 'text-[#C5C8D8]'
                                        : 'text-[#646775] dark:text-[#98A2BE]'
                                    }`}
                                  >
                                    {option.hint}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Logo + Brand Name Lockup Section */}
                      <div className="space-y-3 rounded-md border border-[#E2DAC3] bg-[#FBF9F4] p-4 dark:border-[#2F3550] dark:bg-[#161928]">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                              Logo + Brand Name Lockup
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#646775] dark:text-[#98A2BE]">
                              Display your wordmark and optional tagline right beside the logo.
                            </p>
                          </div>
                        </div>

                        <label
                          htmlFor="admin-brand-show-name"
                          className="flex cursor-pointer items-center gap-2.5 rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs font-medium text-[#181C2E] dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
                        >
                          <input
                            id="admin-brand-show-name"
                            type="checkbox"
                            checked={brandShowName}
                            onChange={(e) => setBrandShowName(e.target.checked)}
                            className="h-4 w-4 rounded border-[#DED6C1] text-[#0D111F] focus:ring-[#9A7B22]"
                          />
                          <span>Show Brand Name beside Logo</span>
                        </label>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="admin-brand-name"
                              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                            >
                              Brand Name Text
                            </label>
                            <input
                              id="admin-brand-name"
                              type="text"
                              value={brandNameText}
                              onChange={(e) => setBrandNameText(e.target.value)}
                              disabled={!brandShowName}
                              maxLength={40}
                              placeholder="GalaxyMail"
                              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="admin-brand-tagline"
                              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                            >
                              Tagline (Optional)
                            </label>
                            <input
                              id="admin-brand-tagline"
                              type="text"
                              value={brandTaglineText}
                              onChange={(e) => setBrandTaglineText(e.target.value)}
                              disabled={!brandShowName}
                              maxLength={60}
                              placeholder="Email Marketing & Automation"
                              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="admin-brand-alt"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Brand Alt Text / Accessible Label
                        </label>
                        <input
                          id="admin-brand-alt"
                          type="text"
                          value={brandAltText}
                          onChange={(e) => setBrandAltText(e.target.value)}
                          placeholder="GalaxyMail — Email Marketing & Automation"
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2">
                        <button
                          type="submit"
                          disabled={isBusy || isOptimizingLogo}
                          className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-4 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60 dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]"
                        >
                          Save Website Logo
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleResetBranding()}
                          className="gm-btn inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-sm border border-[#DED6C1] px-4 py-2.5 text-xs font-semibold text-[#4A4D5A] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#C5C8D8]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reset Default Logo</span>
                        </button>
                      </div>
                    </form>

                    {/* Live Header & Footer Logo Preview */}
                    <div className="min-w-0 space-y-4 xl:col-span-6">
                      <h3 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                        Live Header &amp; Footer Preview ({LOGO_SHAPE_OPTIONS.find((o) => o.id === brandLogoShape)?.label} · {LOGO_SIZE_OPTIONS.find((o) => o.id === brandLogoSize)?.label})
                      </h3>

                      <div className="rounded-md border border-[#E2DAC3] bg-white p-5 dark:border-[#2F3550] dark:bg-[#1D2134]">
                        <p className="text-xs font-semibold tracking-wider text-[#736A0E] uppercase dark:text-[#D4C84A]">
                          Navbar Badge Preview
                        </p>
                        <div className="mt-3 flex min-h-[4.75rem] flex-wrap items-center justify-between gap-3 rounded-sm border border-[#E5DEC9] bg-[#FBF9F4] px-4 py-2">
                          <BrandLogoMark
                            branding={previewBranding}
                            variant="navbar"
                            forceSurface="light"
                          />
                          <span className="hidden text-xs font-medium text-[#4A4D5A] sm:inline">
                            Home · Features · Pricing · Careers · Blog
                          </span>
                        </div>

                        <p className="mt-6 text-xs font-semibold tracking-wider text-[#736A0E] uppercase dark:text-[#D4C84A]">
                          Footer Preview (Obsidian Navy)
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-sm bg-[#0D111F] px-5 py-5">
                          <BrandLogoMark
                            branding={previewBranding}
                            variant="footer"
                            forceSurface="dark"
                          />
                          <span className="break-all text-xs text-[#A0A5B8] sm:break-normal">
                            {supportSettings.emailIds[0]?.email || 'support@scriptgalaxy.in'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* TAB 6: ADMIN USERS & CREDENTIAL MANAGEMENT */}
              {activeTab === 'users' && (
                <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
                  <form
                    onSubmit={handleSaveUser}
                    className="min-w-0 space-y-4 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-5 dark:border-[#2F3550] dark:bg-[#1D2134]"
                  >
                    <div className="flex items-center gap-2">
                      <UserPlus
                        className="h-5 w-5 text-[#736A0E] dark:text-[#D4C84A]"
                        aria-hidden="true"
                      />
                      <h2 className="font-display text-xl font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                        {editingUserId
                          ? 'Edit User & Change Password'
                          : 'Add New Admin Portal User'}
                      </h2>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-user-display"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Display Name
                      </label>
                      <input
                        id="admin-user-display"
                        type="text"
                        value={userDisplayName}
                        onChange={(e) => setUserDisplayName(e.target.value)}
                        placeholder="Operations Manager"
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="admin-user-username"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Username
                        </label>
                        <input
                          id="admin-user-username"
                          type="text"
                          value={userUsername}
                          onChange={(e) => setUserUsername(e.target.value)}
                          placeholder="animesh_ops"
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="admin-user-role"
                          className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                        >
                          Role
                        </label>
                        <select
                          id="admin-user-role"
                          value={userRole}
                          onChange={(e) => setUserRole(e.target.value as AdminRole)}
                          className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        >
                          <option value="Owner">Owner</option>
                          <option value="Editor">Editor</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-user-email"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        Email ID
                      </label>
                      <input
                        id="admin-user-email"
                        type="email"
                        value={userEmail}
                        onChange={(e) => setUserEmail(e.target.value)}
                        placeholder="team@scriptgalaxy.in"
                        className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-user-password"
                        className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
                      >
                        {editingUserId
                          ? 'New Password (leave blank to keep current)'
                          : 'Password (min 6 characters)'}
                      </label>
                      <div className="relative mt-1">
                        <input
                          id="admin-user-password"
                          type={showUserPassword ? 'text' : 'password'}
                          value={userPassword}
                          onChange={(e) => setUserPassword(e.target.value)}
                          placeholder={
                            editingUserId
                              ? 'Enter new password to change'
                              : 'Create strong password'
                          }
                          className="w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] py-2 pr-10 pl-3 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowUserPassword((prev) => !prev)}
                          aria-label={
                            showUserPassword ? 'Hide password' : 'Show password'
                          }
                          className="absolute top-1/2 right-3 -translate-y-1/2 text-[#646775] hover:text-[#181C2E] dark:text-[#A0A5B8] dark:hover:text-white"
                        >
                          {showUserPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-4 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60 dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]"
                      >
                        {editingUserId ? 'Save User & Password' : 'Add Admin User'}
                      </button>
                      {editingUserId && (
                        <button
                          type="button"
                          onClick={resetUserForm}
                          className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#DED6C1] px-4 py-2.5 text-xs font-semibold text-[#4A4D5A] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#C5C8D8]"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>

                  {/* User Directory */}
                  <div className="min-w-0 space-y-4 xl:col-span-7">
                    <h3 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                      Admin Portal Accounts
                    </h3>
                    <div className="space-y-3">
                      {adminUsers.map((user) => {
                        const isSelf = user.id === currentUser.id;
                        return (
                          <div
                            key={user.id}
                            className="flex flex-col justify-between gap-4 rounded-md border border-[#E2DAC3] bg-white p-5 sm:flex-row sm:items-center dark:border-[#2F3550] dark:bg-[#1D2134]"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                                  {user.displayName}
                                </h4>
                                <span className="rounded-sm bg-[#161928] px-2 py-0.5 text-[11px] font-semibold text-[#D4C84A]">
                                  {user.role}
                                </span>
                                {isSelf && (
                                  <span className="rounded-sm border border-emerald-400/50 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                    Active Session
                                  </span>
                                )}
                              </div>
                              <p className="font-mono mt-1.5 text-xs text-[#4A4D5A] dark:text-[#C5C8D8]">
                                @{user.username} · {user.email}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                              <button
                                type="button"
                                onClick={() => loadUserIntoForm(user)}
                                className="inline-flex items-center gap-1 rounded-sm border border-[#DED6C1] px-3 py-1.5 text-xs font-medium text-[#181C2E] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#EAE6D7] dark:hover:bg-[#262B42]"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Edit / Password</span>
                              </button>
                              {!isSelf && adminUsers.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void deleteAdminUser(user.id)
                                      .then((nextUsers) => {
                                        setAdminUsers(nextUsers);
                                        if (editingUserId === user.id) {
                                          resetUserForm();
                                        }
                                        setStatusNotice({
                                          ok: true,
                                          message: `Removed user @${user.username}.`,
                                        });
                                      })
                                      .catch((err) =>
                                        setStatusNotice({
                                          ok: false,
                                          message:
                                            err instanceof Error
                                              ? err.message
                                              : 'Failed to remove user.',
                                        })
                                      );
                                  }}
                                  className="inline-flex items-center gap-1 rounded-sm border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
        </div>
      </div>
    </div>
  );
}
