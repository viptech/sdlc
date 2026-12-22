# React (web)

The repository's own conventions win over this file. Read the installed versions from `package.json` first.

## Look for

- The bundler, router, server-data library, form library and store. Use what is installed; never add a second one.
- The component library, theme and tokens. Find the existing button, field, dialog and table before making one.
- How API calls are made: a generated client, a shared wrapper, error and login handling.
- Whether React Compiler is on. Whether texts go through translation files.

## Code

- Small components in the project's layout. Compose; do not add a flag for every case.
- Derived values are computed while rendering, not kept in state.
- Effects synchronise with something outside React. What happens because of a click belongs in the click handler.
- An effect that fetches must ignore an outdated answer (`ignore` flag or abort) and clean up.
- Do not silence the hooks lint rule; fix the dependencies.
- With React Compiler on, do not add `useMemo` or `useCallback` by habit. Without it, add them only for a real cost.
- Server data belongs to the data library. After a change, refresh or update what became outdated.
- Filters, tabs, search and pages that people share or return to belong in the URL.
- Stable keys, not the index, for lists that change.

## Every screen

- Loading, empty, error with a way to retry, and success. A submit button cannot be pressed twice.
- Real `button`, `a` and `label`. Dialogs hold focus, close with Escape and return focus.
- Works from the keyboard and on a narrow window. Long texts do not break it.

## Tests

- The project's runner with Testing Library. Find elements the way a person does: role and name, label, text. Test ids
  come last.
- `user-event` for interaction. Replace the network at its edge with what the project uses, such as MSW.
- Wait for a result (`findBy…`), never for a number of milliseconds.
- Check what the user sees, not internal state. No large snapshots.
- An end-to-end test only if the project already has such tests.

## Run and verify

Start the dev server and walk the scenario in the browser at a wide and a narrow width (about 1280 and 390 px). Check the
console and failed requests after each step. Trigger the empty and error states for real where possible. Finish with a
production build: it catches what the dev server forgives.

## Review

- `dangerouslySetInnerHTML` without sanitising. A link or redirect built from user input.
- Login tokens in `localStorage`, unless the app already works that way: then report it, do not rewrite it.
- Secrets in client environment variables: everything in the bundle is public.
- Access checked only in the interface and not by the API.
- State that repeats props or server data and goes out of date. A missing refresh after a change.
- Errors that are swallowed and leave the screen loading forever.

## New app

Use the official generator of the chosen tool with TypeScript, for example Vite's React template. Read its current help
first. Agree router, data library, styling and test runner with the person.
