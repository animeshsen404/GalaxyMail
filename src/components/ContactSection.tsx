import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Headset,
  Mail,
  Phone,
  TrendingUp,
} from 'lucide-react';
import {
  DEFAULT_SUPPORT_SETTINGS,
  SUPPORT_FAQS,
} from '../config/platformConfig';
import { submitSupportEnquiry } from '../services/adminStore';
import type {
  EnquiryDepartment,
  SupportEnquiry,
  SupportFormErrors,
  SupportFormValues,
  SupportSettings,
} from '../types/galaxyMail';
import { validateSupportForm } from '../utils/galaxyMailLogic';
import { PageHeaderBand } from './PageHeaderBand';

interface ContactSectionProps {
  selectedPlanTopic: string | null;
  initialDepartment?: EnquiryDepartment;
  supportSettings?: SupportSettings;
  onEnquirySubmitted?: (enquiry: SupportEnquiry) => void;
  embedded?: boolean;
}

export function ContactSection({
  selectedPlanTopic,
  initialDepartment = 'support',
  supportSettings = DEFAULT_SUPPORT_SETTINGS,
  onEnquirySubmitted,
  embedded = false,
}: ContactSectionProps) {
  const [values, setValues] = useState<SupportFormValues>({
    department: initialDepartment,
    fullName: '',
    email: '',
    phone: '',
    topic: 'General Trial & Onboarding',
    monthlyVolume: '1,00,000 - 5,00,000 emails/mo',
    message: '',
  });
  const [errors, setErrors] = useState<SupportFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<{
    ticketId: string;
    department: EnquiryDepartment;
    email: string;
    topic: string;
  } | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    if (selectedPlanTopic) {
      setValues((prev) => ({
        ...prev,
        department: initialDepartment,
        topic: selectedPlanTopic,
      }));
      setSubmittedTicket(null);
      setSubmitError(null);
    }
  }, [selectedPlanTopic, initialDepartment]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError(null);
    const validationErrors = validateSupportForm(values);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await submitSupportEnquiry(values);
      setSubmittedTicket({
        ticketId: saved.ticketId,
        department: saved.department,
        email: saved.email,
        topic: saved.topic,
      });
      onEnquirySubmitted?.(saved);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to submit enquiry. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setValues({
      department: initialDepartment,
      fullName: '',
      email: '',
      phone: '',
      topic: 'General Trial & Onboarding',
      monthlyVolume: '1,00,000 - 5,00,000 emails/mo',
      message: '',
    });
    setErrors({});
    setSubmitError(null);
    setSubmittedTicket(null);
  };

  const activeDepartment: EnquiryDepartment =
    values.department === 'sales' ? 'sales' : 'support';

  return (
    <>
      {!embedded && (
        <PageHeaderBand
          eyebrow="Onboarding & engineering desk"
          title="Support"
          subtitle="Ask about domain DNS setup, CSV list migration, or starting your GalaxyMail workspace."
        />
      )}

      <section
        id="support"
        className="gm-gloss-canvas py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Left: Direct Support Info */}
            <div className="min-w-0 lg:col-span-5">
              {embedded && (
                <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111528] sm:text-4xl dark:text-[#F5F2EA]">
                  Support &amp; onboarding
                </h2>
              )}
              <p
                className={`${embedded ? 'mt-3' : ''} text-base leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]`}
              >
                Write to our deliverability engineers or sales specialists for help
                publishing DNS records, migrating suppression lists, or sizing a monthly
                volume plan.
              </p>

              <dl className="mt-8 space-y-3 border-t border-b border-[#E7E1D3] py-5 text-sm dark:border-[#242C47]">
                {supportSettings.emailIds.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 sm:gap-3"
                  >
                    <dt className="flex items-center gap-2 text-[#5D6478] dark:text-[#98A2BE]">
                      <Mail className="h-3.5 w-3.5 text-[#9A7B22]" aria-hidden="true" />
                      <span>{entry.label}</span>
                    </dt>
                    <dd className="font-mono min-w-0 break-all font-medium text-[#111528] sm:break-normal dark:text-[#D6BA59]">
                      <a
                        href={`mailto:${entry.email}`}
                        className="hover:text-[#85691B] hover:underline"
                      >
                        {entry.email}
                      </a>
                    </dd>
                  </div>
                ))}

                {supportSettings.mobileNumbers.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 sm:gap-3"
                  >
                    <dt className="flex items-center gap-2 text-[#5D6478] dark:text-[#98A2BE]">
                      <Phone className="h-3.5 w-3.5 text-[#9A7B22]" aria-hidden="true" />
                      <span>{entry.label}</span>
                    </dt>
                    <dd className="font-mono min-w-0 break-all font-medium text-[#111528] tabular-nums sm:break-normal dark:text-[#F5F2EA]">
                      <a
                        href={`tel:${entry.number}`}
                        className="hover:text-[#85691B] hover:underline"
                      >
                        {entry.number}
                      </a>
                    </dd>
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 text-[#5D6478] dark:text-[#98A2BE]">
                    <Clock className="h-3.5 w-3.5 text-[#9A7B22]" aria-hidden="true" />
                    <span>Hours</span>
                  </dt>
                  <dd className="font-mono font-medium text-[#111528] tabular-nums dark:text-[#F5F2EA]">
                    {supportSettings.supportHours}
                  </dd>
                </div>
              </dl>

              {supportSettings.responseNote && (
                <p className="mt-3 text-xs leading-relaxed text-[#5D6478]">
                  {supportSettings.responseNote}
                </p>
              )}

              {!embedded && (
                <div className="mt-8">
                  <h2 className="font-display text-xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                    FAQ
                  </h2>
                  <div className="mt-3 divide-y divide-[#E7E1D3] dark:divide-[#242C47]">
                    {SUPPORT_FAQS.map((faq, idx) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div key={faq.q} className="py-3.5">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={`support-faq-panel-${idx}`}
                            onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                            className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-[#111528] transition-colors duration-150 hover:text-[#85691B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22] dark:text-[#F5F2EA] dark:hover:text-[#D6BA59]"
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
                              id={`support-faq-panel-${idx}`}
                              className="mt-2 text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]"
                            >
                              {faq.a}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Validated Support / Sales Enquiry Form */}
            <div className="min-w-0 lg:col-span-7">
              <div className="gm-glass-card rounded-xl p-6 sm:p-8">
                {submittedTicket ? (
                  <div role="status" className="py-4">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-emerald-300 bg-emerald-50 text-[#0F766E] dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display mt-4 text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                      {submittedTicket.department === 'sales'
                        ? 'Sales enquiry recorded'
                        : 'Support enquiry recorded'}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4D5366] dark:text-[#B8C0D6]">
                      Routed to our{' '}
                      <span className="font-semibold text-[#111528]">
                        {submittedTicket.department === 'sales'
                          ? 'Sales Team'
                          : 'Support Engineering Desk'}
                      </span>{' '}
                      for{' '}
                      <span className="font-semibold text-[#111528] dark:text-[#F5F2EA]">
                        {submittedTicket.email}
                      </span>{' '}
                      regarding{' '}
                      <span className="font-semibold text-[#111528] dark:text-[#F5F2EA]">
                        {submittedTicket.topic}
                      </span>
                      .
                    </p>
                    <p className="font-mono mt-4 text-xs text-[#5D6478] dark:text-[#D6BA59]">
                      Reference ID: {submittedTicket.ticketId}
                    </p>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="gm-btn gm-gloss-btn-light mt-6 rounded-md px-4 py-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22]"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-[#111528] dark:text-[#F5F2EA]">
                        Send an enquiry to Support or Sales
                      </h3>
                    </div>

                    {/* Department Selector: Support vs Sales */}
                    <div>
                      <span className="block text-xs font-medium text-[#4D5366] dark:text-[#B8C0D6]">
                        Enquiry department
                      </span>
                      <div
                        role="radiogroup"
                        aria-label="Enquiry department"
                        className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={activeDepartment === 'support'}
                          onClick={() =>
                            setValues((prev) => ({ ...prev, department: 'support' }))
                          }
                          className={`gm-btn flex items-start gap-2.5 rounded-md p-3 text-left ${
                            activeDepartment === 'support'
                              ? 'gm-gloss-btn-dark border-[#9A7B22]'
                              : 'gm-gloss-btn-light text-[#111528]'
                          }`}
                        >
                          <Headset
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              activeDepartment === 'support'
                                ? 'text-[#D6BA59]'
                                : 'text-[#9A7B22]'
                            }`}
                            aria-hidden="true"
                          />
                          <div>
                            <p className="text-xs font-semibold">Technical Support</p>
                            <p
                              className={`mt-0.5 text-[11px] ${
                                activeDepartment === 'support'
                                  ? 'text-[#C5C8D8]'
                                  : 'text-[#5D6478]'
                              }`}
                            >
                              DNS setup, deliverability &amp; troubleshooting
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          role="radio"
                          aria-checked={activeDepartment === 'sales'}
                          onClick={() =>
                            setValues((prev) => ({ ...prev, department: 'sales' }))
                          }
                          className={`gm-btn flex items-start gap-2.5 rounded-md p-3 text-left ${
                            activeDepartment === 'sales'
                              ? 'gm-gloss-btn-dark border-[#9A7B22]'
                              : 'gm-gloss-btn-light text-[#111528]'
                          }`}
                        >
                          <TrendingUp
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              activeDepartment === 'sales'
                                ? 'text-[#D6BA59]'
                                : 'text-[#9A7B22]'
                            }`}
                            aria-hidden="true"
                          />
                          <div>
                            <p className="text-xs font-semibold">Sales &amp; Plans</p>
                            <p
                              className={`mt-0.5 text-[11px] ${
                                activeDepartment === 'sales'
                                  ? 'text-[#C5C8D8]'
                                  : 'text-[#5D6478]'
                              }`}
                            >
                              Trials, pricing tiers, dedicated IPs &amp; volume quotes
                            </p>
                          </div>
                        </button>
                      </div>
                    </div>

                    {submitError && (
                      <div
                        role="alert"
                        className="rounded-md border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                      >
                        {submitError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="support-name"
                          className="block text-xs font-medium text-[#4D5366] dark:text-[#B8C0D6]"
                        >
                          Full name
                        </label>
                        <input
                          id="support-name"
                          name="fullName"
                          type="text"
                          autoComplete="name"
                          value={values.fullName}
                          onChange={(e) =>
                            setValues({ ...values, fullName: e.target.value })
                          }
                          aria-invalid={Boolean(errors.fullName)}
                          placeholder="Your name"
                          className="mt-1.5 w-full rounded-md border border-[#DED7C6] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-[#111528] transition-colors duration-150 placeholder:text-[#7E859A] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#0B0F1E] dark:text-[#F5F2EA]"
                        />
                        {errors.fullName && (
                          <p
                            role="alert"
                            className="mt-1 text-xs font-medium text-red-700 dark:text-red-400"
                          >
                            {errors.fullName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="support-email"
                          className="block text-xs font-medium text-[#4D5366] dark:text-[#B8C0D6]"
                        >
                          Work email
                        </label>
                        <input
                          id="support-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          value={values.email}
                          onChange={(e) =>
                            setValues({ ...values, email: e.target.value })
                          }
                          aria-invalid={Boolean(errors.email)}
                          placeholder="you@yourdomain.com"
                          className="mt-1.5 w-full rounded-md border border-[#DED7C6] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-[#111528] transition-colors duration-150 placeholder:text-[#7E859A] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#0B0F1E] dark:text-[#F5F2EA]"
                        />
                        {errors.email && (
                          <p
                            role="alert"
                            className="mt-1 text-xs font-medium text-red-700 dark:text-red-400"
                          >
                            {errors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="support-phone"
                          className="block text-xs font-medium text-[#4D5366] dark:text-[#B8C0D6]"
                        >
                          Mobile / Phone (optional)
                        </label>
                        <input
                          id="support-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          value={values.phone ?? ''}
                          onChange={(e) =>
                            setValues({ ...values, phone: e.target.value })
                          }
                          aria-invalid={Boolean(errors.phone)}
                          placeholder="+1 (555) 010-2030"
                          className="mt-1.5 w-full rounded-md border border-[#DED7C6] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-[#111528] transition-colors duration-150 placeholder:text-[#7E859A] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#0B0F1E] dark:text-[#F5F2EA]"
                        />
                        {errors.phone && (
                          <p
                            role="alert"
                            className="mt-1 text-xs font-medium text-red-700 dark:text-red-400"
                          >
                            {errors.phone}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="support-topic"
                          className="block text-xs font-medium text-[#4D5366] dark:text-[#B8C0D6]"
                        >
                          Topic
                        </label>
                        <select
                          id="support-topic"
                          name="topic"
                          value={values.topic}
                          onChange={(e) =>
                            setValues({ ...values, topic: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-md border border-[#DED7C6] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-[#111528] transition-colors duration-150 focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#0B0F1E] dark:text-[#F5F2EA]"
                        >
                          <option value="General Trial & Onboarding">
                            General Trial &amp; Onboarding
                          </option>
                          <option value="Starter VPS (₹2,999/mo)">Starter VPS (₹2,999/mo)</option>
                          <option value="Growth VPS (₹5,999/mo)">Growth VPS (₹5,999/mo)</option>
                          <option value="Scale Cluster (₹11,999/mo)">Scale Cluster (₹11,999/mo)</option>
                          <option value="DNS & Domain Setup">
                            DNS &amp; Domain Setup
                          </option>
                          {values.topic &&
                            ![
                              'General Trial & Onboarding',
                              'Starter VPS (₹2,999/mo)',
                              'Growth VPS (₹5,999/mo)',
                              'Scale Cluster (₹11,999/mo)',
                              'DNS & Domain Setup',
                            ].includes(values.topic) && (
                              <option value={values.topic}>{values.topic}</option>
                            )}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="support-volume"
                          className="block text-xs font-medium text-[#4D5366] dark:text-[#B8C0D6]"
                        >
                          Monthly volume
                        </label>
                        <select
                          id="support-volume"
                          name="monthlyVolume"
                          value={values.monthlyVolume}
                          onChange={(e) =>
                            setValues({ ...values, monthlyVolume: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-md border border-[#DED7C6] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-[#111528] transition-colors duration-150 focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#0B0F1E] dark:text-[#F5F2EA]"
                        >
                          <option value="Under 1,00,000 emails/mo">
                            Under 1,00,000 emails/mo
                          </option>
                          <option value="1,00,000 - 5,00,000 emails/mo">
                            1,00,000 - 5,00,000 emails/mo
                          </option>
                          <option value="5,00,000 - 20,00,000 emails/mo">
                            5,00,000 - 20,00,000 emails/mo
                          </option>
                          <option value="20,00,000+ emails/mo">
                            20,00,000+ emails/mo
                          </option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="support-message"
                        className="block text-xs font-medium text-[#4D5366] dark:text-[#B8C0D6]"
                      >
                        Message
                      </label>
                      <textarea
                        id="support-message"
                        name="message"
                        rows={4}
                        value={values.message}
                        onChange={(e) =>
                          setValues({ ...values, message: e.target.value })
                        }
                        aria-invalid={Boolean(errors.message)}
                        placeholder="Share your sending domain, CSV list size, or question..."
                        className="mt-1.5 w-full rounded-md border border-[#DED7C6] bg-[#FBF9F4] p-3.5 text-sm text-[#111528] transition-colors duration-150 placeholder:text-[#7E859A] focus:border-[#9A7B22] focus:outline-none dark:border-[#242C47] dark:bg-[#0B0F1E] dark:text-[#F5F2EA]"
                      />
                      {errors.message && (
                        <p
                          role="alert"
                          className="mt-1 text-xs font-medium text-red-700 dark:text-red-400"
                        >
                          {errors.message}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="gm-btn gm-gloss-btn-dark inline-flex items-center justify-center rounded-md px-6 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22] disabled:opacity-60 dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E] dark:hover:bg-[#E2C96E]"
                    >
                      {isSubmitting
                        ? 'Sending...'
                        : activeDepartment === 'sales'
                        ? 'Send sales enquiry'
                        : 'Send support enquiry'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

