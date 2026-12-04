# MoveOut — CS 409 Final Project

MoveOut is a campus marketplace for UIUC students selling belongings before moving out. This branch turns the Part C single-page demo into a full-stack app.

## What's in the full-stack app

- **server/** — Node.js + Express REST API with MongoDB (users, listings, conversations, messages, reports).
  - Sign-up is limited to student email addresses ending in .edu.
  - Passwords hashed with bcrypt; sessions are short-lived JWTs in HTTP-only cookies that renew while you're active. Protected routes check that you own the listing or chat.
  - Listing photos are stored in MongoDB (a `photos` collection) and served at `/uploads/<name>`, so they survive restarts on hosts that wipe their disk. Photos from before this change can be copied in once with `npm run import-photos --prefix server`.
  - Live AI with Google Gemini (free tier, `gemini-3.5-flash-lite` by default): after adding a photo, the seller can press **Fill in with AI** to get a suggested title, description, category and condition, then choose **Use these suggestions** (every field stays editable) or dismiss them. Gemini also drafts the seller's reply in a chat. Nothing is published or sent until the user presses the button. If AI is off or fails, everything still works by hand.
  - Suggested price from comparable active and sold listings (median and middle half; widens to any condition when data is sparse; preset range marked "Low confidence" when there's almost none).
  - Reporting (3+ reports hides a listing), blocking, a daily message cap for new accounts, and a scam warning on messages that mention payment apps, codes or outside links.
- **client/** — React (Vite) frontend porting the Part C flows: Browse with filters, item page, Sell (photo → AI → review → publish), Messages with real two-person chat, My listings, plus sign-up and log-in.

## Run it locally

You need Node.js 22+ and MongoDB running locally (or a MongoDB Atlas URI).

1. Install dependencies: `npm run install:all`
2. Copy `server/.env.example` to `server/.env` and fill in `JWT_SECRET` (and `GEMINI_API_KEY` for AI, free from https://aistudio.google.com/apikey). `server/.env` is gitignored; never commit it.
3. Add sample data (about 85 listings from 12 sample sellers): `npm run seed`
4. In one terminal: `npm run dev:server` (API on http://localhost:4000)
5. In another terminal: `npm run dev:client`, then open http://localhost:5173


**Admin page.** Put the emails of admin accounts in `ADMIN_EMAILS` in `server/.env` (comma-separated, for accounts that already exist), restart the server, and log in: an **Admin** link appears. It shows open reports (listings, users and messages) with Remove, Dismiss and Restore, and a searchable table of every listing. Removed listings disappear everywhere and the seller sees the reason on My listings.

For a production-style run, `npm run build` then `npm start`: the API serves the built React app on port 4000.

---

## Part C single-page demo (original)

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
