# Part C final-submission checklist

**Deadline supplied by the course: December 8, 2026, 11:59 PM Central Time. No late days.**

Form: <https://forms.gle/qUhBDvcpqfmZnPXT9>

## What this pass prepares

- An updated version of the existing MoveOut demo.
- A narration-ready recording script; the required under-three-minute narrated walkthrough still needs to be recorded and uploaded.
- An honest design-rationale draft and an evaluation-evidence worksheet.

## Items the team must finish

- [ ] Review the updated demo and any remaining limitations.
- [ ] Review the prepared rationale. No peer comments were supplied for this pass; add actual evidence if available and never invent evaluator findings.
- [ ] Confirm whether anyone attended the in-class evaluation. If nobody did, follow the form's requirement for an external evaluation recording.
- [ ] Merge this final-source PR into main, then confirm the GitHub Pages site rebuilt from it.
- [ ] Confirm the instructor's requested `uiucwp` access. “Reporter” is GitLab terminology; confirm the appropriate GitHub access instead of granting unnecessary write/admin permissions.
- [x] Publish the Replit version: <https://move-out-final-submission.replit.app>.
- [ ] Test the published URL in a signed-out/private window.
- [ ] Record and upload a video no longer than three minutes. Verify viewers can play it without requesting access.
- [ ] Complete the form and keep a copy of the response.

## Hosting options

### Keep the original GitHub Pages repository

The application is designed to remain a portable standalone HTML demo.

1. The Part C version is the root `index.html` on this PR branch.
2. The README on this branch describes the Part C demo, actual behavior, limitations and hosting.
3. The old build.sh overwrote the root page with Part B. This branch changes it to a validation-only check; treat the root index.html as the final source of truth.
4. Merge this PR into the branch configured for Pages; do not expect Pages to update from this feature branch alone.
5. Wait for Pages to finish building, then open the hosted URL and confirm the final labels and features appear.

Current GitHub Pages address (will show Part C only after merge and a successful Pages rebuild):
<https://bhoomika2905.github.io/moveout-prototype/>

### Publish this version separately

The Replit app is already publicly published at <https://move-out-final-submission.replit.app>. Use that production URL, not a development preview, and verify it matches the submitted source.

The Replit deployment is active now. GitHub Pages reflects this branch only after merge and a successful Pages rebuild.

## Form response worksheet

| Field | Team's final value |
|---|---|
| Email | To be entered by the team |
| Group member NetIDs, comma-separated | To be entered by the team |
| Public repository | https://github.com/Bhoomika2905/moveout-prototype |
| Final hosted page | https://move-out-final-submission.replit.app |
| Demo video | Pending recording and upload |
| External evaluation recording, if required | Pending team confirmation |
| Design decisions | Adapt `design-and-evaluation.md` using actual evidence |

## Final verification

Check in the **published** version, not just the development preview:

1. Browse → search “desk” → set maximum price to $50 → save → open details.
2. Sell → upload a photo → enter manual details → publish → refresh → confirm the listing remains.
3. Sample listing flow → inspect suggested fields → edit before publishing.
4. Messages → select a sample seller thread → edit a suggested reply → send locally → refresh → confirm it remains.
5. My listings → change availability/mark sold → verify the item no longer appears as available.
6. Test empty results, invalid forms, local-storage errors where practical, and the simulated failure fallback.
7. Check the phone layout, Tab order, Escape/cancel behavior, and visible focus.
8. Only reset **disposable demo data** after checking the confirmation. Reset deletes local demo work.
