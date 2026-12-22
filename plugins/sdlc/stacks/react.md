# React (web)

The repository's own conventions win over this file. Read the installed versions from `package.json` first.

## Look for

- The bundler, router, server-data library, form library, store and component library. Never add a second one.
- **Two generations side by side** are normal in an older app. Follow what recently changed files use, and do not extend
  what is marked deprecated.
- How the API is called, how a lost login is handled, where types of requests and responses come from.
- Whether lint, types and tests really run: a config may not fit the installed version, or nothing may call it. Without
  the `react-hooks/exhaustive-deps` rule, check dependencies by eye.
- React Compiler: enabled in the build config, or only installed?
- Import alias, theme tokens, translation files.

## Structure

An existing app keeps its own layout. A new one starts with this, creating a folder only when there is something for it:

```
src/
  main.tsx                    start
  @api/<resource>.ts          calls only, one function per request, no React
                              (several backends: @api/<backend>/<resource>.ts)
  hooks/                      shared hooks, grouped by what they deal with
    api/<resource>/             useOrders.ts, useSaveOrder.ts, keys.ts
    store/  router/  ui/        useCurrentUser, useQueryFilter, useClickOutside
  @utils/<domain>/            shared functions: orders/, dates/, money/
    requester/                  the only transport: methods, errors, cancelling
  @components/<Name>/         shared: index.tsx, its styles, its own parts
  pages/
    Orders/
      index.tsx                 puts the page together, nothing more
      List/  Filter/  Item/     its large parts
      components/  hooks/       small parts and hooks used by this page only
      orderEditorStore.ts       its draft or model, if it needs one
    Settings/                   a section with nested pages
      index.tsx                 frame of the section: menu, <Outlet />
      pages/Users/              a nested page, built like any other page
  router/                     mirrors pages/
    index.tsx                   creates the router
    routes.tsx                  top level: joins the sections, 404, redirects
    orders.tsx                  a section without nested ones: one file
    settings/                   a section with nested ones: a folder
      index.tsx                   its frame, access check and child routes
      users.tsx
  template/                   frame of the app: App with providers, Header, Navigation
  store/                      client state shared by pages
  types/                      shared types; response schemas, with the types derived from them
  @data/  config/  assets/    constant data; settings; images, global styles and tokens
test/                         mirrors src/, plus helpers/ and fixtures/
```

- **Where a thing goes** is decided by who uses it today, not by who might. One page: in that page's folder. A second page
  needs it: move it to the shared folder in the same change. Only one user left: move it back.
- Requests and the hooks around them are the exception: always in `@api/` and `hooks/api/`, even with one user.
- **A request goes one of two ways:** page → `hooks/api/<resource>` → `@api/<resource>` → `@utils/requester`, or, in a
  complex scenario, page → model → `@api/<resource>` → `@utils/requester`. Pages and components never call `@api/`
  directly.
- **Imports go one way too:** router → pages → `@components` → hooks and `store/` → `@api` → `@utils`. A page never imports
  from another page; a section and its nested pages share through the section's own `components/` and `hooks/`. Shared components get
  data and handlers through props: no requests and no business rules inside.
- `hooks/` and `@utils/` are grouped by domain. No `helpers.ts` or `common.ts` that collects everything.
- **Router:** `router/settings/users.tsx` leads to `pages/Settings/pages/Users/`. When a section gets nested sections, its
  file becomes a folder with `index.tsx`, so imports stay the same. A parent joins its children and does not know their
  inner routes. The access check stands once, at the highest level that needs it. Pages are loaded lazily. No requests and
  no markup here.
- A page reads like a table of contents. Work that needs no JSX (calculations, mapping, parsing, checks) is a plain
  function in a `.ts` file without React, with its own test.
- Split a component when a part has its own state or meaning, not by line count. Past about 300 lines, look for that part.
- `index` offers what its own folder has. No file that re-exports a whole layer.
- Import through the alias; relative paths only inside the same folder tree.
- Folders of pages and components are PascalCase, and the component in `index.tsx` has the folder's name. Hooks are
  `useSomething`. Other files and folders are camelCase.
- Before changing a shared hook, component or type, search for every use of it.
- No new `any`, `@ts-ignore` or `as` that hides a mismatch. Type prefixes, export style and enums follow the repository.

## Data

**Requests**

- One HTTP client, and only the typed request functions call it.
- **Never guess the API.** Read the schema, the backend code or a real response: field names, the wrapper around the data,
  paging, what can be null. Convert and check it once, where it enters the app.
