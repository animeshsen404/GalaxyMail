import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Image as ImageIcon,
  Maximize2,
  X,
} from 'lucide-react';
import { INITIAL_DASHBOARD_PHOTOS, PROOF_METRICS } from '../config/platformConfig';
import type { DashboardPhoto, RoutePath } from '../types/galaxyMail';

interface HeroSectionProps {
  dashboardPhotos?: DashboardPhoto[];
  onStartTrialClick: () => void;
  onSeeHowItWorks: () => void;
  onNavigate: (route: RoutePath) => void;
}

type ShowcaseView = 'console' | 'routing';

const AUTH_RECORDS = [
  {
    protocol: 'SPF',
    host: 'mail.yourdomain.com',
    summary: 'v=spf1 include:spf.scriptgalaxy.in ~all',
    status: 'Verified',
  },
  {
    protocol: 'DKIM',
    host: 'gm2026._domainkey',
    summary: '2048-bit RSA · Active key rotation',
    status: 'Verified',
  },
  {
    protocol: 'DMARC',
    host: '_dmarc.yourdomain.com',
    summary: 'v=DMARC1; p=quarantine; rua=dmarc@',
    status: 'Aligned',
  },
] as const;

const ISP_PLACEMENT = [
  { provider: 'Gmail Workspace', rate: 99.6, volume: '18,420' },
  { provider: 'Microsoft 365', rate: 99.1, volume: '12,180' },
  { provider: 'Yahoo & AOL', rate: 98.8, volume: '4,390' },
  { provider: 'Custom Corporate MX', rate: 99.5, volume: '9,610' },
] as const;

const METRIC_CONTEXT = [
  'Across Gmail & Microsoft 365',
  'Guided SPF, DKIM & DMARC',
  'Automated pre-send MX scrub',
  'Unlimited workspace members',
] as const;

