# Harbor City

A small open-world prototype: a coastal city at sunset that you can walk and drive around. Three.js + Vite.

**Play it:** https://dinesh-karnati.github.io/harbor-city/

**Cinematic preview:** https://dinesh-karnati.github.io/harbor-city/preview/cinematic-sunset/

## Run it

With Node.js installed (20.19 or newer), from the project folder:

```bash
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

Tests: `npm test`. Production build: `npm run build`, then `npm run preview`.

## Controls

| Key | Action |
|---|---|
| W A S D | Move or drive (S reverses) |
| Shift | Sprint |
| Space | Jump on foot, brake in a car |
| Mouse | Look (click Play to capture it, or click and drag) |
| E | Get in or out of a car |
| Esc | Pause |

## Code

| Folder | Holds |
|---|---|
| `src/core` | input, collision, shared geometries and materials |
| `src/world` | city layout, meshes, sky and sea, traffic lights |
| `src/player` | walking physics, character model, follow camera |
| `src/cars` | driving physics, car model, enter/exit, NPC traffic |
| `src/npc` | pedestrians |
| `src/ui` | menu and on-screen display |
| `src/game.js` | puts it together, one frame at a time |

## Simplifications

- Characters and traffic cars use shared low-poly geometry. The precision Harbor GT starter coupe uses an attributed, optimized mesh, animated original wheels, damped steering and brake lamps. Traffic wheels remain static.
- Street lamps glow and paint a pool of light on the ground but cast no real light.
- Only the sun casts shadows, in a box that follows you.
- Cars do not damage or shove each other. You cannot run over pedestrians; they are pushed aside.
- An NPC car blocked for 6 seconds by other NPC cars drives through them, to prevent gridlock.
- NPC cars wait indefinitely behind you or a car you left in their lane.
- You cannot enter buildings or swim.

## Extending it

Fork the repository, make a branch, and open a pull request. Run `npm test` and `npm run build` first.

| To add | Start in |
|---|---|
| New buildings, parks or props | `src/world/layout.js` (where), `src/world/city.js` (how it looks) |
| A new character move | `src/player/movement.js`, then a test in `tests/player.test.js` |
| A new vehicle | `src/cars/carPhysics.js` and `src/cars/carModel.js` |
| Missions | a new `src/missions` folder, updated from `src/game.js` |

Ideas to build next: a bounty mission, sound, better models, rooftop climbing, parachute and flight.

## License

Original source code: MIT. See [LICENSE](LICENSE). Third-party visual assets have separate terms in [asset provenance](public/assets/harbor/SOURCES.md); VRoid sample derivatives are not MIT or CC0.

### Afterglow: skyline traversal

- **G** toggles flight. **WASD** steers, **Space** ascends, **V** or **Ctrl** descends and lands, **Shift** boosts.
- Face a real building, hold **C**, and use **W/S** to climb. Reach the top to mantle onto its roof. **Space** leaps away.
- Hold **X** facing a nearby unobstructed higher roof to attach an energy tether. Steer while swinging, **Space** reels in, **V/Ctrl** extends, release X to glide.
- Fly through the four cyan gates to time a skyline circuit; press **T** to reset the course.
- The night market is the green minimap square. Use the menu's **Start at Night Market** shortcut to inspect it immediately. Walk up its three step levels and around the vendors.

Flight, steps, rooftops, ceilings and tethers use altitude-aware game collision.
These are original fictional superpowers, not Marvel or DC characters.

**Sentinel support:** Press B to summon three original hovering robot companions.
They follow on the ground or in flight, spend limited energy defending against
hostile security drones and can absorb incoming hits. Press B again to recall
them. In powered movement, Click/F fires a fictional energy pulse at hostile
drones; the ground game's original manual sci-fi combat still uses Q and F.

Press **H** to start a fictional drone-training encounter without attacking
city pedestrians. Performance mode uses smaller visual-only street-detail
budgets; collision and the complete simulation stay unchanged.

### Street-level fidelity pass

Nearby buildings now render an original three-dimensional architectural layer:
four styles with inset window cavities, frame geometry, projecting sills and
warmer lit rooms. Distant buildings keep their inexpensive existing facade
textures; a small nearest-building budget and cache keep the extra geometry
bounded. The camera is tighter at rest and opens up when moving fast.
Press **Z** to energy-dash, including in flight; boost and dash leave short
camera-facing energy trails. All collision, flight, market and Sentinel features
remain in the same game.

### Meridian Sentinel
Select Sentinel in the character gallery or launch with `?character=sentinel&controls=flight`. The optional flight preset uses Space for takeoff/ascend, C/V for descent, F/G for toggling flight, Shift for boost and left-click for fire. B summons three armored companions. Classic controls remain available.
Armor components adapted from [AEGIS by Mnilax](https://github.com/Mnilax/aegis) ([creator](https://x.com/mnilax)); see [modifications and license](public/assets/harbor/SOURCES.md).

### Roadmap fidelity

The road-detail pass adds directional approach markings, subtle lane wear and
repair patches, corrected lane-specific stop lines, and varied glazed storefront
interiors. The existing Harbor GT now has more readable copper clearcoat,
body-conforming front grille/lamp accents and revised glass. Sunset lighting
and licensed interim character materials were tuned without changing their rigs.
The market's detailed animated people switch to a budgeted silhouette fallback
at distance; collisions and movement remain unchanged.

Canvas diagnostics now expose `data-p95-frame-ms`, `data-one-percent-low` and
`data-frame-samples` during eligible visible gameplay, in addition to measured
FPS, draw calls, triangles and adaptive quality. These are rolling diagnostics,
not a guarantee of any hardware's frame rate. See
[validation notes](docs/visual-validation/roadmap-fidelity.md).
