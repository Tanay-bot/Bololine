"use client";

import { useEffect, useRef, useState } from "react";
import { LANGUAGES, type LanguageCode } from "@/lib/options";
import { LANG_COLOR, type ShopKind } from "./map-data";
import type { AnsweredDetail } from "./NightMap";

// Small HUD pieces that listen to the map's simulated calls. Nothing here is
// real data: the labels say so.

const KIND: Record<ShopKind, string> = { restaurant: "Restaurant", salon: "Salon", auto: "Auto shop", tutoring: "Tutoring" };
const LANG = Object.fromEntries(LANGUAGES.map((l) => [l.code, l])) as Record<LanguageCode, (typeof LANGUAGES)[number]>;

export function AnsweredCounter() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let n = 0;
    const on = () => {
      n++;
      if (ref.current) ref.current.textContent = String(n).padStart(3, "0");
    };
    window.addEventListener("cb:answered", on);
    return () => window.removeEventListener("cb:answered", on);
  }, []);
  return (
    <span ref={ref} className="cb-counter tabular-nums">
      000
    </span>
  );
}

type Entry = AnsweredDetail & { id: number; time: string };

export function CallFeed() {
  const [items, setItems] = useState<Entry[]>([]);
  useEffect(() => {
    const t0 = performance.now();
    let id = 0;
    const on = (e: Event) => {
      const d = (e as CustomEvent<AnsweredDetail>).detail;
      // A story clock that starts at 7:12 PM on a Friday.
      const secs = 19 * 3600 + 12 * 60 + Math.floor((performance.now() - t0) / 1000);
      const h = Math.floor(secs / 3600) % 12 || 12;
      const m = String(Math.floor(secs / 60) % 60).padStart(2, "0");
      const s = String(secs % 60).padStart(2, "0");
      setItems((prev) => [{ ...d, id: id++, time: `${h}:${m}:${s} PM` }, ...prev].slice(0, 2));
    };
    window.addEventListener("cb:answered", on);
    return () => window.removeEventListener("cb:answered", on);
  }, []);

  return (
    <ol className="cb-feed" aria-hidden="true">
      {items.map((it) => {
        const l = LANG[it.lang];
        return (
          <li key={it.id} className="cb-feed-item" style={{ "--lc": LANG_COLOR[it.lang] } as React.CSSProperties}>
            <span className="cb-feed-time">{it.time}</span>
            <span className="cb-feed-lang" lang={it.lang} dir={l.dir}>
              {l.nativeName}
            </span>
            <span className="cb-feed-what">
              {it.name ?? KIND[it.kind]} · {it.city}
            </span>
            <span className="cb-feed-ok">Answered · owner texted</span>
          </li>
        );
      })}
    </ol>
  );
}
