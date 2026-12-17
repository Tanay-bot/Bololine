import { LANGUAGES } from "@/lib/site";

export function LanguageLines() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {LANGUAGES.map((l) => (
        <li key={l.code} className="rounded-2xl border border-ink/10 bg-white p-4">
          <p lang={l.code} dir={l.dir} className="text-lg font-semibold text-ink">
            {l.tagline}
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            {l.name}
            {l.code !== "en" && (
              <>
                {" · "}
                <span lang={l.code}>{l.nativeName}</span>
              </>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}
