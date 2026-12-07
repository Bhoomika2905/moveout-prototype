# MoveOut: design decisions and heuristic evaluation

MoveOut is a campus marketplace for UIUC students.

- Live app: <https://moveout-prototype.onrender.com>
- Demo video (2:38): <https://drive.google.com/file/d/1H39M4io1716vdaxqas-_BZ9p6GYGPjrJ/view?usp=sharing>

## Users and problem

**Sellers** are students moving out at the end of a term. They have a fixed move-out date, little time and a room full of things. Listing each item on general marketplaces is slow: take photos, write titles, guess a price, then answer the same questions again and again.

**Buyers** are students moving in or staying, often without a car and on a budget. They need affordable items they can pick up near campus before the seller leaves.

General marketplaces and group chats are not built for this. Listings stay up after the seller has left town. Pickup spots are vague, prices are guesses, and scams target students.

MoveOut supports three connected tasks:

1. **Sell:** list an item from one photo, with help but never without the seller's approval.
2. **Discover:** find an item within budget, condition and pickup distance.
3. **Communicate:** arrange the pickup in a real chat, and keep the item's status up to date.

## Design decisions

Each decision names the user need it serves and the usability heuristic (Nielsen's ten) it supports.

### 1. The seller stays in control of AI suggestions

- On the Sell page, **Fill in with AI** sends the photo to Google Gemini. The suggestions appear in a separate panel, and the form doesn't change until the seller presses **Use these suggestions**. The seller can also try again or press **No thanks**.
- Each field Gemini filled in shows a "Filled by AI" tag. Once the seller edits that field, the tag changes to "Edited by you".
- The listing is posted only when the seller presses **Publish listing**.
- Gemini is told to describe only what is visible and to never invent brands. It gives a one-line reason for the condition grade, and the panel shows that reason.

*Why:* a photo can't show working condition, exact size or ownership, so the seller must check every field. *Heuristics:* user control and freedom; error prevention; visibility of system status. (`client/src/pages/Sell.jsx`, `AIPanel`; `server/src/lib/ai.js`)

### 2. AI is optional, and failures are plain and recoverable

- If AI is off, busy, slow or can't find an item, the seller gets a plain message such as "Google's free AI is busy right now. Try again in a minute, or fill in the details by hand." The form keeps working by hand.
- The server stops waiting after 45 seconds, and it retries once on a second model when Google is overloaded.

*Heuristics:* help users recognize, diagnose and recover from errors; error prevention. (`server/src/lib/ai.js`)

### 3. Explainable price guidance, never a fixed price

- The suggested price is the median and middle half of comparable listings on MoveOut, including ones that have sold.
- When fewer than 3 items in the same condition exist, the range widens to items in any condition, adjusted for condition, and is labeled "Limited data". With almost no data, it falls back to a preset range labeled "Low confidence".
- "How we got this" explains the numbers.
- The seller's price is marked on the range. A price far outside the range shows a warning but never blocks publishing.

*Heuristics:* visibility of system status; help and documentation; user control. (`server/src/lib/pricing.js`; `Suggestion` in `Sell.jsx`)

### 4. Built around the move-out date

- Every listing has the seller's move-out date, and cards show "Seller moves out Dec 17".
- After that date, the listing hides itself from Browse, and My listings marks it Expired with a way to relist. Its direct link explains that new inquiries are closed; existing chats can continue for pickup arrangements.

*Why:* this matches how move-out selling really works, and buyers don't contact sellers who have already left. *Heuristic:* match between system and the real world. (`server/src/routes/listings.js`; `Mine.jsx`)

### 5. Campus-specific search and filters

- Items are picked up at named campus areas such as Ikenberry Commons, ISR or Siebel / Grainger, each with a distance from the Main Quad.
- Buyers filter by category, maximum price, condition and distance, and sort by newest, price or closest.
- Results update as you type. A search for "desks" also finds "desk".
- Active filters appear as chips that remove themselves when clicked. "Clear all filters" resets everything. Filters are remembered for the browser session.

*Heuristics:* recognition rather than recall; flexibility and efficiency of use; user control. (`Browse.jsx`; `App.jsx` header search)

### 6. Real messaging with clear status

- Buyers start a chat from the item page, with one-tap starters such as "Is this still available?". Each buyer gets one chat per listing with the seller. Chats show unread badges and "Seen" receipts.
- Sellers see an orange "Waiting 24 h" tag on buyers who are waiting for a reply.
- Sellers can set Available, Pending or Sold from inside the chat. Buyers then see "This item is pending" or "This item has been sold".
- Gemini can draft the seller's reply. The draft is labeled "Reply drafted by AI · not sent", and the seller can send it, edit it first, try again or discard it. A sent message that started from a draft is marked "Drafted with AI".

*Heuristics:* visibility of system status; user control; match with the real world. (`Inbox.jsx`; `server/src/routes/conversations.js`)

### 7. Trust and safety for a student audience

- Only `.edu` email addresses can sign up. Posting, saving and messaging need an account, but browsing doesn't.
- Messages that mention payment apps, verification codes or outside links get a scam warning.
- Users can report a listing, user or message and block a user. A listing with 3 reports is hidden until an admin reviews it.
- While hidden, only its seller and admins can open the listing's direct URL. Existing chats remain readable, but sending messages and generating reply drafts are paused until review.
- New accounts have a daily message limit.
- Admins remove listings with a reason, and the seller sees that reason on My listings.
- Safety tips ("Meet in a public campus spot. Never share verification codes.") appear where buyers write messages.

*Heuristics:* error prevention; help and documentation. (`server/src/routes/safety.js`, `admin.js`; `Admin.jsx`)

### 8. Undo and confirmation sized to the risk

- Status changes show a toast with **Undo**. Marking an item Sold first asks for confirmation and says how many chats will see the Sold badge.
- Deleting asks for confirmation, and says that buyers keep their chat history because the delete is soft.
- If a buyer saved an item that has since sold, a notice tells them instead of the item silently disappearing.

*Heuristics:* user control and freedom; error prevention; visibility of system status. (`Mine.jsx`; `ui.jsx` dialogs; `Browse.jsx` sold notice)

### 9. Error messages that say what to fix

- The server checks every field and returns a message for each problem, for example "Enter a whole-dollar price from 0 to 9999. Use 0 for a free item."
- The client shows the message under the field and links it to the input with `aria-describedby`. On submit, it moves focus to the first invalid field.

*Heuristics:* help users recognize, diagnose and recover from errors; error prevention. (`server/src/routes/listings.js` `validateListing`; `Sell.jsx`; `Auth.jsx`)

### 10. Responsive, accessible and consistent visual design

- **Layout:** breakpoints at 1180, 900, 700 and 560 px. On phones, the navigation moves behind a menu button, filters become a toggle panel, and Messages shows one pane at a time with a back button.
- **Accessibility:** a skip link and visible focus outlines. Dialogs trap focus, close with Escape and return focus when they close. Toasts are announced politely to screen readers. The photo framer works with the arrow keys. The app supports dark mode and reduced motion.
- **Visual style:** the Part B look was kept: a campus-green brand, a cardboard-box palette, the Bricolage Grotesque and Inter fonts, and line illustrations for listings without a photo.

*Heuristics:* consistency and standards; aesthetic and minimalist design; flexibility and efficiency of use. (`client/src/styles.css`, `app.css`, `ui.jsx`, `App.jsx`)

### 11. A front page that shows the real product

- Visitors arrive at a landing page at `/`. It says what MoveOut does in one sentence and offers a search box, **Browse listings** and **Sell an item** straight away. Browse moved to `/browse`, and old `/?q=` links redirect there.
- The listings and the price check on the page are live: the newest real listings with category chips, and the same price range the Sell page shows. The illustrations show real features in the app's own words, such as the AI draft labels and the scam warning.
- The animations follow one item from a packed box to a buyer's message. Each one finishes within 5 seconds, and none run when the visitor prefers reduced motion. The animation library (Motion) loads only on this page, so the app pages stay smaller.
- Below 900 px the links move behind a **Menu** button that reports `aria-expanded` and closes with Escape. Section links land below the sticky header.

*Heuristics:* match between system and the real world; aesthetic and minimalist design; recognition rather than recall. (`client/src/pages/Landing.jsx`, `client/src/landing.css`)

### Trade-offs

- New messages arrive by polling every 4 seconds rather than through WebSockets. This is simpler to host on Render and fast enough for arranging pickups.
- Distances are fixed per pickup area rather than live GPS, so the app never needs the user's location.
- There are no in-app payments. Students pay in person at pickup, which avoids handling money and matches how students already trade.
- Sample sellers (seed data) can't log in. They give Browse and price suggestions realistic data from day one.

## Heuristic evaluation

### Method

- **Before:** the Part B clickable prototype, `prototype/moveout-prototype.html`. It is kept in git history at commit [`61b1b63`](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html). The Part B links below point to lines in that file.
- **After:** the final app, both its code (`client/`, `server/`) and the live site at <https://moveout-prototype.onrender.com>.
- **How:** each screen of the three core tasks (Sell, Discover, Communicate) was checked against Nielsen's ten usability heuristics. Keyboard and screen-reader problems were also checked against WCAG 2.1 AA.
  - Layout was measured in Chromium at phone size (375 × 667).
  - Each finding links to the code involved: the Part B line that caused it, the line that fixes it, or, for open issues, the line to change.
- **Not included:** this is an expert review, not a user study, so it has no participant quotes. Browser tests used test accounts and test data.
- **Severity** (Nielsen's scale):
  - 0 = not a problem
  - 1 = cosmetic
  - 2 = minor
  - 3 = major
  - 4 = catastrophic

### Results at a glance

| | Count |
|---|---|
| Problems found in Part B and **revised** in the final app | 9 (H1–H9) |
| Problems found in a second pass on the final app and **fixed** | 4 (F1–F4) |
| Problems found in the final review and **fixed** | 5 (F5–F9) |
| Problems still open, with a planned fix | 6 |
| Part B strengths that were kept | 5 |

| ID | Problem | Heuristic | Severity | Status |
|---|---|---|---|---|
| H1 | Sellers can't edit a listing after publishing | User control and freedom; Flexibility and efficiency | 3 | Revised |
| H2 | Adding your own photo depends on AI; "Use a different photo" erases the form | User control and freedom; Error prevention | 3 | Revised |
| H3 | Keyboard users can't add a photo; dialogs let focus escape | User control and freedom; WCAG 2.1.1, 2.4.3, 4.1.2 | 3 | Revised |
| H4 | "Report or block" can't block anyone | Consistency and standards; User control and freedom | 3 | Revised |
| H5 | Every seller shows the same "Verified" and "replies within 3 hours" | Match with the real world; Visibility of status | 2 | Revised |
| H6 | Saved items vanish when sold; the toast promises notices that don't exist | Visibility of system status | 2 | Revised |
| H7 | Buyers get no cue when a seller replies; "Sent" is a timer | Visibility of system status | 2 | Revised |
| H8 | Free items can't be listed as free | Match between system and the real world | 2 | Revised |
| H9 | On phones the header takes 38% of the screen | Aesthetic and minimalist design; Flexibility and efficiency | 3 | Revised |
| F1 | "Back to results" loses the buyer's search | User control and freedom; Recognition rather than recall | 2 | Fixed |
| F2 | Screen readers don't hear a card's Pending or Sold status | Visibility of system status; WCAG 4.1.2 | 2 | Fixed |
| F3 | Sell-form errors aren't linked to most fields | Help users recognize and recover from errors; WCAG 3.3.1 | 2 | Fixed |
| F4 | AI buttons, red buttons and the unread badge are hard to read in dark mode | Consistency and standards; WCAG 1.4.3 | 2 | Fixed |
| F5 | Hidden listings remain accessible by URL; expired or hidden items still accept new inquiries | Error prevention; Consistency and standards | 3 | Fixed |
| F6 | Unsaving an item leaves its card in Saved items only | Visibility of system status; Consistency and standards | 2 | Fixed |
| F7 | Failed Messages or My listings requests can leave Loading on screen without recovery | Help users recognize, diagnose and recover from errors | 2 | Fixed |
| F8 | After 500 chat messages, newer messages stop appearing | Visibility of system status | 2 | Fixed |
| F9 | The sign-up page's Log in link drops the return destination | Consistency and standards; User control and freedom | 2 | Fixed |

### Revisions from Part B

#### H1. Sellers can't edit a listing after publishing (severity 3)

- **Part B:**
  - My listings offered only Reply, View, Mark sold and Delete ([L1012–1013](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L1012-L1013)).
  - The seller's own item page had only a "Manage" link ([L623](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L623)).
  - Fixing a typo or lowering the price meant deleting and relisting, which also cut off chats with buyers.
- **Revision:**
  - Every listing has **Edit**, both on My listings ([Mine.jsx:71](../client/src/pages/Mine.jsx#L71)) and on the seller's item page. It opens the same form, titled "Edit your listing" ([Sell.jsx:422](../client/src/pages/Sell.jsx#L422)), which saves with `PATCH /api/listings/:id` ([listings.js:214](../server/src/routes/listings.js#L214)).
  - Every row can be marked Pending, Available or Sold ([Mine.jsx:73](../client/src/pages/Mine.jsx#L73)).
  - Expired listings explain "Edit the move-out date to relist" ([Mine.jsx:66](../client/src/pages/Mine.jsx#L66)).
- **Live:** log in, then go to [My listings](https://moveout-prototype.onrender.com/mine).

#### H2. Adding your own photo depends on AI, and "Use a different photo" erases the form (severity 3)

- **Part B:**
  - Photo upload was locked ("Photo upload is off") unless the seller turned on the AI photo helper ([L687–697](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L687-L697)). The by-hand path had no photo at all.
  - "Use a different photo" ([L732](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L732)) replaced the whole draft with an empty one ([L1052](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L1052)).
- **Revision:**
  - Upload never depends on AI. It is disabled only while a photo is uploading ([Sell.jsx:376](../client/src/pages/Sell.jsx#L376)).
  - The form has Add, Replace and Remove photo ([Sell.jsx:414](../client/src/pages/Sell.jsx#L414)). Replacing keeps the details: "Photo updated. Your details were not changed." ([Sell.jsx:308](../client/src/pages/Sell.jsx#L308)).
  - AI is a separate, optional **Fill in with AI** button ([Sell.jsx:214](../client/src/pages/Sell.jsx#L214)). Its output stays in a panel until the seller presses **Use these suggestions** ([Sell.jsx:202](../client/src/pages/Sell.jsx#L202)).
- **Live:** log in, then go to [Sell an item](https://moveout-prototype.onrender.com/sell).

#### H3. Keyboard users can't add a photo, and dialogs let focus escape (severity 3)

- **Part B:**
  - The file input had the `hidden` attribute ([L697](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L697)). In Chromium neither it nor its label could take focus, so a photo couldn't be added without a mouse.
  - Dialogs had no accessible name and didn't keep Tab inside; only Escape was handled ([L472–482](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L472-L482)).
  - The report box had a placeholder but no label ([L491](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L491)).
- **Revision:**
  - The file input is visually hidden but can take focus, and the drop zone shows a focus ring ([Sell.jsx:376](../client/src/pages/Sell.jsx#L376)).
  - Dialogs keep Tab inside ([ui.jsx:107](../client/src/ui.jsx#L107)), are named by their heading ([ui.jsx:121](../client/src/ui.jsx#L121)) and return focus when they close ([ui.jsx:116](../client/src/ui.jsx#L116)).
  - The report box has a label ([ui.jsx:138](../client/src/ui.jsx#L138)).
  - Every page starts with a "Skip to main content" link ([App.jsx:144](../client/src/App.jsx#L144)).
- **Live:** press Tab on the [home page](https://moveout-prototype.onrender.com/) to reveal the skip link.

#### H4. "Report or block" can't block anyone (severity 3)

- **Part B:**
  - The chat's "Report or block" button ([L987](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L987)) opened a report form with no way to block ([L487–494](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L487-L494)).
  - A student getting unwanted messages couldn't stop them.
- **Revision:**
  - The report dialog has **Also block this person**, checked by default ([ui.jsx:140](../client/src/ui.jsx#L140)), and the chat then blocks the person ([Inbox.jsx:175](../client/src/pages/Inbox.jsx#L175)).
  - A blocked chat shows a banner with **Unblock** ([Inbox.jsx:189](../client/src/pages/Inbox.jsx#L189)).
  - The server enforces the block:
    - Messages are refused in both directions ([conversations.js:65](../server/src/routes/conversations.js#L65)).
    - The blocked seller's listings leave the blocker's Browse ([listings.js:79](../server/src/routes/listings.js#L79)).
  - Listing reports are counted ([safety.js:23](../server/src/routes/safety.js#L23)). Three or more hide the listing until an admin reviews it ([listings.js:50](../server/src/routes/listings.js#L50)).
- **Live:** log in, open a chat in [Messages](https://moveout-prototype.onrender.com/messages), then press **Report or block**.

#### H5. Every seller shows the same "Verified" and "replies within 3 hours" (severity 2)

- **Part B:**
  - The header always said "Demo student · Verified @illinois.edu", with no log-in or log-out ([L341–345](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L341-L345)).
  - Every seller showed "Verified @illinois.edu · Usually replies within 3 hours" ([L653–654](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L653-L654)).
  - Because every seller showed the same signals, buyers couldn't tell real ones from decoration.
- **Revision:**
  - Real accounts, with a `.edu` sign-up rule checked by the server ([auth.js:19](../server/src/routes/auth.js#L19)).
  - The header shows who is signed in, with **Log out** ([App.jsx:106](../client/src/App.jsx#L106)), or **Log in** and **Sign up**.
  - The seller line states only what is known: "Student with a .edu email" or "Sample seller (seed data)" ([Detail.jsx:131](../client/src/pages/Detail.jsx#L131)).
  - The reply-time claim is gone.
- **Live:** an [item page](https://moveout-prototype.onrender.com/item/6b1249c03797032965d0d579) shows "Student with a .edu email" and "Log in with your .edu email to message …". (This is sample data, so the item may change.)

#### H6. Saved items vanish when sold, and the toast promises notices that don't exist (severity 2)

- **Part B:**
  - Saving said "You'll be notified if it sells or drops in price" ([L1032](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L1032)), but no notification existed.
  - Sold items were removed before the "Saved" filter ran ([L579](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L579), [L586](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L586)). A saved item that sold simply disappeared.
- **Revision:**
  - The toast promises only what exists: 'Saved. Find it with "Saved items only".' ([Browse.jsx:49](../client/src/pages/Browse.jsx#L49)).
  - Sold items stay in the saved view, marked "Sold. Unsave it to clear it from this list." ([Browse.jsx:34](../client/src/pages/Browse.jsx#L34)).
  - A banner reports saved items that sold since the last visit ([Browse.jsx:152](../client/src/pages/Browse.jsx#L152), [listings.js:111](../server/src/routes/listings.js#L111)).
- **Live:** log in, save an item on [Browse](https://moveout-prototype.onrender.com/browse), then turn on **Saved items only**.

#### H7. Buyers get no cue when a seller replies, and "Sent" is a timer (severity 2)

- **Part B:**
  - The header badge counted only chats where you were the seller ([L539](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L539)).
  - "Sending… → Sent" was a fixed 800 ms timer ([L1001](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L1001)), not a real state.
- **Revision:**
  - The badge counts unread chats for buyers and sellers, and refreshes every 15 seconds ([App.jsx:18](../client/src/App.jsx#L18), [conversations.js:54](../server/src/routes/conversations.js#L54)).
  - "Seen" uses the other person's real read time ([conversations.js:142](../server/src/routes/conversations.js#L142), [Inbox.jsx:251](../client/src/pages/Inbox.jsx#L251)).
- **Live:** log in with two accounts and message between them in [Messages](https://moveout-prototype.onrender.com/messages).

#### H8. Free items can't be listed as free (severity 2)

- **Part B:** publishing refused a price of 0: "Enter a price of at least $1. Use $1 for free items." ([L930](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L930)). Giving things away is common at move-out, and a forced $1 misstates the offer.
- **Revision:**
  - A price of 0 shows as **Free** ([constants.js:25](../client/src/constants.js#L25)), and the form says "Enter 0 to list it free" ([Sell.jsx:460](../client/src/pages/Sell.jsx#L460)).
  - The server accepts 0 to 9999 ([listings.js:163](../server/src/routes/listings.js#L163)).
  - The "Would you take $…?" offer is hidden for free items ([Detail.jsx:93](../client/src/pages/Detail.jsx#L93)).
- **Live:** log in, then [Sell an item](https://moveout-prototype.onrender.com/sell) with price 0.

#### H9. On phones the header takes 38% of the screen (severity 3)

- **Part B:**
  - The sticky header wrapped onto several lines ([L66](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L66), [L68](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L68)).
  - Its search box needed at least 200 px ([L71](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L71)), and the inbox was at least 600 px tall ([L239](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L239)).
  - Measured at 375 × 667, the header was 257 px (38% of the screen). An open chat showed only 38 px of conversation.
- **Revision:**
  - Below 900 px, the links and account move behind a **Menu** button ([App.jsx:86](../client/src/App.jsx#L86), [app.css:36](../client/src/app.css#L36)). It reports `aria-expanded` and closes with Escape.
  - Messages fits the space under the header and shows one pane at a time on phones.
  - On the live site at 375 × 667, the header measured 109 px (16%). At 390 px there was no sideways scrolling.
- **Live:** open [Browse](https://moveout-prototype.onrender.com/browse) on a phone.

### Found in a second pass on the final app

These came up when the finished app was re-checked with the same heuristics. All four were fixed and tested in a browser against live data.

#### F1. "Back to results" loses the buyer's search (severity 2)

- **Problem:**
  - Part B returned to the same search ([L633](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L633)). The React version linked to `/`, which dropped `?q=`.
  - A buyer who searched "desk" and opened an item came back to all 74 listings and had to retype the search.
- **Fix:** Browse passes the current search to the item page, and "Back to results" returns to it ([Browse.jsx:15](../client/src/pages/Browse.jsx#L15), [Detail.jsx:13](../client/src/pages/Detail.jsx#L13), [Detail.jsx:109](../client/src/pages/Detail.jsx#L109)). An item page opened directly still goes back to Browse.
- **Tested:** search "desk" (19 results) → open an item → **Back to results** → `/browse?q=desk`, with "desk" in the search box and the same 19 results.

#### F2. Screen readers don't hear a card's Pending or Sold status (severity 2)

- **Problem:** a focused listing card was announced only as "title, price". Its Pending, Sold or "your listing" status was not announced.
- **Fix:** the card's accessible name includes its status ([Browse.jsx:17](../client/src/pages/Browse.jsx#L17)).
- **Tested:** a card is announced as "Kids-size desk, pine, $20, Pending".

#### F3. Sell-form errors aren't linked to most fields (severity 2)

- **Problem:** errors were shown next to each field, but only the title was linked to its message. Screen readers didn't announce the category, pickup area, condition, price or date errors.
- **Fix:** every field with an error gets `aria-invalid` and `aria-describedby`, pointing at its message ([Sell.jsx:357](../client/src/pages/Sell.jsx#L357)).
- **Tested:** submitting an empty form links the title, category, pickup area, condition and price fields to their messages, and focus moves to the title. A past move-out date links the date field to "This date has already passed. Pick today or later."

#### F4. AI buttons, red buttons and the unread badge are hard to read in dark mode (severity 2)

- **Problem:** in dark mode, **Fill in with AI**, **Use these suggestions**, **Use $40**, the red buttons (**Delete listing**, **Send report**, **Remove listing**) and the unread badge kept white text on light purple or light red, at about 2.2–2.4:1 contrast. The green buttons already switched to dark text in dark mode.
- **Fix:** the purple and red colors now have matching text colors that switch with the theme, like the green one ([styles.css:6](../client/src/styles.css#L6), [styles.css:74](../client/src/styles.css#L74)).
- **Tested:** a contrast check of every piece of text on the landing, Browse, item, Log in and Sign up pages, in light and dark mode, found nothing below 4.5:1 (3:1 for large text).

### Found in the final review

A final review of the code and of test sessions with real accounts found five more problems. All five were fixed, then tested on December 7, 2026:

- 27 browser checks passed with no page errors. They ran on the production build, served locally with test accounts and a throwaway database, so no live data was touched.
- 21 API checks pass (`npm test --prefix server`, [tests](../server/test/review-regressions.test.js)). They use a stand-in data layer, so they need neither MongoDB nor Gemini.
- 2 client checks pass (`npm test --prefix client`, [tests](../client/test/api.test.js)).

A December 5 session with real accounts and real Gemini responses also covered the core flows: photo upload and publishing, accepting and editing AI suggestions, Pending and Sold, a report with blocking, unblocking, scam warnings and the phone chat at 390 × 844.

#### F5. Hidden and expired listings still accept new inquiries (severity 3)

- **Problem:** a listing hidden after 3 reports still opened from its direct link. Hidden listings, and listings whose move-out date had passed, still accepted new inquiries.
- **Fix:**
  - For a hidden listing, buyers and logged-out visitors see "This listing is no longer available." Its seller and admins can still open it ([listings.js:133](../server/src/routes/listings.js#L133)).
  - The API refuses new inquiries about hidden or expired listings ([conversations.js:112](../server/src/routes/conversations.js#L112-L114)).
  - Existing chats about a hidden listing stay readable, but sending and AI reply drafts pause until an admin reviews it ([conversations.js:158](../server/src/routes/conversations.js#L158), [ai.js:93](../server/src/routes/ai.js#L93)).
  - Existing chats about an expired listing can continue, so the pickup can still be arranged. The expired item page says "The seller's move-out date has passed. New inquiries are closed." ([Detail.jsx:78](../client/src/pages/Detail.jsx#L78)).
- **Tested:**
  - Three test accounts reported a listing. A buyer's direct link and a logged-out visitor then got "no longer available". The seller saw "Hidden after reports", and an admin could still open it.
  - The buyer's existing chat kept its history, said that messaging is paused and had no message box. The API refused new messages and new inquiries (409).
  - After the admin dismissed the reports, the buyer could open the listing and send messages again.
  - On an expired listing, a new buyer saw the closed-inquiries notice and no message box, and the API refused a new inquiry (409). The existing buyer's chat could still send.
- **Found while testing this fix:** the item page now cancels its first request when the login check finishes. A request cancelled while its body was being read came back as an empty success, so the page went blank for a logged-in visitor who opened an item page directly. This never reached the live site. `api()` now keeps a cancelled request cancelled ([api.js:26](../client/src/api.js#L26)), and a client test covers it.

#### F6. Unsaving an item leaves its card in "Saved items only" (severity 2)

- **Problem:** with **Saved items only** on, an unsaved card stayed on screen and the count didn't change.
- **Fix:** the visible cards, the count and the empty state follow each card's current saved status ([Browse.jsx:68](../client/src/pages/Browse.jsx#L68)).
- **Tested:** unsaving the only saved card removed it at once, and the count changed from 1 item to 0 without reloading. A saved listing that then sold showed the "… sold." notice.

#### F7. A failed request can leave "Loading…" on screen (severity 2)

- **Problem:** if Messages, a chat or My listings failed to load, the page could stay on "Loading…" with no way to retry.
- **Fix:** these pages show the error with a **Try again** button ([ui.jsx:55](../client/src/ui.jsx#L55)). If a background refresh fails, the content already on screen stays. A successful retry clears the error.
- **Tested:** with the request blocked, Messages, a chat and My listings each showed the error and **Try again**. After unblocking, **Try again** loaded the content and cleared the error. When a background refresh of Messages failed, the list stayed on screen with the error.

#### F8. After 500 chat messages, newer messages stop appearing (severity 2)

- **Problem:** a chat loaded its oldest 500 messages, so after 500 the newest ones never appeared.
- **Fix:** the API takes the newest 500 messages and returns them oldest first. Messages with the same time are ordered by ID ([conversations.js:136](../server/src/routes/conversations.js#L136)). The chat says "Showing the latest 500 messages." ([Inbox.jsx:238](../client/src/pages/Inbox.jsx#L238)) and scrolls to a new message even when the count stays at 500 ([Inbox.jsx:119](../client/src/pages/Inbox.jsx#L119)).
- **Tested:** a chat with 526 messages showed the newest 500 in order, including two with the same time. It opened scrolled to the newest, with the notice. Sending one more message scrolled to it.

#### F9. The sign-up page's "Log in" link drops the return destination (severity 2)

- **Problem:** a logged-out seller who opens Sell goes to `/login?next=/sell`. **Create an account** kept that destination, but the sign-up page's **Log in** link went to plain `/login`. After logging in, the seller landed on Browse instead of Sell.
- **Fix:** the link keeps the destination, like the matching link on the log-in page ([Auth.jsx:91](../client/src/pages/Auth.jsx#L91)).
- **Tested:** `/sell` → **Create an account** → **Log in** kept `?next=%2Fsell`, and logging in opened Sell.

### Still open

| Issue | Heuristic | Severity | Evidence | Planned fix |
|---|---|---|---|---|
| Undo appears in a toast that closes after 4.5 seconds and doesn't pause | User control and freedom; WCAG 2.2.1 | 2 | [ui.jsx:70](../client/src/ui.jsx#L70) | Pause the toast on hover and focus. (Partly offset: **Mark available** is always on My listings.) |
| Deleting a listing can't be undone, although the server keeps it (soft delete) | User control and freedom | 1 | [Mine.jsx:43](../client/src/pages/Mine.jsx#L43) | Add Undo, backed by a restore endpoint |
| Only one photo per listing | Match between system and the real world | 2 | [Sell.jsx:367](../client/src/pages/Sell.jsx#L367) | Allow up to 4 photos |
| The max-price slider stops at $150 | Flexibility and efficiency of use | 1 | [Browse.jsx:119](../client/src/pages/Browse.jsx#L119) | Add a typed maximum |
| The Messages tabs have tab roles but no arrow-key behavior | Consistency and standards; WCAG 4.1.2 | 1 | [Inbox.jsx:50](../client/src/pages/Inbox.jsx#L50) | Add arrow keys and tab panels, or use plain buttons |
| A sent message can't be undone (Part B allowed 5 seconds, [L1002](https://github.com/Bhoomika2905/moveout-prototype/blob/61b1b630236c572c8d0c64b5c19b9550ba337372/prototype/moveout-prototype.html#L1002)) | User control and freedom | 1 | [Inbox.jsx:150](../client/src/pages/Inbox.jsx#L150) | Allow unsending within a short window |

An apparent one-day date discrepancy during automated form filling was rechecked using the native keyboard date control. December 20 then saved and displayed as December 20. It is excluded from the defect list because the normal input path did not reproduce it.

### Strengths kept from Part B

1. **Confirmations state the consequence** before Mark sold and Delete, for example how many chats will see a Sold badge. (Error prevention)
2. **Active filters are visible as removable chips.** An empty result explains what to loosen and offers "Clear all filters". (Visibility of status; User control; Recovery from errors)
3. **The price suggestion explains itself** and never blocks publishing. (Help and documentation; Error prevention)
4. **AI output is always labeled** ("Filled by AI", "not sent", "Drafted with AI") and never acts without the user. (Visibility of status; User control)
5. **Pending, sold and safety notices** appear where buyers act: on the item page and in the chat. (Visibility of status; Error prevention)

### How the evaluation shaped the final app

The review showed that Part B looked finished but often promised things it didn't do:
- verified sellers
- price-drop notices
- a "Sent" status
- a block option

It also took control away from the seller: there was no edit, uploading a photo required AI, and changing the photo erased the form.

The final app fixes both kinds of problem. Every label now matches a real feature backed by the server. AI became an optional helper whose suggestions the seller accepts or ignores. Editing, replacing a photo and undoing a status change never cost the seller their work. The phone layout and keyboard access were rebuilt so the three core tasks work on a phone and without a mouse.

## Short version for the submission form

MoveOut is a campus marketplace for UIUC students. Students moving out list belongings from one photo. Other students find affordable items to pick up near campus.

Our design focuses on three tasks: selling, discovering and arranging pickup. AI (Google Gemini) only suggests listing details and reply drafts. The seller reviews and edits them, and nothing is posted or sent without the seller. Price guidance shows its range and explains its basis. Listings follow the seller's move-out date. Buyers filter by campus pickup area, and real chats show unread and "Seen" status.

We evaluated the Part B prototype against Nielsen's ten heuristics and revised 9 problems. The most serious ones:
- Sellers couldn't edit a listing after publishing.
- Uploading a photo required AI.
- Keyboard users couldn't add a photo.
- "Report or block" couldn't block anyone.
- The phone header covered 38% of the screen.

We also removed signals that weren't true, such as "Verified" on every seller. A second pass on the finished app found 4 more problems, such as hard-to-read buttons in dark mode. A final review found 5 more, such as hidden listings that still opened from a direct link. All 9 are fixed and tested. Six minor issues remain, each with a planned fix.

A landing page explains MoveOut and shows live listings and a working price check before visitors open the app.
