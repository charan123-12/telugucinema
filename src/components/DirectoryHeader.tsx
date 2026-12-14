interface DirectoryHeaderProps {
  indexLabel: string;
  title: string;
  description: string;
  countLabel: string;
}

export function DirectoryHeader({
  indexLabel,
  title,
  description,
  countLabel,
}: DirectoryHeaderProps) {
  return (
    <section className="border-b border-[#1F1F1F] pb-10 pt-12 sm:pt-16">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] text-[#E50914] tabular-mono">
            {indexLabel}
          </p>
          <h1 className="display-tight mt-3 text-4xl font-extrabold text-white sm:text-6xl lg:text-7xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#888888] sm:text-lg">
            {description}
          </p>
        </div>
        <div className="shrink-0 border-t border-[#1F1F1F] pt-3 md:border-t-0 md:pt-0 md:text-right">
          <p className="text-xs tracking-[0.16em] text-[#888888] tabular-mono">{countLabel}</p>
        </div>
      </div>
    </section>
  );
}
