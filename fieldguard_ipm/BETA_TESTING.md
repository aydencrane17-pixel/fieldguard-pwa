# FieldGuard IPM beta testing

## Current beta scope

- This is a separate Expo mobile app in `fieldguard_ipm/`; the existing PWA in the project root is unchanged.
- Beta version: `0.1.0`.
- Fields, species and observations are stored only in SQLite on each device. There is no account, cloud sync, backup or automatic telemetry. Uninstalling the app or losing a device can remove its records.
- The six species entries are examples, not a complete or verified regional database. Camera capture documents an observation; it does not identify the species.
- Do not use this beta to make pesticide decisions or as a substitute for current product labels, licensing requirements or expert review.

## Build an internal preview

1. Install Node.js LTS and an Expo account; use an Apple Developer account for iOS device distribution.
2. From this directory run `npm install`.
3. Run `npx eas-cli@latest login` and `npx eas-cli@latest build:configure` if EAS asks to link the project.
4. Build Android: `npx eas-cli@latest build --platform android --profile preview`.
5. Build iOS: register tester devices with `npx eas-cli@latest device:create`, then run `npx eas-cli@latest build --platform ios --profile preview`.
6. Share the resulting install links only with invited beta testers. Internal iOS builds are device-registered builds; for wider iOS testing, submit through App Store Connect and invite testers with TestFlight. For wider Android testing, upload an app bundle to a Google Play testing track.

App identifiers are currently `com.fieldguard.ipm.beta` on both platforms. Confirm they are available and owned by the intended publisher before store submission; changing identifiers after distribution creates a separate app installation.

## Tester checklist

1. Install the preview build and note device model and OS version.
2. Search the sample library; inspect a species detail and return to search.
3. Create a field and a scouting observation; attach a camera photo if comfortable granting camera access.
4. Force-close and reopen the app. Confirm the field and observation remain on that device.
5. Repeat key flows in airplane mode. Report crashes, incorrect content, confusing labels, accessibility issues and device-specific layout problems.
6. Use **Settings → Send beta feedback**. Choose a feedback type, describe the issue or suggestion, and select the beta coordinator in the device share sheet. Review the draft before sending; no records or photos are attached automatically.

## Release gate before inviting external testers

- Review and resolve the current dependency audit findings (22 advisories: 19 moderate and 3 high) using Expo-compatible updates before distributing broadly.
- Confirm the app identifiers and publisher account.
- Designate a beta coordinator/contact and provide the destination to testers.
- Review privacy disclosure, permissions, app-store metadata and data-retention expectations.
- Test on representative Android and iPhone devices, including offline behavior, camera permission denial, app restart and upgrade paths.
- Verify agricultural and safety content with qualified regional reviewers. This starter content is not suitable as authoritative guidance.
