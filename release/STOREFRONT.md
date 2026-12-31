# Sector Zero — Storefront Copy (v1.1)

## Short Hook (Tagline)
**Hold the perimeter. Shape the maze. Trigger elemental combos.** A fast, tactical sci-fi tower defense game combining classic fixed-lane defense with free-form drop-pod mazing across 35 handcrafted battlefields.

## Full Description (itch.io / CrazyGames)
**Sector Zero** is a sharp, responsive sci-fi tower defense experience built for both quick sessions and deep endgame mastery.

Outlast relentless Xenos swarms across two completely distinct gameplay modes:
- **Classic TD (`C1–C20` + Daily + Weekly Odyssey):** Fixed multi-portal lanes with **Terrain 2.0** tactical elevation pads, destructible **3-tier road barricades**, direct turret deployment, live **T2 evolutions**, debris clearing, a seeded **Classic Daily Sector**, and a **Weekly Odyssey** 3-stage challenge with rotating mutators (`Splash & Walls`, `Twin Bosses`, `Blitz Waves`).
- **Labyrinth / Maze (`S1–S15` + Endless):** Drop 5 randomized orbital turret pods each round, sculpt the longest kill-box maze, pick 1 permanent tower to keep, and fuse adjacent pairs into devastating **Tier 2** weapons.

### Key Features
- **2 Distinct Modes · 35 Maps + Daily, Weekly & Endless:** 20 Classic fixed-lane maps (including 5 endgame arenas `C16–C20`) and 15 Maze campaign sectors, plus a seeded Classic Daily Operation, **Weekly Odyssey** (+2 Lab bonus stars), and Endless Breach.
- **18 Turrets (7 Base + 11 Tier 2 Evolutions/Fusions):** Gatling, Cryo, Mortar, Plasma, Laser, SAM, **Seismic Thumper** (360° anti-burrower shockwave), and fusions including Tesla Coil, Railgun, Acid Mist, Napalm Siege, **Thermite Mortar**, Gravity Well, Flak Storm, Ion Beam, Frost Shard, Orbital Strike, and Sky-Shield.
- **Elemental Tower Synergies:** Chain status effects with detonator towers for **Conductive**, **Brittle**, **Thermal Reaction**, **Overheat**, **Corrosion**, and **Singularity** combos.
- **Terrain 2.0 & Road Barricades (Classic):** High Ground (`+20% Range`, `-15% AoE`), Low Ground Basins (`+20% AoE`, `-10% Range`), Overcharge Nodes (`+15% Fire Rate`), and destructible Steel / Titanium / Energy road barricades bypassed by flyers and burrowers.
- **7 Final Bosses & 3 Mini-Bosses:** Battle Titan, Matriarch, EMP Disruptor, Leviathan, **Dread Burrower**, **Sky Dreadnought**, and **Chrono Weaver**, plus mid-battle **Phase Stalker**, **Bile Carrier**, and **Aegis Walker** — culminating in staggered **dual-boss** finales on Insane difficulty.
- **Deep Progression:** 3 difficulties (`Normal`, `Hard +5 waves`, `Insane +10 waves`), **Command Lab 2.0** (12 meta-perks × 5 tiers across 3 tactical branches + free respec), **10 Mission Directives**, **4 Orbital Modules**, **32 Combat Contracts (Achievements)**, and an interactive **Codex**.
- **Player-First QoL & PNG Share Cards:** 100% refund before Wave 1, adaptive **25s / 35s** inter-wave auto-timer, compact **Next-Wave Preview** popover, MVP turret & synergy victory telemetry, **shareable PNG result cards** for Telegram/Discord, procedural Web Audio SFX/BGM, and cloud-synced saves.
- **Full 6-Language Localization:** English, Ukrainian (`UK`), German (`DE`), French (`FR`), Spanish (`ES`), and Brazilian Portuguese (`PT-BR`).

## Controls
- **Mouse / Touch:** Tap/click open pads, road tiles (Classic barricades), or turrets to inspect, upgrade, switch priority, evolve, or sell.
- **`1–7`:** Quick-build turrets (Classic) / **`1–3`:** Game speed (`1× / 2× / 3×`, Maze).
- **`Space`:** Send wave / toggle pause.
- **`Q` / `E`:** Activate equipped Orbital Modules.
- **`Z`:** Undo last drop pod (Maze draft).
- **`Esc`:** Close active popover/modal/inspector or pause mission.

## Recommended Tags
- **itch.io:** `tower-defense`, `sci-fi`, `strategy`, `tactical`, `html5`, `mobile-friendly`, `pixel-free`, `endless`
- **CrazyGames:** `Tower Defense`, `Strategy`, `Sci-Fi`, `Defense`, `Aliens`, `2D`

## Cover Assets (`release/covers/`)
- **itch.io:** `itch-cover-630x500.png` (630×500), `itch-banner-960x250.png` (960×250)
- **CrazyGames:** `crazygames-landscape-1920x1080.png` (1920×1080), `crazygames-square-800x800.png` (800×800), `crazygames-portrait-600x800.png` (600×800)

## CrazyGames QA Tool Checklist
- [ ] Upload `release/sector-zero-release.zip` (verify `index.html` is at zip root — produced by `npm run release:zip`).
- [ ] Confirm relative asset paths (`./assets/...`) load cleanly with zero 404 console errors.
- [ ] Verify audio starts only after first user gesture and mutes properly during ads / mute toggle.
- [ ] Test desktop (`1920×1080` & `1280×720`) and mobile portrait (`360×780`, `390×844`) layouts — no horizontal overflow or clipped inspector text.
- [ ] Test `gameplayStart` / `gameplayStop` and `happytime` events fire cleanly via CrazyGames SDK v3.
- [ ] Test rewarded ad placements (`x2_reward` on Victory, `revive` on Defeat) gracefully hide when unavailable.
- [ ] Verify language selector switches cleanly across all 6 languages (`EN`, `UK`, `DE`, `FR`, `ES`, `PT-BR`).
- [ ] Verify keyboard hotkeys (`1–7`, `Space`, `Q/E`, `Esc`) work without unwanted browser scrolling.
- [ ] Confirm zero `localStorage` crashes when running in restricted/sandboxed iframe contexts.
