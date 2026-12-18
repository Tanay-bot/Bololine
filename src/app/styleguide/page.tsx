import type { ReactNode } from "react";
import { LANGUAGES } from "@/lib/options";
import { site } from "@/lib/site";
import { CountUp } from "@/components/motion/CountUp";
import { Marquee, questionRows } from "@/components/motion/Marquee";
import { NightMap } from "@/components/motion/NightMap";
import { Reveal } from "@/components/motion/Reveal";
import { ScriptMorph } from "@/components/motion/ScriptMorph";
import { StatFill } from "@/components/motion/StatFill";
import { Waveform } from "@/components/motion/Waveform";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CallButton } from "@/components/ui/CallButton";
import { CallCard } from "@/components/ui/CallCard";
import { callFor } from "@/components/ui/call-script";
import { Card } from "@/components/ui/Card";
import { LanguageChip } from "@/components/ui/LanguageChip";
import { LiveHero } from "@/components/ui/LiveHero";
import { Logo } from "@/components/ui/Logo";
import { OwnerNotification } from "@/components/ui/OwnerNotification";
import { PhoneFrame } from "@/components/ui/PhoneFrame";
import { PricingTag } from "@/components/ui/PricingTag";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { Switchboard } from "@/components/ui/Switchboard";
import { TranscriptBubble } from "@/components/ui/TranscriptBubble";

// The Wave 3 manual: every token, font, component and motion primitive,
// with a short note on when to use it. Read this file's source too.

const SURFACES = [
  ["night-950", "#05060a", "Page background"],
  ["night-900", "#0a0c13", "Sunken band (Section tone=deep)"],
  ["night-800", "#11141e", "Card (solid)"],
  ["night-700", "#191d2a", "Raised / hover"],
  ["night-600", "#262b3b", "Strong border"],
  ["night-500", "#3a4053", "Decoration only"],
] as const;
const TEXTS = [
  ["moon", "#f4f1ea", "Primary text · 17.9:1"],
  ["mist", "#b6bccb", "Secondary text · 10.6:1"],
  ["haze", "#8d95a5", "Meta, captions · 6.7:1"],
] as const;
const GLOWS = [
  ["glow-teal", "#5eead4", "BoloLine, answered, brand"],
  ["glow-amber", "#ffb547", "Ringing, warmth, the owner"],
  ["glow-red", "#ff4d6a", "Missed, unanswered"],
  ["glow-violet", "#8b7bff", "Horizon haze (decoration only)"],
] as const;
const LANG_RATIOS: Record<string, string> = { en: "10.2", hi: "9.6", ur: "12.6", es: "7.2", vi: "15.5", zh: "12.6" };
const LEGACY = ["ink", "ink-soft", "cream", "sand", "teal-brand", "teal-deep", "marigold", "marigold-soft", "clay"];

const TOC = [
  ["colour", "Colour"],
  ["type", "Type"],
  ["space", "Space, shape, depth"],
  ["actions", "Buttons"],
  ["language", "Language system"],
  ["call", "The call"],
  ["surfaces", "Sections and cards"],
  ["motion", "Motion"],
  ["stats", "Stat fills"],
  ["chrome", "Header and footer"],
] as const;

