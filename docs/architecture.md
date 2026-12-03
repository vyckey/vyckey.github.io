# Project Architecture

## Overview

`vyckey.github.io` is a personal website and an online developer toolbox. It is a pure frontend single-page application (SPA) with no backend or database. The home page is a terminal-styled profile and also hosts a quick-navigation panel (`/?tab=nav`) for bookmarking links with groups, pins, search, drag sorting and JSON import/export. The tools area provides timestamp, timer, text diff, Markdown preview, encoder/decoder, encryption, JSON, QR code, IP lookup, Cron, regex, and password tools. `/tools` is a searchable index of every tool.

## Technology Stack

- **Framework**: React 19 + TypeScript
- **UI**: Ant Design 6
- **Routing**: React Router 7 (`createBrowserRouter`)
- **Build tool**: Vite 8 with `@vitejs/plugin-react`
- **Testing**: Vitest 5 + jsdom + Testing Library
- **Package manager**: pnpm 11
- **Deployment**: GitHub Pages (GitHub Actions → `gh-pages`), with an alternative Docker + Nginx setup

## Runtime Architecture

```
index.html  (Vite entry, #root, GitHub Pages SPA redirect script)
    │
    ▼
src/index.tsx  ── ReactDOM.createRoot ──▶  src/App.tsx
                                             │ <RouterProvider />
                                             ▼
                                   src/router/Router.tsx
                     ┌───────────────────────┼──────────────────────────┐
                     ▼                       ▼                          ▼
           pages/Homepage.tsx       tools/password               pages/ToolsLayout.tsx
           (/, /home)               PasswordGenerator            (/tools, menu + <Outlet />)
                                                                        │
                                              ┌─────────────────────────┴───────────────────────┐
                                              ▼                                                 ▼
                               /tools/timestamp … /tools/regex                     components/tools/*.tsx
```

The Vite config is in `vite.config.ts`. The dev server runs on port 3000, production output goes to `build/`, and Vitest uses jsdom with `src/setupTests.js`.

## Routes

| Path | Component | Purpose |
| --- | --- | --- |
| `/` | `pages/Homepage.tsx` | Terminal-styled home page; `?tab=nav` shows the quick navigation panel |
| `/home` | `pages/Homepage.tsx` | Home page alias |
| `/tools` | `pages/ToolsIndex.tsx` | Searchable index of all tools |
| `/tools/timestamp` | `components/tools/Timestamp.tsx` | Timestamp/date conversion, auto unit detection, relative input, quick times, editable log |
| `/tools/timer` | `components/tools/TimerPanel.tsx` | Countdown and elapsed-time tools |
| `/tools/textdiff` | `components/tools/TextDiffTool.tsx` | Text comparison |
| `/tools/markdown` | `components/tools/MarkdownTool.tsx` | Markdown preview and export |
| `/tools/encoder_decoder` | `components/tools/EncoderDecoder.tsx` | Encoding/decoding tabs (Base64, URL, JWT, hash, ...) |
| `/tools/encryption` | `components/tools/Encryption.tsx` | MD5, Base64, RSA |
| `/tools/json` | `components/tools/JsonTools.tsx` | JSON viewer and formatter |
| `/tools/qrcode` | `components/tools/QRCodeGenerator.tsx` | QR code generator |
| `/tools/barcode` | `components/tools/BarcodeGenerator.tsx` | Barcode generator (CODE128, EAN, UPC, ...) |
| `/tools/ipaddress` | `components/tools/IPAddressView.tsx` | IP address lookup |
| `/tools/cron` | `components/tools/CronTool.tsx` | Cron parser and predictor |
| `/tools/regex` | `components/tools/RegexTool.tsx` | Regex tester |
| `/tools/password` | `components/tools/PasswordGenerator.tsx` | Standalone password generator; bypasses `ToolsLayout` |
| `*` | `pages/NotFound.tsx` | 404 fallback |

## Layout and State

