import type { ReactNode } from "react";
import s from "./ui.module.css";

/**
 * A phone, drawn in CSS (no images). Put a CallCard, an OwnerNotification or
 * any screen inside. `lockscreen` shows a big clock behind the content.
 * Decorative frame: the content inside keeps its own semantics.
 */
export function PhoneFrame({
  children,
  time = "9:47",
  lockscreen = false,
  date = "Tuesday",
  className = "",
}: {
  children?: ReactNode;
  time?: string;
  lockscreen?: boolean;
  date?: string;
  className?: string;
}) {
  return (
    <div className={`${s.phone} ${className}`}>
      <div className={s.phoneScreen}>
        <div className={s.phoneBar} aria-hidden="true">
          <span>{time}</span>
          <span className={s.phoneIsland} />
          <span className={s.phoneIcons}>
            <i />
            <i />
            <b />
          </span>
        </div>
        {lockscreen && (
          <div className={s.phoneLock} aria-hidden="true">
            <span>{date}</span>
            <strong>{time}</strong>
          </div>
        )}
        <div className={s.phoneBody}>{children}</div>
      </div>
    </div>
  );
}
