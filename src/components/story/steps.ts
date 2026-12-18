// The four steps of /how-it-works, in the spec's words. The scroll story,
// the hero's step rail and the stacked reduced-motion layout all read this.
import { LANGUAGES } from "@/lib/options";

const others = LANGUAGES.filter((l) => l.code !== "en").map((l) => l.name);
const otherList = `${others.slice(0, -1).join(", ")} or ${others[others.length - 1]}`;

export type Step = {
  n: 1 | 2 | 3 | 4;
  id: string;
  /** One word for the step rail and the stage's nav. */
  short: string;
  kicker: string;
  title: string;
  body: string;
  facts: string[];
  /** The stage's caption clock (illustration). */
  clock: string;
  /** The hero's call-log line for this step (illustration). */
  log: string;
};

export const STEPS: Step[] = [
  {
    n: 1,
    id: "step-1",
    short: "Setup",
    kicker: "In person, in your language",
    title: "We set it up in person",
    body: "Two of us visit your business and sit down with you, in your language. We load your hours, your menu or services, your prices and the questions customers always ask. Your business gets its own local BoloLine number.",
    facts: ["About an hour", "Nothing to install", "Your own local number"],
    clock: "Tue · 2:30 PM",
    log: "Setup visit at the counter",
  },
  {
    n: 2,
    id: "step-2",
    short: "Forward",
    kicker: "You keep your number",
    title: "Your missed calls forward to BoloLine",
    body: "You keep the number your customers already know. We turn on conditional call forwarding, so calls you don’t answer, or that come in while the line is busy, go to BoloLine. You can also list the BoloLine number as your after-hours line.",
    facts: ["No answer → BoloLine", "Busy → BoloLine", "Optional after-hours line"],
    clock: "Fri · 6:47 PM",
    log: "Rings out at the counter, forwards",
  },
  {
    n: 3,
    id: "step-3",
    short: "Answer",
    kicker: "Six languages, one line",
    title: "It answers in your customer’s language",
    body: `Once the call reaches BoloLine, it picks up within two rings and greets the caller with your business name in English, then offers your customers’ main other language. If the caller speaks ${otherList}, it switches. It says early on that it’s an AI assistant, and it answers only from your info.`,
    facts: ["Picks up within two rings", "Says it’s an AI assistant", "Never makes up prices"],
    clock: "Fri · 6:47 PM",
    log: `Answered, switches to ${LANGUAGES.find((l) => l.code === "hi")!.name}`,
  },
  {
    n: 4,
    id: "step-4",
    short: "Report",
    kicker: "Texts, a dashboard, a report",
    title: "You get texts and a monthly report",
    body: "Every message, booking or order request lands in your dashboard and texts you a one-line English summary. Callers who hang up early get a text back. On the first of each month you get a report of calls answered and customers recovered.",
    facts: ["A text for every request", "Early hang-ups get a text back", "A report on the 1st"],
    clock: "Fri · 7:13 PM",
    log: "Owner gets the order request",
  },
];
