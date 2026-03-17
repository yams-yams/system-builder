# System Builder

Educational simulation game where you design software infrastructure by placing and connecting components. A simulated user base sends traffic through your system; bottlenecks surface so you can iterate and scale to meet demand.

## Goals

- Teach system design concepts through hands-on experimentation.
- Single-player: no adversaries—only traffic and budget constraints.
- First level: **URL Shortener** (reads vastly outnumber writes; cache in front of DB is key).

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run start` — run production build
- `npm run lint` — run ESLint across the app source
- `npm run format` — format with Prettier

## Source Of Truth

The live application is the Next.js app under `app/`, `ui/`, `engine/`, `gameData/`, and `lib/`.

## Spec

See [system-builder-spec.md](./system-builder-spec.md) for full game design, phases, and tech stack.
