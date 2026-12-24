---
name: feature
description: Takes one feature from a raw idea to a verified local branch in a NestJS, React or React Native repository - idea, UX variants, clickable prototype, spec, tested code, live verification, review. Run with no arguments to continue an unfinished feature, or with the path of a spec.md to carry it into this repository.
argument-hint: "[idea | path to spec.md]"
disable-model-invocation: true
---

# /sdlc:feature

Request: $ARGUMENTS

Plugin root: `${CLAUDE_PLUGIN_ROOT}`. In every plugin file, `<plugin>` means this path. Session id: `${CLAUDE_SESSION_ID}`.

Read `${CLAUDE_PLUGIN_ROOT}/references/orchestration.md` now. Its rules apply to every step below.

## Where to start

- **No request:** look in the current branch for `docs/sdlc/*/spec.md` whose `stage` is not `done`. Several: ask which. None:
  ask for the idea. One: read it and its `progress.md`, and follow "Resuming" in the orchestration rules. Your first
  output after reading is a message to the person: "Stopped at …, already done: …, next: …". Only then dispatch.
  For `type: fix`, follow `<plugin>/skills/fix/SKILL.md`.
- **A path to `spec.md`:** carry it over. Copy it into a new feature folder here and set `source`. The idea, criteria and
  API contract stay in force. Findings, technical decision and tasks are written again for this repository.
  `prototype_approved` stays valid only for the stacks it lists: a different UI stack gets its own prototype and stop. A
  contract change is a question to the person, and the summary reminds them to update the original.
- **An empty repository, or the person says "rewrite" or "redesign", and `docs/sdlc/design/ux.md` is missing:** the app
  needs a design first. Read and follow `<plugin>/skills/design/SKILL.md`, then return here with the first feature. A
  product with no UI skips this: agree the stack with the person and continue.
- **Otherwise:** step 1.

## 1. Idea

Understand who it is for, why, and what is out of scope. Ask one question at a time and only what the request leaves
open. If a smaller version would do the job, or the feature is not worth building, say so with the reason.

When it is clear, and before any agent runs, create `docs/sdlc/<YYYY-MM-DD>-<slug>/` with `spec.md` from
`<plugin>/references/spec-template.md` (`stage: idea`, the "Idea" section filled in) and `progress.md`.

## 2. Findings

Dispatch `sdlc:scout` with the idea. If the repository has code but none of the three stacks, say so and stop.

Then create the branch. The feature folder moves to it as it is:

- Uncommitted changes that are not yours: ask what to do with them. Do not touch them.
- Branch off the main branch, named the way the repository names branches. If the person is on another branch, ask which
  one to start from.
- Copy the scout's report into "Findings" of `spec.md` as it is.

Say the design level out loud. The person may raise or lower it:

| What changes | UX (step 3) | Prototype (step 4) |
|---|---|---|
| Nothing visible | skip | skip; confirm a short description of the behaviour |
| Backend only | skip | example requests, responses and errors |
| A detail on an existing screen | skip | "before → after" |
| A new screen, a new path, or something the app never had | 2–3 variants | full prototype |

## 3. UX 🚦

Dispatch `sdlc:ux-designer`. Open `ux.html`, name the variants with their trade-offs and the recommendation, and ask
which one. The person may mix them. Record the choice and what was rejected in "UX".

## 4. Prototype 🚦

Dispatch `sdlc:ui-designer`. Open `prototype.html`, walk through the demo scenario in a few lines, and ask what is
wrong. Repeat until the person approves. If the path itself is wrong and not the look, go back to step 3.

For a backend-only feature, write the examples into "Demo scenario" yourself and have them approved the same way.

On approval, add the stacks to `prototype_approved` and commit the documents.

## 5. Spec

Dispatch `sdlc:spec-writer`. No open questions: continue without a stop, telling the person in two or three lines what
will be built. Open questions: ask them together 🚦, then dispatch again with the answers.

## 6. Implementation

Order: API contract, backend, clients. Give `sdlc:implementer` up to five related tasks of one stack at a time, and set
`current_task` as it moves. After each run check that the commits exist and the tasks are ticked.

## 7. Verification

Announce the run as "Long runs" says. Dispatch `sdlc:verifier` with "short" or "full". Send what failed to
`sdlc:implementer`, then dispatch the verifier again for only the failed rows and the screens the fix touched. The
implementer's own check does not replace this.

Behaviour the person changes after the verifier has run, here or in a later step, is verified again too: update its
criterion, then dispatch the verifier for only the changed rows and their screens.

A failure seen only by the test tool, or only in a development build, is a question first: fix it now, or record it. If
not a single criterion was seen working live, ask the person: help to start the app, or accept it as it is.

## 8. Review

Dispatch `sdlc:reviewer` with the base branch and "round 1 of 3". Send blocking findings to `sdlc:implementer`, repeat
step 7, then review again with only the fix diff and the earlier findings. After round 3, open blocking findings go to
the person.

## 9. Summary

Run the recorded check commands yourself. Only when they are green, apart from what the baseline already had, and no
criterion failed, set `stage: done` and commit. A `failed` row in "Verification" blocks it: that row is verified again, or
the person accepts it and the row says so. Then tell the person, briefly:

- the branch, and what now works;
- each criterion and how it was checked, naming plainly what was **not** seen live or only covered by a test;
- the decisions made without them;
- that nothing was pushed.

## 10. Retro

After the summary, read and follow `<plugin>/skills/retro/SKILL.md` for this feature. It only proposes; the feature is
finished either way.