`ToolsLayout` renders an antd `Layout` with a two-level horizontal menu and an `<Outlet />`. Its header starts with a `HomeButton` that returns to `/`, followed by the "All tools" button that opens `/tools`. The first level is a tool category; its dropdown lists the tools registered under that category. The menu is generated from the tool registry in `src/config/tools.tsx`; tool leaf keys must match the final segment of each route path, and tools with `inMenu: false` are hidden from the menu. The registry also drives the `/tools` index cards and search. Tools manage their own local state with React hooks. The global Zustand stores are `src/store/themeStore.ts` (persisted light/dark preference, feeding antd's `ConfigProvider`) and `src/store/navStore.ts` (persisted quick-nav links under `localStorage['vyckey.nav']`).

The homepage header menu has 首页, 快捷导航 and 开发者工具 entries. The active tab is derived from `?tab=nav`, and `QuickNav` is mounted only for the navigation tab. On screens narrower than 640px the horizontal menu is replaced by a ☰ dropdown with the same entries. A fresh install starts with a curated set of development links (GitHub, MDN, Stack Overflow, npm, internal tools, ...) grouped into tabs; persisted state always wins, so the starter list can be edited or deleted for good. The panel shows an "All" tab, a "Pinned" tab when any link is pinned, and one tab per group (empty groups included). Search ignores tabs and shows a flat cross-group result grid; drag sorting is disabled on the pinned tab.

## Shared Modules

- `src/components/CopyButton.tsx` — copy button backed by `src/utils/clipboard.ts`.
- `src/components/CopyableTextArea.tsx` — text area with a copy button.
- `src/components/HomeButton.tsx` — back-to-home button; `floating` pins it to the top-left on header-less pages.
- `src/components/LanguageSwitcher.tsx` — language toggle.
- `src/components/ThemeSwitcher.tsx` — light/dark toggle.
- `src/store/themeStore.ts` — Zustand store for the theme mode, persisted in localStorage.
- `src/store/navStore.ts` — Zustand store for quick-nav links and groups (`vyckey.nav`), seeded with starter links and groups on a fresh install.
- `src/config/tools.tsx` — tool registry for the menu and the `/tools` index.
- `src/config/navIcons.tsx` — built-in quick-nav icon registry.
- `src/components/navigation/` — quick-nav panel (group/pinned tabs), cards, icon picker and add/edit/group/import modals.
- `src/utils/nav.ts` — quick-nav URL validation, search, group registry/grouping, reordering and JSON import/export.
- `src/util/password.tsx` — password hashing/generation logic.
- `src/utils/clipboard.ts` — Clipboard API with a legacy fallback.
- `src/utils/cronParser.ts` — Cron expression parser and validator.
- `src/utils/encoding.ts` — Base64/URL/HTML/hex/Unicode/radix helpers.
- `src/utils/hash.ts` — MD5/SHA hashing.
- `src/utils/jwt.ts` — JWT decoding and HS256 verification.
- `src/utils/cronScheduler.ts` — next-run prediction.
- `src/utils/ip.ts` — IPv4/IPv6 validation.
- `src/utils/passwordStrength.ts` — password strength score.
- `src/utils/regex.ts` — regex matching and highlighting helpers.
- `src/utils/rsa.ts` — PKCS#1 to PKCS#8 private key conversion.
- `src/utils/timestampLog.ts` — timestamp/date conversion (auto units, ISO/relative parsing) and the persisted conversion log.

## Styling

Global styles live in `src/index.css` and `src/App.css`; the latter includes the terminal-themed home page. Components mostly use antd primitives and inline `style` props. There is no CSS Modules, Tailwind, or CSS-in-JS setup. Light/dark mode is driven by `data-theme` on `<html>`, antd's `defaultAlgorithm`/`darkAlgorithm`, and CSS variables in `App.css` (`--home-*`, `--markdown-*`).

## Build and Deployment

- `pnpm build` runs `vite build` and writes hashed assets to `build/`.
- `pnpm start` / `pnpm dev` starts the Vite dev server on port 3000.
- `.github/workflows/node.js.yml` installs with pnpm and deploys `build/` to the `gh-pages` branch.
- `public/404.html` plus the redirect script in the root `index.html` keep GitHub Pages deep links working.
- The Dockerfile builds with pnpm in a Node 24 stage and serves `build/` with Nginx; `nginx.conf` provides the SPA fallback.

## Testing

- `pnpm test` runs `vitest run`; `pnpm test:watch` starts watch mode.
- `src/setupTests.js` loads jest-dom matchers and provides `ResizeObserver` / `matchMedia` polyfills required by antd in jsdom.
- `src/App.test.tsx` verifies that the home page renders; `src/pages/Homepage.test.tsx` covers switching to the quick-nav tab; `src/utils/nav.test.ts`, `src/store/navStore.test.ts` and `src/components/navigation/QuickNav.test.tsx` cover quick-nav logic and UI.

## Known Limitations

- ESLint cannot currently run because `typescript-eslint` does not support TypeScript 7.
- The production bundle is a single large chunk; route-level code splitting is a future improvement.
- `/tools/password` is intentionally outside `ToolsLayout`; it is reachable from the `/tools` index and offers a floating home button at the top-left.
- The IP tool calls `http://ip-api.com`, which is mixed content on the HTTPS GitHub Pages site.
