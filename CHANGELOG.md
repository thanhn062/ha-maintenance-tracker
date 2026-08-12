# Changelog

All notable changes to this project will be documented in this file.

## [0.1.11] - 2026-08-12

### Added
- Added localized frontend strings for the card UI, editor, dialog, controls, and status summaries.

### Fixed
- Centered the compact reset icon so the control renders as a balanced square button.

## [0.1.10] - 2026-06-27

### Fixed
- Used an absolute README image URL so the project image renders inside HACS.
- Added repository-level brand icon and logo assets for HACS listing metadata.

## [0.1.9] - 2026-06-27

### Changed
- Updated README badges and install instructions now that Maintenance Tracker is available in the default HACS repository list.
- Added a Home Assistant HACS install button to the HACS install section.

## [0.1.8] - 2026-04-30

### Added
- Added optional compact-mode note display for trackers that include notes.

### Changed
- Clarified the README with clearer instructions to refresh Home Assistant after install when the card does not appear immediately.
- Updated duration wording across manager, compact, and badge surfaces to use friendlier time units instead of always showing raw day counts.
- Added compound duration formatting so tracker wording can display values like `1 week 3 days` and `1 month 2 days`.
- Replaced the manager dial center percentage with a simpler `age/lifespan` progress display.
- Switched the manager dial center value to use neutral theme text instead of the urgency accent color for better separation and readability.

### Fixed
- Refined compact-mode note presentation to better respect Home Assistant light and dark themes.
- Adjusted compact note surfaces so they respond differently depending on whether tile background is enabled.
- Reduced compact note opacity so notes feel tinted instead of solid, including a softer plain-mode background when tile background is disabled.

## [0.1.7] - 2026-04-29

### Added
- Added a lightweight local test suite covering tracker slug normalization, due-notification behavior, and frontend service-call helper behavior.

### Changed
- Refactored tracker sorting and handle resolution logic in the frontend card to reduce repeated urgency computations and make internal service calls consistently use the public tracker handle.
- Refactored the Lovelace editor internals to reuse shared config/settings normalization and reduce duplicated event-binding logic.
- Refactored the add/edit dialog rendering path to reuse shared dialog and icon-picker markup instead of maintaining duplicated contained and modal branches.

### Fixed
- Simplified due-notification processing so it derives due-state directly from in-memory tracker records instead of re-sorting and re-looking trackers up during the notification pass.

## [0.1.6] - 2026-04-29

### Added
- Added a notification setting to create persistent Home Assistant notifications for due tasks.
- Added AI attribution badges to the README.

### Changed
- Shortened the notification-setting label to `Create persistent notifications` for a cleaner editor UI.
- Refined the README hook and quick-start copy.

## [0.1.5] - 2026-04-29

### Changed
- Updated Home Assistant services to use the public `tracker` field instead of the more confusing `tracker_id` label.
- Clarified tracker slug usage for automations, scripts, and NFC tags with examples like `bedsheets`, `water_filter`, and `pc_cleanup`.
- Clarified the HACS install flow in the README, including the required integration setup and Home Assistant restart before the card appears in the picker.

### Fixed
- Fixed a `readonlydict` service-call error that could affect reset and delete flows.
- Improved add/edit tracker behavior inside Bubble Card pop-ups by rendering it as a contained overlay layer instead of a nested fixed modal.
- Made the add/edit layer sit on top of existing trackers inside the popup instead of pushing the tracker list downward.
- Removed the unnecessary background gradient behind the contained add/edit layer.
- Increased the dialog bottom spacer to improve mobile keyboard clearance while editing lower fields.

## [0.1.4] - 2026-04-28

### Fixed
- Automatically register the Lovelace card resource during integration setup so fresh installs can discover `Maintenance Tracker Manager` in the card picker without a manual resource step.
- Remove the auto-registered Lovelace resource again when the integration is unloaded.

## [0.1.3] - 2026-04-28

### Changed
- Clarified the README install flow with a proper quick-start section covering HACS install, integration setup, dashboard card creation, and the manual card fallback.
- Removed the unused `Card title` option from the Lovelace card editor.

### Fixed
- Updated the add/edit tracker dialog to honor Home Assistant light and dark themes instead of using hardcoded dark surfaces.
- Updated compact mode to honor Home Assistant light and dark themes for the dial surfaces and inner circle.
- Refined the compact inner circle surface so light themes render a clean white center instead of a gray cast.

## [0.1.2] - 2026-04-28

### Changed
- Refined the README motivation and project background copy.

### Fixed
- Significantly improved icon search relevance in task creation.
- Prioritized exact, word, and prefix matches before loose fuzzy matches so searches like `car` surface actual vehicle icons instead of unrelated `account-*` results.
- Added clearer vehicle-oriented icon suggestions and aliases for common maintenance use cases.

## [0.1.1] - 2026-04-28

### Added
- Added a GitHub release downloads badge to the README.
- Added a repo-local `AGENTS.md` with project-specific implementation and branding notes.

### Changed
- Refined the README to be more user-facing and release-ready.
- Split branding assets so Home Assistant integration branding uses the flat icon while GitHub/repo branding uses the tiled icon.
- Updated compact and badge presentation defaults:
  - display item count now defaults to `8`
  - due visibility still defaults to `3` days
  - overdue visibility now defaults to `14` days
  - compact defaults now show names, age/lifespan, and summary
  - compact dial background now defaults to off
- Simplified badge mode by removing the redundant circular icon background and increasing icon size.

### Fixed
- Corrected HACS validation and Hassfest issues in the repository metadata and workflow setup.
- Cleaned up release-facing repo assets and branding references.

## [0.1.0] - 2026-04-27

### Added
- Initial public release of Maintenance Tracker.
