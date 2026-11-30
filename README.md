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
3. Run `supabase/migrations/20261128120000_accounts_and_wishes.sql` too.
4. For organiser sign-in, add `SUPABASE_PUBLISHABLE_KEY`, and in Supabase > Authentication > URL Configuration set the Site URL to the live address and add `https://draw.jukilo.com/**` and `https://jukilocom.vercel.app/**` as redirect URLs.
5. Deploy.

## Organisers and wish lists

- Organisers sign in with one email and password (Supabase Auth) to create draws, see them under `/draw/mine` and edit them. Password reset goes by email. Participants never need an account.
- Editing keeps everyone's person unless people or no-match pairs change; then names are drawn again and people who stay keep their links.
- Participants add gift ideas on their reveal page. Pasting a product link (bol.com, amazon, any shop) fetches the title, image and price from the page's Open Graph / schema.org data. Shops that block bots (often Amazon) just show the link.
- With `BOL_CLIENT_ID` and `BOL_CLIENT_SECRET` set (bol Partner Programme, Marketing Catalog API), typing a wish shows matching bol.com products to tap (`src/lib/bol.ts`). Every bol.com wish link opens through a bol partner link (`src/lib/partner.ts`), wrapped when shown so the stored link stays plain. `/draw/bol-status` says whether bol search works; the credentials need the Marketing Catalog API scope, not only affiliate reports.

## Development

```bash
npm install
cp .env.example .env.local   # fill in your Supabase values
npm run dev                  # http://localhost:3000
npm test                     # draw algorithm and form parsing
npm run lint
```

This project uses Next.js 16 with Cache Components. See `AGENTS.md`.
