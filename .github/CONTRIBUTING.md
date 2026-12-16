# How changes get in

Every change goes through a pull request: build it on a branch, open a PR, look at the
preview, then merge. Nothing is committed straight to `dev` or `main`.

## Branches

| Branch | What it is |
| --- | --- |
| `main` | What's live. Changes only through a release PR from `dev`. |
| `dev` | The next release. Changes only through PRs from work branches. |
| `area/short-name` | One change. Branched from `dev`, deleted after merge. |

Name work branches after the area and the change, in lowercase with hyphens:
`folders/taste-notes-redesign`, `case-study/tcs-search-copy`, `fix/navbar-overlap`.

## Commits

- One logical step per commit, so each one could be reverted on its own.
- Subject line: the area, a colon, then what changed in plain words, under ~70 characters.
  `Folders: rename Board games to Games`
- Body (when it helps): what a visitor sees now and why. Wrap at ~72 characters.

## Pull requests

1. **Open it when the change is done**, into `dev`. Open it as a draft if you want early
   eyes on it.
2. **Fill in the template**: what and why, changes, before and after, how to review,
   checks, risk, and what's left out. Write for someone who hasn't seen the conversation.
3. **Keep it small and about one thing.** A reviewer should be able to read the whole diff
   in one sitting. Split unrelated fixes into their own PRs.
4. **Review on the Vercel preview**, not just the diff. Every PR gets its own preview URL.
5. **Show it.** Any visible change gets before and after screenshots at the same viewport
   (desktop 1440px and phone 375px at least), taken from `dev` and from the branch. Keep
   them on the `pr-assets` branch under `pr-<number>/` and link them from the PR. That
   branch is never merged and never deployed, so images stay out of the site's history.
6. **Fix review comments with new commits** (no force-pushing during review), then reply
   to each comment with what changed.

## Merging

- **Work branch into `dev`: squash and merge.** One commit per PR on `dev`, titled with the
  PR title, so `dev` reads like a changelog. Delete the branch afterwards.
- **`dev` into `main` (a release): merge commit, never squash**, so the two branches don't
  drift apart. Title it `Release: …` and list the PRs it carries.
- Merge only after the preview has been checked and every box in the template is ticked
  or explained.

## Undoing a change

Use GitHub's **Revert** button on the merged PR. That opens a new PR that undoes it, which
goes through the same review. Don't rewrite history on `dev` or `main`.
