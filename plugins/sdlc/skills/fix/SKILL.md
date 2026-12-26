---
name: fix
description: Short path for a bug in a NestJS, React or React Native repository - reproduce, find the root cause, write a test that fails because of it, fix, verify live, review.
argument-hint: "<what is wrong>"
disable-model-invocation: true
---

# /sdlc:fix

Bug: $ARGUMENTS

Plugin root: `${CLAUDE_PLUGIN_ROOT}`. In every plugin file, `<plugin>` means this path. Session id: `${CLAUDE_SESSION_ID}`.

Read `<plugin>/references/orchestration.md` first. Its rules apply here, except the stop before code: a fix has none.

1. **Cause.** Create the folder, `spec.md` with the bug, and `progress.md`, as in step 1 of
   `<plugin>/skills/feature/SKILL.md`, with `type: fix`. Dispatch `sdlc:scout` to reproduce the bug and
   trace it to the root cause, with the check commands and the baseline. Not reproduced: ask the person for what is
   missing. Do not guess a fix.
2. **Branch and `spec.md`** as in step 2 of the feature process, with `stage: implement`. The findings go into `findings.md`; in `spec.md` fill in only: the bug,
   findings, the reproduction steps as the demo scenario, one criterion, one task.
3. **Compare with an earlier spec**, if `docs/sdlc/` has one for this place. The code broke a criterion: fix the code.
   The criterion was wrong or missing: show the person "before → after" and correct that spec too.
4. **Fix.** Dispatch `sdlc:implementer`: first a test that fails because of this cause, then the smallest fix at the
   cause, covering every caller of the changed code. If the fix changes intended behaviour, ask the person first.
5. **Verify** as in step 7 of the feature process: the verifier repeats the reproduction steps, and the bug must be gone.
6. **Review, summary and retro** as in steps 8 to 10 of the feature process.
