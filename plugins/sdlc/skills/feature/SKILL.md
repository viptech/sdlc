---
name: feature
description: Takes one feature from a raw idea to a verified local branch in a NestJS, React or React Native repository - idea, requirements, an optional clickable mockup, spec, tested code, live verification, review. Run with no arguments to continue an unfinished feature, or with the path of a spec.md to carry it into this repository.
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
- **A path to `spec.md`:** carry it over. Copy it into a new feature folder here and set `source`. The idea, requirements,
  criteria and API contract stay in force. Findings, technical decision and tasks are written again for this repository.
  `prototype_approved` stays valid only for the stacks it lists: a different UI stack gets its own choice of a mockup and its own stop. A
  contract change is a question to the person, and the summary reminds them to update the original.
- **An empty repository, or the person says "rewrite" or "redesign", and `docs/sdlc/design/ux.md` is missing:** the app
  needs a design first. Read and follow `<plugin>/skills/design/SKILL.md`, then return here with the first feature. A
  product with no UI needs only two steps of it, the requirements and the architecture: do them after step 1 here.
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
- Copy the scout's report into `findings.md` as it is.

Decide what to advise. In doubt take the lower row:

| What changes | Requirements | Mockup |
|---|---|---|
| Nothing visible | skip | do not ask: a short description of the behaviour |
| Backend only | yes | do not ask: example requests, responses and errors |
| A field, a button, a text or the order on an existing screen | skip | advise **none** |
| A new screen that follows one the app already has | yes | advise **none** |
| An existing screen looks or is arranged noticeably differently | skip | advise **"before → after"** |
| A new path or navigation, an element the app never had, money or deletion, several equally sensible ways | yes | advise **UX variants and a full mockup** |

## 3. Requirements and the choice of a mockup 🚦

If the table asks for requirements, dispatch `sdlc:analyst`. Questions whose answer would change the screens or the examples
are asked now, together 🚦, and the analyst writes the answers in. If there are none, do not stop: show the requirements
together with what comes next, and let one answer cover both. Show them as a short numbered list, "now" and "later", with
everything `(assumed)` pointed out.

Then, where the table does not say "do not ask", ask once about the mockup: your advice with the reason in one sentence,
naming the existing screen it follows; the description below, if you advise none; and the other options by number. "Yes"
takes the advice. If the person has already said "with" or "without a mockup", or `docs/sdlc/lessons.md` has a rule for it,
that is the choice: do not ask it again.

- **Without a mockup:** write into "Demo scenario" what the person will see, in three to seven lines: where it opens, what is
  on it and which existing screen it follows, the empty, error and limit cases, and the demo steps. This description is
  what gets approved, and it binds as a mockup would. Show it before asking; never take the choice alone as approval of a
  description the person has not seen. Skip step 4. If something outside it turns up later, offer a mockup for that part.
- **"Before → after"** or **a full mockup** without variants: step 4.
- **UX variants:** dispatch `sdlc:ux-designer`. Open `ux.html`, name the variants with their trade-offs and the
  recommendation, and ask which one, and whether the requirements are right. The person may mix the variants. Record the
  choice and what was rejected in "UX". Then step 4.

## 4. Mockup 🚦

Dispatch `sdlc:ui-designer`. Open `prototype.html`, walk through the demo scenario in a few lines, and ask what is
wrong. Repeat until the person approves. If the path itself is wrong and not the look, go back to step 3.

For a backend-only feature, write the examples into "Demo scenario" yourself and have them approved the same way.

On approval of the mockup, the description or the examples, add the stacks to `prototype_approved`, record the choice in
"Decisions" and commit the documents.

## 5. Architecture, only when it is needed, and spec

Dispatch `sdlc:architect` before the spec, naming the reason, when the feature brings one of these and the architecture
document does not already settle it:

- a module that others will depend on, or existing data that changes its meaning, place or owner;
- an external service;
- background work, realtime or offline synchronisation;
- an API change that breaks existing clients.

An ordinary feature that follows a pattern already in the code has none of them: skip the architect and do not mention it.
Decisions that are hard to undo come back as questions: ask them 🚦 and dispatch again with the answers. Otherwise tell the
person in two lines what was decided and go on.

Dispatch `sdlc:spec-writer`. No open questions: continue without a stop, telling the person in two or three lines what
will be built. Open questions: handle them as
"When to ask the person" says, the critical ones together as a stop, then dispatch again with the answers.

## 6. Implementation

Order: API contract, backend, clients. Give `sdlc:implementer` up to five related tasks of one stack at a time, and set
`current_task` as it moves. After each run check that the commits exist and the tasks are ticked.

## 7. Verification

If the live run will take more than about half an hour, do step 8 first: the reviewer needs minutes, and every fix made
after the run repeats part of it. Then announce the run as "Long runs" says and dispatch `sdlc:verifier` with "short" or
"full". Send what failed to `sdlc:implementer`. Every fix made after the run, however small, then goes to the reviewer as a
diff and to the verifier for only the failed rows and the screens it touched. The implementer's own check does not replace
this.

If a visible change was made without a mockup, tell the verifier to keep its screenshots. Open them for the person, say that
changing the look now is normal, and go on without waiting. Delete them after the summary.

Behaviour the person changes after the verifier has run, here or in a later step, is verified again too: update its
criterion, then dispatch the verifier for only the changed rows and their screens.

A failure seen only by the test tool, or only in a development build, is a question first: fix it now, or record it. If
not a single criterion was seen working live, ask the person: help to start the app, or accept it as it is.

## 8. Review

Dispatch `sdlc:reviewer` with the base branch and "round 1 of 3". If the feature or fix touches signing in, permissions,
personal data, payments, uploaded files or an external service, dispatch `sdlc:security` at the same time, naming which;
both only read. Otherwise skip it.

Send the blocking findings of both together to `sdlc:implementer`, repeat step 7, then dispatch whoever had them again with
only the fix diff and the earlier findings. After round 3, open blocking findings go to the person. Advice
does not hold the feature up: what of it stays unfixed is asked in the summary.

## 9. Documents and summary

First bring the documents that already exist in line with what was really built, changing only what is now untrue or
missing:

- `docs/sdlc/requirements.md`: requirements this feature added or changed; mark the ones that now work as done;
- the architecture document: modules, data, access and external services;
- the feature list in `docs/sdlc/design/ux.md`: tick this feature;
- the repository's README and its rules for agents, only if running, configuration (names, never values) or commands
  changed; a changelog, only if the repository keeps one.

Do not start a new document for this. Then run the recorded check commands yourself. Only when they are green, apart from what the baseline already had, and no
criterion failed, set `stage: done` and commit. A `failed` row in `verification.md` blocks it: `sdlc:verifier` verifies that row again, or
the person accepts it and the row says so. Then tell the person, briefly:

- the branch, and what now works;
- each requirement with its criteria and how they were checked, naming plainly what was **not** seen live or only covered by a test;
- which documents were updated;
- the decisions made without them, and for each unconfirmed question what to say to change it;
- everything an agent noticed that was neither fixed nor accepted by the person, each as a question: fix it, record it,
  or leave it;
- that nothing was pushed.

## 10. Retro

After the summary, read and follow `<plugin>/skills/retro/SKILL.md` for this feature. It only proposes; the feature is
finished either way.
