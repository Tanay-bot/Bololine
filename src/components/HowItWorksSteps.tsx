export const STEPS = [
  {
    title: "We set it up in person",
    short: "Our team visits your business and sets everything up with you, in your language.",
    long: "Two of us come to your business, talk with you in your language, and load in your hours, menu or services, prices and common questions. We give you your own local BoloLine number. Setup takes about an hour.",
  },
  {
    title: "Your missed calls forward to BoloLine",
    short: "You keep your number. Calls you can’t pick up go to BoloLine.",
    long: "You keep your existing number. We turn on conditional call forwarding on your line, so when you don’t answer or the line is busy, the call goes to BoloLine. You can also list the BoloLine number as your after-hours line.",
  },
  {
    title: "It answers in your customer’s language",
    short: "English, Hindi, Urdu, Spanish, Vietnamese or Mandarin — it switches when they do.",
    long: "BoloLine picks up within two rings, greets the caller by your business name in English and offers your customers’ main other language. If the caller speaks Hindi, Urdu, Spanish, Vietnamese or Mandarin, it switches for the rest of the call. It tells callers they are talking to an AI assistant, and it only answers from the information you gave us.",
  },
  {
    title: "You get texts and a monthly report",
    short: "Every message, booking or order texts you. Each month you see what BoloLine caught.",
    long: "Every message, booking request or order request lands in your dashboard and texts you a one-line summary in English. Callers who hang up early get a text back. On the first of each month you get a report of calls answered and customers recovered.",
  },
] as const;

export function HowItWorksSteps({ detail = "short" }: { detail?: "short" | "long" }) {
  return (
    <ol className={`grid gap-4 ${detail === "short" ? "sm:grid-cols-2 lg:grid-cols-4" : ""}`}>
      {STEPS.map((s, i) => (
        <li key={s.title} className="flex gap-4 rounded-2xl border border-ink/10 bg-white p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-marigold-soft text-lg font-extrabold text-clay">
            {i + 1}
          </span>
          <div>
            <h3 className="text-lg font-bold">{s.title}</h3>
            <p className="mt-1 text-ink-soft">{detail === "short" ? s.short : s.long}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
