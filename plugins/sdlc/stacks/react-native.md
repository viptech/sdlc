# React Native

The repository's own conventions win over this file. Read the installed versions from `package.json` first.

## First: which kind of project

| Signs | Kind | Native code |
|---|---|---|
| `expo`, and `ios/` and `android/` are missing or not tracked by git | Expo, generated native projects | Never edit `ios/` or `android/`: the next prebuild erases it. Use the app config and config plugins |
| `expo`, and `ios/` and `android/` are tracked by git | Expo with its own native code | Edit native files; do not run `prebuild --clean` |
| no `expo` | Bare | Edit native files |

`git ls-files ios android` answers it. Also find: the navigation (Expo Router or React Navigation), storage, styling, and
whether the app runs in Expo Go or needs a development build.

## Code

- No web-only APIs: no `window`, `document` or `localStorage`, unless in a `.web` file.
- Small platform differences with `Platform.select`; separate `.ios` and `.android` files only when the layout differs.
- Safe areas from `react-native-safe-area-context`. The keyboard must not cover the field or the button.
- The Android back button does the expected thing on every new screen, dialog and form.
- Lists use `FlatList` or the list library already installed, not `map` inside a `ScrollView`.
- Permissions: explain why, ask at the moment of need, and handle refusal. Usage texts go into the app config or the
  native files.
- Tokens and personal data go to secure storage (`expo-secure-store` or the keychain), never to `AsyncStorage`.
- Think about no network, a slow network and returning from the background.
- Large text sizes do not break the layout. Touchable elements have an accessible name and are at least 44 pt / 48 dp.

## Dependencies

In Expo projects install with `npx expo install`, which picks versions matching the SDK; `npx expo install --check` finds
mismatches. A package with native code needs a new build and may not work in Expo Go: say so in the question.

## Tests

- Jest with the `jest-expo` preset in Expo, or the preset the bare project already has.
- `@testing-library/react-native`: find by role, label and text; test ids come last. Read its major version: in newer ones
  `render` and events are asynchronous.
- With Expo Router, keep tests out of the `app/` directory: every file there is a route.
- Replace native modules at their edge, and keep the replacements in the shared setup.
- Detox or Maestro only if the project already has them.

## Run and verify

- See what is available: `xcrun simctl list devices available` and `emulator -list-avds`. Use what exists and install
  nothing.
- Screenshots: `xcrun simctl io booted screenshot <file>` and `adb exec-out screencap -p > <file>`.
- Check both platforms when both are available, and name the one you did not see. Running the web version of an Expo app
  is not proof for iOS or Android.
- Look at the Metro log and at red or yellow boxes after each step.

## Review

- Secrets in the bundle, including `EXPO_PUBLIC_…` variables: anyone can extract them.
- Deep-link parameters used without checking.
- A `WebView` that opens an address from outside.
- A native change made in a generated directory, or a native dependency added without mentioning the new build.
- Listeners, timers and subscriptions that are not removed.
- A screen that was tried on one platform only.

## New app

`npx create-expo-app@latest`. Read its current help for templates. Agree navigation, styling and the test setup with the
person.
