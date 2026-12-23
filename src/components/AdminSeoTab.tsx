import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  Globe,
  RotateCcw,
  SearchCheck,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  optimizeImageFileForFirestore,
  resetSiteSeoSettings,
  saveSiteSeoSettings,
} from '../services/adminStore';
import type {
  PublicSeoRouteKey,
  SiteBranding,
  SiteSeoSettings,
} from '../types/galaxyMail';
import { normalizeAdsensePublisherId } from '../utils/galaxyMailLogic';
import { GoogleSeoPreviewSection } from './GoogleSeoPreviewSection';

interface AdminSeoTabProps {
  seoSettings: SiteSeoSettings;
  branding?: SiteBranding;
  publishedPostCount: number;
  isBusy: boolean;
  onSetBusy: (busy: boolean) => void;
  onStatusNotice: (notice: { ok: boolean; message: string } | null) => void;
  onSeoSettingsChange: (seo: SiteSeoSettings) => void;
}

const PAGE_LABELS: { key: PublicSeoRouteKey; label: string }[] = [
  { key: '/', label: 'Home (/)' },
  { key: '/features', label: 'Features' },
  { key: '/dashboard', label: 'Dashboard' },
  { key: '/pricing', label: 'Pricing' },
  { key: '/careers', label: 'Careers' },
  { key: '/blog', label: 'Blog Index' },
  { key: '/support', label: 'Support' },
  { key: '/about', label: 'About' },
  { key: '/privacy-policy', label: 'Privacy Policy' },
  { key: '/terms', label: 'Terms' },
  { key: '/editorial-policy', label: 'Editorial Policy' },
];

