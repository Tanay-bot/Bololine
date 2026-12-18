// Per-industry art direction for the shared IndustryPage. The words callers
// say, the pains and what BoloLine takes down live in src/lib/industries.ts;
// this file only decides how each page looks and labels things.
import type { Industry } from "@/lib/industries";
import type { LanguageCode } from "@/lib/options";

export type Slug = Industry["slug"];

/** How BoloLine handles a question: answers from the owner's info, takes a request, or takes a message. */
export type Handling = { kind: "info" | "request" | "message"; label: string };

export type IndustryLook = {
  /** Sample-call language: the page's colour. */
  lang: LanguageCode;
  /** Who it's for, in the hero eyebrow. */
  eyebrow: string;
  /** The hero illustration's caption. */
  sceneCaption: string;
  /** Paper shape for question cards and the request slip. */
  paper: "ticket" | "card" | "tag" | "note";
  /** One entry per question in industries.ts, same order. */
  handling: Handling[];
  /** Closing headline: plain part, then the serif accent. */
  closer: [string, string];
  /** Short noun for the owner, used in copy ("the restaurant"). */
  owner: string;
};

const fromHours: Handling = { kind: "info", label: "From your hours" };
const msg: Handling = { kind: "message", label: "Takes a message" };

export const LOOKS: Record<Slug, IndustryLook> = {
  restaurants: {
    lang: "hi",
    eyebrow: "For restaurants",
    sceneCaption: "The rush is on. Every hand is busy.",
    paper: "ticket",
    handling: [
      fromHours,
      { kind: "info", label: "From your menu" },
      { kind: "info", label: "From your menu prices" },
      msg,
      { kind: "info", label: "From your saved details" },
      { kind: "request", label: "Takes a pickup order request" },
    ],
    closer: ["Keep cooking.", "BoloLine has the phone."],
    owner: "the restaurant",
  },
  salons: {
    lang: "es",
    eyebrow: "For salons",
    sceneCaption: "Mid-color, mid-pedicure. Nobody can let go.",
    paper: "card",
    handling: [
      { kind: "info", label: "From your price list" },
      fromHours,
      { kind: "request", label: "Takes a booking request" },
      { kind: "info", label: "From your services" },
      { kind: "info", label: "From your services" },
    ],
    closer: ["Finish the set.", "BoloLine has the phone."],
    owner: "the salon",
  },
  "auto-shops": {
    lang: "vi",
    eyebrow: "For auto shops",
    sceneCaption: "Everyone’s under a car. The phone keeps ringing.",
    paper: "tag",
    handling: [
      { kind: "info", label: "From your services and prices" },
      { kind: "info", label: "From your price list" },
      fromHours,
      { kind: "request", label: "Takes an appointment request" },
      { kind: "message", label: "Takes a message. Never guesses." },
    ],
    closer: ["Stay under the car.", "BoloLine takes the call."],
    owner: "the shop",
  },
  tutoring: {
    lang: "zh",
    eyebrow: "For tutoring centers",
    sceneCaption: "Class is in session. A parent is calling.",
    paper: "note",
    handling: [
      { kind: "info", label: "From your programs" },
      { kind: "info", label: "From your programs" },
      { kind: "info", label: "From your fees" },
      { kind: "request", label: "Takes a trial-class request" },
      { kind: "info", label: "From your schedule" },
    ],
    closer: ["Keep teaching.", "BoloLine takes the call."],
    owner: "the center",
  },
};

export const SLUGS: Slug[] = ["restaurants", "salons", "auto-shops", "tutoring"];
