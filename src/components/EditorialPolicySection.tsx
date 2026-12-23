import { DEFAULT_SUPPORT_SETTINGS } from '../config/platformConfig';
import type { RoutePath, SiteBranding, SupportSettings } from '../types/galaxyMail';
import { PageHeaderBand } from './PageHeaderBand';

interface EditorialPolicySectionProps {
  onNavigate: (route: RoutePath) => void;
  branding: SiteBranding;
  supportSettings?: SupportSettings;
}

export function EditorialPolicySection({
  onNavigate,
  branding,
  supportSettings = DEFAULT_SUPPORT_SETTINGS,
}: EditorialPolicySectionProps) {
  const brandName = branding.brandName || 'GalaxyMail';
  const contactEmail = supportSettings.emailIds[0]?.email || 'support@scriptgalaxy.in';

  return (
    <>
      <PageHeaderBand
        eyebrow="Editorial & verification standards"
        title="Editorial Policy"
        subtitle={`How ${brandName} researches, tests, and maintains technical accuracy across all deliverability guides and DNS documentation.`}
      />

      <section className="gm-gloss-canvas border-b border-[#E7E1D3] py-16 sm:py-20">
        <article className="mx-auto max-w-4xl space-y-8 px-4 text-sm leading-relaxed text-[#282D40] sm:px-6 sm:text-base lg:px-8">
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              1. Technical Authorship &amp; RFC Verification
            </h2>
            <p>
              Every article in the {brandName} Deliverability Journal is authored by practicing
              email infrastructure and operations engineers. All DNS record syntax, header examples,
              and webhook examples are checked directly against RFC 7208 (SPF), RFC 6376 (DKIM),
              RFC 7489 (DMARC), and RFC 8058 (One-Click Unsubscribe).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              2. Independence &amp; Advertising Separation
            </h2>
            <p>
              Editorial recommendations are based on measurable inbox placement telemetry, hard-bounce
              reduction benchmarks, and published mailbox provider requirements. Any advertising or
              sponsored placements served on the site are clearly separated from technical tutorials
              and never influence our DNS or compliance advice.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              3. Updates &amp; Corrections
            </h2>
            <p>
              Mailbox providers update sender authentication thresholds and rate limits periodically. When an
              article is revised, we update its modification timestamp and review all code or DNS
              snippets. If you spot a technical discrepancy, notify our editorial desk at{' '}
              <a
                href={`mailto:${contactEmail}`}
                className="font-medium text-[#85691B] underline underline-offset-4"
              >
                {contactEmail}
              </a>{' '}
              or explore our latest articles on the{' '}
              <a
                href="/blog"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/blog');
                }}
                className="font-medium text-[#85691B] underline underline-offset-4"
              >
                Blog
              </a>
              .
            </p>
          </section>
        </article>
      </section>
    </>
  );
}
