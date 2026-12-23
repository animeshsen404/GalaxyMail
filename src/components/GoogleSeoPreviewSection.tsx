import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Monitor,
  MoreVertical,
  RotateCcw,
  Search,
  Settings2,
  Smartphone,
} from 'lucide-react';
import { DEFAULT_SITE_BRANDING } from '../config/platformConfig';
import { saveSiteSeoSettings } from '../services/adminStore';
import type {
  PublicSeoRouteKey,
  SiteBranding,
  SiteSeoSettings,
} from '../types/galaxyMail';
import {
  evaluateGoogleSerpPreview,
  resolveRouteSeoMeta,
  type SerpLengthStatus,
} from '../utils/seoEngine';

interface GoogleSeoPreviewSectionProps {
  seoSettings: SiteSeoSettings;
  branding?: SiteBranding;
  routeKey?: PublicSeoRouteKey;
  allowInlineHomepageEdit?: boolean;
  isBusy?: boolean;
  onSetBusy?: (busy: boolean) => void;
  onStatusNotice?: (notice: { ok: boolean; message: string } | null) => void;
  onSeoSettingsChange?: (seo: SiteSeoSettings) => void;
  onOpenFullSeoTab?: () => void;
}

type SerpViewportMode = 'desktop' | 'mobile';

function getLengthBadgeProps(
  status: SerpLengthStatus,
  idealRange: string
): { label: string; className: string; isHealthy: boolean } {
  switch (status) {
    case 'optimal':
      return {
        label: `Optimal (${idealRange})`,
        className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        isHealthy: true,
      };
    case 'short':
      return {
        label: `Short — aim for ${idealRange}`,
        className: 'border-amber-200 bg-amber-50 text-amber-800',
        isHealthy: false,
      };
    case 'long':
      return {
        label: `May truncate on Google (${idealRange})`,
        className: 'border-amber-300 bg-amber-50 text-amber-900',
        isHealthy: false,
      };
  }
}

