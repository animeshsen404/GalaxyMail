import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  DEFAULT_SITE_BRANDING,
  DEFAULT_SUPPORT_SETTINGS,
} from '../config/platformConfig';
import type {
  RoutePath,
  SiteBranding,
  SupportSettings,
} from '../types/galaxyMail';
import { isValidEmailAddress } from '../utils/galaxyMailLogic';
import { BrandLogoMark } from './BrandLogoMark';

interface FooterProps {
  onNavigate: (route: RoutePath) => void;
  branding?: SiteBranding;
  supportSettings?: SupportSettings;
}

export function Footer({
  onNavigate,
  branding = DEFAULT_SITE_BRANDING,
  supportSettings = DEFAULT_SUPPORT_SETTINGS,
}: FooterProps) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterFeedback, setNewsletterFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleLinkClick = (event: React.MouseEvent, route: RoutePath) => {
    event.preventDefault();
    onNavigate(route);
  };

  const handleSubscribe = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!isValidEmailAddress(trimmed)) {
      setNewsletterFeedback({
        ok: false,
        message: 'Enter a valid email address to receive product updates.',
      });
      return;
    }
    setNewsletterFeedback({
      ok: true,
      message: `Subscribed ${trimmed} to monthly deliverability notes.`,
    });
    setNewsletterEmail('');
  };

  return (
    <footer className="gm-gloss-dark text-[#E8E4D8]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="min-w-0 lg:col-span-4">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="group inline-flex w-fit items-center"
              aria-label={branding.brandAlt || branding.brandName || 'GalaxyMail Home'}
            >
              <BrandLogoMark branding={branding} variant="footer" />
            </a>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#98A2BE]">
              Own-domain email marketing and customer engagement platform built for verified inbox
              placement, opt-in contact hygiene, and transparent delivery telemetry.
            </p>
          </div>

          {/* Navigation Columns */}
          <div className="min-w-0 lg:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white">
              Pages
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#B8C0D6]">
              <li>
                <a
                  href="/"
                  onClick={(e) => handleLinkClick(e, '/')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="/features"
                  onClick={(e) => handleLinkClick(e, '/features')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="/dashboard"
                  onClick={(e) => handleLinkClick(e, '/dashboard')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Dashboard
                </a>
              </li>
              <li>
                <a
                  href="/pricing"
                  onClick={(e) => handleLinkClick(e, '/pricing')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Pricing
                </a>
              </li>
              <li>
                <a
                  href="/careers"
                  onClick={(e) => handleLinkClick(e, '/careers')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Careers
                </a>
              </li>
              <li>
                <a
                  href="/blog"
                  onClick={(e) => handleLinkClick(e, '/blog')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Blog
                </a>
              </li>
            </ul>
          </div>

          <div className="min-w-0 lg:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white">
              Company &amp; Policies
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#B8C0D6]">
              <li>
                <a
                  href="/about"
                  onClick={(e) => handleLinkClick(e, '/about')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  About Us
                </a>
              </li>
              <li>
                <a
                  href="/careers"
                  onClick={(e) => handleLinkClick(e, '/careers')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Jobs &amp; Internships
                </a>
              </li>
              <li>
                <a
                  href="/editorial-policy"
                  onClick={(e) => handleLinkClick(e, '/editorial-policy')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Editorial Policy
                </a>
              </li>
              <li>
                <a
                  href="/privacy-policy"
                  onClick={(e) => handleLinkClick(e, '/privacy-policy')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  onClick={(e) => handleLinkClick(e, '/terms')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Terms of Service
                </a>
              </li>
              <li>
                <a
                  href="/support"
                  onClick={(e) => handleLinkClick(e, '/support')}
                  className="inline-block transition-colors duration-150 hover:text-[#D6BA59]"
                >
                  Support Desk
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter & Direct Support */}
          <div className="min-w-0 lg:col-span-4">
            <h3 className="font-display text-sm font-semibold text-white">
              Deliverability Updates
            </h3>
            <form onSubmit={handleSubscribe} noValidate className="mt-4">
              <label htmlFor="footer-newsletter-email" className="sr-only">
                Email address for product updates
              </label>
              <div className="flex items-center border-b border-[#2F3A5C] pb-2 transition-colors duration-150 focus-within:border-[#D6BA59]">
                <input
                  id="footer-newsletter-email"
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="w-full bg-transparent text-sm text-white placeholder:text-[#7F8AA8] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Subscribe to deliverability updates"
                  className="group ml-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#D6BA59] transition-all duration-150 hover:bg-[#18203B] active:scale-90"
                >
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
              {newsletterFeedback && (
                <p
                  role="status"
                  className={`mt-2 text-xs ${
                    newsletterFeedback.ok ? 'text-emerald-400' : 'text-[#D6BA59]'
                  }`}
                >
                  {newsletterFeedback.message}
                </p>
              )}
            </form>
            <div className="mt-4 space-y-1.5 text-sm text-[#B8C0D6]">
              <div>
                <span className="text-[#8892AE]">
                  {supportSettings.emailIds[0]?.label || 'Email'}:
                </span>{' '}
                <a
                  href="/support"
                  onClick={(e) => handleLinkClick(e, '/support')}
                  className="break-all underline decoration-[#D6BA59]/70 underline-offset-4 transition-colors duration-150 hover:text-white sm:break-normal"
                >
                  {supportSettings.emailIds[0]?.email || 'support@scriptgalaxy.in'}
                </a>
              </div>
              {supportSettings.mobileNumbers[0] && (
                <div>
                  <span className="text-[#8892AE]">
                    {supportSettings.mobileNumbers[0].label}:
                  </span>{' '}
                  <a
                    href={`tel:${supportSettings.mobileNumbers[0].number}`}
                    className="font-mono text-xs text-[#E8E4D8] transition-colors duration-150 hover:text-[#D6BA59]"
                  >
                    {supportSettings.mobileNumbers[0].number}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#1D243C] bg-[#090C16] px-4 py-4">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 text-xs text-[#98A2BE] sm:flex-row sm:items-center sm:px-2 lg:px-4">
          <p>© 2026 GalaxyMail. All rights reserved.</p>
          <p className="text-[#B8C0D6]">
            Support hours: {supportSettings.supportHours}
            <span className="mx-2 text-[#D6BA59]" aria-hidden="true">·</span>
            SPF, DKIM &amp; DMARC Ready
          </p>
        </div>
      </div>
    </footer>
  );
}
