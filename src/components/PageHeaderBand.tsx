interface PageHeaderBandProps {
  eyebrow?: string;
  title: string;
  subtitle: string;
}

export function PageHeaderBand({ eyebrow, title, subtitle }: PageHeaderBandProps) {
  return (
    <section className="gm-gloss-dark gm-shine-sweep border-b border-[#242C47] py-14 text-[#F5F2EA] sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {eyebrow && (
          <div className="mb-3 flex items-center gap-3">
            <span className="h-px w-6 bg-[#D6BA59]" aria-hidden="true" />
            <p className="text-xs font-medium tracking-wide text-[#D6BA59]">
              {eyebrow}
            </p>
          </div>
        )}
        <h1 className="font-display max-w-2xl [text-wrap:balance] text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
          {title}
        </h1>
        <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#B8C0D6] sm:text-base">
          {subtitle}
        </p>
      </div>
    </section>
  );
}
