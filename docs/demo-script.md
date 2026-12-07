# MoveOut demo video: script and shot list

This is the script of the Part C demo video. For each scene it gives the voice-over, what is on screen, and the design decision the scene shows.

- **Watch it:** <https://drive.google.com/file/d/1H39M4io1716vdaxqas-_BZ9p6GYGPjrJ/view?usp=sharing>
- **Runtime:** 2 minutes 38 seconds. The limit is 3 minutes.
- **Format:** 1920 × 1080, 30 frames per second, with captions burned into the picture. A caption file (`.srt`) and a plain-text transcript go with it.
- **Story:** two students in the last week of the semester. Maya is moving out and has to sell her things. Dev has just moved in and needs cheap furniture he can carry home. Both are demo accounts, not real people.

## How the video meets the brief

| Requirement | Where it is met |
| --- | --- |
| At most 3 minutes | The video runs 2:38. |
| Showcase the design and the functionality of the app | Scenes 2 to 5 are recordings of the final app, on a laptop and on a phone-size screen. |
| Demonstrate important user flows | Sign up, with an error and its fix (scene 2). List an item with the AI helper: suggestions, accept, edit one field, publish (scene 3). Search, filter, read a listing and message the seller (scene 4). Reply, see the scam warning, mark the item sold and undo (scene 5). |
| A concrete story: target users, the problem, and how the app solves it | Scene 1 introduces Maya and Dev and their problem. Scenes 2 to 5 follow one lamp from her room to his. |
| The motivation behind design decisions, and the role of heuristic evaluation | Scenes 2 to 5 put the name of the heuristic on screen next to the feature it explains. Scene 6 covers the heuristic evaluation of the Part B prototype: nine problems, three of them shown before and after, then the second pass on the finished app. |

## Script

Times are minutes and seconds from the start of the video.

### 1. The problem (0:00 to 0:18)

**Voice-over**

> It's finals week. Maya has three exams, a lease that ends Saturday... and a room full of things she can't take home.
> Across campus, Dev just moved into an empty apartment. No car. Tight budget.
> She needs it gone. He needs it cheap, and close.

**On screen** (animated title cards, no app footage yet)

- "Finals week." A strip of days, Monday to Saturday. Exam tags land on three days. Saturday turns tan: "Lease ends".
- Photos of six of her things slide in. A stamp lands on them: "Can't take it home".
- "Across campus." A line drawing of Dev's empty room, with outlines where a lamp, a desk and a chair should be. Two cards: "No car: Pickup has to be close" and "Tight budget: It has to be cheap".
- Maya and Dev side by side. A lamp travels from her to him through the MoveOut mark.

**Shows:** the target users and the problem.

### 2. Getting in (0:18 to 0:37)

**Voice-over**

> MoveOut is a marketplace built for exactly that week.
> The front page already shows live listings, and anyone can browse.
> To post or message, though, you need a school email.
> Maya tries her personal one... and the form tells her exactly what to fix.
> .edu, and she's in.

**On screen**

- The landing page at `/`.
- Scroll to "Just listed near campus". She tries the Desks and Electronics chips. Label: "No account needed: Anyone can browse".
- Sign up. She types her name, then a personal email address and a password.
- The form answers: "Use your student email address ending in .edu." Label: "Heuristic 9: Help users recover from errors".
- She types a `.edu` address. The Browse page opens with her name in the header. Label: "School email accepted: Signed in".

**Shows:** design decision 11 (a front page that shows the real product) and decision 9 (error messages that say what to fix).

### 3. Selling with the AI helper (0:37 to 1:09)

**Voice-over**

> She adds one photo of her lamp, drags it into frame, and taps “Fill in with AI.”
> Gemini reads the photo and suggests a title, description, category and condition.
> But notice: the form hasn't changed. The AI suggests. Maya decides.
> She accepts, rewrites the title, and the label flips from “Filled by AI”... to “Edited by you.”
> For the price, MoveOut shows a range from similar listings and explains its math.
> Pickup spot, move-out date... and it's live.

**On screen**

