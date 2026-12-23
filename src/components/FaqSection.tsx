import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SUPPORT_FAQS } from '../config/platformConfig';

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="gm-gloss-canvas-alt border-b border-[#E7E1D3]/90 py-16 sm:py-20 dark:border-[#242C47]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <span className="h-px w-6 bg-[#9A7B22] dark:bg-[#D6BA59]" aria-hidden="true" />
              <p className="text-xs font-semibold tracking-wide text-[#85691B] dark:text-[#D6BA59]">
                Questions &amp; policies
              </p>
            </div>
            <h2 className="font-display mt-2.5 text-3xl font-semibold tracking-tight text-[#111528] sm:text-4xl dark:text-[#F5F2EA]">
              FAQ
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4D5366] sm:text-base dark:text-[#B8C0D6]">
              Plain answers about domains, DNS propagation, CSV suppression lists, API sending, and
              monthly allowances.
            </p>
          </div>

          <div className="divide-y divide-[#E7E1D3] border-t border-b border-[#E7E1D3] lg:col-span-8 dark:divide-[#242C47] dark:border-[#242C47]">
            {SUPPORT_FAQS.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={faq.q} className="py-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`home-faq-panel-${idx}`}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left text-base font-medium text-[#111528] transition-colors duration-150 hover:text-[#85691B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22] dark:text-[#F5F2EA] dark:hover:text-[#D6BA59]"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#85691B] transition-transform duration-150 dark:text-[#D6BA59] ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p
                      id={`home-faq-panel-${idx}`}
                      className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]"
                    >
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
