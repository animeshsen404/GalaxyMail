import { useCallback, useEffect, useRef, useState } from 'react';
import { type User as FirebaseUser } from 'firebase/auth';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { AboutSection } from './components/AboutSection';
import { AdminPanel } from './components/AdminPanel';
import { BlogSection } from './components/BlogSection';
import { BrandLogoMark } from './components/BrandLogoMark';
import { CareersSection } from './components/CareersSection';
import { ContactSection } from './components/ContactSection';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { DashboardPreview } from './components/DashboardPreview';
import { EditorialPolicySection } from './components/EditorialPolicySection';
import { FeaturesSection } from './components/FeaturesSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { HomeOverviewBand } from './components/HomeOverviewBand';
import { InteractiveMailEffects } from './components/InteractiveMailEffects';
import { EDITORIAL_EASE } from './components/MotionPrimitives';
import { Navbar } from './components/Navbar';
import { PricingSection } from './components/PricingSection';
import { PrivacyPolicySection } from './components/PrivacyPolicySection';
import { TermsSection } from './components/TermsSection';
import { TestimonialsSection } from './components/TestimonialsSection';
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
} from './config/platformConfig';
import { isAuthorizedAdmin } from './lib/firebase';
import {
  fetchAdminCareerEnquiries,
  fetchAdminEnquiries,
  fetchAdminSession,
  fetchCareerEnquiriesFromFirestore,
  fetchCareerPostingsFromFirestore,
  fetchCareerSettingsFromFirestore,
  fetchEnquiriesFromFirestore,
  fetchSiteBrandingFromFirestore,
  fetchStorefrontData,
  fetchSupportSettingsFromFirestore,
  readCachedBranding,
  readCachedCareerSettings,
  readCachedSupportSettings,
  saveBrandingToFirestore,
  subscribeToCareerEnquiries,
  subscribeToCareerPostings,
  subscribeToCareerSettings,
  subscribeToFirebaseAdminAuth,
  subscribeToSiteBranding,
  subscribeToSupportEnquiries,
  subscribeToSupportSettings,
  writeCachedBranding,
  writeCachedCareerSettings,
  writeCachedSupportSettings,
} from './services/adminStore';
import type {
  AdminUser,
  BillingCycle,
  BlogPost,
  CareerEnquiry,
  CareerPosting,
  CareerSettings,
  CatalogProduct,
  DashboardPhoto,
  EnquiryDepartment,
  PricingTier,
  RoutePath,
  SiteBranding,
  SiteSeoSettings,
  SupportEnquiry,
  SupportSettings,
  TestimonialItem,
} from './types/galaxyMail';
import { syncDocumentSeoHead } from './utils/clientHeadSync';
import {
  formatInrAmount,
  formatProductBillingLabel,
  getBlogSlugFromRoute,
  getPublishedBlogPosts,
  isCustomSiteBranding,
  mergeCareerEnquiries,
  mergeCareerPostings,
  mergeSupportEnquiries,
  normalizeCareerSettings,
  normalizeRoute,
  normalizeSupportSettings,
  resolveEffectiveSiteBranding,
  sortCareerPostings,
  upgradeLegacyCatalogProducts,
  upgradeLegacyPricingTiers,
} from './utils/galaxyMailLogic';
import { resolveRouteSeoMeta } from './utils/seoEngine';

function getInitialRoute(): RoutePath {
  if (typeof window !== 'undefined') {
    return normalizeRoute(window.location.pathname);
  }
  return '/';
}

function getInitialBranding(): SiteBranding {
  return readCachedBranding() ?? DEFAULT_SITE_BRANDING;
}

function getInitialSupportSettings(): SupportSettings {
  return readCachedSupportSettings() ?? DEFAULT_SUPPORT_SETTINGS;
}

function getInitialCareerSettings(): CareerSettings {
  return readCachedCareerSettings() ?? DEFAULT_CAREER_SETTINGS;
}

