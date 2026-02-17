# MoviesHub

MoviesHub is a swipe-based movie discovery platform where members can quickly like or skip movies, build personal watchlists, and discover common matches across the group.

## Features

- Right-swipe/save and left-swipe/skip style interaction (buttons + touch gestures).
- Multi-member support for household/friends.
- Shared "Common Picks" section showing movies everyone likes.
- Movie cards include:
  - Poster and overview
  - IMDb-style rating (TMDB vote average)
  - Streaming providers
  - Direct "Watch now" link
- Backend endpoint that fetches latest movies from TMDB when configured.
- Graceful fallback movie library if TMDB is unavailable.

## Tech

- **Backend:** Node.js HTTP server
- **Frontend:** Vanilla HTML/CSS/JS

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:3000`.

## Live movie backend setup

1. Create a `.env` file in the project root.
2. Add your TMDB v4 token:

```env
TMDB_API_KEY=your_tmdb_v4_bearer_token
```

Without this token, MoviesHub serves a fallback list so the app still works.
