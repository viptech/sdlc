---
name: retro
description: Studies a finished sdlc session - what the person had to correct, where rules were broken, what was redone or wasted - and proposes concrete improvements to the project's rules or to the plugin itself. Applies only what the person approves. Runs at the end of a feature or fix; run it by hand for an unfinished or older session, or to apply a saved retro.md.
argument-hint: "[session id | path to session.jsonl | path to retro.md]"
disable-model-invocation: true
---

# /sdlc:retro

Request: $ARGUMENTS

Plugin root: `${CLAUDE_PLUGIN_ROOT}`. In every plugin file, `<plugin>` means this path. Session id: `${CLAUDE_SESSION_ID}`.

Read `<plugin>/references/orchestration.md` first. Its rules apply here.

## 1. What to study

- **A path to `retro.md`:** go to step 3 with its proposals that are still open.
- **A session id or a log path:** that session.
- **Nothing:** the sessions listed in `sessions` of the current feature's `spec.md`, or of `docs/sdlc/design/ux.md` when
  only a design was made, or this session if there is neither.

Find `<source>`, the repository where the plugin is developed. Run `echo "$SDLC_PLUGIN_REPO"`; if it is empty, `<source>`
is the current repository when that is the plugin's own, or the one that holds `<plugin>` when its path does not contain
`/plugins/cache/`. Otherwise there is none: `<plugin>` is an installed copy, and the next update erases any edit.

## 2. Analysis

Dispatch `sdlc:retro-analyst` with the sessions, the feature folder and `<source>`. Do not add your own opinion of how it
went. Save the report as `retro.md` in the feature folder, or as `docs/sdlc/retro-<YYYY-MM-DD>.md` when there is no
feature, with every proposal marked `open`.

With a `<source>`, also take the `plugin` proposals still `open` in earlier `docs/sdlc/**/retro.md` of this project.
Compare each with the files in `<source>`: what they already say is marked `applied (plugin <version>)`, the rest is shown
with the new ones.

Show the person the proposals, numbered, in two or three lines each: the problem, the change, where it goes. Say what
worked. If there is nothing to improve, say that in one line and stop.

## 3. The choice 🚦

Ask which to apply: "yes" for all, numbers for some, "no" for none. When there are `plugin` proposals and a `<source>`,
the question itself says that they will be committed and pushed to the plugin's repository, names it, and says whether it
is public. A proposal that removes a stop, loosens a check or grants permissions is not part of "yes": ask about it
separately, by its number.

Nothing is applied before the answer, and only what was chosen is applied. Mark each proposal in `retro.md` as `applied`,
`rejected` with the reason, or `open`.

- **`project`:** write the rule into `docs/sdlc/lessons.md`, one or two lines each. Merge with a similar rule and delete
  what is out of date: the file stays under 40 lines, because every agent reads it.
- **`environment`:** show the exact setting. The person applies it.
- **`plugin`:** release it as step 4 says. Without a `<source>` leave it `open`, and say that it can be applied by setting
  `SDLC_PLUGIN_REPO` to a clone of the plugin's repository.

Commit `retro.md` and `lessons.md` in the project like other documents, and never push the project. Never open an issue.

## 4. Release of plugin changes

Do it yourself, in `<source>`, with `git -C <source> …`, so that the person does not have to leave their project.

1. **Is it free?** `git -C <source> status --porcelain` is empty, its default branch is checked out, and after `git fetch`
   there are no commits that were not pushed. If it is only behind, `git merge --ff-only`. Anything else means that someone
   is working there: change nothing, leave the proposals `open`, and say that the next retro will offer them again.
2. **Edit** the files the proposals name. First read the whole file: change or shorten the rule that is there rather than
   adding a second one. The text is general: no names of projects, companies or people, no code, paths or product details
   from this project.
3. **Version** in `plugin.json`, and wherever else the repository names the current one: the last number for wording, the
   middle one for new behaviour.
4. **Check.** `claude plugin validate <plugin folder> --strict`, the repository's own tests, and read the whole
   `git diff`: only the approved changes, nothing private. A hook of the current project may have reformatted the files;
   undo that. If a check cannot be made green, restore the files you edited, leave the proposals `open` and say why.
5. **Commit and push.** Show the diff. Commit the files by name in the repository's style, then, in a separate command,
   push the default branch. Never `--force`. If a hook refuses the commit, do not work around it: unstage and restore the
   files you edited, so that the repository stays free, leave the proposals `open` and quote the refusal. If the push is
   refused, stop and say that the commit exists only locally.
6. **Update this project,** from the directory where the plugin is enabled: `claude plugin marketplace update
   <marketplace>`, then `claude plugin update <plugin name>@<marketplace> --scope <where it is enabled>`. The marketplace
   name is in `<source>/.claude-plugin/marketplace.json`.
7. **Mark** the proposals `applied (plugin <version>)` only after the push succeeded.

Tell the person in a few lines: the version, what changed, that the new rules were not tried on a real feature yet, and
that they work from the next session.
