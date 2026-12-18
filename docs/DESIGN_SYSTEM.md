# BoloLine design system ("night")

Fort Bend after hours. A dark, cinematic base (the live call from concept A), a calm night map behind glass (B), and poster-scale stat moments (C). One system: the six **language colours** tie it together. Every chip, switchboard light, map arc, transcript tint and stat fill uses them.

Live manual: **`/styleguide`** (noindex). Read its source too: `src/app/styleguide/page.tsx`. Hero-only performance page: `/styleguide/hero`.

## Page skeleton

```tsx
import { NightRoot } from "@/components/ui/NightRoot";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { SiteFooter } from "@/components/ui/SiteFooter";

<NightRoot>                      {/* .night theme, accent fonts, skip link, grain */}
  <SiteHeader current="/pricing" />
  <main id="main">…sections…</main>
  <SiteFooter />
</NightRoot>
```

Until the orchestrator moves `NightRoot`/`SiteHeader`/`SiteFooter` into `(marketing)/layout.tsx`, wrap your page in them yourself (or ask). The current cream `Header`/`Footer` must not be mixed with night pages.

## Which component for what

| Need | Use |
|---|---|
| Home hero | `<LiveHero />` (renders its own `<h1>`). Home only. |
| Section rhythm | `<Section id tone="night|deep|glow" lang? labelledBy>` + `<SectionHeading id eyebrow title lede size align>` |
| The demo phone number | `<CallButton />` (server component; never retype the number or the placeholder) |
| Other actions | `<Button href variant="primary|secondary|amber|ghost" size>`; one primary per view |
| A sample call | `<CallCard calls={[callFor("salons")]} />` (from `ui/call-script.ts`) |
| Static call lines | `<TranscriptBubble who lang translation voice>` |
| Owner's text alert | `<OwnerNotification title detail meta show?>`, optionally inside `<PhoneFrame lockscreen>` |
| A language | `<LanguageChip code variant="dot|solid|detected" english>` |
| All six languages | `<Switchboard active size="sm|lg">` |
| Price | `<PricingTag />` or `<PricingTag variant="inline" />` (reads `site.pricing`) |
| Tags / labels | `<Badge tone="teal|amber|red|neutral|lang" lang>`; label illustrations with a neutral Badge |
| Surfaces | `<Card tone="glass|solid|outline" lang glow interactive>` |
| Logo | `<Logo size>` inside a Link with `aria-label="BoloLine home"` |

Motion (`src/components/motion/`): `ScriptMorph`, `Waveform`, `NightMap`, `CountUp`, `StatFill`, `Marquee` (+ `questionRows()`), `Reveal`, hooks (`useReducedMotion`, `useInView`, `usePageVisible`, `useRafLoop`, `whenIdle`). Import from the file, not the barrel, in client code.

## Tokens (Tailwind utilities)

- Surfaces: `bg-night-950` (page) · `900` (deep band) · `800` (card) · `700` (raised) · `600` (strong border) · `500` (decoration).
- Text: `text-moon` (primary), `text-mist` (secondary), `text-haze` (meta). All ≥ 4.5:1 on night-950…700.
- Call states: `glow-amber` = ringing, `glow-red` = missed, `glow-teal` = BoloLine/answered/brand. Use only for those meanings.
- Languages: `lang-en|hi|ur|es|vi|zh` (each ≥ 5.7:1 as text). Any element with `data-lang="hi"` gets `var(--lang)`. Canvas: `LANG_HEX` in `ui/languages.ts`.
- Type: `text-display-xl` (h1), `-lg` (h2), `-md` (h3), `-sm` (h4), `text-lede`, `text-poster` (full-screen numbers only), `.eyebrow`, `.kicker`, `<em>` in a `.display` heading = Instrument Serif italic accent, `.text-voice` = teal→amber gradient.
- Space: `py-section` between sections, `px-gutter` page edges, `max-w-site` (76rem), `max-w-prose` (40rem).
- Shape: `rounded-chip`, `rounded-card` (28px), `rounded-panel` (36px). Depth: `shadow-card`, `shadow-float`, `shadow-glow-teal|amber|red`.
- Easing: `ease-out-expo` (entrances), `ease-spring` (things that land), `ease-soft` (loops). Durations: `--dur-fast|base|slow|cinematic`.
- Legacy cream tokens (`ink`, `cream`, `sand`, `teal-brand`, `marigold`, `clay`…) exist only for the old pages. Don't use them in new work.

