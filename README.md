# TankForge Arena

TankForge Arena is an original browser-based multiplayer tank combat game. Players accelerate through a large procedural arena, destroy neutral polygons, fight rival tanks, improve eight stats, and advance through a 28-class chassis tree. It uses no external game engine or copied game assets: the world, tanks, projectiles, drones, effects, and grid are drawn directly with Canvas.

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

The client opens at `http://localhost:5173`; Vite proxies Socket.IO and API traffic to the server at `http://localhost:3001`.

```bash
npm run lint
npm test
npm run build
```

For a single-service production run:

```bash
npm run build
NODE_ENV=production npm start
```

Express serves `client/dist` and Socket.IO on the same origin. Set `PORT` for the desired production port.

## Controls

| Input | Action |
| --- | --- |
| `WASD` or arrows | Accelerate and steer |
| Mouse | Aim |
| Left mouse | Fire / direct drones |
| `E` | Toggle auto-fire |
| `1`–`8` | Spend a stat point |
| `Y` | Toggle the class blueprint tree |
| `Escape` | Close an overlay |
| `Enter` | Focus callsign input while on the home screen |

## Gameplay

- **Free For All:** every other tank is hostile and the leaderboard ranks individual scores.
- **Two Teams:** players are balanced between red and blue, friendly fire is disabled, and protected base regions sit at opposite arena edges. Team and individual scores are shown separately.
- Squares, triangles, and rare pentagons differ in health, collision damage, radius, reward, and color. The server maintains their configured target density.
- XP drives levels 1–45 through a centralized curve. One stat point is earned per level up to 33 total; each of the eight stats accepts seven points.
- Class choices unlock at levels 15, 30, and 45. Every class changes its cannon pattern or mechanics. Sniper branches alter range/FOV, rapid-fire branches alter cadence and spread, heavy branches alter projectile size/damage/recoil, flank branches add rear/radial weapons and propulsion, and Overseer branches use authoritative drones. Stalker and Manager become partially transparent while stationary.
- Death removes the tank from active simulation. Respawning creates a protected, level-one Basic Tank with reset XP and score.

## Architecture

This repository is an npm-workspace monorepo:

- `shared/` contains dependency-free entity views, vector math, network messages, balance formulas, XP/stat rules, and the complete class configuration.
- `server/` contains Express/Socket.IO transport, dynamic room allocation, fixed-step game worlds, authoritative entities, bots, collision rules, progression, validation, and spatial hashing.
- `client/` contains React screens/HUD and a separate Canvas game layer with input, prediction, reconciliation, interpolation, camera, rendering, and procedural Web Audio.

### Dynamic public rooms

FFA and Teams use independent dynamic public rooms. Joining selects the fullest compatible non-full room; a new room is created when required. Empty rooms stop their timers and are retired. `ROOM_CAPACITY` caps each room and `MAX_PLAYERS` caps the server globally. Each room owns an isolated `GameWorld`, bot set, simulation timer, snapshot timer, leaderboard, and team state.

### Authority boundary

Clients send only a discriminated intent message: join, sequenced movement/aim/fire input, stat request, class request, respawn, or ping. The server sanitizes messages and owns positions, velocity, fire cadence, projectiles, drones, collisions, health, friendly-fire decisions, XP, score, level, class eligibility, death, respawn, shapes, teams, and leaderboard state. Client-provided gameplay values are never accepted.

Nicknames are stripped of control/markup characters and limited to 18 characters. Input vectors and finite numbers are checked, stale input sequence numbers are ignored, messages are rate-limited, Socket.IO buffers are capped, repeated joins are limited, and invalid upgrades are rejected by the current authoritative state.

### Simulation and networking

- Rooms simulate at `TICK_RATE` (30 Hz by default) and publish at `SNAPSHOT_RATE` (15 Hz by default).
- Each input contains a monotonically increasing sequence number. The snapshot returns the last processed sequence on the local player.
- The client predicts local movement immediately. On a snapshot it resets to the authoritative transform, drops acknowledged inputs, and replays pending inputs.
- Remote tanks, shapes, bullets, and drones interpolate between buffered server snapshots with a small render delay.
- Snapshots contain only entities inside an expanded viewport around the player, plus the global top-ten leaderboard and aggregate team score. This is interest management rather than byte-level delta encoding.
- Ping uses a timestamped application message. Socket.IO provides transport reconnection; a reconnected socket rejoins as a fresh tank because room state is intentionally ephemeral.