export function HeroSection({
  dashboardPhotos = INITIAL_DASHBOARD_PHOTOS,
  onStartTrialClick,
  onSeeHowItWorks,
  onNavigate,
}: HeroSectionProps) {
  const [activeView, setActiveView] = useState<ShowcaseView>('console');
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const orderedPhotos =
    dashboardPhotos.length > 0 ? dashboardPhotos : INITIAL_DASHBOARD_PHOTOS;

  const activePhoto: DashboardPhoto =
    orderedPhotos.find((p) => p.id === selectedPhotoId) ??
    orderedPhotos.find((p) => p.isFeatured) ??
    orderedPhotos[0];

  useEffect(() => {
    setImgError(false);
  }, [activePhoto.imageUrl]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [lightboxOpen]);

  return (
    <section
      id="top"
      className="gm-gloss-canvas border-b border-[#E7E1D3]/90 pt-12 pb-14 sm:pt-16 sm:pb-18 dark:border-[#242C47]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Editorial Value Proposition */}
          <div className="flex min-w-0 flex-col items-start lg:col-span-5">
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-[#9A7B22] dark:bg-[#D6BA59]" aria-hidden="true" />
              <p className="text-xs font-semibold tracking-wide text-[#85691B] dark:text-[#D6BA59]">
                Own-domain email &amp; campaigns
              </p>
            </div>

            <h1 className="font-display mt-4 max-w-lg [text-wrap:balance] text-[clamp(2.25rem,3.6vw,3.35rem)] leading-[1.06] font-semibold tracking-[-0.025em] text-[#111528] dark:text-[#F5F2EA]">
              Send your newsletters and announcements from your own domain.
            </h1>

            <p className="mt-5 max-w-md text-base leading-[1.65] text-[#4D5366] sm:text-[1.075rem] dark:text-[#B8C0D6]">
              Verified sender authentication, pre-scrubbed contact lists, and transparent
              delivery logs unified inside one workspace.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onStartTrialClick}
                className="gm-btn gm-gloss-btn-dark inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-md border border-[#9A7B22]/80 bg-[#0D111F] px-6 py-3.5 text-sm font-semibold text-white hover:border-[#D6BA59] hover:bg-[#19213D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22] dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E] dark:hover:bg-[#E2C96E]"
              >
                <span>Start Free Trial</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <a
                href="#how-it-works"
                onClick={(e) => {
                  e.preventDefault();
                  onSeeHowItWorks();
                }}
                className="group inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 text-sm font-semibold text-[#111528] underline decoration-[#9A7B22]/70 underline-offset-4 transition-colors duration-150 hover:text-[#85691B] hover:decoration-[#85691B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A7B22] dark:text-[#F5F2EA] dark:decoration-[#D6BA59]/70 dark:hover:text-[#D6BA59]"
              >
                <span>See how it works</span>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[#E7E1D3] pt-5 text-xs font-medium text-[#5D6478] dark:border-[#242C47] dark:text-[#98A2BE]">
              <span>SPF, DKIM &amp; DMARC verified</span>
              <span aria-hidden="true" className="text-[#9A7B22] dark:text-[#D6BA59]">
                ·
              </span>
              <span>Dedicated IP ready</span>
              <span aria-hidden="true" className="text-[#9A7B22] dark:text-[#D6BA59]">
                ·
              </span>
              <span>Zero per-seat fees</span>
            </div>
          </div>

          {/* Right Column: Precision Studio Console Frame */}
          <div className="min-w-0 lg:col-span-7">
            <div className="gm-glass-card overflow-hidden rounded-xl border border-white/80 dark:border-[#242C47]">
              {/* Frame Header Bar */}
              <div className="gm-gloss-chrome gm-shine-sweep flex flex-wrap items-center justify-between gap-3 border-b border-[#242C47] px-4 py-3 text-white sm:px-5">
                <div className="flex min-w-0 items-center gap-2 text-xs">
                  <span className="font-mono truncate font-medium text-[#E8E4D8]">
                    console.scriptgalaxy.in
                  </span>
                  <span aria-hidden="true" className="text-[#4F5A7B]">
                    /
                  </span>
                  <span className="truncate font-medium text-[#D6BA59]">
                    {activeView === 'console' ? activePhoto.category : 'DNS & Routing'}
                  </span>
                </div>

                {/* Segmented View Tabs */}
                <div
                  role="tablist"
                  aria-label="Hero product preview mode"
                  className="inline-flex items-center rounded-md border border-[#242C47] bg-[#151B2E] p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'console'}
                    onClick={() => setActiveView('console')}
                    className={`whitespace-nowrap shrink-0 rounded-[5px] px-3 py-1 text-xs transition-all duration-150 ${
                      activeView === 'console'
                        ? 'gm-btn gm-gloss-btn-gold bg-[#D6BA59] font-semibold text-[#0B0F1E]'
                        : 'font-medium text-[#B8C0D6] hover:text-white'
                    }`}
                  >
                    Live Console
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'routing'}
                    onClick={() => setActiveView('routing')}
                    className={`whitespace-nowrap shrink-0 rounded-[5px] px-3 py-1 text-xs transition-all duration-150 ${
                      activeView === 'routing'
                        ? 'gm-btn gm-gloss-btn-gold bg-[#D6BA59] font-semibold text-[#0B0F1E]'
                        : 'font-medium text-[#B8C0D6] hover:text-white'
                    }`}
                  >
                    DNS &amp; Routing
                  </button>
                </div>
              </div>

              {/* Viewport Body */}
              {activeView === 'console' ? (
                <div className="relative flex min-h-[328px] w-full items-center justify-center overflow-hidden bg-[#F7F9FC] dark:bg-[#0F1528]">
                  {!imgError ? (
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      aria-label={`Expand ${activePhoto.title} screenshot`}
                      className="group relative block w-full cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9A7B22]"
                    >
                      <img
                        src={activePhoto.imageUrl}
                        alt={activePhoto.title}
                        referrerPolicy="no-referrer"
                        decoding="async"
                        fetchPriority="high"
                        onError={() => setImgError(true)}
                        className="block h-auto max-h-[388px] w-full object-contain transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.01]"
                      />
                    </button>
                  ) : (
                    <div className="flex min-h-[328px] w-full flex-col items-center justify-center bg-gradient-to-b from-[#FBF9F4] to-[#F4F0E5] p-6 text-center dark:from-[#0D111F] dark:to-[#12182D]">
                      <ImageIcon
                        className="h-8 w-8 text-[#9A7B22] dark:text-[#D6BA59]"
                        aria-hidden="true"
                      />
                      <p className="mt-3 font-medium text-[#111528] dark:text-[#F5F2EA]">
                        {activePhoto.title}
                      </p>
                      <p className="mt-1 max-w-sm text-xs text-[#5D6478] dark:text-[#98A2BE]">
                        {activePhoto.caption}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex min-h-[328px] w-full flex-col justify-between overflow-y-auto bg-white p-5 sm:p-6 dark:bg-[#12182D]">
                  {/* Verified DNS Ledger */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2 pb-3">
                      <h2 className="font-display text-base font-semibold text-[#111528] dark:text-[#F5F2EA]">
                        Domain Authentication Ledger
                      </h2>
                      <span className="font-mono text-xs text-[#5D6478] dark:text-[#98A2BE]">
                        mail.yourdomain.com
                      </span>
                    </div>

                    <div className="divide-y divide-[#EDE7D9] border-y border-[#EDE7D9] dark:divide-[#242C47] dark:border-[#242C47]">
                      {AUTH_RECORDS.map((rec) => (
                        <div
                          key={rec.protocol}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="font-mono w-12 shrink-0 font-semibold text-[#111528] dark:text-white">
                              {rec.protocol}
                            </span>
                            <span className="font-mono truncate text-[#4D5366] dark:text-[#B8C0D6]">
                              {rec.summary}
                            </span>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-[#0F766E] dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{rec.status}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ISP Inbox Placement Bars */}
                  <div className="pt-5">
                    <div className="flex items-baseline justify-between gap-2 pb-3">
                      <h3 className="text-xs font-semibold text-[#4D5366] dark:text-[#B8C0D6]">
                        Inbox placement by provider
                      </h3>
                      <span className="font-mono text-xs font-medium text-[#85691B] tabular-nums dark:text-[#D6BA59]">
                        44,600 dispatched
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {ISP_PLACEMENT.map((item) => (
                        <div key={item.provider} className="space-y-1.5">
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="font-medium text-[#111528] dark:text-[#F5F2EA]">
                              {item.provider}
                            </span>
                            <span className="font-mono font-semibold text-[#111528] tabular-nums dark:text-[#D6BA59]">
                              {item.rate}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDE7D9] dark:bg-[#242C47]">
                            <div
                              className="h-full rounded-full bg-[#0D111F] dark:bg-[#D6BA59]"
                              style={{ width: `${item.rate}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Frame Footer Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE4D4] bg-gradient-to-b from-[#FFFFFF] to-[#F5F0E3] px-4 py-3 text-xs sm:px-5 dark:border-[#242C47] dark:from-[#161E36] dark:to-[#0D111F]">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="truncate font-medium text-[#111528] dark:text-[#F5F2EA]">
                    {activeView === 'console'
                      ? activePhoto.title
                      : 'Pre-send SPF, DKIM & DMARC verification'}
                  </span>
                  {activeView === 'console' && orderedPhotos.length > 1 && (
                    <div
                      className="flex items-center gap-1 border-l border-[#DED7C6] pl-2 dark:border-[#242C47]"
                      aria-label="Select console screenshot"
                    >
                      {orderedPhotos.slice(0, 4).map((photo, idx) => {
                        const isSelected = photo.id === activePhoto.id;
                        return (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() => setSelectedPhotoId(photo.id)}
                            className={`font-mono rounded px-1.5 py-0.5 text-[11px] tabular-nums transition-colors ${
                              isSelected
                                ? 'bg-[#0D111F] font-semibold text-white dark:bg-[#D6BA59] dark:text-[#0B0F1E]'
                                : 'text-[#5D6478] hover:text-[#111528] dark:text-[#98A2BE] dark:hover:text-white'
                            }`}
                          >
                            0{idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  {activeView === 'console' && !imgError && (
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      className="inline-flex whitespace-nowrap shrink-0 items-center gap-1 font-medium text-[#4D5366] transition-colors hover:text-[#111528] dark:text-[#B8C0D6] dark:hover:text-white"
                    >
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Expand</span>
                    </button>
                  )}

                  <a
                    href="/dashboard"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/dashboard');
                    }}
                    className="group inline-flex whitespace-nowrap shrink-0 items-center gap-1 font-semibold text-[#111528] underline decoration-[#9A7B22] underline-offset-4 transition-colors duration-150 hover:text-[#85691B] dark:text-[#D6BA59] dark:hover:text-white"
                  >
                    <span>Open full dashboard</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Quantitative Benchmark Strip */}
        <dl className="mt-14 grid grid-cols-2 gap-6 border-t border-[#E7E1D3] pt-8 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#E7E1D3] dark:border-[#242C47] dark:lg:divide-[#242C47]">
          {PROOF_METRICS.map((metric, idx) => (
            <div
              key={metric.label}
              className={idx === 0 ? 'lg:pr-8' : 'lg:px-8'}
            >
              <dt className="text-xs font-medium text-[#5D6478] dark:text-[#98A2BE]">
                {metric.label}
              </dt>
              <dd className="font-mono mt-1.5 text-2xl font-semibold tracking-tight text-[#111528] tabular-nums sm:text-[1.75rem] dark:text-[#F5F2EA]">
                {metric.value}
              </dd>
              <p className="mt-1 text-xs text-[#6C7287] dark:text-[#848FA9]">
                {METRIC_CONTEXT[idx] ?? 'Verified workspace telemetry'}
              </p>
            </div>
          ))}
        </dl>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F1E]/85 p-4 backdrop-blur-xs"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-xl border border-[#242C47] bg-[#0D111F] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#242C47] px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {activePhoto.title}
                </p>
                <p className="truncate text-xs text-[#98A2BE]">{activePhoto.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close preview"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#242C47] bg-[#151B2E] text-[#E8E4D8] transition-colors hover:border-[#D6BA59] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="max-h-[calc(92vh-4.5rem)] overflow-auto bg-white p-2 sm:p-4">
              <img
                src={activePhoto.imageUrl}
                alt={activePhoto.title}
                referrerPolicy="no-referrer"
                className="mx-auto h-auto w-full rounded-sm object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
