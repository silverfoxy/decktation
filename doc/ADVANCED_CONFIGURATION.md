# Advanced configuration

Most settings can be changed in the Decktation panel. The source configuration files described here are useful when developing the plugin or preparing a custom build.

## Transcription settings

- **Model:** Base is fastest, Small is a balanced choice, and Medium is more accurate but slower. A model may download from Hugging Face the first time it is used.
- **Language:** Choose a transcription language, or leave **Lang** on **Auto** for automatic detection.
- **Spoken punctuation:** Off by default. Enable in **Advanced settings → Sending** to convert English punctuation commands with **Auto Detect** or **English** selected. Other selected languages leave the words unchanged. Say “hello comma how are you question mark” to produce `hello, how are you?`. Supported commands are comma, period/full stop, question mark, exclamation mark/point, colon, semicolon, and ellipsis. Commands ignore case; multiword commands also accept hyphens. Casual chat keeps explicitly spoken trailing periods and ellipses, while still removing Whisper's automatic trailing periods. Turn it off when dictating these words literally. Processing stays local and does not add another model. Standalone users can pass `--spoken-punctuation`.
- **Transcription sending:** Choose Send immediately, Review before sending, or Send after countdown. Review stays visible until you tap your recording binding to send or hold it for 0.6 seconds to cancel. Long messages and typing failures require review in the Decktation panel. Countdown waits 3–6 seconds and a press of the recording binding cancels it; opening QAM pauses it for explicit review. Existing Confirm settings migrate to countdown.
- **Text insertion (experimental comparison):** In **Advanced settings → Sending**, choose Paste (default), ydotool typing, or Gamescope typing. Paste handles Unicode in games that allow clipboard paste. ydotool types US-layout ASCII at 1 ms key delay / 0 ms hold; custom presets may set `key_delay` and `key_hold` (0–100 ms). Unsupported characters fail before opening chat, with no fallback. Gamescope sends the complete UTF-8 message through its private input-method protocol in Gaming Mode, limited in this experiment to **40 characters including any channel prefix** (Gamescope's temporary map has 47 keycode slots); longer text fails before opening chat. It **always leaves Enter to you**, even when Press Enter yourself is otherwise off. A successful command exit does not prove the game received the text. Missing Gamescope or failed injection does not fall back to another method. Existing `typeAsKeys=true` settings migrate to ydotool. Use the Generic preset when the target text field is already focused. See [Gamescope test procedure](gamescope-typing-research.md) before asking testers to use it in a game.
- **Press Enter yourself:** Types the message without submitting it. In review mode, the confirmation action is labeled Type into chat. Press Enter in the game to send. This is mandatory while Gamescope typing is selected.
- **Remember channel:** Reuses the last channel you spoke when the next message has no channel prefix.
- **Recording cue:** Selects a Steam toast, the in-game Gamescope overlay, or no recording indicator.

## Controller input

Version 0.3.24 and later use **Legacy (evdev / HID)** by default. To investigate
controller compatibility, select **Diagnostics → Input and service → Controller
input → SDL 3 (experimental)**. Existing SDL settings reset to legacy once on
upgrade, because earlier builds saved SDL as the default without distinguishing
an explicit selection. Selecting SDL again persists the opt-in. Switching back
uses only the selected reader; the plugin does not run both readers together.

For a Legion Go report, note whether it is the original Go, Go S, or Go 2, the
OS version, and whether L1+R1 or only rear buttons fail. Capture the same buttons
once under SDL and once under Legacy using the controller input debugger. SDL
reports include unrecognized joysticks, failed gamepad opens, numeric identities,
effective SDL filter/hint evidence, and the InputPlumber version if its CLI is
installed. Full SDL errors are in the local runtime log. Capture and preview do
not upload anything; sending each report remains a separate explicit action.

## Game presets

In v0.3.24 and later, **Edit game profile → Sending → Casual chat formatting** controls whether the first letter is lowercased and automatic trailing periods are removed. Turn it off to preserve transcription capitalization and punctuation. The setting applies per profile immediately after saving; WoW, WoW Forever, and Guild Wars 2 default to On, while Generic defaults to Off.

Decktation includes four presets defined in [`defaults/game_presets.json`](../defaults/game_presets.json):

| Preset | Behavior |
| --- | --- |
| **World of Warcraft** | For chat channels, opens chat, adds the selected channel command, and sends with Enter. |
| **WoW Forever** | Uses WoW channels and opens and submits chat with Enter through the selected keyboard backend. Controller A remains available in the profile editor. |
| **Guild Wars 2** | For chat channels, opens chat, adds the selected channel command, and sends with Enter. |
| **Generic** | Enters text directly in the focused field without opening or sending game chat. |

In **Edit game profile → Channels**, select a channel to set its **Chat command** (text inserted before the message) and **Open chat with** shortcut independently. Each channel can inherit the profile's existing chat-open key, use Enter, Ctrl+Enter, Shift+Enter, Ctrl+Shift+Enter, or skip opening when chat is already open. This lets games that open different chat destinations with different key chords use an empty chat command; verify each game's bindings in its own input settings. The **type** channel always inserts text without opening or submitting chat. In **Edit game profile → Sending → Submit chat with**, choose Enter, Controller A, or Do not submit for the profile. **Advanced settings → Sending → Keyboard backend** selects how keyboard shortcuts, typing, and Enter reach the game. **XTEST (X11)** uses the focused X11 or XWayland window and needs no keyboard daemon. **ydotool** uses a virtual Linux keyboard and can be selected for native Wayland games. Both support Paste and Type. Controller A uses the Steam virtual gamepad and remains a separate submission option. **Press Enter yourself** and the **type** channel leave chat unsent.

In WoW or GW2, start a message with a spoken channel name to route it. For example, “party ready” selects party chat, and “guild: hello” selects guild chat. Leave a pause between the trigger and message so transcription produces a space or punctuation, especially in languages without regular word spacing. The **type** channel enters the text without opening or sending game chat.

In **Mode → Edit game profile → Sending**, **Spoken channel language** follows the explicitly selected Whisper transcription language by default. With Whisper Auto Detect or either Parakeet model, Decktation checks the start of the transcript against all built-in vocabularies. A phrase must resolve to a single channel. Choose a language here to narrow the vocabulary. The **Channels** tab shows example phrases for the selected channel. The English and French legacy phrases remain available, and additional phrases you define take precedence.

The [bundled vocabulary](../defaults/channel_languages.json) provides localized starter phrases for all 100 languages in the Whisper language selector, including the 25 languages supported by the bundled Parakeet models. They map to the existing game-profile commands. Localized phrases and model recognition still need in-game validation, and games may require their own command aliases. For example, with Russian triggers and **Remember channel** enabled, “Гильдия, всем привет” selects Guild and the next unprefixed message reuses it. To customize the prefix the game receives, edit **Chat command** for that channel.

Built-in WoW channels include `say`, `party`, `raid`, `guild`, `officer`, `yell`, `instance`, `whisper`, `reply`, `type`, and `alert` (raid warning). GW2 includes `say`, `map`, `party`, `squad` (also `raid`), `team`, `guild`, `guild one` through `guild six`, `whisper`, and `type`.

### Commands by profile

This table lists one English spoken trigger per command and the command prepended to your message. Alternate spellings and digit forms are also accepted. Start with the trigger, then say the message. Customize mappings and triggers in **Mode → Edit game profile**. Numbered and named WoW channels shipped in v0.3.22. WoW Forever is available in v0.3.23 and later; check your installed profile for availability.

Without a prefix, both WoW profiles and GW2 default to Say; Generic defaults to Type. **Remember channel** can reuse your last spoken channel. Unavailable channel triggers remain ordinary message text.

“Type only” means no prefix and no chat open or submission. A dash means the trigger is unavailable in that profile.

| Spoken trigger | WoW / WoW Forever | Guild Wars 2 | Generic |
| --- | --- | --- | --- |
| `say` | `/s` | `/s` | — |
| `party` | `/p` | `/p` | — |
| `raid` | `/raid` | `/d` | — |
| `guild` | `/g` | `/g` | — |
| `officer` | `/o` | — | — |
| `yell` | `/y` | — | — |
| `instance` | `/i` | — | — |
| `whisper` | `/w` | `/w` | — |
| `reply` | `/r` | — | — |
| `type` | Type only | Type only | Type only |
| `alert` | `/rw` | — | — |
| `channel one` | `/1` | — | — |
| `channel two` | `/2` | — | — |
| `channel three` | `/3` | — | — |
| `channel four` | `/4` | — | — |
| `channel five` | `/5` | — | — |
| `general chat` | `/1` | — | — |
| `trade chat` | `/2` | — | — |
| `local defense chat` | `/3` | — | — |
| `services chat` | `/4` | — | — |
| `looking for group chat` | `/5` | — | — |
| `map` | — | `/m` | — |
| `squad` | — | `/d` | — |
| `team` | — | `/t` | — |
| `guild one` | — | `/g1` | — |
| `guild two` | — | `/g2` | — |
| `guild three` | — | `/g3` | — |
| `guild four` | — | `/g4` | — |
| `guild five` | — | `/g5` | — |
| `guild six` | — | `/g6` | — |

Whisper requires the recipient before the message, for example “whisper Thrall hello”. WoW reply uses the last incoming whisper. Numbered and named WoW routes depend on your joined channels; verify with `/chatlist` and adjust the mappings below. Both WoW profiles share commands but use different default submission inputs, as described above.

All four profiles also support the English **command** prefix described below. It enters any dictated slash command; the target game determines whether that command exists.

### Spoken slash commands

With **English** or **Auto Detect** selected, begin with **command**:

| Spoken text | Entered text |
| --- | --- |
| command gg | `/gg` |
| command ready | `/ready` |
| command whisper Thrall hello | `/whisper Thrall hello` |

The longer **command slash** prefix is also accepted, as is `command /gg` if
Whisper recognizes the slash itself. A command name must follow the prefix.
This prefix works independently of the **Spoken punctuation** setting. Bare
“slash gg” stays literal. Command names are lowercased; argument case is kept.
Whisper's automatic trailing sentence punctuation is removed. If Spoken
punctuation is enabled, punctuation commands in arguments still work, without
changing the slash command name.

Commands bypass `/s`, `/p`, and other preset channel prefixes and leave the
remembered chat channel unchanged. Game presets open and submit chat using their
normal keys; **Press Enter yourself** skips submission. Review and countdown
settings still apply, and review shows **Command** as the destination. Generic
only types into the focused field. Decktation sends the literal command name the
transcription recognized; it does not validate which commands the game supports.

### Add a custom channel

For numbered WoW channels, use the explicit **“channel one”** through **“channel five”** prefixes; these route to `/1` through `/5`. Digit forms such as **“channel 1”** are accepted too. Bare words like **“trade”** are intentionally not prefixes, so ordinary messages beginning with them remain intact. Number assignments are controlled by WoW and may vary with your joined channels; verify them with `/chatlist`.

Named WoW routes also accept **“general chat”**, **“trade chat”**, **“local defense chat”** (or **“local defence chat”**), **“services chat”** (or **“trade services chat”**), and **“looking for group chat”** (or **“lfg chat”**). Their starting commands are `/1 `, `/2 `, `/3 `, `/4 `, and `/5 ` respectively. These are starting mappings, not automatic channel detection; verify them with `/chatlist`. Classic may use `/4` for LookingForGroup and does not have Retail's Services channel. Adjust the named profile channels independently of the numeric ones.

For example, this user override in `profiles.json` maps LFG to slot 4 while retaining the other WoW channels:

```json
{
  "wow": {
    "channels": {
      "looking_for_group_chat": "/4 "
    }
  }
}
```

The numbered channel aliases are already included in Decktation’s WoW preset and English language configuration. For a custom channel, add the game command to the preset’s `channels` map in `defaults/game_presets.json`, then add its spoken alias under the same channel key in `defaults/channel_languages.json` for each language you want to support. For example:

```json
"channels": {
  "say": "/s ",
  "party": "/p ",
  "one": "/1 "
}
```

```json
{
  "languages": {
    "en": {
      "channels": {
        "one": ["channel one", "channel 1"]
      }
    }
  }
}
```

The channel key must match in both files. Rebuild and reinstall a custom package after changing the defaults.

### Add a game preset

Add another entry to `defaults/game_presets.json`. The `channels` keys must match the channel names used by the language configuration.

```json
"my_game": {
  "name": "My Game",
  "chat_open_key": "enter",
  "chat_send_key": "enter",
  "default_channel": "party",
  "channels": {
    "party": "/p ",
    "type": ""
  },
  "whisper_prompt": "Vocabulary relevant to My Game.",
  "chat_open_delay": 0,
  "chat_send_delay": 0
}
```

`chat_open_key` can be `"enter"` or `null`. `chat_send_key` can be `"enter"`, `"controller_a"` (controller A / `BTN_SOUTH`), or `null` to leave chat unsent. The optional chat delays are in seconds. `whisper_prompt` supplies game vocabulary to the speech recognizer.

## Controller buttons

The default push-to-talk combination is **L1 + R1**. Use **Input → Add Button** and the button dropdowns to choose one to five buttons. Available inputs include L1/R1, L2/R2, Steam Deck grips L4/R4/L5/R5, and A/B/X/Y.

Linux evdev gamepads provide their exposed buttons; Steam Deck raw HID input preserves the physical Deck controls and rear grips independently of Steam Input layouts. Original Steam Controllers expose L5/R5 grip input on wired or USB-receiver connections. A keyboard-and-mouse-only Steam Input layout may not expose gamepad buttons, and third-party paddles are not guaranteed to appear as separate inputs. Face-button names follow Xbox positions.

## Status hook

Set `statusHookCommand` in `button_config.json` in the plugin settings directory
(normally `/home/deck/homebrew/settings/decktation/`) to notify an external tool
when dictation changes state. The default is empty (disabled); there is no panel
setting. For example, add this key to your existing configuration:

```json
{
  "statusHookCommand": "/home/deck/.local/bin/on-dictation"
}
```

The command receives the event in the `DECKTATION_EVENT` environment variable:

| Event | When |
| --- | --- |
| `record_start` | Audio capture started. |
| `record_stop` | Capture stopped; audio processing is starting. |
| `transcription_done` | Processing finished, including empty recordings. Text may still await review or sending. |
| `record_abort` | Capture was cancelled, including disabling or shutting down Decktation. No transcription follows. |
| `error` | Starting, stopping, or transcribing failed. |

Hooks run sequentially on a background worker in event order, without blocking
dictation. Each command has three seconds to finish; on timeout its process group
is killed before the next hook runs. Keep scripts short and avoid launching
background children that update state after the script exits.

Commands are split with shell-style quoting but run without a shell; use a script
for pipes or redirection. Hooks run as the desktop user, never root, with cleared
supplementary groups and a minimal environment containing the user's home,
runtime directory, session bus address, and available display variables. The
plugin's privileged environment is not inherited. If the desktop account cannot
be resolved, the hook is skipped and logged. Output is discarded; launch errors,
nonzero exits, and timeouts are logged and do not interrupt dictation.

## Custom controller mappings

Create `controller_mappings.json` in the plugin settings directory, normally `/home/deck/homebrew/settings/decktation/`. Each key is a lowercase hexadecimal `bus:vendor:product` identifier, with four digits per component. For example, this maps X/Y for a Bluetooth Xbox controller (`045e:02fd`):

```json
{
  "0005:045e:02fd": {
    "0x133": "X",
    "0x134": "Y"
  }
}
```

Values may be `A`, `B`, `X`, `Y`, `L1`, `R1`, `L2`, or `R2`. Keys are Linux evdev button codes written as hexadecimal strings, not Steam button IDs. Unspecified codes keep their built-in mapping. These overrides apply to digital buttons; analog trigger axes are detected automatically. A controller must expose the standard A/B capabilities to be discovered.

Use the controller status panel and `Controller input` log entries to identify the device and raw codes. Mappings are read when a device opens, so restart Decktation or reconnect the controller after editing. USB and Bluetooth IDs may differ, and Steam’s virtual controller has its own mapping. Capture separate X and Y presses from the same device before changing a mapping that appears incorrect.

For the optional World of Warcraft addon and context converter, see the [WoW integration guide](WOW_INTEGRATION.md).

### Adding a proprietary HID controller

Ordinary gamepads are discovered by evdev capabilities. Devices whose physical
controls are unavailable through evdev can use an explicit `ControllerProfile`
in `backend/src/controller_profiles.py`. Profiles declare bus/vendor/product IDs,
controller interface filtering, decoder, supported buttons, report size, and open
mode. Discovery scans HID nodes once; the shared reader applies the matching
profile. Keep proprietary report matching narrow so keyboard, touchpad, and IMU
interfaces cannot be decoded as controller buttons.

Add a decoder and synthetic report/interface tests for a new layout. Set feedback
only when an existing output protocol is known to work; input support alone does
not establish rumble support. Valve profiles retain read/write access for
hid-steam input delivery; the Legion Go and Go S profiles open read-only. Verify
actual presses/releases and concurrent access with Steam/InputPlumber on hardware before
claiming support. A successfully opened interface may still deliver no input.

The Legion Go profile reads 60-byte reports on USB interface `02` for Lenovo
`17ef:6182`, `6183`, `6184`, and `61eb`. It decodes physical controls directly
without taking an exclusive grab or changing InputPlumber configuration. Use the
default **Legacy** controller reader for this profile; the opt-in SDL reader
does not use these HID profiles. FPS mode is excluded, and a mode change to FPS
releases held recording controls. Device nodes moved out of `/dev/hidraw*` by
InputPlumber are not discovered by this profile.
