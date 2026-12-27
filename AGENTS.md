# Sector Zero — Agent Rules

## 1. Context & Quota Discipline
- **Scope strictly:** Work ONLY on the requested task. No unrelated refactoring, cleanup, or reformatting.
- **Never scan ignored/reference areas:** Do NOT read or edit `docs/design/**`, `public/assets/**`, or `package-lock.json` unless explicitly asked.
- **Large-file discipline:** The following files are very large — NEVER read them in full if a targeted search (`grep`/symbol lookup) and line-range read suffice, and ALWAYS apply minimal surgical diffs:
  - `src/game/engine.ts`, `src/game.test.ts`, `src/styles.css`, `src/game/ui.ts`, `src/game/i18n.ts`, `src/game/renderer.ts`, `src/game/storage.ts`, `index.html`.
- **Plan first on core changes:** If a task alters the game loop (`engine.ts`), save schema (`storage.ts`), or shared types (`types.ts`), present a brief plan before editing.

## 2. Project Map (`src/`)
Go directly to the relevant module instead of exploring the repo:
- **Core & Types:** `src/game/engine.ts` (simulation/loop), `src/game/types.ts`, `src/game/config.ts` (balance/constants).
- **Modes & Maps:** `src/game/classic.ts` (Classic TD), `src/game/levels.ts` (Labyrinth/campaign), `src/game/pathfinding.ts` (mazing).
- **Entities & Combat:** `src/game/enemies.ts`, `src/game/abilities.ts`, `src/game/sprites.ts`, `src/game/renderer.ts`.
- **Meta & Progression:** `src/game/meta.ts` (Command Lab), `src/game/progression.ts`, `src/game/directives.ts`, `src/game/daily.ts`, `src/game/contracts.ts`, `src/game/codex.ts`.
- **UI, Text & Styles:** `src/game/ui.ts`, `index.html`, `src/styles.css`, `src/game/i18n.ts`.
- **Platform, Audio & Saves:** `src/game/storage.ts`, `src/game/telegram.ts`, `src/game/ads.ts`, `src/game/audio.ts`, `src/pwa.ts`, `public/sw.js`.
- **Tests:** `src/game.test.ts`.

## 3. Gameplay & Architecture Guardrails
- **Mode isolation:** Classic TD (`classic.ts`) and Labyrinth (`levels.ts` + `pathfinding.ts`) share `engine.ts` and `config.ts`. Changes for one mode must not regress the other.
- **Balance protection:** Do NOT change tower/enemy stats, costs, wave economy, or boss phases in `config.ts` / `enemies.ts` unless explicitly requested.
- **Save compatibility:** Never break backward compatibility of saved data in `storage.ts` (including Telegram CloudStorage).
- **Audio protection:** Do NOT modify `src/game/audio.ts` or `public/assets/audio/*` unless the task is specifically about audio.
- **Monetization & Platforms:** No pay-to-win mechanics. Preserve mobile-first UX (no layout shifts on modals/tower menus), desktop hotkeys (CrazyGames), and Telegram Mini App compatibility (`telegram.ts`, `ads.ts`).
- **Localization:** Put all new user-facing strings into `src/game/locales/*.ts` rather than hardcoding text in `ui.ts` or `engine.ts`.

## 4. Verification & Reporting
- **Typecheck:** `npm run lint` (`tsc --noEmit`).
- **Tests:** Run targeted tests first via `node --test --test-name-pattern="<pattern>" src/game.test.ts`, then full suite via `npm test` when ready.
- **Build:** `npm run build` (`vite build`).
- Do not re-run passing checks without making changes.
- Keep final reports concise:
  1. Changed files.
  2. Verification results (`lint`, `test`, `build`).
  3. Any remaining risks or follow-ups.
