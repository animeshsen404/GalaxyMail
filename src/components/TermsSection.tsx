import { DEFAULT_SUPPORT_SETTINGS } from '../config/platformConfig';
import type { RoutePath, SiteBranding, SupportSettings } from '../types/galaxyMail';
import { PageHeaderBand } from './PageHeaderBand';

interface TermsSectionProps {
  onNavigate: (route: RoutePath) => void;
  branding: SiteBranding;
  supportSettings?: SupportSettings;
}

export function TermsSection({
  onNavigate,
  branding,
  supportSettings = DEFAULT_SUPPORT_SETTINGS,
}: TermsSectionProps) {
  const brandName = branding.brandName || 'GalaxyMail';
  const contactEmail = supportSettings.emailIds[0]?.email || 'support@scriptgalaxy.in';

  return (
    <>
      <PageHeaderBand
        eyebrow="Platform rules & compliance"
        title="Terms of Service"
        subtitle={`Acceptable use rules, permission-based email standards, and service terms governing ${brandName}.`}
      />

      <section className="gm-gloss-canvas border-b border-[#E7E1D3] py-16 sm:py-20">
        <article className="mx-auto max-w-4xl space-y-8 px-4 text-sm leading-relaxed text-[#282D40] sm:px-6 sm:text-base lg:px-8">
          <div className="gm-glass-card rounded-xl p-5 text-xs text-[#4D5366] sm:p-6">
            <p>
              <strong className="text-[#111528]">Effective Date:</strong> December 1, 2026 ·{' '}
              <strong className="text-[#111528]">Compliance Contact:</strong>{' '}
              <a
                href={`mailto:${contactEmail}`}
                className="font-medium text-[#85691B] underline underline-offset-4"
              >
                {contactEmail}
              </a>
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using the {brandName} website, documentation, or workspace services,
              you agree to be bound by these Terms of Service and our{' '}
              <a
                href="/privacy-policy"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/privacy-policy');
                }}
                className="font-medium text-[#85691B] underline underline-offset-4"
              >
                Privacy Policy
              </a>
              .
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              2. Strict Anti-Spam, Consent &amp; Acceptable Use Policy
            </h2>
            <p>
              {brandName} enforces a zero-tolerance anti-spam and permission-first acceptable use
              policy across every sending domain, API key, and IP pool:
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                All commercial, promotional, and lifecycle recipients must have provided explicit,
                verifiable opt-in consent in full compliance with CAN-SPAM, GDPR, the Digital
                Personal Data Protection (DPDP) Act, and applicable electronic messaging laws.
              </li>
              <li>
                Unsolicited cold outreach, purchased, rented, co-registered, harvested, or scraped
                contact lists are strictly prohibited and result in immediate account termination.
              </li>
              <li>
                Every outbound marketing message must carry verified SPF/DKIM domain authentication,
                an accurate sender identity, valid contact details, and a functional RFC 8058
                one-click unsubscribe link honored automatically.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              3. Intellectual Property &amp; Editorial Content
            </h2>
            <p>
              All platform software, visual assets, DNS configuration guides, and technical
              articles published on {brandName} are protected by applicable copyright and
              intellectual property laws. You may reference brief excerpts with attribution and a
              canonical link back to the original article.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              4. Service Availability &amp; Disclaimer
            </h2>
            <p>
              While we engineer our sending relays and guides for high accuracy, inbox placement
              depends on recipient mailbox provider policies and domain sender reputation. All
              informational articles are provided for educational and technical reference without
              warranty of specific third-party ISP filtering outcomes.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              5. Questions &amp; Abuse Reporting
            </h2>
            <p>
              To report suspected abuse or ask legal questions regarding these terms, write to{' '}
              <a
                href={`mailto:${contactEmail}`}
                className="font-medium text-[#85691B] underline underline-offset-4"
              >
                {contactEmail}
              </a>{' '}
              or submit a ticket on our{' '}
              <a
                href="/support"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/support');
                }}
                className="font-medium text-[#85691B] underline underline-offset-4"
              >
                Support page
              </a>
              .
            </p>
          </section>
        </article>
      </section>
    </>
  );
}
