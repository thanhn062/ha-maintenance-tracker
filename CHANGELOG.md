# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Documentation
- Updated installation instructions for the built-in Home Assistant Marketplace, with HACS steps retained for older Home Assistant versions.

## [0.1.12] - 2026-12-26

### Added
- Added wrapping category filter bubbles to Manager cards, with an All view and category-aware Add tracker form.
- Added an optional Category display setting for Compact cards to show each tracker's category on its tile.
- Added a Manager category selector so separate cards can show one category from the shared tracker list automatically; All remains the default interactive view.
- Added basic Manager color swatches, a searchable icon picker using the same MDI catalog and search ranking as Add tracker, a custom title field, and a Manager title and icon option.
- Added a Manager style selector with Colored outline and Colored background choices; the title/icon color, rounded header, and larger title are available in either style.
- Added a Background color strength slider for Colored background cards (10–70%) that applies in both light and dark modes, plus a Reset button for the adaptive defaults (20% light, 50% dark).
- Added English and Dutch labels for the new card controls.

### Changed
- Reworked Manager urgency totals as four compact, color-coded status chips beside the header or right-aligned below a colored title.
- Added tracker counts to the wrapping category bubbles so users can see how many items each view contains.
- Gave Manager tracker cards a quieter, separated action row and removed the heavy dial shadow; urgency color remains in the progress ring and status.
- Placed each Manager tracker card's urgency badge above its category label for easier scanning.
- Simplified the card editor so Manager, Compact, and Badge modes show only their relevant display controls; category cards explain that they include new trackers automatically.
- Improved category bubbles with clearer selected contrast, wrapping for long labels, larger touch targets, and visible keyboard focus that remains on the chosen bubble after switching.
- Enlarged Manager color swatches and added visible keyboard focus to card editor controls.
- Kept editor focus on the selected Manager style or color after its controls refresh.
- Manager urgency counts now reflect the trackers currently displayed by that card.
- Manager color and style controls are available with or without a title. When Manager title and icon is enabled, its title and icon controls appear and the chosen color also styles their rounded header; the title uses a larger font.
- Manager cards without a title can use either a colored outline or colored background, while their summary and Add tracker button remain outside the dark title header.
- When Manager title and icon is enabled, Add tracker sits beside the title and the urgency summary appears below it.
- When a Manager accent color is selected, the title and icon are white on a darker colored header; the urgency summary is right-aligned below and outside that header.
- Manager Default color leaves the card frame and header uncolored, matching the original card appearance. Accent styling appears only after choosing a color swatch.
- Replaced the fixed near-black header tint with a matching shade for each Manager color swatch, keeping white title text readable in light mode; Colored background keeps its 20% light-mode mix while dark mode uses a brighter base and a stronger 50% default inspired by the issue author's colored category cards.
- Shortened Compact display option labels by removing the redundant "Show" prefix.

### Fixed
- Category-specific Manager cards now include every tracker in their category even when an older tracker selection is saved, and show a category-specific empty message when needed.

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
