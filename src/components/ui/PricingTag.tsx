import { site } from "@/lib/site";
import s from "./ui.module.css";

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/**
 * The price, always from site.pricing: $199 setup + $99/month, founding rate
 * for the first five businesses, month-to-month.
 *   variant="inline" one line, for running copy or a footer
 *   variant="card"   the big glowing price block (pricing page, closers)
 */
export function PricingTag({ variant = "card", className = "" }: { variant?: "inline" | "card"; className?: string }) {
  const { setupDollars, monthlyDollars, foundingSpots } = site.pricing;
  const spots = WORDS[foundingSpots] ?? String(foundingSpots);
  if (variant === "inline") {
    return (
      <span className={className}>
        <strong className="font-extrabold text-moon">${setupDollars}</strong> setup +{" "}
        <strong className="font-extrabold text-moon">${monthlyDollars}</strong>/month. Founding rate for the first {spots}{" "}
        businesses. Month-to-month, cancel anytime.
      </span>
    );
  }
  return (
    <div className={`${s.price} ${className}`}>
      <p className={s.priceRow}>
        <span className={s.priceNum}>
          <span className={s.priceCur}>$</span>
          {monthlyDollars}
          <span className={s.priceUnit}>/month</span>
        </span>
        <span className={s.pricePlus} aria-hidden="true">
          +
        </span>
        <span className={s.priceSetup}>
          ${setupDollars}
          <span className={s.priceUnit}> one-time setup</span>
        </span>
      </p>
      <p className={s.priceNote}>
        <span className={s.priceBadge}>Founding rate</span> for the first {spots} businesses. Month-to-month, cancel anytime.
      </p>
    </div>
  );
}
