---
name: check
description: Checks an idea for a product or a function before any code is written - researches whether it exists and how it works, whether it is needed, what it takes and why it may fail, proposes better versions of it, and ends with a verdict and an analyst's requirements for the chosen one. Run with no arguments to continue an unfinished check.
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

Write `brief.md`: frontmatter `stage: research`, `choice:` (empty) and `kind: business | function | own use`; the idea in the person's own words;
the answers; the product's path if there is one; what would count as a success.

## 2. What exists, and what you already have

Dispatch at the same time:

- `idea:finder` → `research/existing.md`;
- `idea:product` → `research/product.md`, if the idea belongs to an existing product. What the product knows and when people open it
  is often the only thing that sets the idea apart, so it is studied before the idea is judged.

If something does the same for the same people in the same place, stop 🚦: show it in three lines and ask whether to go on, to change
the idea, or to end here. Otherwise tell the person the names it found and go on.

## 3. Research

Dispatch all of these **in one message, so that they run at the same time**:

- `idea:teardown` once for each product under "take apart", three to five, one of them from another
  country if there is one → `research/how-<name>.md`;
- `idea:demand` → `research/demand.md`; skip it when `kind` is own use;
- `idea:feasibility` → `research/feasibility.md`.

## 4. Critique

Dispatch `idea:skeptic` → `research/critique.md`. What it found wrong is corrected in the research file it came from, with a note.
Do not argue with it in its absence: if you disagree, both views go into the report.

## 5. Improvement

Dispatch `idea:improver` → `research/improvements.md`: three versions of the idea, built on what works for others and on what the
person's product already has.

## 6. Report

Write `report.md` yourself, from the files. The first page must be enough to decide:

- **Verdict,** one of four, and three or four sentences why:
  - **build** — only if none of the assumptions that would kill the idea is still open;
  - **check first** — the usual honest answer for something new: name the check, how long it takes and which result means go;
  - **change** — the idea as given does not hold, one of the versions below does: say which;
  - **do not build** — with the reason that decided it.

  For own use the bar is lower: is there something ready that is good enough, and is the effort worth it.
- **Does it exist:** a table of what was found: name, what it does, price, how it differs from the idea.
- **How they work:** a short paragraph for each one taken apart: the person's path, where the content comes from, what they earn on,
  what users complain about.
- **Why it makes sense, and why it may not:** the strongest arguments on both sides, each with its source.
- **What to take from others:** the finds from `improvements.md`, each with the product, the link and what it gives; what to avoid.
- **What your product already gives** (if there is one): what it knows, at which moment, and how the idea can use it.
- **How to make the idea better:** the three versions side by side in a table - what a person gets, what it uses, which weakness it
  removes, effort - then a short example for each and the recommended one with the reason. If yours would not differ from what
  exists, say so.
- **What it takes:** the hardest part, monthly costs, the ways to do it.
- **What must be true:** up to three assumptions, the cheapest check of each and the result that means stop.
- **What was not found out,** and what search on the web cannot show: whether people will really use it and pay.

Every number and every claim the verdict rests on has its link and mark, here too, not only in `research/`. No claim is stronger in
the report than in its source.

## 7. Choice 🚦

Set `stage: choice`. Tell the person the verdict and why; what exists, in a few lines; the best finds from others and from their own
product; the three versions, numbered, with your recommendation. Ask which one to take further: they may mix them, keep their
original idea against the advice, or stop here. End the turn and wait: requirements for a version nobody chose are wasted, so with
no person to answer you stop here too. Write the answer into `choice`.

## 8. Requirements

Dispatch `idea:analyst` → `requirements.md`. If the verdict was "do not build", only when the person asked for it.

Set `stage: done`. Then tell the person, in this order: what is needed for the first version; what to check before building and how;
the analyst's open questions that only they can answer; the paths of `report.md` and `requirements.md`.
If the `sdlc` plugin is there, give the command that takes it further, whole and ready to copy: `/sdlc:feature` for a function or
`/sdlc:design` for a new product, then the idea in one sentence, then "requirements: <path of requirements.md>". Do not start it.
