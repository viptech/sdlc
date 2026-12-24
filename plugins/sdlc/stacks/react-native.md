# React Native

The repository's own conventions win over this file. Read the installed versions from `package.json` first.

**Read `react.md` in the same folder too:** its sections "Data" and "State and effects" apply here, and from "Every screen"
the rules on actions, permissions, dates and money. Where the two files differ, this one wins; what is about the URL, CSS
and the browser does not apply.

## First: which kind of project

| Signs | Kind | Native code |
|---|---|---|
| `expo`, and `ios/` and `android/` are missing or not tracked by git | Expo, generated native projects | Never edit `ios/` or `android/`: the next prebuild erases it. Use the app config and config plugins |
| `expo`, and `ios/` and `android/` are tracked by git | Expo with its own native code | Edit native files; do not run `prebuild --clean` |
| no `expo` | Bare | Edit native files |

`git ls-files ios android` answers it.

## Look for

- The versions of Expo and React Native, the navigation (Expo Router or React Navigation), storage, the way of styling, and
  whether the app runs in Expo Go or needs its own build.
- **Two generations side by side** are normal in an older app. Follow what recently changed files use.
- How it is built and signed: on the person's machine, with fastlane or with EAS. Do not change the existing way.
- Patches of libraries (`patches/`): updating a package can break them.
- Separate builds, such as test, production or another store, and what differs in them.
- Whether lint, types and tests really run.

## Structure

An existing app keeps its own layout. A new one starts with this, creating a folder only when there is something for it:

```
src/
  app/                        Expo Router: routes only
    _layout.tsx                 providers, protection of the login
    (auth)/login.tsx            a few lines: shows the screen
    (tabs)/home.tsx
    orders/[id].tsx
  screens/                    the screens themselves, mirror the routes
    Orders/
      index.tsx                 puts the screen together, nothing more
      components/  hooks/       used by this screen only
      screens/Edit/             a nested screen, built like any other
  @api/<resource>.ts          calls only, one function per request, no React
  hooks/                      shared hooks, grouped by what they deal with
    api/<resource>/             queries and mutations
  stores/                     client state shared by screens
  components/<Name>/          shared: index.tsx, <Name>.styles.ts, its own parts
  services/<name>/            what the device can do: notifications, camera, storage
  utils/<domain>/             shared functions: requester/, dates/, money/
  theme/                      colours, spacing, fonts
  translate/  constants/  types/  config/
assets/                       icons, fonts, images
plugins/                      the app's own config plugins, if any
modules/                      the app's own native modules, if any
test/                         mirrors src/, plus e2e/, helpers/ and fixtures/
app.json
```

- **A route file is thin:** it reads the parameters and shows a screen. The screen, its requests and its styles live in
  `screens/`.
- Only routes live in `app/`: Expo Router treats every file there as one. Tests stay out of it too.
- Screens behind the login are protected once, with `Stack.Protected` in `_layout.tsx`, not by a check in every screen.
- **A request goes one way:** screen → `hooks/api/<resource>` or, in a complex scenario, a store model → `@api/<resource>` →
  `utils/requester`. Screens and components never call `@api/` directly.
- Native features are called only through `services/`, so tests replace them in one place.
- Something moves to a shared folder when a second screen needs it, not before. A screen never imports from another one.
- `ios/` and `android/` are generated: not in git and never edited by hand.
- A bare app has the same structure, with `routing/` and React Navigation instead of `app/`, and its native folders in git.

## Code

- No web-only APIs: no `window`, `document` or `localStorage`, unless in a `.web` file.
- Small platform differences with `Platform.select`; separate `.ios` and `.android` files only when the layout differs.

## Data and offline

The kinds of data, models and refreshing after a change are as in `react.md`, "Data". What differs on a phone:

**Where to keep it on the device**

| What | Where |
|---|---|
| Tokens and keys | secure storage (`expo-secure-store` or the keychain) |
| Settings: theme, language | ordinary storage (`expo-sqlite/kv-store` or AsyncStorage) |
| Lists, dictionaries, the profile | the TanStack Query cache, no copies made by hand |
| A lot of data searched without a network | an SQLite database |

- Secure storage holds only small values: iOS may refuse one above about 2 KB. Handle a failed write.
- **On iOS secure storage can survive removing the app.** On the first start after an installation, clear the old login; the
  mark of the first start is in ordinary storage, which is removed with the app.
