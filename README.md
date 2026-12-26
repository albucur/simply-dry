# Simply Dry by Wadi Rum Charters

Simply Dry is the Wadi Rum Charters fractional aviation owner and fleet ops demo app. A 1/8th share owner says or types a request in plain English, and Simply Dry turns it into a Mission & Interchange Brief, a Peak-Day Recovery Guarantee, or an Open-Ledger statement. Dispatch, the Family Office EA, and the Program CFO all share one live state.

Live demo: https://albucur.github.io/simply-dry/

## Version

v1.0.0 · Earth2Earth / Wadi Rum palette · iPhone-first installable PWA · zero dependencies.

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
- **Demo It For Me:** self-driving tour in Auto-Play (Pause / Resume, with a Speed row offering 0.75x, 1x default, and 1.25x) or Click-to-Advance, with a narrator bar above the bottom nav, amber spotlight ring, and character-by-character typing across the 6-beat, 4-role loop including the AOG interchange swap. Any tap outside the narrator bar pauses Auto-Play. The default 1x pace is deliberately relaxed: about 50 ms per typed character and about 4 seconds on each key card before advancing, so a first-time viewer can read every caption.
- **Demo Controls:** Demo It For Me modes, Inject Eid Peak-Day Surge, Trigger AOG on Active Tail, Deploy Capped Supplemental Lift (−$65k Recovery Reserve), and Reset Demo.

All roles share one reactive state stored in the browser's localStorage.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App shell, top bar, view, narrator bar, role tab bar, overlays |
| `styles.css` | Earth2Earth design system and iPhone-first layout |
| `app.js` | State store, prompt parser, four role views, demo controls, Demo It For Me tour |
| `manifest.json` | PWA manifest |
| `sw.js` | Service worker, cache `simply-dry-v1.0.0` |
| `icon.svg` | App icon with the Simply Dry swoosh |
| `STATUS.md`, `CHANGES.md`, `PATCH-LIST.md` | Living release docs |

No build step and no dependencies. Serve the folder over HTTP to run it locally.

## Design

Earth2Earth palette: canvas #00162C, cards #002A45, secondary surfaces #0B3A5A / #175A85, amber #E37F30, ember #C85A17, ice #ECF6FE, warm mist #F8F2E8, muted #93B4CE, green #0A8A4B / #22C55E, alert #E05252. Palatino Linotype for the wordmark and headlines, Inter or the system sans for controls and numbers.

Demo data is illustrative and stays on the device.

Privileged and Confidential · Property of Legion Air LLC
