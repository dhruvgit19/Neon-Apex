# Neon Apex project notes

## Source of record

Use `lantern-update/.sites-checkout` in this workspace. Its existing Git history contains the exact source commit for the live Last Light release, `62fa96da3dec825140e67ba60d2cd5f23799b2ae` (Sites version 15). The site is [Neon Apex](https://neon-apex-night-circuit.purposefulquince4.chatgpt.site).

`dist/` is the authored game source and the deployable document root. Edit its HTML, CSS, and JavaScript directly. This checkout has no package manifest, bundler, or build step. Git tracks the manifest, the source, and the shipped assets.

## Structure

| Path under the checkout | Purpose |
| --- | --- |
| `.openai/hosting.json` | Binds the existing Sites project and serves `dist/` |
| `dist/index.html` and CSS | Entry page, menus, HUD, and recovery overlay |
| `dist/game.js`, `dist/city.js` | Game loop, controls, interactions, UI, and browser saves |
| `dist/world.js`, `dist/city-model.js`, `dist/city-materials.js` | Rendering, procedural city geometry, and materials |
| `dist/district-art.js`, `dist/civic.js`, `dist/airport-art.js`, `dist/garrison-art.js` | Districts, landmarks, airport, metro entrances, and military base |
| `dist/traffic.js`, `dist/bureau.js` | Vehicle collisions, traffic, and police pursuit |
| `dist/aviation.js`, `dist/service-fleet.js` | Aircraft systems and military vehicle models |
| `dist/circuit.js`, `dist/lantern.js` | Halo Grand Prix and Last Light district and mission data |
| `dist/audio.js`, `dist/impact-fx.js`, image assets | Music, effects, and shipped artwork |

## Playable features

- Explore Kuro Bay on foot, meet residents, discover landmarks, and collect postcards.
- Drive civilian and specialty vehicles in collision-aware traffic. Police respond with escalating wanted levels and a search timer.
- Fly private, regional, widebody, and double-decker jets, as well as military aircraft. Use the airport, helipads, and five-station metro.
- Drive three open-wheel cars at Halo Grand Prix. Practice or enter a timed challenge using in-game credits.
- Meet Mika at Yoru Night Market to start Last Light. Deliver the recording to East Quay, escape the pursuit, and return to Lantern Apartments for ₡600.
- Buy food at Corner Pantry, park a vehicle at Lantern Motor Works, rest at the apartment, or recover at Tidecross Medical Center.
- Mission state, credits, position, vehicles, discoveries, health, and audio settings use browser-local storage.

## Known issues and verification gaps

- Players previously reported lag, aerial flicker, and characters clipping through street props or pedestrians. Collision and performance improvements have shipped. These reports need a fresh reproduction pass against version 15 to determine what remains.
- The Last Light browser test exercised acceptance, vehicle entry, delivery, pursuit, metro escape, payout, retry, and district services. It positioned the car at East Quay for the delivery test. A separate collision check verified road access. A continuous drive through live traffic and a full airport and Grand Prix regression run remain unverified.
- Frame timing was measured in one browser at Yoru Night Market. Dense traffic, flight, the stadium, and lower-powered devices need separate measurements.

## Local checks and deployment

From the source checkout:

```sh
for file in dist/*.js; do node --check "$file" || exit 1; done
git diff --check
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8000 and smoke-test the edited feature. For an intentional release, open this existing Sites project, obtain its source repository credential, and use the Sites source workflow with this checkout. Package `dist/` with an empty build-command list. Save the resulting archive and commit as a version of the existing project, publish that version, then verify the deployment status and game entry screen. Record both the version ID and commit SHA. Keep credentials out of Git and archives. The local checkout does not need a permanent Git remote to use the credential-backed Sites workflow.

## Rollback

**Inspect or run the version 15 source locally** by creating a separate worktree from this checkout. The current working files and branch stay in place.

```sh
git worktree add --detach ../neon-apex-v15 62fa96da3dec825140e67ba60d2cd5f23799b2ae
python3 -m http.server 8001 --bind 127.0.0.1 --directory ../neon-apex-v15/dist
```

To undo a specific future commit while preserving history, review it and run `git revert <commit-sha>`, then check and commit any conflict resolution as Git directs.

**Restore the public site** by publishing an already saved version of the same Sites project and checking that deployment succeeds. A local Git checkout or revert does not change the live site.

| Restore point | Source commit | Saved Sites version ID |
| --- | --- | --- |
| 15 · Last Light | `62fa96da3dec825140e67ba60d2cd5f23799b2ae` | `appgprj_6b0b9bd314288191ad753542d93184ab~appgver_05413038f88081919f2175ea0c6b8cb2` |
| 14 · Expanded airport and metro, before Last Light | `595766d59984a586ee8bfba6163625eba6339d91` | `appgprj_6b0b9bd314288191ad753542d93184ab~appgver_20b9656036e48191b6695d745efd4a80` |

Publishing an older version does not rewind browser-local saves. Test compatibility with existing saves before releasing an older build.

## Other copies in this workspace

| Path | Role |
| --- | --- |
| `neon-apex/dist/` | Early browser racing prototype with `engine.js` |
| `neon-apex-city/.sites-checkout/` | Older city Git checkout at `9d93f90` |
| `landing-release/.sites-checkout/` | Older release Git checkout at `9daf991` |
| `work/dist/` | Older loose city source snapshot |
| `work/audio.js` | Loose audio copy matching `work/dist/audio.js` |
| `work/*.tar.gz`, `landing-release/*.tar.gz` | Earlier deployment packages |
| `lantern-update/lantern-release.tar.gz` | Last Light deployment package adjacent to the source checkout |
