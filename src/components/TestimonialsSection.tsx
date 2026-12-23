import { useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import type { TestimonialItem } from '../types/galaxyMail';
import { getAuthorInitials } from '../utils/galaxyMailLogic';
import { InteractiveTiltCard } from './MotionPrimitives';

interface TestimonialsSectionProps {
  testimonials: TestimonialItem[];
}

function CustomerAvatar({
  avatarUrl,
  authorName,
}: {
  avatarUrl?: string;
  authorName: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (avatarUrl && !imgError) {
    return (
      <img
        src={avatarUrl}
        alt={authorName}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="h-11 w-11 shrink-0 rounded-full border border-[#DED7C6] object-cover dark:border-[#242C47]"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="font-display inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#9A7B22]/40 bg-[#0D111F] text-xs font-semibold tracking-wider text-[#D6BA59]"
    >
      {getAuthorInitials(authorName)}
    </span>
  );
}

export function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  return (
    <section
      id="customers"
      className="gm-gloss-canvas border-b border-[#E7E1D3]/90 py-16 sm:py-20 dark:border-[#242C47]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-xl">
          <div className="flex items-center gap-3">
            <span className="h-px w-6 bg-[#9A7B22] dark:bg-[#D6BA59]" aria-hidden="true" />
            <p className="text-xs font-semibold tracking-wide text-[#85691B] dark:text-[#D6BA59]">
              Customer outcomes
            </p>
          </div>
          <h2 className="font-display mt-2.5 [text-wrap:balance] text-3xl font-semibold tracking-tight text-[#111528] sm:text-4xl dark:text-[#F5F2EA]">
            Proven inbox placement at scale.
          </h2>
        </div>

        {testimonials.length === 0 ? (
          <div className="mt-8 rounded-lg border border-[#E7E1D3] bg-white p-8 text-center text-sm text-[#4D5366] dark:border-[#242C47] dark:bg-[#12182D] dark:text-[#B8C0D6]">
            Customer reviews published in the Admin Panel will appear here.
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {testimonials.map((item) => {
              const rating = Math.max(1, Math.min(5, Math.round(item.rating || 5)));
              const hasMetrics =
                Boolean(item.beforeMetric?.trim()) && Boolean(item.afterMetric?.trim());

              return (
                <InteractiveTiltCard
                  key={item.id}
                  glowTone="gold"
                  className="gm-glass-card h-full rounded-xl border border-white/80 p-6 dark:border-[#242C47]"
                >
                  <figure className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div
                          className="inline-flex items-center gap-0.5"
                          aria-label={`${rating} out of 5 stars`}
                          role="img"
                        >
                          {[1, 2, 3, 4, 5].map((starIndex) => {
                            const filled = starIndex <= rating;
                            return (
                              <Star
                                key={starIndex}
                                className={`h-4 w-4 ${
                                  filled
                                    ? 'fill-[#9A7B22] text-[#9A7B22] dark:fill-[#D6BA59] dark:text-[#D6BA59]'
                                    : 'text-[#DED7C6] dark:text-[#242C47]'
                                }`}
                                aria-hidden="true"
                              />
                            );
                          })}
                        </div>

                        {hasMetrics && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#5D6478] dark:text-[#98A2BE]">
                            <span className="font-mono font-medium text-[#4D5366] dark:text-[#B8C0D6]">
                              {item.beforeMetric}
                            </span>
                            <ArrowRight className="h-3 w-3 shrink-0 text-[#9A7B22] dark:text-[#D6BA59]" aria-hidden="true" />
                            <span className="font-mono font-semibold text-[#0F766E] dark:text-emerald-400">
                              {item.afterMetric}
                            </span>
                          </div>
                        )}
                      </div>

                      <blockquote className="mt-4 text-sm leading-[1.68] text-[#282D40] dark:text-[#DDE2EE]">
                        &ldquo;{item.quote}&rdquo;
                      </blockquote>
                    </div>

                    <figcaption className="mt-6 flex items-center gap-3 border-t border-[#EDE7D9] pt-4 text-sm dark:border-[#242C47]">
                      <CustomerAvatar
                        key={`${item.id}-${item.avatarUrl || ''}`}
                        avatarUrl={item.avatarUrl}
                        authorName={item.authorName}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#111528] dark:text-[#F5F2EA]">
                          {item.authorName}
                        </p>
                        <p className="mt-0.5 text-xs text-[#5D6478] dark:text-[#98A2BE]">
                          {item.role} · {item.company}
                          {item.timeframe ? ` · ${item.timeframe}` : ''}
                        </p>
                      </div>
                    </figcaption>
                  </figure>
                </InteractiveTiltCard>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
