import { LanguageChip } from "@/components/ui/LanguageChip";
import type { DemoCall } from "@/components/ui/call-script";
import type { IndustryLook } from "./config";
import s from "./industry.module.css";

/**
 * The request as the owner receives it, drawn as the industry's own paper:
 * a kitchen ticket, an appointment card, a repair tag or a notebook page.
 * Decorative buttons show that the owner confirms; nothing is final before.
 */
export function RequestSlip({ call, paper }: { call: DemoCall; paper: IndustryLook["paper"] }) {
  return (
    <figure className={s.slip} data-paper={paper} data-lang={call.lang}>
      <span className={s.slipHole} aria-hidden="true" />
      <div className={s.slipHead}>
        <span className={s.slipBrand}>BoloLine</span>
        <span className={s.slipTime}>{call.clock}</span>
      </div>
      <p className={s.slipTitle}>{call.notice.title}</p>
      <p className={s.slipDetail}>{call.notice.detail}</p>
      <div className={s.slipMeta}>
        <span>{call.business}</span>
        <LanguageChip code={call.lang} english className={s.slipChip} />
      </div>
      <div className={s.slipActions} aria-hidden="true">
        <span className={s.slipConfirm}>✓ Confirm</span>
        <span className={s.slipDecline}>Decline</span>
      </div>
      <figcaption className={s.slipCap}>Example request from the sample call. Nothing is final until you confirm it.</figcaption>
    </figure>
  );
}
