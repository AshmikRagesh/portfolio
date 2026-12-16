<!--
Title: what changes, in plain words, starting with the area. Under ~70 characters.
  Good: "Folders: two items each, shelf stays on one row"
  Not:  "Updates", "Fix stuff", "WIP"
Keep one change per PR. If you need "and" in the title twice, split it.
-->

## What and why

<!-- Two or three sentences: what a visitor will notice, and why it's changing.
     Link the request or issue if there is one. -->

## Changes

<!-- What changed, grouped by area. Say what it does now, not how the code moved.
     Name new or renamed files only when a reviewer needs to know. -->

-

## Before and after

<!-- Screenshots or a short recording for anything visible. Use the same viewport for both. -->

| Before | After |
| --- | --- |
|  |  |

## How to review

<!-- The Vercel preview link appears below once it deploys. Give the exact path and steps. -->

1. Open the preview, go to …
2. …
3. Check on a phone width (375px) too.

## Checks

- [ ] `npx tsc --noEmit` and `npm run lint` pass
- [ ] `npm run build` passes (or the Vercel preview built)
- [ ] Checked at 375, 768, 1024 and 1440px, with no sideways scroll
- [ ] Keyboard works: tab order, visible focus, Escape closes anything that opens
- [ ] Reduced motion respected; sounds stay off when the navbar mute is on
- [ ] No console errors
- [ ] Sizes and spacing are multiples of 2 or 4px; DS tokens used, no one-off font sizes
- [ ] Copy unchanged unless this PR is about copy

## Risk and rollback

<!-- What could break, and for whom. How to undo it (usually: revert this PR). -->

## Not in this PR

<!-- Known gaps, placeholders and follow-ups, so nobody assumes they're done. -->