- The Sell page. She adds a photo and drags it inside the frame. Label: "Photo framer: Drag to choose the crop".
- She presses "Fill in with AI". The panel reads "AI is looking at your photo… Usually takes 5 to 15 seconds." Part of the wait is cut and marked "Wait shortened".
- Gemini's suggestions appear in the panel: the title "Metal desk lamp with flexible neck", a description, the category "Lighting" and the condition "Good". Each row is ringed as the voice names it. Label: "AI helper: Suggestions from one photo".
- The form below the panel is still empty. Label: "The form: Still empty until she accepts".
- Her three choices are ringed: "Use these suggestions", "Try again" and "No thanks". Label: "Heuristic 3: User control and freedom".
- She presses "Use these suggestions". Every field fills in and carries a "Filled by AI" label.
- She retypes the title as "White desk lamp, flexible neck". Its label changes to "Edited by you". Label: "Heuristic 1: Visibility of system status".
- The price panel: "$9 – $14, based on 3 similar lamps in Good condition". Label: "Price guidance: A range from similar listings".
- She opens "How we got this". The panel explains where the range comes from. Label: "Heuristic 10: Help and documentation".
- Pickup area "Illini Union", her move-out date (the price field now reads $12), then "Publish listing". The page reads "Your listing is published".

**Shows:** decision 1 (the seller stays in control of AI suggestions), decision 2 (AI is optional: nothing changes until she accepts), decision 3 (explainable price guidance, never a fixed price) and decision 4 (built around the move-out date).

### 4. Buying (1:09 to 1:28)

**Voice-over**

> Now Dev, on his phone. Same app, sized to fit.
> He searches for a lamp, caps the price at $20, and the results update as he goes.
> The listing answers what buyers actually ask. What shape is it in? How far is the pickup? When does she move out?
> He taps a ready-made question, and sends.

**On screen** (the app at phone size on the left, an explaining panel on the right)

- "His goal: A lamp. Cheap. Close."
- "Same app, sized to fit." A laptop outline (1280 px wide) next to a phone outline (390 px wide).
- He types "lamp" in the search field. A counter goes from 82 items to 5 that match.
- He opens the filters and drags the price limit to $20. The counter goes to 3. Label: "Heuristic 7: Flexibility and efficiency of use".
- He opens the lamp. Three rows of the listing are enlarged, one for each question: condition ("Good · Light wear, works perfectly"), pickup area ("Illini Union · 0.2 mi from the Main Quad") and the seller's move-out date ("Dec 12"). Label: "Heuristic 2: Match with the real world".
- He taps the ready-made question "Is this still available?" and sends it. Label: "Heuristic 6: Recognition rather than recall".

**Shows:** decision 10 (responsive layout), decision 5 (campus-specific search and filters) and decision 6 (real messaging).

### 5. Messages and safety (1:28 to 1:51)

**Voice-over**

> Back on Maya's screen, a badge: one new message.
> She sends. Dev reads it. She sees: “Seen.”
> Later, another buyer mentions a payment app and a code, and MoveOut puts a scam warning right on the message.
> Friday, Dev picks up the lamp. She marks it sold... and for a few seconds, there's an Undo.

**On screen**

- The Messages link in the header carries a red "1".
- She opens Dev's chat and types a reply. The typing is sped up and marked "Sped up". She presses Send.
- Dev's phone appears over her screen and the message arrives on it.
- Under her message the status changes to "Seen". Label: "Heuristic 1: Visibility of system status".
- "Later". A second buyer writes: "I can pay with Zelle right now, just send me the 6-digit code you get." MoveOut puts a warning above the message: "This message mentions payment apps, codes or outside links, which are common in scams. Pay in person and never share codes." Label: "Heuristic 5: Error prevention".
- "Friday". On My listings she presses "Mark sold" and confirms. A toast reads "Marked as sold" with an Undo button. Label: "Heuristic 3: User control and freedom".

**Shows:** decision 6 (real messaging with clear status), decision 7 (trust and safety for a student audience) and decision 8 (undo and confirmation sized to the risk).

