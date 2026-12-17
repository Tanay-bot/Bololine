export function Section({
  id,
  eyebrow,
  title,
  intro,
  children,
  className = "",
}: {
  id?: string;
  eyebrow?: string;
  title?: string;
  intro?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`px-4 py-14 sm:py-20 ${className}`}>
      <div className="mx-auto max-w-6xl">
        {(eyebrow || title || intro) && (
          <div className="mb-8 max-w-2xl">
            {eyebrow && <p className="text-sm font-bold uppercase tracking-wider text-clay">{eyebrow}</p>}
            {title && <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>}
            {intro && <div className="mt-3 text-lg text-ink-soft">{intro}</div>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export function PageHero({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: React.ReactNode }) {
  return (
    <section className="bg-sand px-4 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl">
        {eyebrow && <p className="text-sm font-bold uppercase tracking-wider text-clay">{eyebrow}</p>}
        <h1 className="mt-2 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        {intro && <div className="mt-4 max-w-2xl text-lg text-ink-soft sm:text-xl">{intro}</div>}
      </div>
    </section>
  );
}
