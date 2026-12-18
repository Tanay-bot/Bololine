import s from "./conversion.module.css";

const STEPS = [
  { title: "We call or text you", body: "to pick a time that works around your rush." },
  { title: "We visit and show a live demo", body: "at your business, in your language." },
  { title: "If you like it, we set it up that day", body: "Your number stays yours. Missed calls forward to BoloLine." },
] as const;

/** "What happens next", drawn as a short call log. Server component. */
export function NextSteps({ headingId, className = "" }: { headingId: string; className?: string }) {
  return (
    <div className={`${s.next} ${className}`}>
      <p className="kicker">After you send it</p>
      <h2 id={headingId} className="display text-display-sm mt-2 text-moon">
        What happens <em>next</em>
      </h2>
      <ol className={s.nextList}>
        {STEPS.map((step, i) => (
          <li key={step.title} className={s.nextItem}>
            <span className={s.nextDot} aria-hidden="true">
              {i + 1}
            </span>
            <span>
              <strong className="block text-moon">{step.title}</strong>
              <span className="text-mist">{step.body}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
