import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  DEFAULT_CAREER_SETTINGS,
  DEFAULT_SITE_BRANDING,
  DEFAULT_SUPPORT_SETTINGS,
} from '../config/platformConfig';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isAuthorizedAdmin,
  OperationType,
} from '../lib/firebase';
import type {
  AdminUser,
  AdminUserInput,
  BlogPost,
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
  EnquiryDepartment,
  EnquiryStatus,
  PricingTier,
  SiteBranding,
  SiteSeoSettings,
  SupportEnquiry,
  SupportFormValues,
  SupportSettings,
  TestimonialItem,
} from '../types/galaxyMail';
import {
  BLUEPRINT_LIMITS,
  normalizeCareerSettings,
  normalizeLogoShape,
  normalizeLogoSize,
  normalizeSiteBranding,
  normalizeSupportSettings,
  parseFirestoreTimestamp,
  slugifyBlogTitle,
  sortCareerEnquiries,
  sortCareerPostings,
  sortSupportEnquiries,
  validateAdminUserInput,
  validateBlogPostInput,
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
  validateSupportSettingsInput,
  validateTestimonialInput,
} from '../utils/galaxyMailLogic';

const TOKEN_STORAGE_KEY = 'galaxymail-admin-token';
const BRANDING_CACHE_STORAGE_KEY = 'galaxymail-branding-cache';
const SUPPORT_CACHE_STORAGE_KEY = 'galaxymail-support-settings-cache';
const CAREER_CACHE_STORAGE_KEY = 'galaxymail-career-settings-cache';
const SITE_BRANDING_COLLECTION = 'siteSettings';
const SITE_BRANDING_DOC_ID = 'branding';
const SITE_BRANDING_PATH = 'siteSettings/branding';
const SITE_SUPPORT_DOC_ID = 'support';
const SITE_SUPPORT_PATH = 'siteSettings/support';
const SITE_CAREERS_DOC_ID = 'careers';
const SITE_CAREERS_PATH = 'siteSettings/careers';
const SUPPORT_ENQUIRIES_COLLECTION = 'supportEnquiries';
const CAREER_POSTINGS_COLLECTION = 'careerPostings';
const CAREER_ENQUIRIES_COLLECTION = 'careerEnquiries';
const MAX_CANVAS_WIDTH = 1600;
const TARGET_IMAGE_DATA_URL_MAX = 355000;

export interface SupportSettingsSaveResult {
  supportSettings: SupportSettings;
  persistedToCloud: boolean;
}

export interface CareerSettingsSaveResult {
  careerSettings: CareerSettings;
  persistedToCloud: boolean;
}

export interface BrandingSaveResult {
  branding: SiteBranding;
  persistedToCloud: boolean;
}

export function readCachedBranding(): SiteBranding | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(BRANDING_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SiteBranding> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const normalized = normalizeSiteBranding(parsed, DEFAULT_SITE_BRANDING);
    if (validateSiteBrandingInput(normalized)) return null;
    return normalized;
  } catch {
    return null;
  }
}

export function writeCachedBranding(branding: SiteBranding): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const normalized = normalizeSiteBranding(branding, DEFAULT_SITE_BRANDING);
    window.localStorage.setItem(
      BRANDING_CACHE_STORAGE_KEY,
      JSON.stringify(normalized)
    );
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function hasCloudAdminAuth(): boolean {
  return isAuthorizedAdmin(auth.currentUser);
}

export function subscribeToFirebaseAdminAuth(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleAdmin(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  if (!isAuthorizedAdmin(credential.user)) {
    const signedEmail = credential.user.email || 'unknown account';
    await signOut(auth).catch(() => undefined);
    throw new Error(
      `Signed in as ${signedEmail}, which is not authorized for Cloud Firestore admin writes (requires sharspireanimesh@gmail.com).`
    );
  }
  return credential.user;
}

export async function signOutGoogleAdmin(): Promise<void> {
  if (auth.currentUser) {
    await signOut(auth);
  }
}

export async function fetchSiteBrandingFromFirestore(): Promise<SiteBranding | null> {
  const docRef = doc(db, SITE_BRANDING_COLLECTION, SITE_BRANDING_DOC_ID);
  try {
    const snap = await getDocFromServer(docRef);
    if (!snap.exists()) return null;
    const normalized = normalizeSiteBranding(
      snap.data() as Partial<SiteBranding>,
      DEFAULT_SITE_BRANDING
    );
    if (validateSiteBrandingInput(normalized)) return null;
    writeCachedBranding(normalized);
    return normalized;
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('network')) {
      try {
        const cachedSnap = await getDoc(docRef);
        if (!cachedSnap.exists()) return null;
        const normalized = normalizeSiteBranding(
          cachedSnap.data() as Partial<SiteBranding>,
          DEFAULT_SITE_BRANDING
        );
        return validateSiteBrandingInput(normalized) ? null : normalized;
      } catch {
        return null;
      }
    }
    handleFirestoreError(error, OperationType.GET, SITE_BRANDING_PATH);
  }
}

export function subscribeToSiteBranding(
  onBranding: (branding: SiteBranding) => void
): () => void {
  const docRef = doc(db, SITE_BRANDING_COLLECTION, SITE_BRANDING_DOC_ID);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) return;
      const normalized = normalizeSiteBranding(
        snap.data() as Partial<SiteBranding>,
        DEFAULT_SITE_BRANDING
      );
      if (validateSiteBrandingInput(normalized)) return;
      writeCachedBranding(normalized);
      onBranding(normalized);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, SITE_BRANDING_PATH);
    }
  );
}

export async function saveBrandingToFirestore(
  input: SiteBranding
): Promise<SiteBranding> {
  if (!isAuthorizedAdmin(auth.currentUser)) {
    throw new Error(
      'Sign in with Google Admin (sharspireanimesh@gmail.com) to persist branding to Cloud Firestore.'
    );
  }
  const normalized = normalizeSiteBranding(input, DEFAULT_SITE_BRANDING);
  const validationError = validateSiteBrandingInput(normalized);
  if (validationError) {
    throw new Error(validationError);
  }

  const docRef = doc(db, SITE_BRANDING_COLLECTION, SITE_BRANDING_DOC_ID);
  try {
    await setDoc(docRef, {
      logoUrl: normalized.logoUrl,
      brandAlt: normalized.brandAlt,
      logoShape: normalizeLogoShape(normalized.logoShape),
      logoSize: normalizeLogoSize(normalized.logoSize),
      showBrandName: normalized.showBrandName !== false,
      brandName: normalized.brandName ?? '',
      brandTagline: normalized.brandTagline ?? '',
      updatedAt: serverTimestamp(),
    });
    writeCachedBranding(normalized);
    return normalized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SITE_BRANDING_PATH);
  }
}

function getStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & T;

  if (!response.ok) {
    throw new Error(payload.error || `Request failed with status ${response.status}.`);
  }
  return payload;
}

export async function fetchStorefrontData(): Promise<{
  branding: SiteBranding;
  dashboardPhotos: DashboardPhoto[];
  pricingTiers: PricingTier[];
  catalogProducts: CatalogProduct[];
  testimonials: TestimonialItem[];
  blogPosts: BlogPost[];
  seoSettings: SiteSeoSettings;
  supportSettings: SupportSettings;
  careerSettings?: CareerSettings;
  careerPostings?: CareerPosting[];
}> {
  return apiRequest('/api/storefront');
}

