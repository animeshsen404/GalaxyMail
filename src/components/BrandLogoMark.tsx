import { useEffect, useState } from 'react';
import type { SiteBranding } from '../types/galaxyMail';
import { getLogoFrameClasses, normalizeLogoSize } from '../utils/galaxyMailLogic';

interface BrandLogoMarkProps {
  branding: SiteBranding;
  variant: 'navbar' | 'footer' | 'admin';
  forceSurface?: 'light' | 'dark';
}

export function BrandLogoMark({
  branding,
  variant,
  forceSurface,
}: BrandLogoMarkProps) {
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    setLogoError(false);
  }, [branding.logoUrl]);

  const resolvedSize = normalizeLogoSize(branding.logoSize);
  const { containerClass, imageClass } = getLogoFrameClasses(
    branding.logoShape,
    variant,
    resolvedSize
  );

  const surface: 'light' | 'dark' =
    forceSurface ?? (variant === 'navbar' ? 'light' : 'dark');
  const showBrandName = branding.showBrandName !== false;
  const brandName = (branding.brandName ?? 'GalaxyMail').trim() || 'GalaxyMail';
  const brandTagline = (branding.brandTagline ?? '').trim();
  const hasImage = Boolean(branding.logoUrl.trim()) && !logoError;

  const titleSizeClass =
    variant === 'admin'
      ? resolvedSize === 'lg'
        ? 'text-lg'
        : resolvedSize === 'sm'
        ? 'text-[15px]'
        : 'text-base'
      : variant === 'footer'
      ? resolvedSize === 'lg'
        ? 'text-2xl'
        : resolvedSize === 'sm'
        ? 'text-lg'
        : 'text-xl'
      : resolvedSize === 'lg'
      ? 'text-[22px]'
      : resolvedSize === 'sm'
      ? 'text-base'
      : 'text-lg';

  const taglineSizeClass =
    variant === 'footer' ? 'text-[11px]' : 'text-[10px]';

  const titleColorClass =
    surface === 'dark'
      ? 'text-white group-hover:text-[#D6BA59]'
      : 'text-[#111528] group-hover:text-[#9A7B22]';

  const taglineColorClass =
    surface === 'dark'
      ? 'text-[#D6BA59]/90'
      : 'text-[#736A0E]';

  const gapClass =
    variant === 'admin' || resolvedSize === 'sm' ? 'gap-2.5' : 'gap-3';

  const rootWidthClass =
    variant === 'navbar'
      ? 'min-w-0 max-w-[calc(100vw-6.5rem)] sm:max-w-none overflow-hidden'
      : variant === 'admin'
      ? 'min-w-0 max-w-[calc(100vw-11rem)] sm:max-w-none overflow-hidden'
      : 'min-w-0 max-w-full overflow-hidden';

  return (
    <span className={`inline-flex items-center whitespace-nowrap ${rootWidthClass} ${gapClass}`}>
      {hasImage ? (
        <span className={`${containerClass} shrink-0`}>
          <img
            src={branding.logoUrl}
            alt={branding.brandAlt || brandName}
            width={196}
            height={56}
            decoding="async"
            fetchPriority={variant === 'navbar' ? 'high' : undefined}
            loading={variant === 'footer' ? 'lazy' : undefined}
            referrerPolicy="no-referrer"
            onError={() => setLogoError(true)}
            className={imageClass}
          />
        </span>
      ) : !showBrandName ? (
        <span
          className={`font-display truncate font-bold tracking-tight transition-colors duration-150 ${titleSizeClass} ${titleColorClass}`}
        >
          {brandName}
        </span>
      ) : null}

      {showBrandName && (
        <span className="flex min-w-0 flex-col justify-center leading-none">
          <span
            className={`font-display truncate font-bold tracking-tight transition-colors duration-150 ${titleSizeClass} ${titleColorClass}`}
          >
            {brandName}
          </span>
          {brandTagline && (
            <span
              className={`mt-1 truncate font-medium tracking-[0.06em] uppercase ${taglineSizeClass} ${taglineColorClass}`}
            >
              {brandTagline}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