function Usage({ children }: { children: ReactNode }) {
  return (
    <pre className="mt-4 max-w-full overflow-x-auto rounded-2xl border border-white/[0.07] bg-night-900 p-4 font-mono text-[12.5px] leading-relaxed text-mist">
      <code>{children}</code>
    </pre>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-mist">{children}</p>;
}

function Sub({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <div id={id} className="mt-16 scroll-mt-24 first:mt-12">
      <h3 className="text-display-sm text-moon">{title}</h3>
      {children}
    </div>
  );
}

function Swatch({ name, hex, note, varName }: { name: string; hex: string; note: string; varName?: string }) {
  return (
    <li className="overflow-hidden rounded-2xl border border-white/[0.08] bg-night-900">
      <span className="block h-16" style={{ background: varName ? `var(${varName})` : hex }} />
      <span className="block p-3">
        <span className="block font-mono text-[12px] text-moon">{name}</span>
        <span className="block font-mono text-[11px] text-haze">{hex}</span>
        <span className="mt-1 block text-[12.5px] leading-snug text-mist">{note}</span>
      </span>
    </li>
  );
}

export default function Styleguide() {
  const [missed, multilingual] = site.stats;
  const dec = (v: string) => (v.includes(".") ? v.split(".")[1].replace("%", "").length : 0);
  return (
    <>
      <SiteHeader />
      <main id="main">
        <LiveHero />

        <Section tone="deep" labelledBy="sg-title">
          <SectionHeading
            id="sg-title"
            eyebrow="Wave 3 manual · noindex"
            title={
              <>
                The BoloLine <em>night</em> system
              </>
            }
            lede="Fort Bend after hours. A dark, cinematic base (the live call), a calm night map behind glass, and poster-scale stat moments. Every piece below is importable from src/components/ui and src/components/motion. The rules are in docs/DESIGN_SYSTEM.md."
          />
          <nav aria-label="Styleguide sections" className="mt-10 flex flex-wrap gap-2">
            {TOC.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="rounded-chip border border-white/10 px-3.5 py-2 text-sm font-semibold text-mist hover:text-moon">
                {label}
              </a>
            ))}
          </nav>
          <Usage>{`// Every new page
import { NightRoot } from "@/components/ui/NightRoot";   // .night theme + fonts + skip link
<NightRoot>
  <SiteHeader />
  <main id="main">
    <LiveHero />                                       // home only
    <Section labelledBy="x"><SectionHeading id="x" eyebrow="…" title={<>Words <em>accent</em></>} /></Section>
  </main>
  <SiteFooter />
</NightRoot>`}</Usage>
        </Section>

        {/* ---------------- Colour ---------------- */}
        <Section id="colour" labelledBy="sg-colour">
          <SectionHeading id="sg-colour" eyebrow="Tokens" title="Colour" size="md" />
          <Sub title="Night surfaces">
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {SURFACES.map(([n, h, t]) => (
                <Swatch key={n} name={n} hex={h} note={t} />
              ))}
            </ul>
            <Note>
              Utilities: <code className="font-mono text-moon">bg-night-950</code>, <code className="font-mono text-moon">border-night-600</code>…
              Pages are night-950. Separate neighbouring sections with <code className="font-mono">tone=&quot;deep&quot;</code>, not lines.
            </Note>
          </Sub>
          <Sub title="Text">
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {TEXTS.map(([n, h, t]) => (
                <Swatch key={n} name={n} hex={h} note={t} />
              ))}
            </ul>
          </Sub>
          <Sub title="Glow (call states)">
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {GLOWS.map(([n, h, t]) => (
                <Swatch key={n} name={n} hex={h} note={t} />
              ))}
            </ul>
            <Note>Amber rings, red misses, teal answers. Use them for those meanings only.</Note>
          </Sub>
          <Sub title="Language colours">
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {LANGUAGES.map((l) => (
                <li key={l.code} data-lang={l.code} className="overflow-hidden rounded-2xl border border-white/[0.08] bg-night-900">
                  <span className="block h-16 bg-[var(--lang)] shadow-[0_0_40px_-6px_var(--lang)]" />
                  <span className="block p-3">
                    <span lang={l.code} dir={l.dir} className="block text-lg font-bold text-[var(--lang)]">
                      {l.nativeName}
                    </span>
                    <span className="block font-mono text-[11px] text-haze">
                      lang-{l.code} · {LANG_RATIOS[l.code]}:1
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <Note>
              Each passes 4.5:1 as text on night-950 to night-700, so they work for text and decoration. Any element with{" "}
              <code className="font-mono text-moon">data-lang=&quot;hi&quot;</code> gets <code className="font-mono text-moon">var(--lang)</code>{" "}
              for its glows, dots and borders. Canvas code uses <code className="font-mono">LANG_HEX</code> from ui/languages.ts.
            </Note>
          </Sub>
          <Sub title="Legacy (cream pages only, do not use in new work)">
            <ul className="mt-5 flex flex-wrap gap-2">
              {LEGACY.map((n) => (
                <li key={n} className="flex items-center gap-2 rounded-chip border border-white/10 py-1 pl-1 pr-3 font-mono text-[12px] text-mist">
                  <span className="h-5 w-5 rounded-full border border-white/20" style={{ background: `var(--color-${n})` }} />
                  {n}
                </li>
              ))}
            </ul>
          </Sub>
        </Section>

        {/* ---------------- Type ---------------- */}
        <Section id="type" tone="deep" labelledBy="sg-type">
          <SectionHeading id="sg-type" eyebrow="Tokens" title="Type" size="md" />
          <div className="mt-10 space-y-8">
            <div>
              <p className="kicker">text-poster · Figtree 900 · full-screen numbers only</p>
              <p className="text-poster text-moon" aria-hidden="true">
                78<span className="text-[0.3em]">%</span>
              </p>
            </div>
            <div>
              <p className="kicker">text-display-xl · h1</p>
              <p className="display text-display-xl text-moon">
                Your phone is ringing. <em className="text-voice">Let BoloLine get it.</em>
              </p>
            </div>
            <div>
              <p className="kicker">text-display-lg · h2</p>
              <p className="display text-display-lg text-moon">
                <em>Bolo</em> means “speak” in Hindi and Urdu.
              </p>
            </div>
            <div>
              <p className="kicker">text-display-md · h3</p>
              <p className="text-display-md text-moon">Pickup order requests, answered.</p>
            </div>
            <div>
              <p className="kicker">text-display-sm · h4</p>
              <p className="text-display-sm text-moon">Texts you every message</p>
            </div>
            <div>
              <p className="kicker">text-lede · mist</p>
              <p className="max-w-prose text-lede text-mist">{site.description}</p>
            </div>
            <div>
              <p className="kicker">body · 16px / 1.6</p>
              <p className="max-w-prose text-mist">
                Body copy is Figtree 400 in mist; bold runs in moon. Keep lines under 40rem (max-w-prose).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                .eyebrow
              </span>
              <span className="kicker">.kicker · Geist Mono</span>
              <span className="accent text-3xl text-glow-amber-soft">.accent · Instrument Serif italic</span>
            </div>
            <div>
              <p className="kicker">Six scripts · system fonts only · always set lang (and dir for Urdu)</p>
              <ul className="mt-4 space-y-2">
                {LANGUAGES.map((l) => (
                  <li key={l.code} data-lang={l.code} className="flex flex-wrap items-baseline gap-x-4">
                    <span className="w-24 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--lang)]">{l.name}</span>
                    <span lang={l.code} dir={l.dir} className="text-2xl font-semibold text-moon">
                      {l.tagline}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <Usage>{`<h2 className="display text-display-lg">Never <em>miss</em> one.</h2>   // <em> = serif italic accent
<p lang="ur" dir="rtl">…</p>   // Urdu gets line-height 1.9 automatically inside .night`}</Usage>
        </Section>

        {/* ---------------- Space ---------------- */}
        <Section id="space" labelledBy="sg-space">
          <SectionHeading id="sg-space" eyebrow="Tokens" title="Space, shape, depth" size="md" />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card tone="solid">
              <p className="kicker">py-section</p>
              <p className="mt-2 text-mist">clamp(4.5rem, 11vw, 9rem) between sections. Section adds it for you.</p>
            </Card>
            <Card tone="solid">
              <p className="kicker">px-gutter · max-w-site</p>
              <p className="mt-2 text-mist">Page edges clamp(1.125rem, 4vw, 2rem); content max 76rem.</p>
            </Card>
            <Card tone="solid" className="rounded-panel">
              <p className="kicker">rounded-card · rounded-panel · rounded-chip</p>
              <p className="mt-2 text-mist">28px cards, 36px big panels, pills for chips and buttons.</p>
            </Card>
            <Card tone="solid" glow>
              <p className="kicker">shadow-card · shadow-glow-*</p>
              <p className="mt-2 text-mist">Deep drop for cards; teal/amber/red glows for the one thing that matters.</p>
            </Card>
          </div>
          <Note>
            Motion: ease-out-expo for entrances, ease-spring for things that land (notifications, chips), ease-soft for loops. Durations
            are CSS vars: --dur-fast 200ms, --dur-base 420ms, --dur-slow 800ms, --dur-cinematic 1400ms.
          </Note>
        </Section>

        {/* ---------------- Buttons ---------------- */}
        <Section id="actions" tone="deep" labelledBy="sg-actions">
          <SectionHeading id="sg-actions" eyebrow="Components" title="Buttons" size="md" />
          <Sub title="CallButton (the demo line)">
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <CallButton />
              <CallButton size="md" tone="quiet" />
            </div>
            <Note>
              The one button that matters. Reads site.demoNumber: a real tel: link with data-track=&quot;demo_tap&quot; once
              DEMO_PHONE_NUMBER is set, “Demo line opening soon” → /get-started?demo=1 until then. Server component: render it from server
              code and pass it into client components as children.
            </Note>
            <Usage>{`<CallButton />                          // hero, closers
<CallButton size="md" tone="quiet" />   // repeated lower on a page`}</Usage>
          </Sub>
          <Sub title="Button">
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Button href="/get-started">Get started</Button>
              <Button href="/pricing" variant="secondary">
                See pricing
              </Button>
              <Button href="/get-started" variant="amber">
                Claim a founding spot
              </Button>
              <Button href="/how-it-works" variant="ghost">
                How it works
              </Button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Button href="/get-started" size="lg">
                Large
              </Button>
              <Button href="/get-started" size="md" variant="secondary">
                Medium
              </Button>
              <Button href="/get-started" size="sm" variant="secondary">
                Small
              </Button>
            </div>
            <Usage>{`<Button href="/get-started">Get started</Button>           // primary: one per view
<Button href="/pricing" variant="secondary">…</Button>     // glass
<Button variant="amber">…</Button>  <Button variant="ghost">…</Button>
<Button type="submit">…</Button>                           // no href → <button>`}</Usage>
          </Sub>
          <Sub title="Badge and Logo">
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Badge tone="teal">Live</Badge>
              <Badge tone="amber">Founding rate</Badge>
              <Badge tone="red">Missed</Badge>
              <Badge tone="lang" lang="es">
                Español
              </Badge>
              <Badge>Illustration</Badge>
              <span className="ml-4">
                <Logo />
              </span>
              <Logo size="sm" />
            </div>
            <Note>Label anything illustrative with a neutral Badge (“Illustration”, “Example”).</Note>
          </Sub>
        </Section>

        {/* ---------------- Language ---------------- */}
        <Section id="language" labelledBy="sg-lang">
          <SectionHeading id="sg-lang" eyebrow="Components" title="Language system" size="md" />
          <Sub title="LanguageChip">
            <div className="mt-6 flex flex-wrap gap-4">
              {LANGUAGES.map((l) => (
                <LanguageChip key={l.code} code={l.code} />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              {LANGUAGES.map((l) => (
                <LanguageChip key={l.code} code={l.code} variant="solid" english />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <LanguageChip code="hi" variant="detected" />
              <LanguageChip code="ur" variant="detected" />
            </div>
            <Usage>{`<LanguageChip code="hi" />                     // ● हिन्दी
<LanguageChip code="es" variant="solid" english />
<LanguageChip code="ur" variant="detected" />  // the call moment`}</Usage>
          </Sub>
          <Sub title="Switchboard">
            <div className="mt-6 max-w-md rounded-card border border-white/[0.08] bg-night-900 p-5">
              <Switchboard active="ur" phase="live" />
            </div>
            <div className="mt-6">
              <Switchboard size="lg" active="hi" />
            </div>
            <Usage>{`<Switchboard active="ur" />            // six lights, Urdu lit
<Switchboard size="lg" active="hi" />  // section centrepiece with English names`}</Usage>
          </Sub>
        </Section>

        {/* ---------------- The call ---------------- */}
        <Section id="call" tone="deep" labelledBy="sg-call">
          <SectionHeading
            id="sg-call"
            eyebrow="Components"
            title="The call"
            size="md"
            lede="CallCard plays any of the four sample calls from src/lib/industries.ts. Below: the salon call alone, as an Industries page would use it, next to the static pieces it is made of."
          />
          <div className="mt-12 grid grid-cols-1 items-start gap-12 lg:grid-cols-2">
            <div>
              <CallCard calls={[callFor("salons")]} />
              <Usage>{`<CallCard />                               // loops all four calls
<CallCard calls={[callFor("salons")]} />   // one industry
<CallCard onFrame={(e) => …} />            // sync other things (see LiveHeroSync)
<CallCard still />                         // finished still`}</Usage>
            </div>
            <div className="space-y-10">
              <div className="flex flex-col gap-2">
                <p className="kicker">TranscriptBubble</p>
                <TranscriptBubble who="agent">Thanks for calling! How can I help?</TranscriptBubble>
                <TranscriptBubble who="caller" lang="vi" translation="Hello, do you do oil changes on Saturday?" label="Caller · Tiếng Việt">
                  Xin chào, thứ Bảy tiệm có thay nhớt không?
                </TranscriptBubble>
                <TranscriptBubble who="agent" voice="vi" label="BoloLine · speaking Vietnamese">
                  Yes, we’re open Saturday 8 to 2.
                </TranscriptBubble>
                <Usage>{`<TranscriptBubble who="caller" lang="vi" translation="…">…</TranscriptBubble>
<TranscriptBubble who="agent" voice="vi">…</TranscriptBubble>   // tinted in the language`}</Usage>
              </div>
              <div>
                <p className="kicker">OwnerNotification</p>
                <div className="mt-3 max-w-md">
                  <OwnerNotification
                    title="New pickup order request"
                    detail="Priya, 2 butter chicken, 4 garlic naan, 7:30 PM"
                    meta="Spice Garden · caller spoke Hindi"
                  />
                </div>
              </div>
              <div>
                <p className="kicker">PhoneFrame</p>
                <div className="mt-3 flex justify-center">
                  <PhoneFrame lockscreen className="max-w-[300px]">
                    <div className="mt-6">
                      <OwnerNotification
                        title="New booking request"
                        detail="Gel manicure, Saturday morning"
                        meta="Example salon · caller spoke Spanish"
                      />
                    </div>
                  </PhoneFrame>
                </div>
                <Usage>{`<PhoneFrame lockscreen><OwnerNotification … /></PhoneFrame>`}</Usage>
              </div>
            </div>
          </div>
        </Section>

        {/* ---------------- Surfaces ---------------- */}
        <Section id="surfaces" tone="glow" lang="es" labelledBy="sg-surf">
          <SectionHeading
            id="sg-surf"
            eyebrow="Components"
            dot="es"
            title={
              <>
                Sections, headings <em>and cards</em>
              </>
            }
            lede='This section is <Section tone="glow" lang="es">: a soft glow in the Spanish colour from below.'
          />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            <Card>
              <Badge tone="teal">glass</Badge>
              <h3 className="mt-4 text-display-sm text-moon">Answers questions</h3>
              <p className="mt-2 text-mist">From your own hours, menu and prices. Never guessed.</p>
            </Card>
            <Card lang="hi" glow>
              <Badge tone="lang" lang="hi">
                lang=&quot;hi&quot; glow
              </Badge>
              <h3 className="mt-4 text-display-sm text-moon">Takes pickup order requests</h3>
              <p className="mt-2 text-mist">You confirm by text. No payment on the phone.</p>
            </Card>
            <Card tone="outline" interactive>
              <Badge>outline · interactive</Badge>
              <h3 className="mt-4 text-display-sm text-moon">Texts you every message</h3>
              <p className="mt-2 text-mist">With the caller’s name, number, language and reason.</p>
            </Card>
          </div>
          <div className="mt-14 grid items-end gap-10 lg:grid-cols-2">
            <PricingTag />
            <p className="text-mist">
              Inline: <PricingTag variant="inline" />
            </p>
          </div>
          <Usage>{`<Section id="x" tone="night|deep|glow" lang="es" labelledBy="x-title" bleed? tight?>
<SectionHeading id="x-title" eyebrow="…" title={<>… <em>…</em></>} lede="…" size="xl|lg|md" align="center" />
<Card tone="glass|solid|outline" lang="hi" glow interactive>
<PricingTag />  <PricingTag variant="inline" />   // always from site.pricing`}</Usage>
        </Section>

        {/* ---------------- Motion ---------------- */}
        <Section id="motion" labelledBy="sg-motion">
          <SectionHeading
            id="sg-motion"
            eyebrow="Motion primitives"
            title="Motion"
            size="md"
            lede="Every primitive pauses off screen and in hidden tabs, and has a finished still for reduced motion. Turn on reduced motion in your OS to check."
          />
          <Sub title="ScriptMorph">
            <p className="mt-4 text-display-lg font-extrabold tracking-[-0.04em] text-moon">
              We answer
              <ScriptMorph label="in any language" />
            </p>
            <Usage>{`<ScriptMorph label="in any language" />   // phrases default to ANY_LANGUAGE; SR reads label`}</Usage>
          </Sub>
          <Sub title="Waveform">
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {(
                [
                  ["Speaking (teal)", { speaking: true, live: true }],
                  ["Speaking Hindi", { speaking: true, live: true, color: "#ff9a3c" }],
                  ["Missed", { speaking: false, live: false, alarm: true }],
                ] as const
              ).map(([t, v]) => (
                <div key={t} className="rounded-card border border-white/[0.08] bg-night-900 p-4">
                  <Waveform autoplay voice={v} className="block h-16 w-full" />
                  <p className="kicker mt-2 text-center">{t}</p>
                </div>
              ))}
            </div>
            <Usage>{`<Waveform autoplay voice={{ speaking: true, live: true, color: LANG_HEX.hi }} className="h-16 w-full" />`}</Usage>
          </Sub>
          <Sub title="CountUp">
            <p className="mt-4 text-display-xl text-glow-amber">
              <CountUp value={site.pricing.monthlyDollars} prefix="$" />
              <span className="text-display-sm text-mist">/month</span>
            </p>
            <Usage>{`<CountUp value={site.pricing.monthlyDollars} prefix="$" />   // server renders the final value`}</Usage>
          </Sub>
          <Sub title="NightMap (dimmed, reusable)">
            <div className="relative mt-6 h-[420px] overflow-hidden rounded-panel border border-white/[0.08] bg-night-950">
              <NightMap className="opacity-80" focus={{ x: 0.5, y: 0.55 }} focusMobile={{ x: 0.5, y: 0.5 }} zoom={0.8} label={false} />
              <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_50%,transparent,rgb(5_6_10/0.8))]" />
              <div className="absolute bottom-5 left-5">
                <Badge>Illustration · ambient calls</Badge>
              </div>
            </div>
            <Note>
              Behind a hero or closer, dimmed. Pass a ref to drive it: <code className="font-mono text-moon">map.current.landCall(&quot;hi&quot;, {"{"} shop: &quot;spice-garden&quot; {"}"})</code> lands a Hindi call on Spice Garden now;{" "}
              <code className="font-mono text-moon">setFocus({"{"} key, shop, phase, lang, label {"}"})</code> follows a call phase by phase (that is how LiveHero syncs it).
              Never more than one map per screen.
            </Note>
            <Usage>{`const map = useRef<NightMapHandle>(null);
<NightMap ref={map} focus={{ x: 0.6, y: 0.5 }} from={[90, 200]} labelSide="below" />
map.current?.landCall("hi", { shop: "spice-garden" });`}</Usage>
          </Sub>
          <Sub title="Reveal">
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <Reveal>
                <Card tone="solid">variant=&quot;up&quot; (default)</Card>
              </Reveal>
              <Reveal variant="left" delay={1}>
                <Card tone="solid">variant=&quot;left&quot; delay=1</Card>
              </Reveal>
              <Reveal variant="scale" delay={2}>
                <Card tone="solid">variant=&quot;scale&quot; delay=2</Card>
              </Reveal>
            </div>
            <Note>Pure CSS scroll-driven animation: zero JavaScript; content is never hidden where it isn’t supported.</Note>
          </Sub>
        </Section>

        <Section bleed tone="deep" labelledBy="sg-mq">
          <div className="mx-auto max-w-site px-gutter">
            <SectionHeading
              id="sg-mq"
              eyebrow="Marquee"
              title={
                <>
                  Same questions. <em>All day.</em> Six languages.
                </>
              }
              size="md"
            />
            <Usage>{`<Marquee rows={questionRows()} />   // real questions from industries.ts; leans with scroll speed`}</Usage>
          </div>
          <Marquee rows={questionRows()} />
        </Section>

        {/* ---------------- Stat fills ---------------- */}
        <div id="stats">
          <StatFill
            id="sg-stat-missed"
            axis="y"
            value={parseFloat(missed.value)}
            decimals={dec(missed.value)}
            title="Why every ring matters"
            text={missed.text}
            source={missed.source}
            tone="missed"
            stamp="Missed call"
          />
          <StatFill
            id="sg-stat-lang"
            axis="x"
            value={parseFloat(multilingual.value)}
            decimals={dec(multilingual.value)}
            title="Fort Bend speaks"
            text={multilingual.text}
            source={multilingual.source}
            tone="languages"
          />
        </div>
        <Section tight labelledBy="sg-statnote">
          <h2 id="sg-statnote" className="text-display-sm text-moon">
            StatFill
          </h2>
          <Note>
            The two stat moments, pinned for 2.4 screens of scroll. The fill covers exactly value% of the viewport (height for y, width for
            x); the number changes colour where the edge crosses it. Use each stat once per site (Home), never side by side with another
            pinned section.
          </Note>
          <Usage>{`const [missed] = site.stats;
<StatFill axis="y" value={78} title="Why every ring matters" text={missed.text} source={missed.source} tone="missed" stamp="Missed call" />
<StatFill axis="x" value={41.3} decimals={1} … tone="languages" />`}</Usage>
        </Section>

        <div id="chrome" />
      </main>
      <SiteFooter />
    </>
  );
}
