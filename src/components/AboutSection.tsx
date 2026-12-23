import { ArrowRight, BookOpenCheck, Mail, Phone, ShieldCheck, Users } from 'lucide-react';
import { DEFAULT_SUPPORT_SETTINGS } from '../config/platformConfig';
import type { RoutePath, SiteBranding, SupportSettings } from '../types/galaxyMail';
import { PageHeaderBand } from './PageHeaderBand';

interface AboutSectionProps {
  onNavigate: (route: RoutePath) => void;
  branding: SiteBranding;
  supportSettings?: SupportSettings;
}

const TEAM_MEMBERS = [
  {
    name: 'Ananya Sen',
    role: 'Deliverability Architect & Managing Editor',
    bio: 'Leads DNS authentication tooling, ISP feedback-loop integrations, and technical RFC compliance reviews across Gmail and Microsoft 365 postmaster programs.',
  },
  {
    name: 'Marcus Vance',
    role: 'Infrastructure & SMTP Lead',
    bio: 'Designs dedicated IP warm-up pacing queues, TLS SMTP relay pools, and automated bounce-code remediation telemetry.',
  },
  {
    name: 'Priya Nair',
    role: 'Email Operations & List Hygiene Lead',
    bio: 'Oversees pre-send MX record validation, disposable domain filtering, and suppression list portability for high-volume teams.',
  },
] as const;

export function AboutSection({
  onNavigate,
  branding,
  supportSettings = DEFAULT_SUPPORT_SETTINGS,
}: AboutSectionProps) {
  const brandName = branding.brandName || 'GalaxyMail';
  const primaryEmail = supportSettings.emailIds[0]?.email || 'support@scriptgalaxy.in';
  const primaryPhone = supportSettings.mobileNumbers[0]?.number;

  return (
    <>
      <PageHeaderBand
        eyebrow="Company & software architecture"
        title={`About ${brandName}`}
        subtitle="Enterprise email marketing, transactional delivery, and customer communications software built around domain ownership and strict consent compliance."
      />

      <section className="gm-gloss-canvas border-b border-[#E7E1D3] py-16 sm:py-20">
        <div className="mx-auto max-w-5xl space-y-14 px-4 sm:px-6 lg:px-8">
          {/* Mission & Transparency */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl font-semibold text-[#111528] sm:text-3xl">
                Built around domain ownership and measurable customer engagement
              </h2>
            </div>
            <div className="space-y-4 text-sm leading-relaxed text-[#343A4F] sm:text-base lg:col-span-7">
              <p>
                {brandName} builds permission-based email marketing software, transactional SMTP/REST
                relays, and pre-send MX list hygiene for organizations that refuse to share sender
                reputation with unsolicited senders. Engineered on{' '}
                <span className="font-medium text-[#111528]">scriptgalaxy.in</span>, our platform
                delivers verified domain email today while laying the foundation for an integrated
                CRM and customer lifecycle management suite.
              </p>
              <p>
                Every workspace guides administrators through SPF, 2048-bit DKIM, and DMARC TXT
                record verification before a single campaign queues. Alongside our software console,
                our engineering team publishes open, field-tested guides in the{' '}
                <a
                  href="/blog"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/blog');
                  }}
                  className="font-semibold text-[#85691B] underline underline-offset-4 hover:text-[#111528]"
                >
                  Deliverability Journal
                </a>{' '}
                to help legitimate organizations comply with Gmail, Yahoo, and Microsoft sender
                authentication and consent standards.
              </p>
            </div>
          </div>

          {/* Pillars */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <article className="gm-glass-card rounded-xl p-6">
              <ShieldCheck className="h-5 w-5 text-[#85691B]" aria-hidden="true" />
              <h3 className="font-display mt-3 text-lg font-semibold text-[#111528]">
                Zero-Tolerance Anti-Spam
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4D5366]">
                Every customer list requires verifiable opt-in consent, RFC 8058 one-click
                unsubscribe headers, and continuous pre-send bounce scrubbing.
              </p>
            </article>

            <article className="gm-glass-card rounded-xl p-6">
              <BookOpenCheck className="h-5 w-5 text-[#85691B]" aria-hidden="true" />
              <h3 className="font-display mt-3 text-lg font-semibold text-[#111528]">
                Original Technical Guides
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4D5366]">
                Our articles document real DNS configurations, warm-up curves, and webhook HMAC
                verification under strict{' '}
                <a
                  href="/editorial-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/editorial-policy');
                  }}
                  className="font-semibold text-[#85691B] underline underline-offset-4 hover:text-[#111528]"
                >
                  editorial standards
                </a>
                .
              </p>
            </article>

            <article className="gm-glass-card rounded-xl p-6">
              <Users className="h-5 w-5 text-[#85691B]" aria-hidden="true" />
              <h3 className="font-display mt-3 text-lg font-semibold text-[#111528]">
                Human Engineering Desk
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4D5366]">
                Direct access to real deliverability specialists during{' '}
                <span className="font-medium text-[#111528]">{supportSettings.supportHours}</span>{' '}
                for DNS troubleshooting and domain migration.
              </p>
            </article>
          </div>

          {/* Editorial & Engineering Leadership */}
          <div className="border-t border-[#E7E1D3] pt-10">
            <h2 className="font-display text-2xl font-semibold text-[#111528]">
              Editorial &amp; Deliverability Team
            </h2>
            <p className="mt-2 text-sm text-[#4D5366]">
              Every technical publication and compliance checklist on {brandName} is authored and
              peer-reviewed by our infrastructure and email operations specialists.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {TEAM_MEMBERS.map((member) => (
                <article
                  key={member.name}
                  className="gm-glass-card rounded-xl p-5"
                >
                  <h3 className="font-display text-lg font-semibold text-[#111528]">
                    {member.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-[#85691B]">{member.role}</p>
                  <p className="mt-3 text-sm leading-relaxed text-[#4D5366]">{member.bio}</p>
                </article>
              ))}
            </div>
          </div>

          {/* Publisher Contact Details */}
          <div className="gm-glass-card flex flex-col justify-between gap-6 rounded-xl p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#111528]">
                Direct Publisher &amp; Support Contact
              </h2>
              <div className="flex flex-wrap items-center gap-4 text-sm text-[#343A4F]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-[#85691B]" aria-hidden="true" />
                  <a
                    href={`mailto:${primaryEmail}`}
                    className="font-medium underline decoration-[#9A7B22] underline-offset-4 hover:text-[#111528]"
                  >
                    {primaryEmail}
                  </a>
                </span>
                {primaryPhone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-4 w-4 text-[#85691B]" aria-hidden="true" />
                    <a
                      href={`tel:${primaryPhone}`}
                      className="font-mono text-xs font-medium hover:text-[#111528]"
                    >
                      {primaryPhone}
                    </a>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5D6478]">
                Support Hours: {supportSettings.supportHours}
              </p>
            </div>

            <a
              href="/support"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/support');
              }}
              className="gm-btn gm-gloss-btn-dark inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-md px-5 py-3 text-xs font-semibold"
            >
              <span>Contact Support &amp; Sales</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
