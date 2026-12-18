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

## PWA (test on a phone before Telegram)

The build is an installable PWA: `public/manifest.webmanifest`, `public/sw.js` (offline app shell),
icons in `public/icons/`. The service worker is registered only in production builds and only outside Telegram.

```
npm run build        # outputs dist/
npm run preview      # http://localhost:4173
```

Installing on a phone needs HTTPS: drag `dist/` onto Netlify Drop / Cloudflare Pages, or tunnel the preview
(`cloudflared tunnel --url http://localhost:4173`). Then Android Chrome: menu -> Install app;
iOS Safari: Share -> Add to Home Screen. After a new deploy bump `VERSION` in `public/sw.js`.
