# Native mobile capture (iOS and Android): approved-automation approach

Status: runner skeleton BUILT and FIXTURE_TESTED (flow generation, BLOCKED reporting, ingest checks). No native frame has been captured by this tool: every native record is UNVERIFIED until a run on a simulator, emulator or device produces it.

## Rule

Native evidence comes from a native app build running on an iOS Simulator, Android Emulator or a device, driven by approved UI automation. A web page resized to phone width is `captureKind: web-browser` and never counts for `ios` or `android` coverage (the validator rejects it).

## Approved automation

| Platform | Preferred | Alternatives |
|---|---|---|
| Both (Expo / React Native apps) | Maestro flows (YAML, `takeScreenshot`, accessibility id selectors) | Detox |
| iOS | Maestro, or XCUITest with `XCUIScreen.main.screenshot()` | `xcrun simctl io booted screenshot` for the frame only |
| Android | Maestro, or Espresso/UI Automator | `adb exec-out screencap -p` for the frame only |

Stable element ids are the contract with the product: `accessibilityIdentifier` (iOS), `testTag` / `resource-id` (Android) equal the `elementId` values in the scenario (for example `appointment.reschedule-button`). Products add them in the product repo.

## Determinism

- Install the TEST build with the synthetic training fixture (`capture/schema/training-org.schema.json`); never a store build, never a real account, never a real provider.
- Fix the clock (simulator: `xcrun simctl status_bar booted override --time 09:00`; emulator: demo mode / `adb shell settings put global auto_time 0`), locale (`-AppleLanguages`, `adb shell cmd locale set-app-locales`), text size (default and 200% via Dynamic Type / font scale), appearance light, reduce-motion on, animations off (Android `window_animation_scale 0`).
- Resettable: `launchApp: clearState: true` plus the fixture seed on launch (launch arguments `kfbUser`, `kfbLocale`).
- RTL: for `ar` the app's own RTL layout is captured; do not mirror by flag.

## Privacy

Native has no DOM, so the scan input is the accessibility hierarchy text (`maestro hierarchy`, `uiautomator dump`, XCUITest `debugDescription`) plus the PNG (metadata chunks, as for web). Pixel OCR is not included (UNVERIFIED); products must expose QR codes and sensitive fields through accessibility ids marked sensitive.

## Using the skeleton

```
node -e "import('./runner.mjs').then(m => console.log(m.detectTools()))"
```

`runNative({scenario, locale, platform, outDir})` writes a Maestro flow and runs it, or returns `{status: 'BLOCKED', reason}` when Maestro, Xcode tools or adb are missing. `ingestNativeShot` then builds the manifest record and applies blank-frame, dimension, target-present and privacy checks. Publish, compare, approve and rollback are shared with web (`src/cli.mjs`).
