---
name: design
description: Designs an application that is new or being rewritten, before any code - screen map and navigation as grey wireframes, three visual directions to choose from, then key screens, components and tokens. Use for a new app, a rewrite or a redesign, not for a single feature.
argument-hint: "[app idea]"
disable-model-invocation: true
---

# /sdlc:design

Request: $ARGUMENTS

Plugin root: `${CLAUDE_PLUGIN_ROOT}`. In every plugin file, `<plugin>` means this path. Session id: `${CLAUDE_SESSION_ID}`.

Read `<plugin>/references/orchestration.md` first. Its rules apply here. Everything goes to `docs/sdlc/design/`, and no
application code is written in this process. State lives in the frontmatter of `ux.md`:
`stage: brief | ux | direction | screens | done`, and `sessions`, the ids of the sessions that worked on it. Create it with
`progress.md` beside it as soon as the brief is clear. If it exists and is not `done`, continue from that stage as
"Resuming" in the orchestration rules says.

UX answers "is it easy to use", UI answers "how does it look". UX is settled first, in grey, so that colour does not
distract from the steps.

## 1. Brief

Learn who uses the app, the two or three things they mainly do, the character it should have, and the platforms. Ask one
question at a time. Take references, brand material or screenshots if the person has them. In a directory without git,
ask before running `git init`.

## 2. What exists today (rewrite only)

Dispatch `sdlc:scout` to list the current screens, actions and states. Show the person what **stays, changes and
disappears**. An existing function never disappears silently: each one is a question.

## 3. UX 🚦

Dispatch `sdlc:ux-designer` for the app: screen map, main paths, navigation, wireframes of the key screens. Show and
adjust until the person approves the structure.

## 4. Visual direction 🚦

Dispatch `sdlc:ui-designer` for three directions, all on the same main screen with the same content. The person picks one
or mixes them.

## 5. Key screens 🚦

Dispatch `sdlc:ui-designer` for three to five key screens with all their states, the components and the tokens. Show and
adjust until approved. Other screens are designed later, with the feature that needs them, when more is known.

## 6. Order of features

Write the feature list into `ux.md`, in build order. The first is a skeleton of the app with one real screen. It is made
with the official generator of each stack: read the generator's current help before running it. The person confirms the
stack, versions and libraries first, because these are new dependencies.

Set `stage: done`, commit, and offer to start the first feature with `/sdlc:feature`.
