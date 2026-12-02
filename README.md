# NomadPack — Outdoor Gear & Expedition Loadout Planner

NomadPack is an installable Progressive Web Application (PWA) built with React 19, Redux Toolkit, React Router, and Firebase. It enables mountaineers and hikers to explore 112+ technical outdoor gear items, create custom mountain expeditions, pack backpacks with real-time weight/budget/weather survival checks, and manage a cloud-synced personal gear locker.

---

## Implemented Features

- **Architecture & Routing**
  - React Router v7 with nested routes under `RootLayout`, dynamic item route (`/gear/:id`), protected route (`/profile`), and custom 404 page (`*`).
  - Code splitting via `React.lazy` and `Suspense` across 5 pages (`ExpeditionsPage`, `DashboardPage`, `ProfilePage`, `OfflinePage`, `NotFoundPage`).
  - Strict separation of concerns: UI components (`components/`, `pages/`), API & persistence (`services/`), custom hooks (`hooks/`), global state (`store/`, `context/`).
- **Primary Entity — Gear Catalog (`112` records, `15` fields per item)**
  - Server-simulated async list endpoint (`gearApi.getGearList`) with `AbortController` race-condition protection.
  - Debounced search (`useDebounce`), 6 filters (`category`, `season`, `maxWeight`, `waterproof`, `tempTarget`, `stockStatus`), multi-field sorting (`name`, `weightGrams`, `priceUsd`, `minTempC`, `durability`), and configurable pagination (`12` / `24` / `36`).
  - Full URL query synchronization using `useSearchParams`.
  - Dedicated single-item details endpoint (`gearApi.getGearById`) with 404 validation.
- **Secondary Entity — Expeditions (Full CRUD)**
  - Create, read, update, and delete mountain expeditions (`ExpeditionsPage` + `ExpeditionForm`) with validation, loading/error/success feedback, and persistent storage.
- **Custom Business Feature — Backpack Packer & Survival Check**
  - Connects Gear and Expeditions (`packGearToExpedition`, `unpackGearFromExpedition`, `completeExpedition`).
  - Validates weight limits, budget caps, multi-day shelter/sleep essentials, sub-zero temperature compatibility, and waterproof protection (`10000mm+` for rain/snowstorm).
  - Mutates item `stockStatus` (`available` -> `packed`) and records `durability` wear upon expedition completion.
- **Authentication & Personalization**
  - Firebase Authentication (Email/Password + Google OAuth) with strict signup validation (email format, 8+ chars, number, special character, confirmation).
  - Protected `/profile` page with user-scoped Firestore synchronization (`nomadpack_users/{uid}`) for Personal Gear Locker and Expeditions.
- **Analytics Dashboard**
  - 6 live calculated KPI cards, 2 interactive breakdowns (by Category and Season), live category spotlight filtering, and drill-down navigation.
- **PWA & Offline Support**
  - Installable `manifest.json` with `192x192` and `512x512` PNG icons.
  - Custom Service Worker (`public/sw.js`) with build-time shell precaching, Cache-First static assets, Network-First API caching (`X-NomadPack-Cache: HIT`), offline fallback (`offline.html`), online/offline status indicator, and cache invalidation controls (`/offline`).

---

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Firebase Web App credentials:
   ```bash
   cp .env.example .env.local
   ```
3. **Run in development mode:**
   ```bash
   npm run dev
   ```
4. **Build and preview production PWA locally:**
   ```bash
   npm run build
   npm run preview
   ```
5. **Deploy to GitHub Pages:**
   ```bash
   npm run deploy
   ```
   Live URL: `https://Nurasyl555.github.io/nomadpack`

---

## Environment Variable Names

| Variable | Description |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Firebase Web API Key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain (`<project>.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Firebase Project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase Messaging Sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase Web App ID |
| `VITE_BASE_PATH` | Optional base URL path (defaults to `/`) |

---

## API & Data Service Documentation

All async operations live in `src/services/gearApi.js`, `src/services/userDataService.js`, and `src/services/storageService.js`:

1. **Static Catalog Endpoint (`GET /api/gear.json`)**
   - Served from `public/api/gear.json` (112 outdoor gear records) and cached by the Service Worker using Network-First strategy.
2. **Gear Query Service (`gearApi`)**
   - `gearApi.getGearList(params, { userId, signal })`: Supports `search`, `category`, `season`, `maxWeight`, `waterproof`, `tempTarget`, `stockStatus`, `sortBy`, `sortOrder`, `page`, `pageSize`.
   - `gearApi.getGearById(id, { userId, signal })`: Fetches single record by ID; throws `ApiError(404)` on invalid ID.
   - `gearApi.getDashboardAnalytics({ userId, signal })`: Computes live summary metrics and category/season breakdowns.
3. **Expeditions CRUD (`gearApi`)**
   - `gearApi.getExpeditions({ userId, signal })`
   - `gearApi.createExpedition(payload, { userId })`
   - `gearApi.updateExpedition(id, payload, { userId })`
   - `gearApi.deleteExpedition(id, { userId })`
4. **Loadout Business Operations (`gearApi`)**
   - `gearApi.packGearToExpedition({ expeditionId, gearId, userId })`
   - `gearApi.unpackGearFromExpedition({ expeditionId, gearId, userId })`
   - `gearApi.completeExpedition({ expeditionId, userId })`
5. **Cloud Persistence (`userDataService` -> Firestore `nomadpack_users/{uid}`)**
   - `hydrateUserState(userId)`, `syncUserState(userId)`, `saveLockerIds(userId, lockerIds)`