export function AdminSeoTab({
  seoSettings,
  branding,
  publishedPostCount,
  isBusy,
  onSetBusy,
  onStatusNotice,
  onSeoSettingsChange,
}: AdminSeoTabProps) {
  const [draft, setDraft] = useState<SiteSeoSettings>(seoSettings);
  const [selectedPage, setSelectedPage] = useState<PublicSeoRouteKey>('/');
  const [isOptimizingOg, setIsOptimizingOg] = useState(false);

  useEffect(() => {
    setDraft(seoSettings);
  }, [seoSettings]);

  const activePage = draft.pages[selectedPage] ?? draft.pages['/'];

  const updatePageField = (
    field: 'title' | 'description' | 'keywords' | 'ogImageUrl',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [selectedPage]: {
          ...prev.pages[selectedPage],
          [field]: value,
        },
      },
    }));
  };

  const handleOgUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    onStatusNotice(null);
    setIsOptimizingOg(true);
    try {
      const optimized = await optimizeImageFileForFirestore(file, {
        maxWidth: 1200,
      });
      setDraft((prev) => ({ ...prev, defaultOgImageUrl: optimized }));
      onStatusNotice({
        ok: true,
        message: `Prepared default social OG image "${file.name}" (${Math.round(
          optimized.length / 1024
        )} KB). Save Site SEO to publish.`,
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message:
          error instanceof Error ? error.message : 'Could not optimize social image.',
      });
    } finally {
      setIsOptimizingOg(false);
      event.target.value = '';
    }
  };

  const normalizedPubId = normalizeAdsensePublisherId(draft.adsensePublisherId);
  const hasValidPublisherId = /^ca-pub-\d{10,20}$/.test(normalizedPubId);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const normalizedDraft: SiteSeoSettings = {
        ...draft,
        adsensePublisherId: normalizedPubId,
      };
      const saved = await saveSiteSeoSettings(normalizedDraft);
      onSeoSettingsChange(saved);
      onStatusNotice({
        ok: true,
        message:
          'Saved Google SEO defaults, AdSense publisher configuration, ads.txt, and per-page meta overrides.',
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message:
          error instanceof Error ? error.message : 'Unable to save Site SEO settings.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  const handleReset = async () => {
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const restored = await resetSiteSeoSettings();
      onSeoSettingsChange(restored);
      setDraft(restored);
      onStatusNotice({
        ok: true,
        message: 'Restored default GalaxyMail SEO configuration.',
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message: error instanceof Error ? error.message : 'Unable to reset SEO defaults.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 gap-8 xl:grid-cols-12">
      {/* Left: Global SEO & Search Console Config */}
      <div className="min-w-0 space-y-4 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-6 dark:border-[#2F3550] dark:bg-[#1D2134]">
        <div className="flex items-center gap-2">
          <Globe
            className="h-5 w-5 text-[#736A0E] dark:text-[#D4C84A]"
            aria-hidden="true"
          />
          <h2 className="font-display text-xl font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
            Global Google SEO &amp; Indexing
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="admin-seo-sitename"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Site Name
            </label>
            <input
              id="admin-seo-sitename"
              type="text"
              value={draft.siteName}
              onChange={(e) => setDraft({ ...draft, siteName: e.target.value })}
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-seo-suffix"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Title Suffix
            </label>
            <input
              id="admin-seo-suffix"
              type="text"
              value={draft.titleSuffix}
              onChange={(e) => setDraft({ ...draft, titleSuffix: e.target.value })}
              placeholder="— GalaxyMail"
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-seo-baseurl"
            className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
          >
            Canonical Production Domain (leave blank for automatic detection)
          </label>
          <input
            id="admin-seo-baseurl"
            type="text"
            value={draft.baseUrl}
            onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
            placeholder="https://scriptgalaxy.in"
            className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="admin-seo-default-desc"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Fallback Meta Description
            </label>
            <span className="font-mono text-[11px] text-[#646775] dark:text-[#A0A5B8]">
              {draft.defaultDescription.length}/160
            </span>
          </div>
          <textarea
            id="admin-seo-default-desc"
            rows={2}
            value={draft.defaultDescription}
            onChange={(e) =>
              setDraft({ ...draft, defaultDescription: e.target.value })
            }
            className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] p-3 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="admin-seo-gsc"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Google Search Console Verification
            </label>
            <input
              id="admin-seo-gsc"
              type="text"
              value={draft.googleSiteVerification}
              onChange={(e) =>
                setDraft({ ...draft, googleSiteVerification: e.target.value })
              }
              placeholder="Verification meta token"
              className="font-mono mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-seo-twitter"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Twitter / X Handle
            </label>
            <input
              id="admin-seo-twitter"
              type="text"
              value={draft.twitterHandle}
              onChange={(e) => setDraft({ ...draft, twitterHandle: e.target.value })}
              placeholder="@galaxymailio"
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="admin-seo-org-name"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Organization Schema Name
            </label>
            <input
              id="admin-seo-org-name"
              type="text"
              value={draft.organizationName}
              onChange={(e) =>
                setDraft({ ...draft, organizationName: e.target.value })
              }
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-seo-org-email"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Organization Contact Email
            </label>
            <input
              id="admin-seo-org-email"
              type="email"
              value={draft.organizationEmail}
              onChange={(e) =>
                setDraft({ ...draft, organizationEmail: e.target.value })
              }
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label
              htmlFor="admin-seo-og-file"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Default Social OG Image
            </label>
            <label
              htmlFor="admin-seo-og-file"
              className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-dashed border-[#A59B22] bg-[#FFFBEF] px-3 py-2 text-xs font-semibold text-[#181C2E] transition-colors hover:bg-[#F3EDE0] dark:border-[#D4C84A]/60 dark:bg-[#161928] dark:text-[#F7F3E9] dark:hover:bg-[#23283F]"
            >
              <Upload
                className="h-3.5 w-3.5 text-[#736A0E] dark:text-[#D4C84A]"
                aria-hidden="true"
              />
              <span>{isOptimizingOg ? 'Preparing...' : 'Upload OG Card'}</span>
            </label>
            <input
              id="admin-seo-og-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleOgUpload}
              className="sr-only"
            />
          </div>

          <div className="sm:col-span-7">
            <label
              htmlFor="admin-seo-og-url"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Default OG Image URL
            </label>
            <input
              id="admin-seo-og-url"
              type="text"
              value={draft.defaultOgImageUrl}
              onChange={(e) =>
                setDraft({ ...draft, defaultOgImageUrl: e.target.value })
              }
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 rounded-sm border border-[#E5DEC9] bg-[#FAF6EA] p-3 text-xs font-medium text-[#181C2E] dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#EAE6D7]">
          <input
            type="checkbox"
            checked={draft.allowIndexing}
            onChange={(e) =>
              setDraft({ ...draft, allowIndexing: e.target.checked })
            }
            className="h-4 w-4 accent-[#A59B22]"
          />
          <span>
            Allow Google &amp; search crawlers to index public pages and sitemap.xml
          </span>
        </label>

        {/* Google AdSense Verification & ads.txt Controls */}
        <div className="space-y-3 rounded-sm border border-[#DED6C1] bg-[#FAF6EA] p-4 dark:border-[#2F3550] dark:bg-[#161928]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-[#736A0E] dark:text-[#D4C84A]"
                aria-hidden="true"
              />
              <h3 className="font-display text-base font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
                Google AdSense &amp; ads.txt
              </h3>
            </div>
            <span
              className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold ${
                hasValidPublisherId
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {hasValidPublisherId ? 'Publisher ID Linked' : 'Pending Publisher ID'}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#4A4D5A] dark:text-[#C5C8D8]">
            Enter your Google AdSense Publisher ID (<code className="font-mono">ca-pub-...</code>)
            to inject site verification tags, serve <code className="font-mono">/ads.txt</code>, and
            optionally enable Auto Ads on indexable public pages (excluded from <code className="font-mono">/admin</code>).
          </p>

          <div>
            <label
              htmlFor="admin-seo-adsense-id"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Google AdSense Publisher ID
            </label>
            <input
              id="admin-seo-adsense-id"
              type="text"
              value={draft.adsensePublisherId || ''}
              onChange={(e) =>
                setDraft({ ...draft, adsensePublisherId: e.target.value })
              }
              placeholder="ca-pub-1234567890123456"
              className="font-mono mt-1 w-full rounded-sm border border-[#DED6C1] bg-white px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs font-medium text-[#181C2E] dark:text-[#EAE6D7]">
            <input
              id="admin-seo-adsense-autoads"
              type="checkbox"
              checked={Boolean(draft.adsenseAutoAdsEnabled)}
              onChange={(e) =>
                setDraft({ ...draft, adsenseAutoAdsEnabled: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 accent-[#A59B22]"
            />
            <span>
              Enable Google AdSense Auto Ads script on indexable content pages
              (automatically disabled on <code className="font-mono">/admin</code> &amp; 404 pages)
            </span>
          </label>

          <div>
            <label
              htmlFor="admin-seo-adstxt-custom"
              className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
            >
              Custom ads.txt Lines (optional)
            </label>
            <textarea
              id="admin-seo-adstxt-custom"
              rows={2}
              value={draft.adsTxtCustomEntries || ''}
              onChange={(e) =>
                setDraft({ ...draft, adsTxtCustomEntries: e.target.value })
              }
              placeholder="# Additional authorized seller lines (google.com line is generated automatically)"
              className="font-mono mt-1 w-full rounded-sm border border-[#DED6C1] bg-white p-2.5 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#1D2134] dark:text-[#F7F3E9]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="submit"
            disabled={isBusy || isOptimizingOg}
            className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60 dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]"
          >
            Save Site SEO &amp; Meta Overrides
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleReset()}
            className="gm-btn inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-sm border border-[#DED6C1] px-4 py-2.5 text-xs font-semibold text-[#4A4D5A] hover:bg-[#F3EDE0] dark:border-[#2F3550] dark:text-[#C5C8D8]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset SEO Defaults</span>
          </button>
        </div>
      </div>

      {/* Right: Per-Page SEO Overrides + Crawler Files */}
      <div className="min-w-0 space-y-6 xl:col-span-6">
        {/* Google Search & AdSense Crawler Status */}
        <div className="rounded-md border border-[#E2DAC3] bg-white p-6 dark:border-[#2F3550] dark:bg-[#1D2134]">
          <div className="flex items-center gap-2">
            <SearchCheck
              className="h-5 w-5 text-[#736A0E] dark:text-[#D4C84A]"
              aria-hidden="true"
            />
            <h3 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
              Googlebot Crawl, AdSense &amp; Structured Data
            </h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#4A4D5A] dark:text-[#C5C8D8]">
            Every public route now serves server-rendered semantic HTML inside{' '}
            <code className="font-mono">&lt;div id=&quot;root&quot;&gt;</code>, full head meta tags,
            canonical URLs, Schema.org JSON-LD, and XML sitemaps across{' '}
            <strong>11 public routes</strong> + <strong>{publishedPostCount}</strong> published
            blog guide(s). <code className="font-mono">/admin</code> is strictly{' '}
            <code className="font-mono">noindex, nofollow</code>.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-xs font-semibold text-[#181C2E] transition-colors hover:border-[#A59B22] dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9] dark:hover:border-[#D4C84A]"
            >
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span className="font-mono">/sitemap.xml</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-[#736A0E] dark:text-[#D4C84A]" aria-hidden="true" />
            </a>

            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-xs font-semibold text-[#181C2E] transition-colors hover:border-[#A59B22] dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9] dark:hover:border-[#D4C84A]"
            >
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span className="font-mono">/robots.txt</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-[#736A0E] dark:text-[#D4C84A]" aria-hidden="true" />
            </a>

            <a
              href="/ads.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-xs font-semibold text-[#181C2E] transition-colors hover:border-[#A59B22] dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9] dark:hover:border-[#D4C84A]"
            >
              <span className="flex items-center gap-1.5">
                {hasValidPublisherId ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <CircleAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                )}
                <span className="font-mono">/ads.txt</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-[#736A0E] dark:text-[#D4C84A]" aria-hidden="true" />
            </a>
          </div>

          <ul className="mt-4 space-y-1.5 border-t border-[#EAE2CC] pt-3 text-xs text-[#4A4D5A] dark:border-[#2F3550] dark:text-[#C5C8D8]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                Googlebot &amp; <code className="font-mono">Mediapartners-Google</code> allowed across all 11 routes
              </span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                Mandatory policy pages live: <code className="font-mono">/about</code>,{' '}
                <code className="font-mono">/privacy-policy</code>, <code className="font-mono">/terms</code>,{' '}
                <code className="font-mono">/editorial-policy</code>
              </span>
            </li>
            <li className="flex items-center gap-2">
              {publishedPostCount >= 6 ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : (
                <CircleAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
              )}
              <span>
                {publishedPostCount} published editorial engineering guide(s) crawlable as full HTML
              </span>
            </li>
            <li className="flex items-center gap-2">
              {hasValidPublisherId ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : (
                <CircleAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
              )}
              <span>
                {hasValidPublisherId
                  ? `AdSense verified as ${normalizedPubId} (${draft.adsenseAutoAdsEnabled ? 'Auto Ads ON' : 'Meta Verification Only'})`
                  : 'Add your ca-pub-... Publisher ID above once approved in Google AdSense'}
              </span>
            </li>
          </ul>
        </div>

        {/* Per-Page SEO Overrides */}
        <div className="space-y-4 rounded-md border border-[#E2DAC3] bg-white p-6 dark:border-[#2F3550] dark:bg-[#1D2134]">
          <h3 className="font-display text-lg font-semibold text-[#181C2E] dark:text-[#F7F3E9]">
            Per-Page SEO Metadata
          </h3>

          <div className="flex flex-wrap gap-1.5">
            {PAGE_LABELS.map((item) => {
              const active = selectedPage === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedPage(item.key)}
                  className={`rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border border-[#A59B22] bg-[#181C2E] text-white dark:border-[#D4C84A] dark:bg-[#B8AD28] dark:text-[#161928]'
                      : 'border border-[#DED6C1] bg-[#FFFBEF] text-[#4A4D5A] hover:border-[#A59B22] dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#C5C8D8]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="admin-seo-page-title"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Page Title ({selectedPage})
              </label>
              <span className="font-mono text-[11px] text-[#646775] dark:text-[#A0A5B8]">
                {activePage.title.length}/60 ideal
              </span>
            </div>
            <input
              id="admin-seo-page-title"
              type="text"
              value={activePage.title}
              onChange={(e) => updatePageField('title', e.target.value)}
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="admin-seo-page-desc"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Page Meta Description
              </label>
              <span className="font-mono text-[11px] text-[#646775] dark:text-[#A0A5B8]">
                {activePage.description.length}/160 ideal
              </span>
            </div>
            <textarea
              id="admin-seo-page-desc"
              rows={3}
              value={activePage.description}
              onChange={(e) => updatePageField('description', e.target.value)}
              className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] p-3 text-xs leading-relaxed text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="admin-seo-page-keywords"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Keywords (comma-separated)
              </label>
              <input
                id="admin-seo-page-keywords"
                type="text"
                value={activePage.keywords || ''}
                onChange={(e) => updatePageField('keywords', e.target.value)}
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-seo-page-og"
                className="block text-xs font-medium text-[#4A4D5A] dark:text-[#C5C8D8]"
              >
                Page OG Image URL (optional)
              </label>
              <input
                id="admin-seo-page-og"
                type="text"
                value={activePage.ogImageUrl || ''}
                onChange={(e) => updatePageField('ogImageUrl', e.target.value)}
                className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-xs text-[#181C2E] focus:border-[#A59B22] focus:outline-none dark:border-[#2F3550] dark:bg-[#161928] dark:text-[#F7F3E9]"
              />
            </div>
          </div>

          {/* Live Google SERP Preview */}
          <GoogleSeoPreviewSection
            seoSettings={draft}
            branding={branding}
            routeKey={selectedPage}
          />
        </div>
      </div>
    </form>
  );
}
