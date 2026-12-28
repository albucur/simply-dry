# Simply Dry Changes

## v1.1.1

- Republished the demo on Cloudflare at https://legion-air.com/simply-dry/ so it stays available when the GitHub repository is made private.
- New dedicated Worker `simply-dry` with path-specific routes legion-air.com/simply-dry and legion-air.com/simply-dry/*, plus the same www routes, which redirect to the apex domain.
- /simply-dry redirects (301) to /simply-dry/ so relative asset, manifest, and service worker paths resolve correctly.
- The Worker embeds only the six public app files (index.html, styles.css, app.js, manifest.json, sw.js, icon.svg). It uses no KV, no storage, and no origin fetch, and returns 404 for docs, .git, and any other path.
- HTML, sw.js, and manifest.json are sent with Cache-Control: no-cache so new releases reach installed phones promptly.
- No app behavior changes. Version strings and the service worker cache move to v1.1.1 (`simply-dry-v1.1.1`).

## v1.1.0

- Razor-thin single-line top bar replaces the permanent two-row header: Simply Dry logo plus a compact aircraft and role chip. Tapping it drops down Call Ops, Tour, Demo, the active tail status, and the role switcher, then tucks back out of the way.
- Tour narrator moved into a slim bar docked at the top while the tour runs, with Pause / Resume, Next, Stop, the Voice toggle, and the 0.75x / 1x / 1.25x speed row.
- Toasts are compact single-line pills docked at the top below the slim header, so they never cover action buttons.
- Tour typing is now word by word: the prompt box scrolls into view, gets the amber spotlight, types visibly, wraps onto a second line so the whole request stays readable, and holds briefly before sending.
- Optional Voice narration: the Voice button speaks the dictated prompt and tour captions with speech synthesis at the selected speed, starting Muted and unlocking audio from the tap on iPhone Safari.
- Prompt box is now a wrapping field, so long requests stay fully visible while typing or editing.
- Service worker cache `simply-dry-v1.1.0`.

## v1.0.0

- Tour pacing polish before publish: default 1x Auto-Play slowed so captions and cards are easy to read (typing about 50 ms per character, about 4 seconds dwell on key cards). The single 1x / 1.5x toggle is replaced by a Speed row with 0.75x, 1x (default), and 1.25x. 0.75x lengthens every delay (delay / 0.75) and 1.25x shortens it slightly (delay / 1.25).

- First release of Simply Dry by Wadi Rum Charters in the Earth2Earth palette.
- iPhone-first installable PWA with safe-area insets and 44px touch targets; centered 430px phone frame on desktop and iPad.
- Four reactive roles on one localStorage state: Share Owner, Dispatch / Fleet Ops, Family Office / EA, and Program CFO, switched from the bottom tab bar or the top role pill.
- Share Owner Command Bar with voice mic and three sample chips: London Farnborough mission brief, Peak Eid Riyadh to Geneva guarantee, and Open-Ledger statement summary.
- Confirm & Lock Tail deducts 13.6 occupied hours (64.5 to 50.9 remaining) and posts the booking live to Dispatch, EA, and CFO.
- Trip Concierge toggles and Owner's Open-Ledger Statement with real CSV download.
- Dispatch 6-tail fleet board, four readiness checks, Confirm Tail & Dispatch, flight progression synced to the Owner pill and EA, AOG trigger, fleet interchange swap to A6-WR5, and capped supplemental lift drawing $65,000 from the OpCo Recovery Reserve.
- EA manifest with Passenger 4 passport catch, FBO and Maybach handoff, and Copy Trip Sheet with confirmation toast.
- CFO ring-fenced escrow, live recovery reserve, occupied ratio, billing table, and Open-Ledger CSV download.
- Demo Controls drawer and Demo It For Me tour with Auto-Play, Click-to-Advance, speed, pause, spotlight, and typing.
