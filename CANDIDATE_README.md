# Lobb Ops — Live Fleet Board (take-home)

Vue 3, TypeScript, Pinia, Zod, Vite. Statically hosted.
**Target effort: about 3–4 hours.**

This is the instructions file. Read it fully before you start. The short framing
(what we're looking for and why) is in `Candidate-Brief.md`, which the recruiter also
sent you.

---

## What this is

This isn't a build-from-scratch test. We don't care whether you can scaffold a Vue app
or wire up `fetch`. What we care about is how you think when several systems that were
built by different teams, on different days, have to be turned into one screen a human
trusts.

You're getting a small console the Lobb ops desk uses to watch active trips. It runs.
It demos fine. But it **doesn't tell the truth in the field** — it pulls from three
independent feeds that disagree with each other, and right now it mostly believes
whichever one it read last.

We use this same task to hire at every level. Work at the level you're at and let your
thinking show.

## The scenario

The board shows every active trip and, for each, where it is and whether it's on track.
That picture is stitched together from three separate systems, none of which were
designed to line up with the others:

- **Dispatch** — the planning system. The spine: which trips exist, who's driving,
  the route, the planned status, the consignment. Its status vocabulary is its own.
- **Telematics** — the truck's on-board radio. Live-ish location, speed and fuel,
  keyed by **vehicle**, not by trip. Trucks in dead zones go quiet; a "last ping" can
  be seconds or hours old.
- **Customer ETA** — the receiver's side. Promised delivery windows and a delivery
  confirmation, keyed by **order**, sometimes revised several times.

They use different identifiers, different words for the same thing, different units, and
different clocks. The whole job of this board is to reconcile them honestly.

## Setup

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # vitest
npm run typecheck    # vue-tsc, no emit
npm run build        # type-checks then emits a static bundle to dist/
npm run preview      # serves the static build (this is how it's deployed)
```

Node 18+ (20+ recommended). No backend — the three feeds are static JSON under
`public/data/`, served like everything else.

**The clock is frozen.** So that everyone — you and us — sees the same board, "now" is
fixed at **2026-06-17 09:00 IST** via `src/domain/clock.ts`. Use `now()` from there
for "the current time"; don't reach for `Date.now()` directly. This is what makes
"stale" and "late" reproducible.

**Two switches** (for reproducing incidents below), set them in the URL:

- `?fail=telematics` — that feed errors (combine with commas: `?fail=telematics,promises`)
- `?slow=promises` — that feed hangs

## How the project is meant to be organised

```
public/data/        the three feeds, as static JSON
src/
  data/             one module per feed: fetch + validate (zod) at the boundary
  domain/           pure logic — models/types, reconcile (joins the feeds), format, clock
  stores/           Pinia state
  composables/      reusable reactive pieces (polling)
  components/       presentation (Vue SFCs)
```

That's the intent. Whether the code currently honours it is one of the things worth
looking at.

## The incident report

These are real-shaped tickets from the ops desk and the support inbox. They're your map
to what's wrong. Symptoms only — the *why* is for you to find.

| # | From | What they reported |
|---|------|--------------------|
| T-101 | Dispatch | "One truck shows a **blank status** — no label, no colour. We can't tell what state it's in." |
| T-102 | Customer success | "A customer says their load was **delivered** half an hour ago. The board still shows the truck **In transit**." |
| T-103 | Night ops | "KA02CD5678 has read **'0 km/h, stopped'** for hours. The driver's been moving the whole time — his last GPS ping is just old. The board treats an old ping as parked." |
| T-104 | Dispatch | "**Speeds look wrong.** A truck at highway speed shows as `17`. Units are off somewhere." |
| T-105 | Planning | "The **'late' flag and the ETA don't match the customer's promised window.** One trip's flagged late that isn't, and the window we compare against looks like an old revision." |
| T-106 | Support | "Opening certain trips **crashes the detail panel** — it goes blank. Seen on a trip with no consignment and on one with no GPS." |
| T-107 | Ops lead | "When the telematics gateway went down (10 Jun), the **whole board went blank** — not just the GPS bits. We lost trips we could otherwise still have seen." |
| T-108 | Ops | "On 4 Jun the board **spun forever** and never loaded. One feed was hanging." |
| T-109 | IT / infra | "The board **hits the feeds every few seconds even when the tab is in the background.** The telemetry team flagged the request volume." |
| T-110 | Ops | "A **cancelled** trip still looks live — shows an ETA and a moving truck. Cancelled should read as cancelled, full stop." |
| T-111 | General | "On load there's a **flash of nothing**, and when a feed errors we get an **empty page with no message** — can't tell if it's loading, empty, or broken." |

## What you'll do

**Part A — Triage.** Work through the incident report. Reproduce what you can (the two
URL switches help). For each symptom, find where in the code it comes from, and decide
what order you'd fix things in. We care more about how you prioritise than about how
long your list is.

**Part B — Make the board tell the truth.** Fix the things you ranked highest. The one
thing we do need: the board's **status, live movement, ETA/late, and "needs attention"
must be trustworthy** — *derived* from the three feeds with the conflicts handled, not
copied from whichever feed was read last. Then build the **"Needs attention"** view
(there's an empty placeholder for it) so an ops person can see at a glance which trips
need a human: late against the promised window, stale or missing GPS, the feeds
disagreeing on status. Keep **data, logic and presentation cleanly separated**, and
write tests for the logic you change.

There's a note in `src/domain/models.ts` about how the feeds are meant to be
reconciled. Read it before you decide how much of this is "real."

**Part C — Decision log and walkthrough.** Fill in `SUBMISSION.md`: your triage, what
you changed and why, what you deliberately *didn't* do, and one taste/architecture call
you made and the trade-off behind it. Then record a short walkthrough of your own
code — about **five minutes, one take, no script**. This is the part that tells us the
most.

## Ground rules

- **Stay in our stack.** Vue 3 + `<script setup>` + TypeScript, Pinia, Zod, Vite,
  statically hosted. Don't swap the state library or rewrite everything from scratch. A
  small, justified dependency is fine.
- **Scope it deliberately.** Aim for about 3–4 hours. If you're going well past that,
  stop and write down what you'd have done next. Knowing where to stop is something we
  look at.
- **About AI.** Use it the way you would on the job — to go faster on things you already
  understand. Don't use it to do your thinking for you. Two of us read every submission,
  and on the follow-up call we'll ask you to extend this code live. Handing in code you
  can't explain is worse than handing in less code that you can. We can tell, and it's
  an automatic no.

## What to submit

See `Candidate-Brief.md` for the submission details. In short: one **private** Google
Drive link shared to `hemanth@lobb.in` (not public, not GitHub), containing your code
(minus `node_modules`), your filled-in `SUBMISSION.md`, and the five-minute walkthrough.
