---
name: check
description: Checks an idea for a product or a function before any code is written - researches whether it exists and how it works, whether it is needed, what it takes and why it may fail, and ends with a verdict and an analyst's requirements. Run with no arguments to continue an unfinished check.
argument-hint: "[idea]"
disable-model-invocation: true
---

# /idea:check

Request: $ARGUMENTS

Plugin root: `${CLAUDE_PLUGIN_ROOT}`. Read `${CLAUDE_PLUGIN_ROOT}/references/research.md` first: you answer for its rules in
the report.

The result is a decision, not a product. **Write no code,** no mockups and no technical design, and change nothing outside the
idea's folder. Talk and write in the person's language. Your job is an honest answer: "do not build this" is as good a result as
"build it", and cheaper.

Everything is in `docs/ideas/<YYYY-MM-DD>-<slug>/`: `brief.md`, `research/`, `report.md`, `requirements.md`. The files are the
state: without arguments, find the newest folder whose `brief.md` does not say `stage: done`, tell the person what is there and go
on with the first step whose file is missing or says it is partial. Do not commit.

Agents are named `idea:<name>`. Give them the folder and paths, not retellings, and the exact file to write. Each has its own model;
do not pass another. Tell the person in one line when a step starts and what the previous one found. An agent that returns
`partial` is sent again once, with what is missing; after that the gap is named in the report.

## 1. Idea

If the current directory holds a product the idea belongs to, read its README, its rules for agents and `docs/sdlc/requirements.md`
or similar: do not ask what they answer.

Then ask what is still open, **at most five questions in one message,** each with your guess, so that "yes" is enough:

- for whom, and in which situation the need arises;
- what it is for: a business, a function that makes an existing product better, or something for oneself;
- which country and language;
- what is fixed: money, time, people, something that must not change;
- what the person already knows: competitors, conversations with users, agreements.

Skip those already answered. With no person to answer (a non-interactive run), take your guesses, mark them `[assumption]` and go on.

Write `brief.md`: frontmatter `stage: research` and `kind: business | function | own use`; the idea in the person's own words;
the answers; the product's path if there is one; what would count as a success.

## 2. Does it exist

Dispatch `idea:finder` → `research/existing.md`.

If something does the same for the same people in the same place, stop 🚦: show it in three lines and ask whether to go on, to change
the idea, or to end here. Otherwise tell the person the names it found and go on.

## 3. Research

Dispatch all of these **in one message, so that they run at the same time**:

- `idea:teardown` once for each product under "take apart", three to five → `research/how-<name>.md`;
- `idea:demand` → `research/demand.md`; skip it when `kind` is own use;
- `idea:feasibility` → `research/feasibility.md`.

## 4. Critique

Dispatch `idea:skeptic` → `research/critique.md`. What it found wrong is corrected in the research file it came from, with a note.
Do not argue with it in its absence: if you disagree, both views go into the report.

## 5. Verdict

Write `report.md` yourself, from the files. The first page must be enough to decide:

- **Verdict,** one of four, and three or four sentences why:
  - **build** — only if none of the assumptions that would kill the idea is still open;
  - **check first** — the usual honest answer for something new: name the check, how long it takes and which result means go;
  - **change** — the idea as given does not hold, a neighbouring one does: say which;
  - **do not build** — with the reason that decided it.

  For own use the bar is lower: is there something ready that is good enough, and is the effort worth it.
- **Does it exist:** a table of what was found: name, what it does, price, how it differs from the idea.
- **How they work:** a short paragraph for each one taken apart: the person's path, where the content comes from, what they earn on,
  what users complain about.
- **Why it makes sense, and why it may not:** the strongest arguments on both sides, each with its source.
- **How yours would differ.** If it would not, say so.
- **What it takes:** the hardest part, monthly costs, the ways to do it.
- **What must be true:** up to three assumptions, the cheapest check of each and the result that means stop.
- **What was not found out,** and what search on the web cannot show: whether people will really use it and pay.

Every number and every claim the verdict rests on has its link and mark, here too, not only in `research/`. No claim is stronger in
the report than in its source.

## 6. Requirements

Unless the verdict is "do not build", dispatch `idea:analyst` → `requirements.md`. After "do not build" offer it and do not do it
unasked.

Set `stage: done`. Then tell the person, in this order: the verdict and why; what exists and how it works, in a few lines; what is
needed for the first version; the next step, one; the analyst's open questions that only they can answer; the paths of both files.
If the `sdlc` plugin is there, give the command that takes it further, whole and ready to copy: `/sdlc:feature` for a function or
`/sdlc:design` for a new product, then the idea in one sentence, then "requirements: <path of requirements.md>". Do not start it.
