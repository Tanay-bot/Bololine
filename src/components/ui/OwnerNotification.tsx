import type { ReactNode } from "react";
import s from "./ui.module.css";

/**
 * The text the owner gets: an iOS-style lock-screen notification.
 * `show` toggles a spring drop-in (data-show); leave it undefined for static use.
 */
export function OwnerNotification({
  title,
  detail,
  meta,
  time = "now",
  show,
  className = "",
}: {
  title: ReactNode;
  detail: ReactNode;
  meta?: ReactNode;
  time?: string;
  show?: boolean;
  className?: string;
}) {
  return (
    <div className={`${s.notice} ${className}`} data-show={show === undefined ? "static" : show ? "true" : "false"}>
      <div className={s.noticeIcon} aria-hidden="true">
        <svg viewBox="0 0 32 32">
          <path d="M7 10a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-6l-5 5v-5a4 4 0 0 1-3-4z" fill="#06070b" />
          <path d="M11 14c1.6-2.2 2.8-2.2 4 0s2.4 2.2 4 0 2.4-2.2 3-1.4" fill="none" stroke="#ffb547" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <div className="min-w-0 flex-1">
        <p className={s.noticeApp}>
          <span>Text · BoloLine</span>
          <span>{time}</span>
        </p>
        <p className={s.noticeTitle}>{title}</p>
        <p className={s.noticeBody}>{detail}</p>
        {meta && <p className={s.noticeMeta}>{meta}</p>}
      </div>
    </div>
  );
}