export async function fetchAdminSession(): Promise<AdminUser | null> {
  const res = await apiRequest<{ authenticated: boolean; user: AdminUser | null }>(
    '/api/admin/session'
  );
  if (!res.authenticated || !res.user) {
    setStoredToken(null);
    return null;
  }
  return res.user;
}

export async function loginWithCredentials(
  identifier: string,
  password: string
): Promise<AdminUser> {
  const trimmedId = identifier.trim();
  if (!trimmedId || !password) {
    throw new Error('Enter your username or email and password.');
  }
  const res = await apiRequest<{ user: AdminUser; token: string }>(
    '/api/admin/login',
    {
      method: 'POST',
      body: JSON.stringify({ identifier: trimmedId, password }),
    }
  );
  setStoredToken(res.token);
  return res.user;
}

export async function logoutAdminSession(): Promise<void> {
  try {
    await apiRequest('/api/admin/logout', { method: 'POST' });
  } finally {
    setStoredToken(null);
  }
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const res = await apiRequest<{ users: AdminUser[] }>('/api/admin/users');
  return res.users;
}

export async function saveAdminUser(
  input: AdminUserInput,
  isEdit: boolean
): Promise<{ user: AdminUser; users: AdminUser[]; updatedSelf?: boolean }> {
  const validationError = validateAdminUserInput(input, !isEdit);
  if (validationError) {
    throw new Error(validationError);
  }

  if (isEdit && input.id) {
    return apiRequest(`/api/admin/users/${encodeURIComponent(input.id)}`, {
      method: 'PUT',
      body: JSON.stringify({
        username: input.username.trim(),
        email: input.email.trim(),
        displayName: input.displayName.trim(),
        role: input.role,
        password: input.password || '',
      }),
    });
  }

  return apiRequest('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify({
      username: input.username.trim(),
      email: input.email.trim(),
      displayName: input.displayName.trim(),
      role: input.role,
      password: input.password || '',
    }),
  });
}

export async function deleteAdminUser(userId: string): Promise<AdminUser[]> {
  const res = await apiRequest<{ users: AdminUser[] }>(
    `/api/admin/users/${encodeURIComponent(userId)}`,
    { method: 'DELETE' }
  );
  return res.users;
}

export async function syncDefaultStorefrontData(): Promise<{
  added: number;
  branding: SiteBranding;
  dashboardPhotos: DashboardPhoto[];
  pricingTiers: PricingTier[];
  catalogProducts: CatalogProduct[];
  testimonials: TestimonialItem[];
  blogPosts: BlogPost[];
  seoSettings: SiteSeoSettings;
  supportSettings: SupportSettings;
  careerSettings?: CareerSettings;
  careerPostings?: CareerPosting[];
}> {
  return apiRequest('/api/admin/sync-defaults', { method: 'POST' });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function inferImageMimeFromName(fileName: string): string | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.avif')) return 'image/avif';
  if (lower.endsWith('.ico')) return 'image/x-icon';
  return null;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('Could not decode image via HTMLImageElement.'));
    element.src = src;
  });
}

export async function optimizeImageFileForFirestore(
  file: File,
  options?: { maxWidth?: number; preserveAlpha?: boolean; targetMaxBytes?: number }
): Promise<string> {
  const inferredMime = inferImageMimeFromName(file.name);
  const effectiveMime = file.type.startsWith('image/') ? file.type : inferredMime;

  if (!effectiveMime) {
    throw new Error('Select a valid PNG, JPG, WebP, or SVG image file.');
  }

  const maxBytes = options?.targetMaxBytes ?? TARGET_IMAGE_DATA_URL_MAX;
  let rawDataUrl = await readFileAsDataUrl(file);

  // Normalize generic octet-stream data URLs when filename has an image extension
  if (!rawDataUrl.startsWith('data:image/') && effectiveMime.startsWith('image/')) {
    const commaIdx = rawDataUrl.indexOf(',');
    if (commaIdx !== -1) {
      const base64Part = rawDataUrl.slice(commaIdx + 1);
      rawDataUrl = `data:${effectiveMime};base64,${base64Part}`;
    }
  }

  if (effectiveMime === 'image/svg+xml') {
    if (rawDataUrl.length > maxBytes) {
      throw new Error('SVG logo exceeds size limit. Optimize or link an HTTPS URL instead.');
    }
    return rawDataUrl;
  }

  const maxWidth = options?.maxWidth ?? MAX_CANVAS_WIDTH;
  const preserveAlpha = Boolean(options?.preserveAlpha);

  // Decode without relying on blob: URLs (which can fail in sandboxed iframes / strict CSPs)
  let decodedSource: CanvasImageSource | null = null;
  let naturalWidth = 0;
  let naturalHeight = 0;

  try {
    const img = await loadHtmlImage(rawDataUrl);
    decodedSource = img;
    naturalWidth = img.naturalWidth || img.width;
    naturalHeight = img.naturalHeight || img.height;
  } catch {
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file);
        decodedSource = bitmap;
        naturalWidth = bitmap.width;
        naturalHeight = bitmap.height;
      } catch {
        decodedSource = null;
      }
    }
  }

  if (!decodedSource || naturalWidth === 0 || naturalHeight === 0) {
    // Fallback: if browser couldn't canvas-decode (e.g. specialized PNG/ICO), still accept if already compact
    if (rawDataUrl.startsWith('data:image/') && rawDataUrl.length <= maxBytes) {
      return rawDataUrl;
    }
    throw new Error(
      'Could not decode the selected image file. Please verify it is a valid PNG, JPG, WebP, or SVG under 350 KB.'
    );
  }

  try {
    // Keep original crisp PNG/WebP intact if already within dimensions and payload limit
    if (
      preserveAlpha &&
      naturalWidth <= maxWidth &&
      rawDataUrl.startsWith('data:image/') &&
      rawDataUrl.length <= maxBytes
    ) {
      return rawDataUrl;
    }

    const scale = naturalWidth > maxWidth ? maxWidth / naturalWidth : 1;
    let width = Math.max(1, Math.round(naturalWidth * scale));
    let height = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (rawDataUrl.startsWith('data:image/') && rawDataUrl.length <= maxBytes) {
        return rawDataUrl;
      }
      throw new Error('Browser canvas context is unavailable for image optimization.');
    }

    const mimeCandidates: string[] = preserveAlpha
      ? ['image/webp', 'image/png']
      : ['image/webp', 'image/jpeg'];
    const qualitySteps = [0.88, 0.76, 0.64, 0.5];

    for (let dimensionAttempt = 0; dimensionAttempt < 4; dimensionAttempt += 1) {
      canvas.width = width;
      canvas.height = height;
      if (preserveAlpha) {
        ctx.clearRect(0, 0, width, height);
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(decodedSource, 0, 0, width, height);

      for (const mime of mimeCandidates) {
        for (const quality of qualitySteps) {
          const dataUrl = canvas.toDataURL(mime, quality);
          if (dataUrl.startsWith('data:image/') && dataUrl.length <= maxBytes) {
            return dataUrl;
          }
        }
      }

      width = Math.max(180, Math.round(width * 0.75));
      height = Math.max(90, Math.round(height * 0.75));
    }

    if (rawDataUrl.startsWith('data:image/') && rawDataUrl.length <= maxBytes) {
      return rawDataUrl;
    }

    throw new Error(
      `Image remains larger than ${Math.round(
        BLUEPRINT_LIMITS.photoImageUrlMax / 1000
      )}KB after compression. Crop or link an HTTPS URL instead.`
    );
  } finally {
    if (
      decodedSource &&
      typeof ImageBitmap !== 'undefined' &&
      decodedSource instanceof ImageBitmap
    ) {
      decodedSource.close();
    }
  }
}

