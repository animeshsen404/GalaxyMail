import { ArrowRight, Check } from 'lucide-react';
import { FEATURE_CAPABILITIES } from '../config/platformConfig';
import type { RoutePath } from '../types/galaxyMail';
import { PageHeaderBand } from './PageHeaderBand';

interface FeaturesSectionProps {
  onNavigate: (route: RoutePath) => void;
}

export function FeaturesSection({ onNavigate }: FeaturesSectionProps) {
  return (
    <>
      <PageHeaderBand
        eyebrow="Platform architecture"
        title="Platform features"
        subtitle="Connect your domain, scrub CSV contact lists, compose campaigns, read delivery logs, and send over SMTP or the Send API."
      />

      <section
        id="features"
        className="gm-gloss-canvas border-b border-[#E7E1D3] py-16 sm:py-20 dark:border-[#242C47]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="divide-y divide-[#E7E1D3] border-t border-b border-[#E7E1D3] dark:divide-[#242C47] dark:border-[#242C47]">
            {FEATURE_CAPABILITIES.map((feature) => (
              <article
                key={feature.id}
                className="grid grid-cols-1 gap-8 py-10 lg:grid-cols-12"
              >
                <div className="min-w-0 lg:col-span-5">
                  <p className="font-mono text-xs font-semibold text-[#85691B] dark:text-[#D6BA59]">
                    {feature.index}.
                  </p>
                  <h2 className="font-display mt-2 [text-wrap:balance] text-2xl font-semibold tracking-tight text-[#111528] dark:text-[#F5F2EA]">
                    {feature.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4D5366] sm:text-base dark:text-[#B8C0D6]">
                    {feature.summary}
                  </p>
                </div>

                <div className="min-w-0 lg:col-span-7 lg:pl-8">
                  <ul className="space-y-2.5 text-sm text-[#282D40] dark:text-[#DDE2EE]">
                    {feature.details.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check
                          aria-hidden="true"
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#85691B] dark:text-[#D6BA59]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 border-t border-[#E7E1D3] pt-3 text-xs font-medium text-[#5D6478] dark:border-[#242C47] dark:text-[#98A2BE]">
                    Outcome: <span className="text-[#111528] dark:text-[#F5F2EA]">{feature.outcome}</span>
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="gm-glass-card mt-12 flex flex-wrap items-center justify-between gap-4 rounded-xl p-6 sm:p-8">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                Inspect the live workspace
              </h3>
              <p className="mt-1 text-sm text-[#4D5366] dark:text-[#B8C0D6]">
                View the production console screenshots, telemetry views, and domain modules.
              </p>
            </div>
            <a
              href="/dashboard"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/dashboard');
              }}
              className="gm-btn gm-gloss-btn-dark inline-flex whitespace-nowrap items-center gap-2 rounded-md px-5 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22] dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E] dark:hover:bg-[#E2C96E]"
            >
              <span>Open dashboard</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
