import { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Maximize2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  CampaignDraftValues,
  CampaignRecord,
  DashboardPhoto,
  DnsRecordCheck,
} from '../types/galaxyMail';
import { PageHeaderBand } from './PageHeaderBand';

export type DashboardTab = 'campaigns' | 'compose' | 'audience' | 'deliverability';

interface DashboardPreviewProps {
  dashboardPhotos: DashboardPhoto[];
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  campaigns?: CampaignRecord[];
  onAddCampaign?: (campaign: CampaignRecord) => void;
  dnsRecords?: DnsRecordCheck[];
  onVerifyAllDns?: () => void;
  externalDraft?: CampaignDraftValues | null;
  activeTabRequest?: DashboardTab | null;
  onConsumeExternalRequest?: () => void;
}

export function DashboardPreview({
  dashboardPhotos,
  isAdmin = false,
  onOpenAdmin,
}: DashboardPreviewProps) {
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showcaseImgError, setShowcaseImgError] = useState(false);

  const featuredOrDefaultPhoto: DashboardPhoto =
    dashboardPhotos.find((p) => p.id === selectedPhotoId) ??
    dashboardPhotos.find((p) => p.isFeatured) ??
    dashboardPhotos[0] ?? {
      id: 'photo-overview-main',
      title: 'Live Delivery Overview — All Domains',
      category: 'Overview',
      caption:
        'Production GalaxyMail console showing 100% delivery rate, mail provider telemetry, SMTP/API modules, and hourly send statistics.',
      imageUrl: '/assets/aistudio/image_1034b33e.png',
      isFeatured: true,
      sortOrder: 0,
    };

  useEffect(() => {
    setShowcaseImgError(false);
  }, [featuredOrDefaultPhoto.imageUrl]);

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
    <>
      <PageHeaderBand
        eyebrow="Workspace showcase"
        title="Dashboard & campaign workspace"
        subtitle="Inspect screenshots from the live console, review provider delivery telemetry, and examine domain verification modules."
      />

      <section
        id="dashboard"
        className="gm-gloss-canvas border-b border-[#E7E1D3] py-14 sm:py-18 dark:border-[#242C47]"
      >
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="gm-glass-card overflow-hidden rounded-xl">
            <div className="gm-gloss-chrome flex flex-wrap items-center justify-between gap-4 border-b border-[#242C47] px-4 py-3 text-white sm:px-6">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="font-mono font-semibold text-[#E8E4D8]">
                  console.scriptgalaxy.in
                </span>
                <span aria-hidden="true" className="text-[#4F5A7B]">
                  /
                </span>
                <span className="font-medium text-[#D6BA59]">
                  {featuredOrDefaultPhoto.category}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isAdmin && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="gm-btn inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-md border border-[#242C47] bg-[#151B2E] px-3 py-1.5 text-xs font-semibold text-[#D6BA59] hover:border-[#D6BA59]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Manage Photos</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="gm-btn gm-gloss-btn-gold inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Expand Preview</span>
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-7">
              <div className="flex flex-col justify-between gap-4 pb-5 sm:flex-row sm:items-end">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                    {featuredOrDefaultPhoto.title}
                  </h2>
                  {featuredOrDefaultPhoto.caption && (
                    <p className="mt-1.5 max-w-3xl text-sm text-[#4D5366] dark:text-[#B8C0D6]">
                      {featuredOrDefaultPhoto.caption}
                    </p>
                  )}
                </div>

                {dashboardPhotos.length > 1 && (
                  <div
                    role="group"
                    aria-label="Switch dashboard screenshot"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {dashboardPhotos.map((photo) => {
                      const selected = photo.id === featuredOrDefaultPhoto.id;
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => setSelectedPhotoId(photo.id)}
                          aria-pressed={selected}
                          className={`gm-btn whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium ${
                            selected
                              ? 'gm-gloss-btn-dark dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E]'
                              : 'gm-gloss-btn-light text-[#4D5366] hover:text-[#111528] dark:text-[#B8C0D6]'
                          }`}
                        >
                          {photo.category}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="group relative overflow-hidden rounded-lg border border-[#E7E1D3] bg-[#F8FAFC] dark:border-[#242C47] dark:bg-[#090C16]">
                {!showcaseImgError ? (
                  <img
                    src={featuredOrDefaultPhoto.imageUrl}
                    alt={featuredOrDefaultPhoto.title}
                    referrerPolicy="no-referrer"
                    onError={() => setShowcaseImgError(true)}
                    onClick={() => setLightboxOpen(true)}
                    className="max-h-[560px] w-full cursor-zoom-in object-contain object-top transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.01]"
                  />
                ) : (
                  <div className="flex aspect-video flex-col items-center justify-center gap-2 p-8 text-center text-sm text-[#5D6478] dark:text-[#98A2BE]">
                    <ImageIcon className="h-7 w-7 opacity-60" aria-hidden="true" />
                    <p>Dashboard screenshot preview unavailable for this source URL.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Fullscreen Screenshot Lightbox */}
        {lightboxOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={featuredOrDefaultPhoto.title}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F1E]/90 p-4 backdrop-blur-xs"
            onClick={() => setLightboxOpen(false)}
          >
            <div
              className="relative max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-xl border border-[#242C47] bg-[#0D111F] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#242C47] px-5 py-3.5 text-white">
                <span className="truncate text-sm font-semibold">
                  {featuredOrDefaultPhoto.title}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close expanded dashboard screenshot"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#242C47] bg-[#151B2E] text-[#E8E4D8] hover:border-[#D6BA59] hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="max-h-[82vh] overflow-auto bg-[#F8FAFC] p-2 sm:p-4 dark:bg-[#090C16]">
                <img
                  src={featuredOrDefaultPhoto.imageUrl}
                  alt={featuredOrDefaultPhoto.title}
                  referrerPolicy="no-referrer"
                  className="mx-auto h-auto w-full object-contain"
                />
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
