# Simply Dry Patch List

## Open for later versions

- Real voice capture on iOS Safari depends on browser support; typed input and sample chips always work.
- Engine and airframe reserve escrow balance ($486,000) and the $1,150/hr reserve allocation inside the occupied-hour rate are illustrative demo figures.
- Peak Eid RUH to GVA occupied hours (11.6) are an illustrative estimate.

## Fixed during v1.0.0 QA

- Assigned-tail pill wrapped onto two lines because its "tail" class clashed with the fleet-board tail row grid. Renamed the pill class.
- Command Bar text input was 29px tall. Raised to a 44px touch target.
- "$0 Ferry / Repositioning" wrapped awkwardly in the quote box. Moved it to a single-line green badge.
- App icon swoosh was clipped on the right edge. Rescaled it inside the icon.

## Fixed before v1.0.0 publish

- Demo It For Me Auto-Play ran too fast for a first-time viewer. Default 1x pacing slowed, and speed choices are now 0.75x, 1x, and 1.25x.

## Fixed during v1.1.0 QA

- Header chip truncated longer tail statuses (for example "A6-WR3 · Locked · Dis..."). The chip now shows the aircraft and role only, and the live tail status stays on the chip dot and in the drop panel.
- Tour typing scrolled the prompt sideways, cutting the start of the request mid-word. The prompt box now wraps onto a second line so the full typed request stays visible.

## Hosting notes for v1.1.1

- https://legion-air.com/ and https://www.legion-air.com/ returned Cloudflare error 525 (origin SSL handshake failed) before this release; plain HTTP serves the GoDaddy parked-domain lander. The Simply Dry Worker answers at the edge and does not depend on the origin, but the root website over HTTPS needs a separate fix.
- If an installed home-screen copy was added from GitHub Pages, it stays tied to that address. Add the Legion Air address to the home screen again after GitHub is made private.
