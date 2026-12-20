# Launch review checklist

Things the team (not the code) has to check before the site goes live. Written Dec 19, 2026 from the Wave 4 checks.

## 1. Native-speaker review

Every non-English line on the site. A native speaker should confirm each reads naturally. When a tagline in `src/lib/options.ts` is approved, set its `reviewed: true`.

| Language | Text | Where |
|---|---|---|
| Hindi | हम आपके ग्राहकों की भाषा बोलते हैं। | Tagline, `src/lib/options.ts` (Home, About) |
| Urdu | ہم آپ کے گاہکوں کی زبان بولتے ہیں۔ | Tagline, `src/lib/options.ts` |
| Spanish | Hablamos el idioma de sus clientes. | Tagline, `src/lib/options.ts` |
| Vietnamese | Chúng tôi nói ngôn ngữ của khách hàng bạn. | Tagline, `src/lib/options.ts` (one reviewer suggested "của bạn") |
| Mandarin | 我们说您顾客的语言。 | Tagline, `src/lib/options.ts` |
| Hindi | किसी भी भाषा में | Hero headline ("in any language"), `src/components/motion/ScriptMorph.tsx` |
| Urdu | کسی بھی زبان میں | Hero headline, same file |
| Spanish | en cualquier idioma | Hero headline, same file |
| Vietnamese | bằng bất kỳ ngôn ngữ nào | Hero headline, same file |
| Mandarin | 用任何语言 | Hero headline, same file |
| Hindi (romanized) | Hindi ke liye, Hindi mein boliye. | Spice Garden greeting, `src/lib/industries.ts`; also offered in the voice agent first message, `src/lib/agent/prompt.ts` (`LANGUAGE_OFFERS`) |
| Urdu (romanized) | Urdu ke liye, Urdu mein boliye. | Voice agent first message (language offer), `src/lib/agent/prompt.ts` (`LANGUAGE_OFFERS`) |
| Vietnamese | Để nói tiếng Việt, hãy nói tiếng Việt. | Voice agent first message (language offer), `src/lib/agent/prompt.ts` (`LANGUAGE_OFFERS`) |
| Mandarin | 说中文的话，请讲中文。 | Voice agent first message (language offer), `src/lib/agent/prompt.ts` (`LANGUAGE_OFFERS`) |
| Hindi | नमस्ते, आज रात आप कितने बजे तक खुले हैं? | Restaurant sample caller, `src/lib/industries.ts` |
| Spanish | Para español, hable en español. | Salon sample greeting, `src/lib/industries.ts`; also offered in the voice agent first message, `src/lib/agent/prompt.ts` (`LANGUAGE_OFFERS`) |
| Spanish | Hola, ¿cuánto cuesta un manicure de gel? | Salon sample caller, `src/lib/industries.ts` |
| Vietnamese | Xin chào, thứ Bảy tiệm có thay nhớt không? | Auto shop sample caller, `src/lib/industries.ts` |
| Mandarin | 你好，你们有六年级的数学课吗？ | Tutoring sample caller, `src/lib/industries.ts` |
| Hindi | बोलो | "Bolo" explanation, `src/components/home/LanguageWall.tsx`, `src/components/story/AboutParts.tsx` |
| Urdu | بولو | Same places |

The native names (हिन्दी, اردو, Español, Tiếng Việt, 中文) come from `src/lib/options.ts` and also need a glance.

In the four sample calls, BoloLine's later lines exist only in English (labelled "shown in English"). When real demo audio is recorded, native speakers should write and check those lines too.

The draft scripted caller lines in `docs/M2_LANGUAGE_SPIKE.md` (six languages, used only to test the agent) also need a native-speaker check before anyone relies on them.

## 2. Claims only the team can confirm

Each of these is on the site now. Confirm it, or tell the developer to change or remove it.

- **About the team:** "student team from Fort Bend County"; "We grew up around businesses like yours"; "We hear it every day: at school, at the grocery store…"; "Two of us visit"; "We're setting up our first 5 founding businesses in person."
- **Timings:** setup takes "about an hour"; "Set up in one visit. Working the same day."; "If you like it, we set it up that day." (Caller texts can't go out until texting registration is approved; see `docs/BUILD_PLAN.md` R1.)
- **Dates:** owner dashboard "opens in January 2027"; "Hear it" samples "coming in January".
- **Policies not in the spec:** no per-call fees; service ends at the end of the paid month after cancelling; forwarding turned off and the BoloLine number released on cancel; each business gets its own local number; the BoloLine number can be listed as an after-hours line.
- **Pricing:** the site presents $199 setup + $99/month as the founding rate for the first five businesses. What do businesses pay after the first five?
- **Voice quality:** the FAQ answers "Does it sound like a robot?" with "No." Confirm after testing the real agent, especially Urdu (`docs/BUILD_PLAN.md` R2).

## 3. Before launch

- Set `NEXT_PUBLIC_SITE_URL` in Vercel. Without it, the sitemap and robots.txt point to localhost.
- Set `TEAM_EMAIL`. Without it, the site shows no contact address.
- Set `DEMO_PHONE_NUMBER` once the demo line exists (Milestone 2). Until then, every call button shows "Demo line opening soon".
- Add the About page team list (`src/app/(marketing)/about/page.tsx`, `TEAM`), only for people who agreed.
- Have an adult review the Privacy and Terms drafts.
- Add the "Hear it" audio clips (`src/components/home/samples.ts`) after Milestone 2.
