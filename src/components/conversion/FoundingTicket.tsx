import type { CSSProperties } from "react";
import { site } from "@/lib/site";
import { TicketTilt } from "./TicketTilt";
import p from "./pricing.module.css";

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

export function spotsWord() {
  const n = site.pricing.foundingSpots;
  return WORDS[n] ?? String(n);
}

/**
 * The five founding spots as five lamps. A concept, not a counter: they are
 * all lit, and a slow chase runs along them. Nothing here tracks sign-ups.
 */
export function FoundingLights({ className = "" }: { className?: string }) {
  const n = site.pricing.foundingSpots;
  return (
    <span className={`${p.lights} ${className}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={p.light} style={{ "--i": i } as CSSProperties}>
          <i />
          <b>{String(i + 1).padStart(2, "0")}</b>
        </span>
      ))}
    </span>
  );
}

/** The price as a glowing founding ticket. Server component; tilt is a small client wrapper. */
export function FoundingTicket() {
  const { setupDollars, monthlyDollars } = site.pricing;
  return (
    <TicketTilt className={p.tilt}>
      <div className={p.ticket}>
        <div className={p.main}>
          <span className={p.foil} aria-hidden="true" />
          <span className={p.sheen} aria-hidden="true" />
          <div className={p.topRow}>
            <span className={p.badge}>
              <i aria-hidden="true" />
              Founding rate
            </span>
            <span className={p.serial} aria-hidden="true">
              {site.name} · One plan
            </span>
          </div>

          <p className={p.price}>
            <span className={p.cur}>$</span>
            <span className={p.amount}>{monthlyDollars}</span>
            <span className={p.per}>/month</span>
          </p>
          <p className={p.setup}>
            <span aria-hidden="true" className={p.plus}>
              +
            </span>{" "}
            <strong>${setupDollars}</strong> one-time setup
          </p>

          <ul className={p.terms}>
            <li>Month-to-month</li>
            <li>Cancel anytime</li>
            <li>Billed by invoice</li>
          </ul>
        </div>

        <span className={p.perf} aria-hidden="true" />

        <div className={p.stub}>
          <p className={p.stubKicker}>Founding spots</p>
          <FoundingLights />
          <p className={p.stubText}>
            The founding rate is for the first {spotsWord()} businesses.
          </p>
          <p className={p.admit} aria-hidden="true">
            <span>Admit one business</span>
            <span className={p.barcode} />
          </p>
        </div>
      </div>
    </TicketTilt>
  );
}