- Personal data never goes to unprotected storage or to logs. This includes a query cache saved to disk.
- Logout clears everything: the token, the query cache, the stores and what was saved to disk.

**Requests**

- **`QueryClient` is created once, outside components.** Inside one, the cache is lost on a new render, such as a change of
  theme.
- Connect the network state (`onlineManager`) and the return from the background (`focusManager` with `AppState`) once for
  the whole app: on a phone TanStack Query does not know about them by itself.
- Returning to a screen refreshes stale data: the previous screen in a stack stays mounted and does not reload by itself.
- Every request has a timeout. Without a token, send no `Authorization` header: otherwise the server gets `Bearer null`.

**No network**

- By default the app works without a network for **viewing**: what was loaded stays visible, changes need a connection. A
  queue of changes, or a full local database with synchronisation, only when the idea requires it: ask at that stage.
- **Losing the network does not throw the person off the screen.** Show a strip "no connection" and keep what was typed.
- No network, a server that does not answer and an empty list are three different messages.
- What is shown without a network is marked as possibly out of date.
- After a restart, only what was saved to disk can be shown without a network. Save the query cache of data that is not
  personal, such as dictionaries. Personal data is saved only encrypted, and only if the idea needs it after a restart;
  otherwise the screen says that there is no connection.
- An action without a network says "not saved" and offers to repeat. A command that creates something carries an idempotency
  key, if the API supports one, so the repeat makes no duplicate.
- The start does not wait for the network for ever: with a saved login, open the app, show what is available and refresh in
  the background.

## Screens and navigation

By default an app is for a phone in portrait. Ask about tablets and landscape at the idea stage; without them, turn off
`supportsTablet` and fix the orientation in the app config.

**Navigation**

- **Route parameters carry only ids and simple values.** The screen takes the data from the cache, so it never shows an old
  copy.
- After login, registration or logout the earlier screens are gone, so "Back" does not lead to the login form.
  `Stack.Protected` gives this by itself: the login state changes, and so does the set of screens.
- After creating something, return to the existing screen with `dismissTo`; do not put a second copy of it on top.
- **Links and taps on a notification** also work when the app was closed. Without a login: first the login, then the wanted
  screen. "Back" from there leads to the parent screen and does not close the app.
- Data from a link is checked like any other input from outside.
- The back gesture on iOS and the back button on Android do the same on every new screen, dialog and form.
- **Unsaved changes:** ask before leaving the form (`usePreventRemove`).

**Every screen**

- Loading, empty, error with a way to repeat, and ready are four different states.
- Content stays clear of the notch, the status bar and the system buttons: `react-native-safe-area-context`.
- **The keyboard covers neither the field nor the button, on both platforms.** A simple form: `KeyboardAvoidingView` with
  `behavior="padding"`; a long one: `react-native-keyboard-controller`. A button works at the first tap while the keyboard
  is open: `keyboardShouldPersistTaps="handled"`.
- Fields have the right keyboard and autofill: email, phone, code from an SMS, password. "Next" moves to the next field.
- A second tap while an action is running starts nothing.

**Lists**

- Long lists use `FlatList` or the list library already installed. `map` inside a `ScrollView` is only for a short list of
  known length.
- Pull to refresh, loading more at the end, `keyExtractor` by id. After returning to the screen the scroll position stays.
- Filters and the search live in a store beside the screen: there is no URL as on the web. Logout clears them.

**Permissions and sizes**

- Ask for a permission at the moment of need and explain why. After a refusal the screen works without it or leads to the
  settings. Usage texts go into the app config or, in a bare app, the native files.
- The screen size comes from `useWindowDimensions`, not `Dimensions.get`, which does not update after a rotation or a split
  screen.

## Look and accessibility

**Theme and styles**

- **Colours, spacing, radii and fonts come from `theme/`.** No colours written directly in components. Names say the role
  (`error`, `surface`), not the colour (`purple`).
- In a new app: plain `StyleSheet` in `<Name>.styles.ts` beside the component, through a function `createStyles(colors)`.
  An existing app keeps its own way.
- A new app has a light and a dark theme from the start and follows the system. A choice made by the person is saved and
  applied without a flash of the other theme at the start. `userInterfaceStyle` in the app config is `automatic`.
