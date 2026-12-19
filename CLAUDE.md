# BoloLine: instructions for AI coding agents

Start here, in this order:
1. `docs/HANDOFF.md`: current status, everything left to build (Milestones 2–6), ground rules, data model, env vars, test recipes and a suggested agent-swarm split.
2. `AGENTS.md`: this project uses Next.js 16.5 with `cacheComponents`. Read `node_modules/next/dist/docs/` before using an API.
3. `docs/DESIGN_SYSTEM.md`: rules for any new UI (all pages use the "night" design system).

Non-negotiable:
- Ask the human before anything that costs money or reaches a real person (buying numbers, paid plans, texting or calling non-team numbers, texting registration, custom domains).
- Never commit secrets. The repo is public. Keys go in Vercel and `.env.local` only, and are listed without values in `.env.example`.
- Keep the spec's names, the six languages and the prices exactly; import them from `src/lib/site.ts`, `options.ts` and `industries.ts`.
- Run `npm run lint` and `npx next build` before merging.
