# Part C final submission

**Deadline: December 8, 2026, 11:59 PM Central Time. Late days can't be used.**

Form: <https://forms.gle/qUhBDvcpqfmZnPXT9>

## What to enter on the form

| Form item | Value |
|---|---|
| GitHub repository | <https://github.com/Bhoomika2905/moveout-prototype> |
| Hosted project | <https://moveout-prototype.onrender.com> |
| Video (2:38) | <https://drive.google.com/file/d/1H39M4io1716vdaxqas-_BZ9p6GYGPjrJ/view?usp=sharing> |
| Design decisions and heuristic evaluation | <https://github.com/Bhoomika2905/moveout-prototype/blob/main/docs/design-and-evaluation.md>. If the form asks for text, paste its last section, "Short version for the submission form". |
| Team members, NetIDs and roles | The [team table](../README.md#team-contributions-and-division-of-work) in the README |

## Left to do

1. **Team contributions:** each member checks their row in the README's [team table](../README.md#team-contributions-and-division-of-work).
2. **Add `uiucwp` to the repository:** only the owner (Bhoomika2905) can do this, under Settings → Collaborators → Add people. GitHub has no "Reporter" role, so choose Read. On December 7, `uiucwp` was not a collaborator yet.

Render deploys the live site from `main`. After this branch is merged, check the live site with the [hand checks](#before-submitting-check-the-live-app-by-hand) below.

## Requirements audit

Each row is checked against the assignment text. "Evidence" points to the code or document that meets the requirement.

### Project constraints

| Requirement | Met? | Evidence |
|---|---|---|
| Team of 3–5, each person with a specific role | Yes | 4 members, each with a role: design and UX, frontend, backend, AI and authentication with video. See the [team table](../README.md#team-contributions-and-division-of-work). |
| Web application with a frontend | Yes | React app with 9 pages: a landing page, Browse, item page, Sell (new and edit), Messages, My listings, Admin, Log in, Sign up (`client/src/App.jsx`). |
| An API | Yes | REST API with 35 endpoints using GET, POST, PATCH and DELETE on resources (listings, conversations, messages, reports, users). Listed in the [README](../README.md#rest-api). Mounted in `server/src/app.js`. |
| JavaScript backend | Yes | Node.js 22 and Express 5 (`server/src/`). |
| At least one database | Yes | MongoDB Atlas through Mongoose, with 6 collections: users, listings, conversations, messages, photos and reports (`server/src/models/`). |
| User authentication | Yes | Sign-up, log-in, log-out and the current user (`server/src/routes/auth.js`). bcrypt hashes; JWT in an HTTP-only cookie (`server/src/middleware/auth.js`). Rate-limited. Protected routes return 401. Only owners can edit (403). Admin-only routes return 404 to others. Pages that need an account send you to log in and back (`RequireUser` in `client/src/App.jsx`). |
| Heuristic evaluation with at least one revision | Yes | The Part B prototype was checked against Nielsen's ten heuristics, and 9 problems were revised in the final app (H1–H9). A second pass on the final app found 4 more (F1–F4), and a final review found 5 (F5–F9). All 9 are fixed and tested. 6 minor issues remain open, each with a planned fix. See [design-and-evaluation.md](design-and-evaluation.md#heuristic-evaluation). |
| Strong focus on design: UX, UI, responsiveness | Yes | See [design decisions](design-and-evaluation.md#design-decisions). A landing page with live listings and a working price check. Layout breakpoints at 1180, 900, 700 and 560 px, a phone menu, a one-pane chat on phones, dark mode, visible focus, a skip link, keyboard-operable dialogs and photo framing, and reduced-motion support (`client/src/styles.css`, `client/src/app.css`). |

### Part C deliverables

| Deliverable | Met? | Evidence |
|---|---|---|
| Link to GitHub repo, with `uiucwp` added | Partly | The repository is public. The owner still needs to add `uiucwp` (see [Left to do](#left-to-do)). |
| Link to hosted project | Yes | <https://moveout-prototype.onrender.com>: one Render service serves the API and the React app. |
| Video about the app's purpose, design and functionality | Yes | [Demo video](https://drive.google.com/file/d/1H39M4io1716vdaxqas-_BZ9p6GYGPjrJ/view?usp=sharing), 2:38. Anyone with the link can watch it. |
| Explanation of design decisions and heuristic evaluation | Yes | [design-and-evaluation.md](design-and-evaluation.md) |

### Video requirements

| Requirement | Met? | Where in the video |
|---|---|---|
| At most 3 minutes | Yes | 2:38 |
| Shows the design and functionality | Yes | From 0:18 to 1:51 the video shows the real app, recorded on a desktop and a phone. The evaluation scene puts Part B screens next to the final app. |
| Demonstrates important user flows | Yes | Sign-up with the `.edu` check (0:18). Selling with the AI helper: suggestions, accept, edit one field, price range, publish (0:37). Searching and filtering on a phone, then messaging the seller (1:09). Unread badge, "Seen", a scam warning, and Mark sold with Undo (1:28). |
| Voice-over tells a concrete story: target users, problem, solution | Yes | Maya is moving out during finals with a room full of things. Dev just moved in with no car and a tight budget (0:00). The rest of the video follows them through MoveOut. |
| Motivation behind design decisions, including heuristic evaluation | Yes | "The AI suggests. Maya decides." and a price range that explains its math (0:37). What the evaluation changed: nine problems found, Edit added, AI made optional, the phone header cut from 38% of the screen to 16%, and four more fixed in a second pass (1:51). |
| Accessibility | Yes | Captions are burned in. The narration text is in [demo-script.md](demo-script.md). |

### Grading categories

| Category | Weight | Where it is covered |
|---|---|---|
| Proposal and prototypes | 10% | Submitted in Parts A and B. The Part B prototype is preserved in git history (commit `61b1b63`, `prototype/moveout-prototype.html`). |
| Video | 15% | [Demo video](https://drive.google.com/file/d/1H39M4io1716vdaxqas-_BZ9p6GYGPjrJ/view?usp=sharing) (2:38) and its [script](demo-script.md) |
| Design: UX, UI, responsiveness, heuristic evaluation | 35% | [design-and-evaluation.md](design-and-evaluation.md) and the live app |
| Frontend implementation | 15% | `client/` |
| Backend implementation | 15% | `server/` |
| User authentication | 10% | `server/src/routes/auth.js`, `server/src/middleware/auth.js`, `client/src/pages/Auth.jsx` |

## Verification

### December 7, 2026: final checks on this branch

- `npm test --prefix server`: 21 checks pass. They cover hidden-listing access, new-inquiry rules, existing chats, AI drafts on hidden listings and the 500-message window. They use a stand-in data layer, so no database is needed.
- `npm test --prefix client`: 2 checks pass.
- `npm run build`: the client builds without errors.
- 27 browser checks pass, with no page errors. They ran on the production build, served locally with test accounts and a throwaway database, so no live data was touched:
  - **F5:** after three reports, a buyer's direct link and a logged-out visitor get "no longer available". The seller and an admin can still open the listing. The existing chat keeps its history, pauses messaging and hides the message box. The API refuses new messages and inquiries (409). After the admin dismisses the reports, the listing and chat work again. An expired listing says new inquiries are closed and refuses them (409), and an existing chat can continue.
  - **F6:** with **Saved items only** on, unsaving a card removes it and changes the count at once. A saved item that sells shows the sold notice.
  - **F7:** when Messages, a chat or My listings fails to load, the page shows the error and **Try again**, and a retry loads the content and clears the error. A failed background refresh keeps the loaded list on screen.
  - **F8:** a 526-message chat shows the newest 500 in order, opens at the newest with the notice, and scrolls to a new message.
  - **F9:** `/sell` → **Create an account** → **Log in** keeps `?next=%2Fsell`, and logging in opens Sell.
  - The landing page loads.
- **Found and fixed during these checks:** opening an item page directly while logged in could show a blank page. The cause was the request cancelling added with F5. It never reached the live site. `client/src/api.js` now keeps a cancelled request cancelled, and `npm test --prefix client` covers it.
- **Live site, with requests that create no data:** `GET /api/health` returns `{"ok":true}`, `GET /api/auth/me` while logged out returns `user: null`, and `GET /api/conversations` while logged out returns 401.
- **Video link:** opens for anyone with the link, checked while logged out.
- **Repository:** no keys or passwords appear anywhere in the git history. The only environment file ever committed is `server/.env.example`.

### December 4–5, 2026: earlier checks

- This branch's client was served locally, reading live data with GET requests only, and tested in a browser:
  - The landing page loads the newest listings and a live price range. It has no sideways scrolling at 390, 700, 1024 and 1280 px. The phone menu reports `aria-expanded` and closes with Escape, a link or an outside click. Section links land below the sticky header. The skip link moves focus to the main content.
  - Every piece of text on the landing, Browse, item, Log in and Sign up pages meets WCAG AA contrast in light and dark mode (F4).
  - With reduced motion turned on, the landing page shows its finished illustrations and nothing moves.
  - The landing page's search opens `/browse?q=desks` (19 results). Old `/?q=desks` links redirect there. The 404 page links to `/browse`.
  - "Back to results" returns to `/browse?q=desk` with the same 19 results (F1).
  - Cards are announced with their status, for example "…, $20, Pending" (F2).
  - Every Sell-form error is linked to its field (F3).
  - Sign-up with a gmail.com address says "Use your student email address ending in .edu." The client's and server's `.edu` rules agree on 9 test addresses.
- On December 5, a session with real accounts and real Gemini responses covered photo upload and publishing, accepting and editing AI suggestions, AI reply drafts, Pending and Sold, a report with blocking, unblocking, scam warnings and the phone chat at 390 × 844.
- The live app was checked with requests that create no data:

| Request | Expected | Result |
|---|---|---|
| `GET /api/health` | 200 | `{"ok":true}` |
| `GET /api/auth/me` while logged out | `user: null` | Pass |
| `POST /api/listings` while logged out | 401 | Pass |
| `GET /api/conversations` while logged out | 401 | Pass |
| `GET /api/admin/summary` while logged out | 404 (admin API not advertised) | Pass |
| `POST /api/auth/signup` with a gmail.com address and a short password | 400, with a message for each field | Pass |
| `POST /api/auth/login` with a wrong password | 401, without saying whether the email exists | Pass |
| `POST /api/listings` with `Origin: https://evil.example` | 403 cross-site request blocked | Pass |
| `GET /api/listings/123` (bad id) | 404 | Pass |
| `GET /api/listings/price-suggestion?cat=Desks&cond=Good` | A range built from real comparable listings | `$35–$50` from 12 desks |
| `GET /api/ai/status` | AI on | `{"enabled":true}` |

## Before submitting: check the live app by hand

Use a private window and two accounts with `.edu` emails (for example, two browsers).

1. **Landing page:** open the live address. Check that the newest listings and the price check load, try the menu at phone width, then press **Browse listings**.
2. **Accounts:** sign up with a non-`.edu` email and confirm the error appears under the email field. Sign up with a `.edu` email. Log out, then log back in.
3. **Browse:** search "desk", set the maximum price to $50, add a condition filter, then remove filters using the chips. Save an item and open its page. Turn on **Saved items only** and unsave it; the card and the count should update at once.
4. **Sell:** add a photo, drag to frame it, then press **Fill in with AI**. Use the suggestions, edit one field, and use the suggested price. Publish, then refresh and find the listing in Browse. If the AI says it isn't available, the `GEMINI_API_KEY` set on Render needs a working key.
5. **Messages:** from the second account, message the seller. In the first account, check the unread badge. Look at the AI draft, choose **Edit first**, then send. Confirm the buyer sees the reply and the "Seen" receipt.
6. **My listings:** mark the item Pending, then Sold, then use Undo. Confirm a sold item leaves Browse, and that the buyer's saved list shows the sold notice.
7. **Safety and admin:** report a listing and block its seller from a chat. With an account listed in `ADMIN_EMAILS`, open **Admin**, then remove the listing and restore it.
8. **Layout and keyboard:** check a phone width (menu button, filters, one-pane chat) and dark mode. Tab through Sell, using the arrow keys on the photo framer, and press Escape to close a dialog.

The F5, F7 and F8 cases need three reporters, forced network failures or 500+ messages. They were checked on a local copy on December 7 (see [Verification](#verification)), so they don't need repeating on the live site.

Delete the test listings afterwards. The live site also has an older "Test lamp" listing that should be removed before grading.
