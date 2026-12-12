# Tour Scorecard

Mobile-first web app that helps roommates pick an apartment fairly. MIS325 final project.

## Tech
- Built with Next.js (App Router). `app/layout.js` and `app/page.js` are the page; `app/globals.css` is the styling; `lib/scorecard.js` is the app logic (runs in the browser).
- Run it locally with `npm run dev` (http://localhost:3000).
- Supabase for login, database, and photo storage. Tables and security rules are in `schema.sql`.
- Hosted on Vercel from the GitHub repo SFA-666/tour-scorecard (public). Every push to `main` redeploys https://tour-scorecard.vercel.app.

## Rules
- Every page keeps the footer "Made for MIS325".
- Support both light and dark themes.
- Keep it mobile-first: big tap targets, readable on a phone.
- If a change touches the database, update `schema.sql` and tell me which SQL to run in the Supabase SQL Editor.
- Supabase URL and publishable key live in `.env.local` (laptop) and Vercel Environment Variables (online), never in the code or on GitHub. Never use a secret or service_role key.
- `.github/workflows/keep-supabase-awake.yml` pings the database every 3 days so Supabase doesn't pause it.
- For the project plan, read PLAN.md. Keep PLAN.md up to date.
- After each finished feature: commit, then push to GitHub.
