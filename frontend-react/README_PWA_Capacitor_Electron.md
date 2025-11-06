# Cross-platform setup (PWA + Capacitor + Electron)

This project remains a React + Vite app. We only add files; no changes to existing logic/components.

## PWA
Files added:
- public/manifest.webmanifest and public/manifest.json
- public/service-worker.js
- public/register-sw.js

Wire up in public/index.html (one-time):
```html
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="manifest" href="/manifest.json" />
<link rel="apple-touch-icon" href="/icons/icon-192.png" />
<meta name="theme-color" content="#0f172a" />
<script src="/register-sw.js" defer></script>
```
Place icons under public/icons/ (icon-192.png, icon-512.png, maskable-192.png, maskable-512.png).

HTTPS: Use an HTTPS host (required on iOS) or Android debug with `--https` dev proxy.

## Capacitor (Android/iOS)
Install once in the root:
```bash
npm i -D @capacitor/cli
npm i @capacitor/core
npx cap init "Al Dhab Engraving" com.aldhab.engraving --web-dir=dist
```
We already added `capacitor.config.json`.

Build web and copy:
```bash
npm run build
npx cap add android
npx cap add ios
npx cap copy
```
Run IDEs:
```bash
npx cap open android
npx cap open ios
```
Use live server instead of bundled build (optional):
- Set `server: { url: "http://YOUR_LAN_IP:5173", cleartext: true }` temporarily in `capacitor.config.json` and run `npx cap copy`.

## Electron (optional desktop)
Files under `electron/`: `main.js`, `preload.js`, `package.json`.

Dev against Vite server:
```bash
cd electron
npm i
npm run start  # opens Electron pointing to http://localhost:5173
```
Package with built files:
```bash
npm run start:dist  # after root npm run build
```
Use electron-builder or forge for installers if desired.

## Responsive header/navbar
- `src/components/ResponsiveHeader.jsx` provides a mobile-only top header with logo + compact nav, leaving desktop unchanged.
- To use, import and render it above your routes for small screens only (optional):
```jsx
// in App.jsx (top of returned layout)
{ /* <ResponsiveHeader /> renders only on mobile (md:hidden) */ }
<ResponsiveHeader />
```

All existing routes and components remain unchanged.
