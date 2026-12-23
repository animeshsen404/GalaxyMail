import { Check } from 'lucide-react';
import type {
  BillingCycle,
  CatalogProduct,
  PricingTier,
} from '../types/galaxyMail';
import {
  calculatePricingSummary,
  formatCompactNumber,
  formatInrAmount,
  formatProductBillingLabel,
} from '../utils/galaxyMailLogic';
import { PageHeaderBand } from './PageHeaderBand';

interface PricingSectionProps {
  pricingTiers: PricingTier[];
  catalogProducts: CatalogProduct[];
  billingCycle: BillingCycle;
  onChangeBillingCycle: (cycle: BillingCycle) => void;
  onSelectPlan: (tier: PricingTier) => void;
  onSelectProduct: (product: CatalogProduct) => void;
  embedded?: boolean;
}

export function PricingSection({
  pricingTiers,
  catalogProducts,
  billingCycle,
  onChangeBillingCycle,
  onSelectPlan,
  onSelectProduct,
  embedded = false,
}: PricingSectionProps) {
  return (
    <>
      {!embedded && (
        <PageHeaderBand
          eyebrow="Dedicated VPS & IP deployment"
          title="Pricing"
          subtitle="Our GalaxyMail software deployed on your own Dedicated Cloud VPS with Dedicated IPv4 included in every plan—unlimited contacts and zero per-seat fees."
        />
      )}

      <section
        id="pricing"
        className="gm-gloss-canvas border-b border-[#E7E1D3] py-16 sm:py-20 dark:border-[#242C47]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              {embedded && (
                <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111528] sm:text-4xl dark:text-[#F5F2EA]">
                  Pricing
                </h2>
              )}
              <p className="mt-2 max-w-xl text-base text-[#4D5366] dark:text-[#B8C0D6]">
                Every plan includes a Dedicated Cloud VPS, Dedicated IPv4, full software setup,
                and GST invoicing in INR (₹)—not shared multi-tenant SaaS.
              </p>
            </div>

            {/* Billing Cycle Segmented Control */}
            <div
              role="group"
              aria-label="Billing cycle"
              className="gm-glass-card inline-flex w-fit shrink-0 items-center gap-1 rounded-md p-1"
            >
              <button
                type="button"
                onClick={() => onChangeBillingCycle('monthly')}
                aria-pressed={billingCycle === 'monthly'}
                className={`gm-btn whitespace-nowrap rounded-[5px] px-3.5 py-2 text-xs font-semibold ${
                  billingCycle === 'monthly'
                    ? 'gm-gloss-btn-dark dark:bg-[#D6BA59] dark:text-[#0B0F1E]'
                    : 'text-[#4D5366] hover:text-[#111528] dark:text-[#B8C0D6] dark:hover:text-[#F5F2EA]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => onChangeBillingCycle('annual')}
                aria-pressed={billingCycle === 'annual'}
                className={`gm-btn whitespace-nowrap rounded-[5px] px-3.5 py-2 text-xs font-semibold ${
                  billingCycle === 'annual'
                    ? 'gm-gloss-btn-dark dark:bg-[#D6BA59] dark:text-[#0B0F1E]'
                    : 'text-[#4D5366] hover:text-[#111528] dark:text-[#B8C0D6] dark:hover:text-[#F5F2EA]'
                }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          {/* 3-Column Architectural Tier Showcase */}
          {pricingTiers.length > 0 && (
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch">
              {pricingTiers.map((tier) => {
                const summary = calculatePricingSummary(tier, billingCycle);
                const isHighlighted = Boolean(tier.recommended);
                return (
                  <article
                    key={tier.id}
                    className={`flex min-w-0 flex-col justify-between rounded-xl border p-6 xl:p-7 transition-transform ${
                      isHighlighted
                        ? 'gm-gloss-dark gm-shine-sweep border-[#9A7B22] text-white shadow-[0_26px_68px_-20px_rgba(13,17,31,0.46),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-1 dark:border-[#D6BA59]'
                        : 'gm-glass-card text-[#111528] dark:text-[#F5F2EA]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex min-w-0 items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl font-semibold tracking-tight">
                          {tier.name}
                        </h3>
                        {isHighlighted && (
                          <span className="shrink-0 font-mono text-xs font-semibold text-[#D6BA59]">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-1.5 text-sm leading-snug lg:min-h-[2.75rem] ${
                          isHighlighted
                            ? 'text-[#B8C0D6]'
                            : 'text-[#5D6478] dark:text-[#98A2BE]'
                        }`}
                      >
                        {tier.audience}
                      </p>

                      <div
                        className={`mt-5 border-y py-5 ${
                          isHighlighted
                            ? 'border-[#242C47]'
                            : 'border-[#EDE7D9] dark:border-[#242C47]'
                        }`}
                      >
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-4xl font-semibold tracking-tight tabular-nums">
                            ₹{formatInrAmount(summary.effectiveMonthlyPrice)}
                          </span>
                          <span
                            className={`whitespace-nowrap text-xs ${
                              isHighlighted
                                ? 'text-[#98A2BE]'
                                : 'text-[#5D6478] dark:text-[#98A2BE]'
                            }`}
                          >
                            / month
                          </span>
                        </div>
                        <div className="mt-2.5 flex min-h-[1.25rem] flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                          <span
                            className={`whitespace-nowrap font-mono tabular-nums ${
                              isHighlighted
                                ? 'text-[#D6BA59]'
                                : 'text-[#85691B] dark:text-[#D6BA59]'
                            }`}
                          >
                            ₹{summary.costPerThousandEmails} per 1,000 emails
                          </span>
                          {billingCycle === 'annual' && (
                            <span
                              className={`whitespace-nowrap font-mono font-medium tabular-nums ${
                                isHighlighted
                                  ? 'text-emerald-400'
                                  : 'text-[#0F766E] dark:text-emerald-400'
                              }`}
                            >
                              Save ₹{formatInrAmount(summary.annualSavingsAmount)}/yr
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Concrete Quotas (2x2 alignment grid prevents jagged label/value wrapping) */}
                      <dl
                        className={`mt-5 grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs lg:min-h-[6.5rem] ${
                          isHighlighted
                            ? 'text-[#DDE2EE]'
                            : 'text-[#282D40] dark:text-[#DDE2EE]'
                        }`}
                      >
                        <div className="min-w-0">
                          <dt
                            className={`text-[11px] font-medium ${
                              isHighlighted
                                ? 'text-[#98A2BE]'
                                : 'text-[#5D6478] dark:text-[#98A2BE]'
                            }`}
                          >
                            Throughput
                          </dt>
                          <dd className="mt-0.5 font-mono font-semibold leading-snug tabular-nums">
                            {formatCompactNumber(tier.emailsPerMonth)} / mo
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt
                            className={`text-[11px] font-medium ${
                              isHighlighted
                                ? 'text-[#98A2BE]'
                                : 'text-[#5D6478] dark:text-[#98A2BE]'
                            }`}
                          >
                            Contacts
                          </dt>
                          <dd className="mt-0.5 font-medium leading-snug break-words">
                            {tier.contactsLimit}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt
                            className={`text-[11px] font-medium ${
                              isHighlighted
                                ? 'text-[#98A2BE]'
                                : 'text-[#5D6478] dark:text-[#98A2BE]'
                            }`}
                          >
                            Domains &amp; IPs
                          </dt>
                          <dd className="mt-0.5 font-medium leading-snug break-words">
                            {tier.domainsLimit}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt
                            className={`text-[11px] font-medium ${
                              isHighlighted
                                ? 'text-[#98A2BE]'
                                : 'text-[#5D6478] dark:text-[#98A2BE]'
                            }`}
                          >
                            Support SLA
                          </dt>
                          <dd className="mt-0.5 font-medium leading-snug break-words">
                            {tier.supportSla}
                          </dd>
                        </div>
                      </dl>

                      {/* Included Capabilities */}
                      <ul
                        className={`mt-5 space-y-2 border-t pt-5 text-xs ${
                          isHighlighted
                            ? 'border-[#242C47] text-[#E3E7F2]'
                            : 'border-[#EDE7D9] text-[#4D5366] dark:border-[#242C47] dark:text-[#B8C0D6]'
                        }`}
                      >
                        {tier.highlights.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check
                              aria-hidden="true"
                              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                isHighlighted
                                  ? 'text-[#D6BA59]'
                                  : 'text-[#85691B] dark:text-[#D6BA59]'
                              }`}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectPlan(tier)}
                      className={`gm-btn mt-8 w-full whitespace-nowrap rounded-md px-4 py-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22] ${
                        isHighlighted
                          ? 'gm-gloss-btn-gold'
                          : 'gm-gloss-btn-dark dark:border-[#D6BA59] dark:bg-transparent dark:text-[#D6BA59] dark:hover:bg-[#D6BA59] dark:hover:text-[#0B0F1E]'
                      }`}
                    >
                      Select {tier.name}
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          {/* Optional Products & Add-Ons (Plain hairline-divided ledger) */}
          {catalogProducts.length > 0 && (
            <div className="mt-16 pt-4">
              <div className="flex items-center gap-3">
                <span className="h-px w-6 bg-[#9A7B22] dark:bg-[#D6BA59]" aria-hidden="true" />
                <p className="text-xs font-semibold tracking-wide text-[#85691B] dark:text-[#D6BA59]">
                  Infrastructure &amp; compliance
                </p>
              </div>
              <h3 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[#111528] dark:text-[#F5F2EA]">
                Add-ons &amp; modules
              </h3>
              <p className="mt-1.5 max-w-2xl text-sm text-[#4D5366] dark:text-[#B8C0D6]">
                Optional sending add-ons managed in your account catalog.
              </p>

              <div className="mt-6 divide-y divide-[#E7E1D3] border-t border-b border-[#E7E1D3] dark:divide-[#242C47] dark:border-[#242C47]">
                {catalogProducts.map((product) => (
                  <div
                    key={product.id}
                    className="grid grid-cols-1 gap-4 py-6 md:grid-cols-12 md:items-center"
                  >
                    <div className="min-w-0 md:col-span-4">
                      <p className="text-xs font-medium text-[#85691B] dark:text-[#D6BA59]">
                        {product.category}
                      </p>
                      <h4 className="font-display mt-0.5 text-lg font-semibold text-[#111528] dark:text-[#F5F2EA]">
                        {product.name}
                      </h4>
                    </div>

                    <div className="min-w-0 md:col-span-5">
                      <p className="text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                        {product.summary}
                      </p>
                      <p className="mt-1.5 text-xs text-[#5D6478] dark:text-[#98A2BE]">
                        {product.features.join(' · ')}
                      </p>
                    </div>

                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 md:col-span-3 md:justify-end">
                      <span className="font-mono whitespace-nowrap text-base font-bold text-[#111528] tabular-nums dark:text-[#F5F2EA]">
                        ₹{formatInrAmount(product.price)}{' '}
                        <span className="text-xs font-normal text-[#5D6478] dark:text-[#98A2BE]">
                          {formatProductBillingLabel(product.billingUnit)}
                        </span>
                      </span>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="gm-btn gm-gloss-btn-light shrink-0 whitespace-nowrap rounded-md px-4 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22]"
                      >
                        Inquire
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
