# Sector Zero

Tower defense (TypeScript + Vite + canvas), built to run as a Telegram Mini App.

## Run locally

```
npm install
npm run dev      # http://localhost:3000
npm run build
```

Game-logic tests (Node 22+):

```
node --test src/game.test.ts
```

## Languages

English and Ukrainian (`src/game/i18n.ts`). The language is picked from the saved
choice, then Telegram `language_code`, then the browser; the **EN/УК** button on the
sector screen switches it. Add a new string to the `en` object first, then to `uk`
(the type checker enforces that both have every key).
