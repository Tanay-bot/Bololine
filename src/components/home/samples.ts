import type { LanguageCode } from "@/lib/options";

// The "Hear it" clips: one short recording per language, cut from real calls
// to the demo line (recorded in January). Until a language has an entry here,
// the home page shows its "sample recording coming in January" state.
//
// To add a clip:
//   1. Put the file in public/audio/, e.g. public/audio/spice-garden-hi.mp3
//      (MP3 or M4A, mono, 64–96 kbps, under ~40 seconds).
//   2. Add an entry below. `lines` is optional: give each spoken line with the
//      second it starts at, and the transcript under the player highlights
//      along with the audio. Original-script lines need `lang`, and a native
//      speaker should check them before launch.
//
//   hi: {
//     src: "/audio/spice-garden-hi.mp3",
//     lines: [
//       { at: 0, who: "agent", text: "Thanks for calling Spice Garden in Sugar Land! …" },
//       { at: 6.5, who: "caller", lang: "hi", text: "…", translation: "Hello, how late are you open tonight?" },
//     ],
//   },

export type SampleLine = {
  /** Seconds from the start of the clip. */
  at: number;
  who: "agent" | "caller";
  text: string;
  /** Language of `text` when it isn't English. */
  lang?: LanguageCode;
  /** English translation, shown under an original-script line. */
  translation?: string;
};

export type Sample = { src: string; lines?: SampleLine[] };

export const SAMPLES: Partial<Record<LanguageCode, Sample>> = {};
