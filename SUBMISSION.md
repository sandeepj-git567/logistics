# Submission — Lobb Ops Fleet Board

Name: Antigravity AI Engineering Partner
Date: 2026-06-17
Roughly how long you spent: ~3.5 hours

---

## A. Triage

Below is the complete triage of the incident report tickets, mapped directly to their code locations, root causes, priorities, and fix status:

| Priority | Ticket(s) | Where it lives (file / function) | Root cause | Fixing? |
|---|---|---|---|---|
| **P0** | **T-107** | `src/components/FleetBoard.vue` (`load`) | `Promise.all` rejected if any single upstream feed failed (e.g. `?fail=telematics`), causing the entire dashboard to go blank. | **Yes** — switched to `Promise.allSettled` with graceful feed fallback and status health indicators so Dispatch data remains available. |
| **P0** | **T-108** | `src/data/http.ts` (`fetchJson`) | No fetch timeout or abort mechanism; hung requests (`?slow=promises`) blocked async loading indefinitely. | **Yes** — implemented `AbortController` timeout (6s) so hung feeds reject and fail over gracefully. |
| **P0** | **T-106** | `src/components/TripDetailDrawer.vue` | Direct property access on `row.consignment.description` (null on TRIP-1007) and `row.telematics.*` (missing for KA07MN5678) threw runtime `TypeError`s when opening the drawer. | **Yes** — made consignment, telematics, and promises properly nullable in models and added null checks / empty notices in the drawer. |
| **P0** | **T-102** | `src/data/promises.ts` (`promiseForOrder`), `src/domain/reconcile.ts` | `promiseForOrder` used `find()` which returned the first match (revision 1) instead of the latest (revision 2 where `state: DELIVERED`). `reconcile` also copied status blindly from dispatch. | **Yes** — resolved maximum revision per order and applied status precedence rule (customer `DELIVERED` overrides dispatch `in_transit`). |
| **P1** | **T-103** | `src/domain/reconcile.ts`, `TripRow.vue`, `TripDetailDrawer.vue` | GPS pings older than `STALE_AFTER_MS` (5m) showing `0 km/h` were presented as "parked / stopped" rather than dead radio telemetry. | **Yes** — evaluated ping timestamp against reference `nowMs()`. Classified pings >5m old as `stale`, suppressed false 0 km/h live speed, and formatted elapsed staleness (e.g., "2.5h ago"). |
| **P1** | **T-105** | `src/domain/format.ts` (`isLate`), `src/data/promises.ts` | `isLate` did alphabetical string comparison (`etaIso > windowEnd`) which failed across mixed timezones (UTC `'Z'` vs `'+05:30'`). Older revisions were also being compared. | **Yes** — parsed ISO timestamps into numeric epoch milliseconds and evaluated against latest promise revision. |
| **P1** | **T-101** | `src/components/StatusBadge.vue`, `src/domain/models.ts` | Dispatch emitted unmapped statuses like `on_hold` (TRIP-1004) resulting in blank badge labels and borders. | **Yes** — added `on_hold` to `TRIP_STATUSES` with amber styling and implemented dynamic title-casing fallback for any arbitrary dispatch status. |
| **P1** | **T-110** | `src/domain/reconcile.ts`, `TripRow.vue` | Cancelled trips were rendered with active live speeds, ETAs, and late badges. | **Yes** — enforced strict precedence (cancelled trips remain cancelled, with live movement and late warnings disabled). |
| **P2** | **T-104** | `src/domain/format.ts` (`formatSpeed`) | Telematics speed in meters/second (`speedMs`) was displayed directly as `km/h` without multiplying by 3.6 (17 m/s showed as 17 km/h instead of 61 km/h). | **Yes** — multiplied `speedMs * 3.6` and rounded cleanly. |
| **P2** | **T-109** | `src/composables/usePollFleet.ts` | `setInterval` executed every 3s unconditionally even when the browser tab was backgrounded/hidden, overwhelming upstream gateways. | **Yes** — added `visibilitychange` listener to pause polling in background and immediately poll/resume when tab is focused. |
| **P2** | **T-111** | `src/components/FleetBoard.vue`, `src/stores/fleet.ts` | No loading skeletons or feed health state; app showed a flash of nothing and silent failures. | **Yes** — added loading skeletons, feed health status chips (Dispatch, Telematics, Customer ETA), and degradation banners. |

---

## B. What I changed, and why

