# MoveOut — CS 409 Part C Final Demo

MoveOut is a campus-focused marketplace concept for UIUC students selling belongings before moving out and students looking for affordable nearby items. This repository carries the team's Part B prototype forward into a browser-based final demo.

**Live app:** <https://move-out-final-submission.replit.app> (public Replit deployment). The GitHub Pages address below updates to this version only after this branch is merged into the Pages branch and Pages finishes rebuilding.

## Key flows

1. **Sell:** create a manual listing with a local photo or start from a scripted sample; review and edit details, set a price and pickup area, then publish.
2. **Discover:** search and filter by price, condition and pickup distance; inspect item details and save listings.
3. **Communicate:** review, edit, discard or send a scripted reply and update item availability.

## Demo scope

This is a single-browser academic demo, not a live marketplace. Listings, saved items, messages and drafts stay in the current browser and site origin. Suggestions and replies are scripted, not live AI. Messages are not delivered to another person; sample profiles are fictional and not identity-verified. There is no authentication, payment, cross-device sync or live moderation.

## Run locally

The application is a standalone HTML file. Serve this directory with any static web server, for example:

    python3 -m http.server 8000

Then open <http://localhost:8000>. Running sh build.sh only checks that the standalone page exists; it deliberately does not regenerate it from the archived Part B prototype.

## Submission materials

- [Part C checklist](docs/final-submission.md)
- [Under-three-minute demo script](docs/demo-script.md)
- [Design rationale and heuristic-evaluation worksheet](docs/design-and-evaluation.md)

No peer-evaluation comments were supplied for this pass. The rationale document is a draft and must not be submitted unchanged; add the team's actual evaluation method and evidence if available.

## Repository files

- index.html — standalone Part C demo served by GitHub Pages.
- prototype/moveout-prototype.html — preserved Part B source.
- build.sh — non-destructive check; it prevents an old Part B build from replacing the final page.
- docs/ — final-submission materials.

GitHub Pages address: <https://bhoomika2905.github.io/moveout-prototype/>. It will display this final version after the PR is merged and the Pages deployment completes.
