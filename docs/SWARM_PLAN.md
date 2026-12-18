# Agent swarm plan: website redesign

Goal: rebuild the BoloLine site so the first reaction is "wait, a 16-year-old built this?" It must still keep every name, price and language from the spec exactly and score 90+ on mobile Lighthouse.

**Nothing in this plan runs until you say "go".**

## The swarm at a glance

- **10 agent runs in 4 waves, never more than 4 at once.** I'm the orchestrator: I write the briefs, merge the branches, settle conflicts and run the final tests.
- Every agent works in **its own git worktree on its own branch**, so they can't overwrite each other.
- Each agent **owns a fixed list of files** (table below). If it needs a change to a file it doesn't own, it asks in its report instead of editing.
- **You make one decision partway through:** which visual direction wins in Wave 1.

```
Wave 1  (3 in parallel)   Concept A ─┐
                          Concept B ─┼─► YOU PICK a direction (or mix)
                          Concept C ─┘
Wave 2  (1)               Design system: tokens, type, motion, base components
Wave 3  (4 in parallel)   Home · Industries · Story pages · Conversion pages
Wave 4  (2 in parallel)   QA (perf, a11y, devices) · Spec and copy check
        then me:          fixes, merge, full end-to-end test, push
```

## Wave 1: three visual directions (3 agents, parallel)

Each agent builds **one hero plus one more section** of its concept at `/concepts/a`, `/concepts/b` and `/concepts/c`. Each sends a mobile and a desktop screenshot plus a short screen recording. You pick one, or say "A's hero with C's type".

| Agent | Direction | The "wth" moment |
|---|---|---|
| **Concept A: Live Switchboard** | Dark, after-hours mood, glowing teal and marigold | The hero *is* a phone call. A call card rings, a live voice waveform pulses, and the transcript types itself out and morphs between scripts: English → हिन्दी → اردو → Español → Tiếng Việt → 中文. A "missed call" flips to "answered". |
| **Concept B: Fort Bend at Night** | A stylized night map of Sugar Land, Stafford, Missouri City and Richmond | Calls arc across the map as light trails into little shops. Red missed calls turn green when BoloLine picks up, and a counter ticks up. Scrolling zooms into one restaurant's call. |
| **Concept C: Kinetic Type** | Bold editorial, huge type, warm colors | "Bolo" in six scripts, giant, scroll-driven, layered and morphing. 78% and 41.3% fill the screen and count up. Brutally confident, like a magazine cover. |

**Output:** `/concepts/*` routes on branch `swarm/concept-{a,b,c}`. They are thrown away after you pick.

## Wave 2: design system (1 agent)

**Design System agent** turns the chosen concept into shared building blocks:
- Color, type scale, spacing and radius tokens (`globals.css`)
- Motion primitives: scroll reveals, text that morphs between scripts, the waveform, a counter. They use CSS and small client components, with no heavy libraries. Each respects `prefers-reduced-motion`.
- Base components: button, call button, section, card, transcript bubble, phone frame, badge.
- A `/styleguide` page that shows every piece.

It runs alone, because everything in Wave 3 builds on it.

## Wave 3: page builders (4 agents, parallel)

| Agent | Pages | Signature piece |
|---|---|---|
| **Home** | `/` | The hero from the chosen concept, the six-language wall, stat moments, benefits, the "Hear it" player (an animated transcript synced to audio, ready for real clips), the industry grid, the pricing teaser and the waitlist |
| **Industries** | `/restaurants`, `/salons`, `/auto-shops`, `/tutoring` | A sample call that plays out live inside a phone mockup, in that page's language, then shows the owner's text alert landing. Each page gets its own visual motif. |
| **Story pages** | `/how-it-works`, `/about`, `/faq` | How it works as a scroll story that follows one call: rings, forwards, answers in Hindi, owner gets a text, monthly report. About with a team section ready to fill. An FAQ that feels designed, not default. |
| **Conversion pages** | `/pricing`, `/get-started`, `/login`, `/privacy`, `/terms`, 404 | A pricing card that feels premium, a waitlist form that's fun to fill in (same fields and server action), and a 404 with personality |

## Wave 4: checkers (2 agents, parallel, read-only)

| Agent | Checks |
|---|---|
| **QA** | Mobile Lighthouse on every page (performance must be 90+). Screenshots on iPhone SE, Pixel 7, iPad and desktop. Horizontal overflow, keyboard navigation, contrast, Urdu right-to-left layout, reduced motion, slow 4G, and the waitlist end-to-end test against a local database |
| **Spec and copy** | Every name, price and language matches the spec exactly. No made-up testimonials, customer logos or "trusted by" claims. No student personal info. All non-English text is listed for native-speaker review. The AI disclosure and the "BoloLine demo" wording are right. |

Then I fix what they found, merge everything and rerun the full test suite before pushing.

## Who owns which files

