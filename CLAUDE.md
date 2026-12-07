# Tour Scorecard

Mobile-first web app that helps roommates pick an apartment fairly. MIS325 final project.

## Tech
- Single page: `index.html` (HTML, CSS, JavaScript, no build step).
- Supabase for login, database, and photo storage. Tables and security rules are in `schema.sql`.
- Hosted on Vercel from the GitHub repo SFA-666/tour-scorecard (public). Every push to `main` redeploys https://tour-scorecard.vercel.app.

## Rules
- Every page keeps the footer "Made for MIS325".
- Support both light and dark themes.
- Keep it mobile-first: big tap targets, readable on a phone.
- If a change touches the database, update `schema.sql` and tell me which SQL to run in the Supabase SQL Editor.
- Never put a Supabase secret or service_role key in the code. Only the publishable key belongs in `index.html`.
- For the project plan, read PLAN.md. Keep PLAN.md up to date.
- After each finished feature: commit, then push to GitHub.
