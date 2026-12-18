import type { ReactNode } from "react";
import s from "./home.module.css";

/**
 * Holds the LiveHero. As the hero scrolls away it sinks back and dims while
 * the language sheet slides up over it (CSS scroll-driven; nothing happens
 * before the hero starts leaving, so first paint and LCP are untouched).
 */
export function HeroStage({ children }: { children: ReactNode }) {
  return <div className={s.heroStage}>{children}</div>;
}