export function GoogleSeoPreviewSection({
  seoSettings,
  branding = DEFAULT_SITE_BRANDING,
  routeKey = '/',
  allowInlineHomepageEdit = false,
  isBusy = false,
  onSetBusy,
  onStatusNotice,
  onSeoSettingsChange,
  onOpenFullSeoTab,
}: GoogleSeoPreviewSectionProps) {
  const [draft, setDraft] = useState<SiteSeoSettings>(seoSettings);
  const [viewport, setViewport] = useState<SerpViewportMode>('desktop');
  const [faviconError, setFaviconError] = useState(false);

  useEffect(() => {
    setDraft(seoSettings);
  }, [seoSettings]);

  useEffect(() => {
    setFaviconError(false);
  }, [branding.logoUrl]);

  const activeData = allowInlineHomepageEdit ? draft : seoSettings;
  const activeRoute: PublicSeoRouteKey = allowInlineHomepageEdit ? '/' : routeKey;
  const currentOrigin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : undefined;

  const resolvedMeta = resolveRouteSeoMeta({
    pathname: activeRoute,
    seo: activeData,
    blogPosts: [],
    origin: currentOrigin,
  });

  const serp = evaluateGoogleSerpPreview(resolvedMeta);
  const titleBadge = getLengthBadgeProps(serp.titleStatus, '25–60 chars');
  const descBadge = getLengthBadgeProps(serp.descriptionStatus, '70–160 chars');

  const homepagePage = draft.pages['/'] ?? {
    title: '',
    description: '',
    keywords: '',
    ogImageUrl: '',
  };

  const siteDisplayName =
    (branding.brandName ?? activeData.siteName ?? 'GalaxyMail').trim() || 'GalaxyMail';

  const hasUnsavedChanges =
    allowInlineHomepageEdit &&
    (homepagePage.title !== seoSettings.pages['/'].title ||
      homepagePage.description !== seoSettings.pages['/'].description ||
      draft.titleSuffix !== seoSettings.titleSuffix ||
      draft.baseUrl !== seoSettings.baseUrl);

  const updateHomepageField = (
    field: 'title' | 'description',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        '/': {
          ...prev.pages['/'],
          [field]: value,
        },
      },
    }));
  };

  const handleSaveHomepageSeo = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!onSetBusy || !onStatusNotice || !onSeoSettingsChange) return;
    onStatusNotice(null);
    onSetBusy(true);
    try {
      const saved = await saveSiteSeoSettings(draft);
      onSeoSettingsChange(saved);
      onStatusNotice({
        ok: true,
        message: 'Saved Homepage SEO title and Google Search snippet description.',
      });
    } catch (error) {
      onStatusNotice({
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : 'Unable to save homepage SEO settings.',
      });
    } finally {
      onSetBusy(false);
    }
  };

  const handleDiscardDraft = () => {
    setDraft(seoSettings);
    onStatusNotice?.(null);
  };

  const serpCardContent = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#736A0E] uppercase">
            SEO Preview · Google Search Results
          </p>
          <p className="mt-0.5 text-xs text-[#4A4D5A]">
            Live simulation of{' '}
            <span className="font-mono font-semibold text-[#181C2E]">
              {activeRoute === '/' ? 'Homepage (/)' : activeRoute}
            </span>{' '}
            as displayed on Google SERP.
          </p>
        </div>

        <div
          role="group"
          aria-label="Google search preview viewport"
          className="inline-flex rounded-sm border border-[#DED6C1] bg-[#FAF6EA] p-0.5"
        >
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            aria-pressed={viewport === 'desktop'}
            className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-semibold transition-colors ${
              viewport === 'desktop'
                ? 'bg-[#181C2E] text-white'
                : 'text-[#4A4D5A] hover:text-[#181C2E]'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            aria-pressed={viewport === 'mobile'}
            className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-semibold transition-colors ${
              viewport === 'mobile'
                ? 'bg-[#181C2E] text-white'
                : 'text-[#4A4D5A] hover:text-[#181C2E]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mobile</span>
          </button>
        </div>
      </div>

      {/* Google Search Result Card Surface */}
      <div className="rounded-md border border-[#DED6C1] bg-[#F4F5F7] p-4 sm:p-5">
        <div
          className={`mx-auto rounded-lg border border-[#DADCE0] bg-white p-4 shadow-[0_1px_4px_rgba(32,33,36,0.08)] transition-all sm:p-5 ${
            viewport === 'mobile' ? 'max-w-[380px]' : 'w-full'
          }`}
        >
          {/* Simulated Google Search Query Bar */}
          <div className="mb-4 flex items-center justify-between gap-2 rounded-full border border-[#DFE1E5] bg-white px-3.5 py-1.5 shadow-[0_1px_3px_rgba(32,33,36,0.06)]">
            <div className="flex min-w-0 items-center gap-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#4285F4]" aria-hidden="true" />
              <span className="truncate text-xs text-[#202124]">
                {siteDisplayName.toLowerCase()} email automation platform
              </span>
            </div>
            <span className="shrink-0 text-[10px] font-medium text-[#70757A]">
              Google Search
            </span>
          </div>

          {/* Organic Result Header: Favicon + Site Name + Breadcrumb */}
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#DADCE0] bg-[#0D111F]">
              {branding.logoUrl && !faviconError ? (
                <img
                  src={branding.logoUrl}
                  alt={siteDisplayName}
                  referrerPolicy="no-referrer"
                  onError={() => setFaviconError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-[11px] font-bold text-white">
                  {siteDisplayName.slice(0, 1).toUpperCase()}
                </span>
              )}
            </span>

            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex items-center gap-1">
                <span className="truncate text-[13px] font-normal text-[#202124]">
                  {siteDisplayName}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[12px] text-[#4D5156]">
                <span className="truncate">{serp.displayBreadcrumb}</span>
                <MoreVertical
                  className="h-3.5 w-3.5 shrink-0 text-[#5F6368]"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {/* Google Blue Headline */}
          <h3
            data-testid="seo-preview-serp-title"
            className={`mt-1.5 font-sans font-normal tracking-normal text-[#1A0DAB] hover:underline ${
              viewport === 'mobile'
                ? 'text-[18px] leading-[1.3]'
                : 'text-[20px] leading-[1.3]'
            }`}
          >
            {serp.previewTitle || 'Add a homepage title to preview'}
          </h3>

          {/* Google Meta Description Snippet */}
          <p
            data-testid="seo-preview-serp-description"
            className="mt-1 font-sans text-[14px] leading-[1.58] text-[#4D5156]"
          >
            {serp.previewDescription ||
              'Add a meta description to preview how Google Search summarizes your homepage.'}
          </p>

          {/* Homepage Sitelinks Preview on Desktop */}
          {activeRoute === '/' && viewport === 'desktop' && (
            <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-[#ECEDEF] pt-3 sm:grid-cols-4">
              {[
                { label: 'Features', hint: 'SPF & DKIM tools' },
                { label: 'Pricing', hint: 'Volume plans' },
                { label: 'Dashboard', hint: 'Delivery logs' },
                { label: 'Blog', hint: 'Deliverability guides' },
              ].map((link) => (
                <div key={link.label} className="min-w-0">
                  <p className="truncate text-[13px] font-normal text-[#1A0DAB]">
                    {link.label}
                  </p>
                  <p className="truncate text-[11px] text-[#5F6368]">{link.hint}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Length & Indexing Diagnostics */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-sm border border-[#E2DAC3] bg-[#FFFBEF] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#4A4D5A]">Title Length</span>
            <span className="font-mono text-[11px] font-semibold text-[#181C2E]">
              {serp.titleLength} chars
            </span>
          </div>
          <p
            className={`mt-1.5 inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-medium ${titleBadge.className}`}
          >
            {titleBadge.isHealthy ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{titleBadge.label}</span>
          </p>
        </div>

        <div className="rounded-sm border border-[#E2DAC3] bg-[#FFFBEF] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#4A4D5A]">
              Description Length
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#181C2E]">
              {serp.descriptionLength} chars
            </span>
          </div>
          <p
            className={`mt-1.5 inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-medium ${descBadge.className}`}
          >
            {descBadge.isHealthy ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{descBadge.label}</span>
          </p>
        </div>

        <div className="rounded-sm border border-[#E2DAC3] bg-[#FFFBEF] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#4A4D5A]">
              Googlebot Status
            </span>
            <Globe className="h-3.5 w-3.5 text-[#736A0E]" aria-hidden="true" />
          </div>
          <p
            className={`mt-1.5 inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-medium ${
              activeData.allowIndexing
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {activeData.allowIndexing ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{activeData.allowIndexing ? 'Indexable (index, follow)' : 'Blocked (noindex)'}</span>
          </p>
        </div>
      </div>
    </div>
  );

  if (!allowInlineHomepageEdit) {
    return (
      <div className="rounded-md border border-[#E2DAC3] bg-white p-5">
        {serpCardContent}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
      {/* Left: Homepage Title & Description Quick Editor */}
      <form
        onSubmit={handleSaveHomepageSeo}
        className="min-w-0 space-y-4 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Search className="h-5 w-5 text-[#736A0E]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-[#181C2E]">
              Homepage SEO Snippet
            </h2>
          </div>
          {hasUnsavedChanges && (
            <span className="rounded-sm border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
              Unsaved preview
            </span>
          )}
        </div>

        <p className="text-xs leading-relaxed text-[#4A4D5A]">
          Edit your homepage title and meta description below to inspect how Google
          Search renders your listing on desktop and mobile devices before saving.
        </p>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="seo-preview-home-title"
              className="block text-xs font-medium text-[#4A4D5A]"
            >
              Homepage Title (<span className="font-mono">/</span>)
            </label>
            <span className="font-mono text-[11px] text-[#646775]">
              {homepagePage.title.length} chars (resolved {serp.titleLength}/60)
            </span>
          </div>
          <input
            id="seo-preview-home-title"
            type="text"
            value={homepagePage.title}
            onChange={(e) => updateHomepageField('title', e.target.value)}
            placeholder="GalaxyMail — Email Marketing & Automation"
            className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="seo-preview-title-suffix"
            className="block text-xs font-medium text-[#4A4D5A]"
          >
            Global Title Suffix (appended when site name is absent)
          </label>
          <input
            id="seo-preview-title-suffix"
            type="text"
            value={draft.titleSuffix}
            onChange={(e) => setDraft({ ...draft, titleSuffix: e.target.value })}
            placeholder="— GalaxyMail"
            className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="seo-preview-home-desc"
              className="block text-xs font-medium text-[#4A4D5A]"
            >
              Homepage Meta Description
            </label>
            <span className="font-mono text-[11px] text-[#646775]">
              {homepagePage.description.length}/160 ideal
            </span>
          </div>
          <textarea
            id="seo-preview-home-desc"
            rows={4}
            value={homepagePage.description}
            onChange={(e) => updateHomepageField('description', e.target.value)}
            placeholder="Send opted-in newsletters and transactional alerts from your own domain..."
            className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] p-3 text-sm leading-relaxed text-[#181C2E] focus:border-[#A59B22] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="seo-preview-base-url"
            className="block text-xs font-medium text-[#4A4D5A]"
          >
            Display Domain / Canonical Base URL
          </label>
          <input
            id="seo-preview-base-url"
            type="text"
            value={draft.baseUrl}
            onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
            placeholder="https://scriptgalaxy.in"
            className="mt-1 w-full rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3 py-2 text-sm text-[#181C2E] focus:border-[#A59B22] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="submit"
            disabled={isBusy}
            className="gm-btn whitespace-nowrap shrink-0 rounded-sm border border-[#A59B22] bg-[#181C2E] px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#252A44] disabled:opacity-60"
          >
            Save Homepage SEO
          </button>

          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="gm-btn inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-sm border border-[#DED6C1] px-3.5 py-2.5 text-xs font-semibold text-[#4A4D5A] hover:bg-[#F3EDE0]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}

          {onOpenFullSeoTab && (
            <button
              type="button"
              onClick={onOpenFullSeoTab}
              className="gm-btn inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-sm border border-[#DED6C1] bg-[#FFFBEF] px-3.5 py-2.5 text-xs font-semibold text-[#181C2E] hover:border-[#A59B22]"
            >
              <Settings2 className="h-3.5 w-3.5 text-[#736A0E]" aria-hidden="true" />
              <span>All Pages &amp; Sitemap</span>
            </button>
          )}
        </div>
      </form>

      {/* Right: Authentic Live Google Search Result Preview */}
      <div className="min-w-0 rounded-md border border-[#E2DAC3] bg-white p-6 xl:col-span-7">
        {serpCardContent}
      </div>
    </div>
  );
}
