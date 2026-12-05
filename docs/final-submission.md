# Part C final submission

**Deadline: December 8, 2026, 11:59 PM Central Time. Late days can't be used.**

Form: <https://forms.gle/qUhBDvcpqfmZnPXT9>

## Deliverables

| Deliverable | Value | Status |
|---|---|---|
| GitHub repository (add `uiucwp`) | <https://github.com/Bhoomika2905/moveout-prototype> | Repository is public. Adding `uiucwp`: team to confirm. |
| Hosted project | <https://moveout-prototype.onrender.com> | Live (checked December 4, 2026) |
| Video, 3 minutes or less | — | Team to record |
| Design decisions and heuristic evaluation | [design-and-evaluation.md](design-and-evaluation.md) | Written |
| Team members, NetIDs and roles | — | Team to fill in on the form |

Submit the Render address as the hosted project. The GitHub Pages address forwards to it once this branch is merged into `main`.

## Requirements audit

Each row is checked against the assignment text. "Evidence" points to the code or document that meets the requirement.

### Project constraints

| Requirement | Met? | Evidence |
|---|---|---|
| Team of 3–5, each person with a specific role | Team to confirm | Not recorded in the repository; enter on the form. |
| Web application with a frontend | Yes | React app with 9 pages: a landing page, Browse, item page, Sell (new and edit), Messages, My listings, Admin, Log in, Sign up (`client/src/App.jsx`). |
| An API | Yes | REST API with 35 endpoints using GET, POST, PATCH and DELETE on resources (listings, conversations, messages, reports, users). Listed in the [README](../README.md#rest-api). Mounted in `server/src/app.js`. |
| JavaScript backend | Yes | Node.js 22 and Express 5 (`server/src/`). |
| At least one database | Yes | MongoDB Atlas through Mongoose, with 6 collections: users, listings, conversations, messages, photos and reports (`server/src/models/`). |
| User authentication | Yes | Sign-up, log-in, log-out and the current user (`server/src/routes/auth.js`). bcrypt hashes; JWT in an HTTP-only cookie (`server/src/middleware/auth.js`). Rate-limited. Protected routes return 401. Only owners can edit (403). Admin-only routes return 404 to others. Pages that need an account send you to log in and back (`RequireUser` in `client/src/App.jsx`). |
| Heuristic evaluation with at least one revision | Yes | The Part B prototype was checked against Nielsen's ten heuristics. 9 problems were revised in the final app (H1–H9). Final reviews found 8 more, fixed as F1–F8. F1–F4 have browser checks; F5–F8 have API regression and component-bundling evidence, with browser checks still pending. 6 minor issues remain open, each with a planned fix. See [design-and-evaluation.md](design-and-evaluation.md#heuristic-evaluation). |
| Strong focus on design: UX, UI, responsiveness | Yes | See [design decisions](design-and-evaluation.md#design-decisions). A landing page with live listings and a working price check. Layout breakpoints at 1180, 900, 700 and 560 px, a phone menu, a one-pane chat on phones, dark mode, visible focus, a skip link, keyboard-operable dialogs and photo framing, and reduced-motion support (`client/src/styles.css`, `client/src/app.css`). |

### Part C deliverables

| Deliverable | Met? | Evidence |
|---|---|---|
| Link to GitHub repo, with `uiucwp` added | Partly | Public repository. `uiucwp` access is for the repo owner to add. |
| Link to hosted project | Yes | <https://moveout-prototype.onrender.com> answers `/api/health` with `{"ok":true}`, serves the React app, and has AI switched on. |
| Video, 3 minutes or less: users, problem, flows, design motivation, role of heuristic evaluation | Not yet | Team to record. The evaluation's before-and-after pairs are ready to show. |
| Explanation of design decisions and heuristic evaluation | Yes | [design-and-evaluation.md](design-and-evaluation.md) |

### Grading categories

| Category | Weight | Where it is covered |
|---|---|---|
| Proposal and prototypes | 10% | Submitted in Parts A and B. The Part B prototype is preserved in git history (commit `61b1b63`, `prototype/moveout-prototype.html`). |
| Video | 15% | Not yet recorded |
| Design: UX, UI, responsiveness, heuristic evaluation | 35% | [design-and-evaluation.md](design-and-evaluation.md) and the live app |
| Frontend implementation | 15% | `client/` |
| Backend implementation | 15% | `server/` |
| User authentication | 10% | `server/src/routes/auth.js`, `server/src/middleware/auth.js`, `client/src/pages/Auth.jsx` |

## Checks done on December 4, 2026

- The React client builds with `vite build` without errors. Every server source file passes `node --check`.
- The client's and server's `.edu` email rules agree on 9 test addresses. Before this branch, the sign-up form only accepted `@illinois.edu`.
- This branch's client was served locally, reading live data with GET requests only. All other requests were blocked, so nothing was written. It was tested in a browser:
  - The landing page loads the newest listings and a live price range. It has no sideways scrolling at 390, 700, 1024 and 1280 px. The phone menu reports `aria-expanded` and closes with Escape, a link or an outside click. Section links land below the sticky header. The skip link moves focus to the main content.
  - Every piece of text on the landing, Browse, item, Log in and Sign up pages meets WCAG AA contrast in light and dark mode (F4).
  - With reduced motion turned on, the landing page shows its finished illustrations and nothing moves.
  - The landing page's search opens `/browse?q=desks` (19 results). Old `/?q=desks` links redirect there. The 404 page links to `/browse`.
  - "Back to results" returns to `/browse?q=desk` with the same 19 results (F1).
  - Logged-in navigation was checked with a session faked inside the browser, so nothing reached the server. Log-in goes to `/browse`. The landing page then shows **Open MoveOut**, Sell opens, and **Log out** returns to the landing page.
  - Cards are announced with their status, for example "…, $20, Pending" (F2).
  - Every Sell-form error is linked to its field (F3).
  - Sign-up with a gmail.com address now says "Use your student email address ending in .edu."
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

- The live app was also checked in a browser while logged out. These checks ran on the version deployed before this branch. After merging, `/` shows the landing page, Browse moves to `/browse`, and the `/?q=desks` link below redirects there.

| Check | Result |
|---|---|
| [Browse](https://moveout-prototype.onrender.com/) loads 74 listings, with filters for category, maximum price, condition and pickup distance, and 4 sort orders | Pass |
| Typing "desks" in the header search updates the results without pressing Enter. The address becomes [`/?q=desks`](https://moveout-prototype.onrender.com/?q=desks), with 19 results and a removable "desks" chip. | Pass |
| A listing card opens with the Enter key. The [item page](https://moveout-prototype.onrender.com/item/6b1249c03797032965d0d579) shows what the condition means, the pickup area and its distance, and the move-out date. A logged-out visitor sees "Log in to message". | Pass |
| [`/sell`](https://moveout-prototype.onrender.com/sell) while logged out goes to `/login?next=%2Fsell`, and the sign-up link keeps the return address | Pass |
| [Sign-up](https://moveout-prototype.onrender.com/signup) with a gmail.com address and a short password shows an error under each field, with `aria-invalid` and `aria-describedby` set. No request is sent. | Pass. The live error still says "Use your @illinois.edu email address." This branch changes it to match the server's `.edu` rule. It appears on the live app after merging and redeploying. |
| At 390 px (phone): no sideways scrolling. The menu button opens and closes the navigation (`aria-expanded`) and Escape closes it. The Filters button opens the filter panel. Cards show two per row. | Pass |

Logged-in flows were not tested automatically, to avoid creating data in the live database. Check them by hand with the list below.

## Follow-up regression checks on this branch

- `npm test --prefix server`: 21 passing checks with an isolated data layer, covering hidden/expired listing policies and the newest-message window. No live data is created.
- Changed React pages and shared UI bundle successfully with locally cached React, React Router and esbuild. This validates syntax and imports, not browser behavior or a complete Vite production build.
- The full client install/build remains unverified in this pass: the locked `tslib@2.9.1` package was unavailable locally and its download was blocked. Local HTTP serving was also denied, and browser policy blocked opening local files, so follow-up browser checks remain pending.
- Deployment was excluded from this follow-up. The hosted version still needs to be updated separately.

## Before submitting: check the live app by hand

Use a private window and two accounts with `.edu` emails (for example, two browsers).

1. **Landing page:** open the live address. Check that the newest listings and the price check load, try the menu at phone width, then press **Browse listings**.
2. **Accounts:** sign up with a non-`.edu` email and confirm the error appears under the email field. Sign up with a `.edu` email. Log out, then log back in.
3. **Browse:** search "desk", set the maximum price to $50, add a condition filter, then remove filters using the chips. Save an item and open its page. Enable Saved items only and unsave it; the card and result count should update immediately.
4. **Sell:** add a photo, drag to frame it, then press **Fill in with AI**. Use the suggestions, edit one field, and use the suggested price. Publish, then refresh and find the listing in Browse.
5. **Messages:** from the second account, message the seller. In the first account, check the unread badge. Look at the AI draft, choose **Edit first**, then send. Confirm the buyer sees the reply and the "Seen" receipt.
6. **My listings:** mark the item Pending, then Sold, then use Undo. Confirm a sold item leaves Browse, and that the buyer's saved list shows the sold notice.
7. **Safety and admin:** report a listing from three separate test accounts. Check that a buyer's direct link no longer opens it, the seller can still see it, and existing chats show their history with messaging paused. With an account listed in `ADMIN_EMAILS`, dismiss the reports and confirm access and messaging return. Also test removing and restoring a listing.
8. **Layout and keyboard:** check a phone width (menu button, filters, one-pane chat) and dark mode. Tab through Sell, using the arrow keys on the photo framer, and press Escape to close a dialog.
9. **Recovery:** interrupt a Messages or My listings request, restore the connection and press Try again. Check that the content loads and the error clears. If a refresh fails after content loaded, the previous content should remain visible.
10. **Expired and long chats:** an expired listing should explain that new inquiries are closed while an existing chat remains usable. In a local test conversation with more than 500 messages, check that the newest message is visible and sending another message scrolls to it.
