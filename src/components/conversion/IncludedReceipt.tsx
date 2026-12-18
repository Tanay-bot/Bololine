import { site } from "@/lib/site";
import p from "./pricing.module.css";

/**
 * "Everything included", printed as a receipt that feeds out of a slot as
 * it scrolls into view (CSS scroll-driven; still under reduced motion).
 */
export function IncludedReceipt({ items }: { items: readonly string[] }) {
  const { setupDollars, monthlyDollars } = site.pricing;
  return (
    <div className={p.printer}>
      <span className={p.slot} aria-hidden="true">
        <i />
      </span>
      <div className={p.receipt}>
        <div className={p.rHead} aria-hidden="true">
          <span className={p.rBrand}>{site.name}</span>
          <span>{site.area}</span>
          <span className={p.rRule} />
        </div>
        <ul className={p.rList} aria-label="Included in every plan">
          {items.map((item, i) => (
            <li key={item} className={p.rItem} style={{ animationDelay: `${i * 40}ms` }}>
              <span className={p.rText}>{item}</span>
              <span className={p.rLeader} aria-hidden="true" />
              <span className={p.rOk}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3.5 8.5 6.5 11.5 12.5 5" />
                </svg>
                Included
              </span>
            </li>
          ))}
        </ul>
        <span className={p.rRule} aria-hidden="true" />
        <dl className={p.rTotals}>
          <div>
            <dt>Per-call fees</dt>
            <dd>None</dd>
          </div>
          <div>
            <dt>Contract</dt>
            <dd>None, month-to-month</dd>
          </div>
          <div>
            <dt>Card on this site</dt>
            <dd>Not needed</dd>
          </div>
          <div className={p.rTotal}>
            <dt>Total</dt>
            <dd>
              ${monthlyDollars}/mo <span>+ ${setupDollars} once</span>
            </dd>
          </div>
        </dl>
        <p className={p.rFoot} aria-hidden="true">
          ✱ Every missed call, answered ✱
        </p>
      </div>
    </div>
  );
}
