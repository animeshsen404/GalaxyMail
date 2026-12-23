import { useEffect, useRef } from 'react';

const MAX_ACTIVE_BURSTS = 8;

const PLANE_SVG =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M22 2 11 13" />' +
  '<path d="M22 2 15 22l-4-9-9-4 20-7Z" fill="currentColor" fill-opacity="0.22" />' +
  '</svg>';

const ENVELOPE_SVG =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="2" y="4" width="20" height="16" rx="2.5" fill="currentColor" fill-opacity="0.18" />' +
  '<path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />' +
  '</svg>';

/**
 * Lightweight, zero-React-rerender mail-sending click animation layer.
 * Renders a GPU-accelerated paper-plane launch, envelope echo, and gold ripple on click.
 */
export function InteractiveMailEffects() {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotionQuery.matches) return;

    const layer = layerRef.current;
    if (!layer) return;

    let activeBursts = 0;

    const handleClick = (event: MouseEvent) => {
      if (event.button !== 0 || reducedMotionQuery.matches) return;
      if (event.clientX === 0 && event.clientY === 0) return;

      const target = event.target instanceof HTMLElement ? event.target : null;
      const isTextField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (activeBursts >= MAX_ACTIVE_BURSTS) return;
      activeBursts += 1;

      const x = event.clientX;
      const y = event.clientY;
      const isInteractive = Boolean(target?.closest('button, a[href], [role="tab"]'));

      const host = document.createElement('div');
      host.className = 'gm-mail-burst';
      host.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      const ripple = document.createElement('span');
      ripple.className = isInteractive ? 'gm-click-ripple gm-click-ripple--cta' : 'gm-click-ripple';
      host.appendChild(ripple);

      if (!isTextField) {
        const plane = document.createElement('span');
        plane.className = isInteractive
          ? 'gm-click-plane gm-click-plane--cta'
          : 'gm-click-plane';
        const tilt = ((Math.random() - 0.5) * 14).toFixed(1);
        plane.style.setProperty('--gm-tilt', `${tilt}deg`);
        plane.innerHTML = PLANE_SVG;
        host.appendChild(plane);

        if (isInteractive) {
          const envelope = document.createElement('span');
          envelope.className = 'gm-click-envelope';
          envelope.innerHTML = ENVELOPE_SVG;
          host.appendChild(envelope);
        }

        const sparkAngles = isInteractive ? [-42, -18, 8, -72] : [-36, -12, 16];
        for (let i = 0; i < sparkAngles.length; i += 1) {
          const spark = document.createElement('span');
          spark.className = 'gm-click-spark';
          const rad = (sparkAngles[i] * Math.PI) / 180;
          const dist = isInteractive ? 34 + (i % 2) * 16 : 24 + (i % 2) * 10;
          spark.style.setProperty('--gm-sx', `${(Math.cos(rad) * dist).toFixed(1)}px`);
          spark.style.setProperty('--gm-sy', `${(Math.sin(rad) * dist).toFixed(1)}px`);
          host.appendChild(spark);
        }
      }

      layer.appendChild(host);

      const cleanupTimer = window.setTimeout(() => {
        host.remove();
        activeBursts = Math.max(0, activeBursts - 1);
      }, 760);

      host.dataset.tid = String(cleanupTimer);
    };

    document.addEventListener('click', handleClick, { passive: true, capture: true });

    return () => {
      document.removeEventListener('click', handleClick, true);
      layer.querySelectorAll('.gm-mail-burst').forEach((node) => {
        const el = node as HTMLElement;
        const tid = Number(el.dataset.tid);
        if (tid) window.clearTimeout(tid);
        el.remove();
      });
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="gm-fx-layer pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    />
  );
}
