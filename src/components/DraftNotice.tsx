export function DraftNotice() {
  return (
    <p role="note" className="mb-8 rounded-2xl border-2 border-dashed border-clay bg-clay/5 px-5 py-4 font-bold text-clay">
      Draft, to be reviewed by an adult. This placeholder is not final and is not legal advice.
    </p>
  );
}

export function LegalBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-3xl space-y-4 text-lg text-ink-soft [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-ink [&_li]:ml-5 [&_ul]:list-disc [&_ul]:space-y-1">
      {children}
    </div>
  );
}
