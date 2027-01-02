# Changelog

All notable changes to Decktation are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.5.2] - 2027-01-02

### Added

- TinyASR shows live transcription in the overlay while you hold push-to-talk.
  The popup grows with the text and becomes the final review or send countdown
  in place when you release.
- TinyASR Auto Detect rechecks the audio as you speak. If the detected language
  changes, the overlay replaces the whole preview rather than mixing text from
  different recognition languages.

## [0.5.1] - 2026-12-31

### Added

- TinyASR can detect the spoken language locally. In **Advanced settings → Model**,
  select **TinyASR**, then choose **Auto Detect** in the language menu.
- If the detected language pack is missing, TinyASR tries the English fallback
  for the current recording while downloading the pack for future recordings.
  The recording indicator can show download progress, and the review card shows
  the language code used for transcription.

## [0.5.0] - 2026-12-30

### Added

- TinyASR is available as a third local transcription backend beside Whisper and
  Parakeet. Pick it under **Advanced settings → Model**, then choose a language;
  its model (about 30–40 MB, shared across a language group) downloads once.
  TinyASR runs on the CPU, covers 73 languages, and your profile's vocabulary and
  prompt bias each recording.

### Changed

- Choosing a model type under **Advanced settings → Model** now selects that
  type's default variant, so the choice takes effect immediately instead of
  waiting for a separate variant tap.

## [0.4.0] - 2026-12-17

### Added

- Choose how each channel opens chat under **Edit game profile → Channels**.
  Use Enter with independent Ctrl and Shift modifiers, inherit the profile
  default, or skip the opening key when chat is already open. These choices work
  with XTEST and ydotool in both Paste and Type modes.
- Built-in Path of Exile 2 profile with spoken chat routing and keyboard
  shortcuts for Global, Party, and the last whisper recipient. Say “command”
  followed by a shortcut such as “guild hideout” or “item level” to run a
  Path of Exile 2 slash command.

## [0.3.31] - 2026-11-29

### Added

- Localized spoken chat-channel triggers for all 100 languages in the Whisper
  selector, including the 25 Parakeet languages. Auto Detect checks the opening
  phrase across languages. A per-profile language selection narrows the match.
- Recognized Russian channel phrases can now be remembered for subsequent
  unprefixed messages in the WoW profile.
- Choose a global keyboard backend under **Advanced settings → Sending**, beside
  **Paste** and **Type**. XTEST is the default and sends keys through X11 or
  XWayland without a keyboard daemon. Choose **ydotool** for virtual keyboard
  input, including native Wayland games.

### Changed

- WoW Forever now defaults to Enter for chat submission, which avoids selecting
  a Steam Input gamepad when multiple controllers are connected. Saved
  **Controller A** selections still work.

### Documentation

