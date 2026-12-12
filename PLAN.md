# Tour Scorecard Plan

## Goal
Roommates tour several apartments and need a fair way to decide. Each person privately sets what matters to them, everyone scores each tour on their phone, and the app ranks apartments by what is fairest for the whole group.

## Tech spec
- Front end: Next.js (React), deployed on Vercel.
- Database and login: Supabase (email + password, no email confirmation). Row-level security keeps private weights and blind scores hidden.
- Address lookup: OpenStreetMap Nominatim.
- Hosting: Vercel, deployed from GitHub.

## Done
- [x] Sign up and log in
- [x] Create a group and join with a six-character invite code
- [x] Private priorities: weight each factor 0 to 5, up to three deal-breakers
- [x] Add apartments (address, rent, bedrooms, tour date), distance to campus, rent per person
- [x] Blind scoring 1 to 5 with notes and a photo; roommates' scores stay hidden until you submit
- [x] Fair ranking: group average fit and "least happy roommate" score
- [x] Deal-breaker warnings and "Talk about it" flag when scores differ by 3 or more
- [x] Finalists, voting, and saving the final choice
- [x] Light and dark mode
- [x] "Made for MIS325" footer
- [x] Deployed on Vercel
- [x] Code on GitHub with commit history
- [x] Accessibility fixes from the web-design-guidelines review
- [x] Converted to Next.js; Supabase keys moved to environment variables
- [x] Automatic job keeps the Supabase database awake until grading (12/22)

## Next
- [x] Tested both demo accounts on the live site (fixed footer blocking the tab bar)
- [ ] Final check before submission
