---
name: retro
description: Studies a finished sdlc session - what the person had to correct, where rules were broken, what was redone or wasted - and proposes concrete improvements to the project's rules or to the plugin itself. Applies only what the person approves. Runs at the end of a feature or fix; run it by hand for an unfinished or older session, or to apply a saved retro.md inside the plugin's repository.
argument-hint: "[session id | path to session.jsonl | path to retro.md]"
disable-model-invocation: true
---

# /sdlc:retro

Request: $ARGUMENTS

Plugin root: `${CLAUDE_PLUGIN_ROOT}`. In every plugin file, `<plugin>` means this path. Session id: `${CLAUDE_SESSION_ID}`.

Read `<plugin>/references/orchestration.md` first. Its rules apply here.

## 1. What to study

- **A path to `retro.md`:** go to step 3 with its `plugin` proposals that are still open.
- **A session id or a log path:** that session.
- **Nothing:** the sessions listed in `sessions` of the current feature's `spec.md`, or of `docs/sdlc/design/ux.md` when
  only a design was made, or this session if there is neither.

## 2. Analysis

Dispatch `sdlc:retro-analyst` with the sessions and the feature folder. Do not add your own opinion of how it went. Save
the report as `retro.md` in the feature folder, or as `docs/sdlc/retro-<YYYY-MM-DD>.md` when there is no feature, with
every proposal marked `open`.

Show the person the proposals, numbered, in two or three lines each: the problem, the change, where it goes. Say what
worked. If there is nothing to improve, say that in one line and stop.

## 3. The choice 🚦

Ask which to apply: "yes" for all, numbers for some, "no" for none. Nothing is applied before the answer, and only what
was chosen is applied. Mark each proposal in `retro.md` as `applied`, `rejected` with the reason, or `open`.

- **`project`:** write the rule into `docs/sdlc/lessons.md`, one or two lines each. Merge with a similar rule and delete
  what is out of date: the file stays under 40 lines, because every agent reads it.
- **`environment`:** show the exact setting. The person applies it.
- **`plugin`:** look at where `<plugin>` is.
  - The path contains `/plugins/cache/`: it is an installed copy, and the next update erases any edit. Leave the
    proposal `open`, and say that running `/sdlc:retro <path to this retro.md>` in the plugin's own repository applies
    it.
  - Otherwise, or when the current repository is the plugin's own: edit the files there and run `claude plugin validate
    <plugin folder> --strict`. If the change can be checked by an eval, add or update the case, and say that running it
    costs tokens. Show the diff.

Commit `retro.md` and `lessons.md` in the project like other documents. Commit plugin changes only when the person asks.
Never push and never open an issue.