export async function saveDashboardPhoto(
  input: Omit<DashboardPhoto, 'id'> & { id?: string },
  existingPhotos: DashboardPhoto[]
): Promise<DashboardPhoto[]> {
  const payload = {
    title: input.title.trim(),
    category: input.category,
    caption: input.caption.trim(),
    imageUrl: input.imageUrl.trim(),
    isFeatured: input.isFeatured,
    sortOrder: Number.isFinite(input.sortOrder)
      ? Math.max(0, Math.min(1000, input.sortOrder))
      : 0,
  };

  const validationError = validateDashboardPhotoInput(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  const isUpdate =
    Boolean(input.id) && existingPhotos.some((item) => item.id === input.id);

  const res = await apiRequest<{ dashboardPhotos: DashboardPhoto[] }>(
    isUpdate && input.id
      ? `/api/admin/photos/${encodeURIComponent(input.id)}`
      : '/api/admin/photos',
    {
      method: isUpdate ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.dashboardPhotos;
}

export async function setFeaturedDashboardPhoto(
  targetId: string
): Promise<DashboardPhoto[]> {
  const res = await apiRequest<{ dashboardPhotos: DashboardPhoto[] }>(
    `/api/admin/photos/${encodeURIComponent(targetId)}/feature`,
    { method: 'POST' }
  );
  return res.dashboardPhotos;
}

export async function deleteDashboardPhoto(photoId: string): Promise<DashboardPhoto[]> {
  const res = await apiRequest<{ dashboardPhotos: DashboardPhoto[] }>(
    `/api/admin/photos/${encodeURIComponent(photoId)}`,
    { method: 'DELETE' }
  );
  return res.dashboardPhotos;
}

export async function savePricingTier(
  input: Omit<PricingTier, 'id'> & { id?: string },
  existingTiers: PricingTier[]
): Promise<PricingTier[]> {
  const highlights = input.highlights
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, BLUEPRINT_LIMITS.tierHighlightsMax);

  const payload = {
    name: input.name.trim(),
    audience: input.audience.trim(),
    monthlyPrice: Number(input.monthlyPrice),
    emailsPerMonth: Number(input.emailsPerMonth),
    contactsLimit: input.contactsLimit.trim(),
    domainsLimit: input.domainsLimit.trim(),
    supportSla: input.supportSla.trim(),
    recommended: Boolean(input.recommended),
    highlights,
    sortOrder:
      typeof input.sortOrder === 'number' && Number.isFinite(input.sortOrder)
        ? Math.max(0, Math.min(1000, input.sortOrder))
        : existingTiers.length,
  };

  const validationError = validatePricingTierInput(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  const isUpdate =
    Boolean(input.id) && existingTiers.some((item) => item.id === input.id);

  const res = await apiRequest<{ pricingTiers: PricingTier[] }>(
    isUpdate && input.id
      ? `/api/admin/pricing/${encodeURIComponent(input.id)}`
      : '/api/admin/pricing',
    {
      method: isUpdate ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.pricingTiers;
}

export async function deletePricingTier(tierId: string): Promise<PricingTier[]> {
  const res = await apiRequest<{ pricingTiers: PricingTier[] }>(
    `/api/admin/pricing/${encodeURIComponent(tierId)}`,
    { method: 'DELETE' }
  );
  return res.pricingTiers;
}

export async function saveCatalogProduct(
  input: Omit<CatalogProduct, 'id'> & { id?: string },
  existingProducts: CatalogProduct[]
): Promise<CatalogProduct[]> {
  const features = input.features
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, BLUEPRINT_LIMITS.productFeaturesMax);

  const payload = {
    name: input.name.trim(),
    category: input.category,
    price: Number(input.price),
    billingUnit: input.billingUnit,
    summary: input.summary.trim(),
    features,
    featured: Boolean(input.featured),
    sortOrder: Number.isFinite(input.sortOrder)
      ? Math.max(0, Math.min(1000, input.sortOrder))
      : existingProducts.length,
  };

  const validationError = validateCatalogProductInput(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  const isUpdate =
    Boolean(input.id) && existingProducts.some((item) => item.id === input.id);

  const res = await apiRequest<{ catalogProducts: CatalogProduct[] }>(
    isUpdate && input.id
      ? `/api/admin/products/${encodeURIComponent(input.id)}`
      : '/api/admin/products',
    {
      method: isUpdate ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.catalogProducts;
}

export async function deleteCatalogProduct(
  productId: string
): Promise<CatalogProduct[]> {
  const res = await apiRequest<{ catalogProducts: CatalogProduct[] }>(
    `/api/admin/products/${encodeURIComponent(productId)}`,
    { method: 'DELETE' }
  );
  return res.catalogProducts;
}

export async function saveSiteBranding(
  input: SiteBranding
): Promise<BrandingSaveResult> {
  const payload = normalizeSiteBranding(
    {
      logoUrl: input.logoUrl.trim(),
      brandAlt: input.brandAlt.trim(),
      logoShape: normalizeLogoShape(input.logoShape),
      logoSize: normalizeLogoSize(input.logoSize),
      showBrandName: input.showBrandName !== false,
      brandName: (input.brandName ?? '').trim(),
      brandTagline: (input.brandTagline ?? '').trim(),
    },
    DEFAULT_SITE_BRANDING
  );
  const validationError = validateSiteBrandingInput(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  writeCachedBranding(payload);

  const hasGoogleAdmin = isAuthorizedAdmin(auth.currentUser);
  let resolvedBranding = payload;

  try {
    const res = await apiRequest<{ branding: SiteBranding }>('/api/admin/branding', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    resolvedBranding = normalizeSiteBranding(res.branding, payload);
    writeCachedBranding(resolvedBranding);
  } catch (error) {
    if (!hasGoogleAdmin) {
      throw error;
    }
  }

  if (hasGoogleAdmin) {
    resolvedBranding = await saveBrandingToFirestore(resolvedBranding);
    return { branding: resolvedBranding, persistedToCloud: true };
  }

  return { branding: resolvedBranding, persistedToCloud: false };
}

export async function resetSiteBranding(): Promise<BrandingSaveResult> {
  const hasGoogleAdmin = isAuthorizedAdmin(auth.currentUser);
  let restored = normalizeSiteBranding(DEFAULT_SITE_BRANDING, DEFAULT_SITE_BRANDING);
  writeCachedBranding(restored);

  try {
    const res = await apiRequest<{ branding: SiteBranding }>('/api/admin/branding/reset', {
      method: 'POST',
    });
    restored = normalizeSiteBranding(res.branding, DEFAULT_SITE_BRANDING);
    writeCachedBranding(restored);
  } catch (error) {
    if (!hasGoogleAdmin) {
      throw error;
    }
  }

  if (hasGoogleAdmin) {
    restored = await saveBrandingToFirestore(restored);
    return { branding: restored, persistedToCloud: true };
  }

  return { branding: restored, persistedToCloud: false };
}

export async function saveTestimonial(
  input: Omit<TestimonialItem, 'id'> & { id?: string },
  existingTestimonials: TestimonialItem[]
): Promise<TestimonialItem[]> {
  const payload: Omit<TestimonialItem, 'id'> = {
    authorName: input.authorName.trim(),
    role: input.role.trim(),
    company: input.company.trim(),
    quote: input.quote.trim(),
    avatarUrl: input.avatarUrl?.trim() || '',
    rating: Math.round(Number(input.rating)),
    beforeMetric: input.beforeMetric.trim(),
    afterMetric: input.afterMetric.trim(),
    timeframe: input.timeframe.trim(),
    sortOrder:
      typeof input.sortOrder === 'number' && Number.isFinite(input.sortOrder)
        ? Math.max(0, Math.min(1000, input.sortOrder))
        : existingTestimonials.length,
  };

  const validationError = validateTestimonialInput(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  const isUpdate =
    Boolean(input.id) && existingTestimonials.some((item) => item.id === input.id);

  const res = await apiRequest<{ testimonials: TestimonialItem[] }>(
    isUpdate && input.id
      ? `/api/admin/testimonials/${encodeURIComponent(input.id)}`
      : '/api/admin/testimonials',
    {
      method: isUpdate ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.testimonials;
}

export async function deleteTestimonial(
  testimonialId: string
): Promise<TestimonialItem[]> {
  const res = await apiRequest<{ testimonials: TestimonialItem[] }>(
    `/api/admin/testimonials/${encodeURIComponent(testimonialId)}`,
    { method: 'DELETE' }
  );
  return res.testimonials;
}

export async function fetchAdminBlogPosts(): Promise<BlogPost[]> {
  const res = await apiRequest<{ blogPosts: BlogPost[] }>('/api/admin/blog');
  return res.blogPosts;
}

export async function saveBlogPost(
  input: Omit<BlogPost, 'id' | 'publishedAt' | 'updatedAt'> & {
    id?: string;
    publishedAt?: string;
  },
  existingPosts: BlogPost[]
): Promise<BlogPost[]> {
  const payload = {
    slug: slugifyBlogTitle(input.slug || input.title),
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    content: input.content.trim(),
    coverImageUrl: input.coverImageUrl.trim(),
    galleryImages: (input.galleryImages ?? []).map((img) => ({
      id: img.id,
      url: img.url.trim(),
      caption: img.caption.trim(),
    })),
    category: input.category,
    authorName: input.authorName.trim(),
    authorRole: input.authorRole.trim(),
    readTimeMinutes: Math.max(1, Math.min(120, Math.round(Number(input.readTimeMinutes) || 1))),
    status: input.status,
    featured: Boolean(input.featured),
    publishedAt: input.publishedAt,
    seo: {
      metaTitle: input.seo.metaTitle.trim(),
      metaDescription: input.seo.metaDescription.trim(),
      focusKeyword: input.seo.focusKeyword.trim(),
      ogImageUrl: (input.seo.ogImageUrl ?? '').trim(),
      canonicalUrl: (input.seo.canonicalUrl ?? '').trim(),
      noIndex: Boolean(input.seo.noIndex),
    },
  };

  const validationError = validateBlogPostInput(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  const isUpdate = Boolean(input.id) && existingPosts.some((p) => p.id === input.id);
  const res = await apiRequest<{ blogPosts: BlogPost[] }>(
    isUpdate && input.id
      ? `/api/admin/blog/${encodeURIComponent(input.id)}`
      : '/api/admin/blog',
    {
      method: isUpdate ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.blogPosts;
}

export async function deleteBlogPost(postId: string): Promise<BlogPost[]> {
  const res = await apiRequest<{ blogPosts: BlogPost[] }>(
    `/api/admin/blog/${encodeURIComponent(postId)}`,
    { method: 'DELETE' }
  );
  return res.blogPosts;
}

export async function saveSiteSeoSettings(
  input: SiteSeoSettings
): Promise<SiteSeoSettings> {
  const validationError = validateSiteSeoSettingsInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const res = await apiRequest<{ seoSettings: SiteSeoSettings }>('/api/admin/seo', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return res.seoSettings;
}

export async function resetSiteSeoSettings(): Promise<SiteSeoSettings> {
  const res = await apiRequest<{ seoSettings: SiteSeoSettings }>('/api/admin/seo/reset', {
    method: 'POST',
  });
  return res.seoSettings;
}

export function readCachedSupportSettings(): SupportSettings | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SUPPORT_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SupportSettings> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const normalized = normalizeSupportSettings(parsed, DEFAULT_SUPPORT_SETTINGS);
    if (validateSupportSettingsInput(normalized)) return null;
    return normalized;
  } catch {
    return null;
  }
}

export function writeCachedSupportSettings(settings: SupportSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const normalized = normalizeSupportSettings(settings, DEFAULT_SUPPORT_SETTINGS);
    window.localStorage.setItem(SUPPORT_CACHE_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchSupportSettingsFromFirestore(): Promise<SupportSettings | null> {
  const docRef = doc(db, SITE_BRANDING_COLLECTION, SITE_SUPPORT_DOC_ID);
  try {
    const snap = await getDocFromServer(docRef);
    if (!snap.exists()) return null;
    const normalized = normalizeSupportSettings(
      snap.data() as Partial<SupportSettings>,
      DEFAULT_SUPPORT_SETTINGS
    );
    if (validateSupportSettingsInput(normalized)) return null;
    writeCachedSupportSettings(normalized);
    return normalized;
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('network')) {
      try {
        const cachedSnap = await getDoc(docRef);
        if (!cachedSnap.exists()) return null;
        const normalized = normalizeSupportSettings(
          cachedSnap.data() as Partial<SupportSettings>,
          DEFAULT_SUPPORT_SETTINGS
        );
        return validateSupportSettingsInput(normalized) ? null : normalized;
      } catch {
        return null;
      }
    }
    handleFirestoreError(error, OperationType.GET, SITE_SUPPORT_PATH);
  }
}

export function subscribeToSupportSettings(
  onSettings: (settings: SupportSettings) => void
): () => void {
  const docRef = doc(db, SITE_BRANDING_COLLECTION, SITE_SUPPORT_DOC_ID);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) return;
      const normalized = normalizeSupportSettings(
        snap.data() as Partial<SupportSettings>,
        DEFAULT_SUPPORT_SETTINGS
      );
      if (validateSupportSettingsInput(normalized)) return;
      writeCachedSupportSettings(normalized);
      onSettings(normalized);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, SITE_SUPPORT_PATH);
    }
  );
}

export async function saveSupportSettingsToFirestore(
  input: SupportSettings
): Promise<SupportSettings> {
  if (!isAuthorizedAdmin(auth.currentUser)) {
    throw new Error(
      'Sign in with Google Admin (sharspireanimesh@gmail.com) to persist support settings to Cloud Firestore.'
    );
  }
  const normalized = normalizeSupportSettings(input, DEFAULT_SUPPORT_SETTINGS);
  const validationError = validateSupportSettingsInput(normalized);
  if (validationError) {
    throw new Error(validationError);
  }

  const docRef = doc(db, SITE_BRANDING_COLLECTION, SITE_SUPPORT_DOC_ID);
  try {
    await setDoc(docRef, {
      supportHours: normalized.supportHours,
      mobileNumbers: normalized.mobileNumbers.map((m) => ({
        id: m.id,
        label: m.label,
        number: m.number,
      })),
      emailIds: normalized.emailIds.map((e) => ({
        id: e.id,
        label: e.label,
        email: e.email,
      })),
      responseNote: normalized.responseNote ?? '',
      updatedAt: serverTimestamp(),
    });
    writeCachedSupportSettings(normalized);
    return normalized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SITE_SUPPORT_PATH);
  }
}

export async function saveSupportSettings(
  input: SupportSettings
): Promise<SupportSettingsSaveResult> {
  const normalized = normalizeSupportSettings(input, DEFAULT_SUPPORT_SETTINGS);
  const validationError = validateSupportSettingsInput(normalized);
  if (validationError) {
    throw new Error(validationError);
  }

  writeCachedSupportSettings(normalized);
  const hasGoogleAdmin = isAuthorizedAdmin(auth.currentUser);
  let resolved = normalized;

  try {
    const res = await apiRequest<{ supportSettings: SupportSettings }>(
      '/api/admin/support-settings',
      {
        method: 'PUT',
        body: JSON.stringify(normalized),
      }
    );
    resolved = normalizeSupportSettings(res.supportSettings, normalized);
    writeCachedSupportSettings(resolved);
  } catch (error) {
    if (!hasGoogleAdmin) {
      throw error;
    }
  }

  if (hasGoogleAdmin) {
    resolved = await saveSupportSettingsToFirestore(resolved);
    return { supportSettings: resolved, persistedToCloud: true };
  }

  return { supportSettings: resolved, persistedToCloud: false };
}

export async function resetSupportSettings(): Promise<SupportSettingsSaveResult> {
  const hasGoogleAdmin = isAuthorizedAdmin(auth.currentUser);
  let restored = normalizeSupportSettings(DEFAULT_SUPPORT_SETTINGS, DEFAULT_SUPPORT_SETTINGS);
  writeCachedSupportSettings(restored);

  try {
    const res = await apiRequest<{ supportSettings: SupportSettings }>(
      '/api/admin/support-settings/reset',
      { method: 'POST' }
    );
    restored = normalizeSupportSettings(res.supportSettings, DEFAULT_SUPPORT_SETTINGS);
    writeCachedSupportSettings(restored);
  } catch (error) {
    if (!hasGoogleAdmin) {
      throw error;
    }
  }

  if (hasGoogleAdmin) {
    restored = await saveSupportSettingsToFirestore(restored);
    return { supportSettings: restored, persistedToCloud: true };
  }

  return { supportSettings: restored, persistedToCloud: false };
}

function mapFirestoreEnquiry(
  id: string,
  data: Record<string, unknown>
): SupportEnquiry {
  const nowIso = new Date().toISOString();
  const department: EnquiryDepartment =
    data.department === 'sales' ? 'sales' : 'support';
  const statusRaw = String(data.status ?? 'new');
  const status: EnquiryStatus =
    statusRaw === 'in_progress' || statusRaw === 'resolved' || statusRaw === 'closed'
      ? statusRaw
      : 'new';

  return {
    id,
    ticketId: String(data.ticketId ?? id).slice(0, 32),
    department,
    status,
    fullName: String(data.fullName ?? '').slice(0, 100),
    email: String(data.email ?? '').slice(0, 120),
    phone: String(data.phone ?? '').slice(0, 28),
    topic: String(data.topic ?? '').slice(0, 120),
    monthlyVolume: String(data.monthlyVolume ?? '').slice(0, 80),
    message: String(data.message ?? '').slice(0, 2000),
    adminNotes: String(data.adminNotes ?? '').slice(0, 1000),
    createdAt: parseFirestoreTimestamp(data.createdAt, nowIso),
    updatedAt: parseFirestoreTimestamp(data.updatedAt, nowIso),
  };
}

export async function submitSupportEnquiry(
  values: SupportFormValues
): Promise<SupportEnquiry> {
  const department: EnquiryDepartment = values.department === 'sales' ? 'sales' : 'support';
  const payload: SupportFormValues = {
    department,
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    phone: (values.phone ?? '').trim(),
    topic: values.topic.trim(),
    monthlyVolume: values.monthlyVolume.trim(),
    message: values.message.trim(),
  };

  const validationError = validateSupportEnquiryInput(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const enquiryId = `enq-${Date.now()}-${randomSuffix}`;
  const ticketId = `GM-${Math.floor(10000 + Math.random() * 89999)}`;
  const nowIso = new Date().toISOString();

  let serverRecord: SupportEnquiry | null = null;
  let serverError: unknown = null;
  try {
    const res = await apiRequest<{ enquiry: SupportEnquiry }>('/api/support/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        id: enquiryId,
        ticketId,
        ...payload,
      }),
    });
    serverRecord = res.enquiry;
  } catch (err) {
    serverError = err;
  }

  const targetId = serverRecord?.id || enquiryId;
  const targetTicketId = serverRecord?.ticketId || ticketId;

  let cloudSaved = false;
  try {
    await setDoc(doc(db, SUPPORT_ENQUIRIES_COLLECTION, targetId), {
      ticketId: targetTicketId,
      department,
      status: 'new',
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone ?? '',
      topic: payload.topic,
      monthlyVolume: payload.monthlyVolume,
      message: payload.message,
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    cloudSaved = true;
  } catch {
    // Allow Express server persistence if Firestore network is temporarily unavailable
  }

  if (!serverRecord && !cloudSaved) {
    throw serverError instanceof Error
      ? serverError
      : new Error('Unable to record your enquiry right now. Please try again.');
  }

  return (
    serverRecord ?? {
      id: targetId,
      ticketId: targetTicketId,
      department,
      status: 'new',
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone ?? '',
      topic: payload.topic,
      monthlyVolume: payload.monthlyVolume,
      message: payload.message,
      adminNotes: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    }
  );
}

export async function fetchAdminEnquiries(): Promise<SupportEnquiry[]> {
  const res = await apiRequest<{ enquiries: SupportEnquiry[] }>('/api/admin/enquiries');
  return sortSupportEnquiries(res.enquiries ?? []);
}

export async function fetchEnquiriesFromFirestore(): Promise<SupportEnquiry[]> {
  if (!isAuthorizedAdmin(auth.currentUser)) {
    return [];
  }
  try {
    const q = query(
      collection(db, SUPPORT_ENQUIRIES_COLLECTION),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return sortSupportEnquiries(
      snap.docs.map((docSnap) =>
        mapFirestoreEnquiry(docSnap.id, docSnap.data() as Record<string, unknown>)
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, SUPPORT_ENQUIRIES_COLLECTION);
  }
}

export function subscribeToSupportEnquiries(
  onEnquiries: (enquiries: SupportEnquiry[]) => void
): () => void {
  if (!isAuthorizedAdmin(auth.currentUser)) {
    return () => undefined;
  }
  const q = query(
    collection(db, SUPPORT_ENQUIRIES_COLLECTION),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = sortSupportEnquiries(
        snap.docs.map((docSnap) =>
          mapFirestoreEnquiry(docSnap.id, docSnap.data() as Record<string, unknown>)
        )
      );
      onEnquiries(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, SUPPORT_ENQUIRIES_COLLECTION);
    }
  );
}

export async function updateAdminEnquiry(
  enquiry: SupportEnquiry,
  updates: {
    status?: EnquiryStatus;
    department?: EnquiryDepartment;
    adminNotes?: string;
  },
  existingEnquiries: SupportEnquiry[]
): Promise<SupportEnquiry[]> {
  const validationError = validateEnquiryUpdateInput(updates);
  if (validationError) {
    throw new Error(validationError);
  }

  const nextUpdated: SupportEnquiry = {
    ...enquiry,
    status: updates.status ?? enquiry.status,
    department: updates.department ?? enquiry.department,
    adminNotes:
      updates.adminNotes !== undefined
        ? updates.adminNotes.trim().slice(0, 1000)
        : enquiry.adminNotes ?? '',
    updatedAt: new Date().toISOString(),
  };

  const hasGoogleAdmin = isAuthorizedAdmin(auth.currentUser);
  let nextList = sortSupportEnquiries(
    existingEnquiries.map((item) => (item.id === enquiry.id ? nextUpdated : item))
  );

  let serverUpdated = false;
  try {
    const res = await apiRequest<{ enquiry: SupportEnquiry; enquiries: SupportEnquiry[] }>(
      `/api/admin/enquiries/${encodeURIComponent(enquiry.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          status: nextUpdated.status,
          department: nextUpdated.department,
          adminNotes: nextUpdated.adminNotes,
        }),
      }
    );
    nextList = sortSupportEnquiries(res.enquiries);
    serverUpdated = true;
  } catch (err) {
    if (!hasGoogleAdmin) {
      throw err;
    }
  }

  if (hasGoogleAdmin) {
    const docRef = doc(db, SUPPORT_ENQUIRIES_COLLECTION, enquiry.id);
    const path = `${SUPPORT_ENQUIRIES_COLLECTION}/${enquiry.id}`;
    try {
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        await updateDoc(docRef, {
          status: nextUpdated.status,
          department: nextUpdated.department,
          adminNotes: nextUpdated.adminNotes ?? '',
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      if (!serverUpdated) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }

  return nextList;
}

export async function deleteAdminEnquiry(
  enquiryId: string,
  existingEnquiries: SupportEnquiry[]
): Promise<SupportEnquiry[]> {
  const hasGoogleAdmin = isAuthorizedAdmin(auth.currentUser);
  let nextList = sortSupportEnquiries(
    existingEnquiries.filter((item) => item.id !== enquiryId)
  );

  let serverDeleted = false;
  try {
    const res = await apiRequest<{ enquiries: SupportEnquiry[] }>(
      `/api/admin/enquiries/${encodeURIComponent(enquiryId)}`,
      { method: 'DELETE' }
    );
    nextList = sortSupportEnquiries(res.enquiries);
    serverDeleted = true;
  } catch (err) {
    if (!hasGoogleAdmin) {
      throw err;
    }
  }

  if (hasGoogleAdmin) {
    const docRef = doc(db, SUPPORT_ENQUIRIES_COLLECTION, enquiryId);
    const path = `${SUPPORT_ENQUIRIES_COLLECTION}/${enquiryId}`;
    try {
      await deleteDoc(docRef);
    } catch (error) {
      if (!serverDeleted) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    }
  }

  return nextList;
}

export function readCachedCareerSettings(): CareerSettings | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(CAREER_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CareerSettings> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const normalized = normalizeCareerSettings(parsed, DEFAULT_CAREER_SETTINGS);
    if (validateCareerSettingsInput(normalized)) return null;
    return normalized;
  } catch {
    return null;
  }
}

export function writeCachedCareerSettings(settings: CareerSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const normalized = normalizeCareerSettings(settings, DEFAULT_CAREER_SETTINGS);
    window.localStorage.setItem(CAREER_CACHE_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchCareerSettingsFromFirestore(): Promise<CareerSettings | null> {
  const docRef = doc(db, SITE_BRANDING_COLLECTION, SITE_CAREERS_DOC_ID);
  try {
    const snap = await getDocFromServer(docRef);
    if (!snap.exists()) return null;
    const normalized = normalizeCareerSettings(
      snap.data() as Partial<CareerSettings>,
      DEFAULT_CAREER_SETTINGS
    );
    if (validateCareerSettingsInput(normalized)) return null;
    writeCachedCareerSettings(normalized);
    return normalized;
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('network')) {
      try {
        const cachedSnap = await getDoc(docRef);
        if (!cachedSnap.exists()) return null;
        const normalized = normalizeCareerSettings(
          cachedSnap.data() as Partial<CareerSettings>,
          DEFAULT_CAREER_SETTINGS
        );
        return validateCareerSettingsInput(normalized) ? null : normalized;
      } catch {
        return null;
      }
    }
    handleFirestoreError(error, OperationType.GET, SITE_CAREERS_PATH);
  }
}

export function subscribeToCareerSettings(
  onSettings: (settings: CareerSettings) => void
): () => void {
  const docRef = doc(db, SITE_BRANDING_COLLECTION, SITE_CAREERS_DOC_ID);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) return;
      const normalized = normalizeCareerSettings(
        snap.data() as Partial<CareerSettings>,
        DEFAULT_CAREER_SETTINGS
      );
      if (validateCareerSettingsInput(normalized)) return;
      writeCachedCareerSettings(normalized);
      onSettings(normalized);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, SITE_CAREERS_PATH);
    }
  );
}

export async function saveCareerSettingsToFirestore(
  input: CareerSettings
): Promise<CareerSettings> {
  if (!isAuthorizedAdmin(auth.currentUser)) {
    throw new Error(
      'Sign in with Google Admin (sharspireanimesh@gmail.com) to persist Careers settings to Cloud Firestore.'
    );
  }
  const normalized = normalizeCareerSettings(input, DEFAULT_CAREER_SETTINGS);
  const validationError = validateCareerSettingsInput(normalized);
  if (validationError) {
    throw new Error(validationError);
  }

  const docRef = doc(db, SITE_BRANDING_COLLECTION, SITE_CAREERS_DOC_ID);
  try {
    await setDoc(docRef, {
      heroEyebrow: normalized.heroEyebrow,
      heroTitle: normalized.heroTitle,
      heroSubtitle: normalized.heroSubtitle,
      cultureHeading: normalized.cultureHeading,
      cultureSummary: normalized.cultureSummary,
      perks: normalized.perks,
      applicationNote: normalized.applicationNote,
      updatedAt: serverTimestamp(),
    });
    writeCachedCareerSettings(normalized);
    return normalized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SITE_CAREERS_PATH);
  }
}

export async function saveCareerSettings(
  input: CareerSettings
): Promise<CareerSettingsSaveResult> {
  const normalized = normalizeCareerSettings(input, DEFAULT_CAREER_SETTINGS);
  const validationError = validateCareerSettingsInput(normalized);
  if (validationError) {
    throw new Error(validationError);
  }

  writeCachedCareerSettings(normalized);
  const hasGoogleAdmin = isAuthorizedAdmin(auth.currentUser);
  let resolved = normalized;

  try {
    const res = await apiRequest<{ careerSettings: CareerSettings }>(
      '/api/admin/careers-settings',
      {
        method: 'PUT',
        body: JSON.stringify(normalized),
      }
    );
    resolved = normalizeCareerSettings(res.careerSettings, normalized);
    writeCachedCareerSettings(resolved);
  } catch (error) {
    if (!hasGoogleAdmin) {
      throw error;
    }
  }

  if (hasGoogleAdmin) {
    resolved = await saveCareerSettingsToFirestore(resolved);
    return { careerSettings: resolved, persistedToCloud: true };
  }

  return { careerSettings: resolved, persistedToCloud: false };
}

export async function resetCareerSettings(): Promise<CareerSettingsSaveResult> {
  const hasGoogleAdmin = isAuthorizedAdmin(auth.currentUser);
  let restored = normalizeCareerSettings(DEFAULT_CAREER_SETTINGS, DEFAULT_CAREER_SETTINGS);
  writeCachedCareerSettings(restored);

  try {
    const res = await apiRequest<{ careerSettings: CareerSettings }>(
      '/api/admin/careers-settings/reset',
      { method: 'POST' }
    );
    restored = normalizeCareerSettings(res.careerSettings, DEFAULT_CAREER_SETTINGS);
    writeCachedCareerSettings(restored);
  } catch (error) {
    if (!hasGoogleAdmin) {
      throw error;
    }
  }

  if (hasGoogleAdmin) {
    restored = await saveCareerSettingsToFirestore(restored);
    return { careerSettings: restored, persistedToCloud: true };
  }

  return { careerSettings: restored, persistedToCloud: false };
}

function mapFirestoreCareerPosting(
  id: string,
  data: Record<string, unknown>
): CareerPosting {
  const nowIso = new Date().toISOString();
  const oppRaw = String(data.opportunityType ?? 'job');
  const opportunityType: CareerOpportunityType =
    oppRaw === 'internship' ? 'internship' : 'job';
  const workRaw = String(data.workMode ?? 'Remote');
  const workMode: CareerWorkMode =
    workRaw === 'Hybrid' || workRaw === 'On-site' ? workRaw : 'Remote';
  const statusRaw = String(data.status ?? 'open');
  const status: CareerPostingStatus =
    statusRaw === 'paused' || statusRaw === 'closed' ? statusRaw : 'open';

  return {
    id,
    title: String(data.title ?? '').slice(0, 120),
    slug: String(data.slug ?? id).slice(0, 90),
    opportunityType,
    department: String(data.department ?? '').slice(0, 60),
    location: String(data.location ?? '').slice(0, 80),
    workMode,
    employmentType: String(data.employmentType ?? 'Full-Time').slice(0, 50),
    compensation: String(data.compensation ?? '').slice(0, 80),
    duration: String(data.duration ?? '').slice(0, 60),
    summary: String(data.summary ?? '').slice(0, 500),
    responsibilities: Array.isArray(data.responsibilities)
      ? data.responsibilities.map((item) => String(item ?? '').trim()).filter(Boolean)
      : [],
    requirements: Array.isArray(data.requirements)
      ? data.requirements.map((item) => String(item ?? '').trim()).filter(Boolean)
      : [],
    status,
    featured: Boolean(data.featured),
    sortOrder:
      typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder)
        ? data.sortOrder
        : 0,
    createdAt: parseFirestoreTimestamp(data.createdAt, nowIso),
    updatedAt: parseFirestoreTimestamp(data.updatedAt, nowIso),
  };
}

export async function fetchAdminCareerPostings(): Promise<CareerPosting[]> {
  const res = await apiRequest<{ careerPostings: CareerPosting[] }>('/api/admin/careers');
  return sortCareerPostings(res.careerPostings ?? []);
}

export async function fetchCareerPostingsFromFirestore(): Promise<CareerPosting[]> {
  try {
    const snap = await getDocs(collection(db, CAREER_POSTINGS_COLLECTION));
    return sortCareerPostings(
      snap.docs.map((docSnap) =>
        mapFirestoreCareerPosting(docSnap.id, docSnap.data() as Record<string, unknown>)
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CAREER_POSTINGS_COLLECTION);
  }
}

export function subscribeToCareerPostings(
  onPostings: (postings: CareerPosting[]) => void
): () => void {
  return onSnapshot(
    collection(db, CAREER_POSTINGS_COLLECTION),
    (snap) => {
      if (snap.empty) return;
      onPostings(
        sortCareerPostings(
          snap.docs.map((docSnap) =>
            mapFirestoreCareerPosting(docSnap.id, docSnap.data() as Record<string, unknown>)
          )
        )
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, CAREER_POSTINGS_COLLECTION);
    }
  );
}

export async function saveCareerPosting(
  input: Omit<CareerPosting, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  existingPostings: CareerPosting[]
): Promise<CareerPosting[]> {
  const payload = {
    title: input.title.trim(),
    slug: slugifyBlogTitle(input.slug || input.title),
    opportunityType: input.opportunityType,
    department: input.department.trim(),
    location: input.location.trim(),
    workMode: input.workMode,
    employmentType: input.employmentType.trim(),
    compensation: input.compensation.trim(),
    duration: input.duration.trim(),
    summary: input.summary.trim(),
    responsibilities: input.responsibilities.map((item) => item.trim()).filter(Boolean).slice(0, 10),
    requirements: input.requirements.map((item) => item.trim()).filter(Boolean).slice(0, 10),
    status: input.status,
    featured: Boolean(input.featured),
    sortOrder:
      typeof input.sortOrder === 'number' && Number.isFinite(input.sortOrder)
        ? Math.max(0, Math.min(1000, Math.round(input.sortOrder)))
        : existingPostings.length,
  };

  const validationError = validateCareerPostingInput(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  const isUpdate =
    Boolean(input.id) && existingPostings.some((item) => item.id === input.id);
  const res = await apiRequest<{ posting: CareerPosting; careerPostings: CareerPosting[] }>(
    isUpdate && input.id
      ? `/api/admin/careers/${encodeURIComponent(input.id)}`
      : '/api/admin/careers',
    {
      method: isUpdate ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    }
  );

  if (isAuthorizedAdmin(auth.currentUser) && res.posting?.id) {
    const docRef = doc(db, CAREER_POSTINGS_COLLECTION, res.posting.id);
    const path = `${CAREER_POSTINGS_COLLECTION}/${res.posting.id}`;
    try {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        await updateDoc(docRef, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(docRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  return sortCareerPostings(res.careerPostings ?? []);
}

export async function deleteCareerPosting(
  postingId: string,
  _existingPostings: CareerPosting[]
): Promise<CareerPosting[]> {
  const res = await apiRequest<{ careerPostings: CareerPosting[] }>(
    `/api/admin/careers/${encodeURIComponent(postingId)}`,
    { method: 'DELETE' }
  );

  if (isAuthorizedAdmin(auth.currentUser)) {
    const docRef = doc(db, CAREER_POSTINGS_COLLECTION, postingId);
    const path = `${CAREER_POSTINGS_COLLECTION}/${postingId}`;
    try {
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  return sortCareerPostings(res.careerPostings ?? []);
}

function mapFirestoreCareerEnquiry(
  id: string,
  data: Record<string, unknown>
): CareerEnquiry {
  const nowIso = new Date().toISOString();
  const oppRaw = String(data.opportunityType ?? 'general');
  const opportunityType: CareerEnquiryType =
    oppRaw === 'job' || oppRaw === 'internship' ? oppRaw : 'general';
  const statusRaw = String(data.status ?? 'new');
  const status: CareerEnquiryStatus =
    statusRaw === 'reviewing' ||
    statusRaw === 'shortlisted' ||
    statusRaw === 'rejected' ||
    statusRaw === 'hired'
      ? statusRaw
      : 'new';

  return {
    id,
    referenceId: String(data.referenceId ?? id).slice(0, 32),
    opportunityType,
    postingId: String(data.postingId ?? '').slice(0, 128),
    postingTitle: String(data.postingTitle ?? 'General Career Enquiry').slice(0, 120),
    status,
    fullName: String(data.fullName ?? '').slice(0, 100),
    email: String(data.email ?? '').slice(0, 120),
    phone: String(data.phone ?? '').slice(0, 28),
    location: String(data.location ?? '').slice(0, 80),
    portfolioUrl: String(data.portfolioUrl ?? '').slice(0, 300),
    experienceSummary: String(data.experienceSummary ?? '').slice(0, 120),
    coverMessage: String(data.coverMessage ?? '').slice(0, 2000),
    adminNotes: String(data.adminNotes ?? '').slice(0, 1000),
    createdAt: parseFirestoreTimestamp(data.createdAt, nowIso),
    updatedAt: parseFirestoreTimestamp(data.updatedAt, nowIso),
  };
}

export async function submitCareerEnquiry(
  values: CareerFormValues
): Promise<CareerEnquiry> {
  const payload: CareerFormValues = {
    opportunityType: values.opportunityType,
    postingId: values.postingId.trim(),
    postingTitle: values.postingTitle.trim() || 'General Career / Internship Enquiry',
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    location: values.location.trim(),
    portfolioUrl: values.portfolioUrl.trim(),
    experienceSummary: values.experienceSummary.trim(),
    coverMessage: values.coverMessage.trim(),
  };

  const validationError = validateCareerEnquiryInput(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const enquiryId = `car-${Date.now()}-${randomSuffix}`;
  const referenceId = `CR-${Math.floor(10000 + Math.random() * 89999)}`;
  const nowIso = new Date().toISOString();

  let serverRecord: CareerEnquiry | null = null;
  let serverError: unknown = null;
  try {
    const res = await apiRequest<{ enquiry: CareerEnquiry }>('/api/careers/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        id: enquiryId,
        referenceId,
        ...payload,
      }),
    });
    serverRecord = res.enquiry;
  } catch (err) {
    serverError = err;
  }

  const targetId = serverRecord?.id || enquiryId;
  const targetRefId = serverRecord?.referenceId || referenceId;

  let cloudSaved = false;
  try {
    await setDoc(doc(db, CAREER_ENQUIRIES_COLLECTION, targetId), {
      referenceId: targetRefId,
      opportunityType: payload.opportunityType,
      postingId: payload.postingId,
      postingTitle: payload.postingTitle,
      status: 'new',
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      location: payload.location,
      portfolioUrl: payload.portfolioUrl,
      experienceSummary: payload.experienceSummary,
      coverMessage: payload.coverMessage,
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    cloudSaved = true;
  } catch {
    // Allow Express server persistence if Firestore network is temporarily unavailable
  }

  if (!serverRecord && !cloudSaved) {
    throw serverError instanceof Error
      ? serverError
      : new Error('Unable to record your application right now. Please try again.');
  }

  return (
    serverRecord ?? {
      id: targetId,
      referenceId: targetRefId,
      opportunityType: payload.opportunityType,
      postingId: payload.postingId,
      postingTitle: payload.postingTitle,
      status: 'new',
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      location: payload.location,
      portfolioUrl: payload.portfolioUrl,
      experienceSummary: payload.experienceSummary,
      coverMessage: payload.coverMessage,
      adminNotes: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    }
  );
}

export async function fetchAdminCareerEnquiries(): Promise<CareerEnquiry[]> {
  const res = await apiRequest<{ enquiries: CareerEnquiry[] }>('/api/admin/career-enquiries');
  return sortCareerEnquiries(res.enquiries ?? []);
}

export async function fetchCareerEnquiriesFromFirestore(): Promise<CareerEnquiry[]> {
  if (!isAuthorizedAdmin(auth.currentUser)) {
    return [];
  }
  try {
    const q = query(
      collection(db, CAREER_ENQUIRIES_COLLECTION),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return sortCareerEnquiries(
      snap.docs.map((docSnap) =>
        mapFirestoreCareerEnquiry(docSnap.id, docSnap.data() as Record<string, unknown>)
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CAREER_ENQUIRIES_COLLECTION);
  }
}

export function subscribeToCareerEnquiries(
  onEnquiries: (enquiries: CareerEnquiry[]) => void
): () => void {
  if (!isAuthorizedAdmin(auth.currentUser)) {
    return () => undefined;
  }
  const q = query(
    collection(db, CAREER_ENQUIRIES_COLLECTION),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onEnquiries(
        sortCareerEnquiries(
          snap.docs.map((docSnap) =>
            mapFirestoreCareerEnquiry(docSnap.id, docSnap.data() as Record<string, unknown>)
          )
        )
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, CAREER_ENQUIRIES_COLLECTION);
    }
  );
}

export async function updateAdminCareerEnquiry(
  enquiry: CareerEnquiry,
  updates: {
    status?: CareerEnquiryStatus;
    opportunityType?: CareerEnquiryType;
    adminNotes?: string;
  },
  existingEnquiries: CareerEnquiry[]
): Promise<CareerEnquiry[]> {
  const validationError = validateCareerEnquiryUpdateInput(updates);
  if (validationError) {
    throw new Error(validationError);
  }

  const nextUpdated: CareerEnquiry = {
    ...enquiry,
    status: updates.status ?? enquiry.status,
    opportunityType: updates.opportunityType ?? enquiry.opportunityType,
    adminNotes:
      updates.adminNotes !== undefined
        ? updates.adminNotes.trim().slice(0, 1000)
        : enquiry.adminNotes ?? '',
    updatedAt: new Date().toISOString(),
  };

  const hasGoogleAdmin = isAuthorizedAdmin(auth.currentUser);
  let nextList = sortCareerEnquiries(
    existingEnquiries.map((item) => (item.id === enquiry.id ? nextUpdated : item))
  );

  let serverUpdated = false;
  try {
    const res = await apiRequest<{ enquiry: CareerEnquiry; enquiries: CareerEnquiry[] }>(
      `/api/admin/career-enquiries/${encodeURIComponent(enquiry.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          status: nextUpdated.status,
          opportunityType: nextUpdated.opportunityType,
          adminNotes: nextUpdated.adminNotes,
        }),
      }
    );
    nextList = sortCareerEnquiries(res.enquiries);
    serverUpdated = true;
  } catch (err) {
    if (!hasGoogleAdmin) {
      throw err;
    }
  }

  if (hasGoogleAdmin) {
    const docRef = doc(db, CAREER_ENQUIRIES_COLLECTION, enquiry.id);
    const path = `${CAREER_ENQUIRIES_COLLECTION}/${enquiry.id}`;
    try {
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        await updateDoc(docRef, {
          status: nextUpdated.status,
          opportunityType: nextUpdated.opportunityType,
          adminNotes: nextUpdated.adminNotes ?? '',
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      if (!serverUpdated) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }

  return nextList;
}

export async function deleteAdminCareerEnquiry(
  enquiryId: string,
  existingEnquiries: CareerEnquiry[]
): Promise<CareerEnquiry[]> {
  const hasGoogleAdmin = isAuthorizedAdmin(auth.currentUser);
  let nextList = sortCareerEnquiries(
    existingEnquiries.filter((item) => item.id !== enquiryId)
  );

  let serverDeleted = false;
  try {
    const res = await apiRequest<{ enquiries: CareerEnquiry[] }>(
      `/api/admin/career-enquiries/${encodeURIComponent(enquiryId)}`,
      { method: 'DELETE' }
    );
    nextList = sortCareerEnquiries(res.enquiries);
    serverDeleted = true;
  } catch (err) {
    if (!hasGoogleAdmin) {
      throw err;
    }
  }

  if (hasGoogleAdmin) {
    const docRef = doc(db, CAREER_ENQUIRIES_COLLECTION, enquiryId);
    const path = `${CAREER_ENQUIRIES_COLLECTION}/${enquiryId}`;
    try {
      await deleteDoc(docRef);
    } catch (error) {
      if (!serverDeleted) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    }
  }

  return nextList;
}


