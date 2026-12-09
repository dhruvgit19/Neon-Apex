# Neon Apex

Explore **Kuro Bay**, a stylized coastal city with neon markets, traffic, waterfronts, aviation, a Grand Prix circuit, and places to call home. Neon Apex is a browser-based single-player 3D open-world game built with plain HTML, CSS, and JavaScript.

**[Play Neon Apex](https://neon-apex-night-circuit.purposefulquince4.chatgpt.site/)** · Desktop browser recommended

![Player approaching Yoru Night Market at dusk, with neon shopfronts and reflections on the road](docs/screenshots/yoru-night-market.jpg)

*Actual gameplay capture from Yoru Night Market. The game continues to evolve, so individual details may differ from the latest build.*

## Explore Kuro Bay

- **Roam and travel:** Walk, sprint, jump, interact with residents, use the city atlas and metro, and discover districts and landmarks.
- **Get behind the wheel:** Drive cars, buses, bikes, specialty vehicles, and three open-wheel cars at Halo Grand Prix. Traffic, obstacles, and collisions affect travel.
- **Take to the water and sky:** Pilot aircraft and helicopters from the airport, Fort Meridian, and Vesper Crest. Board yachts and smaller boats, swim, and bail out of an aircraft with a parachute.
- **Race and earn credits:** Practice at Halo Grand Prix or enter a timed event with a credit stake. Follow the course checkpoints and chase a personal best.
- **Play a story mission:** Meet Mika at Yoru Night Market in *Last Light*, deliver a recording, escape a police pursuit, and return home for a reward.
- **Live in the city:** Visit shops and a garage, recover at Tidecross Medical Center, or explore Vesper Crest Palace with its furnished rooms, vehicle garage, two helipads, private airfield, and yacht quay.
- **Stay out of trouble:** Wanted stars rise with offenses. Police pursue and search while health, bandages, and recovery shape your escape.

Progress and settings are saved in your browser's local storage. Saves belong to the browser and site address where you play.

## Gameplay gallery

| Current market capture | Earlier development capture |
| --- | --- |
| ![Yoru Night Market after its neon lighting pass](docs/screenshots/yoru-night-market.jpg) | ![Earlier Yoru Night Market street view before the lighting pass](docs/screenshots/yoru-night-market-earlier.jpg) |

These are in-game captures from the same market area, documenting its visual development. The artwork in `dist/` is separate from these screenshots.

## Controls

| Action | Key |
| --- | --- |
| Move or drive | `W A S D` or arrow keys |
| Look around | Drag or `Q` / `R` |
| Sprint / jump | `Shift` / `Space` on foot |
| Enter or exit a vehicle, aircraft, or boat | `E` / `F` |
| Talk or interact with a door | `T` |
| Open city map | `M` |
| Equip / use bandage | `1–3` / `K` |
| Aircraft climb / descend | `Space` / `Shift` |
| Change flight view | `V` |

The in-game **Field guide** and pause menu show context-specific controls.

## Run locally

This repository has no build step or dependencies. The hand-authored, deployable game is in [`dist/`](dist/). From the repository root, run:

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open **http://127.0.0.1:8000**. To check JavaScript syntax, run:

```bash
for file in dist/*.js; do node --check "$file" || exit 1; done
```

The city, renderer, and controls live in `dist/city-model.js`, `dist/world.js`, and `dist/city.js`. Other modules cover traffic and police, the airport and aircraft, the waterfront, Halo Grand Prix, and Vesper Crest.

## Publish a copy

Upload the contents of `dist/` to a static host such as Cloudflare Pages or itch.io. Keep `index.html` at the site root and upload every referenced CSS, JS, image, and SVG file alongside it. `docs/screenshots/` is for this repository's gallery and is not required by the game.

## Project status

Neon Apex is an evolving playable project. The visuals are stylized, and performance depends on browser and device. Feedback and bug reports are welcome through GitHub Issues once this repository is public.

The game is an original fictional setting. Third-party artwork and assets should be published only with permission under their respective licenses. Review the shipped art and sound before assigning a repository-wide license.
