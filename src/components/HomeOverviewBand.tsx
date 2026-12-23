import { ArrowRight } from 'lucide-react';
import type { RoutePath } from '../types/galaxyMail';
import { FaqSection } from './FaqSection';
import { HowItWorksSection } from './HowItWorksSection';
import { WhatYouCanSendSection } from './WhatYouCanSendSection';

interface HomeOverviewBandProps {
  onNavigate: (route: RoutePath) => void;
}

export function HomeOverviewBand({ onNavigate }: HomeOverviewBandProps) {
  return (
    <>
      <HowItWorksSection />
      <WhatYouCanSendSection />
      <FaqSection />

      {/* Direct Editorial Navigation Strip */}
      <section className="gm-gloss-canvas-alt border-b border-[#E7E1D3]/90 py-12 dark:border-[#242C47]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-[#9A7B22] dark:bg-[#D6BA59]" aria-hidden="true" />
              <p className="text-xs font-semibold tracking-wide text-[#85691B] dark:text-[#D6BA59]">
                Explore further
              </p>
            </div>
            <h2 className="font-display mt-2 [text-wrap:balance] text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
              Compare monthly volume plans or read deliverability guides.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/pricing"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/pricing');
              }}
              className="gm-btn gm-gloss-btn-dark inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-md border border-[#9A7B22]/80 bg-[#0D111F] px-5 py-3 text-xs font-semibold text-white hover:border-[#D6BA59] hover:bg-[#19213D] dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E] dark:hover:bg-[#E2C96E]"
            >
              <span>View Pricing</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a
              href="/blog"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/blog');
              }}
              className="gm-btn gm-gloss-btn-light inline-flex whitespace-nowrap shrink-0 items-center gap-1.5 rounded-md border border-[#DED7C6]/90 px-5 py-3 text-xs font-semibold text-[#111528] hover:border-[#9A7B22] dark:border-[#242C47] dark:bg-[#12182D] dark:text-[#F5F2EA] dark:hover:border-[#D6BA59]"
            >
              <span>Read Blog</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
