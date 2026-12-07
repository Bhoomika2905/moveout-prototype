# MoveOut

MoveOut is a campus marketplace for UIUC students. Students who are moving out can list belongings quickly. Other students can find affordable items to pick up near campus.

**Live app:** <https://moveout-prototype.onrender.com>

**Demo video (2:38):** <https://drive.google.com/file/d/1H39M4io1716vdaxqas-_BZ9p6GYGPjrJ/view?usp=sharing>

CS 409 final project by Team Stackers.

- [Design decisions and heuristic evaluation](docs/design-and-evaluation.md)
- [Final-submission checklist and requirements audit](docs/final-submission.md)

## Team contributions and division of work

Team Stackers distributed responsibilities according to the roles defined in the MoveOut CS 409 Project Proposal:

| Team member | NetID | Role and responsibilities |
|---|---|---|
| Bhoomika Narasimhulu | `Bhoomik2` | **Design / UX lead:** Figma prototype, heuristic evaluation and visual design. |
| Saanvi Karibasappa Bankapur | `saanvib3` | **Frontend developer:** React pages and responsive layout. |
| Euna Park | `eunwhap2` | **Backend developer:** REST API and database schema. |
| Manojkumar Mohankumar | `mm240` | **AI and authentication integration; video coordinator:** AI integration, authentication integration and demo video coordination. |

## What you can do

- **Start on the landing page** (`/`). It explains MoveOut and shows the newest listings and a working price check. The app itself starts at Browse (`/browse`).
- **Sign up and log in** with a school email address that ends in `.edu`. Most pages work without an account. You need one to post, save items or send messages.
- **Browse and search** (`/browse`). Results update as you type. Filter by category, maximum price, condition and pickup distance. Sort by newest, price or distance. Sold, expired, hidden and removed listings are left out.
- **Sell an item.** Add a photo and frame it, then fill in the details yourself or press **Fill in with AI**. Google Gemini suggests a title, description, category and condition. You choose whether to use them, and every field stays editable. A suggested price range comes from similar listings on MoveOut. Nothing is posted until you press **Publish listing**.
- **Message the seller.** Each buyer has a real two-person chat with the seller, with unread badges and "Seen" receipts. Sellers can ask Gemini to draft a reply. The draft is never sent until the seller presses Send.
- **Manage your listings.** Mark items Available, Pending or Sold, with Undo. You can also edit or delete listings, and see which buyers are waiting for a reply. A listing hides itself after the seller's move-out date.
- **Stay safe.** You can report a listing, user or message, and you can block a user. A listing with 3 or more reports is hidden until an admin reviews it. A warning appears on messages that mention payment apps, codes or outside links. New accounts have a daily message limit.
- **Admin page** (`/admin`, for accounts listed in `ADMIN_EMAILS`). Admins work through a report queue where they can remove, dismiss or restore listings. They can also search a table of every listing.

## How it is built

| Part | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite (`client/`). Motion animates the landing page only. |
| Backend | Node.js 22, Express 5 REST API (`server/`) |
| Database | MongoDB through Mongoose, hosted on MongoDB Atlas |
| Authentication | bcrypt password hashes; signed JWT in an HTTP-only, SameSite=Lax cookie (2-hour session, renewed while active) |
| AI | Google Gemini (`@google/genai`), optional: the app works by hand without a key |
| Hosting | Render: one web service serves the API and the built React app |

### Security measures

- Passwords are hashed with bcrypt (cost 12). A failed login takes the same time whether or not the email exists.
- Sign-up and log-in are rate-limited to 30 attempts per 15 minutes.
- The session cookie is HTTP-only. It is marked `Secure` in production, and it renews while you are active.
- Every write checks that the request came from the app's own site. Helmet sets the security headers.
- Only a listing's seller can edit or delete it, and only the two people in a chat can read it. Admin routes answer 404 to everyone else.
- The server validates every input. Uploaded files are checked by their first bytes, not just by the type the browser reports.

### Data model (MongoDB collections)

| Collection | Holds |
|---|---|
| `users` | name, email, password hash, saved listings, blocked users |
| `listings` | title, description, category, condition, price, pickup area, move-out date, status, photo and its framing, report count |
| `conversations` | one per buyer per listing: buyer, seller, last message, read times |
| `messages` | the text of each message, its sender, and whether it started from an AI draft |
| `photos` | listing photos (binary), so they survive redeploys on hosts that wipe their disk |
| `reports` | reporter, what was reported, reason, and the admin's decision |

