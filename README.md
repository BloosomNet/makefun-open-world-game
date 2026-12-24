# Saltwind Circuit

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/BloosomNet/makefun-open-world-game/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/BloosomNet/makefun-open-world-game/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open-world courier tale in one living valley. Cross Saltwind Vale on foot,
by courier cart and by skyrail; deliver six parcels between nine named
landmarks — Port Sable, Bramblewick Town, Mirror Lake, Pinewatch Lodge, the
Cinder Observatory, Hollow Peaks Skyrail, the Auric Ruins, Sunspill Dunes and
Windmill Fen — following a gold route that follows the real road network.
Gather 24 sky shards, talk to the neighbours, and watch day, night, rain and
fog roll over the map. Every road on the map is a road you can travel.

## Play

Serve `game/` with any static file server and open `game/index.html` in a
desktop browser. No network requests, no build step, no dependencies.

- **WASD / arrows** — move · **Shift** — sprint (stamina)
- **E** — enter/park the courier cart, talk to neighbours, ride the skyrail
- **M** — full valley map · **mouse wheel** — zoom · **click** — set a waypoint

## Structure

- `game/src/world-data.js` — landmarks, road graph, route finder, quests, people
- `game/src/render-world.js` — terrain, water, roads, landmark architecture
- `game/src/render-actors.js` — courier, neighbours, cart, wildlife
- `game/src/hud.js` — quest card, minimap, full map, dialogue, title
- `game/src/audio.js` — synthesized bells and chimes (no audio files)
- `game/src/main.js` — game loop: movement, driving, skyrail, weather, day cycle
- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes the dossier
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

Built for make.fun's "Make the best open world game" bounty. MIT licensed.
