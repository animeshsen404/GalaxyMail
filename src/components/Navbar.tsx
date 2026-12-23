import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { DEFAULT_SITE_BRANDING } from '../config/platformConfig';
import type { RoutePath, SiteBranding } from '../types/galaxyMail';
import { BrandLogoMark } from './BrandLogoMark';
import { EDITORIAL_EASE, EntranceItem } from './MotionPrimitives';

interface NavbarProps {
  activeRoute: RoutePath;
  onNavigate: (route: RoutePath) => void;
  onStartTrialClick: () => void;
  branding?: SiteBranding;
}

const NAV_LINKS: { route: RoutePath; label: string }[] = [
  { route: '/', label: 'Home' },
  { route: '/features', label: 'Features' },
  { route: '/dashboard', label: 'Dashboard' },
  { route: '/pricing', label: 'Pricing' },
  { route: '/careers', label: 'Careers' },
  { route: '/blog', label: 'Blog' },
  { route: '/support', label: 'Support' },
];

export function Navbar({
  activeRoute,
  onNavigate,
  onStartTrialClick,
  branding = DEFAULT_SITE_BRANDING,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const handleNavClick = (event: React.MouseEvent, route: RoutePath) => {
    event.preventDefault();
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="gm-glass-header sticky top-0 z-40 border-b border-white/60 transition-colors duration-200 dark:border-[#242C47]/90">
      <div className="mx-auto flex min-h-[4.75rem] max-w-7xl items-center justify-between gap-2 px-4 py-2 sm:gap-4 sm:px-6 lg:gap-6 lg:px-8">
        {/* Zone 1: Brand Emblem & Wordmark */}
        <EntranceItem delay={0.02} yOffset={6} duration={0.28} className="min-w-0 shrink">
          <a
            href="/"
            onClick={(e) => handleNavClick(e, '/')}
            className="group inline-flex max-w-full min-w-0 items-center whitespace-nowrap rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22]"
            aria-label={branding.brandAlt || branding.brandName || 'GalaxyMail Home'}
          >
            <BrandLogoMark branding={branding} variant="navbar" />
          </a>
        </EntranceItem>

        {/* Zone 2: Clean Single-Line Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-5 lg:flex xl:gap-7"
        >
          {NAV_LINKS.map((link, idx) => {
            const isActive =
              link.route === '/blog'
                ? activeRoute === '/blog' || activeRoute.startsWith('/blog/')
                : activeRoute === link.route;
            return (
              <motion.a
                key={link.route}
                href={link.route}
                onClick={(e) => handleNavClick(e, link.route)}
                aria-current={isActive ? 'page' : undefined}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.26,
                  delay: 0.04 + idx * 0.03,
                  ease: EDITORIAL_EASE,
                }}
                className={`relative whitespace-nowrap shrink-0 text-sm transition-colors duration-150 ${
                  isActive
                    ? 'font-semibold text-[#111528] dark:text-[#D6BA59]'
                    : 'gm-nav-underline font-medium text-[#4D5366] hover:text-[#111528] dark:text-[#B8C0D6] dark:hover:text-[#F5F2EA]'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    aria-hidden="true"
                    className="absolute right-0 -bottom-1.5 left-0 h-[2px] bg-[#9A7B22] dark:bg-[#D6BA59]"
                  />
                )}
              </motion.a>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action & Mobile Drawer Trigger */}
        <div className="flex shrink-0 items-center gap-2.5">

          <EntranceItem
            delay={0.22}
            yOffset={6}
            duration={0.28}
            className="hidden shrink-0 sm:inline-flex"
          >
            <a
              href="/support"
              onClick={(e) => {
                e.preventDefault();
                onStartTrialClick();
              }}
              className="gm-btn gm-gloss-btn-dark inline-flex whitespace-nowrap shrink-0 items-center rounded-md border border-[#9A7B22]/80 bg-[#0D111F] px-5 py-2.5 text-xs font-semibold tracking-wide text-white hover:border-[#D6BA59] hover:bg-[#19213D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22] dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E] dark:hover:bg-[#E2C96E]"
            >
              Start Free Trial
            </a>
          </EntranceItem>

          <EntranceItem
            delay={0.2}
            yOffset={6}
            duration={0.26}
            className="inline-flex shrink-0 lg:hidden"
          >
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="gm-btn gm-gloss-btn-light inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#DED7C6]/90 text-[#111528] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7B22] dark:border-[#242C47] dark:bg-[#12182D] dark:text-[#F5F2EA] dark:hover:bg-[#18203B]"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </EntranceItem>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-navigation-drawer"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
            className="gm-glass-header border-t border-white/60 px-4 py-4 lg:hidden dark:border-[#242C47]"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const isActive =
                  link.route === '/blog'
                    ? activeRoute === '/blog' || activeRoute.startsWith('/blog/')
                    : activeRoute === link.route;
                return (
                  <a
                    key={link.route}
                    href={link.route}
                    onClick={(e) => handleNavClick(e, link.route)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`rounded-md px-3 py-2.5 text-base font-medium transition-colors duration-150 ${
                      isActive
                        ? 'bg-[#0D111F] text-white dark:bg-[#18203B] dark:text-[#D6BA59]'
                        : 'text-[#111528] hover:bg-white dark:text-[#F5F2EA] dark:hover:bg-[#12182D]'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
              <a
                href="/support"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileOpen(false);
                  onStartTrialClick();
                }}
                className="gm-btn gm-gloss-btn-dark mt-2 block w-full rounded-md border border-[#9A7B22] bg-[#0D111F] px-4 py-3 text-center text-xs font-semibold tracking-wide text-white hover:bg-[#19213D] dark:border-[#D6BA59] dark:bg-[#D6BA59] dark:text-[#0B0F1E]"
              >
                Start Free Trial
              </a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
