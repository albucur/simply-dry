# Simply Dry by Wadi Rum Charters

Simply Dry is the Wadi Rum Charters fractional aviation owner and fleet ops demo app. A 1/8th share owner says or types a request in plain English, and Simply Dry turns it into a Mission & Interchange Brief, a Peak-Day Recovery Guarantee, or an Open-Ledger statement. Dispatch, the Family Office EA, and the Program CFO all share one live state.

Live demo: https://legion-air.com/simply-dry/ (Cloudflare Worker `simply-dry`)

Previous host: https://albucur.github.io/simply-dry/ (GitHub Pages)

## Version

v1.1.1 · Earth2Earth / Wadi Rum palette · iPhone-first installable PWA · zero dependencies.

## Program facts used in the demo

- 6 Bombardier Challenger 650s, A6-WR1 to A6-WR6.
- GCC hubs DWC, AUH, MCT, RUH, plus Europe FAB and GVA.
- 1/8th Share = 100 occupied hrs/yr: $2.625M buy-in, $32,000/mo management fee, $5,875/hr occupied variable rate, $0 ferry / repositioning billed to the owner.
- 3.5 pilots per tail, 21 pilots across 6 tails.
- $1.5M ring-fenced OpCo Recovery Reserve. Capped supplemental lift draws $65,000.

## The four roles

- **Share Owner (1/8th Share · 100 hrs/yr):** KPI strip (64.5 / 100.0 hrs remaining, call-out window 10 hrs Standard / 24 hrs Peak), live assigned-tail pill synced with Dispatch, natural-language Command Bar with voice mic and 3 sample prompt chips.
  - "Book Dubai DWC to London Farnborough Thursday 0800, 6 pax, return Sunday" returns the Mission & Interchange Brief: winter westbound range check (7.2 + 6.4 = 13.6 occupied hrs), Farnborough slot vs. Luton 2026 summer night-curfew note, quote 13.6 × $5,875 = $79,900 with $0 Ferry / Repositioning, and Confirm & Lock Tail.
  - "Peak Eid departure Riyadh to Geneva tomorrow 1000, 8 pax" returns the Peak-Day Call-Out & Recovery Guarantee with Confirm Peak Request.
  - "Show my Open-Ledger statement and reserve balance" returns the inline summary with Open Full Statement and Export .csv.
  - Trip Concierge toggles (Dry / Halal VIP Catering, Ramp-Side Maybach Transfer, Wi-Fi Ka-Band High-Speed) and the Owner's Open-Ledger Statement with Export Statement CSV.
- **Dispatch / Fleet Ops (the 7 Organs Control Room):** live 6-tail fleet board, incoming owner bookings with four readiness checks, Confirm Tail & Dispatch, Scheduled → Preflight → Airborne → Landed progression, and AOG / Peak-Day Recovery (Trigger AOG, Execute Fleet Interchange Swap to A6-WR5 in 90 mins at $0 extra, Deploy Capped Supplemental Lift).
- **Family Office / EA:** synced trip card, 6-pax manifest with the UK ETA / passport expiry catch on Passenger 4, FBO and ground-car handoff, Halal VIP catering status, and Copy Trip Sheet.
- **Program CFO / Open-Ledger Audit:** Engine & Airframe Reserve Escrow (100% Ring-Fenced), live OpCo Recovery Reserve, Fleet Occupied Ratio (72% occupied vs. 28% repositioning absorbed by OpCo), Owner YTD Monthly Billing table, and Export Open-Ledger CSV.
- **Tap-to-drop header:** a razor-thin single-line top bar (Simply Dry logo plus a compact aircraft and role chip, for example "A6-WR3 · Owner"). Tapping the bar or chip drops down Call Ops, Tour, Demo, the active tail status, and the role switcher, then tucks back out of the way on a second tap, an outside tap, or a selection.
- **Demo It For Me:** self-driving tour in Auto-Play (Pause / Resume, with a Speed row offering 0.75x, 1x default, and 1.25x) or Click-to-Advance, with a slim narrator bar docked at the top while the tour runs (Resume / Pause, Next, Stop, Voice, and speed), amber spotlight ring, and word-by-word typing across the 6-beat, 4-role loop including the AOG interchange swap. The prompt box scrolls into view, is highlighted in amber, and wraps onto a second line so the whole typed request stays visible, then holds briefly before it sends. Any tap outside the narrator bar pauses Auto-Play. The default 1x pace is deliberately relaxed: about 50 ms per typed character and about 4 seconds on each key card before advancing, so a first-time viewer can read every caption.
- **Voice narration (optional):** the Voice button in the tour bar speaks the dictated prompt and each tour caption using the browser's speech synthesis, at the selected speed. It starts Muted, and turning it on from a tap unlocks audio on iPhone Safari.
- **Toasts:** compact single-line confirmations docked at the top below the slim header, clear of the action buttons.
- **Demo Controls:** Demo It For Me modes, Inject Eid Peak-Day Surge, Trigger AOG on Active Tail, Deploy Capped Supplemental Lift (−$65k Recovery Reserve), and Reset Demo.

All roles share one reactive state stored in the browser's localStorage.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App shell, slim tap-to-drop top bar, view, top narrator bar, role tab bar, overlays |
| `styles.css` | Earth2Earth design system and iPhone-first layout |
| `app.js` | State store, prompt parser, four role views, demo controls, Demo It For Me tour |
| `manifest.json` | PWA manifest |
| `sw.js` | Service worker, cache `simply-dry-v1.1.1` |
| `icon.svg` | App icon with the Simply Dry swoosh |
| `STATUS.md`, `CHANGES.md`, `PATCH-LIST.md` | Living release docs |

No build step and no dependencies. Serve the folder over HTTP to run it locally.

## Cloudflare hosting

The Cloudflare copy is built outside this repository in `/workspace/simply-dry-cf/`. `build-worker.mjs` embeds the six public app files into a self-contained `worker.js`, which is deployed as the Worker `simply-dry` on routes `legion-air.com/simply-dry`, `legion-air.com/simply-dry/*`, `www.legion-air.com/simply-dry`, and `www.legion-air.com/simply-dry/*`, plus `legion-air.com/simply-dry*` and `www.legion-air.com/simply-dry*` so that `/simply-dry?query` also reaches the Worker (Cloudflare does not match a query string on an exact route). The Worker itself answers 404 for any path outside `/simply-dry` and `/simply-dry/`. DNS, SSL, email routing, the root website, and other Workers are not touched. To release an update, copy the public files into `public/`, run `node build-worker.mjs`, and redeploy the Worker.

## Design

Earth2Earth palette: canvas #00162C, cards #002A45, secondary surfaces #0B3A5A / #175A85, amber #E37F30, ember #C85A17, ice #ECF6FE, warm mist #F8F2E8, muted #93B4CE, green #0A8A4B / #22C55E, alert #E05252. Palatino Linotype for the wordmark and headlines, Inter or the system sans for controls and numbers.

Demo data is illustrative and stays on the device.

Privileged and Confidential · Property of Legion Air LLC
