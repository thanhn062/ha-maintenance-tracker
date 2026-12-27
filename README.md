# Maintenance Tracker

<p align="center">
  <img src="https://raw.githubusercontent.com/thanhn062/ha-maintenance-tracker/main/.github/images/maintenance-tracker-readme-tile.png" alt="Maintenance Tracker" width="180">
</p>

[![Release](https://img.shields.io/github/v/release/thanhn062/ha-maintenance-tracker?style=for-the-badge)](https://github.com/thanhn062/ha-maintenance-tracker/releases)
[![Downloads](https://img.shields.io/github/downloads/thanhn062/ha-maintenance-tracker/total?style=for-the-badge)](https://github.com/thanhn062/ha-maintenance-tracker/releases)
[![License](https://img.shields.io/badge/license-Apache--2.0-green.svg?style=for-the-badge)](https://github.com/thanhn062/ha-maintenance-tracker/blob/main/LICENSE)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2024.8.0-blue.svg?style=for-the-badge&logo=home-assistant)](https://www.home-assistant.io/)
[![Marketplace](https://img.shields.io/badge/Home%20Assistant-Marketplace-41BDF5.svg?style=for-the-badge)](https://www.home-assistant.io/integrations/marketplace/)
[![Validate](https://img.shields.io/github/actions/workflow/status/thanhn062/ha-maintenance-tracker/validate.yaml?branch=main&style=for-the-badge&label=validate)](https://github.com/thanhn062/ha-maintenance-tracker/actions/workflows/validate.yaml)
[![Hassfest](https://img.shields.io/github/actions/workflow/status/thanhn062/ha-maintenance-tracker/hassfest.yaml?branch=main&style=for-the-badge&label=hassfest)](https://github.com/thanhn062/ha-maintenance-tracker/actions/workflows/hassfest.yaml)
[![Made with AI](https://img.shields.io/badge/Made%20with-AI-lightgrey?style=for-the-badge)](https://github.com/mefengl/made-by-ai)
[![Commit Messages by AI](https://img.shields.io/badge/Commit%20Messages%20by-AI-green?style=for-the-badge)](https://github.com/mefengl/made-by-ai)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=000000)](https://www.buymeacoffee.com/thanhnatos)

> Check out my other Home Assistant related creations: [HA Dyson Card](https://github.com/thanhn062/ha-dyson-card)

## Why This One?

I know what you might be thinking: *not another tracker integration.*

Fair enough. There are already other takes on this idea. But this project was built around a different goal: reducing reminder fatigue instead of creating another dashboard that slowly turns into background noise.

I have been testing this concept in different forms for about 6 years through my older project, [HowManyDaysSince](https://github.com/thanhn062/HowManyDaysSince), and this is the version that feels most natural to live with in Home Assistant.

The focus here is not on showing every recurring task all the time. The focus is the workflow.

The intended flow is simple:

1. Create the task
2. Complete it when it becomes due
3. Reset it and repeat

That is why visibility filtering is such a core part of the experience.

**Manager** shows your full tracker list and gives you a place to add, edit, reset, and delete tasks. Use categories to make separate Manager cards for different parts of your home. **Compact** and **Badge** cards use the visibility window, so they appear when a task is nearly due or overdue.

The goal is simple: make recurring maintenance tracking feel practical, low-friction, and easy to keep up with over time.

## See It In Action

https://github.com/user-attachments/assets/1f3ed945-2d88-4ab0-a5fe-1faf2c886dd3

## Features

### Display Modes

- Manager
- Compact
- Badge

### Highlights

- Integration-owned JSON storage
- Full create, update, reset, and delete task flow
- Wrapping category filters in Manager mode, or one category per Manager card
- Optional Manager title, searchable icon, color, and colored outline or background
- Adjustable background color strength with a reset to theme-aware defaults
- Highly customizable compact card content
- Full MDI icon selection
- Expressive colored circular progress bars
- Visibility filtering
- Notification settings
- In-line reset with confirmation in all modes

## Organize Manager Cards

Give trackers a category when you create or edit them. In the card editor, set **Display mode** to **Manager**, then choose a **Category**:

- **All** shows category bubbles that wrap onto new rows. Select a bubble to see that category.
- A specific category gives you a dedicated card. New trackers in that category appear there automatically, and **Add tracker** fills in the category for you.

The critical, high, medium, and low totals follow the trackers shown in the card. You can turn on **Manager title and icon** for a custom heading and searchable MDI icon. **Manager style** and **Manager color** work with or without that heading.

For **Colored background**, use **Background color strength** to adjust the tint in both light and dark modes. **Reset** restores the defaults: 20% in light mode and 50% in dark mode. Choose the Default color to leave the card uncolored.

In **Compact** mode, the **Category** display option adds each tracker's category to its tile; it does not filter which trackers appear.

### Manager Appearance Examples

Both styles work with or without the optional title and icon. The urgency totals stay outside the colored title area.

**Colored outline**

<img src="https://raw.githubusercontent.com/thanhn062/ha-maintenance-tracker/main/.github/images/manager-colored-outline.jpg" alt="Manager card with a red colored outline and a custom Backyard title and icon" width="600">

**Colored background**

<img src="https://raw.githubusercontent.com/thanhn062/ha-maintenance-tracker/main/.github/images/manager-colored-background.jpg" alt="Manager card with a red colored background and a custom Backyard title and icon" width="600">

## Intended Workflow

This integration was designed to feel as close to “set it and forget it” as possible:

1. Create the task
2. Set the visibility filter for Compact or Badge cards
3. Complete the task when it becomes due or visible on your dashboard
4. Repeat

For the best experience, I recommend placing the Manager card inside a Bubble Card pop-up.

## Media

### Card content

<img width="500" height="auto" alt="card content" src="https://github.com/user-attachments/assets/e9b04c80-3dd9-4c96-b298-d180474c9e8c" />

### Demo

https://github.com/user-attachments/assets/1e7b41bd-5b1f-4424-b1e9-911101bfcca4

## Credits

Badge mode was inspired by [ha-trash-card](https://github.com/idaho/hassio-trash-card).

Thanks to its creator for the inspiration.

## Install

On Home Assistant 2026.11 or newer, find **Maintenance Tracker** under **Settings → Marketplace**. Open its page and select **Install**. The button below opens the repository in your own Home Assistant instance:

<p>
  <a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=thanhn062&repository=ha-maintenance-tracker&category=integration">
    <img src="https://my.home-assistant.io/badges/marketplace_repository.svg" alt="Open Maintenance Tracker in your Home Assistant Marketplace">
  </a>
</p>

On older Home Assistant versions, use **HACS → Integrations**, search for **Maintenance Tracker**, and download it there.

## Quick Start

After installation, complete the integration setup when Home Assistant opens it. If setup does not open automatically:

1. Go to `Settings` -> `Devices & Services` -> `Add Integration`
2. Search for `Maintenance Tracker`
3. Finish adding the integration

Refresh the Home Assistant page, then search for `Maintenance Tracker Manager` when adding a dashboard card. If the card does not appear, restart Home Assistant once and refresh the page again.

If the card still does not appear, use a `Manual` card with:

```yaml
type: custom:maintenance-tracker-manager
```

From there, open the card and press `Add tracker` to create your first maintenance task.

## Automation

For automations, scripts, or NFC tags, use the tracker slug as the service value:

- `Bedsheets` -> `bedsheets`
- `Water Filter` -> `water_filter`
- `PC Cleanup` -> `pc_cleanup`

Example:

```yaml
action: maintenance_tracker.reset
data:
  tracker: water_filter
```

## Disclaimer

This project was built with Codex, with me serving as project manager and overseeing the direction, review, and iteration process throughout.