- `a?.b.c` still fails when `b` is missing.
- One owner for each request. None for a closed dialog or incomplete parameters.
- An outdated response must not overwrite a newer one: pass the abort signal, or ignore the late answer. Do not skip a
  request because another is running: the newest filter gets lost.
- When a command is repeated after a lost response, it carries the same idempotency key, if the API supports one.

**One place for each kind of data**

| What | Where |
|---|---|
| Server data: lists, details, dictionaries | the data library (TanStack Query) |
| Global: current user, permissions, screen size, theme, language | a store in `store/` |
| A draft: server data changed before saving outside a form, such as bulk edits or reordering | a store beside the page |
| Filters, sorting, page number | the URL, except personal data |
| Screen state shared by several components: selected rows, panels | a store beside the page |
| Fields of a form | the form library, not copied into a store |
| State of one component | `useState` |

- The current user and permissions are loaded once at the start, before the pages are shown, and live only in the store.
  Load them again after the profile or the rights change. Rights are checked by one shared function or hook.
- Screen size has one listener for the whole app and is used where behaviour changes. Spacing and columns are CSS.
- Sorting, filtering and counting loaded data is a calculation, not new state.
- A draft belongs to one entity id. A background reload does not overwrite it. Saving or cancelling clears it; a failed
  save keeps it.
- Cache keys come from one place per resource and are stable: no `new Date()` or random value in a key.
- **After a change, refresh every place that shows it:** the list, the details, counters, related screens. When a status
  is polled, refresh the data that depends on it too.

**Query hook or model**

- Showing a list or details, a simple form, a single action: hooks of the data library.
- Several dependent steps or requests, a draft with complex changes, one scenario across several components: a **model**, a
  Zustand store that holds the state, the actions and the calls of that scenario together.
- A model covers one scenario, not everything about an entity. It has no JSX, navigation or messages: the component decides
  about those.
- It calls `@api/` directly, not through hooks. It reads with `queryClient.fetchQuery` and the shared keys, and keeps only
  what the person changes. After saving it calls `queryClient.invalidateQueries` for everything the change touches.
- Every action has a waiting state cleared in `finally`, an error, and a guard against a second start. An answer for a
  closed or different entity is ignored.
- It has `reset()`, called on closing and on logout.

**Access**

- A lost login (401) is handled in one place, and never by the login requests themselves: that makes a loop.
- No permission (403) is a message, not a logout.
- Logout clears caches, stores with the user, permissions and drafts, and saved filters.

## State and effects

- What can be calculated from props or data is calculated while rendering, not copied into state.
- Another entity in the same form or panel: `key={entity.id}`, not an effect that resets fields.
- A closed dialog forgets everything: unmount its content, or reset values and errors to explicit defaults. If it has a
  model, call its `reset()`.
- Effects list all their dependencies. Never silence that rule; restructure instead. What a click causes belongs in the
  click handler.
- Effects clean up timers, listeners, debounced calls and requests. A debounced function is created once and calls the
  latest handler.
- Do not create components, wrappers or `lazy()` inside a render: each render makes a new type and loses its state.
- An element saved in state, such as `showDialog(<Confirm loading={loading} />)`, keeps its old props for ever.
- With React Compiler on, no `useMemo` or `useCallback` by habit; without it, only for a real cost or a stable reference.
- Store: read with a narrow selector, not the whole store. A selector that returns a new object or array is wrapped in
  `useShallow`: in Zustand 5 it can otherwise render in an endless loop.

## Every screen

- Loading, empty, error with a way out, and success are four different states. "Not loaded yet" is not `false`, `0` or
  "nothing found": no redirect and no "no access" until the answer is there.
- `0` is a value: no `count && …` in JSX and no truthy checks on numbers.
- A reload in the background does not unmount a form. Old rows shown while new ones load are not used for totals.
- **Every action:** a visible error, waiting state cleared in `finally`, the form stays open with its input after a
  failure, and every control that starts the same action is disabled meanwhile. `console.error` alone is not handling.
- **Forms:** changing a parent field clears the fields that depend on it. A chosen value stays visible even when the
  loaded options do not contain it. Buttons that do not submit have `type="button"`.
- **Filters, sorting and the page number live in the URL,** not in a store: reload, "Back" and a shared link keep them.
  What is temporary, such as selected rows, stays in the store. So does a search by personal data (name, phone, document
  number): addresses end up in browser history and server logs.