### 6. What evaluation changed (1:51 to 2:22)

**Voice-over**

> None of this was our first try.
> We checked our prototype against Nielsen's ten usability heuristics, and found nine problems.
> Sellers couldn't edit a listing after posting. Now there's Edit.
> You couldn't add a photo unless the AI was switched on. Now AI is one optional button.
> On a phone, the header covered 38% of the screen. Now? 16.
> A second pass on the finished app caught four more, like hard-to-read buttons in dark mode. All fixed.

**On screen**

- A screenshot of the Part B prototype, stamped "Our first try".
- The ten heuristics as a grid. The seven that problems were filed under are marked. A counter: "9 problems found. All nine revised in the final app."
- **Problem H1**, severity 3 of 4. The My listings row before (Reply, View, Mark sold, Delete) and after, with Edit ringed. Heuristic 3: User control and freedom.
- **Problem H2**, severity 3 of 4. Before: "No AI, no photo. Upload was locked unless the AI helper was on." After: "The photo comes first. AI is one optional button beside it." Heuristic 3: User control and freedom.
- **Problem H9**, severity 3 of 4. Two phones side by side. The header takes 257 px of 667 (38%) before and 109 px of 667 (16%) after. Heuristic 8: Aesthetic and minimalist design.
- **Second pass on the finished app.** Findings F1 to F4 are listed and ticked. For F4, three controls are shown before and after in dark mode with their contrast ratios: 2.4 to 7.3, 2.2 to 7.7 and 2.2 to 7.7. A note: "WCAG AA asks for 4.5 to 1." A stamp: "All four fixed".
- A footnote: "Six smaller issues are still open. They are listed in our report."

**Shows:** how the heuristic evaluation changed the interface. The problem numbers, severities and header measurements come from [design-and-evaluation.md](design-and-evaluation.md).

### 7. How it is built (2:22 to 2:38)

**Voice-over**

> Under the hood: a React front end, an Express API, MongoDB, and sign-in with hashed passwords and an HTTP-only cookie.
> MoveOut. From packed box... to picked up.

**On screen**

- "Under the hood". Three cards joined by lines: Front end (React 19 + Vite), Back end (Express 5 API), Database (MongoDB, with Mongoose models for users, listings, photos and chats).
- A fourth card for sign-in: "Passwords hashed with bcrypt" and "Session kept in an HTTP-only cookie".
- The MoveOut mark and name, then the line "From packed box to picked up."

**Shows:** the front end, the back end and user authentication.

## What is real in the video

- **The app footage is real.** Scenes 2 to 5 are recordings of the final code. It ran on a local copy with a temporary database and demo listings, so nothing was added to the live site's data.
- **The AI suggestions are real.** Gemini wrote them from the lamp photo while scene 3 was recorded. Maya keeps the description, category and condition it suggested, and retypes only the title.
- **Speed changes are marked.** Long typing is sped up and carries a "Sped up" label. Short stretches of typing, clicking and scrolling run a little faster or slower than real time. Short pauses are cut. Three cuts skip more: the wait after "Create account"; part of the wait for Gemini, marked "Wait shortened"; and on the Sell form, the "Use $12" press and the scroll down to the pickup area.
- **"Later" and "Friday" are story labels.** Scenes 4 and 5 were recorded in an earlier session, with the listing typed by hand. That is why the lamp's description on Dev's phone differs from the one Gemini wrote in scene 3. The title, price, condition and pickup area are the same.
- **The before pictures in scene 6 are the Part B prototype.** The dark-mode "before" crops are the exception. They show the final app with the old text colour put back on those three controls, which is the one rule the fix changed. The contrast ratios are computed from the colours on the page.

## Not in the video: the AI reply draft

The app can also draft a reply to a buyer with AI. The draft is marked "not sent", and the seller can send it, edit it or discard it. The video leaves it out to stay short. These lines would go into scene 5 after "one new message", and the video would then run about 2:44:

> A reply is already waiting: drafted by AI, clearly marked “not sent.”
> She can send it, edit it, or toss it.
