# Simply Dry Status

- **Current version:** v1.1.1
- **State:** Published
- **Live URL:** https://legion-air.com/simply-dry/ (Cloudflare Worker `simply-dry`)
- **Previous host:** https://albucur.github.io/simply-dry/ (GitHub Pages, unchanged by this release)
- **Repository:** https://github.com/albucur/simply-dry
- **Visual direction:** Earth2Earth / Wadi Rum

## v1.1.1 scope

| Area | Status |
| --- | --- |
| Dedicated Cloudflare Worker `simply-dry` serving the app at legion-air.com/simply-dry/ | Done |
| Path routes only: legion-air.com/simply-dry and legion-air.com/simply-dry/* (plus www redirect to apex) | Done |
| /simply-dry redirects 301 to /simply-dry/ | Done |
| Self-contained Worker with embedded public files, no KV reads or writes | Done |
| Only public app files served; docs, .git, and Worker source return 404 | Done |
| Manifest start_url / scope and service worker scope resolve under /simply-dry/ | Done |
| PWA service worker cache `simply-dry-v1.1.1` | Done |

## v1.1.0 scope

| Area | Status |
| --- | --- |
| Share Owner Command Bar, 3 chips, Mission Brief, Peak Guarantee, statement | Done |
| Confirm & Lock Tail syncs Dispatch, EA, CFO, and deducts hours | Done |
| Dispatch 6-tail board, readiness checks, progression, AOG recovery | Done |
| Family Office / EA manifest, passport catch, handoff, Copy Trip Sheet | Done |
| Program CFO reserves, occupied ratio, billing table, CSV export | Done |
| Demo Controls drawer | Done |
| Demo It For Me tour, Auto-Play and Click-to-Advance, speeds 0.75x / 1x / 1.25x | Done |
| Razor-thin single-line tap-to-drop header (Call Ops, Tour, Demo, tail status, role switcher) | Done |
| Slim top-docked tour narrator (Pause, Next, Stop, Voice, speed) and compact top toasts | Done |
| Visible word-by-word prompt typing with scroll-into-view, amber spotlight, wrapping, and hold before send | Done |
| Optional Voice narration toggle synced to tour speed | Done |
| PWA service worker cache `simply-dry-v1.1.0` | Superseded by v1.1.1 |
| GitHub Pages publish | Published |

## QA gate

- v1.1.1: automated Playwright suite plus Cloudflare hosting checks, 167 of 167 passed locally (wrangler dev) and 167 of 167 against https://legion-air.com/simply-dry/. The only console message was the browser's expected network error during the deliberate offline reload test. Live iPhone contact sheet reviewed across all four roles.

- Automated Playwright suite: 147 of 147 checks passed locally and against the live site, including the tap-to-drop header, top narrator, Voice toggle, word-by-word typing, compact toasts, and the 0.75x / 1x / 1.25x speed controls.
- Zero em dashes across all files.
- Visual QA contact sheet reviewed: 6 iPhone 390 × 844 screens.
