# Tour Scorecard

**Choosing an apartment together, fairly.**

Live app: **https://tour-scorecard.vercel.app**

Tour Scorecard is a mobile-first web app for roommates choosing an apartment. Each person privately sets what matters to them, everyone scores each tour on their phone, and the app ranks the apartments by what's fairest for the whole group.

## The problem

Roommates tour several apartments in a short time, forget the details, and end up deciding in a group chat based on memory and whoever argues hardest. Everyone cares about different things (rent, noise, commute, light), but those priorities are never written down, and someone often ends up feeling ignored.

## Features

- **Groups with invite codes.** Create a group and share a six-character code with your roommates.
- **Private priorities.** Each person weights every factor from 0 to 5 and can mark up to three deal-breakers. Nobody else can see your weights.
- **Add apartments.** Enter the address, rent, bedrooms, and tour date. The app looks up the location and calculates distance to campus and rent per person.
- **Blind scoring.** Score each factor 1–5 during the tour, with notes and a photo. You can't see your roommates' scores until you submit your own, so no one gets swayed by the first opinion.
- **Fair ranking.** Each apartment shows the group's average fit and the "least happy roommate" score, with a toggle to rank by either one.
- **Deal-breaker and disagreement flags.** The app warns when an apartment fails someone's deal-breaker and shows "Talk about it" when roommates' scores differ by 3 or more.
- **Vote and decide.** Mark finalists, vote, and save the final choice with a summary of everyone's fit.
- **Light and dark mode.**

## How the ranking works

For each roommate and apartment, the app calculates a personal fit score using that roommate's own weights:

```
fit = (sum of weight × score) ÷ (sum of weight × 5) × 100
```

It then shows the group average and the lowest individual fit for each apartment.

## Built with

- **Front end:** a single HTML, CSS, and JavaScript page (`index.html`)
- **Database, sign-in, and photo storage:** [Supabase](https://supabase.com) (PostgreSQL with row-level security, so private weights and blind scores are protected by the database itself)
- **Address lookup:** [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/)
- **Hosting:** [Vercel](https://vercel.com)
- **Development:** built with AI assistance using Claude Code

---

Made for MIS325.