- First the app's shared component, then the library's. Never add a second component library.
- iOS and Android differ where people expect it: choosing a date, system menus, the back gesture. The rest looks the same.

**Text**

- **Never turn off the system's larger text** (`allowFontScaling={false}`). Where there is really little room, limit it with
  `maxFontSizeMultiplier`. Buttons and rows grow with the text: no fixed height.
- Long text wraps or is cut on purpose, with `numberOfLines`.
- Interface texts live in `translate/`, with correct plurals. Dates and sums are formatted by one shared function.

**Accessibility**

- **Everything that can be tapped has a role and a name.** A button with only an icon gets its own `accessibilityLabel`.
- States are announced too: disabled, selected, busy. A button that is loading keeps its name.
- A field is tied to its label on both platforms: `accessibilityLabelledBy` works on Android only, so set
  `accessibilityLabel` as well. Its error is announced.
- The touch area is at least 44 pt on iOS and 48 dp on Android; `hitSlop` enlarges a small icon, but not beyond its parent.
- Contrast is sufficient in both themes. Colour is never the only sign: there is a text or an icon beside it.

**Motion and images**

- Animations use Reanimated and are off when the system asks to reduce motion.
- Images use `expo-image` (a bare app: what it already has), with sizes and a placeholder, so the screen does not jump.
  Icons are SVG from one set.

## Native code and builds

**Expo with generated native projects** (a new app is this kind)

- Native changes, in this order of preference: the app config → the library's own config plugin → a config plugin of the app
  in `plugins/` → a local module in `modules/` for its own Swift or Kotlin (`npx create-expo-module --local`). Then
  `npx expo prebuild --clean`.
- Install packages with `npx expo install`, which picks versions matching the SDK; `npx expo install --check` finds
  mismatches. A package with native code needs a new build: say so in the question.
- Develop in the app's own build (`npx expo run:ios`, `npx expo run:android`), not in Expo Go, which lacks the app's native
  modules.
- The version and the build numbers are in the app config, in git, not on Expo's servers.
- No Expo account, EAS or over-the-air updates unless the person decides so. An existing project that uses them keeps them.

**Release build, on the person's own machine**

- Android: `./gradlew app:bundleRelease` in `android/`. iOS: Archive in Xcode; signing needs an Apple Developer account.
- Android signing goes through the environment, so nothing in `android/` is edited and `prebuild --clean` cannot break it:
  `ORG_GRADLE_PROJECT_android.injected.signing.store.file`, `.store.password`, `.key.alias`, `.key.password`, set with `env`.
- **Check whose key signed the file:** `keytool -printcert -jarfile <file>.aab`. Without settings a generated project builds
  successfully but signs the release with the debug key, and the store refuses it.
- Keys and passwords never go into git, into the app config or into a command that is written to a log.
- Go through the main scenario in the release build too, not only in the dev mode. Only the person publishes to a store.
- Gradle remembers a failed download. When a plugin "was not found" although the network works, run once with
  `--refresh-dependencies`.

**Bare app**

- `ios/` and `android/` are in git and edited directly. After a new native package: `pod install` and a new build.
- Upgrading React Native is a task of its own, with the Upgrade Helper, never a part of a feature.

**Both**

- Patching a library (`patch-package`) is the last resort. Write next to the patch why it exists and when it can go.
- Upgrade the Expo SDK one version at a time: `npx expo install --fix`, `npx expo-doctor`, `npx expo prebuild --clean` if the
  native projects are generated, then check both platforms.

## Tests

| What | How |
|---|---|
| Functions, stores, models | an ordinary test without a screen |
| A screen | `@testing-library/react-native`, the network replaced with MSW |
| Routes and the protection of the login | `renderRouter` from `expo-router/testing-library` |
| The main scenario on a simulator | Maestro |

- In a new app: Jest with the `jest-expo` preset, not Vitest as on the web. An existing app keeps its own set.
- Replace the network, not your own hooks: the whole way to `utils/requester` is tested.
- MSW under `jest-expo` needs two variables in the test command; without them it does not load or does not catch requests:
  `NODE_OPTIONS=--experimental-vm-modules` and `EXPO_PUBLIC_USE_RN_FETCH=1`. If it still fails, check whether the
  installed versions changed this.
- `renderRouter` turns on fake timers and did not work together with MSW. Test a screen with requests without the router;
  use `renderRouter` for navigation and the login check, with `@api/` replaced.