- **Lists:** a new filter goes back to page 1; an emptied last page goes to the last one that exists; changing one URL
  parameter keeps the others. Keys are ids, not indexes, when rows can change.
- **Permissions:** one check for the menu, the route and the button. The server decides; the interface only explains.
- **Dates:** a calendar day is a `YYYY-MM-DD` string and is never converted through UTC. The time zone is defined once.
- **Money:** the project's helper, not floating-point arithmetic.
- **Texts:** say what is wrong and what to do, without codes. New keys go into every language.
- Confirm only what cannot be undone, with a verb on the button and the focus on "Cancel".

## Look and accessibility

- First the project's own component, then the library's, with colours and spacing from tokens. Do not restyle a library
  through its internal class names.
- Styles follow the project. In a new app: a SCSS module beside the component, global styles and tokens in `assets/`, and
  `style={}` only for values calculated at run time.
- Real `button`, `a` and `label`. An error is linked to its field and announced. Colour is never the only sign.
- Everything works from the keyboard, focus is visible, Escape closes a dialog and returns the focus.
- Long text wraps or is cut (`min-width: 0` in flex). A wide table scrolls inside its panel, not the page. Popovers are
  not cut off by their container.

## Tests

- The project's runner with Testing Library, and the project's own helpers and providers. In a new app: Vitest.
- **What to test how:** plain functions and models without React (call the action, check the state, `reset()` after each
  test); pages by rendering them with a replaced network, the main scenario and a failure. Simple components without logic
  get no test of their own.
- Replace the network, not your own hooks. In a new app: MSW, so that the whole way through `@utils/requester` is tested.
- Find elements the way the project does. In a new app: `data-testid` named by purpose (`save-draft`) on what tests touch,
  or role and label. Never library classes, position or text that may change.
- `user-event`, `findBy…`, fixed time. No pauses, no large snapshots, no copy of the implementation in the test.
- Realistic data: lengths, ids and formats as in production, unique values so that a search finds one element.
- Cover the error, empty and repeated action, not only the happy path.
- A bug fix starts with a test that fails before the fix and passes after it. Then search for the same mistake elsewhere
  and fix it in the shared code.

## Run and verify

- Start the dev server and walk the scenario in the browser at three widths: about 1280 px (computer), 768 px (tablet) and
  390 px (phone). If `spec.md` says that the app is for computers only, use the smallest supported width instead of the
  last two.
- Check the console and failed requests after each step.
- Green tests say nothing about layout, translations or a wrong API contract: look at them.
- Try a long name, an empty list, a failed request, a second click, closing and reopening the dialog.
- Reload the page and press "Back": filters and the page number stay.
- After a change, open the other screens with the same data: they show the new values.
- Finish with a production build.

## Review

Use the sections above as the checklist. These mistakes really happen most often, so look for them first:

1. values left over from the previous entity or the closed dialog;
2. a screen that still shows old data after a change;
3. an API field, wrapper or parameter that does not exist as written, and missing null handling;
4. dates shifted by a time zone;
5. double or needless requests, late answers, timers without cleanup;
6. a missing effect dependency or an outdated closure;
7. an error the person never sees, or a button that waits for ever;
8. a model without `reset()`, without error handling, or that does not refresh the related queries.

In an app that follows the structure above, also:

- a copy of server data in a store that is neither a draft nor global state;
- a page or component that calls `@api/` directly, or a page that imports from another page.

Security:

- `dangerouslySetInnerHTML` without sanitising; links and redirects built from user input;
- tokens in `localStorage`, unless the app already works that way: then report it, do not rewrite it;
- secrets in client environment variables, which are public;
- permission checked only in the interface;
- personal data in the URL; form data, passwords or responses in the console.

## New app

Suggest this set and let the person confirm it. Read the generator's current help first.

- The official Vite template with React, TypeScript in strict mode with `noUncheckedIndexedAccess`, React Compiler on.
- React Router with lazily loaded pages. axios inside `@utils/requester`.
- TanStack Query for server data, Zustand for global state, drafts and models.
- Zod schemas for responses, checked at the API edge; types are derived from them.
- React Hook Form for every form. Inputs of a component library are connected through `Controller`; the library's own form
  state is not used.
- Day.js for dates. SCSS modules for styles. The component library is chosen in the design step.
- ESLint with the hooks rules as errors, no `any`, no `dangerouslySetInnerHTML`.
- Vitest with Testing Library and MSW.
