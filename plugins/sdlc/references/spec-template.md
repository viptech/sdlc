---
type: feature            # feature | fix
stage: idea              # idea | requirements | ux | prototype | spec | implement | verify | review | done
stacks: []               # nestjs, react, react-native
prototype_approved: []   # stacks whose mockup, description or API examples the person approved
current_task:            # T3 while in progress, empty between tasks
sessions: []             # ids of the Claude Code sessions that worked on this, for the retro
source:                  # path of the original spec.md, when carried over from another repository
---

<!-- Translate headings and text into the person's language. Keep the keys above and the AC/T ids as they are.
     Leave out a section that does not apply. -->

# <Title>

## Idea
Who it is for, why, what is out of scope.

## Findings
Similar places in the code, what the change touches, the exact check and run commands, the baseline result.

## Requirements
Goal and how to tell that it worked. Roles. Now: R1, R2, … Later. Rules and exceptions. Out of scope.

## UX
The chosen variant, why, and what was rejected.

## Demo scenario
1. The user … → the app …

## Acceptance criteria
- **AC-1** (R1) When …, the app …

## API contract
Method, path, request, response, errors. Mark what is new and what breaks existing clients.

## Technical decision
What changes where, why this way, and what was rejected.

## Tasks
- [ ] **T1** <title> — AC-1 — stack — files — check command

## Open questions

## Decisions
- <decision> — <why> — <who: person | agent>

## Verification
| Criterion | Result | Evidence: what was seen, or the test |
|---|---|---|

## Review