- Find by role and name, then by text; `testID` comes last. This checks accessibility too.
- **Read the major version of the Testing Library: since 14 `render`, `fireEvent` and `userEvent` are asynchronous, always
  with `await`.** Without it a test passes or fails by chance.
- Device features (storage, camera, notifications) are replaced in one shared setup file, at the edge of `services/`.
- For a screen always cover: an error and the repeat, empty, no network, a double tap.
- Also: login, logout with clearing of the data, an expired token, opening a link without a login.
- No tests inside `app/`. No large snapshots. No copy of the implementation in the test.
- A bug fix starts with a test that fails before the fix and passes after it.
- **Maestro** in a new app: short flows for the main scenarios in `test/e2e/`, run locally against the simulator. An
  existing app with Detox keeps Detox. If Maestro is not installed on the machine, ask before installing it.

## Run and verify

- See what is available: `xcrun simctl list devices available` and `emulator -list-avds`. Use what exists; install a new one
  only with the person's permission.
- **Walk the scenario on iOS and on Android,** and name the one you did not see. The web version of an Expo app is not proof
  for either.
- With Maestro, run its flow with `MAESTRO_CLI_NO_ANALYTICS=true`. Screenshots without it:
  `xcrun simctl io booted screenshot <file>` and `adb exec-out screencap -p > <file>`.
- Try the awkward cases: no network, to the background and back, closed and opened from a link, "Back", a double tap.
- Maestro turns off the network on Android only; on iOS its command does nothing. There, stop the local server instead.
- Look at the dark theme, the largest system text, a small screen, an open keyboard.
- A scheduled local notification: do not wait for real time. Move the clock and restore it afterwards (simulator:
  `xcrun simctl spawn booted launchctl setenv TZ <zone>`, then restart the app; emulator: turn `auto_time` off and set
  the time). Tap the delivered notification in the shade: a heads-up banner may be gone, or invisible to the test tool.
- Read the Metro log and the red or yellow boxes after each step.
- When native code changed, finish with a release build. The real key is not needed to see that it builds: never ask for
  it, and say in the report whose key signed the file.

## Review

Use the sections above as the checklist. Look for these first:

1. "Back" leads to the login form or to a screen that was already closed;
2. the keyboard or the notch covers a field or a button;
3. a screen that shows old data after returning to it;
4. losing the network erases what was typed, or shows "empty" instead of an error;
5. `QueryClient` created inside a component;
6. listeners, timers and subscriptions that are not removed;
7. a long list through `map` in a `ScrollView`;
8. a button without a name, larger text turned off, a colour outside the theme;
9. an edit in generated `ios/` or `android/`, or a native package added without mentioning the new build;
10. a screen that was tried on one platform only.

In an app that follows the structure above, also a screen or component that calls `@api/` directly, and a route file that
holds a whole screen.

Security:

- tokens or personal data in unprotected storage or in logs;
- secrets in the bundle, including `EXPO_PUBLIC_…` variables: anyone can extract them;
- data from a link used without checking; a `WebView` that opens an address from outside;
- unencrypted HTTP allowed in the release build;
- a signing key or its password in git.

## New app

Suggest this set and let the person confirm it. Read the generator's current help and the current documentation first:
what is written here about versions and defaults may be out of date.

**Expo with builds on the person's own machine.** Suggest the community CLI only when the app needs a lot of its own native
code or has other constraints that Expo does not serve well. An existing app on the CLI stays on it.

**Ask the person**

- The app's identifier (`ios.bundleIdentifier`, `android.package`): it cannot be changed after publishing.
- Languages; tablets and landscape; how people log in; notifications. Skip what the idea already says.

**The set**

- `npx create-expo-app@latest`, the `default` template, the latest stable Expo SDK. React Native is the version that Expo
  picks, not the newest one.
- TypeScript strict, React Compiler and typed routes: check that the generator turned them on.
- As on the web: TanStack Query, Zustand, React Hook Form, Zod, axios, Day.js.
- For the phone: `expo-secure-store`, Reanimated, `react-native-keyboard-controller`, `expo-image`. Storage, SQLite and
  notifications only when needed.
- Jest, MSW and Maestro. ESLint through `npx expo lint`, no `any`.
- Remove the template's demo code. No web version unless it was asked for.
