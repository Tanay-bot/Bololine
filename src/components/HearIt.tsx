import { LANGUAGES, type LanguageCode } from "@/lib/site";

// Audio clips cut from real demo calls (Milestone 2). Drop each file in
// public/audio/ and add its path here, e.g. hi: "/audio/spice-garden-hi.mp3".
const SAMPLES: Partial<Record<LanguageCode, string>> = {};

export function HearIt() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {LANGUAGES.map((l) => {
        const src = SAMPLES[l.code];
        return (
          <li key={l.code} className="rounded-2xl border border-ink/10 bg-white p-4">
            <p className="font-bold">
              {l.name}
              {l.code !== "en" && (
                <span lang={l.code} className="ml-2 font-normal text-ink-soft">
                  {l.nativeName}
                </span>
              )}
            </p>
            {src ? (
              <audio controls preload="none" className="mt-3 w-full" src={src}>
                <a href={src}>Download the {l.name} sample</a>
              </audio>
            ) : (
              <p className="mt-3 rounded-xl bg-sand px-3 py-3 text-sm text-ink-soft">
                Sample recording coming in January, from a real call to our demo line.
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
