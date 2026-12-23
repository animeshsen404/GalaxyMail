import { useEffect, useState } from 'react';
import type { RoutePath } from '../types/galaxyMail';

const CONSENT_STORAGE_KEY = 'galaxymail-cookie-consent';

interface CookieConsentBannerProps {
  onNavigate: (route: RoutePath) => void;
}

export function CookieConsentBanner({ onNavigate }: CookieConsentBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  if (!visible) return null;

  const saveChoice = (choice: 'accepted' | 'essential') => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore storage quota errors
    }
    setVisible(false);
  };

  return (
    <aside
      role="region"
      aria-label="Cookie and privacy preference"
      className="gm-glass-card fixed right-3 bottom-3 left-3 z-40 mx-auto max-w-4xl rounded-xl p-3.5 sm:right-4 sm:bottom-4 sm:left-4 sm:px-5 sm:py-4"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-xs leading-relaxed text-[#343A4F]">
          We use essential browser storage and third-party advertising cookies (including Google
          AdSense when enabled) to improve site reliability and measure content performance. Read our{' '}
          <a
            href="/privacy-policy"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/privacy-policy');
            }}
            className="font-semibold text-[#85691B] underline underline-offset-4 hover:text-[#111528]"
          >
            Privacy Policy
          </a>
          .
        </p>

        <div className="flex flex-wrap shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => saveChoice('essential')}
            className="gm-btn gm-gloss-btn-light min-h-[38px] whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => saveChoice('accepted')}
            className="gm-btn gm-gloss-btn-dark min-h-[38px] whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold"
          >
            Accept Cookies
          </button>
        </div>
      </div>
    </aside>
  );
}