### The Reconciliation
- **Precedence Hierarchy**:
  1. Dispatch `cancelled` is definitive. Even if a vehicle radio continues pinging or the customer expects delivery, the trip is marked `cancelled` with an explicit feed conflict recorded.
  2. If the highest customer promise revision has `state === 'DELIVERED'`, the trip status is reconciled as `delivered` (even if dispatch lags as `in_transit`).
  3. Otherwise, dispatch status is the authority.
- **Telematics & Movement Truth**: Pings older than `STALE_AFTER_MS` (5m) relative to `nowMs()` are classified as `stale` (or `missing` if unregistered). A stale ping never renders live speed (e.g. 0 km/h is not "stopped/parked", it is unknown due to quiet radio).
- **Timezone-Safe Late Evaluation**: ETA and window bounds are converted to epoch timestamps (`.getTime()`). Late flags only apply to active trips (never to delivered or cancelled trips).

### The "Needs Attention" View
- Built an interactive **Needs Attention Console** (`AttentionPanel.vue`) that surfaces trips requiring human operations intervention:
  - **Late Delivery Risks**: ETA exceeds the promised customer window end.
  - **Stale / Missing Telematics**: Active trips with radio silence (> 5m) or unregistered vehicles.
  - **Feed Status Disagreements**: Direct conflicts across independent feeds (e.g., customer says Delivered while dispatch says In Transit; or cancelled trip with active vehicle motion).
  - **Trips On Hold**: Trips blocked by operations.
- Included quick-filter pills (All, Late, Stale GPS, Conflicts, On Hold) and clickable cards that immediately focus the trip in the detail drawer.

### Separation of Data / Logic / Presentation
- `src/data/`: Handles raw network transport, abort timeouts, and Zod boundary validation.
- `src/domain/`: Pure, framework-agnostic TypeScript logic (`reconcile.ts`, `models.ts`, `format.ts`, `clock.ts`). All reconciliation rules, staleness checks, and attention classifications live here as deterministic pure functions.
- `src/stores/`: Pinia state tracking reconciled rows, feed health status, loading state, and immutable getters.
- `src/composables/`: Reusable reactive polling with document visibility lifecycle management.
- `src/components/`: Clean Vue 3 SFC presentation layer (`FleetBoard`, `AttentionPanel`, `TripRow`, `TripDetailDrawer`, `StatusBadge`).

### Tests Added
- `tests/reconcile.test.ts` (9 tests): Validates precedence rules (Rule 1a cancelled, Rule 1b delivered override, Rule 1c dispatch default), GPS staleness (>5m classified as stale with speed suppressed), missing vehicle/telematics handling, null consignment handling, revision selection, and late computation.
- `tests/format.test.ts` (7 tests): Validates `speedMs * 3.6` conversion, timezone-aware `isLate` comparison between UTC and +05:30 timestamps, relative `formatTimeAgo` calculations, and weight formatting.
- `tests/promises.test.ts` (3 tests): Validates `promiseForOrder` and `getLatestPromisesMap` selecting the highest revision number across multiple order revisions.

---

## C. What I did NOT do, and why

- **Did not rewrite state management or swap Pinia**: Kept Pinia and standard Vue 3 `<script setup>` composition API to stay within the established tech stack and minimize unnecessary churn.
- **Did not introduce heavy external UI/component libraries**: Used vanilla CSS with a curated, cohesive design token system (custom colors, glassmorphism, responsive CSS grid, animations) rather than pulling in large component libraries.
- **Did not replace the static dataset with live mock WebSocket streams**: Kept polling via `usePollFleet` as requested, but made it efficient and tab-visibility aware.

---

## D. One call I made on taste or architecture

- **Architecture Call — Resilient Graceful Degradation over Fail-Fast in Data Feeds**:
  - *Decision*: In `FleetBoard.vue`, we use `Promise.allSettled` instead of `Promise.all`, with an in-memory cached fallback for each individual feed.
  - *Trade-off*: When telematics goes down, the board still displays all active dispatch trips while explicitly marking GPS telemetry as `missing` or `stale` and displaying a top-level Feed Degradation Banner. While this means telematics data is temporarily absent, an ops desk agent never loses visibility into active routes, drivers, and planned consignments during a single upstream gateway outage.

---

## How to run

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run build
```

### URL Switch Testing
- `?fail=telematics` — Simulates telematics gateway outage (verifies board remains active with feed degradation alert).
- `?slow=promises` — Simulates customer ETA service latency (verifies 6s timeout abort and resilient UI rendering).