## Composing a page

1. Alternate `tone="night"` and `tone="deep"` to separate sections. Don't use hairlines. Use `tone="glow" lang="…"` once or twice per page for a coloured moment (e.g. an industry page glows in its sample call's language).
2. Every section: eyebrow (mono, 2–5 words), a display heading with at most one `<em>` accent, then a lede of 1–2 sentences in `text-mist`.
3. One hero-scale moment per page. Home has LiveHero and the two StatFills. Industry pages have their CallCard. Story pages have the scroll story.
4. Keep the language colours meaningful: tint something in Hindi orange only when it is about Hindi.
5. Copy: import names, prices, stats, languages and sample calls from `src/lib/site.ts`, `options.ts` and `industries.ts`. No testimonials, logos or invented numbers. Label anything illustrative ("Example salon", "Illustration").

## Map and stat fills

- **NightMap**: at most one per screen. Use it behind the home hero (inside LiveHero), and optionally dimmed behind one closer (`className="opacity-60"`, `label={false}`). Drive it with a ref: `landCall("hi", { shop: "spice-garden" })` for a one-shot call, or `setFocus({ key, shop, phase, lang, label })` to follow a CallCard (see `ui/LiveHeroSync.tsx`). Use `from` / `labelSide` / `labelBounds` to keep arcs and the label off your text. Non-Latin labels are HTML, never canvas.
- **StatFill**: 78% (`axis="y"`, `tone="missed"`, `stamp="Missed call"`) and 41.3% (`axis="x"`, `tone="languages"`). Use each once, on Home, and never next to another pinned section. Values come from `site.stats` (`parseFloat(stat.value)`).
- **Marquee**: `questionRows()` uses the real caller questions. Use it once per page at most. It needs a heading nearby, since the rows are aria-hidden and the screen-reader list is built in.

## Motion rules

- Everything moving must pause off screen and in hidden tabs (the primitives already do), and must have a finished, good-looking still under `prefers-reduced-motion: reduce`. Check yours with reduced motion turned on.
- Use `<Reveal>` (CSS scroll-driven, zero JS) for scroll-ins. Don't hide content until JS runs.
- Loops: use one rAF per component, cap canvas DPR (2 for small canvases, 1.5 for backgrounds), and never put `shadowBlur` in a loop.
- No `Date.now()` / `Math.random()` during render (cacheComponents). Use effects, or `rng(seed)` from `motion/night-map-data.ts`.

## Performance rules

- Mobile Lighthouse ≥ 90 on every page. The hero test page scores 94–95.
- The LCP (usually the h1) must be server HTML in a web font with `display: swap`. Never render it from client state.
- Heavy decoration loads after hydration: `next/dynamic(..., { ssr: false })` from a client file (see `HeroMap`), then `whenIdle` and an IntersectionObserver before any big work.
- No new fonts. Hindi, Urdu and Mandarin always use system fonts. Don't load a web font for any script.
- Server components by default. `CallButton`, `PricingTag`, `Section`, `SectionHeading`, `Card`, `Badge`, `Switchboard`, `LanguageChip`, `TranscriptBubble`, `OwnerNotification`, `PhoneFrame`, `SiteHeader`, `SiteFooter`, `StatFill`, `Marquee` and `Reveal` are all server-safe. Only `CallCard`, `ScriptMorph`, `Waveform`, `NightMap` and `CountUp` are client components.

## Accessibility rules

- One `<h1>` per page. Each `Section` has `labelledBy` pointing at its heading id.
- Every non-English string gets `lang`, and Urdu also gets `dir="rtl"`. Inside `.night`, Urdu gets line-height 1.9 automatically. Don't squeeze it.
- Moving or decorative layers are `aria-hidden` and always have a stable text equivalent (ScriptMorph `label`, the CallCard sr-only transcript, StatFill's real heading and sentence, the Marquee sr list).
- Contrast: body text uses `moon`, `mist` or `haze` only. Language colours are safe as text. `glow-violet` and `night-500` are decoration only.
- Focus is a visible amber ring (built in). Tap targets are at least 44px. Menus are native `<details>`, so they work without JS.
- Any new non-English copy is listed for native-speaker review (see `reviewed` in `options.ts`).