| Owner | Files |
|---|---|
| Design system | `src/app/globals.css`, `src/components/ui/**`, `src/components/motion/**`, `src/app/styleguide/**` |
| Home | `src/app/(marketing)/page.tsx`, `src/components/home/**` |
| Industries | `src/app/(marketing)/{restaurants,salons,auto-shops,tutoring}/**`, `src/components/industry/**`, `src/lib/industries.ts` |
| Story pages | `src/app/(marketing)/{how-it-works,about,faq}/**`, `src/components/story/**` |
| Conversion pages | `src/app/(marketing)/{pricing,get-started,login,privacy,terms}/**`, `src/app/not-found.tsx`, `src/components/WaitlistForm.tsx` (visuals only; the server action stays) |
| Orchestrator (me) | `src/lib/site.ts`, `src/lib/options.ts`, `src/lib/waitlist-*`, `src/app/api/**`, `supabase/**`, layout, header and footer, `next.config.ts`, `package.json` |

## Git workflow

- Integration branch: `claude/friendly-carson-35fovw`
- Each agent: worktree, then branch `swarm/<role>`, which it commits to and never pushes
- Merge order: design system → home, industries, story, conversion (any order, since their files don't overlap) → QA fixes
- Each branch must pass `npm run lint` and `npm run build` before I merge it. After each merge I rerun the build and the end-to-end test.
- Only I push, and only to the integration branch.

## Rules every agent gets

1. **Mobile Lighthouse performance 90+ on every page.** Wild visuals have to be cheap:
   - Use CSS, SVG and canvas.
   - Load heavy effects only when they scroll into view.
   - Keep each page under about 120 KB of JavaScript.
   - Don't use 3D libraries or video backgrounds above the fold.
2. **Respect `prefers-reduced-motion`.** Every animation needs a still version that still looks great.
3. Non-Latin text uses the phone's own fonts, with no web-font downloads for those scripts.
4. Copy names, prices and languages exactly from `src/lib/site.ts`, and import them from there instead of typing them.
5. No fake reviews, testimonials, customer logos or numbers that aren't in the spec.
6. Accessibility: real headings, labels, focus states, and 4.5:1 contrast for text.

## Cost and time

- 10 agent runs. Each starts fresh and costs about as much as a working session.
- Waves 1–2 take about an hour, plus however long you take to pick. Waves 3–4 take another 1–2 hours.
- No money is spent on outside services. Everything runs locally.

## Before "go"

1. Are the three directions in Wave 1 right, or do you want to swap one (for example a 3D phone, or a hand-drawn look)?
2. Any sites whose look you love? A couple of links helps the concept agents a lot.
3. Keep the current teal and marigold, or should the concepts be free to pick new colors?

## Decision log

**Dec 18, Wave 1 result: the owner picked "Mix A + B + C".**

- **A (Live Switchboard) is the base:** the dark, after-hours look, with the live call card as the hero centerpiece (waveform, transcript, language chip, six-light switchboard, owner notification) and the ScriptMorph headline.
- **B (Fort Bend at Night) is the world behind it:** a calmer night map as the hero background, kept in sync with the call card (a call arc in the caller's language color lands on Spice Garden). B's six language colors become the site-wide language color system.
- **C (Kinetic Type) brings the stat moments:** the full-screen 78% height fill and 41.3% width fill, restyled dark, plus the caller-question marquees and C's boldness of scale.

**Wave 2** builds this as a shared system: tokens, `src/lib/fonts.ts`, `src/components/motion/**`, `src/components/ui/**` (including the new SiteHeader, SiteFooter and the assembled LiveHero), `/styleguide` and `docs/DESIGN_SYSTEM.md`. The `src/concepts/**` prototypes stay in place as reference until Wave 3 is done, then get deleted.

**Dec 19, Waves 3 and 4 complete.** Four page agents built Home, the industry pages, the story pages (How it works, About, FAQ) and the conversion pages (Pricing, Get started, Login, Privacy, Terms, 404). Two checker agents reviewed them.
- The spec check found copy problems, now fixed: the Spice Garden timing, the demo disclosure in the greeting, owners confirming from the dashboard, and overstatements.
- QA found layout and behaviour bugs, now fixed:
  - the industry call card overflowed on phones
  - `/login` overflowed at 320px
  - menus stayed open after navigating
  - the demo button was below the first phone screen
  - the no-JavaScript form lost typed values
  - the language cards and the About stat were clipped
  - keyboard focus landed in the wrong place on Home
  - the headline's ScriptMorph could loop on resize
- The Wave 1 prototypes and the old cream components are deleted.
- Final mobile Lighthouse (median of 3, production build): performance 91–95 on every page, accessibility 100, best practices 100. The SEO score is 63 only on the deliberately noindexed login, privacy and terms pages.
- Items only the team can check are in `docs/REVIEW_CHECKLIST.md`.
