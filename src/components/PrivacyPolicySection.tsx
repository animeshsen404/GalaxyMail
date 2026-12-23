import { DEFAULT_SUPPORT_SETTINGS } from '../config/platformConfig';
import type { RoutePath, SiteBranding, SupportSettings } from '../types/galaxyMail';
import { PageHeaderBand } from './PageHeaderBand';

interface PrivacyPolicySectionProps {
  onNavigate: (route: RoutePath) => void;
  branding: SiteBranding;
  supportSettings?: SupportSettings;
}

export function PrivacyPolicySection({
  onNavigate,
  branding,
  supportSettings = DEFAULT_SUPPORT_SETTINGS,
}: PrivacyPolicySectionProps) {
  const brandName = branding.brandName || 'GalaxyMail';
  const contactEmail = supportSettings.emailIds[0]?.email || 'support@scriptgalaxy.in';

  return (
    <>
      <PageHeaderBand
        eyebrow="Legal & data protection"
        title="Privacy Policy"
        subtitle={`How ${brandName} collects, processes, and safeguards personal information, advertising cookies, and visitor enquiry records.`}
      />

      <section className="gm-gloss-canvas border-b border-[#E7E1D3] py-16 sm:py-20">
        <article className="mx-auto max-w-4xl space-y-8 px-4 text-sm leading-relaxed text-[#282D40] sm:px-6 sm:text-base lg:px-8">
          <div className="gm-glass-card rounded-xl p-5 text-xs text-[#4D5366] sm:p-6">
            <p>
              <strong className="text-[#111528]">Effective Date:</strong> December 1, 2026 ·{' '}
              <strong className="text-[#111528]">Privacy Contact:</strong>{' '}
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
              1. Information We Collect
            </h2>
            <p>
              When you browse {brandName}, subscribe to deliverability notes, or submit a support
              or sales enquiry, we collect only the information you explicitly provide—such as your
              name, work email address, optional phone number, monthly sending volume estimate, and
              message details.
            </p>
            <p>
              Standard web server access logs (including IP address, user-agent string, referring
              URL, and requested route) are processed strictly for operational security, abuse
              prevention, and uptime monitoring.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              2. Cookies, Analytics &amp; Google AdSense Advertising
            </h2>
            <p>
              {brandName} uses essential browser storage to preserve interface preferences,
              cookie-consent choices, and administrative sessions.
            </p>
            <p>
              Third-party vendors, including Google, may use cookies (such as the Google AdSense /
              DoubleClick cookie) to serve ads based on a user&apos;s prior visits to this website or
              other websites across the internet:
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                Google&apos;s use of advertising cookies enables it and its partners to serve ads to
                our visitors based on their visit to {brandName} and/or other sites on the Internet.
              </li>
              <li>
                You may opt out of personalized advertising at any time by visiting{' '}
                <a
                  href="https://adssettings.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#85691B] underline underline-offset-4"
                >
                  Google Ads Settings
                </a>
                .
              </li>
              <li>
                You may also opt out of third-party vendor cookie usage for personalized advertising
                by visiting{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#85691B] underline underline-offset-4"
                >
                  www.aboutads.info/choices
                </a>
                .
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              3. How We Use Collected Information
            </h2>
            <ul className="list-disc space-y-2 pl-6">
              <li>Responding to technical DNS support tickets and sales pricing enquiries.</li>
              <li>Delivering requested product updates or deliverability advisories.</li>
              <li>Maintaining platform reliability, preventing automated spam, and enforcing our Terms of Service.</li>
              <li>We never sell or rent visitor email addresses or enquiry records to third-party data brokers.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              4. GDPR, UK Data Protection &amp; CCPA Rights
            </h2>
            <p>
              Visitors located in the European Economic Area (EEA), the United Kingdom, or
              California have the right to request access to, correction of, portability of, or
              deletion of personal information we hold about you, as well as the right to withdraw
              optional cookie consent at any time.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              5. Data Retention &amp; Contact
            </h2>
            <p>
              Support and sales enquiry tickets are retained only as long as necessary to resolve
              your request and maintain audit records. To request deletion or ask questions about this
              Privacy Policy, contact us at{' '}
              <a
                href={`mailto:${contactEmail}`}
                className="font-medium text-[#85691B] underline underline-offset-4"
              >
                {contactEmail}
              </a>{' '}
              or via our{' '}
              <a
                href="/support"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/support');
                }}
                className="font-medium text-[#85691B] underline underline-offset-4"
              >
                Support Desk
              </a>
              .
            </p>
          </section>
        </article>
      </section>
    </>
  );
}
