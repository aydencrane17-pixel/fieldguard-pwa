# FieldGuard IPM — starter application

For internal beta build setup, tester instructions, and release gates, see [BETA_TESTING.md](./BETA_TESTING.md).

This is the first runnable cross-platform starter for an offline-first agriculture scouting and recordkeeping app.

## Included in this starter
- React Native / Expo app targeting Android and iOS
- Local SQLite database initialized on-device
- Searchable starter species library (six sample entries)
- Species detail cards
- Camera capture for field documentation
- Local field list and observation records
- IPM scouting workflow and pesticide-label safety notice
- Six-section navigation

## Important scope notes
- The sample species entries are starter content, not a complete regional database. Verify every identification with authoritative local references before relying on it.
- Camera capture is implemented, but automated image classification is **not**. A reliable offline classifier requires an on-device model plus a properly licensed, regionally representative, expert-validated image dataset. Do not treat a photo capture as an identification.
- This starter does not calculate pesticide rates, recommend tank mixes, or replace current product labels, EPA registration information, state requirements, or applicator licensing.
- The first version stores records locally on the device. Device loss can mean data loss until backup/export is added.

## Run locally
1. Install Node.js LTS.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start Expo:
   ```bash
   npx expo start
   ```
4. Use Expo Go for initial development testing, or build native development/production binaries with EAS Build.

## Next development milestones
1. Expand and source the western-state species database with citations and review dates.
2. Add full farm/field management and observation forms.
3. Add structured application records and CSV/PDF export.
4. Add local backup/restore and database versioning.
5. Integrate and validate an on-device image model for supported species; show confidence and "not sure" outcomes.
6. Test on representative Android and iPhone devices, including airplane mode and app upgrades.

## Database tables
- `species`: taxonomy and identification profile
- `fields`: user-defined farm fields
- `observations`: local scouting records and photo URI

## Suggested database content fields for the next version
Use source URL/title, source organization, review date, geographic range, noxious status by state, lookalikes, diagnostic features, and photo licensing metadata for each species record.
