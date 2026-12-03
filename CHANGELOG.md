# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-03

### Added

- First version of the Blauberg / Vents integration, created from the Gladys JavaScript template.
- Local control (UDP) of a Blauberg VentoExpert ventilation unit: on/off, speed 1-3, manual speed, mode, filter and alarm sensors, with a connection test in the Configuration screen.
- Scene triggers `filter_replacement_due` and `ventilation_alarm`, scene actions `set_power`, `set_speed`, `set_mode` and `refresh_state`, and the `vent_status` dashboard widget.
- Documentation and manifest texts in English, French, German and Spanish; new cover image.
- The SDK `@gladysassistant/integration-sdk` was already at its latest version (0.16.1).

### Removed

- The template's demo devices, weather provider, demo scene entries and widget.

[Unreleased]: https://github.com/gboulvin/gladys-blauberg-vents/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-blauberg-vents/releases/tag/v1.1.0
