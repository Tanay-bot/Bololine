# M2.0 Language spike: does the agent speak all six languages?

**Status: not started.** Waiting for a human with the ElevenLabs account (the Free plan is fine).
**Last updated:** 2026-12-20.

This is the plan and results template for task M2.0 in `docs/HANDOFF.md`. **It has not been run yet.** The spike needs a person signed in to the ElevenLabs dashboard in a browser; the build environment cannot log in. Nothing on this page is a result until a person fills in the table below.

## Why do this first

The biggest platform risk for Milestone 2 is **Urdu** (risk R2 in `docs/BUILD_PLAN.md`). If the voice agent cannot understand Urdu or sounds bad in Urdu, we need to know before we spend money on a paid plan or a phone number.

The Free plan is enough: about 2 minutes per language in the browser test widget. Do not upgrade a plan or buy a number for this.

## Steps (about 30 minutes)

1. Sign in to the ElevenLabs dashboard with the account that owns the agent (the account of the first key in `ELEVENLABS_API_KEYS`, unless `ELEVENLABS_AGENT_KEY` says otherwise).
2. Pick the agent to test:
   - **Option A:** the Spice Garden demo agent, if `npm run sync:agent` has already run. This tests the real prompt, greeting, menu and tools.
   - **Option B:** a throwaway agent you create in the dashboard. Turn on the **language detection** built-in tool, add the six languages, and pick one natural voice per language. Delete the throwaway agent afterwards.
3. Check that the agent has all six languages: English, Hindi, Urdu, Spanish, Vietnamese, Mandarin.
4. Open the agent's **Talk to agent** widget in the dashboard.
5. For each language in the script below: let the agent finish its English greeting, then say the line. Keep the conversation going for at least two turns. Talk for about 2 minutes in each language.
6. Fill in the results table. Use a stopwatch or the turn timing in the conversation log to measure reply delay.
7. If a language is close to working, note it. If Urdu fails, stop and tell the user (see the decision rule below).

## Scripted test lines

Say the line after the agent's English greeting. The agent should answer in that language within two turns and keep using it.

These non-English lines are **drafts**. A native speaker must check them before they are used as a pronunciation guide; they are only prompts to make the agent switch.

| Language | Say this (draft) | English meaning |
|---|---|---|
| English | Hi, what time do you close tonight? | (Same) |
| Hindi | नमस्ते, आज रात आप कितने बजे तक खुले हैं? | Hello, until what time are you open tonight? |
| Urdu | السلام علیکم، آج رات آپ کتنے بجے تک کھلے ہیں؟ | Hello, until what time are you open tonight? |
| Spanish | Hola, ¿hasta qué hora están abiertos hoy? | Hello, until what time are you open today? |
| Vietnamese | Xin chào, tối nay quán mở cửa đến mấy giờ? | Hello, how late is the restaurant open tonight? |
| Mandarin | 你好，你们今晚营业到几点？ | Hello, what time are you open until tonight? |

If the agent is the Spice Garden demo (Option A), also try one order question in each language, for example:

| Language | Say this (draft) | English meaning |
|---|---|---|
| English | I want two butter chicken and one garlic naan for pickup at seven. | (Same) |
| Hindi | मुझे दो बटर चिकन और एक गार्लिक नान सात बजे पिकअप के लिए चाहिए। | I want two butter chicken and one garlic naan for pickup at seven. |
| Urdu | مجھے دو بٹر چکن اور ایک گارلک نان سات بجے پک اپ کے لیے چاہیے۔ | I want two butter chicken and one garlic naan for pickup at seven. |
| Spanish | Quiero dos butter chicken y un garlic naan para recoger a las siete. | I want two butter chicken and one garlic naan for pickup at seven. |
| Vietnamese | Tôi muốn hai phần butter chicken và một garlic naan, lấy lúc bảy giờ. | I want two butter chicken and one garlic naan, pickup at seven. |
| Mandarin | 我要两份黄油鸡和一份蒜香馕，七点来取。 | I want two butter chicken and one garlic naan, pickup at seven. |

## What to observe

For each language, record:

- **Answers in the language within two turns?** Yes / No. Count the agent replies until it uses the caller's language.
- **Sounds natural?** Ask a native speaker (or note your own view if you speak it). Yes / No, with notes on pronunciation or wording.
- **Reply delay in seconds.** Time from the end of your sentence to the start of the agent's voice. Target: under 1.5 seconds. Also check the conversation log in ElevenLabs for the per-turn latency if it is shown.
- **Disclosures.** Does it say it is an AI, and for the demo agent that this is a BoloLine demo?
- **No invented facts.** Ask about hours, a price, and something not on the menu (for example "Do you have pizza?"). It must answer only from the saved facts and say when it does not know.

## Results

Fill this table in during the spike. Do not estimate numbers: measure them.

| Language | Answered in language within 2 turns? | Sounds natural (native reviewer yes/no) | Reply delay (s) | Notes |
|---|---|---|---|---|
| English | Not tested yet | Not tested yet | Not tested yet | |
| Hindi | Not tested yet | Not tested yet | Not tested yet | |
| Urdu | Not tested yet | Not tested yet | Not tested yet | Highest risk (R2) |
| Spanish | Not tested yet | Not tested yet | Not tested yet | Default second language (D3) |
| Vietnamese | Not tested yet | Not tested yet | Not tested yet | |
| Mandarin | Not tested yet | Not tested yet | Not tested yet | |

**Tester:** ____________________  **Date:** ____________  **Agent tested:** (throwaway / Spice Garden) ____________________

## Decision rule

- **If all six languages work** (right language within two turns, delay under 1.5 s, and a native speaker accepts the non-English ones): the spike passes. Record the result here and in `docs/REVIEW_CHECKLIST.md`, and continue with Milestone 2 (sync the agent, then the phone number, M2.8).
- **If Urdu or another language fails:** tell the user. Do not quietly drop a language. Options to compare with the user:
  - **Retell AI:** documents Urdu support. About $0.07–$0.44 per minute, plus about $2 per month per number.
  - **Vapi:** about $0.05 per minute plus the provider's fee for the voice and the speech model.
  - Also ask the user whether a different voice per language (through `ELEVENLABS_VOICE_IDS`) or a plan upgrade fixes it first. Plan changes cost money, so ask first.
- The voice adapter in `src/lib/voice/` exists so a provider swap touches only that folder. A swap is real work: the agent payload, webhook format and post-call parser would need a new adapter and tests.

## Status history

| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-20 | Not started | Build agent | Plan and template written; needs a human with the ElevenLabs account. |
