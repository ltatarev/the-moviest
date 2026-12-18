type TonightHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
};

/**
 * The page masthead, kept short: on a phone the pick below it has to show
 * without a long scroll.
 */
export function TonightHeader({
  eyebrow,
  title,
  description,
}: TonightHeaderProps) {
  return (
    <header className="pt-6 sm:pt-10">
      <p className="mb-2.5 flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[.18em] text-accent-soft">
        <span className="h-[7px] w-[7px] rounded-full bg-accent" />
        {eyebrow}
      </p>

      <h1 className="text-balance font-display text-[30px] font-bold leading-[1.05] tracking-[-.035em] sm:text-[42px] lg:text-5xl">
        {title}
      </h1>

      <p className="mt-3 max-w-[600px] text-[15px] leading-relaxed text-dim">
        {description}
      </p>
    </header>
  );
}