export default function App() {
  const [route, setRoute] = useState<RoutePath>(getInitialRoute);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [selectedPlanTopic, setSelectedPlanTopic] = useState<string | null>(null);
  const [selectedDepartment, setSelectedDepartment] =
    useState<EnquiryDepartment>('support');
  const hasMountedRef = useRef(false);

  // Admin Session State (Express session + Firebase Google Admin persistence)
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [firebaseAdminUser, setFirebaseAdminUser] = useState<FirebaseUser | null>(null);
  const [expressAuthReady, setExpressAuthReady] = useState(false);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);

  // Persistent storefront state (Cloud Firestore + localStorage cache + server fallback)
  const [branding, setBranding] = useState<SiteBranding>(getInitialBranding);
  const cloudBrandingRef = useRef<SiteBranding | null>(null);
  const serverBrandingRef = useRef<SiteBranding | null>(null);
  const autoCloudSeedAttemptedRef = useRef(false);

  const [supportSettings, setSupportSettings] = useState<SupportSettings>(
    getInitialSupportSettings
  );
  const cloudSupportRef = useRef<SupportSettings | null>(null);

  const [enquiries, setEnquiries] = useState<SupportEnquiry[]>([]);
  const expressEnquiriesRef = useRef<SupportEnquiry[]>([]);
  const cloudEnquiriesRef = useRef<SupportEnquiry[]>([]);

  const [careerSettings, setCareerSettings] = useState<CareerSettings>(
    getInitialCareerSettings
  );
  const cloudCareerSettingsRef = useRef<CareerSettings | null>(null);
  const [careerPostings, setCareerPostings] = useState<CareerPosting[]>(
    INITIAL_CAREER_POSTINGS
  );
  const [adminCareerPostings, setAdminCareerPostings] = useState<CareerPosting[]>([]);
  const cloudCareerPostingsRef = useRef<CareerPosting[]>([]);
  const serverCareerPostingsRef = useRef<CareerPosting[]>([]);
  const [careerEnquiries, setCareerEnquiries] = useState<CareerEnquiry[]>([]);
  const expressCareerEnquiriesRef = useRef<CareerEnquiry[]>([]);
  const cloudCareerEnquiriesRef = useRef<CareerEnquiry[]>([]);

  const [dashboardPhotos, setDashboardPhotos] = useState<DashboardPhoto[]>(
    INITIAL_DASHBOARD_PHOTOS
  );
  const [pricingTiers, setPricingTiers] = useState<PricingTier[]>(PRICING_TIERS);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>(
    INITIAL_CATALOG_PRODUCTS
  );
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(TESTIMONIALS);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(INITIAL_BLOG_POSTS);
  const [adminBlogPosts, setAdminBlogPosts] = useState<BlogPost[]>([]);
  const [seoSettings, setSeoSettings] = useState<SiteSeoSettings>(DEFAULT_SITE_SEO);

  useEffect(() => {
    hasMountedRef.current = true;
  }, []);

  const applyResolvedBranding = useCallback(() => {
    const resolved = resolveEffectiveSiteBranding({
      firestoreBranding: cloudBrandingRef.current,
      serverBranding: serverBrandingRef.current,
      cachedBranding: readCachedBranding(),
      defaultBranding: DEFAULT_SITE_BRANDING,
    });
    writeCachedBranding(resolved);
    setBranding(resolved);
    return resolved;
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribeFirebaseAuth = subscribeToFirebaseAdminAuth((fbUser) => {
      if (!active) return;
      setFirebaseAdminUser(isAuthorizedAdmin(fbUser) ? fbUser : null);
      setFirebaseAuthReady(true);
    });

    const unsubscribeCloudBranding = subscribeToSiteBranding((cloudBranding) => {
      if (!active) return;
      cloudBrandingRef.current = cloudBranding;
      writeCachedBranding(cloudBranding);
      setBranding(cloudBranding);
    });

    const unsubscribeCloudSupport = subscribeToSupportSettings((cloudSupport) => {
      if (!active) return;
      cloudSupportRef.current = cloudSupport;
      writeCachedSupportSettings(cloudSupport);
      setSupportSettings(cloudSupport);
    });

    const unsubscribeCloudCareerSettings = subscribeToCareerSettings((cloudCareers) => {
      if (!active) return;
      cloudCareerSettingsRef.current = cloudCareers;
      writeCachedCareerSettings(cloudCareers);
      setCareerSettings(cloudCareers);
    });

    const syncMergedCareerPostings = () => {
      const merged =
        cloudCareerPostingsRef.current.length > 0
          ? mergeCareerPostings(
              cloudCareerPostingsRef.current,
              serverCareerPostingsRef.current
            )
          : serverCareerPostingsRef.current.length > 0
          ? sortCareerPostings(serverCareerPostingsRef.current)
          : INITIAL_CAREER_POSTINGS;
      setCareerPostings(merged);
    };

    const unsubscribeCloudCareerPostings = subscribeToCareerPostings((cloudPostings) => {
      if (!active) return;
      cloudCareerPostingsRef.current = cloudPostings;
      syncMergedCareerPostings();
    });

    void fetchSiteBrandingFromFirestore()
      .then((cloudBranding) => {
        if (!active) return;
        cloudBrandingRef.current = cloudBranding;
        applyResolvedBranding();
      })
      .catch(() => undefined);

    void fetchSupportSettingsFromFirestore()
      .then((cloudSupport) => {
        if (!active || !cloudSupport) return;
        cloudSupportRef.current = cloudSupport;
        writeCachedSupportSettings(cloudSupport);
        setSupportSettings(cloudSupport);
      })
      .catch(() => undefined);

    void fetchCareerSettingsFromFirestore()
      .then((cloudCareers) => {
        if (!active || !cloudCareers) return;
        cloudCareerSettingsRef.current = cloudCareers;
        writeCachedCareerSettings(cloudCareers);
        setCareerSettings(cloudCareers);
      })
      .catch(() => undefined);

    void fetchCareerPostingsFromFirestore()
      .then((cloudPostings) => {
        if (!active || cloudPostings.length === 0) return;
        cloudCareerPostingsRef.current = cloudPostings;
        syncMergedCareerPostings();
      })
      .catch(() => undefined);

    void fetchStorefrontData()
      .then((data) => {
        if (!active) return;
        if (data.branding) {
          serverBrandingRef.current = data.branding;
          applyResolvedBranding();
        }
        setDashboardPhotos(data.dashboardPhotos);
        setPricingTiers(upgradeLegacyPricingTiers(data.pricingTiers).tiers);
        setCatalogProducts(upgradeLegacyCatalogProducts(data.catalogProducts).products);
        if (Array.isArray(data.testimonials)) setTestimonials(data.testimonials);
        if (Array.isArray(data.blogPosts)) setBlogPosts(data.blogPosts);
        if (data.seoSettings) setSeoSettings(data.seoSettings);
        if (data.supportSettings && cloudSupportRef.current === null) {
          const normalizedSupport = normalizeSupportSettings(
            data.supportSettings,
            DEFAULT_SUPPORT_SETTINGS
          );
          writeCachedSupportSettings(normalizedSupport);
          setSupportSettings(normalizedSupport);
        }
        if (data.careerSettings && cloudCareerSettingsRef.current === null) {
          const normalizedCareers = normalizeCareerSettings(
            data.careerSettings,
            DEFAULT_CAREER_SETTINGS
          );
          writeCachedCareerSettings(normalizedCareers);
          setCareerSettings(normalizedCareers);
        }
        if (Array.isArray(data.careerPostings)) {
          serverCareerPostingsRef.current = sortCareerPostings(data.careerPostings);
          syncMergedCareerPostings();
        }
      })
      .catch(() => undefined);

    void fetchAdminSession()
      .then((user) => {
        if (!active) return;
        setCurrentUser(user);
        setExpressAuthReady(true);
      })
      .catch(() => {
        if (!active) return;
        setExpressAuthReady(true);
      });

    return () => {
      active = false;
      unsubscribeFirebaseAuth();
      unsubscribeCloudBranding();
      unsubscribeCloudSupport();
      unsubscribeCloudCareerSettings();
      unsubscribeCloudCareerPostings();
    };
  }, [applyResolvedBranding]);

  // Load & subscribe to Support/Sales and Career enquiries ONLY when signed in as verified Admin
  useEffect(() => {
    let active = true;
    const syncMerged = () => {
      if (!active) return;
      setEnquiries(
        mergeSupportEnquiries(cloudEnquiriesRef.current, expressEnquiriesRef.current)
      );
    };
    const syncMergedCareers = () => {
      if (!active) return;
      setCareerEnquiries(
        mergeCareerEnquiries(
          cloudCareerEnquiriesRef.current,
          expressCareerEnquiriesRef.current
        )
      );
    };

    if (!currentUser && !isAuthorizedAdmin(firebaseAdminUser)) {
      expressEnquiriesRef.current = [];
      cloudEnquiriesRef.current = [];
      setEnquiries([]);
      expressCareerEnquiriesRef.current = [];
      cloudCareerEnquiriesRef.current = [];
      setCareerEnquiries([]);
      return () => {
        active = false;
      };
    }

    if (currentUser) {
      void fetchAdminEnquiries()
        .then((items) => {
          expressEnquiriesRef.current = items;
          syncMerged();
        })
        .catch(() => undefined);
      void fetchAdminCareerEnquiries()
        .then((items) => {
          expressCareerEnquiriesRef.current = items;
          syncMergedCareers();
        })
        .catch(() => undefined);
    }

    let unsubscribeCloudEnquiries: () => void = () => undefined;
    let unsubscribeCloudCareerEnquiries: () => void = () => undefined;
    if (isAuthorizedAdmin(firebaseAdminUser)) {
      unsubscribeCloudEnquiries = subscribeToSupportEnquiries((items) => {
        cloudEnquiriesRef.current = items;
        syncMerged();
      });
      void fetchEnquiriesFromFirestore()
        .then((items) => {
          cloudEnquiriesRef.current = items;
          syncMerged();
        })
        .catch(() => undefined);

      unsubscribeCloudCareerEnquiries = subscribeToCareerEnquiries((items) => {
        cloudCareerEnquiriesRef.current = items;
        syncMergedCareers();
      });
      void fetchCareerEnquiriesFromFirestore()
        .then((items) => {
          cloudCareerEnquiriesRef.current = items;
          syncMergedCareers();
        })
        .catch(() => undefined);
    }

    return () => {
      active = false;
      unsubscribeCloudEnquiries();
      unsubscribeCloudCareerEnquiries();
    };
  }, [currentUser, firebaseAdminUser]);

  // If Google Admin is connected and Cloud Firestore doesn't have a branding doc yet,
  // automatically migrate any existing custom local/server logo into Firestore once.
  useEffect(() => {
    if (
      !firebaseAuthReady ||
      !isAuthorizedAdmin(firebaseAdminUser) ||
      cloudBrandingRef.current !== null ||
      autoCloudSeedAttemptedRef.current
    ) {
      return;
    }
    if (!isCustomSiteBranding(branding, DEFAULT_SITE_BRANDING)) {
      return;
    }
    autoCloudSeedAttemptedRef.current = true;
    void saveBrandingToFirestore(branding)
      .then((saved) => {
        cloudBrandingRef.current = saved;
        setBranding(saved);
      })
      .catch(() => {
        autoCloudSeedAttemptedRef.current = false;
      });
  }, [firebaseAuthReady, firebaseAdminUser, branding]);

  const effectiveAdminUser: AdminUser | null =
    currentUser ??
    (firebaseAdminUser && isAuthorizedAdmin(firebaseAdminUser)
      ? {
          id: firebaseAdminUser.uid,
          username: 'cloud-admin',
          email: firebaseAdminUser.email || 'sharspireanimesh@gmail.com',
          displayName: firebaseAdminUser.displayName || 'GalaxyMail Cloud Admin',
          role: 'Owner',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      : null);

  const authReady = expressAuthReady && firebaseAuthReady;

  const handleBrandingUpdate = useCallback((nextBranding: SiteBranding) => {
    writeCachedBranding(nextBranding);
    serverBrandingRef.current = nextBranding;
    if (cloudBrandingRef.current !== null) {
      cloudBrandingRef.current = nextBranding;
    }
    setBranding(nextBranding);
  }, []);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    try {
      localStorage.removeItem('galaxymail-theme');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const openCareerPostings = careerPostings.filter((item) => item.status === 'open');
    const meta = resolveRouteSeoMeta({
      pathname: route,
      seo: seoSettings,
      blogPosts,
      careerPostings: openCareerPostings,
      origin,
    });
    syncDocumentSeoHead(meta);
  }, [route, seoSettings, blogPosts, careerPostings]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextRoute: RoutePath) => {
    const target = normalizeRoute(nextRoute);
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSupportSettingsUpdate = useCallback(
    (nextSettings: SupportSettings) => {
      writeCachedSupportSettings(nextSettings);
      if (cloudSupportRef.current !== null) {
        cloudSupportRef.current = nextSettings;
      }
      setSupportSettings(nextSettings);
    },
    []
  );

  const handleEnquiriesUpdate = useCallback((nextEnquiries: SupportEnquiry[]) => {
    expressEnquiriesRef.current = nextEnquiries;
    cloudEnquiriesRef.current = nextEnquiries;
    setEnquiries(nextEnquiries);
  }, []);

  const handleCareerSettingsUpdate = useCallback((nextSettings: CareerSettings) => {
    writeCachedCareerSettings(nextSettings);
    if (cloudCareerSettingsRef.current !== null) {
      cloudCareerSettingsRef.current = nextSettings;
    }
    setCareerSettings(nextSettings);
  }, []);

  const handleCareerPostingsUpdate = useCallback((nextPostings: CareerPosting[]) => {
    const sorted = sortCareerPostings(nextPostings);
    setAdminCareerPostings(sorted);
    serverCareerPostingsRef.current = sorted;
    cloudCareerPostingsRef.current = sorted;
    setCareerPostings(sorted);
  }, []);

  const handleCareerEnquiriesUpdate = useCallback((nextEnquiries: CareerEnquiry[]) => {
    expressCareerEnquiriesRef.current = nextEnquiries;
    cloudCareerEnquiriesRef.current = nextEnquiries;
    setCareerEnquiries(nextEnquiries);
  }, []);

  const handleStartTrialClick = () => {
    setSelectedDepartment('sales');
    setSelectedPlanTopic('General Trial & Onboarding');
    navigate('/support');
  };

  const handleSelectPlan = (tier: PricingTier) => {
    setSelectedDepartment('sales');
    setSelectedPlanTopic(`${tier.name} Plan (₹${formatInrAmount(tier.monthlyPrice)}/mo)`);
    navigate('/support');
  };

  const handleSelectProduct = (product: CatalogProduct) => {
    setSelectedDepartment('sales');
    setSelectedPlanTopic(
      `${product.name} (₹${formatInrAmount(product.price)} ${formatProductBillingLabel(product.billingUnit)})`
    );
    navigate('/support');
  };

  if (route === '/admin') {
    return (
      <MotionConfig reducedMotion="user">
        <div className="gm-gloss-canvas flex min-h-screen flex-col overflow-x-clip text-[#111528] dark:text-[#F5F2EA]">
          <header className="gm-gloss-chrome sticky top-0 z-40 border-b border-[#242C47] text-white">
            <div className="mx-auto flex min-h-16 max-w-[1680px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <BrandLogoMark branding={branding} variant="admin" />
                <span className="hidden h-4 w-px shrink-0 bg-[#242C47] sm:inline-block" aria-hidden="true" />
                <span className="hidden items-center gap-1.5 text-xs font-semibold tracking-wide text-[#D6BA59] sm:inline-flex">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Admin Studio</span>
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/');
                  }}
                  className="inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-md border border-[#242C47] bg-[#151B2E] px-3 py-2 text-xs font-medium text-[#E3E7F2] transition-colors hover:border-[#D6BA59] hover:text-white sm:px-3.5"
                >
                  <span>View Public Site</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#D6BA59]" aria-hidden="true" />
                </a>
              </div>
            </div>
          </header>

          <main id="main-content" className="min-w-0 flex-1">
            <AdminPanel
              currentUser={effectiveAdminUser}
              hasExpressSession={Boolean(currentUser)}
              firebaseAdminUser={firebaseAdminUser}
              authReady={authReady}
              branding={branding}
              dashboardPhotos={dashboardPhotos}
              pricingTiers={pricingTiers}
              catalogProducts={catalogProducts}
              testimonials={testimonials}
              blogPosts={adminBlogPosts.length > 0 ? adminBlogPosts : blogPosts}
              seoSettings={seoSettings}
              supportSettings={supportSettings}
              enquiries={enquiries}
              careerSettings={careerSettings}
              careerPostings={
                adminCareerPostings.length > 0 ? adminCareerPostings : careerPostings
              }
              careerEnquiries={careerEnquiries}
              onAuthChange={setCurrentUser}
              onBrandingChange={handleBrandingUpdate}
              onPhotosChange={setDashboardPhotos}
              onTiersChange={setPricingTiers}
              onProductsChange={setCatalogProducts}
              onTestimonialsChange={setTestimonials}
              onBlogPostsChange={(nextPosts) => {
                setAdminBlogPosts(nextPosts);
                setBlogPosts(getPublishedBlogPosts(nextPosts));
              }}
              onSeoSettingsChange={setSeoSettings}
              onSupportSettingsChange={handleSupportSettingsUpdate}
              onEnquiriesChange={handleEnquiriesUpdate}
              onCareerSettingsChange={handleCareerSettingsUpdate}
              onCareerPostingsChange={handleCareerPostingsUpdate}
              onCareerEnquiriesChange={handleCareerEnquiriesUpdate}
              onNavigate={navigate}
            />
          </main>
          <InteractiveMailEffects />
        </div>
      </MotionConfig>
    );
  }

  const isBlogRoute = route === '/blog' || route.startsWith('/blog/');
  const openCareerPostings = careerPostings.filter((item) => item.status === 'open');

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col overflow-x-clip bg-[#FBF9F4] text-[#111528] dark:bg-[#0B0F1E] dark:text-[#F5F2EA]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:border focus:border-[#9A7B22] focus:bg-[#0D111F] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        <Navbar
          activeRoute={route}
          onNavigate={navigate}
          onStartTrialClick={handleStartTrialClick}
          branding={branding}
        />

        <main id="main-content" className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={hasMountedRef.current ? { opacity: 0, y: 6 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: EDITORIAL_EASE }}
            >
              {route === '/' && (
                <>
                  <HeroSection
                    dashboardPhotos={dashboardPhotos}
                    onStartTrialClick={handleStartTrialClick}
                    onSeeHowItWorks={() => {
                      const el = document.getElementById('how-it-works');
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth' });
                      } else {
                        navigate('/features');
                      }
                    }}
                    onNavigate={navigate}
                  />
                  <HomeOverviewBand onNavigate={navigate} />
                  <TestimonialsSection testimonials={testimonials} />
                </>
              )}

              {route === '/features' && <FeaturesSection onNavigate={navigate} />}

              {route === '/dashboard' && (
                <DashboardPreview dashboardPhotos={dashboardPhotos} />
              )}

              {route === '/pricing' && (
                <PricingSection
                  pricingTiers={pricingTiers}
                  catalogProducts={catalogProducts}
                  billingCycle={billingCycle}
                  onChangeBillingCycle={setBillingCycle}
                  onSelectPlan={handleSelectPlan}
                  onSelectProduct={handleSelectProduct}
                />
              )}

              {route === '/careers' && (
                <CareersSection
                  careerSettings={careerSettings}
                  careerPostings={openCareerPostings}
                  onCareerEnquirySubmitted={(created: CareerEnquiry) => {
                    setCareerEnquiries((prev) => mergeCareerEnquiries([created], prev));
                  }}
                />
              )}

              {isBlogRoute && (
                <BlogSection
                  posts={blogPosts}
                  activeSlug={getBlogSlugFromRoute(route)}
                  onNavigate={navigate}
                  onStartTrialClick={handleStartTrialClick}
                />
              )}

              {route === '/support' && (
                <ContactSection
                  selectedPlanTopic={selectedPlanTopic}
                  initialDepartment={selectedDepartment}
                  supportSettings={supportSettings}
                  onEnquirySubmitted={(created) => {
                    setEnquiries((prev) => mergeSupportEnquiries([created], prev));
                  }}
                />
              )}

              {route === '/about' && (
                <AboutSection
                  onNavigate={navigate}
                  branding={branding}
                  supportSettings={supportSettings}
                />
              )}

              {route === '/privacy-policy' && (
                <PrivacyPolicySection
                  onNavigate={navigate}
                  branding={branding}
                  supportSettings={supportSettings}
                />
              )}

              {route === '/terms' && (
                <TermsSection
                  onNavigate={navigate}
                  branding={branding}
                  supportSettings={supportSettings}
                />
              )}

              {route === '/editorial-policy' && (
                <EditorialPolicySection
                  onNavigate={navigate}
                  branding={branding}
                  supportSettings={supportSettings}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer
          onNavigate={navigate}
          branding={branding}
          supportSettings={supportSettings}
        />

        <CookieConsentBanner onNavigate={navigate} />
        <InteractiveMailEffects />
      </div>
    </MotionConfig>
  );
}