- Use [the rootless install URL](https://decktation.com/Decktation-rootless.zip)
  to get the latest experimental rootless ZIP.

### Credits

- Thanks to **Valakar** for suggesting XTEST and sharing the rootless workarounds
  that informed this release.

## [0.3.30] - 2026-11-29

### Added

- **Experimental rootless build.** Download `Decktation-rootless.zip` from the
  GitHub release assets. It runs as the normal Decky user and relies on the
  operating system to grant controller and virtual keyboard access. Tested in
  Steam Deck Gaming Mode. Compatibility on other handhelds is still being tested.
- The simplest way to switch is to uninstall regular Decktation and paste the
  [rootless ZIP URL](https://github.com/silverfoxy/decktation/releases/download/v0.3.30/Decktation-rootless.zip)
  into Decky's **Install Plugin from URL**. This skips renaming the file.
  To switch in place, save the download as `Decktation.zip` and use **Install
  Plugin from ZIP**. Either method preserves settings and models and requires no
  reboot. Update the rootless build manually using the newer rootless ZIP.
- The local log identifies the backend user, the selected controller backend,
  and the reader that received each controller transition.

### Fixed

- Stop reading controller input and remove the virtual keyboard when Decktation is
  off, including after a reload with the plugin left disabled.
- Keep the rootless controller listener from stopping on files left by a
  root-enabled installation, and launch the native overlay as the desktop user.

## [0.3.29] - 2026-11-27

### Changed

- Standardize backend development and CI on the bundled Python 3.11 runtime.
  Keep Python 3.14 coverage for the separate Decky loader bridge.
- Use the native recording overlay by default and replace the old Toast recording
  cue with Overlay. Existing Toast selections migrate to Overlay; None stays off.

### Added

- Local chat-injection logs now show the installed version, paste or keyboard
  insertion mode, manual-send setting, submission skip reasons, and each
  controller A/B press and release write result. These logs help diagnose text
  remaining in chat without recording additional dictated text; successful input
  writes do not confirm that the game received them.

### Fixed

- Restore package builds when the build image lacks Vulkan headers, and avoid
  memory exhaustion while compiling Whisper's Vulkan shaders.

### Documentation

- Explain that GeForce NOW clipboard paste requires Clipboard to be enabled in
  both the main app settings and overlay settings.

## [0.3.28] - 2026-11-15

### Fixed

- Unmap Decktation's native overlay while hidden so it releases Gamescope's
  overlay slot for Steam's performance HUD. Clear its external-overlay
  registration and opacity before unmapping to prevent Gamescope from keeping
  the last frame (such as “Cancelled”) on screen.

## [0.3.27] - 2026-11-14

### Fixed

- Add a read-only Legion Go HID input profile for recording bindings and
  controller diagnostics with the default Legacy reader, including `17ef:61eb`.
  Concurrent access with Steam/InputPlumber still needs hardware validation.

## [0.3.26] - 2026-11-13

### Fixed

- Follow controller A submission with controller B on the same Steam gamepad
  to close chat after sending. Mask both injected buttons from push-to-talk.
  If closing chat fails after submission, keep the message sent rather than
  queueing it for another send.

## [0.3.25] - 2026-11-13

### Changed

- Move Exact binding only to the bottom of Advanced settings → Sending, below
  Spoken punctuation.
- Publish successful master builds as Latest at the top of the custom-store
  version list, above numbered releases.

### Fixed

- Send controller A through the existing Steam virtual gamepad instead of
  ydotool. Controller submission retains the push-to-talk destination through
  transcription and review, checks for device changes before typing, and keeps
  failed messages for review. Multiple unmatched Steam outputs require resolving
  the ambiguity before recording again.

## [0.3.24] - 2026-11-12

### Changed

- Restore legacy controller input as the default following Legion Go compatibility
  reports. Existing SDL selections reset to legacy once; SDL remains available
  as an explicit experimental opt-in under Diagnostics → Controller input.
- Expand reviewed SDL controller reports with unmapped joystick detection,
  gamepad open-failure categories, effective controller-filter/hint evidence,
  and the InputPlumber version when available. Full SDL open errors remain in
  local logs; reports exclude device names, paths, and mapping strings.

### Added

- Per-profile Casual chat formatting control in Edit game profile → Sending.
  Turn it off to preserve transcription capitalization and trailing periods (#118).

- Optional `statusHookCommand` setting for ordered recording, transcription,
  cancellation, and error notifications to external tools. Hooks run as the
  desktop user in the background with a three-second timeout.

- "Exact binding only" in Advanced settings → Sending (off by default): dictation
  waits 150 ms after the binding is pressed and does not start if another button
  joins, so larger combos that include the binding can be used for other things.

### Documentation

- Walkthrough comparison of game profiles and their spoken chat commands.

## [0.3.23] - 2026-11-10

### Added

- Experimental SDL 3 controller input, enabled by default, with a legacy
  evdev/HID option under Diagnostics for comparison and recovery.

- Optional output muting while recording: keep volume unchanged or mute it,
  with automatic restoration when capture ends (#91).

- Per-profile chat submission with Enter or controller A, plus a separate WoW
  Forever preset that submits with A by default. Regular WoW keeps Enter.

- Model downloads show a progress bar, downloaded size, and activity status for
  both Whisper and Parakeet.

- Optional Parakeet speech engine (transcribe.cpp, CPU) with V3 and Ultra
  variants. Parakeet covers 25 European languages with automatic language
  detection and leaves the GPU to the game. Whisper stays the default.
- Model page split into Model type (Whisper or Parakeet) and Model variant.
- Automatic Discord announcements after stable releases are published, using
  the tagged changelog notes and installable download links.

### Fixed

- Restore recording haptics for SDL controllers and ignore queued activation
  presses when capturing a new recording binding.

- Parakeet displays Auto Detect and disables manual language selection.
- Show the correct CPU engine for Parakeet and keep model selection in sync
  with the backend after reopening the panel.
- Remove branch/master packages from Pages and publish PR test builds only.
  Pages uploads now contain metadata and download pages, with no plugin ZIPs.
- Preserve each build publication when deployments queue, while coalescing only
  Pages deployments after metadata has been committed.

- Keep PR test packages in GitHub Actions artifacts instead of duplicating them
  on Pages, with public downloads through the Worker and expiry-aware listings.
- Deploy the exact uploaded Pages artifact when rerunning a publisher workflow.

- Upload a single canonical GitHub release ZIP to avoid collisions between
  differently capitalized download names.

## [0.3.22] - 2026-11-08

### Added

- Full-screen game profile editor with searchable channels, editable chat
  prefixes, custom spoken triggers, and recognition keywords for each game.
- Numbered WoW chat prefixes (channel one through channel five), plus configurable
  named routes for general, trade, local defense, services, and looking-for-group
  chat. Verify named route numbers against your joined channels in-game.
- Model download and loading status in the plugin, with dictation paused until
  the selected model is ready.
- Opt-in testing store for current master and open PR builds, with immutable
  package URLs and checksums tied to the published build.
- Website walkthrough with five interactive tutorials using the app's native
  recording animation, transcription review card, and result popups.
- Website changelog index and individual release-note pages generated from this
  file, plus Discord links in the website header.

### Changed

- Skip unused Whisper word timestamp computation during dictation.

### Fixed

- Wait for every recording button to be released before typing the transcript.
- Filter recognized non-speech cues such as `[blank_audio]` before typing or
  creating a transcription draft.
- Prevent stale testing-store catalog entries and ensure published test downloads
  refer to the matching build and commit.

## [0.3.21] - 2026-10-21

### Added

- Legion Go S controller support for recording bindings, with shared HID device
  discovery and controller profiles.

### Changed

- Serve stable downloads from GitHub Releases and limit retained branch previews
  on GitHub Pages to avoid oversized deployments.

### Removed

- Broken experimental Gamescope text insertion mode. Use clipboard paste or
  ydotool keystroke insertion instead.

## [0.3.20] - 2026-10-18

### Added

- Plugin and website localization in ten languages, with an interface language
  selector in Advanced settings.
- Physical press-to-bind editing for recording controls.
- Opt-in controller input capture with a local report preview and explicit
  consent before submitting a diagnostic report.
- An in-plugin microphone troubleshooting guide under Diagnostics.
- Optional local English spoken punctuation commands in Advanced settings and the
  standalone CLI, including comma, period, question mark, and exclamation mark.
- Explicit “command …” dictation for game slash commands, bypassing chat
  channel prefixes while respecting review, countdown, and manual-send settings.
- Experimental ydotool keystroke insertion for games that block clipboard paste.
  This mode supports US-layout ASCII text.
- Experimental Gamescope text insertion in Gaming Mode, limited to 40 characters
  including channel prefixes and requiring manual Enter to send.

### Fixed

- Restore startup on Decky 3.3.0 by bundling an isolated minimal Python runtime.
- Correct rear-grip mappings for verified HHD and DualSense Edge controller
  layouts while preserving device-specific overrides.

## [0.3.19] - 2026-10-12

### Added

- Added a public website for Decktation downloads and project information.
- Added validated stable plugin updates with confirmation in Decky.
- Expanded opt-in diagnostics with transcription, cancellation, inference backend,
  and coarse device/OS metrics.

### Fixed

- Improved language dropdown colors in dark mode.

### Removed

- Removed standalone keyboard push-to-talk and the unused automatic channel
  selection option from the CLI.

## [0.3.18] - 2026-10-09

### Added

- Configurable game presets, WoW reply channel, and casual-case formatting.
- Controller haptics and a Gamescope recording indicator.
- Refreshed QAM settings and public branch build downloads.
- Persistent transcription review with tap-to-send and hold-to-cancel using the
  configured recording binding, plus full-text review and Send/Cancel in QAM.
  Review works independently of recording cues. Existing Confirm settings retain
  countdown behavior; opening QAM pauses the countdown for explicit review.
- An offline interactive review preview generated from the actual overlay renderer.

### Changed

- Switched local transcription to whisper.cpp with Vulkan acceleration and a
  resident model worker for faster repeated dictation.
- Use clipboard paste for Unicode text injection.

### Fixed

- Clean up audio capture and inference workers during plugin shutdown.
- Support clipboard execution for non-Deck session users.
- Restore enable-transition handling and release model memory when disabled.
- Support WoW Classic Era specialization and zone API differences.
- Match branch download filenames to the Decky plugin identity.
- Confirm controller taps using the native Gamescope focus report when frontend
  menu state is unavailable or stale. Blocked confirmations now explain the
  reason in the overlay and diagnostics; renderer acknowledgments are atomic.

- Detect QAM from its actual visible surface so a missing navigation tree cannot
  silently replace countdown with review or disable tap confirmation. Controller
  confirmation no longer expires with a throttled frontend heartbeat.
- Clarify that Enter is pressed in the game after manual-send text is typed.

- Read Steam Controller (2026) Puck input directly, including all four grips,
  instead of depending on Steam's virtual gamepad emitting events in Gaming Mode.
  Added decoding for USB, Bluetooth and timestamped controller reports, plus
  receiver disconnect releases and Steam Machine receiver discovery.
- Exclude keyboard helpers from gamepad discovery and show whether a controller
  was found and has delivered input instead of treating a running listener as OK.
- Allow per-device mappings for rear grips exposed by Linux gamepad drivers.

## [0.3.17] - 2026-09-27

### Fixed

- Restored microphone capture when Decky starts outside the desktop PipeWire
  session, including microphones that support stereo input only.
- Made text injection faster while keeping configurable key and chat delays.

## [0.3.16] - 2026-09-17

### Added

- Added Xbox and other Linux gamepad input support alongside Steam Controller
  support, with per-device button mapping overrides.
- Added an option to remember the last chat channel between dictations.
- Added controller diagnostics and a custom Decky store with historical releases
  and development builds.

### Changed

- Switched backend logging to Decky's plugin logs.
- Enabled root permissions for controller device access.
- Improved controller input polling and refreshed the button preview every 100 ms.

### Fixed

- Corrected Xbox Bluetooth face-button and trigger mappings.

## [0.3.9] - 2026-08-03

### Added

- Added wired and wireless original Steam Controller support using Linux's
  native raw HID report mappings.
- Added privacy-scrubbed Sentry diagnostics and sampled dictation tracing with
  success, preset, and generic controller-type fields.
- Added an opt-in **Share Anonymous Diagnostics** setting, disabled by default.
- Added rate-limited diagnostics for startup imports, model loading, recording,
  transcription, text injection, controller discovery, HID disconnects, and
  listener crashes.

### Changed

- Bundled the Sentry SDK in marketplace builds so client devices do not need
  to install runtime dependencies.

### Fixed

- Removed hostnames, user and request data, IP fields, device metadata, local
  variables, raw exception messages, and other personal data from diagnostic
  events and transactions.
- Fixed legacy local updates installing Python packages directly into
  root-owned plugin directories.
- Ensured marketplace-bundled Python packages take precedence over stale
  dependencies left by legacy installations.

## [0.3.8] - 2026-08-01

### Fixed

- Fixed fresh installations detecting the configured push-to-talk buttons but
  not starting a recording after **Enable Dictation** was switched on.
- Fixed game preset selections reverting to World of Warcraft after the plugin
  panel was reopened.
- Fixed confirm-mode and manual-send settings not reaching the backend.

## [0.3.7] - 2026-07-20

### Changed

- Clarified that Decky users must install the `decktation.zip` release asset,
  not GitHub's automatically generated source archives.

### Fixed

- Corrected the L5 and R5 labels in the controller button-test display.
- Added one-hot raw HID mapping coverage so swapped or overlapping physical
  button definitions fail automated tests.

## [0.3.6] - 2026-07-19

### Added

- Added a Guild Wars 2 preset with game-specific chat channels and vocabulary.
- Added direct Steam Deck HID input for stable push-to-talk controls, including
  the rear L4, L5, R4, and R5 buttons and analog trigger handling.
- Added an in-plugin three-second test recording with transcription preview.
- Added marketplace metadata, third-party notices, pinned backend dependencies,
  and Decky-compatible build documentation.
- Added release tooling to keep package versions and Git tags synchronized.

### Changed

- Migrated backend calls to Decky's current callable API.
- Switched release packaging to the official Decky CLI marketplace builder.
- Bundled a CPython 3.11-compatible inference runtime, PortAudio, `ydotool`, and
  a private `ydotoold` instance for SteamOS compatibility.
- Replaced temporary WAV/PyAV transcription with direct normalized PCM input.
- Moved model loading and transcription off Decky's asynchronous request loop.
- Reduced frontend status polling and prevented overlapping backend requests.

### Fixed

- Fixed the plugin remaining indefinitely on **Initializing** with current
  Decky Loader releases.
- Fixed long transcription times and garbled output caused by resampled
  `int16` microphone samples being passed to Whisper at the wrong scale.
- Fixed test recordings typing their transcription into the active window.
- Fixed native Python modules being built for CPython 3.13 instead of Decky's
  embedded CPython 3.11 runtime.
- Fixed release tags being able to disagree with packaged plugin versions.
- Fixed the GitHub Actions Decky executable colliding with its temporary build
  directory.

### Removed

- Removed the `evdev` runtime dependency.
- Removed the PyAV/FFmpeg runtime dependency from the recording path.
- Removed reliance on a system-wide `ydotoold` service.

## [0.3.4] - 2026-07-18

### Added

- Added support for the Steam Deck's L4, L5, R4, and R5 rear buttons.

### Fixed

- Made all plugin controls focusable and usable in Game Mode.

## [0.3.3] - 2026-04-23

### Fixed

- Restored controller detection after a Steam Deck software update.

## [0.3.2] - 2026-03-24

### Added

- Added a spoken raid-warning channel.

### Fixed

- Included channel language configuration and documentation in release builds.

## [0.3.1] - 2026-03-21

### Added

- Added English and French channel trigger configuration.
- Added manual-send mode, which types a transcription without pressing Enter.

## [0.2.5] - 2026-03-06

### Fixed

- Selected the appropriate controller input device from its available buttons.

## [0.2.4] - 2026-03-04

### Fixed

- Corrected spoken channel-prefix handling.
- Restored missing game presets in packaged releases.
- Switched the controller listener to the SteamOS system Python interpreter.

## [0.2.3] - 2026-02-27

### Changed

- Bundled plugin dependencies instead of requiring system installations.
- Enabled CI builds for all branches.

## [0.2.2] - 2026-02-26

### Fixed

- Granted the release workflow permission to upload GitHub Release assets.

## [0.2.1] - 2026-02-26

### Added

- Added automatic GitHub Release creation for version tags.

## [0.2.0] - 2026-02-17

### Added

- Added configurable game presets and channel mappings.
- Added confirmation notifications before automatically sending text.
- Added automated tests and CI checks.

### Changed

- Refactored plugin modules and cleaned up the Decky interface.

## [0.1.0] - 2026-02-08

### Added

- Initial packaged release of Decktation for Decky Loader.

[Unreleased]: https://github.com/silverfoxy/decktation/compare/v0.5.2...HEAD
[0.5.2]: https://github.com/silverfoxy/decktation/compare/v0.5.1...v0.5.2
[0.5.1]: https://github.com/silverfoxy/decktation/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/silverfoxy/decktation/compare/v0.4.0...v0.5.0
[0.3.31]: https://github.com/silverfoxy/decktation/compare/v0.3.30...v0.3.31
[0.3.26]: https://github.com/silverfoxy/decktation/compare/v0.3.25...v0.3.26
[0.3.25]: https://github.com/silverfoxy/decktation/compare/v0.3.24...v0.3.25
[0.3.22]: https://github.com/silverfoxy/decktation/compare/v0.3.21...v0.3.22
[0.3.18]: https://github.com/silverfoxy/decktation/compare/v0.3.17...v0.3.18
[0.3.8]: https://github.com/silverfoxy/decktation/compare/v0.3.7...v0.3.8
[0.3.7]: https://github.com/silverfoxy/decktation/compare/v0.3.6...v0.3.7
[0.3.6]: https://github.com/silverfoxy/decktation/compare/v0.3.4...v0.3.6
[0.3.4]: https://github.com/silverfoxy/decktation/compare/v0.3.3...v0.3.4
[0.3.3]: https://github.com/silverfoxy/decktation/compare/v0.3.2...v0.3.3
[0.3.2]: https://github.com/silverfoxy/decktation/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/silverfoxy/decktation/compare/v0.2.5...v0.3.1
[0.2.5]: https://github.com/silverfoxy/decktation/compare/v0.2.4...v0.2.5
[0.2.4]: https://github.com/silverfoxy/decktation/compare/v0.2.3...v0.2.4
[0.2.3]: https://github.com/silverfoxy/decktation/compare/v0.2.2...v0.2.3
[0.2.2]: https://github.com/silverfoxy/decktation/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/silverfoxy/decktation/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/silverfoxy/decktation/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/silverfoxy/decktation/releases/tag/v0.1.0
