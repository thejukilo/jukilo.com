# jukilo.com

The Jukilo website and the name draw (Secret Santa) app. Next.js on Vercel, with Supabase for the name draw.

## Pages

| Path | What |
| --- | --- |
| `/` | Home |
| `/privacy` | Privacy policy for the PPL Exam Prep app (keep this URL, the app stores link to it). Text lives in `src/content/privacy.ts`. |
| `/draw` | Name draw landing page |
| `/draw/new` | Create a draw: participants, exclusions, budget, date, message |
| `/draw/manage/<token>` | Organiser's private page: everyone's reveal links, who has looked, re-draw |
| `/draw/r/<token>` | A participant's private page: shows only who they drew |

## How the name draw keeps secrets

- No accounts. The organiser gets a secret admin link, each participant a secret reveal link (192-bit random tokens).
- The draw runs on the server (`src/lib/draw.ts`). The browser never sees the full list of pairs, and the organiser page doesn't show them either.
- All database access is server-side with the Supabase secret key (`sb_secret_…`). Row Level Security is on with no policies, and `anon`/`authenticated` have no grants, so the public API can't read anything.
- Exclusions are two-way ("Anna & Ben" means neither draws the other). If the exclusions make a draw impossible, the organiser gets a plain error.

## Setup

1. Create a Supabase project. In the SQL editor, run `supabase/migrations/20261128000000_name_draw.sql` (or `supabase db push` with the CLI).
2. In Vercel, import this repo and add the environment variables from `.env.example` (Supabase > Project settings > API). Keep the secret key (`sb_secret_…`) server-only. No publishable key is needed, because the browser never talks to Supabase directly.
3. Deploy.

## Development

```bash
npm install
cp .env.example .env.local   # fill in your Supabase values
npm run dev                  # http://localhost:3000
npm test                     # draw algorithm and form parsing
npm run lint
```

This project uses Next.js 16 with Cache Components. See `AGENTS.md`.