### REST API

All routes are under `/api` and return JSON. "Login" means the route needs a session cookie.

| Method and path | Purpose | Access |
|---|---|---|
| `POST /auth/signup` · `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` | Create an account, log in, log out, current user | Public |
| `GET /listings` | Search and filter (`q`, `cat`, `max`, `conds`, `dist`, `pending`, `saved`, `sort`) | Public |
| `GET /listings/:id` | One listing | Public |
| `GET /listings/price-suggestion?cat=&cond=` | Suggested price range from similar listings | Public |
| `POST /listings` | Create a listing | Login |
| `PATCH /listings/:id` · `DELETE /listings/:id` | Edit or change status · delete (soft) | Seller only |
| `GET /listings/mine` | The seller's listings with chat counts | Login |
| `POST /listings/:id/save` | Save or unsave | Login |
| `GET /listings/saved-sold` · `POST /listings/saved-sold/seen` | Saved items that sold since last visit | Login |
| `GET /conversations` · `GET /conversations/unread-count` | Inbox and unread badge | Login |
| `POST /conversations` | Buyer's first message about a listing | Login |
| `GET /conversations/:id` · `POST /conversations/:id/messages` | Read a chat · send a message | Chat members only |
| `POST /uploads` · `GET /uploads/:name` (outside `/api`) | Upload a listing photo · serve it | Login · Public |
| `GET /ai/status` · `POST /ai/listing-from-photo` · `POST /ai/draft-reply` | AI on or off · listing suggestions · reply draft | Public · Login · Seller only |
| `POST /reports` · `POST /users/:id/block` · `DELETE /users/:id/block` | Report · block · unblock | Login |
| `GET /admin/summary` · `GET /admin/reports` · `GET /admin/listings` · `GET /admin/listings/:id/reports` | Admin dashboards | Admin only |
| `POST /admin/listings/:id/remove` · `POST /admin/listings/:id/restore` · `POST /admin/reports/dismiss` | Moderation actions | Admin only |
| `GET /health` | Health check | Public |

## Run it locally

You need Node.js 22.12 or newer, and MongoDB running locally (or a MongoDB Atlas connection string).

1. Install dependencies: `npm run install:all`
2. Copy `server/.env.example` to `server/.env`. Set `JWT_SECRET`. To turn on AI, also set `GEMINI_API_KEY` (free from <https://aistudio.google.com/apikey>). `server/.env` is gitignored; never commit it.
3. Add sample data (about 85 listings from 12 sample sellers): `npm run seed`. Sample sellers can't log in, so use two accounts you create to try messaging.
4. In one terminal: `npm run dev:server` (API on <http://localhost:4000>)
5. In another terminal: `npm run dev:client`, then open <http://localhost:5173>

**Admin page.** Put the emails of existing accounts in `ADMIN_EMAILS` in `server/.env` (comma-separated), restart the server and log in. An **Admin** link appears.

**Production-style run.** Run `npm run build`, then `npm start`. The API serves the built React app on port 4000.

## Regression checks

- `npm test --prefix server` runs the API regression suite. It uses a stand-in data layer, so it needs neither MongoDB nor Gemini. It checks hidden and expired listing access, messaging rules and recent-message ordering.
- `npm test --prefix client` checks the client's request helper.
- The browser checks from December 7 and a list of checks to do by hand are in [the submission checklist](docs/final-submission.md#verification).

## Deploying (Render)

- Build command: `npm run render-build`
- Start command: `npm start`
- Environment variables: `NODE_ENV=production`, `MONGODB_URI` (Atlas), `JWT_SECRET`, `GEMINI_API_KEY`, and optionally `ADMIN_EMAILS`.
- To copy local data to Atlas once, set `ATLAS_URI` in `server/.env` and run `npm run copy-to-atlas --prefix server`.

The old GitHub Pages address (<https://bhoomika2905.github.io/moveout-prototype/>) now forwards to the live app, because GitHub Pages can only host static files.

## Repository layout

```
client/          React app (pages/, ui.jsx, api.js, styles; test/)
server/src/      Express app: routes/, models/, middleware/, lib/ (AI, pricing, constants)
server/src/seed.js, copy-db.js, import-disk-photos.js   one-off scripts
docs/            design decisions, heuristic evaluation, submission checklist
index.html       forwards the GitHub Pages address to the live app
```
