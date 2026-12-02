# MoveOut design decisions and heuristic evaluation

**Status: rationale draft. No peer-evaluation comments were supplied for this pass; no evaluator findings are claimed.**

This document separates product rationale from evidence of what evaluators actually said. The team asked to proceed with the existing design, without supplying feedback. That does not establish whether an in-class evaluation occurred. The Part B baseline is preserved under `source/moveout-original/`.

## Product and target users

MoveOut is a campus-focused marketplace concept for UIUC students selling belongings before moving out and students buying affordable secondhand items. Sellers need a short listing flow and control over how items are described and priced. Buyers need useful filters, clear condition information and practical pickup context.

## Design rationale

The following are design rationales, **not claims of peer feedback**. Verify wording against the final interface before submission.

### Listing review and explicit publication

Suggested listing details should remain editable and require an explicit publish action. A photo alone cannot reliably establish exact dimensions, working condition or ownership. Keeping the seller responsible for review supports **user control and freedom** and **error prevention**.

### Explainable price guidance

A suggested range and an explanation give sellers more context than one authoritative-looking price. Limited sample data should be disclosed, and sellers should choose their own price. This supports **visibility of system status** and **help and documentation**.

### Campus-specific discovery

Category, budget, condition and pickup-area filters reflect decisions students need to make when moving furniture and dorm items. Showing active filters and providing a clear reset supports **recognition rather than recall** and **flexibility and efficiency of use**. Distances in the sample data are not live GPS measurements.

### Reply review and availability

A suggested reply should be visibly separate from a sent message and should never send automatically. Explicit edit, discard and send choices preserve **user control and freedom**. Available, pending and sold states communicate status rather than forcing users to infer it.

### Accurate demo scope

The final academic demo should distinguish local behavior from real service behavior. Scripted suggestions, local messages and sample users must not be presented as live AI, delivered messages or verified identities. This supports **match between system and the real world** and trustworthy status feedback.

### Continuity and recovery

Keeping local demo work across reloads reduces accidental loss during classroom demonstrations. Any storage failure should be visible, and reset should require confirmation. This supports **error prevention** and **help users recognize, diagnose, and recover from errors**. Browser-local persistence does not imply cross-device synchronization.

## Evaluation method — fill using the team's actual records

- Did the team participate in the in-class evaluation? **Pending**
- Evaluator groups or participant count, without unnecessary personal details: **Pending**
- Tasks attempted: **Pending**
- How observations were captured: **Pending**
- External recording, if required by the form: **Pending**

## Evidence and changes

Only fill “implemented change” after confirming the interface actually changed. Features that already existed in Part B should be described as retained strengths, not new evaluation-driven improvements.

| Actual observed issue | Heuristic | Severity and rationale | Part B evidence | Implemented change | Final evidence |
|---|---|---|---|---|---|
| Pending real finding | Pending | Pending | Screenshot or note | Pending | Screenshot or task outcome |
| Pending real finding | Pending | Pending | Screenshot or note | Pending | Screenshot or task outcome |
| Pending real finding | Pending | Pending | Screenshot or note | Pending | Screenshot or task outcome |

If using a 0–4 severity scale, explain it consistently: 0 = not a usability problem, 1 = cosmetic, 2 = minor, 3 = major, 4 = prevents a critical task.

## Limitations

This is a single-browser functional demo with local persistence. Sample suggestions are scripted, profile verification is not real, and messages do not reach another person. The demo does not implement real payments, moderation, university authentication or multi-user synchronization.

## Adaptable form-answer draft

MoveOut was designed for UIUC students selling belongings before moving out and students looking for affordable secondhand items nearby. We focused on three connected tasks: creating a listing, discovering an item within a budget and pickup area, and coordinating through a seller conversation.

Our design emphasizes user control. Suggested details remain editable, the seller chooses the final price, and a listing requires explicit publication. Suggested replies are separate from sent messages and can be edited or discarded. Search and visible filters help buyers narrow options without remembering the details of every item, while availability states make it easier to distinguish an available item from a pending or completed pickup.

For the final version, we retained the Part B visual design and improved continuity and clarity. Listings, saved items, conversations and drafts persist in the same browser. Local photo uploads support manual listing creation without depending on Claude. Demo tools are separated from the main workflow, and labels distinguish scripted suggestions and local messages from live services. These choices support visibility of system status, error prevention and user control.

The pricing example explains that it uses fixed demonstration data rather than real market activity. Local storage limitations and the single-browser scope are disclosed. This version does not provide real identity verification, live messaging or AI recognition.

No specific peer-evaluation observations were supplied when preparing this draft, so we do not attribute these changes to evaluator comments. Before submitting, the team should add its actual evaluation method and observations if available, or explain accurately how it performed its own heuristic review. Do not omit the form's external-recording requirement if it applies.

## Suggested final response structure

1. State who the app serves and which problem guided the design.
2. Explain two or three concrete design choices and why they support student tasks.
3. Describe the evaluation setting and the important actual findings.
4. Connect each finding to a specific before/after change and relevant heuristic.
5. Explain any tradeoff or unresolved limitation honestly.

**Do not submit this worksheet unchanged.** Replace the pending evidence with the team's findings and write a coherent response in the team's own voice.