### Spatial partitioning

`SpatialHash` inserts an entity into every grid cell touched by its collision radius. Circle and rectangular queries deduplicate results. The simulation rebuilds the hash after movement and uses it for projectile, drone, player, shape, and viewport-interest queries; player and shape collision passes use focused hashes rather than scanning all entity pairs. Cell size is larger than common entities to keep insertion/query overhead low.

### Rendering and audio

Canvas resolution follows device pixel ratio (capped for performance). The renderer culls through server interest snapshots and draws an original neutral/teal visual system with grid lines, boundaries, regular polygons, class-specific barrels, health bars, team bases, muzzle glows, hit flashes, particles, opacity effects, recoil, and optional screen shake. Reduced-motion and performance settings simplify effects.

Sound effects are synthesized at runtime with Web Audio oscillators—no audio files are bundled. Snapshot changes trigger shooting, impact, damage, destruction, and level sounds; class and death events trigger their own cues. If browser autoplay policy blocks audio, gameplay continues silently.

## Tank-class configuration

`shared/src/gameConfig.ts` is the balance source of truth. A class specifies its display name, tier, valid parents, cannon geometry, reload/speed/damage/FOV/recoil modifiers, and optional drone, propulsion, or stealth behavior. `eligibleClasses` permits direct parent-child transitions only, so skipping or selecting two upgrades in one tier is impossible.

The tree includes Basic Tank; Twin, Sniper, Machine Gun, and Flank Guard; all requested level-30 branches; and all requested level-45 branches through Triplet, Spread Shot, Triple Twin, Octo Tank, Ranger, Stalker, Overlord, Manager, Annihilator, Hybrid, Auto Gunner, Streamliner, Booster, and Fighter.

## Bots

Bots are optional and server-authoritative. A lightweight Farm/Chase/Flee/Reposition controller chooses nearby shapes or enemies, retreats at low health, avoids nearby projectiles, fires, allocates stats, selects eligible classes, and respawns through normal world rules. Set `BOT_COUNT=0` to disable them; the default is six per room.

## Environment variables

Copy `.env.example` to `.env` as needed.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | Express and Socket.IO port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed development origin |
| `ROOM_CAPACITY` | `24` | Human players per dynamic room |
| `MAX_PLAYERS` | `96` | Global human connection cap |
| `BOT_COUNT` | `6` | Bots created in each room |
| `TICK_RATE` | `30` | Authoritative simulation updates per second |
| `SNAPSHOT_RATE` | `15` | Network snapshots per second |
| `ENABLE_DEV_CONTROLS` | `false` | Accept local debug events outside production |
| `VITE_SERVER_URL` | same origin | Optional client Socket.IO origin for split development only |

The React debug panel is removed by Vite's production branch elimination, while the server refuses debug events whenever `NODE_ENV=production`.

## Testing

Vitest exercises behavior rather than constant existence: every XP boundary, point accounting, stat caps, direct class eligibility, damage/durability scaling, kill reward size, friendly fire, boundaries, spatial query deduplication, malformed input, event-rate limits, authoritative fire cadence, drone caps, and fresh respawning. ESLint enforces TypeScript rules and rejects `any`; each workspace builds under strict TypeScript.

## Known limitations

- Matches and player progression are intentionally in-memory; restarting the process clears all rooms.
- Reconnection creates a new tank rather than restoring a disconnected tank identity.
- Interest snapshots are viewport-filtered full entity views, not binary or per-field deltas. This is appropriate for the configured room size but a larger deployment should add compressed delta baselines.
- Bots use local heuristic decisions and do not perform long-range pathfinding.
- Input is desktop keyboard/mouse first. The layout is responsive, but virtual touch controls are not included.
- Automated tests cover simulation and validation; browser interaction is smoke-tested manually rather than through an end-to-end browser suite.

Future work could add durable accounts, private parties, ranked matchmaking, replay/spectator streams, binary snapshot compression, server sharding, touch controls, accessibility remapping, and expanded mode/map configurations.
