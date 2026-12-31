(function (deckyFrontendLib, React) {
    'use strict';

    function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

    var React__default = /*#__PURE__*/_interopDefaultLegacy(React);

    const unavailable = "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.";
    async function requestPluginUpdate(update) {
        try {
            const loader = (typeof window === "undefined" ? undefined :
                window.DeckyBackend);
            if (typeof loader?.call !== "function")
                return { success: false, error: unavailable };
            // Defense against accidentally handing a remote artifact to Loader.
            if (!/^file:\/\/\/tmp\/decktation-update-[A-Za-z0-9_-]+\.zip$/.test(update.artifact)) {
                return { success: false, error: "The update could not be verified, so it was not installed." };
            }
            const result = await loader.call("utilities/install_plugin", update.artifact, "Decktation", update.version, update.hash, 2);
            if (result === false || (result && typeof result === "object" &&
                "success" in result && result.success === false)) {
                return { success: false, error: unavailable };
            }
            // This requests a native prompt; it does not report installation success.
            leaveStalePluginPanel();
            return { success: true };
        }
        catch (_error) {
            return { success: false, error: unavailable };
        }
    }
    /** Optional navigation workaround for Loader #976; no Steam patches or reloads. */
    function leaveStalePluginPanel() {
        try {
            const state = (typeof window === "undefined" ? undefined :
                window.DeckyPluginLoader?.deckyState);
            if (typeof state?.publicState !== "function" || typeof state.closeActivePlugin !== "function" ||
                state.publicState().activePlugin?.name !== "Decktation")
                return false;
            state.closeActivePlugin();
            return true;
        }
        catch (_error) {
            return false;
        }
    }

    var _manifest = {"name":"Decktation","version":"0.5.0","author":"silverfoxy","flags":["root"],"api_version":1,"publish":{"tags":["voice","dictation","speech-to-text","input","chat","gaming","accessibility"],"description":"Push-to-talk dictation for Steam Deck. Context-aware speech-to-text using whisper.cpp.","image":"https://raw.githubusercontent.com/silverfoxy/decktation/master/store-card.png"}};

    const manifest = _manifest;
    const API_VERSION = 3;
    if (!manifest?.name) {
        throw new Error('[@decky/api]: Failed to find plugin manifest.');
    }
    const internalAPIConnection = window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit;
    if (!internalAPIConnection) {
        throw new Error('[@decky/api]: Failed to connect to the loader as as the loader API was not initialized. This is likely a bug in Decky Loader.');
    }
    let api;
    try {
        api = internalAPIConnection.connect(API_VERSION, manifest.name);
    }
    catch {
        api = internalAPIConnection.connect(1, manifest.name);
        console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version 1. Some features may not work.`);
    }
    if (api._version != API_VERSION) {
        console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version ${api._version}. Some features may not work.`);
    }
    api.call;
    const callable = api.callable;
    api.addEventListener;
    api.removeEventListener;
    api.tabsHook;
    const routerHook = api.routerHook;
    const toaster = api.toaster;
    api.openFilePicker;
    api.executeInTab;
    api.injectCssIntoTab;
    api.removeCssFromTab;
    api.fetchNoCors;
    api.getExternalResourceURL;
    api.useQuickAccessVisible;

    var Back$9 = "Back";
    var Enable$9 = "Enable";
    var Language$9 = "Language";
    var Binding$9 = "Binding";
    var Result$9 = "Result";
    var Model$9 = "Model";
    var Sending$9 = "Sending";
    var Confirm$9 = "Confirm";
    var Manual$9 = "Manual";
    var Feedback$9 = "Feedback";
    var Toast$9 = "Toast";
    var Overlay$9 = "Overlay";
    var None$9 = "None";
    var Diagnostics$9 = "Diagnostics";
    var Controller$9 = "Controller";
    var Yes$9 = "Yes";
    var No$9 = "No";
    var Backend$9 = "Backend";
    var Ready$9 = "Ready";
    var Unavailable$9 = "Unavailable";
    var Loading$9 = "Loading";
    var Share$9 = "Share";
    var Permissions$9 = "Permissions";
    var Recording$9 = "Recording";
    var Generic$9 = "Generic";
    var Interface$9 = "Interface";
    var Mode$9 = "Mode";
    var Send$9 = "Send";
    var Cancel$9 = "Cancel";
    var Updates$9 = "Updates";
    var capturing$9 = "capturing";
    var complete$9 = "complete";
    var stopped$9 = "stopped";
    var Source$9 = "Source";
    var Pressed$9 = "Pressed";
    var Released$9 = "Released";
    var ms$a = "ms";
    var Paste$9 = "Paste (default)";
    var Parakeet$9 = "Parakeet";
    var Whisper$9 = "Whisper";
    var V3$9 = "V3";
    var Unchanged$9 = "Unchanged";
    var Mute$9 = "Mute";
    var On$9 = "On";
    var Off$9 = "Off";
    var TinyASR$9 = "TinyASR";
    var Multilingual$9 = "Multilingual";
    var en$1 = {
      Back: Back$9,
      Enable: Enable$9,
      "Quick settings": "Quick settings",
      Language: Language$9,
      Binding: Binding$9,
      "Edit Bindings": "Edit Bindings",
      "Try it": "Try it",
      "Recording...": "Recording...",
      "Transcribing...": "Transcribing...",
      "Test Dictation (3s)": "Test Dictation (3s)",
      "Shows a transcription here without sending text to your game.": "Shows a transcription here without sending text to your game.",
      Result: Result$9,
      "No speech detected": "No speech detected",
      "Advanced settings": "Advanced settings",
      "Transcription model": "Transcription model",
      Model: Model$9,
      "Recording binding": "Recording binding",
      Sending: Sending$9,
      Confirm: Confirm$9,
      "Delay before send": "Delay before send",
      Manual: Manual$9,
      "You press Enter": "You press Enter",
      "Spoken channel language": "Spoken channel language",
      "Follow transcription language": "Follow transcription language",
      "Auto Detect matches channel phrases across all supported languages.": "Auto Detect matches channel phrases across all supported languages.",
      "Trigger examples: {triggers}": "Trigger examples: {triggers}",
      "Remember channel": "Remember channel",
      "Reuse the last spoken channel": "Reuse the last spoken channel",
      Feedback: Feedback$9,
      "Recording cue": "Recording cue",
      Toast: Toast$9,
      Overlay: Overlay$9,
      None: None$9,
      "Haptic feedback": "Haptic feedback",
      "Cues on the controller when recording starts and stops": "Cues on the controller when recording starts and stops",
      Diagnostics: Diagnostics$9,
      "Help & permissions": "Help & permissions",
      "Input and service": "Input and service",
      Controller: Controller$9,
      "Binding supported": "Binding supported",
      Yes: Yes$9,
      No: No$9,
      "Held buttons": "Held buttons",
      "Keyboard helper": "Keyboard helper",
      Backend: Backend$9,
      Ready: Ready$9,
      Unavailable: Unavailable$9,
      Loading: Loading$9,
      "Diagnostics sharing": "Diagnostics sharing",
      Share: Share$9,
      "Optional scrubbed diagnostics sent to Sentry": "Optional scrubbed diagnostics sent to Sentry",
      "How to use": "How to use",
      Permissions: Permissions$9,
      "Auto Detect": "Auto Detect",
      "Popular Steam languages": "Popular Steam languages",
      "Other languages": "Other languages",
      "Add Button": "Add Button",
      "Button {number}": "Button {number}",
      "Remove button {number}": "Remove button {number}",
      "Hold {binding} to record": "Hold {binding} to record",
      "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.": "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.",
      "together ": "together ",
      "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.": "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.",
      "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.": "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.",
      "whisper.cpp runs on the GPU via Vulkan.": "whisper.cpp runs on the GPU via Vulkan.",
      "whisper.cpp runs on the CPU.": "whisper.cpp runs on the CPU.",
      "Connecting to Decktation...": "Connecting to Decktation...",
      "Keyboard helper unavailable. Reload or reinstall Decktation.": "Keyboard helper unavailable. Reload or reinstall Decktation.",
      "Downloading transcription model...": "Downloading transcription model...",
      "Cancel download": "Cancel download",
      "Cancelling model download...": "Cancelling model download...",
      "Model download cancelled.": "Model download cancelled.",
      "Could not cancel model download.": "Could not cancel model download.",
      "Loading transcription model...": "Loading transcription model...",
      "Decktation is off": "Decktation is off",
      "Model not ready": "Model not ready",
      "Controller unavailable": "Controller unavailable",
      "Backend unavailable: {error}": "Backend unavailable: {error}",
      "Recording for 3 seconds...": "Recording for 3 seconds...",
      Recording: Recording$9,
      "Sending in {seconds}s": "Sending in {seconds}s",
      "\"{text}\" — hold PTT to cancel": "\"{text}\" — hold PTT to cancel",
      "Interface language": "Interface language",
      "Automatic (system)": "Automatic (Steam)",
      "Only changes the menu language, not the dictation language.": "Only changes the menu language, not the dictation language.",
      Generic: Generic$9,
      "Base · Fast": "Base · Fast",
      "Small · Balanced": "Small · Balanced",
      "Medium · More accurate": "Medium · More accurate",
      "Could not start test recording": "Could not start test recording",
      "Could not transcribe test recording": "Could not transcribe test recording",
      "Could not read test transcription": "Could not read test transcription",
      "Could not update enabled state": "Could not update enabled state",
      "Could not load Whisper model": "Could not load Whisper model",
      "Could not remove button": "Could not remove button",
      "Could not update channel setting": "Could not update channel setting",
      "Could not update recording cue": "Could not update recording cue",
      "Could not update haptic feedback": "Could not update haptic feedback",
      "Could not update diagnostics setting": "Could not update diagnostics setting",
      "Could not update game": "Could not update game",
      "Could not update model size": "Could not update model size",
      "Could not update binding": "Could not update binding",
      "Could not update language": "Could not update language",
      "L1 Bumper": "L1 Bumper",
      "R1 Bumper": "R1 Bumper",
      "L2 Trigger": "L2 Trigger",
      "R2 Trigger": "R2 Trigger",
      "L4 Grip": "L4 Grip",
      "R4 Grip": "R4 Grip",
      "L5 Grip": "L5 Grip",
      "R5 Grip": "R5 Grip",
      "Waiting for input": "Waiting for input",
      "Status unavailable": "Status unavailable",
      "Backend status request failed": "Backend status request failed",
      "Could not update language setting": "Could not update language setting",
      Interface: Interface$9,
      Mode: Mode$9,
      "Review transcription": "Review transcription",
      "Transcription sending": "Transcription sending",
      "Send immediately": "Send immediately",
      "Review before sending": "Review before sending",
      "Send after countdown": "Send after countdown",
      "Type text as keystrokes": "Type text as keystrokes",
      "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.": "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.",
      "Could not update text insertion mode": "Could not update text insertion mode",
      "Keyboard backend": "Keyboard backend",
      "Could not update keyboard backend": "Could not update keyboard backend",
      "Text insertion": "Text insertion",
      "Paste (default)": "Paste (default)",
      "Press Enter yourself": "Press Enter yourself",
      "Type into chat without submitting": "Type into chat without submitting",
      Send: Send$9,
      Cancel: Cancel$9,
      "Type into chat": "Type into chat",
      "Review confirmation": "Review confirmation",
      "After typing, press Enter in the game": "After typing, press Enter in the game",
      "Open Decktation to retry": "Open Decktation to retry",
      "Could not approve draft": "Could not approve draft",
      "Could not cancel draft": "Could not cancel draft",
      "Could not update sending mode": "Could not update sending mode",
      "Transcription. Use Up and Down to scroll.": "Transcription. Use Up and Down to scroll.",
      "Closes this menu before typing into your game. Keep your game in the foreground.": "Closes this menu before typing into your game. Keep your game in the foreground.",
      "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.": "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.",
      "“{text}” — open Decktation to review, send or cancel": "“{text}” — open Decktation to review, send or cancel",
      "Typing transcription…": "Typing transcription…",
      "Open Decktation to retry typing": "Open Decktation to retry typing",
      "Open Decktation to review and send": "Open Decktation to review and send",
      "Open Decktation to review all": "Open Decktation to review all",
      "Close Steam menus and return to your game": "Close Steam menus and return to your game",
      "Open Decktation to confirm sending": "Open Decktation to confirm sending",
      "Update available": "Update available",
      "Preparing update...": "Preparing update...",
      "Waiting for Decky confirmation...": "Waiting for Decky confirmation...",
      "Update to {version}": "Update to {version}",
      Updates: Updates$9,
      "Version {version}": "Version {version}",
      "Update available: {version}": "Update available: {version}",
      "Up to date": "Up to date",
      "Checking for updates...": "Checking for updates...",
      "Install Decktation-rootless.zip from GitHub Releases to update.": "Install Decktation-rootless.zip from GitHub Releases to update.",
      "Check again": "Check again",
      "Check for updates": "Check for updates",
      "Decktation update available": "Decktation update available",
      "Could not check for updates.": "Could not check for updates.",
      "The update could not be verified, so it was not installed.": "The update could not be verified, so it was not installed.",
      "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.": "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.",
      "An update is already being prepared.": "An update is already being prepared.",
      "Wait for the transcription model to finish loading.": "Wait for the transcription model to finish loading.",
      "Finish the current dictation before updating.": "Finish the current dictation before updating.",
      "Binding saved: {binding}": "Binding saved: {binding}",
      "Binding cancelled. Your previous binding is unchanged.": "Binding cancelled. Your previous binding is unchanged.",
      "Could not start binding capture": "Could not start binding capture",
      "Release all buttons to start listening.": "Release all buttons to start listening.",
      "Hold your new combination together. Release to save.": "Hold your new combination together. Release to save.",
      "Detected:": "Detected:",
      "Listening…": "Listening…",
      "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.": "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.",
      "Cancel (touch)": "Cancel (touch)",
      "Change binding": "Change binding",
      "Spoken punctuation": "Spoken punctuation",
      "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.": "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.",
      "Could not set spoken punctuation": "Could not set spoken punctuation",
      "Microphone troubleshooting": "Microphone troubleshooting",
      "Microphone guide. Use Up and Down to scroll.": "Microphone guide. Use Up and Down to scroll.",
      "Start with a dictation test": "Start with a dictation test",
      "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.": "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.",
      "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.": "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.",
      "If audio crackles, pops, or cuts out": "If audio crackles, pops, or cuts out",
      "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.": "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.",
      "Open Steam → Power → Switch to Desktop.": "Open Steam → Power → Switch to Desktop.",
      "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.": "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.",
      "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.": "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.",
      "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.": "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.",
      "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.": "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.",
      "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.": "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.",
      "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.": "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.",
      "If the problem persists": "If the problem persists",
      "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.": "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.",
      "Open full guide online": "Open full guide online",
      "Microphone help": "Microphone help",
      "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.": "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.",
      "Having problems with your microphone?": "Having problems with your microphone?",
      "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.": "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.",
      "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.": "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.",
      "Binding timed out. Your previous binding is unchanged.": "Binding timed out. Your previous binding is unchanged.",
      "Controller disconnected. Your previous binding is unchanged.": "Controller disconnected. Your previous binding is unchanged.",
      "Use at most five buttons.": "Use at most five buttons.",
      "Finish recording before changing the binding.": "Finish recording before changing the binding.",
      "Controller listener unavailable.": "Controller listener unavailable.",
      "Binding session ended.": "Binding session ended.",
      "Controller input debugger": "Controller input debugger",
      "Start 30-second capture": "Start 30-second capture",
      "Starting controller capture...": "Starting controller capture…",
      "Finalizing controller report...": "Finalizing controller report…",
      "Stop and review": "Stop and review",
      "Report preview": "Report preview",
      "Send this report to Sentry": "Send this report to Sentry",
      "Recording controller input": "Recording controller input",
      "seconds remaining": "seconds remaining",
      "Waiting for controller listener...": "Waiting for controller listener…",
      "Events captured": "Events captured",
      "Controller interfaces": "Controller interfaces",
      "Host metadata available": "Host metadata available",
      "Unavailable values are omitted.": "Unavailable values are omitted.",
      "Full sanitized report (scroll to inspect all fields)": "Full sanitized report (scroll to inspect all fields)",
      "Could not read controller report": "Could not read controller report",
      "Could not start controller debugger": "Could not start controller debugger",
      "Could not stop capture": "Could not stop capture",
      "Could not send controller report": "Could not send controller report",
      capturing: capturing$9,
      complete: complete$9,
      stopped: stopped$9,
      "Controller debugger did not respond. Try a new capture.": "Controller debugger did not respond. Try a new capture.",
      "Reconnecting controller capture...": "Reconnecting controller capture...",
      "Retry controller status": "Retry controller status",
      "Controller report ready for review": "Controller report ready for review",
      "Stop and review (touch or mouse)": "Stop and review (touch or mouse)",
      "Invalid controller capture status. Reopen Diagnostics to reconnect.": "Invalid controller capture status. Reopen Diagnostics to reconnect.",
      "Controller debugger disconnected.": "Controller debugger disconnected.",
      Source: Source$9,
      "Last transition": "Last transition",
      Pressed: Pressed$9,
      Released: Released$9,
      "No buttons held": "No buttons held",
      "No input yet": "No input yet",
      "Live input unavailable": "Live input unavailable",
      ms: ms$a,
      "Record up to 30 seconds of controller input.": "Record up to 30 seconds of controller input.",
      "Press each paddle, then A. Do not type.": "Press each paddle, then A. Do not type.",
      "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.": "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.",
      "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.": "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.",
      "Nothing is sent automatically. Send shares only this report with Sentry.": "Nothing is sent automatically. Send shares only this report with Sentry.",
      "Capture continues if you close this panel.": "Capture continues if you close this panel.",
      "Report submitted. Event ID": "Report submitted. Event ID",
      "Type (only English keyboard)": "Type (only English keyboard)",
      "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.": "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.",
      Paste: Paste$9,
      "Edit game profile": "Edit game profile",
      "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.": "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.",
      "New profile": "New profile",
      "New profile name": "New profile name",
      "Create profile": "Create profile",
      "Save or discard your changes before creating a profile.": "Save or discard your changes before creating a profile.",
      "Delete profile": "Delete profile",
      "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.": "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.",
      "Switch to another active profile in Mode before deleting this profile.": "Switch to another active profile in Mode before deleting this profile.",
      "Model type": "Model type",
      "Model variant": "Model variant",
      Parakeet: Parakeet$9,
      Whisper: Whisper$9,
      V3: V3$9,
      "Ultra · More accurate": "Ultra · More accurate",
      "Waiting for download data...": "Waiting for download data...",
      "No download data received for {seconds} seconds.": "No download data received for {seconds} seconds.",
      "Receiving download data...": "Receiving download data...",
      "Parakeet runs on the CPU via transcribe.cpp.": "Parakeet runs on the CPU via transcribe.cpp.",
      "Parakeet automatically detects the spoken language.": "Parakeet automatically detects the spoken language.",
      "Controller input (test build)": "Controller input (test build)",
      "SDL 3 (experimental)": "SDL 3 (experimental)",
      "Legacy (evdev / HID)": "Legacy (evdev / HID)",
      "Could not switch controller input": "Could not switch controller input",
      "Output volume while recording": "Output volume while recording",
      Unchanged: Unchanged$9,
      Mute: Mute$9,
      "Could not update recording volume": "Could not update recording volume",
      "Exact binding only": "Exact binding only",
      "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.": "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.",
      "Could not update exact binding": "Could not update exact binding",
      "Casual chat formatting": "Casual chat formatting",
      "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.": "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.",
      On: On$9,
      Off: Off$9,
      "Open chat with": "Open chat with",
      "Profile default": "Profile default",
      "Ctrl+Enter": "Ctrl+Enter",
      "Shift+Enter": "Shift+Enter",
      "Ctrl+Shift+Enter": "Ctrl+Shift+Enter",
      "None (chat already open)": "None (chat already open)",
      TinyASR: TinyASR$9,
      Multilingual: Multilingual$9,
      "TinyASR languages": "TinyASR languages",
      "TinyASR runs locally on the CPU and downloads a model for the selected language.": "TinyASR runs locally on the CPU and downloads a model for the selected language.",
      "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.": "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed."
    };

    var af = "Afrikaans";
    var am = "አማርኛ";
    var ar = "العربية";
    var as = "অসমীয়া";
    var az = "Azərbaycanca";
    var ba = "Башҡортса";
    var be = "Беларуская";
    var bg = "Български";
    var bn = "বাংলা";
    var bo = "བོད་སྐད་";
    var br = "Brezhoneg";
    var bs = "Bosanski";
    var ca = "Català";
    var cs = "Čeština";
    var cy = "Cymraeg";
    var da = "Dansk";
    var de$1 = "Deutsch";
    var el = "Ελληνικά";
    var en = "English";
    var es$1 = "Español";
    var et = "Eesti";
    var eu = "Euskara";
    var fa = "فارسی";
    var fi = "Suomi";
    var fo = "Føroyskt";
    var fr$1 = "Français";
    var gl = "Galego";
    var gu = "ગુજરાતી";
    var ha = "Hausa";
    var haw = "ʻŌlelo Hawaiʻi";
    var he = "עברית";
    var hi = "हिन्दी";
    var hr = "Hrvatski";
    var ht = "Kreyòl ayisyen";
    var hu = "Magyar";
    var hy = "Հայերեն";
    var id = "Bahasa Indonesia";
    var is = "Íslenska";
    var it = "Italiano";
    var ja$1 = "日本語";
    var jw = "Basa Jawa";
    var ka = "ქართული";
    var kk = "Қазақша";
    var km = "ខ្មែរ";
    var kn = "ಕನ್ನಡ";
    var ko$1 = "한국어";
    var la = "Latina";
    var lb = "Lëtzebuergesch";
    var ln = "Lingála";
    var lo = "ລາວ";
    var lt = "Lietuvių";
    var lv = "Latviešu";
    var mg = "Malagasy";
    var mi = "Māori";
    var mk = "Македонски";
    var ml = "മലയാളം";
    var mn = "Монгол";
    var mr = "मराठी";
    var ms$9 = "Bahasa Melayu";
    var mt = "Malti";
    var my = "မြန်မာ";
    var ne = "नेपाली";
    var nl = "Nederlands";
    var nn = "Norsk nynorsk";
    var no = "Norsk";
    var oc = "Occitan";
    var pa = "ਪੰਜਾਬੀ";
    var pl$1 = "Polski";
    var ps = "پښتو";
    var pt$1 = "Português";
    var ro = "Română";
    var ru$1 = "Русский";
    var sa = "संस्कृतम्";
    var sd = "سنڌي";
    var si = "සිංහල";
    var sk = "Slovenčina";
    var sl = "Slovenščina";
    var sn = "ChiShona";
    var so = "Soomaali";
    var sq = "Shqip";
    var sr = "Српски";
    var su = "Basa Sunda";
    var sv = "Svenska";
    var sw = "Kiswahili";
    var ta = "தமிழ்";
    var te = "తెలుగు";
    var tg = "Тоҷикӣ";
    var th = "ไทย";
    var tk = "Türkmençe";
    var tl = "Tagalog";
    var tr = "Türkçe";
    var tt = "Татарча";
    var uk = "Українська";
    var ur = "اردو";
    var uz = "Oʻzbekcha";
    var vi = "Tiếng Việt";
    var yi = "ייִדיש";
    var yo = "Yorùbá";
    var yue = "粵語";
    var zh$1 = "中文";
    var languageNames = {
      af: af,
      am: am,
      ar: ar,
      as: as,
      az: az,
      ba: ba,
      be: be,
      bg: bg,
      bn: bn,
      bo: bo,
      br: br,
      bs: bs,
      ca: ca,
      cs: cs,
      cy: cy,
      da: da,
      de: de$1,
      el: el,
      en: en,
      es: es$1,
      et: et,
      eu: eu,
      fa: fa,
      fi: fi,
      fo: fo,
      fr: fr$1,
      gl: gl,
      gu: gu,
      ha: ha,
      haw: haw,
      he: he,
      hi: hi,
      hr: hr,
      ht: ht,
      hu: hu,
      hy: hy,
      id: id,
      is: is,
      it: it,
      ja: ja$1,
      jw: jw,
      ka: ka,
      kk: kk,
      km: km,
      kn: kn,
      ko: ko$1,
      la: la,
      lb: lb,
      ln: ln,
      lo: lo,
      lt: lt,
      lv: lv,
      mg: mg,
      mi: mi,
      mk: mk,
      ml: ml,
      mn: mn,
      mr: mr,
      ms: ms$9,
      mt: mt,
      my: my,
      ne: ne,
      nl: nl,
      nn: nn,
      no: no,
      oc: oc,
      pa: pa,
      pl: pl$1,
      ps: ps,
      pt: pt$1,
      ro: ro,
      ru: ru$1,
      sa: sa,
      sd: sd,
      si: si,
      sk: sk,
      sl: sl,
      sn: sn,
      so: so,
      sq: sq,
      sr: sr,
      su: su,
      sv: sv,
      sw: sw,
      ta: ta,
      te: te,
      tg: tg,
      th: th,
      tk: tk,
      tl: tl,
      tr: tr,
      tt: tt,
      uk: uk,
      ur: ur,
      uz: uz,
      vi: vi,
      yi: yi,
      yo: yo,
      yue: yue,
      zh: zh$1
    };

    var Back$8 = "Volver";
    var Enable$8 = "Activar";
    var Language$8 = "Idioma del dictado";
    var Binding$8 = "Combinación";
    var Result$8 = "Resultado";
    var Model$8 = "Modelo";
    var Sending$8 = "Envío";
    var Confirm$8 = "Confirmar";
    var Manual$8 = "Envío manual";
    var Feedback$8 = "Indicadores";
    var Toast$8 = "Notificación";
    var Overlay$8 = "Indicador en pantalla";
    var None$8 = "Ninguno";
    var Diagnostics$8 = "Diagnóstico";
    var Controller$8 = "Mando";
    var Yes$8 = "Sí";
    var No$8 = "No";
    var Backend$8 = "Servicio del plugin";
    var Ready$8 = "Listo";
    var Unavailable$8 = "No disponible";
    var Loading$8 = "Cargando";
    var Share$8 = "Compartir";
    var Permissions$8 = "Permisos";
    var Recording$8 = "Grabación";
    var Generic$8 = "Texto general";
    var Interface$8 = "Interfaz";
    var Mode$8 = "Modo";
    var Send$8 = "Enviar";
    var Cancel$8 = "Cancelar";
    var Updates$8 = "Actualizaciones";
    var capturing$8 = "capturing";
    var complete$8 = "complete";
    var stopped$8 = "stopped";
    var Source$8 = "Origen";
    var Pressed$8 = "Pulsado";
    var Released$8 = "Soltado";
    var ms$8 = "ms";
    var Paste$8 = "Pegar (predeterminado)";
    var Parakeet$8 = "Parakeet";
    var Whisper$8 = "Whisper";
    var V3$8 = "V3";
    var Unchanged$8 = "Sin cambios";
    var Mute$8 = "Silenciar";
    var On$8 = "Activado";
    var Off$8 = "Desactivado";
    var TinyASR$8 = "TinyASR";
    var Multilingual$8 = "Multilingüe";
    var es = {
      Back: Back$8,
      Enable: Enable$8,
      "Quick settings": "Ajustes rápidos",
      Language: Language$8,
      Binding: Binding$8,
      "Edit Bindings": "Editar combinación",
      "Try it": "Prueba de dictado",
      "Recording...": "Grabando...",
      "Transcribing...": "Transcribiendo...",
      "Test Dictation (3s)": "Probar dictado (3 s)",
      "Shows a transcription here without sending text to your game.": "Muestra el texto aquí sin enviarlo al juego.",
      Result: Result$8,
      "No speech detected": "No se detectó voz",
      "Advanced settings": "Ajustes avanzados",
      "Transcription model": "Modelo de transcripción",
      Model: Model$8,
      "Recording binding": "Combinación para grabar",
      Sending: Sending$8,
      Confirm: Confirm$8,
      "Delay before send": "Esperar antes de enviar",
      Manual: Manual$8,
      "You press Enter": "Pulsa Intro para enviar",
      "Spoken channel language": "Idioma de los canales hablados",
      "Follow transcription language": "Usar el idioma de transcripción",
      "Auto Detect matches channel phrases across all supported languages.": "La detección automática busca frases de canal en todos los idiomas compatibles.",
      "Trigger examples: {triggers}": "Ejemplos de activadores: {triggers}",
      "Remember channel": "Recordar canal",
      "Reuse the last spoken channel": "Reutilizar el último canal indicado",
      Feedback: Feedback$8,
      "Recording cue": "Indicador de grabación",
      Toast: Toast$8,
      Overlay: Overlay$8,
      None: None$8,
      "Haptic feedback": "Vibración al grabar",
      "Cues on the controller when recording starts and stops": "Vibración en el mando al iniciar y terminar la grabación",
      Diagnostics: Diagnostics$8,
      "Help & permissions": "Ayuda y permisos",
      "Input and service": "Entrada y servicio",
      Controller: Controller$8,
      "Binding supported": "Combinación compatible",
      Yes: Yes$8,
      No: No$8,
      "Held buttons": "Botones pulsados",
      "Keyboard helper": "Servicio de teclado",
      Backend: Backend$8,
      Ready: Ready$8,
      Unavailable: Unavailable$8,
      Loading: Loading$8,
      "Diagnostics sharing": "Compartir diagnóstico",
      Share: Share$8,
      "Optional scrubbed diagnostics sent to Sentry": "Envía datos de diagnóstico depurados a Sentry (opcional)",
      "How to use": "Cómo usarlo",
      Permissions: Permissions$8,
      "Auto Detect": "Detección automática",
      "Popular Steam languages": "Idiomas habituales de Steam",
      "Other languages": "Otros idiomas",
      "Add Button": "Añadir botón",
      "Button {number}": "Botón {number}",
      "Remove button {number}": "Eliminar botón {number}",
      "Hold {binding} to record": "Mantén {binding} para grabar",
      "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.": "Mantén {binding} {together}para grabar. Suelta para transcribir y escribir en el juego o aplicación que esté en primer plano.",
      "together ": "a la vez ",
      "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.": "Decktation usa el acceso root de Decky para leer los botones del mando y generar eventos de teclado con el dictado. La transcripción se transmite como texto, nunca como un comando de consola.",
      "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.": "Base es el más rápido. Small equilibra rapidez y precisión. Medium ofrece más precisión, pero es más lento y puede descargarse al usarlo por primera vez.",
      "whisper.cpp runs on the GPU via Vulkan.": "whisper.cpp usa la GPU mediante Vulkan.",
      "whisper.cpp runs on the CPU.": "whisper.cpp usa la CPU.",
      "Connecting to Decktation...": "Conectando con Decktation...",
      "Keyboard helper unavailable. Reload or reinstall Decktation.": "El servicio de teclado no está disponible. Recarga o reinstala Decktation.",
      "Downloading transcription model...": "Descargando el modelo de transcripción...",
      "Cancel download": "Cancelar descarga",
      "Cancelling model download...": "Cancelando descarga del modelo...",
      "Model download cancelled.": "Descarga del modelo cancelada.",
      "Could not cancel model download.": "No se pudo cancelar la descarga del modelo.",
      "Loading transcription model...": "Cargando el modelo de transcripción...",
      "Decktation is off": "Decktation está desactivado",
      "Model not ready": "El modelo no está listo",
      "Controller unavailable": "Mando no disponible",
      "Backend unavailable: {error}": "Servicio no disponible: {error}",
      "Recording for 3 seconds...": "Grabando durante 3 segundos...",
      Recording: Recording$8,
      "Sending in {seconds}s": "Envío en {seconds} s",
      "\"{text}\" — hold PTT to cancel": "«{text}» — mantén la combinación de grabación para cancelar",
      "Interface language": "Idioma de la interfaz",
      "Automatic (system)": "Automático (Steam)",
      "Only changes the menu language, not the dictation language.": "Solo cambia el idioma del menú, no el del dictado.",
      Generic: Generic$8,
      "Base · Fast": "Base · Rápido",
      "Small · Balanced": "Small · Equilibrado",
      "Medium · More accurate": "Medium · Más preciso",
      "Could not start test recording": "No se pudo iniciar la prueba",
      "Could not transcribe test recording": "No se pudo transcribir la prueba",
      "Could not read test transcription": "No se pudo leer el resultado de la prueba",
      "Could not update enabled state": "No se pudo activar o desactivar Decktation",
      "Could not load Whisper model": "No se pudo cargar el modelo Whisper",
      "Could not remove button": "No se pudo eliminar el botón",
      "Could not update channel setting": "No se pudo cambiar el ajuste del canal",
      "Could not update recording cue": "No se pudo cambiar el indicador de grabación",
      "Could not update haptic feedback": "No se pudo cambiar la vibración",
      "Could not update diagnostics setting": "No se pudo cambiar el ajuste de diagnóstico",
      "Could not update game": "No se pudo cambiar el modo",
      "Could not update model size": "No se pudo cambiar el modelo",
      "Could not update binding": "No se pudo cambiar la combinación",
      "Could not update language": "No se pudo cambiar el idioma",
      "L1 Bumper": "L1 (superior)",
      "R1 Bumper": "R1 (superior)",
      "L2 Trigger": "L2 (gatillo)",
      "R2 Trigger": "R2 (gatillo)",
      "L4 Grip": "L4 (trasero)",
      "R4 Grip": "R4 (trasero)",
      "L5 Grip": "L5 (trasero)",
      "R5 Grip": "R5 (trasero)",
      "Waiting for input": "Esperando entrada",
      "Status unavailable": "Estado no disponible",
      "Backend status request failed": "No se pudo consultar el estado del servicio",
      "Could not update language setting": "No se pudo cambiar el idioma del dictado",
      Interface: Interface$8,
      Mode: Mode$8,
      "Review transcription": "Revisar transcripción",
      "Transcription sending": "Envío de la transcripción",
      "Send immediately": "Enviar inmediatamente",
      "Review before sending": "Revisar antes de enviar",
      "Send after countdown": "Enviar tras la cuenta atrás",
      "Type text as keystrokes": "Escribir texto como pulsaciones de teclas",
      "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.": "Para juegos que bloquean el pegado, como Old School RuneScape. Más lento; solo distribución de teclado estadounidense y ASCII.",
      "Could not update text insertion mode": "No se pudo cambiar el modo de entrada de texto",
      "Keyboard backend": "Motor de teclado",
      "Could not update keyboard backend": "No se pudo cambiar el motor de teclado",
      "Press Enter yourself": "Pulsar Enter manualmente",
      "Type into chat without submitting": "Escribir en el chat sin enviar",
      Send: Send$8,
      Cancel: Cancel$8,
      "Type into chat": "Escribir en el chat",
      "Review confirmation": "Confirmación de la revisión",
      "After typing, press Enter in the game": "Después de escribir, pulsa Enter en el juego",
      "Open Decktation to retry": "Abre Decktation para reintentar",
      "Could not approve draft": "No se pudo aprobar el borrador",
      "Could not cancel draft": "No se pudo cancelar el borrador",
      "Could not update sending mode": "No se pudo cambiar el modo de envío",
      "Transcription. Use Up and Down to scroll.": "Transcripción. Usa Arriba y Abajo para desplazarte.",
      "Closes this menu before typing into your game. Keep your game in the foreground.": "Cierra este menú antes de escribir en el juego. Mantén el juego en primer plano.",
      "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.": "La revisión permanece visible hasta que decidas. Pulsa {binding} para enviar; mantenlo pulsado para cancelar. Abre Decktation para revisar textos largos.",
      "“{text}” — open Decktation to review, send or cancel": "“{text}” — abre Decktation para revisar, enviar o cancelar",
      "Typing transcription…": "Escribiendo transcripción…",
      "Open Decktation to retry typing": "Abre Decktation para reintentar la escritura",
      "Open Decktation to review and send": "Abre Decktation para revisar y enviar",
      "Open Decktation to review all": "Abre Decktation para revisar todo",
      "Close Steam menus and return to your game": "Cierra los menús de Steam y vuelve al juego",
      "Open Decktation to confirm sending": "Abre Decktation para confirmar el envío",
      "Update available": "Actualización disponible",
      "Preparing update...": "Preparando actualización...",
      "Waiting for Decky confirmation...": "Esperando confirmación de Decky...",
      "Update to {version}": "Actualizar a {version}",
      Updates: Updates$8,
      "Version {version}": "Versión {version}",
      "Update available: {version}": "Actualización disponible: {version}",
      "Up to date": "Al día",
      "Checking for updates...": "Buscando actualizaciones...",
      "Install Decktation-rootless.zip from GitHub Releases to update.": "Para actualizar, instala Decktation-rootless.zip desde las publicaciones de GitHub.",
      "Check again": "Comprobar de nuevo",
      "Check for updates": "Buscar actualizaciones",
      "Decktation update available": "Actualización de Decktation disponible",
      "Could not check for updates.": "No se pudieron buscar actualizaciones.",
      "The update could not be verified, so it was not installed.": "No se pudo verificar la actualización, por lo que no se instaló.",
      "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.": "El instalador de complementos de Decky no está disponible en esta versión. Actualiza manualmente con el ZIP de Decktation.",
      "An update is already being prepared.": "Ya se está preparando una actualización.",
      "Wait for the transcription model to finish loading.": "Espera a que termine de cargar el modelo de transcripción.",
      "Finish the current dictation before updating.": "Termina el dictado actual antes de actualizar.",
      "Binding saved: {binding}": "Asignación guardada: {binding}",
      "Binding cancelled. Your previous binding is unchanged.": "Asignación cancelada. Se mantiene la asignación anterior.",
      "Could not start binding capture": "No se pudo iniciar la captura de la asignación",
      "Release all buttons to start listening.": "Suelta todos los botones para empezar a escuchar.",
      "Hold your new combination together. Release to save.": "Mantén pulsada la nueva combinación. Suelta para guardarla.",
      "Detected:": "Detectado:",
      "Listening…": "Escuchando…",
      "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.": "De uno a cinco botones. Steam y acceso rápido están excluidos. La captura caduca a los 20 segundos.",
      "Cancel (touch)": "Cancelar (tocar)",
      "Change binding": "Cambiar asignación",
      "Spoken punctuation": "Puntuación hablada",
      "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.": "Con inglés o detección automática, di comma, period o question mark para insertar signos de puntuación. Desactiva esta opción para escribir esas palabras literalmente.",
      "Could not set spoken punctuation": "No se pudo configurar la puntuación hablada",
      "Microphone troubleshooting": "Solucionar problemas del micrófono",
      "Microphone guide. Use Up and Down to scroll.": "Guía del micrófono. Usa Arriba y Abajo para desplazarte.",
      "Start with a dictation test": "Empieza con una prueba de dictado",
      "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.": "Activa Decktation, espera a que indique Listo y ejecuta Probar dictado (3 s) en la página principal. Habla con claridad. El resultado se muestra en el panel y no se escribe en el juego.",
      "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.": "Comprueba que el micrófono integrado o los auriculares funcionan en otra aplicación. Si en Steam se oye bien pero falla el dictado, comprueba el dispositivo de grabación predeterminado del sistema.",
      "If audio crackles, pops, or cuts out": "Si el audio cruje, chasquea o se corta",
      "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.": "Un usuario de Steam Deck LCD informó de una mejora al desactivar el procesamiento de voz de Steam. Es una solución de la comunidad, sin garantías. No se ha determinado su efecto sobre la entrada de audio de Decktation.",
      "Open Steam → Power → Switch to Desktop.": "Abre Steam → Energía → Cambiar a Escritorio.",
      "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.": "En Steam, abre Amigos y chat → icono de engranaje → Voz. Algunas versiones también tienen Steam → Parámetros → Voz.",
      "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.": "Selecciona el dispositivo de entrada de voz. Inicia la prueba del micrófono, habla, escucha si hay chasquidos o faltan palabras y detén la prueba.",
      "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.": "Anota los ajustes actuales. En Mostrar ajustes avanzados, prueba a desactivar la cancelación de ruido, la cancelación de eco y el control automático de volumen o ganancia.",
      "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.": "Repite la prueba del micrófono. Si mejora, reactiva las opciones una a una para identificar qué ajuste ayuda.",
      "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.": "Vuelve al modo Juego y repite la prueba de dictado de tres segundos de Decktation antes de probar en un juego.",
      "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.": "Restaura los ajustes anteriores si no ayuda. Desactivar el procesamiento puede aumentar el ruido de fondo o el eco de los altavoces y afectar al chat de voz de Steam.",
      "If the problem persists": "Si el problema persiste",
      "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.": "Al informar del problema, incluye el modelo de Deck (LCD u OLED), las versiones de SteamOS y del cliente de Steam, el micrófono o los auriculares y si la mejora se mantiene en modo Juego y tras reiniciar. Comprueba los errores en el último registro del plugin.",
      "Open full guide online": "Abrir la guía completa en línea",
      "Microphone help": "Ayuda del micrófono",
      "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.": "¿No reconoce la voz, faltan palabras o el audio cruje? Consulta aquí la guía del micrófono.",
      "Having problems with your microphone?": "¿Problemas con el micrófono?",
      "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.": "Envía a Sentry errores depurados de datos sensibles, recuentos de uso y métricas de rendimiento, incluido el motor de inferencia y datos generales del dispositivo y del sistema. El audio y las transcripciones permanecen en el dispositivo.",
      "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.": "Di command gg para introducir /gg, o command ready para /ready. Usa inglés o detección automática. Los comandos respetan los ajustes de envío.",
      "Binding timed out. Your previous binding is unchanged.": "Se agotó el tiempo. Se mantiene la asignación anterior.",
      "Controller disconnected. Your previous binding is unchanged.": "Mando desconectado. Se mantiene la asignación anterior.",
      "Use at most five buttons.": "Usa un máximo de cinco botones.",
      "Finish recording before changing the binding.": "Termina la grabación antes de cambiar la asignación.",
      "Controller listener unavailable.": "El detector de mandos no está disponible.",
      "Binding session ended.": "La sesión de asignación ha terminado.",
      "Controller input debugger": "Controller input debugger",
      "Start 30-second capture": "Start 30-second capture",
      "Stop and review": "Stop and review",
      "Report preview": "Report preview",
      "Send this report to Sentry": "Send this report to Sentry",
      "Recording controller input": "Grabando entradas del mando",
      "seconds remaining": "segundos restantes",
      "Waiting for controller listener...": "Esperando al lector del mando…",
      "Events captured": "Eventos capturados",
      "Controller interfaces": "Interfaces de mando",
      "Host metadata available": "Metadatos del sistema disponibles",
      "Unavailable values are omitted.": "Se omiten los valores no disponibles.",
      "Full sanitized report (scroll to inspect all fields)": "Informe depurado completo (desplázate para ver todos los campos)",
      "Could not read controller report": "Could not read controller report",
      "Could not start controller debugger": "Could not start controller debugger",
      "Could not stop capture": "Could not stop capture",
      "Could not send controller report": "Could not send controller report",
      capturing: capturing$8,
      complete: complete$8,
      stopped: stopped$8,
      "Starting controller capture...": "Iniciando la captura del mando…",
      "Finalizing controller report...": "Finalizando el informe del mando…",
      "Controller debugger did not respond. Try a new capture.": "El depurador del mando no respondió. Intenta una nueva captura.",
      "Reconnecting controller capture...": "Reconectando la captura del mando…",
      "Retry controller status": "Reintentar estado del mando",
      "Controller report ready for review": "Informe del mando listo para revisar",
      "Stop and review (touch or mouse)": "Detener y revisar (táctil o ratón)",
      "Invalid controller capture status. Reopen Diagnostics to reconnect.": "Estado de captura no válido. Abre Diagnóstico de nuevo para reconectar.",
      "Controller debugger disconnected.": "Depurador del mando desconectado.",
      Source: Source$8,
      "Last transition": "Último cambio",
      Pressed: Pressed$8,
      Released: Released$8,
      "No buttons held": "Ningún botón pulsado",
      "No input yet": "Aún no hay entrada",
      "Live input unavailable": "Entrada en directo no disponible",
      ms: ms$8,
      "Record up to 30 seconds of controller input.": "Graba hasta 30 segundos de entrada del mando.",
      "Press each paddle, then A. Do not type.": "Pulsa cada palanca trasera y luego A. No escribas.",
      "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.": "La navegación con el mando está en pausa. Steam/Acceso rápido puede abrir menús. Termina a los 30 segundos; usa la pantalla táctil o el ratón para detener antes.",
      "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.": "Incluye datos del sistema y su versión, interfaces del mando y cambios de botones. Excluye escritura, audio, transcripciones, números de serie y rutas de entrada.",
      "Nothing is sent automatically. Send shares only this report with Sentry.": "No se envía nada automáticamente. Enviar comparte solo este informe con Sentry.",
      "Capture continues if you close this panel.": "La captura continúa si cierras este panel.",
      "Report submitted. Event ID": "Informe enviado. ID del evento",
      "Text insertion": "Inserción de texto",
      "Paste (default)": "Pegar (predeterminado)",
      "Type (only English keyboard)": "Escribir (solo teclado inglés)",
      "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.": "Escribir requiere un teclado inglés (EE. UU.) y texto ASCII. Los demás caracteres no se introducen ni se envían.",
      Paste: Paste$8,
      "Edit game profile": "Editar perfil del juego",
      "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.": "Incluye un espacio después del comando de chat, por ejemplo \"/p \". Déjalo vacío para escribir sin un comando de canal.",
      "New profile": "Nuevo perfil",
      "New profile name": "Nombre del nuevo perfil",
      "Create profile": "Crear perfil",
      "Save or discard your changes before creating a profile.": "Guarda o descarta los cambios antes de crear un perfil.",
      "Delete profile": "Eliminar perfil",
      "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.": "¿Eliminar el perfil \"{name}\" y todos sus ajustes? También se perderán los cambios sin guardar.",
      "Switch to another active profile in Mode before deleting this profile.": "Activa otro perfil en Modo antes de eliminar este perfil.",
      "Model type": "Tipo de modelo",
      "Model variant": "Variante del modelo",
      Parakeet: Parakeet$8,
      Whisper: Whisper$8,
      V3: V3$8,
      "Ultra · More accurate": "Ultra · Más preciso",
      "Waiting for download data...": "Waiting for download data...",
      "No download data received for {seconds} seconds.": "No download data received for {seconds} seconds.",
      "Receiving download data...": "Receiving download data...",
      "Parakeet runs on the CPU via transcribe.cpp.": "Parakeet runs on the CPU via transcribe.cpp.",
      "Parakeet automatically detects the spoken language.": "Parakeet automatically detects the spoken language.",
      "Controller input (test build)": "Entrada del mando (versión de prueba)",
      "SDL 3 (experimental)": "SDL 3 (experimental)",
      "Legacy (evdev / HID)": "Anterior (evdev / HID)",
      "Could not switch controller input": "No se pudo cambiar la entrada del mando",
      "Output volume while recording": "Volumen de salida al grabar",
      Unchanged: Unchanged$8,
      Mute: Mute$8,
      "Could not update recording volume": "No se pudo actualizar el volumen de grabación",
      "Exact binding only": "Solo combinación exacta",
      "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.": "Espera 150 ms. Si se pulsa otro botón, se considera una combinación diferente y el dictado no se inicia.",
      "Could not update exact binding": "No se pudo actualizar la combinación exacta",
      "Casual chat formatting": "Formato de chat informal",
      "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.": "Convierte la primera letra a minúscula y elimina los puntos finales automáticos. Desactívalo para conservar las mayúsculas y la puntuación de la transcripción.",
      On: On$8,
      Off: Off$8,
      "Open chat with": "Abrir chat con",
      "Profile default": "Predeterminado del perfil",
      "Ctrl+Enter": "Ctrl+Intro",
      "Shift+Enter": "Mayús+Intro",
      "Ctrl+Shift+Enter": "Ctrl+Mayús+Intro",
      "None (chat already open)": "Ninguno (chat ya abierto)",
      TinyASR: TinyASR$8,
      Multilingual: Multilingual$8,
      "TinyASR languages": "Idiomas de TinyASR",
      "TinyASR runs locally on the CPU and downloads a model for the selected language.": "TinyASR se ejecuta localmente en la CPU y descarga un modelo para el idioma seleccionado.",
      "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.": "TinyASR descarga el modelo del idioma seleccionado y usa inglés para los idiomas sin paquete. La detección automática elige el idioma de lo que dices y descarga su paquete si hace falta."
    };

    var Back$7 = "Назад";
    var Enable$7 = "Включить";
    var Language$7 = "Язык диктовки";
    var Binding$7 = "Сочетание кнопок";
    var Result$7 = "Результат";
    var Model$7 = "Модель";
    var Sending$7 = "Отправка";
    var Confirm$7 = "Подтверждение";
    var Manual$7 = "Отправлять вручную";
    var Feedback$7 = "Индикаторы";
    var Toast$7 = "Уведомление";
    var Overlay$7 = "Индикатор на экране";
    var None$7 = "Нет";
    var Diagnostics$7 = "Диагностика";
    var Controller$7 = "Контроллер";
    var Yes$7 = "Да";
    var No$7 = "Нет";
    var Backend$7 = "Служба плагина";
    var Ready$7 = "Готово";
    var Unavailable$7 = "Недоступно";
    var Loading$7 = "Загрузка";
    var Share$7 = "Отправлять";
    var Permissions$7 = "Разрешения";
    var Recording$7 = "Запись";
    var Generic$7 = "Обычный ввод текста";
    var Interface$7 = "Интерфейс";
    var Mode$7 = "Режим";
    var Send$7 = "Отправить";
    var Cancel$7 = "Отмена";
    var Updates$7 = "Обновления";
    var capturing$7 = "capturing";
    var complete$7 = "complete";
    var stopped$7 = "stopped";
    var Source$7 = "Источник";
    var Pressed$7 = "Нажата";
    var Released$7 = "Отпущена";
    var ms$7 = "мс";
    var Paste$7 = "Вставка (по умолчанию)";
    var Parakeet$7 = "Parakeet";
    var Whisper$7 = "Whisper";
    var V3$7 = "V3";
    var Unchanged$7 = "Без изменений";
    var Mute$7 = "Без звука";
    var On$7 = "Вкл.";
    var Off$7 = "Выкл.";
    var TinyASR$7 = "TinyASR";
    var Multilingual$7 = "Многоязычная";
    var ru = {
      Back: Back$7,
      Enable: Enable$7,
      "Quick settings": "Быстрые настройки",
      Language: Language$7,
      Binding: Binding$7,
      "Edit Bindings": "Изменить кнопки",
      "Try it": "Проверка диктовки",
      "Recording...": "Идёт запись…",
      "Transcribing...": "Распознавание…",
      "Test Dictation (3s)": "Проверить диктовку (3 с)",
      "Shows a transcription here without sending text to your game.": "Текст появится здесь, но не будет отправлен в игру.",
      Result: Result$7,
      "No speech detected": "Речь не обнаружена",
      "Advanced settings": "Дополнительные настройки",
      "Transcription model": "Модель распознавания",
      Model: Model$7,
      "Recording binding": "Кнопки записи",
      Sending: Sending$7,
      Confirm: Confirm$7,
      "Delay before send": "Задержка перед отправкой",
      Manual: Manual$7,
      "You press Enter": "Нажмите Enter для отправки",
      "Spoken channel language": "Язык голосовых команд каналов",
      "Follow transcription language": "Использовать язык распознавания",
      "Auto Detect matches channel phrases across all supported languages.": "Автоопределение ищет фразы каналов во всех поддерживаемых языках.",
      "Trigger examples: {triggers}": "Примеры фраз: {triggers}",
      "Remember channel": "Запоминать канал",
      "Reuse the last spoken channel": "Использовать последний названный канал",
      Feedback: Feedback$7,
      "Recording cue": "Индикатор записи",
      Toast: Toast$7,
      Overlay: Overlay$7,
      None: None$7,
      "Haptic feedback": "Вибрация",
      "Cues on the controller when recording starts and stops": "Вибрация в начале и конце записи",
      Diagnostics: Diagnostics$7,
      "Help & permissions": "Помощь и разрешения",
      "Input and service": "Ввод и служба",
      Controller: Controller$7,
      "Binding supported": "Сочетание поддерживается",
      Yes: Yes$7,
      No: No$7,
      "Held buttons": "Зажатые кнопки",
      "Keyboard helper": "Служба клавиатуры",
      Backend: Backend$7,
      Ready: Ready$7,
      Unavailable: Unavailable$7,
      Loading: Loading$7,
      "Diagnostics sharing": "Отправка диагностики",
      Share: Share$7,
      "Optional scrubbed diagnostics sent to Sentry": "Необязательная отправка очищенных диагностических данных в Sentry",
      "How to use": "Как пользоваться",
      Permissions: Permissions$7,
      "Auto Detect": "Определять автоматически",
      "Popular Steam languages": "Популярные языки Steam",
      "Other languages": "Другие языки",
      "Add Button": "Добавить кнопку",
      "Button {number}": "Кнопка {number}",
      "Remove button {number}": "Удалить кнопку {number}",
      "Hold {binding} to record": "Удерживайте {binding} для записи",
      "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.": "Удерживайте {binding} {together}для записи. Отпустите кнопки, чтобы распознать речь и ввести текст в активную игру или приложение. Не сворачивайте его.",
      "together ": "одновременно ",
      "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.": "Decktation использует root-доступ Decky для чтения кнопок контроллера и создания событий клавиатуры для диктуемого текста. Текст передаётся службе клавиатуры как данные, а не как команда оболочки.",
      "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.": "Base работает быстрее всего. Small обеспечивает баланс скорости и точности. Medium точнее, но медленнее; при первом использовании может потребоваться загрузка.",
      "whisper.cpp runs on the GPU via Vulkan.": "whisper.cpp использует GPU через Vulkan.",
      "whisper.cpp runs on the CPU.": "whisper.cpp использует CPU.",
      "Connecting to Decktation...": "Подключение к Decktation…",
      "Keyboard helper unavailable. Reload or reinstall Decktation.": "Служба клавиатуры недоступна. Перезагрузите или переустановите Decktation.",
      "Downloading transcription model...": "Скачивание модели распознавания речи...",
      "Cancel download": "Отменить загрузку",
      "Cancelling model download...": "Отмена загрузки модели…",
      "Model download cancelled.": "Загрузка модели отменена.",
      "Could not cancel model download.": "Не удалось отменить загрузку модели.",
      "Loading transcription model...": "Загрузка модели распознавания…",
      "Decktation is off": "Decktation выключен",
      "Model not ready": "Модель не готова",
      "Controller unavailable": "Контроллер недоступен",
      "Backend unavailable: {error}": "Служба недоступна: {error}",
      "Recording for 3 seconds...": "Запись в течение 3 секунд…",
      Recording: Recording$7,
      "Sending in {seconds}s": "Отправка через {seconds} с",
      "\"{text}\" — hold PTT to cancel": "«{text}» — удерживайте кнопки записи для отмены",
      "Interface language": "Язык интерфейса",
      "Automatic (system)": "Автоматически (Steam)",
      "Only changes the menu language, not the dictation language.": "Меняет только язык меню, а не язык диктовки.",
      Generic: Generic$7,
      "Base · Fast": "Base · Быстро",
      "Small · Balanced": "Small · Баланс",
      "Medium · More accurate": "Medium · Точнее",
      "Could not start test recording": "Не удалось начать проверку",
      "Could not transcribe test recording": "Не удалось распознать тестовую запись",
      "Could not read test transcription": "Не удалось прочитать результат проверки",
      "Could not update enabled state": "Не удалось включить или выключить Decktation",
      "Could not load Whisper model": "Не удалось загрузить модель Whisper",
      "Could not remove button": "Не удалось удалить кнопку",
      "Could not update channel setting": "Не удалось изменить настройку канала",
      "Could not update recording cue": "Не удалось изменить индикатор записи",
      "Could not update haptic feedback": "Не удалось изменить вибрацию",
      "Could not update diagnostics setting": "Не удалось изменить отправку диагностики",
      "Could not update game": "Не удалось изменить режим",
      "Could not update model size": "Не удалось изменить модель",
      "Could not update binding": "Не удалось изменить сочетание кнопок",
      "Could not update language": "Не удалось изменить язык",
      "L1 Bumper": "L1 (бампер)",
      "R1 Bumper": "R1 (бампер)",
      "L2 Trigger": "L2 (курок)",
      "R2 Trigger": "R2 (курок)",
      "L4 Grip": "L4 (задняя кнопка)",
      "R4 Grip": "R4 (задняя кнопка)",
      "L5 Grip": "L5 (задняя кнопка)",
      "R5 Grip": "R5 (задняя кнопка)",
      "Waiting for input": "Ожидание ввода",
      "Status unavailable": "Состояние недоступно",
      "Backend status request failed": "Не удалось запросить состояние службы",
      "Could not update language setting": "Не удалось изменить язык диктовки",
      Interface: Interface$7,
      Mode: Mode$7,
      "Review transcription": "Проверить расшифровку",
      "Transcription sending": "Отправка расшифровки",
      "Send immediately": "Отправить сразу",
      "Review before sending": "Проверить перед отправкой",
      "Send after countdown": "Отправить после отсчёта",
      "Type text as keystrokes": "Вводить текст нажатием клавиш",
      "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.": "Для игр, блокирующих вставку, например Old School RuneScape. Медленнее; только раскладка США и ASCII.",
      "Could not update text insertion mode": "Не удалось изменить режим ввода текста",
      "Keyboard backend": "Механизм ввода с клавиатуры",
      "Could not update keyboard backend": "Не удалось изменить механизм ввода с клавиатуры",
      "Press Enter yourself": "Нажать Enter самостоятельно",
      "Type into chat without submitting": "Ввести в чат без отправки",
      Send: Send$7,
      Cancel: Cancel$7,
      "Type into chat": "Ввести в чат",
      "Review confirmation": "Подтверждение проверки",
      "After typing, press Enter in the game": "После ввода нажмите Enter в игре",
      "Open Decktation to retry": "Откройте Decktation, чтобы повторить попытку",
      "Could not approve draft": "Не удалось подтвердить черновик",
      "Could not cancel draft": "Не удалось отменить черновик",
      "Could not update sending mode": "Не удалось изменить режим отправки",
      "Transcription. Use Up and Down to scroll.": "Расшифровка. Используйте кнопки вверх и вниз для прокрутки.",
      "Closes this menu before typing into your game. Keep your game in the foreground.": "Закрывает это меню перед вводом в игру. Оставьте игру на переднем плане.",
      "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.": "Текст остаётся видимым до вашего решения. Нажмите {binding}, чтобы отправить; удерживайте для отмены. Откройте Decktation для проверки длинного текста.",
      "“{text}” — open Decktation to review, send or cancel": "“{text}” — откройте Decktation, чтобы проверить, отправить или отменить",
      "Typing transcription…": "Ввод расшифровки…",
      "Open Decktation to retry typing": "Откройте Decktation для повторного ввода",
      "Open Decktation to review and send": "Откройте Decktation для проверки и отправки",
      "Open Decktation to review all": "Откройте Decktation для проверки всего текста",
      "Close Steam menus and return to your game": "Закройте меню Steam и вернитесь в игру",
      "Open Decktation to confirm sending": "Откройте Decktation для подтверждения отправки",
      "Update available": "Доступно обновление",
      "Preparing update...": "Подготовка обновления...",
      "Waiting for Decky confirmation...": "Ожидание подтверждения Decky...",
      "Update to {version}": "Обновить до {version}",
      Updates: Updates$7,
      "Version {version}": "Версия {version}",
      "Update available: {version}": "Доступно обновление: {version}",
      "Up to date": "Последняя версия",
      "Checking for updates...": "Проверка обновлений...",
      "Install Decktation-rootless.zip from GitHub Releases to update.": "Для обновления установите Decktation-rootless.zip из раздела релизов GitHub.",
      "Check again": "Проверить снова",
      "Check for updates": "Проверить обновления",
      "Decktation update available": "Доступно обновление Decktation",
      "Could not check for updates.": "Не удалось проверить обновления.",
      "The update could not be verified, so it was not installed.": "Не удалось проверить обновление, поэтому оно не было установлено.",
      "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.": "Установщик плагинов Decky недоступен в этой версии. Обновите вручную с помощью ZIP-архива Decktation.",
      "An update is already being prepared.": "Обновление уже подготавливается.",
      "Wait for the transcription model to finish loading.": "Дождитесь завершения загрузки модели распознавания речи.",
      "Finish the current dictation before updating.": "Завершите текущее диктование перед обновлением.",
      "Binding saved: {binding}": "Сочетание сохранено: {binding}",
      "Binding cancelled. Your previous binding is unchanged.": "Изменение отменено. Предыдущее сочетание сохранено.",
      "Could not start binding capture": "Не удалось начать захват сочетания",
      "Release all buttons to start listening.": "Отпустите все кнопки, чтобы начать захват.",
      "Hold your new combination together. Release to save.": "Удерживайте новое сочетание. Отпустите, чтобы сохранить.",
      "Detected:": "Обнаружено:",
      "Listening…": "Ожидание…",
      "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.": "От одной до пяти кнопок. Steam и быстрый доступ исключены. Захват завершается через 20 секунд.",
      "Cancel (touch)": "Отмена (касанием)",
      "Change binding": "Изменить сочетание",
      "Spoken punctuation": "Голосовая пунктуация",
      "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.": "При английском языке или автоопределении произнесите comma, period или question mark для вставки знаков препинания. Отключите, чтобы вводить эти слова буквально.",
      "Could not set spoken punctuation": "Не удалось настроить голосовую пунктуацию",
      "Microphone troubleshooting": "Устранение проблем с микрофоном",
      "Microphone guide. Use Up and Down to scroll.": "Руководство по микрофону. Прокручивайте кнопками Вверх и Вниз.",
      "Start with a dictation test": "Начните с проверки диктовки",
      "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.": "Включите Decktation, дождитесь статуса «Готово» и запустите проверку диктовки (3 с) на главной странице. Говорите чётко. Результат останется в панели и не будет введён в игру.",
      "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.": "Проверьте встроенный микрофон или гарнитуру в другом приложении. Если в Steam звук чистый, но диктовка не работает, проверьте устройство записи по умолчанию в системе.",
      "If audio crackles, pops, or cuts out": "Если звук трещит, щёлкает или прерывается",
      "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.": "Пользователь Steam Deck LCD сообщил об улучшении после отключения обработки голоса Steam. Это совет сообщества без гарантии результата. Его влияние на аудиовход Decktation не установлено.",
      "Open Steam → Power → Switch to Desktop.": "Откройте Steam → Питание → Перейти на рабочий стол.",
      "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.": "В Steam откройте «Друзья и чат» → шестерёнка → «Голос». В некоторых версиях также есть Steam → Настройки → Голос.",
      "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.": "Выберите устройство голосового ввода. Запустите проверку микрофона, говорите, прислушайтесь к треску или пропущенным словам и остановите проверку.",
      "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.": "Запишите текущие настройки. В дополнительных настройках попробуйте отключить шумоподавление, эхоподавление и автоматическую регулировку громкости или усиления.",
      "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.": "Повторите проверку микрофона. Если стало лучше, включайте параметры по одному, чтобы определить полезную настройку.",
      "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.": "Вернитесь в игровой режим и повторите трёхсекундную проверку диктовки Decktation перед проверкой в игре.",
      "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.": "Если это не помогает, восстановите прежние настройки. Отключение обработки может усилить фоновый шум или эхо динамиков и повлиять на голосовой чат Steam.",
      "If the problem persists": "Если проблема остаётся",
      "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.": "При сообщении о проблеме укажите модель Deck (LCD или OLED), версии SteamOS и клиента Steam, микрофон или гарнитуру, а также сохраняется ли улучшение в игровом режиме и после перезагрузки. Проверьте последний журнал плагина на ошибки.",
      "Open full guide online": "Открыть полное руководство онлайн",
      "Microphone help": "Помощь с микрофоном",
      "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.": "Голос не распознаётся, пропадают слова или трещит звук? Прочтите руководство по микрофону.",
      "Having problems with your microphone?": "Проблемы с микрофоном?",
      "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.": "Отправляет в Sentry ошибки без конфиденциальных данных, счётчики использования и показатели производительности, включая движок распознавания и общие сведения об устройстве и ОС. Аудио и расшифровки остаются на устройстве.",
      "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.": "Скажите command gg для ввода /gg или command ready для /ready. Используйте английский язык или автоопределение. Команды учитывают настройки отправки.",
      "Binding timed out. Your previous binding is unchanged.": "Время истекло. Предыдущее сочетание сохранено.",
      "Controller disconnected. Your previous binding is unchanged.": "Контроллер отключён. Предыдущее сочетание сохранено.",
      "Use at most five buttons.": "Используйте не более пяти кнопок.",
      "Finish recording before changing the binding.": "Завершите запись перед изменением сочетания.",
      "Controller listener unavailable.": "Служба ввода контроллера недоступна.",
      "Binding session ended.": "Сеанс настройки сочетания завершён.",
      "Controller input debugger": "Controller input debugger",
      "Start 30-second capture": "Start 30-second capture",
      "Stop and review": "Stop and review",
      "Report preview": "Report preview",
      "Send this report to Sentry": "Send this report to Sentry",
      "Recording controller input": "Запись ввода контроллера",
      "seconds remaining": "секунд осталось",
      "Waiting for controller listener...": "Ожидание прослушивателя контроллера…",
      "Events captured": "Событий записано",
      "Controller interfaces": "Интерфейсов контроллера",
      "Host metadata available": "Доступно метаданных системы",
      "Unavailable values are omitted.": "Недоступные значения не отображаются.",
      "Full sanitized report (scroll to inspect all fields)": "Полный очищенный отчет (прокрутите, чтобы увидеть все поля)",
      "Could not read controller report": "Could not read controller report",
      "Could not start controller debugger": "Could not start controller debugger",
      "Could not stop capture": "Could not stop capture",
      "Could not send controller report": "Could not send controller report",
      capturing: capturing$7,
      complete: complete$7,
      stopped: stopped$7,
      "Starting controller capture...": "Запуск записи контроллера…",
      "Finalizing controller report...": "Завершение отчёта контроллера…",
      "Controller debugger did not respond. Try a new capture.": "Отладчик контроллера не ответил. Попробуйте начать новую запись.",
      "Reconnecting controller capture...": "Подключение к записи контроллера…",
      "Retry controller status": "Повторить запрос состояния контроллера",
      "Controller report ready for review": "Отчёт контроллера готов к просмотру",
      "Stop and review (touch or mouse)": "Остановить и проверить (касание или мышь)",
      "Invalid controller capture status. Reopen Diagnostics to reconnect.": "Недопустимое состояние записи. Откройте диагностику снова для подключения.",
      "Controller debugger disconnected.": "Отладчик контроллера отключён.",
      Source: Source$7,
      "Last transition": "Последнее изменение",
      Pressed: Pressed$7,
      Released: Released$7,
      "No buttons held": "Нет зажатых кнопок",
      "No input yet": "Ввода пока нет",
      "Live input unavailable": "Данные ввода недоступны",
      ms: ms$7,
      "Record up to 30 seconds of controller input.": "Запись ввода контроллера длится до 30 секунд.",
      "Press each paddle, then A. Do not type.": "Нажмите каждую заднюю кнопку, затем A. Не вводите текст.",
      "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.": "Навигация контроллером приостановлена. Steam/Быстрый доступ могут открывать меню. Запись завершится через 30 секунд; для досрочной остановки используйте сенсорный экран или мышь.",
      "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.": "Включает сведения о системе и сборке, интерфейсы контроллера и изменения кнопок. Не включает ввод текста, аудио, расшифровки, серийные номера и пути устройств ввода.",
      "Nothing is sent automatically. Send shares only this report with Sentry.": "Ничего не отправляется автоматически. Кнопка отправки передаёт в Sentry только этот отчёт.",
      "Capture continues if you close this panel.": "Запись продолжится, если закрыть эту панель.",
      "Report submitted. Event ID": "Отчёт отправлен. ID события",
      "Text insertion": "Ввод текста",
      "Paste (default)": "Вставка (по умолчанию)",
      "Type (only English keyboard)": "Ввод (только английская раскладка)",
      "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.": "Для ввода нужны английская раскладка (США) и текст ASCII. Другие символы не будут введены или отправлены.",
      Paste: Paste$7,
      "Edit game profile": "Изменить профиль игры",
      "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.": "Добавьте пробел после команды чата, например \"/p \". Оставьте поле пустым, чтобы вводить текст без команды канала.",
      "New profile": "Новый профиль",
      "New profile name": "Название нового профиля",
      "Create profile": "Создать профиль",
      "Save or discard your changes before creating a profile.": "Сохраните или отмените изменения перед созданием профиля.",
      "Delete profile": "Удалить профиль",
      "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.": "Удалить профиль «{name}» и все его настройки? Несохранённые изменения также будут потеряны.",
      "Switch to another active profile in Mode before deleting this profile.": "Перед удалением этого профиля активируйте другой профиль в меню «Режим».",
      "Model type": "Model type",
      "Model variant": "Model variant",
      Parakeet: Parakeet$7,
      Whisper: Whisper$7,
      V3: V3$7,
      "Ultra · More accurate": "Ultra · More accurate",
      "Waiting for download data...": "Waiting for download data...",
      "No download data received for {seconds} seconds.": "No download data received for {seconds} seconds.",
      "Receiving download data...": "Receiving download data...",
      "Parakeet runs on the CPU via transcribe.cpp.": "Parakeet runs on the CPU via transcribe.cpp.",
      "Parakeet automatically detects the spoken language.": "Parakeet automatically detects the spoken language.",
      "Controller input (test build)": "Ввод контроллера (тестовая сборка)",
      "SDL 3 (experimental)": "SDL 3 (экспериментальный)",
      "Legacy (evdev / HID)": "Прежний способ (evdev / HID)",
      "Could not switch controller input": "Не удалось переключить ввод контроллера",
      "Output volume while recording": "Громкость вывода при записи",
      Unchanged: Unchanged$7,
      Mute: Mute$7,
      "Could not update recording volume": "Не удалось изменить громкость при записи",
      "Exact binding only": "Только точная комбинация",
      "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.": "Ожидает 150 мс. Если нажата ещё одна кнопка, это считается другой комбинацией и диктовка не начинается.",
      "Could not update exact binding": "Не удалось обновить настройку точной комбинации",
      "Casual chat formatting": "Неформальное оформление чата",
      "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.": "Делает первую букву строчной и удаляет автоматические точки в конце. Отключите, чтобы сохранить регистр и пунктуацию расшифровки.",
      On: On$7,
      Off: Off$7,
      "Open chat with": "Открыть чат с помощью",
      "Profile default": "По умолчанию для профиля",
      "Ctrl+Enter": "Ctrl+Enter",
      "Shift+Enter": "Shift+Enter",
      "Ctrl+Shift+Enter": "Ctrl+Shift+Enter",
      "None (chat already open)": "Нет (чат уже открыт)",
      TinyASR: TinyASR$7,
      Multilingual: Multilingual$7,
      "TinyASR languages": "Языки TinyASR",
      "TinyASR runs locally on the CPU and downloads a model for the selected language.": "TinyASR работает локально на ЦП и загружает модель для выбранного языка.",
      "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.": "TinyASR загружает модель выбранного языка и использует английский для языков без пакета. Автоопределение выбирает язык по речи и при необходимости загружает его пакет."
    };

    var Back$6 = "Voltar";
    var Enable$6 = "Ativar";
    var Language$6 = "Idioma do ditado";
    var Binding$6 = "Combinação";
    var Result$6 = "Resultado";
    var Model$6 = "Modelo";
    var Sending$6 = "Envio";
    var Confirm$6 = "Confirmar";
    var Manual$6 = "Envio manual";
    var Feedback$6 = "Indicadores";
    var Toast$6 = "Notificação";
    var Overlay$6 = "Indicador na tela";
    var None$6 = "Nenhum";
    var Diagnostics$6 = "Diagnóstico";
    var Controller$6 = "Controle";
    var Yes$6 = "Sim";
    var No$6 = "Não";
    var Backend$6 = "Serviço do plugin";
    var Ready$6 = "Pronto";
    var Unavailable$6 = "Indisponível";
    var Loading$6 = "Carregando";
    var Share$6 = "Compartilhar";
    var Permissions$6 = "Permissões";
    var Recording$6 = "Gravação";
    var Generic$6 = "Entrada de texto geral";
    var Interface$6 = "Interface";
    var Mode$6 = "Modo";
    var Send$6 = "Enviar";
    var Cancel$6 = "Cancelar";
    var Updates$6 = "Atualizações";
    var capturing$6 = "capturing";
    var complete$6 = "complete";
    var stopped$6 = "stopped";
    var Source$6 = "Origem";
    var Pressed$6 = "Pressionado";
    var Released$6 = "Solto";
    var ms$6 = "ms";
    var Paste$6 = "Colar (padrão)";
    var Parakeet$6 = "Parakeet";
    var Whisper$6 = "Whisper";
    var V3$6 = "V3";
    var Unchanged$6 = "Sem alteração";
    var Mute$6 = "Silenciar";
    var On$6 = "Ativado";
    var Off$6 = "Desativado";
    var TinyASR$6 = "TinyASR";
    var Multilingual$6 = "Multilíngue";
    var pt = {
      Back: Back$6,
      Enable: Enable$6,
      "Quick settings": "Configurações rápidas",
      Language: Language$6,
      Binding: Binding$6,
      "Edit Bindings": "Editar botões",
      "Try it": "Experimentar o ditado",
      "Recording...": "Gravando…",
      "Transcribing...": "Transcrevendo…",
      "Test Dictation (3s)": "Testar ditado (3 s)",
      "Shows a transcription here without sending text to your game.": "Mostra a transcrição aqui sem enviar texto ao jogo.",
      Result: Result$6,
      "No speech detected": "Nenhuma fala detectada",
      "Advanced settings": "Configurações avançadas",
      "Transcription model": "Modelo de transcrição",
      Model: Model$6,
      "Recording binding": "Botões de gravação",
      Sending: Sending$6,
      Confirm: Confirm$6,
      "Delay before send": "Aguardar antes de enviar",
      Manual: Manual$6,
      "You press Enter": "Pressione Enter para enviar",
      "Spoken channel language": "Idioma dos comandos de canal",
      "Follow transcription language": "Seguir o idioma da transcrição",
      "Auto Detect matches channel phrases across all supported languages.": "A deteção automática procura frases de canal em todos os idiomas suportados.",
      "Trigger examples: {triggers}": "Exemplos de frases: {triggers}",
      "Remember channel": "Lembrar canal",
      "Reuse the last spoken channel": "Reutilizar o último canal mencionado",
      Feedback: Feedback$6,
      "Recording cue": "Indicador de gravação",
      Toast: Toast$6,
      Overlay: Overlay$6,
      None: None$6,
      "Haptic feedback": "Vibração",
      "Cues on the controller when recording starts and stops": "Vibração ao iniciar e terminar a gravação",
      Diagnostics: Diagnostics$6,
      "Help & permissions": "Ajuda e permissões",
      "Input and service": "Entrada e serviço",
      Controller: Controller$6,
      "Binding supported": "Combinação compatível",
      Yes: Yes$6,
      No: No$6,
      "Held buttons": "Botões pressionados",
      "Keyboard helper": "Serviço de teclado",
      Backend: Backend$6,
      Ready: Ready$6,
      Unavailable: Unavailable$6,
      Loading: Loading$6,
      "Diagnostics sharing": "Compartilhar diagnóstico",
      Share: Share$6,
      "Optional scrubbed diagnostics sent to Sentry": "Envio opcional de dados de diagnóstico filtrados ao Sentry",
      "How to use": "Como usar",
      Permissions: Permissions$6,
      "Auto Detect": "Detecção automática",
      "Popular Steam languages": "Idiomas comuns no Steam",
      "Other languages": "Outros idiomas",
      "Add Button": "Adicionar botão",
      "Button {number}": "Botão {number}",
      "Remove button {number}": "Remover botão {number}",
      "Hold {binding} to record": "Segure {binding} para gravar",
      "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.": "Segure {binding} {together}para gravar. Solte para transcrever e inserir o texto no jogo ou aplicativo ativo. Mantenha-o em primeiro plano.",
      "together ": "ao mesmo tempo ",
      "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.": "Decktation usa o acesso root do Decky para ler os botões do controle e gerar entradas de teclado para o texto ditado. A transcrição é enviada como texto, nunca como um comando de terminal.",
      "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.": "Base é o mais rápido. Small equilibra velocidade e precisão. Medium é mais preciso, mas mais lento e pode ser baixado no primeiro uso.",
      "whisper.cpp runs on the GPU via Vulkan.": "whisper.cpp usa a GPU via Vulkan.",
      "whisper.cpp runs on the CPU.": "whisper.cpp usa a CPU.",
      "Connecting to Decktation...": "Conectando ao Decktation…",
      "Keyboard helper unavailable. Reload or reinstall Decktation.": "Serviço de teclado indisponível. Recarregue ou reinstale o Decktation.",
      "Downloading transcription model...": "Baixando o modelo de transcrição...",
      "Cancel download": "Cancelar download",
      "Cancelling model download...": "Cancelando download do modelo...",
      "Model download cancelled.": "Download do modelo cancelado.",
      "Could not cancel model download.": "Não foi possível cancelar o download do modelo.",
      "Loading transcription model...": "Carregando o modelo de transcrição…",
      "Decktation is off": "Decktation está desativado",
      "Model not ready": "O modelo não está pronto",
      "Controller unavailable": "Controle indisponível",
      "Backend unavailable: {error}": "Serviço indisponível: {error}",
      "Recording for 3 seconds...": "Gravando por 3 segundos…",
      Recording: Recording$6,
      "Sending in {seconds}s": "Envio em {seconds} s",
      "\"{text}\" — hold PTT to cancel": "“{text}” — segure os botões de gravação para cancelar",
      "Interface language": "Idioma da interface",
      "Automatic (system)": "Automático (Steam)",
      "Only changes the menu language, not the dictation language.": "Altera apenas o idioma dos menus, não o do ditado.",
      Generic: Generic$6,
      "Base · Fast": "Base · Rápido",
      "Small · Balanced": "Small · Equilibrado",
      "Medium · More accurate": "Medium · Mais preciso",
      "Could not start test recording": "Não foi possível iniciar o teste",
      "Could not transcribe test recording": "Não foi possível transcrever o teste",
      "Could not read test transcription": "Não foi possível ler o resultado do teste",
      "Could not update enabled state": "Não foi possível ativar ou desativar o Decktation",
      "Could not load Whisper model": "Não foi possível carregar o modelo Whisper",
      "Could not remove button": "Não foi possível remover o botão",
      "Could not update channel setting": "Não foi possível alterar o canal",
      "Could not update recording cue": "Não foi possível alterar o indicador de gravação",
      "Could not update haptic feedback": "Não foi possível alterar a vibração",
      "Could not update diagnostics setting": "Não foi possível alterar o compartilhamento de diagnóstico",
      "Could not update game": "Não foi possível alterar o modo",
      "Could not update model size": "Não foi possível alterar o modelo",
      "Could not update binding": "Não foi possível alterar a combinação de botões",
      "Could not update language": "Não foi possível alterar o idioma",
      "L1 Bumper": "L1 (botão superior)",
      "R1 Bumper": "R1 (botão superior)",
      "L2 Trigger": "L2 (gatilho)",
      "R2 Trigger": "R2 (gatilho)",
      "L4 Grip": "L4 (botão traseiro)",
      "R4 Grip": "R4 (botão traseiro)",
      "L5 Grip": "L5 (botão traseiro)",
      "R5 Grip": "R5 (botão traseiro)",
      "Waiting for input": "Aguardando entrada",
      "Status unavailable": "Estado indisponível",
      "Backend status request failed": "Não foi possível consultar o serviço",
      "Could not update language setting": "Não foi possível alterar o idioma do ditado",
      Interface: Interface$6,
      Mode: Mode$6,
      "Review transcription": "Rever transcrição",
      "Transcription sending": "Envio da transcrição",
      "Send immediately": "Enviar imediatamente",
      "Review before sending": "Rever antes de enviar",
      "Send after countdown": "Enviar após a contagem decrescente",
      "Type text as keystrokes": "Escrever texto como teclas premidas",
      "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.": "Para jogos que bloqueiam a colagem, como Old School RuneScape. Mais lento; apenas teclado americano e ASCII.",
      "Could not update text insertion mode": "Não foi possível alterar o modo de introdução de texto",
      "Keyboard backend": "Mecanismo de teclado",
      "Could not update keyboard backend": "Não foi possível alterar o mecanismo de teclado",
      "Press Enter yourself": "Premir Enter manualmente",
      "Type into chat without submitting": "Escrever no chat sem enviar",
      Send: Send$6,
      Cancel: Cancel$6,
      "Type into chat": "Escrever no chat",
      "Review confirmation": "Confirmação da revisão",
      "After typing, press Enter in the game": "Depois de escrever, prime Enter no jogo",
      "Open Decktation to retry": "Abre Decktation para tentar novamente",
      "Could not approve draft": "Não foi possível aprovar o rascunho",
      "Could not cancel draft": "Não foi possível cancelar o rascunho",
      "Could not update sending mode": "Não foi possível alterar o modo de envio",
      "Transcription. Use Up and Down to scroll.": "Transcrição. Usa Cima e Baixo para percorrer.",
      "Closes this menu before typing into your game. Keep your game in the foreground.": "Fecha este menu antes de escrever no jogo. Mantém o jogo em primeiro plano.",
      "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.": "A revisão fica visível até decidires. Prime {binding} para enviar; mantém premido para cancelar. Abre Decktation para rever textos longos.",
      "“{text}” — open Decktation to review, send or cancel": "“{text}” — abre Decktation para rever, enviar ou cancelar",
      "Typing transcription…": "A escrever a transcrição…",
      "Open Decktation to retry typing": "Abre Decktation para tentar escrever novamente",
      "Open Decktation to review and send": "Abre Decktation para rever e enviar",
      "Open Decktation to review all": "Abre Decktation para rever tudo",
      "Close Steam menus and return to your game": "Fecha os menus do Steam e volta ao jogo",
      "Open Decktation to confirm sending": "Abre Decktation para confirmar o envio",
      "Update available": "Atualização disponível",
      "Preparing update...": "Preparando atualização...",
      "Waiting for Decky confirmation...": "Aguardando confirmação do Decky...",
      "Update to {version}": "Atualizar para {version}",
      Updates: Updates$6,
      "Version {version}": "Versão {version}",
      "Update available: {version}": "Atualização disponível: {version}",
      "Up to date": "Atualizado",
      "Checking for updates...": "Verificando atualizações...",
      "Install Decktation-rootless.zip from GitHub Releases to update.": "Para atualizar, instale Decktation-rootless.zip a partir das versões publicadas no GitHub.",
      "Check again": "Verificar novamente",
      "Check for updates": "Verificar atualizações",
      "Decktation update available": "Atualização do Decktation disponível",
      "Could not check for updates.": "Não foi possível verificar atualizações.",
      "The update could not be verified, so it was not installed.": "Não foi possível verificar a atualização, por isso não foi instalada.",
      "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.": "O instalador de plugins do Decky não está disponível nesta versão. Atualize manualmente com o arquivo ZIP do Decktation.",
      "An update is already being prepared.": "Uma atualização já está sendo preparada.",
      "Wait for the transcription model to finish loading.": "Aguarde o carregamento do modelo de transcrição terminar.",
      "Finish the current dictation before updating.": "Conclua o ditado atual antes de atualizar.",
      "Binding saved: {binding}": "Atalho guardado: {binding}",
      "Binding cancelled. Your previous binding is unchanged.": "Alteração cancelada. O atalho anterior mantém-se.",
      "Could not start binding capture": "Não foi possível iniciar a captura do atalho",
      "Release all buttons to start listening.": "Solta todos os botões para iniciar a captura.",
      "Hold your new combination together. Release to save.": "Mantém a nova combinação premida. Solta para guardar.",
      "Detected:": "Detetado:",
      "Listening…": "À espera…",
      "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.": "Um a cinco botões. Steam e Acesso rápido estão excluídos. A captura termina após 20 segundos.",
      "Cancel (touch)": "Cancelar (tocar)",
      "Change binding": "Alterar atalho",
      "Spoken punctuation": "Pontuação falada",
      "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.": "Com inglês ou deteção automática, diz comma, period ou question mark para inserir pontuação. Desativa para escrever estas palavras literalmente.",
      "Could not set spoken punctuation": "Não foi possível definir a pontuação falada",
      "Microphone troubleshooting": "Resolver problemas do microfone",
      "Microphone guide. Use Up and Down to scroll.": "Guia do microfone. Usa Cima e Baixo para percorrer.",
      "Start with a dictation test": "Começa com um teste de ditado",
      "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.": "Ativa o Decktation, espera por Pronto e executa Testar ditado (3 s) na página principal. Fala com clareza. O resultado fica no painel e não é escrito no jogo.",
      "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.": "Verifica se o microfone integrado ou os auscultadores funcionam noutra aplicação. Se o som no Steam for claro mas o ditado falhar, verifica o dispositivo de gravação predefinido do sistema.",
      "If audio crackles, pops, or cuts out": "Se o áudio estalar, crepitar ou falhar",
      "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.": "Um utilizador de Steam Deck LCD relatou melhorias após desativar o processamento de voz do Steam. É uma solução da comunidade, sem garantia. O seu efeito na entrada de áudio do Decktation não foi estabelecido.",
      "Open Steam → Power → Switch to Desktop.": "Abre Steam → Energia → Mudar para o ambiente de trabalho.",
      "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.": "No Steam, abre Amigos e chat → engrenagem → Voz. Algumas versões também têm Steam → Definições → Voz.",
      "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.": "Seleciona o dispositivo de entrada de voz. Inicia o teste do microfone, fala, ouve se há estalos ou palavras em falta e termina o teste.",
      "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.": "Anota as definições atuais. Nas definições avançadas, tenta desativar a redução de ruído, o cancelamento de eco e o controlo automático de volume ou ganho.",
      "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.": "Repete o teste do microfone. Se melhorar, reativa as opções uma a uma para identificar a definição que ajuda.",
      "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.": "Volta ao modo de jogo e repete o teste de ditado de três segundos do Decktation antes de experimentar num jogo.",
      "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.": "Repõe as definições anteriores se não ajudar. Desativar o processamento pode aumentar o ruído de fundo ou o eco dos altifalantes e afetar o chat de voz do Steam.",
      "If the problem persists": "Se o problema persistir",
      "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.": "Ao comunicar o problema, inclui o modelo da Deck (LCD ou OLED), as versões do SteamOS e do cliente Steam, o microfone ou auscultadores e se a melhoria se mantém no modo de jogo e após reiniciar. Procura erros no registo mais recente do plugin.",
      "Open full guide online": "Abrir o guia completo online",
      "Microphone help": "Ajuda do microfone",
      "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.": "Voz não reconhecida, palavras em falta ou áudio a estalar? Lê aqui o guia do microfone.",
      "Having problems with your microphone?": "Problemas com o microfone?",
      "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.": "Envia ao Sentry erros sem dados sensíveis, contagens de utilização e métricas de desempenho, incluindo o motor de inferência e informações gerais do dispositivo e sistema. O áudio e as transcrições permanecem locais.",
      "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.": "Diz command gg para inserir /gg, ou command ready para /ready. Usa inglês ou deteção automática. Os comandos respeitam as definições de envio.",
      "Binding timed out. Your previous binding is unchanged.": "O tempo terminou. O atalho anterior mantém-se.",
      "Controller disconnected. Your previous binding is unchanged.": "Comando desligado. O atalho anterior mantém-se.",
      "Use at most five buttons.": "Usa no máximo cinco botões.",
      "Finish recording before changing the binding.": "Termina a gravação antes de alterar o atalho.",
      "Controller listener unavailable.": "O serviço de deteção de comandos está indisponível.",
      "Binding session ended.": "A sessão de configuração do atalho terminou.",
      "Controller input debugger": "Controller input debugger",
      "Start 30-second capture": "Start 30-second capture",
      "Stop and review": "Stop and review",
      "Report preview": "Report preview",
      "Send this report to Sentry": "Send this report to Sentry",
      "Recording controller input": "A gravar entradas do comando",
      "seconds remaining": "segundos restantes",
      "Waiting for controller listener...": "À espera do detetor do comando…",
      "Events captured": "Eventos capturados",
      "Controller interfaces": "Interfaces do comando",
      "Host metadata available": "Metadados do sistema disponíveis",
      "Unavailable values are omitted.": "Os valores indisponíveis são omitidos.",
      "Full sanitized report (scroll to inspect all fields)": "Relatório sanitizado completo (desloca para ver todos os campos)",
      "Could not read controller report": "Could not read controller report",
      "Could not start controller debugger": "Could not start controller debugger",
      "Could not stop capture": "Could not stop capture",
      "Could not send controller report": "Could not send controller report",
      capturing: capturing$6,
      complete: complete$6,
      stopped: stopped$6,
      "Starting controller capture...": "A iniciar a captura do comando…",
      "Finalizing controller report...": "A finalizar o relatório do comando…",
      "Controller debugger did not respond. Try a new capture.": "O depurador do comando não respondeu. Tenta uma nova captura.",
      "Reconnecting controller capture...": "A voltar a ligar à captura do comando…",
      "Retry controller status": "Tentar obter o estado do comando novamente",
      "Controller report ready for review": "Relatório do comando pronto a rever",
      "Stop and review (touch or mouse)": "Parar e rever (toque ou rato)",
      "Invalid controller capture status. Reopen Diagnostics to reconnect.": "Estado de captura inválido. Abre Diagnóstico novamente para voltar a ligar.",
      "Controller debugger disconnected.": "Depurador do comando desligado.",
      Source: Source$6,
      "Last transition": "Última alteração",
      Pressed: Pressed$6,
      Released: Released$6,
      "No buttons held": "Nenhum botão pressionado",
      "No input yet": "Ainda sem entrada",
      "Live input unavailable": "Entrada em tempo real indisponível",
      ms: ms$6,
      "Record up to 30 seconds of controller input.": "Grave até 30 segundos de entrada do controle.",
      "Press each paddle, then A. Do not type.": "Pressione cada botão traseiro e depois A. Não digite.",
      "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.": "A navegação pelo controle está pausada. Steam/Acesso rápido podem abrir menus. Termina após 30 segundos; use o toque ou o mouse para parar antes.",
      "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.": "Inclui detalhes do sistema e da compilação, interfaces do controle e alterações dos botões. Exclui digitação, áudio, transcrições, números de série e caminhos de entrada.",
      "Nothing is sent automatically. Send shares only this report with Sentry.": "Nada é enviado automaticamente. Enviar compartilha apenas este relatório com o Sentry.",
      "Capture continues if you close this panel.": "A captura continua se você fechar este painel.",
      "Report submitted. Event ID": "Relatório enviado. ID do evento",
      "Text insertion": "Inserção de texto",
      "Paste (default)": "Colar (padrão)",
      "Type (only English keyboard)": "Digitar (somente teclado inglês)",
      "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.": "Digitar requer layout de teclado inglês (EUA) e texto ASCII. Outros caracteres não serão digitados nem enviados.",
      Paste: Paste$6,
      "Edit game profile": "Editar perfil do jogo",
      "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.": "Inclua um espaço após o comando de chat, por exemplo \"/p \". Deixe vazio para digitar sem um comando de canal.",
      "New profile": "Novo perfil",
      "New profile name": "Nome do novo perfil",
      "Create profile": "Criar perfil",
      "Save or discard your changes before creating a profile.": "Salve ou descarte suas alterações antes de criar um perfil.",
      "Delete profile": "Excluir perfil",
      "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.": "Excluir o perfil \"{name}\" e todas as suas configurações? As alterações não salvas também serão perdidas.",
      "Switch to another active profile in Mode before deleting this profile.": "Ative outro perfil em Modo antes de excluir este perfil.",
      "Model type": "Tipo de modelo",
      "Model variant": "Variante do modelo",
      Parakeet: Parakeet$6,
      Whisper: Whisper$6,
      V3: V3$6,
      "Ultra · More accurate": "Ultra · Mais preciso",
      "Waiting for download data...": "Waiting for download data...",
      "No download data received for {seconds} seconds.": "No download data received for {seconds} seconds.",
      "Receiving download data...": "Receiving download data...",
      "Parakeet runs on the CPU via transcribe.cpp.": "Parakeet runs on the CPU via transcribe.cpp.",
      "Parakeet automatically detects the spoken language.": "Parakeet automatically detects the spoken language.",
      "Controller input (test build)": "Entrada do controle (versão de teste)",
      "SDL 3 (experimental)": "SDL 3 (experimental)",
      "Legacy (evdev / HID)": "Anterior (evdev / HID)",
      "Could not switch controller input": "Não foi possível alterar a entrada do controle",
      "Output volume while recording": "Volume de saída durante a gravação",
      Unchanged: Unchanged$6,
      Mute: Mute$6,
      "Could not update recording volume": "Não foi possível atualizar o volume de gravação",
      "Exact binding only": "Apenas combinação exata",
      "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.": "Aguarda 150 ms. Se outro botão for pressionado, a combinação é diferente e o ditado não inicia.",
      "Could not update exact binding": "Não foi possível atualizar a combinação exata",
      "Casual chat formatting": "Formatação de chat informal",
      "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.": "Converte a primeira letra em minúscula e remove os pontos finais automáticos. Desative para preservar as maiúsculas e a pontuação da transcrição.",
      On: On$6,
      Off: Off$6,
      "Open chat with": "Abrir chat com",
      "Profile default": "Padrão do perfil",
      "Ctrl+Enter": "Ctrl+Enter",
      "Shift+Enter": "Shift+Enter",
      "Ctrl+Shift+Enter": "Ctrl+Shift+Enter",
      "None (chat already open)": "Nenhum (chat já aberto)",
      TinyASR: TinyASR$6,
      Multilingual: Multilingual$6,
      "TinyASR languages": "Idiomas do TinyASR",
      "TinyASR runs locally on the CPU and downloads a model for the selected language.": "O TinyASR funciona localmente na CPU e transfere o modelo do idioma selecionado.",
      "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.": "O TinyASR baixa o modelo do idioma selecionado e usa inglês para idiomas sem pacote. A detecção automática escolhe o idioma pelo que você fala e baixa o pacote quando necessário."
    };

    var Back$5 = "Wstecz";
    var Enable$5 = "Włącz";
    var Language$5 = "Język dyktowania";
    var Binding$5 = "Kombinacja";
    var Result$5 = "Wynik";
    var Model$5 = "Model";
    var Sending$5 = "Wysyłanie";
    var Confirm$5 = "Potwierdzanie";
    var Manual$5 = "Wysyłanie ręczne";
    var Feedback$5 = "Wskaźniki";
    var Toast$5 = "Powiadomienie";
    var Overlay$5 = "Wskaźnik na ekranie";
    var None$5 = "Brak";
    var Diagnostics$5 = "Diagnostyka";
    var Controller$5 = "Kontroler";
    var Yes$5 = "Tak";
    var No$5 = "Nie";
    var Backend$5 = "Usługa wtyczki";
    var Ready$5 = "Gotowe";
    var Unavailable$5 = "Niedostępne";
    var Loading$5 = "Ładowanie";
    var Share$5 = "Udostępniaj";
    var Permissions$5 = "Uprawnienia";
    var Recording$5 = "Nagrywanie";
    var Generic$5 = "Ogólne wprowadzanie tekstu";
    var Interface$5 = "Interfejs";
    var Mode$5 = "Tryb";
    var Send$5 = "Wyślij";
    var Cancel$5 = "Anuluj";
    var Updates$5 = "Aktualizacje";
    var capturing$5 = "capturing";
    var complete$5 = "complete";
    var stopped$5 = "stopped";
    var Source$5 = "Źródło";
    var Pressed$5 = "Wciśnięty";
    var Released$5 = "Zwolniony";
    var ms$5 = "ms";
    var Paste$5 = "Wklej (domyślnie)";
    var Parakeet$5 = "Parakeet";
    var Whisper$5 = "Whisper";
    var V3$5 = "V3";
    var Unchanged$5 = "Bez zmian";
    var Mute$5 = "Wycisz";
    var On$5 = "Włączone";
    var Off$5 = "Wyłączone";
    var TinyASR$5 = "TinyASR";
    var Multilingual$5 = "Wielojęzyczny";
    var pl = {
      Back: Back$5,
      Enable: Enable$5,
      "Quick settings": "Szybkie ustawienia",
      Language: Language$5,
      Binding: Binding$5,
      "Edit Bindings": "Edytuj przyciski",
      "Try it": "Wypróbuj dyktowanie",
      "Recording...": "Nagrywanie…",
      "Transcribing...": "Transkrypcja…",
      "Test Dictation (3s)": "Test dyktowania (3 s)",
      "Shows a transcription here without sending text to your game.": "Wyświetla tekst tutaj, bez wysyłania go do gry.",
      Result: Result$5,
      "No speech detected": "Nie wykryto mowy",
      "Advanced settings": "Ustawienia zaawansowane",
      "Transcription model": "Model transkrypcji",
      Model: Model$5,
      "Recording binding": "Przyciski nagrywania",
      Sending: Sending$5,
      Confirm: Confirm$5,
      "Delay before send": "Opóźnienie przed wysłaniem",
      Manual: Manual$5,
      "You press Enter": "Naciśnij Enter, aby wysłać",
      "Spoken channel language": "Język poleceń kanałów",
      "Follow transcription language": "Użyj języka transkrypcji",
      "Auto Detect matches channel phrases across all supported languages.": "Automatyczne wykrywanie dopasowuje polecenia kanałów we wszystkich obsługiwanych językach.",
      "Trigger examples: {triggers}": "Przykładowe zwroty: {triggers}",
      "Remember channel": "Zapamiętaj kanał",
      "Reuse the last spoken channel": "Używaj ostatnio wskazanego kanału",
      Feedback: Feedback$5,
      "Recording cue": "Wskaźnik nagrywania",
      Toast: Toast$5,
      Overlay: Overlay$5,
      None: None$5,
      "Haptic feedback": "Wibracje",
      "Cues on the controller when recording starts and stops": "Wibracje na początku i końcu nagrywania",
      Diagnostics: Diagnostics$5,
      "Help & permissions": "Pomoc i uprawnienia",
      "Input and service": "Wejście i usługa",
      Controller: Controller$5,
      "Binding supported": "Obsługiwana kombinacja",
      Yes: Yes$5,
      No: No$5,
      "Held buttons": "Przytrzymane przyciski",
      "Keyboard helper": "Usługa klawiatury",
      Backend: Backend$5,
      Ready: Ready$5,
      Unavailable: Unavailable$5,
      Loading: Loading$5,
      "Diagnostics sharing": "Udostępnianie diagnostyki",
      Share: Share$5,
      "Optional scrubbed diagnostics sent to Sentry": "Opcjonalne wysyłanie przefiltrowanych danych diagnostycznych do Sentry",
      "How to use": "Jak używać",
      Permissions: Permissions$5,
      "Auto Detect": "Wykryj automatycznie",
      "Popular Steam languages": "Popularne języki Steam",
      "Other languages": "Pozostałe języki",
      "Add Button": "Dodaj przycisk",
      "Button {number}": "Przycisk {number}",
      "Remove button {number}": "Usuń przycisk {number}",
      "Hold {binding} to record": "Przytrzymaj {binding}, aby nagrywać",
      "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.": "Przytrzymaj {binding} {together}, aby nagrywać. Puść, aby przepisać mowę i wprowadzić tekst do aktywnej gry lub aplikacji. Musi ona pozostać na pierwszym planie.",
      "together ": "jednocześnie",
      "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.": "Decktation używa dostępu root Decky do odczytu przycisków kontrolera i generowania zdarzeń klawiatury dla dyktowanego tekstu. Transkrypcja jest przekazywana jako tekst, nigdy jako polecenie powłoki.",
      "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.": "Base jest najszybszy. Small równoważy szybkość i dokładność. Medium jest dokładniejszy, ale wolniejszy i może zostać pobrany przy pierwszym użyciu.",
      "whisper.cpp runs on the GPU via Vulkan.": "whisper.cpp korzysta z GPU przez Vulkan.",
      "whisper.cpp runs on the CPU.": "whisper.cpp korzysta z CPU.",
      "Connecting to Decktation...": "Łączenie z Decktation…",
      "Keyboard helper unavailable. Reload or reinstall Decktation.": "Usługa klawiatury jest niedostępna. Przeładuj lub zainstaluj ponownie Decktation.",
      "Downloading transcription model...": "Pobieranie modelu transkrypcji...",
      "Cancel download": "Anuluj pobieranie",
      "Cancelling model download...": "Anulowanie pobierania modelu…",
      "Model download cancelled.": "Pobieranie modelu anulowane.",
      "Could not cancel model download.": "Nie udało się anulować pobierania modelu.",
      "Loading transcription model...": "Ładowanie modelu transkrypcji…",
      "Decktation is off": "Decktation jest wyłączony",
      "Model not ready": "Model nie jest gotowy",
      "Controller unavailable": "Kontroler jest niedostępny",
      "Backend unavailable: {error}": "Usługa niedostępna: {error}",
      "Recording for 3 seconds...": "Nagrywanie przez 3 sekundy…",
      Recording: Recording$5,
      "Sending in {seconds}s": "Wysyłanie za {seconds} s",
      "\"{text}\" — hold PTT to cancel": "„{text}” — przytrzymaj przyciski nagrywania, aby anulować",
      "Interface language": "Język interfejsu",
      "Automatic (system)": "Automatycznie (Steam)",
      "Only changes the menu language, not the dictation language.": "Zmienia tylko język menu, nie język dyktowania.",
      Generic: Generic$5,
      "Base · Fast": "Base · Szybki",
      "Small · Balanced": "Small · Zrównoważony",
      "Medium · More accurate": "Medium · Dokładniejszy",
      "Could not start test recording": "Nie można rozpocząć testu",
      "Could not transcribe test recording": "Nie można wykonać transkrypcji testu",
      "Could not read test transcription": "Nie można odczytać wyniku testu",
      "Could not update enabled state": "Nie można włączyć lub wyłączyć Decktation",
      "Could not load Whisper model": "Nie można załadować modelu Whisper",
      "Could not remove button": "Nie można usunąć przycisku",
      "Could not update channel setting": "Nie można zmienić ustawienia kanału",
      "Could not update recording cue": "Nie można zmienić wskaźnika nagrywania",
      "Could not update haptic feedback": "Nie można zmienić wibracji",
      "Could not update diagnostics setting": "Nie można zmienić ustawienia diagnostyki",
      "Could not update game": "Nie można zmienić trybu",
      "Could not update model size": "Nie można zmienić modelu",
      "Could not update binding": "Nie można zmienić kombinacji przycisków",
      "Could not update language": "Nie można zmienić języka",
      "L1 Bumper": "L1 (przycisk górny)",
      "R1 Bumper": "R1 (przycisk górny)",
      "L2 Trigger": "L2 (spust)",
      "R2 Trigger": "R2 (spust)",
      "L4 Grip": "L4 (przycisk tylny)",
      "R4 Grip": "R4 (przycisk tylny)",
      "L5 Grip": "L5 (przycisk tylny)",
      "R5 Grip": "R5 (przycisk tylny)",
      "Waiting for input": "Oczekiwanie na wejście",
      "Status unavailable": "Stan niedostępny",
      "Backend status request failed": "Nie można odczytać stanu usługi",
      "Could not update language setting": "Nie można zmienić języka dyktowania",
      Interface: Interface$5,
      Mode: Mode$5,
      "Review transcription": "Sprawdź transkrypcję",
      "Transcription sending": "Wysyłanie transkrypcji",
      "Send immediately": "Wyślij od razu",
      "Review before sending": "Sprawdź przed wysłaniem",
      "Send after countdown": "Wyślij po odliczaniu",
      "Type text as keystrokes": "Wpisuj tekst jako naciśnięcia klawiszy",
      "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.": "Dla gier blokujących wklejanie, takich jak Old School RuneScape. Wolniejsze; tylko układ klawiatury US i ASCII.",
      "Could not update text insertion mode": "Nie udało się zmienić trybu wprowadzania tekstu",
      "Keyboard backend": "Mechanizm obsługi klawiatury",
      "Could not update keyboard backend": "Nie udało się zmienić mechanizmu obsługi klawiatury",
      "Press Enter yourself": "Naciśnij Enter samodzielnie",
      "Type into chat without submitting": "Wpisz na czacie bez wysyłania",
      Send: Send$5,
      Cancel: Cancel$5,
      "Type into chat": "Wpisz na czacie",
      "Review confirmation": "Potwierdzenie przeglądu",
      "After typing, press Enter in the game": "Po wpisaniu tekstu naciśnij Enter w grze",
      "Open Decktation to retry": "Otwórz Decktation, aby spróbować ponownie",
      "Could not approve draft": "Nie udało się zatwierdzić wersji roboczej",
      "Could not cancel draft": "Nie udało się anulować wersji roboczej",
      "Could not update sending mode": "Nie udało się zmienić trybu wysyłania",
      "Transcription. Use Up and Down to scroll.": "Transkrypcja. Użyj przycisków w górę i w dół, aby przewijać.",
      "Closes this menu before typing into your game. Keep your game in the foreground.": "Zamyka to menu przed wpisaniem tekstu w grze. Pozostaw grę na pierwszym planie.",
      "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.": "Podgląd pozostaje widoczny do podjęcia decyzji. Naciśnij {binding}, aby wysłać; przytrzymaj, aby anulować. Otwórz Decktation, aby sprawdzić dłuższy tekst.",
      "“{text}” — open Decktation to review, send or cancel": "“{text}” — otwórz Decktation, aby sprawdzić, wysłać lub anulować",
      "Typing transcription…": "Wpisywanie transkrypcji…",
      "Open Decktation to retry typing": "Otwórz Decktation, aby ponowić wpisywanie",
      "Open Decktation to review and send": "Otwórz Decktation, aby sprawdzić i wysłać",
      "Open Decktation to review all": "Otwórz Decktation, aby sprawdzić całość",
      "Close Steam menus and return to your game": "Zamknij menu Steam i wróć do gry",
      "Open Decktation to confirm sending": "Otwórz Decktation, aby potwierdzić wysłanie",
      "Update available": "Dostępna aktualizacja",
      "Preparing update...": "Przygotowywanie aktualizacji...",
      "Waiting for Decky confirmation...": "Oczekiwanie na potwierdzenie Decky...",
      "Update to {version}": "Aktualizuj do {version}",
      Updates: Updates$5,
      "Version {version}": "Wersja {version}",
      "Update available: {version}": "Dostępna aktualizacja: {version}",
      "Up to date": "Aktualna wersja",
      "Checking for updates...": "Sprawdzanie aktualizacji...",
      "Install Decktation-rootless.zip from GitHub Releases to update.": "Aby zaktualizować wtyczkę, zainstaluj Decktation-rootless.zip z sekcji wydań GitHuba.",
      "Check again": "Sprawdź ponownie",
      "Check for updates": "Sprawdź aktualizacje",
      "Decktation update available": "Dostępna aktualizacja Decktation",
      "Could not check for updates.": "Nie udało się sprawdzić aktualizacji.",
      "The update could not be verified, so it was not installed.": "Nie udało się zweryfikować aktualizacji, więc nie została zainstalowana.",
      "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.": "Instalator wtyczek Decky jest niedostępny w tej wersji. Zaktualizuj ręcznie za pomocą pliku ZIP Decktation.",
      "An update is already being prepared.": "Aktualizacja jest już przygotowywana.",
      "Wait for the transcription model to finish loading.": "Poczekaj na zakończenie ładowania modelu transkrypcji.",
      "Finish the current dictation before updating.": "Zakończ bieżące dyktowanie przed aktualizacją.",
      "Binding saved: {binding}": "Zapisano skrót: {binding}",
      "Binding cancelled. Your previous binding is unchanged.": "Anulowano zmianę. Poprzedni skrót pozostaje bez zmian.",
      "Could not start binding capture": "Nie udało się rozpocząć przechwytywania skrótu",
      "Release all buttons to start listening.": "Zwolnij wszystkie przyciski, aby rozpocząć przechwytywanie.",
      "Hold your new combination together. Release to save.": "Przytrzymaj nową kombinację. Zwolnij, aby zapisać.",
      "Detected:": "Wykryto:",
      "Listening…": "Oczekiwanie…",
      "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.": "Od jednego do pięciu przycisków. Steam i Szybki dostęp są wykluczone. Przechwytywanie kończy się po 20 sekundach.",
      "Cancel (touch)": "Anuluj (dotknij)",
      "Change binding": "Zmień skrót",
      "Spoken punctuation": "Dyktowana interpunkcja",
      "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.": "Przy języku angielskim lub automatycznym wykrywaniu powiedz comma, period lub question mark, aby wstawić znak interpunkcyjny. Wyłącz, aby wpisywać te słowa dosłownie.",
      "Could not set spoken punctuation": "Nie udało się ustawić dyktowanej interpunkcji",
      "Microphone troubleshooting": "Rozwiązywanie problemów z mikrofonem",
      "Microphone guide. Use Up and Down to scroll.": "Poradnik mikrofonu. Przewijaj przyciskami Góra i Dół.",
      "Start with a dictation test": "Zacznij od testu dyktowania",
      "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.": "Włącz Decktation, poczekaj na Gotowe i uruchom Test dyktowania (3 s) na stronie głównej. Mów wyraźnie. Wynik pozostaje w panelu i nie jest wpisywany do gry.",
      "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.": "Sprawdź, czy wbudowany mikrofon lub zestaw słuchawkowy działa w innej aplikacji. Jeśli w Steam dźwięk jest wyraźny, ale dyktowanie nie działa, sprawdź domyślne urządzenie nagrywające systemu.",
      "If audio crackles, pops, or cuts out": "Gdy dźwięk trzeszczy, strzela lub zanika",
      "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.": "Użytkownik Steam Deck LCD zgłosił poprawę po wyłączeniu przetwarzania głosu w Steam. To wskazówka społeczności, a nie gwarantowane rozwiązanie. Nie ustalono jej wpływu na wejście audio Decktation.",
      "Open Steam → Power → Switch to Desktop.": "Otwórz Steam → Zasilanie → Przełącz na pulpit.",
      "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.": "W Steam otwórz Znajomi i czat → koło zębate → Głos. Niektóre wersje mają też Steam → Ustawienia → Głos.",
      "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.": "Wybierz urządzenie wejścia głosowego. Uruchom test mikrofonu, mów i sprawdź, czy słychać trzaski lub brakuje słów, a następnie zatrzymaj test.",
      "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.": "Zanotuj bieżące ustawienia. W ustawieniach zaawansowanych spróbuj wyłączyć redukcję szumów, usuwanie echa i automatyczną regulację głośności lub wzmocnienia.",
      "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.": "Powtórz test mikrofonu. Jeśli jest lepiej, włączaj opcje pojedynczo, aby znaleźć pomocne ustawienie.",
      "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.": "Wróć do trybu gry i powtórz trzysekundowy test dyktowania Decktation przed próbą w grze.",
      "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.": "Przywróć poprzednie ustawienia, jeśli to nie pomaga. Wyłączenie przetwarzania może zwiększyć szum tła lub echo głośników i wpłynąć na czat głosowy Steam.",
      "If the problem persists": "Jeśli problem nadal występuje",
      "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.": "Zgłaszając problem, podaj model Decka (LCD lub OLED), wersje SteamOS i klienta Steam, mikrofon lub zestaw słuchawkowy oraz czy poprawa utrzymuje się w trybie gry i po ponownym uruchomieniu. Sprawdź błędy w najnowszym dzienniku wtyczki.",
      "Open full guide online": "Otwórz pełny poradnik online",
      "Microphone help": "Pomoc dotycząca mikrofonu",
      "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.": "Głos nierozpoznawany, brakujące słowa lub trzaski? Przeczytaj poradnik mikrofonu.",
      "Having problems with your microphone?": "Problemy z mikrofonem?",
      "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.": "Wysyła do Sentry błędy oczyszczone z danych wrażliwych, liczniki użycia i pomiary wydajności, w tym silnik inferencji oraz ogólne informacje o urządzeniu i systemie. Audio i transkrypcje pozostają lokalnie.",
      "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.": "Powiedz command gg, aby wpisać /gg, lub command ready dla /ready. Użyj angielskiego lub automatycznego wykrywania. Polecenia respektują ustawienia wysyłania.",
      "Binding timed out. Your previous binding is unchanged.": "Upłynął limit czasu. Poprzedni skrót pozostaje bez zmian.",
      "Controller disconnected. Your previous binding is unchanged.": "Kontroler został odłączony. Poprzedni skrót pozostaje bez zmian.",
      "Use at most five buttons.": "Użyj najwyżej pięciu przycisków.",
      "Finish recording before changing the binding.": "Zakończ nagrywanie przed zmianą skrótu.",
      "Controller listener unavailable.": "Usługa wykrywania kontrolerów jest niedostępna.",
      "Binding session ended.": "Sesja przypisywania skrótu została zakończona.",
      "Controller input debugger": "Controller input debugger",
      "Start 30-second capture": "Start 30-second capture",
      "Stop and review": "Stop and review",
      "Report preview": "Report preview",
      "Send this report to Sentry": "Send this report to Sentry",
      "Recording controller input": "Nagrywanie wejścia kontrolera",
      "seconds remaining": "sekund pozostało",
      "Waiting for controller listener...": "Oczekiwanie na odbiornik kontrolera…",
      "Events captured": "Przechwycone zdarzenia",
      "Controller interfaces": "Interfejsy kontrolera",
      "Host metadata available": "Dostępne metadane systemu",
      "Unavailable values are omitted.": "Niedostępne wartości są pomijane.",
      "Full sanitized report (scroll to inspect all fields)": "Pełny oczyszczony raport (przewiń, aby zobaczyć wszystkie pola)",
      "Could not read controller report": "Could not read controller report",
      "Could not start controller debugger": "Could not start controller debugger",
      "Could not stop capture": "Could not stop capture",
      "Could not send controller report": "Could not send controller report",
      capturing: capturing$5,
      complete: complete$5,
      stopped: stopped$5,
      "Starting controller capture...": "Rozpoczynanie przechwytywania kontrolera…",
      "Finalizing controller report...": "Finalizowanie raportu kontrolera…",
      "Controller debugger did not respond. Try a new capture.": "Debuger kontrolera nie odpowiedział. Spróbuj ponownie rozpocząć przechwytywanie.",
      "Reconnecting controller capture...": "Ponowne łączenie z przechwytywaniem kontrolera…",
      "Retry controller status": "Ponów odczyt stanu kontrolera",
      "Controller report ready for review": "Raport kontrolera gotowy do sprawdzenia",
      "Stop and review (touch or mouse)": "Zatrzymaj i sprawdź (dotyk lub mysz)",
      "Invalid controller capture status. Reopen Diagnostics to reconnect.": "Nieprawidłowy stan przechwytywania. Otwórz Diagnostykę ponownie, aby się połączyć.",
      "Controller debugger disconnected.": "Debuger kontrolera rozłączony.",
      Source: Source$5,
      "Last transition": "Ostatnia zmiana",
      Pressed: Pressed$5,
      Released: Released$5,
      "No buttons held": "Żaden przycisk nie jest wciśnięty",
      "No input yet": "Brak sygnału wejściowego",
      "Live input unavailable": "Podgląd wejścia niedostępny",
      ms: ms$5,
      "Record up to 30 seconds of controller input.": "Rejestruj wejście kontrolera przez maksymalnie 30 sekund.",
      "Press each paddle, then A. Do not type.": "Naciśnij każdy tylny przycisk, a następnie A. Nie wpisuj tekstu.",
      "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.": "Nawigacja kontrolerem jest wstrzymana. Steam/Szybki dostęp mogą otwierać menu. Rejestracja kończy się po 30 sekundach; dotyk lub mysz pozwala zakończyć ją wcześniej.",
      "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.": "Zawiera dane systemu i kompilacji, interfejsy kontrolera oraz zmiany przycisków. Nie zawiera wpisywanego tekstu, dźwięku, transkrypcji, numerów seryjnych ani ścieżek urządzeń wejściowych.",
      "Nothing is sent automatically. Send shares only this report with Sentry.": "Nic nie jest wysyłane automatycznie. Przycisk wysyłania udostępnia w Sentry tylko ten raport.",
      "Capture continues if you close this panel.": "Rejestracja trwa po zamknięciu tego panelu.",
      "Report submitted. Event ID": "Raport wysłany. ID zdarzenia",
      "Text insertion": "Wprowadzanie tekstu",
      "Paste (default)": "Wklej (domyślnie)",
      "Type (only English keyboard)": "Wpisuj (tylko klawiatura angielska)",
      "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.": "Wpisywanie wymaga angielskiego (US) układu klawiatury i tekstu ASCII. Inny tekst nie zostanie wpisany ani wysłany.",
      Paste: Paste$5,
      "Edit game profile": "Edytuj profil gry",
      "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.": "Dodaj spację po poleceniu czatu, na przykład \"/p \". Pozostaw puste, aby pisać bez polecenia kanału.",
      "New profile": "Nowy profil",
      "New profile name": "Nazwa nowego profilu",
      "Create profile": "Utwórz profil",
      "Save or discard your changes before creating a profile.": "Zapisz lub odrzuć zmiany przed utworzeniem profilu.",
      "Delete profile": "Usuń profil",
      "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.": "Usunąć profil „{name}” i wszystkie jego ustawienia? Niezapisane zmiany również zostaną utracone.",
      "Switch to another active profile in Mode before deleting this profile.": "Aktywuj inny profil w menu Tryb przed usunięciem tego profilu.",
      "Model type": "Model type",
      "Model variant": "Model variant",
      Parakeet: Parakeet$5,
      Whisper: Whisper$5,
      V3: V3$5,
      "Ultra · More accurate": "Ultra · More accurate",
      "Waiting for download data...": "Waiting for download data...",
      "No download data received for {seconds} seconds.": "No download data received for {seconds} seconds.",
      "Receiving download data...": "Receiving download data...",
      "Parakeet runs on the CPU via transcribe.cpp.": "Parakeet runs on the CPU via transcribe.cpp.",
      "Parakeet automatically detects the spoken language.": "Parakeet automatically detects the spoken language.",
      "Controller input (test build)": "Wejście kontrolera (wersja testowa)",
      "SDL 3 (experimental)": "SDL 3 (eksperymentalne)",
      "Legacy (evdev / HID)": "Dotychczasowe (evdev / HID)",
      "Could not switch controller input": "Nie udało się zmienić wejścia kontrolera",
      "Output volume while recording": "Głośność wyjścia podczas nagrywania",
      Unchanged: Unchanged$5,
      Mute: Mute$5,
      "Could not update recording volume": "Nie udało się zmienić głośności nagrywania",
      "Exact binding only": "Tylko dokładna kombinacja",
      "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.": "Czeka 150 ms. Jeśli zostanie naciśnięty kolejny przycisk, jest to inna kombinacja i dyktowanie się nie rozpocznie.",
      "Could not update exact binding": "Nie udało się zaktualizować dokładnej kombinacji",
      "Casual chat formatting": "Swobodne formatowanie czatu",
      "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.": "Zmienia pierwszą literę na małą i usuwa automatyczne kropki końcowe. Wyłącz, aby zachować wielkie litery i interpunkcję transkrypcji.",
      On: On$5,
      Off: Off$5,
      "Open chat with": "Otwórz czat za pomocą",
      "Profile default": "Domyślne dla profilu",
      "Ctrl+Enter": "Ctrl+Enter",
      "Shift+Enter": "Shift+Enter",
      "Ctrl+Shift+Enter": "Ctrl+Shift+Enter",
      "None (chat already open)": "Brak (czat już otwarty)",
      TinyASR: TinyASR$5,
      Multilingual: Multilingual$5,
      "TinyASR languages": "Języki TinyASR",
      "TinyASR runs locally on the CPU and downloads a model for the selected language.": "TinyASR działa lokalnie na CPU i pobiera model dla wybranego języka.",
      "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.": "TinyASR pobiera model wybranego języka, a dla języków bez pakietu używa angielskiego. Automatyczne wykrywanie wybiera język na podstawie wypowiedzi i w razie potrzeby pobiera jego pakiet."
    };

    var Back$4 = "뒤로";
    var Enable$4 = "사용";
    var Language$4 = "받아쓰기 언어";
    var Binding$4 = "버튼 조합";
    var Result$4 = "결과";
    var Model$4 = "모델";
    var Sending$4 = "전송";
    var Confirm$4 = "전송 확인";
    var Manual$4 = "수동 전송";
    var Feedback$4 = "알림";
    var Toast$4 = "알림 메시지";
    var Overlay$4 = "화면 표시";
    var None$4 = "없음";
    var Diagnostics$4 = "진단";
    var Controller$4 = "컨트롤러";
    var Yes$4 = "예";
    var No$4 = "아니요";
    var Backend$4 = "플러그인 서비스";
    var Ready$4 = "준비됨";
    var Unavailable$4 = "사용할 수 없음";
    var Loading$4 = "불러오는 중";
    var Share$4 = "공유";
    var Permissions$4 = "권한";
    var Recording$4 = "녹음";
    var Generic$4 = "일반 텍스트 입력";
    var Interface$4 = "인터페이스";
    var Mode$4 = "모드";
    var Send$4 = "전송";
    var Cancel$4 = "취소";
    var Updates$4 = "업데이트";
    var capturing$4 = "capturing";
    var complete$4 = "complete";
    var stopped$4 = "stopped";
    var Source$4 = "입력 소스";
    var Pressed$4 = "누름";
    var Released$4 = "뗌";
    var ms$4 = "밀리초";
    var Paste$4 = "붙여넣기 (기본값)";
    var Parakeet$4 = "Parakeet";
    var Whisper$4 = "Whisper";
    var V3$4 = "V3";
    var Unchanged$4 = "변경 없음";
    var Mute$4 = "음소거";
    var On$4 = "켜짐";
    var Off$4 = "꺼짐";
    var TinyASR$4 = "TinyASR";
    var Multilingual$4 = "다국어";
    var ko = {
      Back: Back$4,
      Enable: Enable$4,
      "Quick settings": "빠른 설정",
      Language: Language$4,
      Binding: Binding$4,
      "Edit Bindings": "버튼 편집",
      "Try it": "받아쓰기 테스트",
      "Recording...": "녹음 중…",
      "Transcribing...": "음성 인식 중…",
      "Test Dictation (3s)": "받아쓰기 테스트 (3초)",
      "Shows a transcription here without sending text to your game.": "인식된 텍스트를 여기에 표시하며 게임으로 전송하지 않습니다.",
      Result: Result$4,
      "No speech detected": "음성이 감지되지 않았습니다",
      "Advanced settings": "고급 설정",
      "Transcription model": "음성 인식 모델",
      Model: Model$4,
      "Recording binding": "녹음 버튼",
      Sending: Sending$4,
      Confirm: Confirm$4,
      "Delay before send": "전송 전 대기",
      Manual: Manual$4,
      "You press Enter": "Enter 키를 눌러 전송",
      "Spoken channel language": "음성 채널 명령 언어",
      "Follow transcription language": "음성 인식 언어 사용",
      "Auto Detect matches channel phrases across all supported languages.": "자동 감지는 지원되는 모든 언어에서 채널 문구를 찾습니다.",
      "Trigger examples: {triggers}": "명령어 예시: {triggers}",
      "Remember channel": "채널 기억",
      "Reuse the last spoken channel": "마지막으로 말한 채널 사용",
      Feedback: Feedback$4,
      "Recording cue": "녹음 표시",
      Toast: Toast$4,
      Overlay: Overlay$4,
      None: None$4,
      "Haptic feedback": "진동 피드백",
      "Cues on the controller when recording starts and stops": "녹음을 시작하고 끝낼 때 컨트롤러 진동",
      Diagnostics: Diagnostics$4,
      "Help & permissions": "도움말 및 권한",
      "Input and service": "입력 및 서비스",
      Controller: Controller$4,
      "Binding supported": "버튼 조합 지원",
      Yes: Yes$4,
      No: No$4,
      "Held buttons": "누른 버튼",
      "Keyboard helper": "키보드 서비스",
      Backend: Backend$4,
      Ready: Ready$4,
      Unavailable: Unavailable$4,
      Loading: Loading$4,
      "Diagnostics sharing": "진단 정보 공유",
      Share: Share$4,
      "Optional scrubbed diagnostics sent to Sentry": "개인정보를 필터링한 진단 정보를 Sentry로 전송합니다 (선택 사항)",
      "How to use": "사용 방법",
      Permissions: Permissions$4,
      "Auto Detect": "자동 감지",
      "Popular Steam languages": "Steam에서 자주 쓰는 언어",
      "Other languages": "기타 언어",
      "Add Button": "버튼 추가",
      "Button {number}": "버튼 {number}",
      "Remove button {number}": "버튼 {number} 삭제",
      "Hold {binding} to record": "{binding} 버튼을 길게 눌러 녹음하세요",
      "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.": "{binding} 버튼을 {together}길게 눌러 녹음하세요. 버튼을 놓으면 음성을 인식해 현재 게임이나 앱에 텍스트를 입력합니다. 해당 창을 앞에 열어 두세요.",
      "together ": "동시에 ",
      "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.": "Decktation은 컨트롤러 입력을 읽고 받아쓴 텍스트의 키보드 입력을 생성하기 위해 Decky의 root 권한을 사용합니다. 텍스트는 키보드 서비스에 데이터로 전달되며 셸 명령으로 실행되지 않습니다.",
      "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.": "Base는 가장 빠릅니다. Small은 속도와 정확도의 균형이 좋습니다. Medium은 더 정확하지만 느리며 처음 사용할 때 다운로드가 필요할 수 있습니다.",
      "whisper.cpp runs on the GPU via Vulkan.": "whisper.cpp가 Vulkan을 통해 GPU를 사용합니다.",
      "whisper.cpp runs on the CPU.": "whisper.cpp가 CPU를 사용합니다.",
      "Connecting to Decktation...": "Decktation에 연결 중…",
      "Keyboard helper unavailable. Reload or reinstall Decktation.": "키보드 서비스를 사용할 수 없습니다. Decktation을 다시 불러오거나 재설치하세요.",
      "Downloading transcription model...": "음성 인식 모델 다운로드 중...",
      "Cancel download": "다운로드 취소",
      "Cancelling model download...": "모델 다운로드 취소 중...",
      "Model download cancelled.": "모델 다운로드가 취소되었습니다.",
      "Could not cancel model download.": "모델 다운로드를 취소할 수 없습니다.",
      "Loading transcription model...": "음성 인식 모델을 불러오는 중…",
      "Decktation is off": "Decktation이 꺼져 있습니다",
      "Model not ready": "모델이 준비되지 않았습니다",
      "Controller unavailable": "컨트롤러를 사용할 수 없습니다",
      "Backend unavailable: {error}": "서비스를 사용할 수 없음: {error}",
      "Recording for 3 seconds...": "3초 동안 녹음 중…",
      Recording: Recording$4,
      "Sending in {seconds}s": "{seconds}초 후 전송",
      "\"{text}\" — hold PTT to cancel": "“{text}” — 취소하려면 녹음 버튼을 길게 누르세요",
      "Interface language": "인터페이스 언어",
      "Automatic (system)": "자동 (Steam)",
      "Only changes the menu language, not the dictation language.": "메뉴 언어만 바뀌며 받아쓰기 언어는 바뀌지 않습니다.",
      Generic: Generic$4,
      "Base · Fast": "Base · 빠름",
      "Small · Balanced": "Small · 균형",
      "Medium · More accurate": "Medium · 높은 정확도",
      "Could not start test recording": "테스트 녹음을 시작할 수 없습니다",
      "Could not transcribe test recording": "테스트 녹음을 인식할 수 없습니다",
      "Could not read test transcription": "테스트 결과를 읽을 수 없습니다",
      "Could not update enabled state": "Decktation 사용 설정을 변경할 수 없습니다",
      "Could not load Whisper model": "Whisper 모델을 불러올 수 없습니다",
      "Could not remove button": "버튼을 삭제할 수 없습니다",
      "Could not update channel setting": "채널 설정을 변경할 수 없습니다",
      "Could not update recording cue": "녹음 표시를 변경할 수 없습니다",
      "Could not update haptic feedback": "진동 설정을 변경할 수 없습니다",
      "Could not update diagnostics setting": "진단 설정을 변경할 수 없습니다",
      "Could not update game": "모드를 변경할 수 없습니다",
      "Could not update model size": "모델을 변경할 수 없습니다",
      "Could not update binding": "버튼 조합을 변경할 수 없습니다",
      "Could not update language": "언어를 변경할 수 없습니다",
      "L1 Bumper": "L1 (범퍼)",
      "R1 Bumper": "R1 (범퍼)",
      "L2 Trigger": "L2 (트리거)",
      "R2 Trigger": "R2 (트리거)",
      "L4 Grip": "L4 (후면 버튼)",
      "R4 Grip": "R4 (후면 버튼)",
      "L5 Grip": "L5 (후면 버튼)",
      "R5 Grip": "R5 (후면 버튼)",
      "Waiting for input": "입력 대기 중",
      "Status unavailable": "상태를 확인할 수 없음",
      "Backend status request failed": "서비스 상태를 확인할 수 없습니다",
      "Could not update language setting": "받아쓰기 언어를 변경할 수 없습니다",
      Interface: Interface$4,
      Mode: Mode$4,
      "Review transcription": "받아쓰기 확인",
      "Transcription sending": "받아쓰기 전송",
      "Send immediately": "즉시 전송",
      "Review before sending": "전송 전에 확인",
      "Send after countdown": "카운트다운 후 전송",
      "Type text as keystrokes": "텍스트를 키 입력으로 입력",
      "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.": "Old School RuneScape처럼 붙여넣기를 막는 게임용입니다. 느리며 미국식 키보드 배열과 ASCII만 지원합니다.",
      "Could not update text insertion mode": "텍스트 입력 모드를 변경할 수 없습니다",
      "Keyboard backend": "키보드 백엔드",
      "Could not update keyboard backend": "키보드 백엔드를 변경할 수 없습니다",
      "Press Enter yourself": "Enter 직접 누르기",
      "Type into chat without submitting": "전송하지 않고 채팅에 입력",
      Send: Send$4,
      Cancel: Cancel$4,
      "Type into chat": "채팅에 입력",
      "Review confirmation": "검토 확인 상태",
      "After typing, press Enter in the game": "입력 후 게임에서 Enter를 누르세요",
      "Open Decktation to retry": "Decktation을 열어 다시 시도하세요",
      "Could not approve draft": "초안을 승인하지 못했습니다",
      "Could not cancel draft": "초안을 취소하지 못했습니다",
      "Could not update sending mode": "전송 모드를 변경하지 못했습니다",
      "Transcription. Use Up and Down to scroll.": "받아쓰기. 위아래 버튼으로 스크롤하세요.",
      "Closes this menu before typing into your game. Keep your game in the foreground.": "이 메뉴를 닫은 후 게임에 입력합니다. 게임을 맨 앞에 두세요.",
      "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.": "결정할 때까지 검토 화면이 유지됩니다. {binding}을 짧게 누르면 전송하고 길게 누르면 취소합니다. 긴 글은 Decktation을 열어 확인하세요.",
      "“{text}” — open Decktation to review, send or cancel": "“{text}” — Decktation을 열어 확인, 전송 또는 취소하세요",
      "Typing transcription…": "받아쓰기 입력 중…",
      "Open Decktation to retry typing": "Decktation을 열어 입력을 다시 시도하세요",
      "Open Decktation to review and send": "Decktation을 열어 확인하고 전송하세요",
      "Open Decktation to review all": "Decktation을 열어 전체 내용을 확인하세요",
      "Close Steam menus and return to your game": "Steam 메뉴를 닫고 게임으로 돌아가세요",
      "Open Decktation to confirm sending": "Decktation을 열어 전송을 확인하세요",
      "Update available": "업데이트 가능",
      "Preparing update...": "업데이트 준비 중...",
      "Waiting for Decky confirmation...": "Decky 확인 대기 중...",
      "Update to {version}": "{version}(으)로 업데이트",
      Updates: Updates$4,
      "Version {version}": "버전 {version}",
      "Update available: {version}": "업데이트 가능: {version}",
      "Up to date": "최신 버전",
      "Checking for updates...": "업데이트 확인 중...",
      "Install Decktation-rootless.zip from GitHub Releases to update.": "업데이트하려면 GitHub 릴리스에서 Decktation-rootless.zip을 설치하세요.",
      "Check again": "다시 확인",
      "Check for updates": "업데이트 확인",
      "Decktation update available": "Decktation 업데이트 사용 가능",
      "Could not check for updates.": "업데이트를 확인할 수 없습니다.",
      "The update could not be verified, so it was not installed.": "업데이트를 검증할 수 없어 설치하지 않았습니다.",
      "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.": "이 버전에서는 Decky 플러그인 설치 프로그램을 사용할 수 없습니다. Decktation ZIP 파일로 수동 업데이트하세요.",
      "An update is already being prepared.": "이미 업데이트를 준비하고 있습니다.",
      "Wait for the transcription model to finish loading.": "음성 인식 모델이 로드될 때까지 기다려 주세요.",
      "Finish the current dictation before updating.": "업데이트하기 전에 현재 음성 입력을 완료하세요.",
      "Binding saved: {binding}": "버튼 조합 저장됨: {binding}",
      "Binding cancelled. Your previous binding is unchanged.": "변경을 취소했습니다. 이전 버튼 조합은 유지됩니다.",
      "Could not start binding capture": "버튼 조합 감지를 시작하지 못했습니다",
      "Release all buttons to start listening.": "모든 버튼을 놓으면 감지를 시작합니다.",
      "Hold your new combination together. Release to save.": "새 조합을 함께 누른 뒤 놓으면 저장됩니다.",
      "Detected:": "감지됨:",
      "Listening…": "입력 대기 중…",
      "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.": "버튼 1~5개를 사용할 수 있습니다. Steam과 빠른 액세스는 제외됩니다. 감지는 20초 후 종료됩니다.",
      "Cancel (touch)": "취소 (터치)",
      "Change binding": "버튼 조합 변경",
      "Spoken punctuation": "음성 문장 부호",
      "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.": "영어 또는 자동 감지에서 comma, period, question mark라고 말하면 문장 부호를 입력합니다. 해당 단어를 그대로 입력하려면 끄세요.",
      "Could not set spoken punctuation": "음성 문장 부호를 설정하지 못했습니다",
      "Microphone troubleshooting": "마이크 문제 해결",
      "Microphone guide. Use Up and Down to scroll.": "마이크 안내. 위아래로 스크롤하세요.",
      "Start with a dictation test": "받아쓰기 테스트부터 시작하세요",
      "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.": "Decktation을 켜고 준비됨을 기다린 다음 메인 화면에서 받아쓰기 테스트 (3초)를 실행하세요. 또렷하게 말하세요. 결과는 패널에 남으며 게임에 입력되지 않습니다.",
      "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.": "내장 마이크나 헤드셋이 다른 앱에서 작동하는지 확인하세요. Steam에서는 소리가 깨끗하지만 받아쓰기가 실패하면 시스템 기본 녹음 장치를 확인하세요.",
      "If audio crackles, pops, or cuts out": "소리가 지직거리거나 튀거나 끊기는 경우",
      "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.": "Steam Deck LCD 사용자가 Steam 음성 처리를 끈 후 개선되었다고 보고했습니다. 커뮤니티의 임시 해결책이며 효과를 보장하지 않습니다. Decktation 오디오 입력에 미치는 영향은 확인되지 않았습니다.",
      "Open Steam → Power → Switch to Desktop.": "Steam → 전원 → 데스크톱으로 전환을 여세요.",
      "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.": "Steam에서 친구 및 채팅 → 톱니바퀴 → 음성을 여세요. 일부 버전에는 Steam → 설정 → 음성도 있습니다.",
      "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.": "음성 입력 장치를 선택하세요. 마이크 테스트를 시작하고 말하면서 잡음이나 빠진 단어가 있는지 들은 뒤 테스트를 중지하세요.",
      "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.": "현재 설정을 기록하세요. 고급 설정에서 소음 제거, 에코 제거, 자동 음량·게인 조절을 꺼 보세요.",
      "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.": "마이크 테스트를 반복하세요. 개선되면 옵션을 하나씩 다시 켜서 어떤 설정이 도움이 되는지 확인하세요.",
      "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.": "게임 모드로 돌아와 게임에서 시도하기 전에 Decktation의 3초 받아쓰기 테스트를 반복하세요.",
      "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.": "도움이 되지 않으면 이전 설정으로 복원하세요. 처리를 끄면 배경 소음이나 스피커 에코가 늘어나 Steam 음성 채팅에 영향을 줄 수 있습니다.",
      "If the problem persists": "문제가 계속되는 경우",
      "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.": "문제를 보고할 때 Deck 모델(LCD 또는 OLED), SteamOS와 Steam 클라이언트 버전, 마이크나 헤드셋, 게임 모드와 재부팅 후에도 개선 상태가 유지되는지 알려 주세요. 최신 플러그인 로그에서 오류를 확인하세요.",
      "Open full guide online": "온라인에서 전체 안내 열기",
      "Microphone help": "마이크 도움말",
      "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.": "음성이 인식되지 않거나 단어가 빠지거나 잡음이 들리나요? 여기서 마이크 안내를 확인하세요.",
      "Having problems with your microphone?": "마이크에 문제가 있나요?",
      "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.": "민감한 정보를 제거한 오류, 사용 횟수 및 성능 지표를 Sentry로 보냅니다. 추론 백엔드와 대략적인 기기·OS 정보를 포함합니다. 오디오와 받아쓴 텍스트는 기기에만 남습니다.",
      "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.": "command gg라고 말하면 /gg를, command ready라고 말하면 /ready를 입력합니다. 영어 또는 자동 감지를 사용하세요. 명령은 보내기 설정을 따릅니다.",
      "Binding timed out. Your previous binding is unchanged.": "시간이 초과되었습니다. 이전 버튼 조합은 유지됩니다.",
      "Controller disconnected. Your previous binding is unchanged.": "컨트롤러가 연결 해제되었습니다. 이전 버튼 조합은 유지됩니다.",
      "Use at most five buttons.": "버튼은 최대 5개까지 사용할 수 있습니다.",
      "Finish recording before changing the binding.": "버튼 조합을 변경하기 전에 녹음을 마치세요.",
      "Controller listener unavailable.": "컨트롤러 입력 서비스를 사용할 수 없습니다.",
      "Binding session ended.": "버튼 조합 설정 세션이 종료되었습니다.",
      "Controller input debugger": "Controller input debugger",
      "Start 30-second capture": "Start 30-second capture",
      "Stop and review": "Stop and review",
      "Report preview": "Report preview",
      "Send this report to Sentry": "Send this report to Sentry",
      "Recording controller input": "컨트롤러 입력 기록 중",
      "seconds remaining": "초 남음",
      "Waiting for controller listener...": "컨트롤러 리스너 대기 중…",
      "Events captured": "캡처된 이벤트",
      "Controller interfaces": "컨트롤러 인터페이스",
      "Host metadata available": "사용 가능한 호스트 메타데이터",
      "Unavailable values are omitted.": "사용할 수 없는 값은 생략됩니다.",
      "Full sanitized report (scroll to inspect all fields)": "전체 정리된 보고서 (스크롤하여 모든 항목 확인)",
      "Could not read controller report": "Could not read controller report",
      "Could not start controller debugger": "Could not start controller debugger",
      "Could not stop capture": "Could not stop capture",
      "Could not send controller report": "Could not send controller report",
      capturing: capturing$4,
      complete: complete$4,
      stopped: stopped$4,
      "Starting controller capture...": "컨트롤러 캡처를 시작하는 중…",
      "Finalizing controller report...": "컨트롤러 보고서를 마무리하는 중…",
      "Controller debugger did not respond. Try a new capture.": "컨트롤러 디버거가 응답하지 않습니다. 새 캡처를 시작해 보세요.",
      "Reconnecting controller capture...": "컨트롤러 캡처에 다시 연결하는 중…",
      "Retry controller status": "컨트롤러 상태 다시 확인",
      "Controller report ready for review": "컨트롤러 보고서를 검토할 수 있습니다",
      "Stop and review (touch or mouse)": "중지하고 검토 (터치 또는 마우스)",
      "Invalid controller capture status. Reopen Diagnostics to reconnect.": "캡처 상태가 잘못되었습니다. 진단을 다시 열어 연결하세요.",
      "Controller debugger disconnected.": "컨트롤러 디버거 연결이 끊어졌습니다.",
      Source: Source$4,
      "Last transition": "마지막 변경",
      Pressed: Pressed$4,
      Released: Released$4,
      "No buttons held": "누른 버튼 없음",
      "No input yet": "아직 입력 없음",
      "Live input unavailable": "실시간 입력을 사용할 수 없음",
      ms: ms$4,
      "Record up to 30 seconds of controller input.": "컨트롤러 입력을 최대 30초간 기록합니다.",
      "Press each paddle, then A. Do not type.": "각 후면 버튼을 누른 다음 A를 누르세요. 글자를 입력하지 마세요.",
      "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.": "컨트롤러 탐색이 일시 중지됩니다. Steam/빠른 액세스 메뉴는 열릴 수 있습니다. 30초 후 종료되며 터치나 마우스로 일찍 멈출 수 있습니다.",
      "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.": "시스템·빌드 정보, 컨트롤러 인터페이스와 버튼 상태 변경을 포함합니다. 타이핑, 오디오, 받아쓰기 내용, 일련번호와 입력 경로는 제외합니다.",
      "Nothing is sent automatically. Send shares only this report with Sentry.": "자동으로 전송하지 않습니다. 전송을 누르면 이 보고서만 Sentry에 공유됩니다.",
      "Capture continues if you close this panel.": "이 패널을 닫아도 기록은 계속됩니다.",
      "Report submitted. Event ID": "보고서 제출됨. 이벤트 ID",
      "Text insertion": "텍스트 입력",
      "Paste (default)": "붙여넣기 (기본값)",
      "Type (only English keyboard)": "입력 (영어 키보드만)",
      "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.": "입력에는 영어(미국) 키보드 배열과 ASCII 텍스트가 필요합니다. 다른 문자는 입력하거나 전송하지 않습니다.",
      Paste: Paste$4,
      "Edit game profile": "게임 프로필 편집",
      "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.": "채팅 명령 뒤에 공백을 넣으세요. 예: \"/p \". 채널 명령 없이 입력하려면 비워 두세요.",
      "New profile": "새 프로필",
      "New profile name": "새 프로필 이름",
      "Create profile": "프로필 만들기",
      "Save or discard your changes before creating a profile.": "프로필을 만들기 전에 변경 사항을 저장하거나 취소하세요.",
      "Delete profile": "프로필 삭제",
      "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.": "프로필 \"{name}\" 및 모든 설정을 삭제할까요? 저장하지 않은 변경 사항도 사라집니다.",
      "Switch to another active profile in Mode before deleting this profile.": "이 프로필을 삭제하기 전에 모드에서 다른 프로필을 활성화하세요.",
      "Model type": "Model type",
      "Model variant": "Model variant",
      Parakeet: Parakeet$4,
      Whisper: Whisper$4,
      V3: V3$4,
      "Ultra · More accurate": "Ultra · More accurate",
      "Waiting for download data...": "Waiting for download data...",
      "No download data received for {seconds} seconds.": "No download data received for {seconds} seconds.",
      "Receiving download data...": "Receiving download data...",
      "Parakeet runs on the CPU via transcribe.cpp.": "Parakeet runs on the CPU via transcribe.cpp.",
      "Parakeet automatically detects the spoken language.": "Parakeet automatically detects the spoken language.",
      "Controller input (test build)": "컨트롤러 입력 (테스트 빌드)",
      "SDL 3 (experimental)": "SDL 3 (실험적)",
      "Legacy (evdev / HID)": "기존 방식 (evdev / HID)",
      "Could not switch controller input": "컨트롤러 입력을 전환하지 못했습니다",
      "Output volume while recording": "녹음 중 출력 볼륨",
      Unchanged: Unchanged$4,
      Mute: Mute$4,
      "Could not update recording volume": "녹음 중 볼륨을 변경하지 못했습니다",
      "Exact binding only": "정확히 일치하는 버튼 조합만",
      "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.": "150ms 동안 기다립니다. 다른 버튼이 추가로 눌리면 다른 조합으로 간주되어 받아쓰기가 시작되지 않습니다.",
      "Could not update exact binding": "정확한 버튼 조합 설정을 업데이트하지 못했습니다",
      "Casual chat formatting": "일상적인 채팅 서식",
      "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.": "첫 글자를 소문자로 바꾸고 자동으로 추가된 끝 마침표를 제거합니다. 끄면 받아쓰기의 대소문자와 문장 부호를 유지합니다.",
      On: On$4,
      Off: Off$4,
      "Open chat with": "채팅 열기 키",
      "Profile default": "프로필 기본값",
      "Ctrl+Enter": "Ctrl+Enter",
      "Shift+Enter": "Shift+Enter",
      "Ctrl+Shift+Enter": "Ctrl+Shift+Enter",
      "None (chat already open)": "없음 (채팅이 이미 열림)",
      TinyASR: TinyASR$4,
      Multilingual: Multilingual$4,
      "TinyASR languages": "TinyASR 언어",
      "TinyASR runs locally on the CPU and downloads a model for the selected language.": "TinyASR은 로컬 CPU에서 실행되며 선택한 언어의 모델을 내려받습니다.",
      "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.": "TinyASR은 선택한 언어의 모델을 내려받고, 팩이 없는 언어에는 영어를 사용합니다. 자동 감지는 말한 내용에서 언어를 골라 필요하면 해당 팩을 내려받습니다."
    };

    var Back$3 = "戻る";
    var Enable$3 = "有効にする";
    var Language$3 = "音声入力の言語";
    var Binding$3 = "ボタンの組み合わせ";
    var Result$3 = "結果";
    var Model$3 = "モデル";
    var Sending$3 = "送信";
    var Confirm$3 = "送信前に確認";
    var Manual$3 = "手動送信";
    var Feedback$3 = "通知";
    var Toast$3 = "通知メッセージ";
    var Overlay$3 = "画面上の表示";
    var None$3 = "なし";
    var Diagnostics$3 = "診断";
    var Controller$3 = "コントローラー";
    var Yes$3 = "はい";
    var No$3 = "いいえ";
    var Backend$3 = "プラグインサービス";
    var Ready$3 = "準備完了";
    var Unavailable$3 = "利用できません";
    var Loading$3 = "読み込み中";
    var Share$3 = "共有する";
    var Permissions$3 = "権限";
    var Recording$3 = "録音";
    var Generic$3 = "通常のテキスト入力";
    var Interface$3 = "インターフェース";
    var Mode$3 = "モード";
    var Send$3 = "送信";
    var Cancel$3 = "キャンセル";
    var Updates$3 = "更新";
    var capturing$3 = "capturing";
    var complete$3 = "complete";
    var stopped$3 = "stopped";
    var Source$3 = "入力元";
    var Pressed$3 = "押下";
    var Released$3 = "解放";
    var ms$3 = "ミリ秒";
    var Paste$3 = "貼り付け（既定）";
    var Parakeet$3 = "Parakeet";
    var Whisper$3 = "Whisper";
    var V3$3 = "V3";
    var Unchanged$3 = "変更しない";
    var Mute$3 = "ミュート";
    var On$3 = "オン";
    var Off$3 = "オフ";
    var TinyASR$3 = "TinyASR";
    var Multilingual$3 = "多言語";
    var ja = {
      Back: Back$3,
      Enable: Enable$3,
      "Quick settings": "クイック設定",
      Language: Language$3,
      Binding: Binding$3,
      "Edit Bindings": "ボタンを編集",
      "Try it": "音声入力を試す",
      "Recording...": "録音中…",
      "Transcribing...": "音声認識中…",
      "Test Dictation (3s)": "音声入力テスト（3秒）",
      "Shows a transcription here without sending text to your game.": "認識したテキストをここに表示します。ゲームには送信しません。",
      Result: Result$3,
      "No speech detected": "音声が検出されませんでした",
      "Advanced settings": "詳細設定",
      "Transcription model": "音声認識モデル",
      Model: Model$3,
      "Recording binding": "録音ボタン",
      Sending: Sending$3,
      Confirm: Confirm$3,
      "Delay before send": "送信まで待機",
      Manual: Manual$3,
      "You press Enter": "Enterキーで送信",
      "Spoken channel language": "音声チャネルの言語",
      "Follow transcription language": "文字起こしの言語に従う",
      "Auto Detect matches channel phrases across all supported languages.": "自動検出では、対応しているすべての言語からチャネルのフレーズを照合します。",
      "Trigger examples: {triggers}": "トリガーの例: {triggers}",
      "Remember channel": "チャンネルを記憶",
      "Reuse the last spoken channel": "最後に指定したチャンネルを使う",
      Feedback: Feedback$3,
      "Recording cue": "録音表示",
      Toast: Toast$3,
      Overlay: Overlay$3,
      None: None$3,
      "Haptic feedback": "振動フィードバック",
      "Cues on the controller when recording starts and stops": "録音の開始時と終了時にコントローラーを振動させます",
      Diagnostics: Diagnostics$3,
      "Help & permissions": "ヘルプと権限",
      "Input and service": "入力とサービス",
      Controller: Controller$3,
      "Binding supported": "ボタンの組み合わせに対応",
      Yes: Yes$3,
      No: No$3,
      "Held buttons": "押されているボタン",
      "Keyboard helper": "キーボードサービス",
      Backend: Backend$3,
      Ready: Ready$3,
      Unavailable: Unavailable$3,
      Loading: Loading$3,
      "Diagnostics sharing": "診断情報の共有",
      Share: Share$3,
      "Optional scrubbed diagnostics sent to Sentry": "個人情報を除去した診断データをSentryに送信します（任意）",
      "How to use": "使い方",
      Permissions: Permissions$3,
      "Auto Detect": "自動検出",
      "Popular Steam languages": "Steamでよく使われる言語",
      "Other languages": "その他の言語",
      "Add Button": "ボタンを追加",
      "Button {number}": "ボタン {number}",
      "Remove button {number}": "ボタン {number} を削除",
      "Hold {binding} to record": "{binding}を長押しして録音",
      "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.": "{binding}を{together}長押しして録音します。ボタンを離すと、音声を認識して現在のゲームやアプリにテキストを入力します。その画面を前面に表示してください。",
      "together ": "同時に",
      "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.": "Decktationは、コントローラーの入力を読み取り、音声入力のテキストをキーボード入力として送るためにDeckyのroot権限を使用します。テキストはデータとして渡され、シェルコマンドとして実行されることはありません。",
      "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.": "Baseは最も高速です。Smallは速度と精度のバランスが良いモデルです。Mediumはより高精度ですが低速で、初回使用時にダウンロードが必要な場合があります。",
      "whisper.cpp runs on the GPU via Vulkan.": "whisper.cppはVulkan経由でGPUを使用します。",
      "whisper.cpp runs on the CPU.": "whisper.cppはCPUを使用します。",
      "Connecting to Decktation...": "Decktationに接続中…",
      "Keyboard helper unavailable. Reload or reinstall Decktation.": "キーボードサービスを利用できません。Decktationを再読み込みするか再インストールしてください。",
      "Downloading transcription model...": "音声認識モデルをダウンロード中…",
      "Cancel download": "ダウンロードをキャンセル",
      "Cancelling model download...": "モデルのダウンロードをキャンセル中…",
      "Model download cancelled.": "モデルのダウンロードをキャンセルしました。",
      "Could not cancel model download.": "モデルのダウンロードをキャンセルできませんでした。",
      "Loading transcription model...": "音声認識モデルを読み込み中…",
      "Decktation is off": "Decktationは無効です",
      "Model not ready": "モデルの準備ができていません",
      "Controller unavailable": "コントローラーを利用できません",
      "Backend unavailable: {error}": "サービスを利用できません: {error}",
      "Recording for 3 seconds...": "3秒間録音中…",
      Recording: Recording$3,
      "Sending in {seconds}s": "{seconds}秒後に送信",
      "\"{text}\" — hold PTT to cancel": "「{text}」— キャンセルするには録音ボタンを長押ししてください",
      "Interface language": "表示言語",
      "Automatic (system)": "自動（Steam）",
      "Only changes the menu language, not the dictation language.": "メニューの言語だけを変更します。音声入力の言語は変わりません。",
      Generic: Generic$3,
      "Base · Fast": "Base · 高速",
      "Small · Balanced": "Small · バランス",
      "Medium · More accurate": "Medium · 高精度",
      "Could not start test recording": "テスト録音を開始できません",
      "Could not transcribe test recording": "テスト録音を認識できません",
      "Could not read test transcription": "テスト結果を読み取れません",
      "Could not update enabled state": "Decktationの有効・無効を変更できません",
      "Could not load Whisper model": "Whisperモデルを読み込めません",
      "Could not remove button": "ボタンを削除できません",
      "Could not update channel setting": "チャンネル設定を変更できません",
      "Could not update recording cue": "録音表示を変更できません",
      "Could not update haptic feedback": "振動設定を変更できません",
      "Could not update diagnostics setting": "診断設定を変更できません",
      "Could not update game": "モードを変更できません",
      "Could not update model size": "モデルを変更できません",
      "Could not update binding": "ボタンの組み合わせを変更できません",
      "Could not update language": "言語を変更できません",
      "L1 Bumper": "L1 (バンパー)",
      "R1 Bumper": "R1 (バンパー)",
      "L2 Trigger": "L2 (トリガー)",
      "R2 Trigger": "R2 (トリガー)",
      "L4 Grip": "L4 (背面ボタン)",
      "R4 Grip": "R4 (背面ボタン)",
      "L5 Grip": "L5 (背面ボタン)",
      "R5 Grip": "R5 (背面ボタン)",
      "Waiting for input": "入力待ち",
      "Status unavailable": "状態を取得できません",
      "Backend status request failed": "サービスの状態を取得できません",
      "Could not update language setting": "音声入力の言語を変更できません",
      Interface: Interface$3,
      Mode: Mode$3,
      "Review transcription": "文字起こしを確認",
      "Transcription sending": "文字起こしの送信",
      "Send immediately": "すぐに送信",
      "Review before sending": "送信前に確認",
      "Send after countdown": "カウントダウン後に送信",
      "Type text as keystrokes": "テキストをキー入力として送信",
      "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.": "Old School RuneScape など、貼り付けを禁止するゲーム向け。低速・米国キーボード配列と ASCII のみ。",
      "Could not update text insertion mode": "テキスト入力方式を変更できませんでした",
      "Keyboard backend": "キーボードバックエンド",
      "Could not update keyboard backend": "キーボードバックエンドを変更できませんでした",
      "Press Enter yourself": "Enterを自分で押す",
      "Type into chat without submitting": "送信せずにチャットへ入力",
      Send: Send$3,
      Cancel: Cancel$3,
      "Type into chat": "チャットへ入力",
      "Review confirmation": "確認操作の状態",
      "After typing, press Enter in the game": "入力後、ゲーム内でEnterを押してください",
      "Open Decktation to retry": "Decktationを開いて再試行してください",
      "Could not approve draft": "下書きを承認できませんでした",
      "Could not cancel draft": "下書きをキャンセルできませんでした",
      "Could not update sending mode": "送信モードを変更できませんでした",
      "Transcription. Use Up and Down to scroll.": "文字起こし。上下ボタンでスクロールします。",
      "Closes this menu before typing into your game. Keep your game in the foreground.": "このメニューを閉じてからゲームに入力します。ゲームを最前面にしてください。",
      "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.": "確認画面は操作するまで表示されます。{binding}を短く押すと送信、長押しでキャンセルします。長い文章はDecktationを開いて確認してください。",
      "“{text}” — open Decktation to review, send or cancel": "“{text}” — Decktationを開いて確認、送信、またはキャンセルしてください",
      "Typing transcription…": "文字起こしを入力中…",
      "Open Decktation to retry typing": "Decktationを開いて入力を再試行してください",
      "Open Decktation to review and send": "Decktationを開いて確認し、送信してください",
      "Open Decktation to review all": "Decktationを開いて全文を確認してください",
      "Close Steam menus and return to your game": "Steamのメニューを閉じてゲームに戻ってください",
      "Open Decktation to confirm sending": "Decktationを開いて送信を確認してください",
      "Update available": "更新があります",
      "Preparing update...": "更新を準備中...",
      "Waiting for Decky confirmation...": "Decky の確認待ち...",
      "Update to {version}": "{version} に更新",
      Updates: Updates$3,
      "Version {version}": "バージョン {version}",
      "Update available: {version}": "更新があります: {version}",
      "Up to date": "最新です",
      "Checking for updates...": "更新を確認中...",
      "Install Decktation-rootless.zip from GitHub Releases to update.": "更新するには、GitHub Releases から Decktation-rootless.zip をインストールしてください。",
      "Check again": "再確認",
      "Check for updates": "更新を確認",
      "Decktation update available": "Decktationの更新が利用可能",
      "Could not check for updates.": "更新を確認できませんでした。",
      "The update could not be verified, so it was not installed.": "更新を検証できなかったため、インストールされませんでした。",
      "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.": "このバージョンではDeckyのプラグインインストーラーを利用できません。DecktationのZIPファイルを使って手動で更新してください。",
      "An update is already being prepared.": "すでに更新を準備しています。",
      "Wait for the transcription model to finish loading.": "文字起こしモデルの読み込みが完了するまでお待ちください。",
      "Finish the current dictation before updating.": "更新する前に現在の音声入力を終了してください。",
      "Binding saved: {binding}": "割り当てを保存しました: {binding}",
      "Binding cancelled. Your previous binding is unchanged.": "変更をキャンセルしました。以前の割り当ては変更されません。",
      "Could not start binding capture": "割り当ての検出を開始できませんでした",
      "Release all buttons to start listening.": "すべてのボタンを離すと検出を開始します。",
      "Hold your new combination together. Release to save.": "新しい組み合わせを押し続け、離して保存します。",
      "Detected:": "検出:",
      "Listening…": "入力待ち…",
      "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.": "1～5個のボタンを使用できます。Steamとクイックアクセスは対象外です。検出は20秒で終了します。",
      "Cancel (touch)": "キャンセル（タッチ）",
      "Change binding": "割り当てを変更",
      "Spoken punctuation": "音声による句読点入力",
      "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.": "英語または自動検出では、comma、period、question markと発音して句読点を入力できます。これらの単語をそのまま入力するにはオフにしてください。",
      "Could not set spoken punctuation": "音声による句読点入力を設定できませんでした",
      "Microphone troubleshooting": "マイクのトラブルシューティング",
      "Microphone guide. Use Up and Down to scroll.": "マイクのガイド。上下でスクロールします。",
      "Start with a dictation test": "まず音声入力をテスト",
      "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.": "Decktationを有効にし、準備完了を待ってメイン画面の音声入力テスト（3秒）を実行してください。はっきり話してください。結果はパネルに表示され、ゲームには入力されません。",
      "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.": "内蔵マイクやヘッドセットが別のアプリで動作するか確認してください。Steamでは正常でも音声入力に失敗する場合は、システムの既定の録音デバイスを確認してください。",
      "If audio crackles, pops, or cuts out": "音が割れる、ノイズが入る、途切れる場合",
      "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.": "Steam Deck LCDの利用者から、Steamの音声処理を無効にすると改善したとの報告があります。これはコミュニティの回避策で、効果は保証されません。Decktationの音声入力への影響は確認されていません。",
      "Open Steam → Power → Switch to Desktop.": "Steam → 電源 → デスクトップに切り替えを開きます。",
      "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.": "Steamのフレンド＆チャット → 歯車 → ボイスを開きます。バージョンによってはSteam → 設定 → ボイスからも開けます。",
      "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.": "音声入力デバイスを選択します。マイクテストを開始して話し、ノイズや言葉の欠落がないか聞いた後、テストを停止します。",
      "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.": "現在の設定を控えてください。詳細設定でノイズキャンセリング、エコーキャンセリング、音量・ゲインの自動調整をオフにしてみてください。",
      "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.": "マイクテストを繰り返します。改善したら、項目を1つずつ有効に戻して、効果のある設定を確認してください。",
      "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.": "ゲーミングモードに戻り、ゲームで試す前にDecktationの3秒間の音声入力テストを繰り返してください。",
      "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.": "改善しなければ元の設定に戻してください。音声処理を無効にすると、背景ノイズやスピーカーのエコーが増え、Steamのボイスチャットに影響する場合があります。",
      "If the problem persists": "問題が解決しない場合",
      "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.": "問題を報告する際は、Deckのモデル（LCDまたはOLED）、SteamOSとSteamクライアントのバージョン、マイクやヘッドセット、ゲーミングモードや再起動後も改善が続くかを記載してください。最新のプラグインログでエラーを確認してください。",
      "Open full guide online": "完全なガイドをオンラインで開く",
      "Microphone help": "マイクのヘルプ",
      "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.": "音声が認識されない、言葉が抜ける、ノイズが入る場合は、こちらのマイクガイドをご覧ください。",
      "Having problems with your microphone?": "マイクに問題がありますか？",
      "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.": "機密情報を除去したエラー、利用回数、性能指標をSentryへ送信します。推論バックエンドや大まかなデバイス・OS情報を含みます。音声と文字起こしは端末内に保持されます。",
      "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.": "command ggと発音すると/gg、command readyで/readyを入力します。英語または自動検出を使用してください。コマンドは送信設定に従います。",
      "Binding timed out. Your previous binding is unchanged.": "時間切れです。以前の割り当ては変更されません。",
      "Controller disconnected. Your previous binding is unchanged.": "コントローラーが切断されました。以前の割り当ては変更されません。",
      "Use at most five buttons.": "ボタンは5個まで使用できます。",
      "Finish recording before changing the binding.": "割り当てを変更する前に録音を終了してください。",
      "Controller listener unavailable.": "コントローラー入力サービスを利用できません。",
      "Binding session ended.": "割り当て設定のセッションが終了しました。",
      "Controller input debugger": "Controller input debugger",
      "Start 30-second capture": "Start 30-second capture",
      "Stop and review": "Stop and review",
      "Report preview": "Report preview",
      "Send this report to Sentry": "Send this report to Sentry",
      "Recording controller input": "コントローラー入力を記録中",
      "seconds remaining": "秒残り",
      "Waiting for controller listener...": "コントローラーリスナーを待機中…",
      "Events captured": "記録したイベント",
      "Controller interfaces": "コントローラーのインターフェース",
      "Host metadata available": "取得できたホストメタデータ",
      "Unavailable values are omitted.": "取得できない値は省略されます。",
      "Full sanitized report (scroll to inspect all fields)": "サニタイズ済みレポート全文（スクロールして確認）",
      "Could not read controller report": "Could not read controller report",
      "Could not start controller debugger": "Could not start controller debugger",
      "Could not stop capture": "Could not stop capture",
      "Could not send controller report": "Could not send controller report",
      capturing: capturing$3,
      complete: complete$3,
      stopped: stopped$3,
      "Starting controller capture...": "コントローラーの記録を開始しています…",
      "Finalizing controller report...": "コントローラーレポートを確定しています…",
      "Controller debugger did not respond. Try a new capture.": "コントローラーデバッガーが応答しません。新しい記録を試してください。",
      "Reconnecting controller capture...": "コントローラーの記録に再接続しています…",
      "Retry controller status": "コントローラーの状態を再取得",
      "Controller report ready for review": "コントローラーレポートを確認できます",
      "Stop and review (touch or mouse)": "停止して確認（タッチまたはマウス）",
      "Invalid controller capture status. Reopen Diagnostics to reconnect.": "記録の状態が無効です。「診断」を開き直して再接続してください。",
      "Controller debugger disconnected.": "コントローラーデバッガーの接続が切れました。",
      Source: Source$3,
      "Last transition": "最後の変化",
      Pressed: Pressed$3,
      Released: Released$3,
      "No buttons held": "押されているボタンなし",
      "No input yet": "まだ入力がありません",
      "Live input unavailable": "リアルタイム入力を利用できません",
      ms: ms$3,
      "Record up to 30 seconds of controller input.": "コントローラー入力を最大30秒間記録します。",
      "Press each paddle, then A. Do not type.": "各背面ボタンを押してからAを押してください。文字は入力しないでください。",
      "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.": "コントローラーでの操作は一時停止します。Steam/クイックアクセスのメニューは開く場合があります。30秒で終了し、タッチやマウスで早めに停止できます。",
      "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.": "システム・ビルド情報、コントローラーのインターフェース、ボタンの状態変化を含みます。文字入力、音声、文字起こし、シリアル番号、入力パスは含みません。",
      "Nothing is sent automatically. Send shares only this report with Sentry.": "自動では送信されません。送信ボタンで、このレポートだけをSentryに共有します。",
      "Capture continues if you close this panel.": "このパネルを閉じても記録は続きます。",
      "Report submitted. Event ID": "レポートを送信しました。イベントID",
      "Text insertion": "テキスト入力",
      "Paste (default)": "貼り付け（既定）",
      "Type (only English keyboard)": "入力（英語キーボードのみ）",
      "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.": "入力には英語（米国）キーボード配列とASCII文字が必要です。それ以外の文字は入力・送信されません。",
      Paste: Paste$3,
      "Edit game profile": "ゲームプロファイルを編集",
      "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.": "チャットコマンドの後にスペースを入れてください（例：\"/p \"）。チャンネルコマンドなしで入力する場合は空欄にします。",
      "New profile": "新しいプロフィール",
      "New profile name": "新しいプロフィール名",
      "Create profile": "プロフィールを作成",
      "Save or discard your changes before creating a profile.": "プロフィールを作成する前に変更を保存または破棄してください。",
      "Delete profile": "プロフィールを削除",
      "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.": "プロフィール「{name}」とすべての設定を削除しますか？未保存の変更も失われます。",
      "Switch to another active profile in Mode before deleting this profile.": "このプロフィールを削除する前に、モードで別のプロフィールを有効にしてください。",
      "Model type": "Model type",
      "Model variant": "Model variant",
      Parakeet: Parakeet$3,
      Whisper: Whisper$3,
      V3: V3$3,
      "Ultra · More accurate": "Ultra · More accurate",
      "Waiting for download data...": "Waiting for download data...",
      "No download data received for {seconds} seconds.": "No download data received for {seconds} seconds.",
      "Receiving download data...": "Receiving download data...",
      "Parakeet runs on the CPU via transcribe.cpp.": "Parakeet runs on the CPU via transcribe.cpp.",
      "Parakeet automatically detects the spoken language.": "Parakeet automatically detects the spoken language.",
      "Controller input (test build)": "コントローラー入力（テスト版）",
      "SDL 3 (experimental)": "SDL 3（実験的）",
      "Legacy (evdev / HID)": "従来方式（evdev / HID）",
      "Could not switch controller input": "コントローラー入力を切り替えられませんでした",
      "Output volume while recording": "録音中の出力音量",
      Unchanged: Unchanged$3,
      Mute: Mute$3,
      "Could not update recording volume": "録音中の音量を更新できませんでした",
      "Exact binding only": "完全一致のボタン組み合わせのみ",
      "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.": "150ミリ秒待機します。別のボタンが押されると異なる組み合わせとみなされ、音声入力は開始されません。",
      "Could not update exact binding": "完全一致のボタン組み合わせ設定を更新できませんでした",
      "Casual chat formatting": "カジュアルなチャット書式",
      "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.": "先頭の文字を小文字にし、自動で付いた末尾のピリオドを削除します。オフにすると、文字起こしの大文字・小文字と句読点を保持します。",
      On: On$3,
      Off: Off$3,
      "Open chat with": "チャットを開くキー",
      "Profile default": "プロファイルの既定値",
      "Ctrl+Enter": "Ctrl+Enter",
      "Shift+Enter": "Shift+Enter",
      "Ctrl+Shift+Enter": "Ctrl+Shift+Enter",
      "None (chat already open)": "なし（チャットは開いています）",
      TinyASR: TinyASR$3,
      Multilingual: Multilingual$3,
      "TinyASR languages": "TinyASR の言語",
      "TinyASR runs locally on the CPU and downloads a model for the selected language.": "TinyASR はローカルの CPU で動作し、選択した言語のモデルをダウンロードします。",
      "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.": "TinyASR は選択した言語のモデルをダウンロードし、パックのない言語では英語を使います。自動検出は話した内容から言語を選び、必要ならそのパックをダウンロードします。"
    };

    var Back$2 = "Zurück";
    var Enable$2 = "Aktivieren";
    var Language$2 = "Diktiersprache";
    var Binding$2 = "Tastenkombination";
    var Result$2 = "Ergebnis";
    var Model$2 = "Modell";
    var Sending$2 = "Senden";
    var Confirm$2 = "Bestätigen";
    var Manual$2 = "Manuell senden";
    var Feedback$2 = "Rückmeldung";
    var Toast$2 = "Benachrichtigung";
    var Overlay$2 = "Bildschirmanzeige";
    var None$2 = "Keine";
    var Diagnostics$2 = "Diagnose";
    var Controller$2 = "Controller";
    var Yes$2 = "Ja";
    var No$2 = "Nein";
    var Backend$2 = "Plugin-Dienst";
    var Ready$2 = "Bereit";
    var Unavailable$2 = "Nicht verfügbar";
    var Loading$2 = "Wird geladen";
    var Share$2 = "Teilen";
    var Permissions$2 = "Berechtigungen";
    var Recording$2 = "Aufnahme";
    var Generic$2 = "Allgemeine Texteingabe";
    var Interface$2 = "Oberfläche";
    var Mode$2 = "Modus";
    var Send$2 = "Senden";
    var Cancel$2 = "Abbrechen";
    var Updates$2 = "Updates";
    var capturing$2 = "capturing";
    var complete$2 = "complete";
    var stopped$2 = "stopped";
    var Source$2 = "Quelle";
    var Pressed$2 = "Gedrückt";
    var Released$2 = "Losgelassen";
    var ms$2 = "ms";
    var Paste$2 = "Einfügen (Standard)";
    var Parakeet$2 = "Parakeet";
    var Whisper$2 = "Whisper";
    var V3$2 = "V3";
    var Unchanged$2 = "Unverändert";
    var Mute$2 = "Stumm";
    var On$2 = "Ein";
    var Off$2 = "Aus";
    var TinyASR$2 = "TinyASR";
    var Multilingual$2 = "Mehrsprachig";
    var de = {
      Back: Back$2,
      Enable: Enable$2,
      "Quick settings": "Schnelleinstellungen",
      Language: Language$2,
      Binding: Binding$2,
      "Edit Bindings": "Tasten bearbeiten",
      "Try it": "Diktat ausprobieren",
      "Recording...": "Aufnahme läuft…",
      "Transcribing...": "Transkription läuft…",
      "Test Dictation (3s)": "Diktat testen (3 s)",
      "Shows a transcription here without sending text to your game.": "Zeigt den erkannten Text hier an, ohne ihn an das Spiel zu senden.",
      Result: Result$2,
      "No speech detected": "Keine Sprache erkannt",
      "Advanced settings": "Erweiterte Einstellungen",
      "Transcription model": "Transkriptionsmodell",
      Model: Model$2,
      "Recording binding": "Aufnahmetasten",
      Sending: Sending$2,
      Confirm: Confirm$2,
      "Delay before send": "Verzögerung vor dem Senden",
      Manual: Manual$2,
      "You press Enter": "Zum Senden die Eingabetaste drücken",
      "Spoken channel language": "Sprache für gesprochene Kanäle",
      "Follow transcription language": "Transkriptionssprache verwenden",
      "Auto Detect matches channel phrases across all supported languages.": "Die automatische Erkennung sucht in allen unterstützten Sprachen nach Kanalphrasen.",
      "Trigger examples: {triggers}": "Beispiele für Auslöser: {triggers}",
      "Remember channel": "Kanal merken",
      "Reuse the last spoken channel": "Zuletzt genannten Kanal wiederverwenden",
      Feedback: Feedback$2,
      "Recording cue": "Aufnahmeanzeige",
      Toast: Toast$2,
      Overlay: Overlay$2,
      None: None$2,
      "Haptic feedback": "Vibration",
      "Cues on the controller when recording starts and stops": "Vibration beim Start und Ende der Aufnahme",
      Diagnostics: Diagnostics$2,
      "Help & permissions": "Hilfe und Berechtigungen",
      "Input and service": "Eingabe und Dienst",
      Controller: Controller$2,
      "Binding supported": "Tastenkombination unterstützt",
      Yes: Yes$2,
      No: No$2,
      "Held buttons": "Gedrückte Tasten",
      "Keyboard helper": "Tastaturdienst",
      Backend: Backend$2,
      Ready: Ready$2,
      Unavailable: Unavailable$2,
      Loading: Loading$2,
      "Diagnostics sharing": "Diagnosedaten teilen",
      Share: Share$2,
      "Optional scrubbed diagnostics sent to Sentry": "Optional bereinigte Diagnosedaten an Sentry senden",
      "How to use": "Bedienung",
      Permissions: Permissions$2,
      "Auto Detect": "Automatisch erkennen",
      "Popular Steam languages": "Häufige Steam-Sprachen",
      "Other languages": "Weitere Sprachen",
      "Add Button": "Taste hinzufügen",
      "Button {number}": "Taste {number}",
      "Remove button {number}": "Taste {number} entfernen",
      "Hold {binding} to record": "Zum Aufnehmen {binding} gedrückt halten",
      "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.": "Zum Aufnehmen {binding} {together}gedrückt halten. Loslassen, um den Text zu erkennen und im aktiven Spiel oder Programm einzugeben. Dieses muss im Vordergrund bleiben.",
      "together ": "gleichzeitig ",
      "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.": "Decktation nutzt Deckys Root-Zugriff, um Controller-Eingaben zu lesen und Tastatureingaben für den diktierten Text zu erzeugen. Der Text wird als Daten an den Tastaturdienst übergeben, niemals als Shell-Befehl.",
      "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.": "Base ist am schnellsten. Small bietet einen Kompromiss zwischen Tempo und Genauigkeit. Medium ist genauer, aber langsamer und wird eventuell bei der ersten Nutzung heruntergeladen.",
      "whisper.cpp runs on the GPU via Vulkan.": "whisper.cpp nutzt die GPU über Vulkan.",
      "whisper.cpp runs on the CPU.": "whisper.cpp nutzt die CPU.",
      "Connecting to Decktation...": "Verbindung mit Decktation wird hergestellt…",
      "Keyboard helper unavailable. Reload or reinstall Decktation.": "Tastaturdienst nicht verfügbar. Decktation neu laden oder neu installieren.",
      "Downloading transcription model...": "Transkriptionsmodell wird heruntergeladen…",
      "Cancel download": "Download abbrechen",
      "Cancelling model download...": "Modelldownload wird abgebrochen…",
      "Model download cancelled.": "Modelldownload abgebrochen.",
      "Could not cancel model download.": "Modelldownload konnte nicht abgebrochen werden.",
      "Loading transcription model...": "Transkriptionsmodell wird geladen…",
      "Decktation is off": "Decktation ist deaktiviert",
      "Model not ready": "Modell ist nicht bereit",
      "Controller unavailable": "Controller nicht verfügbar",
      "Backend unavailable: {error}": "Dienst nicht verfügbar: {error}",
      "Recording for 3 seconds...": "Aufnahme für 3 Sekunden…",
      Recording: Recording$2,
      "Sending in {seconds}s": "Senden in {seconds} s",
      "\"{text}\" — hold PTT to cancel": "„{text}“ — Aufnahmetasten zum Abbrechen gedrückt halten",
      "Interface language": "Sprache der Oberfläche",
      "Automatic (system)": "Automatisch (Steam)",
      "Only changes the menu language, not the dictation language.": "Ändert nur die Menüsprache, nicht die Diktiersprache.",
      Generic: Generic$2,
      "Base · Fast": "Base · Schnell",
      "Small · Balanced": "Small · Ausgewogen",
      "Medium · More accurate": "Medium · Genauer",
      "Could not start test recording": "Testaufnahme konnte nicht gestartet werden",
      "Could not transcribe test recording": "Testaufnahme konnte nicht transkribiert werden",
      "Could not read test transcription": "Testergebnis konnte nicht gelesen werden",
      "Could not update enabled state": "Decktation konnte nicht aktiviert oder deaktiviert werden",
      "Could not load Whisper model": "Whisper-Modell konnte nicht geladen werden",
      "Could not remove button": "Taste konnte nicht entfernt werden",
      "Could not update channel setting": "Kanaleinstellung konnte nicht geändert werden",
      "Could not update recording cue": "Aufnahmeanzeige konnte nicht geändert werden",
      "Could not update haptic feedback": "Vibration konnte nicht geändert werden",
      "Could not update diagnostics setting": "Diagnoseeinstellung konnte nicht geändert werden",
      "Could not update game": "Modus konnte nicht geändert werden",
      "Could not update model size": "Modell konnte nicht geändert werden",
      "Could not update binding": "Tastenkombination konnte nicht geändert werden",
      "Could not update language": "Sprache konnte nicht geändert werden",
      "L1 Bumper": "L1 (Schultertaste)",
      "R1 Bumper": "R1 (Schultertaste)",
      "L2 Trigger": "L2 (Trigger)",
      "R2 Trigger": "R2 (Trigger)",
      "L4 Grip": "L4 (Rücktaste)",
      "R4 Grip": "R4 (Rücktaste)",
      "L5 Grip": "L5 (Rücktaste)",
      "R5 Grip": "R5 (Rücktaste)",
      "Waiting for input": "Warten auf Eingabe",
      "Status unavailable": "Status nicht verfügbar",
      "Backend status request failed": "Dienststatus konnte nicht abgefragt werden",
      "Could not update language setting": "Diktiersprache konnte nicht geändert werden",
      Interface: Interface$2,
      Mode: Mode$2,
      "Review transcription": "Transkription prüfen",
      "Transcription sending": "Transkription senden",
      "Send immediately": "Sofort senden",
      "Review before sending": "Vor dem Senden prüfen",
      "Send after countdown": "Nach Countdown senden",
      "Type text as keystrokes": "Text als Tastenanschläge eingeben",
      "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.": "Für Spiele, die Einfügen blockieren, wie Old School RuneScape. Langsamer; nur US-Tastaturlayout und ASCII.",
      "Could not update text insertion mode": "Texteingabemodus konnte nicht geändert werden",
      "Keyboard backend": "Tastatur-Backend",
      "Could not update keyboard backend": "Tastatur-Backend konnte nicht geändert werden",
      "Press Enter yourself": "Enter selbst drücken",
      "Type into chat without submitting": "In den Chat schreiben, ohne zu senden",
      Send: Send$2,
      Cancel: Cancel$2,
      "Type into chat": "In den Chat schreiben",
      "Review confirmation": "Prüfbestätigung",
      "After typing, press Enter in the game": "Nach der Texteingabe im Spiel Enter drücken",
      "Open Decktation to retry": "Decktation öffnen, um es erneut zu versuchen",
      "Could not approve draft": "Entwurf konnte nicht bestätigt werden",
      "Could not cancel draft": "Entwurf konnte nicht verworfen werden",
      "Could not update sending mode": "Sendemodus konnte nicht geändert werden",
      "Transcription. Use Up and Down to scroll.": "Transkription. Mit Oben und Unten scrollen.",
      "Closes this menu before typing into your game. Keep your game in the foreground.": "Schließt dieses Menü vor der Texteingabe im Spiel. Das Spiel im Vordergrund lassen.",
      "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.": "Die Vorschau bleibt sichtbar, bis du entscheidest. {binding} kurz drücken zum Senden; gedrückt halten zum Abbrechen. Decktation öffnen, um längere Texte zu prüfen.",
      "“{text}” — open Decktation to review, send or cancel": "“{text}” — Decktation öffnen zum Prüfen, Senden oder Abbrechen",
      "Typing transcription…": "Transkription wird eingegeben…",
      "Open Decktation to retry typing": "Decktation öffnen, um die Eingabe erneut zu versuchen",
      "Open Decktation to review and send": "Decktation öffnen zum Prüfen und Senden",
      "Open Decktation to review all": "Decktation öffnen, um alles zu prüfen",
      "Close Steam menus and return to your game": "Steam-Menüs schließen und zum Spiel zurückkehren",
      "Open Decktation to confirm sending": "Decktation öffnen, um das Senden zu bestätigen",
      "Update available": "Update verfügbar",
      "Preparing update...": "Update wird vorbereitet...",
      "Waiting for Decky confirmation...": "Warten auf Decky-Bestätigung...",
      "Update to {version}": "Auf {version} aktualisieren",
      Updates: Updates$2,
      "Version {version}": "Version {version}",
      "Update available: {version}": "Update verfügbar: {version}",
      "Up to date": "Aktuell",
      "Checking for updates...": "Updates werden gesucht...",
      "Install Decktation-rootless.zip from GitHub Releases to update.": "Installiere zum Aktualisieren Decktation-rootless.zip aus den GitHub-Releases.",
      "Check again": "Erneut prüfen",
      "Check for updates": "Nach Updates suchen",
      "Decktation update available": "Decktation-Update verfügbar",
      "Could not check for updates.": "Updates konnten nicht geprüft werden.",
      "The update could not be verified, so it was not installed.": "Das Update konnte nicht überprüft werden und wurde daher nicht installiert.",
      "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.": "Der Plugin-Installer von Decky ist in dieser Version nicht verfügbar. Aktualisiere manuell mit der Decktation-ZIP-Datei.",
      "An update is already being prepared.": "Ein Update wird bereits vorbereitet.",
      "Wait for the transcription model to finish loading.": "Warte, bis das Transkriptionsmodell vollständig geladen ist.",
      "Finish the current dictation before updating.": "Beende das aktuelle Diktat vor dem Update.",
      "Binding saved: {binding}": "Belegung gespeichert: {binding}",
      "Binding cancelled. Your previous binding is unchanged.": "Belegung abgebrochen. Die bisherige Belegung bleibt unverändert.",
      "Could not start binding capture": "Erfassung der Belegung konnte nicht gestartet werden",
      "Release all buttons to start listening.": "Lasse alle Tasten los, um die Erfassung zu starten.",
      "Hold your new combination together. Release to save.": "Halte die neue Tastenkombination gedrückt. Zum Speichern loslassen.",
      "Detected:": "Erkannt:",
      "Listening…": "Warte auf Eingabe…",
      "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.": "Eine bis fünf Tasten. Steam und Schnellzugriff sind ausgeschlossen. Die Erfassung endet nach 20 Sekunden.",
      "Cancel (touch)": "Abbrechen (antippen)",
      "Change binding": "Belegung ändern",
      "Spoken punctuation": "Gesprochene Satzzeichen",
      "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.": "Sage bei Englisch oder automatischer Erkennung comma, period oder question mark, um Satzzeichen einzufügen. Deaktiviere die Option, um diese Wörter wörtlich zu schreiben.",
      "Could not set spoken punctuation": "Gesprochene Satzzeichen konnten nicht eingestellt werden",
      "Microphone troubleshooting": "Mikrofonprobleme beheben",
      "Microphone guide. Use Up and Down to scroll.": "Mikrofonanleitung. Mit Auf und Ab scrollen.",
      "Start with a dictation test": "Mit einem Diktattest beginnen",
      "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.": "Aktiviere Decktation, warte auf Bereit und starte Diktat testen (3 s) auf der Hauptseite. Sprich deutlich. Das Ergebnis bleibt im Menü und wird nicht ins Spiel eingegeben.",
      "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.": "Prüfe, ob das eingebaute Mikrofon oder Headset in einer anderen App funktioniert. Wenn Steam klar klingt, das Diktat aber fehlschlägt, prüfe das Standardaufnahmegerät des Systems.",
      "If audio crackles, pops, or cuts out": "Bei Knistern, Knacken oder Audioaussetzern",
      "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.": "Ein Nutzer eines Steam Deck LCD berichtete von einer Verbesserung nach dem Abschalten der Steam-Sprachverarbeitung. Dies ist ein Community-Tipp ohne Erfolgsgarantie. Die Wirkung auf Decktations Audioeingang ist nicht geklärt.",
      "Open Steam → Power → Switch to Desktop.": "Öffne Steam → Ein/Aus → Zum Desktop wechseln.",
      "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.": "Öffne in Steam Freunde & Chat → Zahnrad → Sprache. Manche Versionen bieten auch Steam → Einstellungen → Spracheingabe.",
      "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.": "Wähle dein Spracheingabegerät. Starte den Mikrofontest, sprich und achte auf Knacken oder fehlende Wörter. Beende dann den Test.",
      "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.": "Notiere die aktuellen Einstellungen. Versuche unter Erweiterte Einstellungen anzeigen, Rauschunterdrückung, Echounterdrückung und automatische Lautstärke-/Verstärkungsregelung abzuschalten.",
      "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.": "Wiederhole den Mikrofontest. Wenn es besser wird, aktiviere die Optionen einzeln wieder, um die hilfreiche Einstellung zu finden.",
      "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.": "Kehre zum Gaming-Modus zurück und wiederhole Decktations dreisekündigen Diktattest, bevor du es im Spiel versuchst.",
      "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.": "Stelle die bisherigen Einstellungen wieder her, wenn dies nicht hilft. Ohne Verarbeitung können Hintergrundgeräusche oder Lautsprecherechos zunehmen und den Steam-Sprachchat beeinträchtigen.",
      "If the problem persists": "Wenn das Problem weiterhin besteht",
      "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.": "Nenne beim Melden des Problems dein Deck-Modell (LCD oder OLED), die SteamOS- und Steam-Client-Versionen, Mikrofon oder Headset und ob die Verbesserung im Gaming-Modus und nach einem Neustart bestehen bleibt. Prüfe das neueste Plugin-Protokoll auf Fehler.",
      "Open full guide online": "Vollständige Anleitung online öffnen",
      "Microphone help": "Mikrofonhilfe",
      "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.": "Stimme nicht erkannt, fehlende Wörter oder knisterndes Audio? Lies hier die Mikrofonanleitung.",
      "Having problems with your microphone?": "Probleme mit dem Mikrofon?",
      "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.": "Sendet um sensible Daten bereinigte Fehler, Nutzungszahlen und Leistungswerte an Sentry, einschließlich Inferenz-Backend und allgemeiner Geräte-/Betriebssystemdaten. Audio und Transkripte bleiben lokal.",
      "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.": "Sage command gg für /gg oder command ready für /ready. Verwende Englisch oder automatische Erkennung. Befehle beachten deine Sendeeinstellungen.",
      "Binding timed out. Your previous binding is unchanged.": "Zeit abgelaufen. Die bisherige Belegung bleibt unverändert.",
      "Controller disconnected. Your previous binding is unchanged.": "Controller getrennt. Die bisherige Belegung bleibt unverändert.",
      "Use at most five buttons.": "Verwende höchstens fünf Tasten.",
      "Finish recording before changing the binding.": "Beende die Aufnahme, bevor du die Belegung änderst.",
      "Controller listener unavailable.": "Controller-Erkennung nicht verfügbar.",
      "Binding session ended.": "Die Belegungssitzung wurde beendet.",
      "Controller input debugger": "Controller input debugger",
      "Start 30-second capture": "Start 30-second capture",
      "Stop and review": "Stop and review",
      "Report preview": "Report preview",
      "Send this report to Sentry": "Send this report to Sentry",
      "Recording controller input": "Controller-Eingaben werden aufgezeichnet",
      "seconds remaining": "Sekunden verbleibend",
      "Waiting for controller listener...": "Warte auf den Controller-Listener…",
      "Events captured": "Erfasste Ereignisse",
      "Controller interfaces": "Controller-Schnittstellen",
      "Host metadata available": "Verfügbare Host-Metadaten",
      "Unavailable values are omitted.": "Nicht verfügbare Werte werden ausgelassen.",
      "Full sanitized report (scroll to inspect all fields)": "Vollständiger bereinigter Bericht (scrollen, um alle Felder zu sehen)",
      "Could not read controller report": "Could not read controller report",
      "Could not start controller debugger": "Could not start controller debugger",
      "Could not stop capture": "Could not stop capture",
      "Could not send controller report": "Could not send controller report",
      capturing: capturing$2,
      complete: complete$2,
      stopped: stopped$2,
      "Starting controller capture...": "Controller-Aufzeichnung wird gestartet…",
      "Finalizing controller report...": "Controller-Bericht wird fertiggestellt…",
      "Controller debugger did not respond. Try a new capture.": "Der Controller-Debugger antwortet nicht. Starte eine neue Aufzeichnung.",
      "Reconnecting controller capture...": "Controller-Aufzeichnung wird wieder verbunden…",
      "Retry controller status": "Controller-Status erneut abrufen",
      "Controller report ready for review": "Controller-Bericht ist zur Prüfung bereit",
      "Stop and review (touch or mouse)": "Stoppen und prüfen (Touch oder Maus)",
      "Invalid controller capture status. Reopen Diagnostics to reconnect.": "Ungültiger Aufzeichnungsstatus. Öffne Diagnose erneut, um die Verbindung wiederherzustellen.",
      "Controller debugger disconnected.": "Controller-Debugger getrennt.",
      Source: Source$2,
      "Last transition": "Letzter Wechsel",
      Pressed: Pressed$2,
      Released: Released$2,
      "No buttons held": "Keine Taste gedrückt",
      "No input yet": "Noch keine Eingabe",
      "Live input unavailable": "Live-Eingabe nicht verfügbar",
      ms: ms$2,
      "Record up to 30 seconds of controller input.": "Bis zu 30 Sekunden Controller-Eingaben aufzeichnen.",
      "Press each paddle, then A. Do not type.": "Drücke jede Rücktaste und dann A. Keinen Text eingeben.",
      "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.": "Controller-Navigation pausiert. Steam/Schnellzugriff können Menüs öffnen. Endet nach 30 Sekunden; per Touch oder Maus früher stoppen.",
      "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.": "Enthält System-/Builddaten, Controller-Schnittstellen und Tastenwechsel. Ohne Texteingaben, Audio, Transkripte, Seriennummern und Eingabepfade.",
      "Nothing is sent automatically. Send shares only this report with Sentry.": "Nichts wird automatisch gesendet. Senden teilt nur diesen Bericht mit Sentry.",
      "Capture continues if you close this panel.": "Die Aufzeichnung läuft weiter, wenn du dieses Panel schließt.",
      "Report submitted. Event ID": "Bericht übermittelt. Ereignis-ID",
      "Text insertion": "Texteingabe",
      "Paste (default)": "Einfügen (Standard)",
      "Type (only English keyboard)": "Tippen (nur englische Tastatur)",
      "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.": "Tippen erfordert eine englische US-Tastaturbelegung und ASCII-Text. Anderer Text wird weder eingegeben noch gesendet.",
      Paste: Paste$2,
      "Edit game profile": "Spielprofil bearbeiten",
      "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.": "Füge nach dem Chatbefehl ein Leerzeichen ein, zum Beispiel \"/p \". Leer lassen, um ohne Kanalbefehl zu schreiben.",
      "New profile": "Neues Profil",
      "New profile name": "Name des neuen Profils",
      "Create profile": "Profil erstellen",
      "Save or discard your changes before creating a profile.": "Speichere oder verwirf deine Änderungen, bevor du ein Profil erstellst.",
      "Delete profile": "Profil löschen",
      "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.": "Profil „{name}“ und alle Einstellungen löschen? Ungespeicherte Änderungen gehen ebenfalls verloren.",
      "Switch to another active profile in Mode before deleting this profile.": "Aktiviere unter Modus ein anderes Profil, bevor du dieses Profil löschst.",
      "Model type": "Modelltyp",
      "Model variant": "Modellvariante",
      Parakeet: Parakeet$2,
      Whisper: Whisper$2,
      V3: V3$2,
      "Ultra · More accurate": "Ultra · Genauer",
      "Waiting for download data...": "Waiting for download data...",
      "No download data received for {seconds} seconds.": "No download data received for {seconds} seconds.",
      "Receiving download data...": "Receiving download data...",
      "Parakeet runs on the CPU via transcribe.cpp.": "Parakeet runs on the CPU via transcribe.cpp.",
      "Parakeet automatically detects the spoken language.": "Parakeet automatically detects the spoken language.",
      "Controller input (test build)": "Controller-Eingabe (Testversion)",
      "SDL 3 (experimental)": "SDL 3 (experimentell)",
      "Legacy (evdev / HID)": "Bisherige Eingabe (evdev / HID)",
      "Could not switch controller input": "Controller-Eingabe konnte nicht gewechselt werden",
      "Output volume while recording": "Ausgabelautstärke während der Aufnahme",
      Unchanged: Unchanged$2,
      Mute: Mute$2,
      "Could not update recording volume": "Aufnahmelautstärke konnte nicht aktualisiert werden",
      "Exact binding only": "Nur exakte Tastenkombination",
      "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.": "Wartet 150 ms. Wird eine weitere Taste gedrückt, gilt dies als andere Tastenkombination und das Diktat startet nicht.",
      "Could not update exact binding": "Die exakte Tastenkombination konnte nicht aktualisiert werden",
      "Casual chat formatting": "Lockere Chatformatierung",
      "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.": "Schreibt den ersten Buchstaben klein und entfernt automatische Schlusspunkte. Ausschalten, um Großschreibung und Zeichensetzung der Transkription beizubehalten.",
      On: On$2,
      Off: Off$2,
      "Open chat with": "Chat öffnen mit",
      "Profile default": "Profilstandard",
      "Ctrl+Enter": "Strg+Enter",
      "Shift+Enter": "Umschalt+Enter",
      "Ctrl+Shift+Enter": "Strg+Umschalt+Enter",
      "None (chat already open)": "Keine (Chat bereits geöffnet)",
      TinyASR: TinyASR$2,
      Multilingual: Multilingual$2,
      "TinyASR languages": "TinyASR-Sprachen",
      "TinyASR runs locally on the CPU and downloads a model for the selected language.": "TinyASR läuft lokal auf der CPU und lädt ein Modell für die ausgewählte Sprache herunter.",
      "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.": "TinyASR lädt das Modell der ausgewählten Sprache und nutzt Englisch für Sprachen ohne Paket. Die automatische Erkennung wählt die Sprache nach dem Gesprochenen und lädt ihr Paket bei Bedarf."
    };

    var Back$1 = "Retour";
    var Enable$1 = "Activer";
    var Language$1 = "Langue de dictée";
    var Binding$1 = "Combinaison";
    var Result$1 = "Résultat";
    var Model$1 = "Modèle";
    var Sending$1 = "Envoi";
    var Confirm$1 = "Confirmer";
    var Manual$1 = "Envoi manuel";
    var Feedback$1 = "Indicateurs";
    var Toast$1 = "Notification";
    var Overlay$1 = "Indicateur à l’écran";
    var None$1 = "Aucun";
    var Diagnostics$1 = "Diagnostic";
    var Controller$1 = "Manette";
    var Yes$1 = "Oui";
    var No$1 = "Non";
    var Backend$1 = "Service du plugin";
    var Ready$1 = "Prêt";
    var Unavailable$1 = "Indisponible";
    var Loading$1 = "Chargement";
    var Share$1 = "Partager";
    var Permissions$1 = "Autorisations";
    var Recording$1 = "Enregistrement";
    var Generic$1 = "Saisie générale";
    var Interface$1 = "Interface";
    var Mode$1 = "Mode";
    var Send$1 = "Envoyer";
    var Cancel$1 = "Annuler";
    var Updates$1 = "Mises à jour";
    var capturing$1 = "capturing";
    var complete$1 = "complete";
    var stopped$1 = "stopped";
    var Source$1 = "Source";
    var Pressed$1 = "Appuyé";
    var Released$1 = "Relâché";
    var ms$1 = "ms";
    var Paste$1 = "Coller (par défaut)";
    var Parakeet$1 = "Parakeet";
    var Whisper$1 = "Whisper";
    var V3$1 = "V3";
    var Unchanged$1 = "Inchangé";
    var Mute$1 = "Couper le son";
    var On$1 = "Activé";
    var Off$1 = "Désactivé";
    var TinyASR$1 = "TinyASR";
    var Multilingual$1 = "Multilingue";
    var fr = {
      Back: Back$1,
      Enable: Enable$1,
      "Quick settings": "Réglages rapides",
      Language: Language$1,
      Binding: Binding$1,
      "Edit Bindings": "Modifier les boutons",
      "Try it": "Essayer la dictée",
      "Recording...": "Enregistrement…",
      "Transcribing...": "Transcription…",
      "Test Dictation (3s)": "Tester la dictée (3 s)",
      "Shows a transcription here without sending text to your game.": "Affiche la transcription ici sans envoyer de texte au jeu.",
      Result: Result$1,
      "No speech detected": "Aucune parole détectée",
      "Advanced settings": "Réglages avancés",
      "Transcription model": "Modèle de transcription",
      Model: Model$1,
      "Recording binding": "Boutons d’enregistrement",
      Sending: Sending$1,
      Confirm: Confirm$1,
      "Delay before send": "Délai avant l’envoi",
      Manual: Manual$1,
      "You press Enter": "Appuyez sur Entrée pour envoyer",
      "Spoken channel language": "Langue des canaux parlés",
      "Follow transcription language": "Suivre la langue de transcription",
      "Auto Detect matches channel phrases across all supported languages.": "La détection automatique recherche les phrases de canal dans toutes les langues prises en charge.",
      "Trigger examples: {triggers}": "Exemples de déclencheurs : {triggers}",
      "Remember channel": "Mémoriser le canal",
      "Reuse the last spoken channel": "Réutiliser le dernier canal indiqué",
      Feedback: Feedback$1,
      "Recording cue": "Indicateur d’enregistrement",
      Toast: Toast$1,
      Overlay: Overlay$1,
      None: None$1,
      "Haptic feedback": "Vibrations",
      "Cues on the controller when recording starts and stops": "Vibrations au début et à la fin de l’enregistrement",
      Diagnostics: Diagnostics$1,
      "Help & permissions": "Aide et autorisations",
      "Input and service": "Entrée et service",
      Controller: Controller$1,
      "Binding supported": "Combinaison compatible",
      Yes: Yes$1,
      No: No$1,
      "Held buttons": "Boutons maintenus",
      "Keyboard helper": "Service de saisie",
      Backend: Backend$1,
      Ready: Ready$1,
      Unavailable: Unavailable$1,
      Loading: Loading$1,
      "Diagnostics sharing": "Partage du diagnostic",
      Share: Share$1,
      "Optional scrubbed diagnostics sent to Sentry": "Envoi facultatif de données de diagnostic filtrées à Sentry",
      "How to use": "Utilisation",
      Permissions: Permissions$1,
      "Auto Detect": "Détection automatique",
      "Popular Steam languages": "Langues courantes sur Steam",
      "Other languages": "Autres langues",
      "Add Button": "Ajouter un bouton",
      "Button {number}": "Bouton {number}",
      "Remove button {number}": "Supprimer le bouton {number}",
      "Hold {binding} to record": "Maintenez {binding} pour enregistrer",
      "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.": "Maintenez {binding} {together}pour enregistrer. Relâchez pour transcrire et saisir le texte dans le jeu ou l’application au premier plan.",
      "together ": "simultanément ",
      "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.": "Decktation utilise l’accès root de Decky pour lire les boutons de la manette et générer les frappes du texte dicté. La transcription est transmise comme du texte, jamais comme une commande shell.",
      "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.": "Base est le plus rapide. Small équilibre vitesse et précision. Medium est plus précis, mais plus lent et peut être téléchargé à la première utilisation.",
      "whisper.cpp runs on the GPU via Vulkan.": "whisper.cpp utilise le GPU via Vulkan.",
      "whisper.cpp runs on the CPU.": "whisper.cpp utilise le CPU.",
      "Connecting to Decktation...": "Connexion à Decktation…",
      "Keyboard helper unavailable. Reload or reinstall Decktation.": "Service de saisie indisponible. Rechargez ou réinstallez Decktation.",
      "Downloading transcription model...": "Téléchargement du modèle de transcription…",
      "Cancel download": "Annuler le téléchargement",
      "Cancelling model download...": "Annulation du téléchargement du modèle…",
      "Model download cancelled.": "Téléchargement du modèle annulé.",
      "Could not cancel model download.": "Impossible d’annuler le téléchargement du modèle.",
      "Loading transcription model...": "Chargement du modèle de transcription…",
      "Decktation is off": "Decktation est désactivé",
      "Model not ready": "Modèle non prêt",
      "Controller unavailable": "Manette indisponible",
      "Backend unavailable: {error}": "Service indisponible : {error}",
      "Recording for 3 seconds...": "Enregistrement pendant 3 secondes…",
      Recording: Recording$1,
      "Sending in {seconds}s": "Envoi dans {seconds} s",
      "\"{text}\" — hold PTT to cancel": "« {text} » — maintenez les boutons de dictée pour annuler",
      "Interface language": "Langue de l’interface",
      "Automatic (system)": "Automatique (Steam)",
      "Only changes the menu language, not the dictation language.": "Modifie uniquement la langue des menus, pas celle de la dictée.",
      Generic: Generic$1,
      "Base · Fast": "Base · Rapide",
      "Small · Balanced": "Small · Équilibré",
      "Medium · More accurate": "Medium · Plus précis",
      "Could not start test recording": "Impossible de démarrer le test",
      "Could not transcribe test recording": "Impossible de transcrire le test",
      "Could not read test transcription": "Impossible de lire le résultat du test",
      "Could not update enabled state": "Impossible d’activer ou de désactiver Decktation",
      "Could not load Whisper model": "Impossible de charger le modèle Whisper",
      "Could not remove button": "Impossible de supprimer le bouton",
      "Could not update channel setting": "Impossible de modifier le canal",
      "Could not update recording cue": "Impossible de modifier l’indicateur d’enregistrement",
      "Could not update haptic feedback": "Impossible de modifier les vibrations",
      "Could not update diagnostics setting": "Impossible de modifier le partage du diagnostic",
      "Could not update game": "Impossible de changer de mode",
      "Could not update model size": "Impossible de changer de modèle",
      "Could not update binding": "Impossible de modifier les boutons",
      "Could not update language": "Impossible de modifier la langue",
      "L1 Bumper": "L1 (bouton supérieur)",
      "R1 Bumper": "R1 (bouton supérieur)",
      "L2 Trigger": "L2 (gâchette)",
      "R2 Trigger": "R2 (gâchette)",
      "L4 Grip": "L4 (bouton arrière)",
      "R4 Grip": "R4 (bouton arrière)",
      "L5 Grip": "L5 (bouton arrière)",
      "R5 Grip": "R5 (bouton arrière)",
      "Waiting for input": "En attente d’une entrée",
      "Status unavailable": "État indisponible",
      "Backend status request failed": "Impossible de lire l’état du service",
      "Could not update language setting": "Impossible de modifier la langue de dictée",
      Interface: Interface$1,
      Mode: Mode$1,
      "Review transcription": "Relire la transcription",
      "Transcription sending": "Envoi de la transcription",
      "Send immediately": "Envoyer immédiatement",
      "Review before sending": "Relire avant d’envoyer",
      "Send after countdown": "Envoyer après le compte à rebours",
      "Type text as keystrokes": "Saisir le texte touche par touche",
      "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.": "Pour les jeux qui bloquent le collage, comme Old School RuneScape. Plus lent ; clavier américain et ASCII uniquement.",
      "Could not update text insertion mode": "Impossible de modifier le mode de saisie du texte",
      "Keyboard backend": "Moteur de saisie clavier",
      "Could not update keyboard backend": "Impossible de changer le moteur de saisie clavier",
      "Press Enter yourself": "Appuyer sur Entrée soi-même",
      "Type into chat without submitting": "Écrire dans le chat sans envoyer",
      Send: Send$1,
      Cancel: Cancel$1,
      "Type into chat": "Écrire dans le chat",
      "Review confirmation": "Confirmation de la relecture",
      "After typing, press Enter in the game": "Après la saisie, appuyez sur Entrée dans le jeu",
      "Open Decktation to retry": "Ouvrez Decktation pour réessayer",
      "Could not approve draft": "Impossible de valider le brouillon",
      "Could not cancel draft": "Impossible d’annuler le brouillon",
      "Could not update sending mode": "Impossible de modifier le mode d’envoi",
      "Transcription. Use Up and Down to scroll.": "Transcription. Utilisez Haut et Bas pour faire défiler.",
      "Closes this menu before typing into your game. Keep your game in the foreground.": "Ferme ce menu avant de saisir dans le jeu. Gardez le jeu au premier plan.",
      "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.": "La transcription reste visible jusqu’à votre décision. Appuyez sur {binding} pour envoyer ; maintenez pour annuler. Ouvrez Decktation pour relire les textes longs.",
      "“{text}” — open Decktation to review, send or cancel": "“{text}” — ouvrez Decktation pour relire, envoyer ou annuler",
      "Typing transcription…": "Saisie de la transcription…",
      "Open Decktation to retry typing": "Ouvrez Decktation pour réessayer la saisie",
      "Open Decktation to review and send": "Ouvrez Decktation pour relire et envoyer",
      "Open Decktation to review all": "Ouvrez Decktation pour tout relire",
      "Close Steam menus and return to your game": "Fermez les menus Steam et revenez au jeu",
      "Open Decktation to confirm sending": "Ouvrez Decktation pour confirmer l’envoi",
      "Update available": "Mise à jour disponible",
      "Preparing update...": "Préparation de la mise à jour...",
      "Waiting for Decky confirmation...": "En attente de confirmation Decky...",
      "Update to {version}": "Mettre à jour vers {version}",
      Updates: Updates$1,
      "Version {version}": "Version {version}",
      "Update available: {version}": "Mise à jour disponible : {version}",
      "Up to date": "À jour",
      "Checking for updates...": "Recherche de mises à jour...",
      "Install Decktation-rootless.zip from GitHub Releases to update.": "Pour mettre à jour, installez Decktation-rootless.zip depuis les versions publiées sur GitHub.",
      "Check again": "Vérifier à nouveau",
      "Check for updates": "Rechercher des mises à jour",
      "Decktation update available": "Mise à jour de Decktation disponible",
      "Could not check for updates.": "Impossible de rechercher des mises à jour.",
      "The update could not be verified, so it was not installed.": "La mise à jour n’a pas pu être vérifiée et n’a donc pas été installée.",
      "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.": "L’installateur de plugins de Decky n’est pas disponible dans cette version. Effectuez une mise à jour manuelle avec le fichier ZIP de Decktation.",
      "An update is already being prepared.": "Une mise à jour est déjà en cours de préparation.",
      "Wait for the transcription model to finish loading.": "Attendez la fin du chargement du modèle de transcription.",
      "Finish the current dictation before updating.": "Terminez la dictée en cours avant de mettre à jour.",
      "Binding saved: {binding}": "Raccourci enregistré : {binding}",
      "Binding cancelled. Your previous binding is unchanged.": "Modification annulée. Le raccourci précédent est conservé.",
      "Could not start binding capture": "Impossible de démarrer la capture du raccourci",
      "Release all buttons to start listening.": "Relâchez tous les boutons pour commencer la capture.",
      "Hold your new combination together. Release to save.": "Maintenez la nouvelle combinaison. Relâchez pour enregistrer.",
      "Detected:": "Détecté :",
      "Listening…": "En attente…",
      "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.": "Un à cinq boutons. Steam et Accès rapide sont exclus. La capture expire après 20 secondes.",
      "Cancel (touch)": "Annuler (toucher)",
      "Change binding": "Modifier le raccourci",
      "Spoken punctuation": "Ponctuation dictée",
      "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.": "En anglais ou en détection automatique, dites comma, period ou question mark pour insérer la ponctuation. Désactivez cette option pour écrire ces mots littéralement.",
      "Could not set spoken punctuation": "Impossible de configurer la ponctuation dictée",
      "Microphone troubleshooting": "Dépannage du microphone",
      "Microphone guide. Use Up and Down to scroll.": "Guide du microphone. Utilisez Haut et Bas pour faire défiler.",
      "Start with a dictation test": "Commencez par un test de dictée",
      "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.": "Activez Decktation, attendez Prêt, puis lancez Tester la dictée (3 s) sur la page principale. Parlez clairement. Le résultat reste dans le panneau et n’est pas saisi dans le jeu.",
      "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.": "Vérifiez que le microphone intégré ou le casque fonctionne dans une autre application. Si le son est clair dans Steam mais que la dictée échoue, vérifiez le périphérique d’enregistrement par défaut du système.",
      "If audio crackles, pops, or cuts out": "Si le son grésille, craque ou se coupe",
      "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.": "Un utilisateur de Steam Deck LCD a constaté une amélioration après avoir désactivé le traitement vocal de Steam. Cette astuce communautaire n’est pas une solution garantie. Son effet sur l’entrée audio de Decktation n’a pas été établi.",
      "Open Steam → Power → Switch to Desktop.": "Ouvrez Steam → Marche/arrêt → Basculer vers le bureau.",
      "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.": "Dans Steam, ouvrez Amis et chat → engrenage → Voix. Certaines versions proposent aussi Steam → Paramètres → Voix.",
      "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.": "Sélectionnez votre périphérique d’entrée vocale. Lancez le test du microphone, parlez et écoutez les grésillements ou les mots manquants, puis arrêtez le test.",
      "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.": "Notez vos réglages actuels. Dans les paramètres avancés, essayez de désactiver la réduction du bruit, l’annulation de l’écho et le contrôle automatique du volume ou du gain.",
      "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.": "Répétez le test du microphone. Si le résultat s’améliore, réactivez les options une par une pour identifier le réglage utile.",
      "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.": "Revenez au mode Jeu et répétez le test de dictée de trois secondes de Decktation avant de l’essayer dans un jeu.",
      "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.": "Rétablissez les réglages précédents si cela n’aide pas. Désactiver le traitement peut augmenter le bruit de fond ou l’écho des haut-parleurs et affecter le chat vocal Steam.",
      "If the problem persists": "Si le problème persiste",
      "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.": "Dans votre signalement, précisez le modèle de Deck (LCD ou OLED), les versions de SteamOS et du client Steam, le microphone ou le casque, et si l’amélioration persiste en mode Jeu et après un redémarrage. Consultez les erreurs du dernier journal du plugin.",
      "Open full guide online": "Ouvrir le guide complet en ligne",
      "Microphone help": "Aide du microphone",
      "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.": "Voix non reconnue, mots manquants ou grésillements ? Consultez le guide du microphone ici.",
      "Having problems with your microphone?": "Des problèmes avec le microphone ?",
      "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.": "Envoie à Sentry des erreurs expurgées des données sensibles, des compteurs d’utilisation et des mesures de performances, dont le moteur d’inférence et des informations générales sur l’appareil et le système. L’audio et les transcriptions restent en local.",
      "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.": "Dites command gg pour saisir /gg, ou command ready pour /ready. Utilisez l’anglais ou la détection automatique. Les commandes respectent vos paramètres d’envoi.",
      "Binding timed out. Your previous binding is unchanged.": "Délai expiré. Le raccourci précédent est conservé.",
      "Controller disconnected. Your previous binding is unchanged.": "Manette déconnectée. Le raccourci précédent est conservé.",
      "Use at most five buttons.": "Utilisez cinq boutons au maximum.",
      "Finish recording before changing the binding.": "Terminez l’enregistrement avant de modifier le raccourci.",
      "Controller listener unavailable.": "Le service de détection des manettes est indisponible.",
      "Binding session ended.": "La session de configuration du raccourci est terminée.",
      "Controller input debugger": "Controller input debugger",
      "Start 30-second capture": "Start 30-second capture",
      "Stop and review": "Stop and review",
      "Report preview": "Report preview",
      "Send this report to Sentry": "Send this report to Sentry",
      "Recording controller input": "Enregistrement des entrées de la manette",
      "seconds remaining": "secondes restantes",
      "Waiting for controller listener...": "En attente du détecteur de manette…",
      "Events captured": "Événements capturés",
      "Controller interfaces": "Interfaces de manette",
      "Host metadata available": "Métadonnées système disponibles",
      "Unavailable values are omitted.": "Les valeurs indisponibles sont omises.",
      "Full sanitized report (scroll to inspect all fields)": "Rapport assaini complet (faites défiler pour voir tous les champs)",
      "Could not read controller report": "Could not read controller report",
      "Could not start controller debugger": "Could not start controller debugger",
      "Could not stop capture": "Could not stop capture",
      "Could not send controller report": "Could not send controller report",
      capturing: capturing$1,
      complete: complete$1,
      stopped: stopped$1,
      "Starting controller capture...": "Démarrage de la capture de la manette…",
      "Finalizing controller report...": "Finalisation du rapport de la manette…",
      "Controller debugger did not respond. Try a new capture.": "Le débogueur de manette ne répond pas. Essayez une nouvelle capture.",
      "Reconnecting controller capture...": "Reconnexion de la capture de manette…",
      "Retry controller status": "Réessayer le statut de la manette",
      "Controller report ready for review": "Rapport de manette prêt à consulter",
      "Stop and review (touch or mouse)": "Arrêter et consulter (tactile ou souris)",
      "Invalid controller capture status. Reopen Diagnostics to reconnect.": "Statut de capture invalide. Rouvrez Diagnostics pour vous reconnecter.",
      "Controller debugger disconnected.": "Débogueur de manette déconnecté.",
      Source: Source$1,
      "Last transition": "Dernier changement",
      Pressed: Pressed$1,
      Released: Released$1,
      "No buttons held": "Aucun bouton maintenu",
      "No input yet": "Aucune entrée pour le moment",
      "Live input unavailable": "Entrée en direct indisponible",
      ms: ms$1,
      "Record up to 30 seconds of controller input.": "Enregistrez jusqu’à 30 secondes d’entrées de la manette.",
      "Press each paddle, then A. Do not type.": "Appuyez sur chaque palette, puis sur A. Ne saisissez pas de texte.",
      "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.": "La navigation à la manette est suspendue. Steam/Accès rapide peuvent ouvrir des menus. Fin après 30 secondes ; utilisez le tactile ou la souris pour arrêter avant.",
      "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.": "Inclut les détails du système et de sa version, les interfaces de la manette et les changements des boutons. Exclut la saisie, l’audio, les transcriptions, les numéros de série et les chemins d’entrée.",
      "Nothing is sent automatically. Send shares only this report with Sentry.": "Rien n’est envoyé automatiquement. Envoyer partage uniquement ce rapport avec Sentry.",
      "Capture continues if you close this panel.": "L’enregistrement continue si vous fermez ce panneau.",
      "Report submitted. Event ID": "Rapport envoyé. ID de l’événement",
      "Text insertion": "Saisie du texte",
      "Paste (default)": "Coller (par défaut)",
      "Type (only English keyboard)": "Saisir (clavier anglais uniquement)",
      "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.": "La saisie nécessite un clavier anglais (US) et du texte ASCII. Les autres caractères ne sont ni saisis ni envoyés.",
      Paste: Paste$1,
      "Edit game profile": "Modifier le profil du jeu",
      "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.": "Ajoutez un espace après la commande de discussion, par exemple \"/p \". Laissez vide pour écrire sans commande de canal.",
      "New profile": "Nouveau profil",
      "New profile name": "Nom du nouveau profil",
      "Create profile": "Créer un profil",
      "Save or discard your changes before creating a profile.": "Enregistrez ou abandonnez vos modifications avant de créer un profil.",
      "Delete profile": "Supprimer le profil",
      "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.": "Supprimer le profil « {name} » et tous ses paramètres ? Les modifications non enregistrées seront également perdues.",
      "Switch to another active profile in Mode before deleting this profile.": "Activez un autre profil dans Mode avant de supprimer ce profil.",
      "Model type": "Type de modèle",
      "Model variant": "Variante du modèle",
      Parakeet: Parakeet$1,
      Whisper: Whisper$1,
      V3: V3$1,
      "Ultra · More accurate": "Ultra · Plus précis",
      "Waiting for download data...": "Waiting for download data...",
      "No download data received for {seconds} seconds.": "No download data received for {seconds} seconds.",
      "Receiving download data...": "Receiving download data...",
      "Parakeet runs on the CPU via transcribe.cpp.": "Parakeet runs on the CPU via transcribe.cpp.",
      "Parakeet automatically detects the spoken language.": "Parakeet automatically detects the spoken language.",
      "Controller input (test build)": "Entrée manette (version de test)",
      "SDL 3 (experimental)": "SDL 3 (expérimental)",
      "Legacy (evdev / HID)": "Ancien système (evdev / HID)",
      "Could not switch controller input": "Impossible de changer l’entrée manette",
      "Output volume while recording": "Volume de sortie pendant l’enregistrement",
      Unchanged: Unchanged$1,
      Mute: Mute$1,
      "Could not update recording volume": "Impossible de modifier le volume pendant l’enregistrement",
      "Exact binding only": "Combinaison exacte uniquement",
      "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.": "Attend 150 ms. Si un autre bouton est enfoncé, la combinaison est différente et la dictée ne démarre pas.",
      "Could not update exact binding": "Impossible de modifier la combinaison exacte",
      "Casual chat formatting": "Mise en forme du chat informel",
      "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.": "Met la première lettre en minuscule et supprime les points finaux automatiques. Désactivez pour conserver les majuscules et la ponctuation de la transcription.",
      On: On$1,
      Off: Off$1,
      "Open chat with": "Ouvrir le chat avec",
      "Profile default": "Valeur par défaut du profil",
      "Ctrl+Enter": "Ctrl+Entrée",
      "Shift+Enter": "Maj+Entrée",
      "Ctrl+Shift+Enter": "Ctrl+Maj+Entrée",
      "None (chat already open)": "Aucune (chat déjà ouvert)",
      TinyASR: TinyASR$1,
      Multilingual: Multilingual$1,
      "TinyASR languages": "Langues TinyASR",
      "TinyASR runs locally on the CPU and downloads a model for the selected language.": "TinyASR fonctionne localement sur le processeur et télécharge un modèle pour la langue sélectionnée.",
      "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.": "TinyASR télécharge le modèle de la langue sélectionnée et utilise l'anglais pour les langues sans pack. La détection automatique choisit la langue d'après ce que vous dites et télécharge son pack si besoin."
    };

    var Back = "返回";
    var Enable = "启用";
    var Language = "听写语言";
    var Binding = "按键组合";
    var Result = "结果";
    var Model = "模型";
    var Sending = "发送";
    var Confirm = "发送前确认";
    var Manual = "手动发送";
    var Feedback = "提示";
    var Toast = "通知消息";
    var Overlay = "屏幕指示器";
    var None = "无";
    var Diagnostics = "诊断";
    var Controller = "控制器";
    var Yes = "是";
    var No = "否";
    var Backend = "插件服务";
    var Ready = "就绪";
    var Unavailable = "不可用";
    var Loading = "正在加载";
    var Share = "分享";
    var Permissions = "权限";
    var Recording = "录音";
    var Generic = "通用文本输入";
    var Interface = "界面";
    var Mode = "模式";
    var Send = "发送";
    var Cancel = "取消";
    var Updates = "更新";
    var capturing = "capturing";
    var complete = "complete";
    var stopped = "stopped";
    var Source = "输入来源";
    var Pressed = "按下";
    var Released = "松开";
    var ms = "毫秒";
    var Paste = "粘贴（默认）";
    var Parakeet = "Parakeet";
    var Whisper = "Whisper";
    var V3 = "V3";
    var Unchanged = "保持不变";
    var Mute = "静音";
    var On = "开启";
    var Off = "关闭";
    var TinyASR = "TinyASR";
    var Multilingual = "多语言";
    var zh = {
      Back: Back,
      Enable: Enable,
      "Quick settings": "快捷设置",
      Language: Language,
      Binding: Binding,
      "Edit Bindings": "编辑按键",
      "Try it": "试用听写",
      "Recording...": "正在录音…",
      "Transcribing...": "正在识别…",
      "Test Dictation (3s)": "测试听写（3 秒）",
      "Shows a transcription here without sending text to your game.": "在此显示识别结果，不会向游戏发送文本。",
      Result: Result,
      "No speech detected": "未检测到语音",
      "Advanced settings": "高级设置",
      "Transcription model": "语音识别模型",
      Model: Model,
      "Recording binding": "录音按键",
      Sending: Sending,
      Confirm: Confirm,
      "Delay before send": "发送前等待",
      Manual: Manual,
      "You press Enter": "按 Enter 键发送",
      "Spoken channel language": "语音频道指令语言",
      "Follow transcription language": "跟随转写语言",
      "Auto Detect matches channel phrases across all supported languages.": "自动检测会在所有支持的语言中匹配频道短语。",
      "Trigger examples: {triggers}": "触发词示例：{triggers}",
      "Remember channel": "记住频道",
      "Reuse the last spoken channel": "使用上次指定的频道",
      Feedback: Feedback,
      "Recording cue": "录音提示",
      Toast: Toast,
      Overlay: Overlay,
      None: None,
      "Haptic feedback": "振动反馈",
      "Cues on the controller when recording starts and stops": "录音开始和结束时让控制器振动",
      Diagnostics: Diagnostics,
      "Help & permissions": "帮助与权限",
      "Input and service": "输入与服务",
      Controller: Controller,
      "Binding supported": "支持此按键组合",
      Yes: Yes,
      No: No,
      "Held buttons": "按住的按钮",
      "Keyboard helper": "键盘服务",
      Backend: Backend,
      Ready: Ready,
      Unavailable: Unavailable,
      Loading: Loading,
      "Diagnostics sharing": "分享诊断信息",
      Share: Share,
      "Optional scrubbed diagnostics sent to Sentry": "可选择将过滤后的诊断数据发送至 Sentry",
      "How to use": "使用方法",
      Permissions: Permissions,
      "Auto Detect": "自动检测",
      "Popular Steam languages": "Steam 常用语言",
      "Other languages": "其他语言",
      "Add Button": "添加按键",
      "Button {number}": "按键 {number}",
      "Remove button {number}": "删除按键 {number}",
      "Hold {binding} to record": "按住 {binding} 录音",
      "Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.": "{together}按住 {binding} 录音。松开后，识别结果会输入到当前游戏或应用中。请保持该窗口在前台。",
      "together ": "同时",
      "Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command.": "Decktation 使用 Decky 的 root 权限读取控制器按键，并为听写文本生成键盘输入事件。文本作为数据传给键盘服务，绝不会作为 shell 命令执行。",
      "Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.": "Base 速度最快。Small 兼顾速度与准确度。Medium 更准确，但速度较慢，首次使用时可能需要下载。",
      "whisper.cpp runs on the GPU via Vulkan.": "whisper.cpp 通过 Vulkan 使用 GPU。",
      "whisper.cpp runs on the CPU.": "whisper.cpp 使用 CPU。",
      "Connecting to Decktation...": "正在连接 Decktation…",
      "Keyboard helper unavailable. Reload or reinstall Decktation.": "键盘服务不可用。请重新加载或重新安装 Decktation。",
      "Downloading transcription model...": "正在下载语音识别模型…",
      "Cancel download": "取消下载",
      "Cancelling model download...": "正在取消模型下载…",
      "Model download cancelled.": "模型下载已取消。",
      "Could not cancel model download.": "无法取消模型下载。",
      "Loading transcription model...": "正在加载语音识别模型…",
      "Decktation is off": "Decktation 已关闭",
      "Model not ready": "模型尚未就绪",
      "Controller unavailable": "控制器不可用",
      "Backend unavailable: {error}": "服务不可用：{error}",
      "Recording for 3 seconds...": "正在录音，持续 3 秒…",
      Recording: Recording,
      "Sending in {seconds}s": "{seconds} 秒后发送",
      "\"{text}\" — hold PTT to cancel": "“{text}” — 按住录音按键取消",
      "Interface language": "界面语言",
      "Automatic (system)": "自动（Steam）",
      "Only changes the menu language, not the dictation language.": "仅更改菜单语言，不会更改听写语言。",
      Generic: Generic,
      "Base · Fast": "Base · 快速",
      "Small · Balanced": "Small · 均衡",
      "Medium · More accurate": "Medium · 更准确",
      "Could not start test recording": "无法开始测试录音",
      "Could not transcribe test recording": "无法识别测试录音",
      "Could not read test transcription": "无法读取测试结果",
      "Could not update enabled state": "无法更改 Decktation 的启用状态",
      "Could not load Whisper model": "无法加载 Whisper 模型",
      "Could not remove button": "无法删除按键",
      "Could not update channel setting": "无法更改频道设置",
      "Could not update recording cue": "无法更改录音提示",
      "Could not update haptic feedback": "无法更改振动设置",
      "Could not update diagnostics setting": "无法更改诊断设置",
      "Could not update game": "无法更改模式",
      "Could not update model size": "无法更改模型",
      "Could not update binding": "无法更改按键组合",
      "Could not update language": "无法更改语言",
      "L1 Bumper": "L1 (肩键)",
      "R1 Bumper": "R1 (肩键)",
      "L2 Trigger": "L2 (扳机)",
      "R2 Trigger": "R2 (扳机)",
      "L4 Grip": "L4 (背键)",
      "R4 Grip": "R4 (背键)",
      "L5 Grip": "L5 (背键)",
      "R5 Grip": "R5 (背键)",
      "Waiting for input": "等待输入",
      "Status unavailable": "状态不可用",
      "Backend status request failed": "无法获取服务状态",
      "Could not update language setting": "无法更改听写语言",
      Interface: Interface,
      Mode: Mode,
      "Review transcription": "检查转录文本",
      "Transcription sending": "转录文本发送方式",
      "Send immediately": "立即发送",
      "Review before sending": "发送前检查",
      "Send after countdown": "倒计时后发送",
      "Type text as keystrokes": "以按键方式输入文本",
      "For games that block paste, like Old School RuneScape. Slower; US keyboard layout and ASCII only.": "适用于禁止粘贴的游戏，例如 Old School RuneScape。速度较慢；仅支持美式键盘布局和 ASCII。",
      "Could not update text insertion mode": "无法更改文本输入模式",
      "Keyboard backend": "键盘后端",
      "Could not update keyboard backend": "无法切换键盘后端",
      "Press Enter yourself": "自行按 Enter",
      "Type into chat without submitting": "输入到聊天框但不发送",
      Send: Send,
      Cancel: Cancel,
      "Type into chat": "输入到聊天框",
      "Review confirmation": "检查确认状态",
      "After typing, press Enter in the game": "输入后，请在游戏中按 Enter",
      "Open Decktation to retry": "打开 Decktation 重试",
      "Could not approve draft": "无法确认草稿",
      "Could not cancel draft": "无法取消草稿",
      "Could not update sending mode": "无法更改发送方式",
      "Transcription. Use Up and Down to scroll.": "转录文本。使用上、下按钮滚动。",
      "Closes this menu before typing into your game. Keep your game in the foreground.": "先关闭此菜单，再向游戏输入文本。请保持游戏位于前台。",
      "Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.": "预览会一直显示，直到你做出决定。短按 {binding} 发送，长按取消。打开 Decktation 检查较长的文本。",
      "“{text}” — open Decktation to review, send or cancel": "“{text}” — 打开 Decktation 进行检查、发送或取消",
      "Typing transcription…": "正在输入转录文本…",
      "Open Decktation to retry typing": "打开 Decktation 重试输入",
      "Open Decktation to review and send": "打开 Decktation 检查并发送",
      "Open Decktation to review all": "打开 Decktation 检查全部文本",
      "Close Steam menus and return to your game": "关闭 Steam 菜单并返回游戏",
      "Open Decktation to confirm sending": "打开 Decktation 确认发送",
      "Update available": "有可用更新",
      "Preparing update...": "正在准备更新...",
      "Waiting for Decky confirmation...": "等待 Decky 确认...",
      "Update to {version}": "更新到 {version}",
      Updates: Updates,
      "Version {version}": "版本 {version}",
      "Update available: {version}": "有可用更新：{version}",
      "Up to date": "已是最新版本",
      "Checking for updates...": "正在检查更新...",
      "Install Decktation-rootless.zip from GitHub Releases to update.": "要更新，请从 GitHub 的发布页面安装 Decktation-rootless.zip。",
      "Check again": "再次检查",
      "Check for updates": "检查更新",
      "Decktation update available": "Decktation 有可用更新",
      "Could not check for updates.": "无法检查更新。",
      "The update could not be verified, so it was not installed.": "无法验证更新，因此未安装。",
      "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP.": "此版本无法使用 Decky 插件安装程序。请使用 Decktation ZIP 文件手动更新。",
      "An update is already being prepared.": "正在准备更新。",
      "Wait for the transcription model to finish loading.": "请等待转录模型加载完成。",
      "Finish the current dictation before updating.": "请先完成当前听写再更新。",
      "Binding saved: {binding}": "已保存按键组合：{binding}",
      "Binding cancelled. Your previous binding is unchanged.": "已取消更改，原按键组合保持不变。",
      "Could not start binding capture": "无法开始检测按键组合",
      "Release all buttons to start listening.": "松开所有按键以开始检测。",
      "Hold your new combination together. Release to save.": "按住新的组合，松开即可保存。",
      "Detected:": "已检测到：",
      "Listening…": "等待输入…",
      "One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds.": "可使用一至五个按键，不包括 Steam 和快捷访问键。检测将在 20 秒后结束。",
      "Cancel (touch)": "取消（触摸）",
      "Change binding": "更改按键组合",
      "Spoken punctuation": "语音标点",
      "With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally.": "使用英语或自动检测时，说出 comma、period 或 question mark 可插入标点。关闭后将按字面输入这些单词。",
      "Could not set spoken punctuation": "无法设置语音标点",
      "Microphone troubleshooting": "麦克风故障排查",
      "Microphone guide. Use Up and Down to scroll.": "麦克风指南。使用上、下键滚动。",
      "Start with a dictation test": "先进行听写测试",
      "Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.": "启用 Decktation，等待显示就绪，然后在主页面运行听写测试（3 秒）。请清晰说话。结果保留在面板中，不会输入到游戏。",
      "Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.": "检查内置麦克风或耳麦在其他应用中是否正常。如果 Steam 中声音清晰但听写失败，请检查系统默认录音设备。",
      "If audio crackles, pops, or cuts out": "如果声音有杂音、爆音或中断",
      "A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.": "一位 Steam Deck LCD 用户反馈，关闭 Steam 语音处理后有所改善。这是社区提供的临时办法，不保证有效。其对 Decktation 音频输入的影响尚未确定。",
      "Open Steam → Power → Switch to Desktop.": "打开 Steam → 电源 → 切换到桌面。",
      "In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.": "在 Steam 中打开好友与聊天 → 齿轮图标 → 语音。部分版本也可通过 Steam → 设置 → 语音打开。",
      "Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.": "选择语音输入设备。启动麦克风测试，说话并听是否有杂音或漏词，然后停止测试。",
      "Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.": "记下当前设置。在高级设置中，尝试关闭噪声消除、回声消除和自动音量或增益控制。",
      "Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.": "再次测试麦克风。如果有改善，逐一重新启用选项以确定有效的设置。",
      "Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game.": "返回游戏模式，在游戏中尝试之前再次运行 Decktation 的三秒听写测试。",
      "Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.": "如果无效，请恢复之前的设置。关闭处理可能增加背景噪声或扬声器回声，并影响 Steam 语音聊天。",
      "If the problem persists": "如果问题仍然存在",
      "Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.": "报告问题时，请提供 Deck 型号（LCD 或 OLED）、SteamOS 和 Steam 客户端版本、麦克风或耳麦，以及改善是否在游戏模式和重启后仍然有效。检查最新插件日志中的错误。",
      "Open full guide online": "在线打开完整指南",
      "Microphone help": "麦克风帮助",
      "Voice not recognized, missing words, or crackling audio? Read the microphone guide here.": "无法识别语音、漏词或声音有杂音？请查看这里的麦克风指南。",
      "Having problems with your microphone?": "麦克风有问题？",
      "Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local.": "向 Sentry 发送已清除敏感信息的错误、使用次数和性能指标，包括推理后端及大致的设备和系统信息。音频和转录文本保留在本地。",
      "Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.": "说出 command gg 可输入 /gg，说出 command ready 可输入 /ready。请使用英语或自动检测。命令遵循您的发送设置。",
      "Binding timed out. Your previous binding is unchanged.": "检测已超时，原按键组合保持不变。",
      "Controller disconnected. Your previous binding is unchanged.": "控制器已断开，原按键组合保持不变。",
      "Use at most five buttons.": "最多可使用五个按键。",
      "Finish recording before changing the binding.": "更改按键组合前请先结束录音。",
      "Controller listener unavailable.": "控制器输入服务不可用。",
      "Binding session ended.": "按键组合设置会话已结束。",
      "Controller input debugger": "Controller input debugger",
      "Start 30-second capture": "Start 30-second capture",
      "Stop and review": "Stop and review",
      "Report preview": "Report preview",
      "Send this report to Sentry": "Send this report to Sentry",
      "Recording controller input": "正在记录控制器输入",
      "seconds remaining": "秒剩余",
      "Waiting for controller listener...": "正在等待控制器监听器…",
      "Events captured": "已采集事件",
      "Controller interfaces": "控制器接口",
      "Host metadata available": "可用主机元数据",
      "Unavailable values are omitted.": "不可用的值将被省略。",
      "Full sanitized report (scroll to inspect all fields)": "完整的脱敏报告（滚动查看所有字段）",
      "Could not read controller report": "Could not read controller report",
      "Could not start controller debugger": "Could not start controller debugger",
      "Could not stop capture": "Could not stop capture",
      "Could not send controller report": "Could not send controller report",
      capturing: capturing,
      complete: complete,
      stopped: stopped,
      "Starting controller capture...": "正在启动控制器采集…",
      "Finalizing controller report...": "正在完成控制器报告…",
      "Controller debugger did not respond. Try a new capture.": "控制器调试器未响应。请重新开始采集。",
      "Reconnecting controller capture...": "正在重新连接控制器采集…",
      "Retry controller status": "重试获取控制器状态",
      "Controller report ready for review": "控制器报告可供查看",
      "Stop and review (touch or mouse)": "停止并查看（触摸或鼠标）",
      "Invalid controller capture status. Reopen Diagnostics to reconnect.": "控制器采集状态无效。请重新打开“诊断”以连接。",
      "Controller debugger disconnected.": "控制器调试器已断开连接。",
      Source: Source,
      "Last transition": "上次变化",
      Pressed: Pressed,
      Released: Released,
      "No buttons held": "没有按住的按钮",
      "No input yet": "尚无输入",
      "Live input unavailable": "实时输入不可用",
      ms: ms,
      "Record up to 30 seconds of controller input.": "记录最多30秒的控制器输入。",
      "Press each paddle, then A. Do not type.": "依次按下各个背键，再按A。请勿输入文字。",
      "Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early.": "控制器导航已暂停。Steam/快捷访问仍可能打开菜单。30秒后自动结束；可用触屏或鼠标提前停止。",
      "Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths.": "包含系统和构建信息、控制器接口及按钮状态变化。不包含键盘输入、音频、转录、序列号或输入路径。",
      "Nothing is sent automatically. Send shares only this report with Sentry.": "不会自动发送。点击发送仅将此报告分享给Sentry。",
      "Capture continues if you close this panel.": "关闭此面板后仍会继续记录。",
      "Report submitted. Event ID": "报告已提交。事件ID",
      "Text insertion": "文本输入",
      "Paste (default)": "粘贴（默认）",
      "Type (only English keyboard)": "键入（仅限英文键盘）",
      "Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending.": "键入需要英语（美国）键盘布局和 ASCII 文本。其他字符不会输入或发送。",
      Paste: Paste,
      "Edit game profile": "编辑游戏配置",
      "Include a space after the chat command, for example \"/p \". Leave empty to type without a channel command.": "请在聊天命令后加一个空格，例如 \"/p \"。留空则直接输入，不使用频道命令。",
      "New profile": "新建配置",
      "New profile name": "新配置名称",
      "Create profile": "创建配置",
      "Save or discard your changes before creating a profile.": "创建配置前，请保存或放弃更改。",
      "Delete profile": "删除配置",
      "Delete profile \"{name}\" and all its settings? Unsaved changes will also be lost.": "删除配置“{name}”及其所有设置？未保存的更改也将丢失。",
      "Switch to another active profile in Mode before deleting this profile.": "删除此配置前，请在模式菜单中激活其他配置。",
      "Model type": "Model type",
      "Model variant": "Model variant",
      Parakeet: Parakeet,
      Whisper: Whisper,
      V3: V3,
      "Ultra · More accurate": "Ultra · More accurate",
      "Waiting for download data...": "Waiting for download data...",
      "No download data received for {seconds} seconds.": "No download data received for {seconds} seconds.",
      "Receiving download data...": "Receiving download data...",
      "Parakeet runs on the CPU via transcribe.cpp.": "Parakeet runs on the CPU via transcribe.cpp.",
      "Parakeet automatically detects the spoken language.": "Parakeet automatically detects the spoken language.",
      "Controller input (test build)": "控制器输入（测试版本）",
      "SDL 3 (experimental)": "SDL 3（实验性）",
      "Legacy (evdev / HID)": "旧版（evdev / HID）",
      "Could not switch controller input": "无法切换控制器输入",
      "Output volume while recording": "录音时的输出音量",
      Unchanged: Unchanged,
      Mute: Mute,
      "Could not update recording volume": "无法更新录音音量",
      "Exact binding only": "仅限完全匹配的按键组合",
      "Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start.": "等待 150 毫秒。如果又按下其他按键，则视为不同的组合，不会开始听写。",
      "Could not update exact binding": "无法更新精确按键组合设置",
      "Casual chat formatting": "休闲聊天格式",
      "Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation.": "将首字母转为小写并移除自动添加的句末句点。关闭以保留转录的大小写和标点。",
      On: On,
      Off: Off,
      "Open chat with": "打开聊天快捷键",
      "Profile default": "配置默认值",
      "Ctrl+Enter": "Ctrl+Enter",
      "Shift+Enter": "Shift+Enter",
      "Ctrl+Shift+Enter": "Ctrl+Shift+Enter",
      "None (chat already open)": "无（聊天已打开）",
      TinyASR: TinyASR,
      Multilingual: Multilingual,
      "TinyASR languages": "TinyASR 语言",
      "TinyASR runs locally on the CPU and downloads a model for the selected language.": "TinyASR 在本地 CPU 上运行，并下载所选语言的模型。",
      "TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.": "TinyASR 会下载所选语言的模型，没有语言包的语言使用英语。自动检测会根据你的说话内容选择语言，并在需要时下载对应的语言包。"
    };

    const catalogs = { en: en$1, es, ru, pt, pl, ko, ja, de, fr, zh };
    const INTERFACE_LANGUAGE_OPTIONS = [
        { data: "en", label: "English" }, { data: "es", label: "Español" },
        { data: "ru", label: "Русский" }, { data: "pt", label: "Português" },
        { data: "pl", label: "Polski" }, { data: "ko", label: "한국어" },
        { data: "ja", label: "日本語" }, { data: "de", label: "Deutsch" },
        { data: "fr", label: "Français" }, { data: "zh", label: "中文（简体）" },
    ];
    function isLocale(value) {
        return typeof value === "string" && Object.prototype.hasOwnProperty.call(catalogs, value);
    }
    const STORAGE_KEY = "decktation.interfaceLanguage";
    let preference = "auto";
    let steamLanguage;
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (isLocale(saved))
            preference = saved;
    }
    catch (_) { /* Storage may be unavailable in the Steam renderer. */ }
    function getInterfacePreference() { return preference; }
    function setInterfacePreference(value) {
        if (value !== "auto" && !isLocale(value))
            return;
        preference = value;
        try {
            window.localStorage.setItem(STORAGE_KEY, value);
        }
        catch (_) { }
    }
    function resolveLocale(value, systemLanguage) {
        if (value !== "auto")
            return value;
        const steamNames = {
            english: "en", spanish: "es", latam: "es", russian: "ru",
            portuguese: "pt", brazilian: "pt", polish: "pl", koreana: "ko", korean: "ko",
            japanese: "ja", german: "de", french: "fr", schinese: "zh", tchinese: "zh",
        };
        const name = systemLanguage.toLowerCase();
        const code = name.split(/[-_]/)[0];
        return steamNames[name] || (isLocale(code) ? code : "en");
    }
    async function initializeSteamLanguage() {
        let timer;
        try {
            const settings = window.SteamClient?.Settings;
            if (typeof settings?.GetCurrentLanguage !== "function")
                return;
            const value = await Promise.race([
                settings.GetCurrentLanguage(),
                new Promise(resolve => { timer = setTimeout(() => resolve(undefined), 1500); }),
            ]);
            if (typeof value === "string" && value)
                steamLanguage = value;
        }
        catch (_) { /* Use navigator.language if Steam cannot provide its locale. */ }
        finally {
            if (timer !== undefined)
                clearTimeout(timer);
        }
    }
    function locale() {
        return resolveLocale(preference, steamLanguage || (typeof navigator === "undefined" ? "en" : navigator.language));
    }
    function t(key, values = {}) {
        const english = en$1;
        const translated = catalogs[locale()];
        const text = translated[key] || english[key] || key;
        return text.replace(/\{(\w+)\}/g, (match, name) => values[name] === undefined ? match : String(values[name]));
    }
    function languageName(code, fallback) {
        if (code === "auto")
            return t("Auto Detect");
        // Autonyms are independent of the interface locale and ICU/browser data.
        // Keep Whisper codes untouched; only change the displayed names.
        return languageNames[code] || fallback;
    }

    const controls = 'button, input, select, textarea, [role="button"]';
    function available(root) {
        return Array.from(root.querySelectorAll(controls)).filter(element => !element.matches(':disabled, [aria-disabled="true"]') && element.getClientRects().length > 0);
    }
    function focus(element) {
        if (!element)
            return false;
        // Ask Steam to transfer virtual focus, including when the editor is mounted
        // in its separate SP window. DOM focus alone does not move the focus ring.
        const CustomEvent = element.ownerDocument.defaultView?.CustomEvent;
        if (CustomEvent)
            element.dispatchEvent(new CustomEvent("vgp_requestfocus", { bubbles: true, cancelable: true, detail: { button: deckyFrontendLib.GamepadButton.INVALID } }));
        // Steam tracks virtual controller focus separately from DOM focus.
        let nativeNode;
        const visit = (node) => {
            if (!node?.Element?.contains(element))
                return;
            nativeNode = node;
            for (const child of node.GetChildren?.()[0] || [])
                visit(child);
        };
        try {
            for (const tree of deckyFrontendLib.getGamepadNavigationTrees() || [])
                visit(tree.Root);
            nativeNode?.BTakeFocus?.(0);
        }
        catch { /* DOM-only environments do not have a Steam navigation tree. */ }
        element.focus({ preventScroll: true });
        element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        return true;
    }
    // Steam's default column traversal does not follow these full-screen rows.
    function moveEditorFocus(root, direction, source) {
        const ElementClass = root.ownerDocument.defaultView?.HTMLElement;
        const active = (ElementClass && source instanceof ElementClass && root.contains(source)
            ? source : root.ownerDocument.activeElement);
        if (!active || !root.contains(active))
            return false;
        const horizontal = direction === deckyFrontendLib.GamepadButton.DIR_LEFT || direction === deckyFrontendLib.GamepadButton.DIR_RIGHT;
        const vertical = direction === deckyFrontendLib.GamepadButton.DIR_UP || direction === deckyFrontendLib.GamepadButton.DIR_DOWN;
        if (!horizontal && !vertical)
            return false;
        const forward = direction === deckyFrontendLib.GamepadButton.DIR_RIGHT || direction === deckyFrontendLib.GamepadButton.DIR_DOWN ? 1 : -1;
        const scope = root.querySelector('[role="alertdialog"]') || root;
        const from = active.getBoundingClientRect();
        const centerX = from.left + from.width / 2, centerY = from.top + from.height / 2;
        const row = active.closest('[data-nav-row]');
        if (horizontal && row && scope.contains(row)) {
            const peers = available(row).filter(element => element !== active).map(element => ({ element, rect: element.getBoundingClientRect() }))
                .filter(({ rect }) => rect.bottom > from.top && rect.top < from.bottom && (rect.left + rect.width / 2 - centerX) * forward > 2)
                .sort((a, b) => Math.abs(a.rect.left + a.rect.width / 2 - centerX) - Math.abs(b.rect.left + b.rect.width / 2 - centerX));
            if (peers.length)
                return focus(peers[0].element);
        }
        const pane = active.closest('.channel-list, .details, .keywords');
        if (scope === root && direction === deckyFrontendLib.GamepadButton.DIR_DOWN && active.closest('.profile-picker')) {
            const details = root.querySelector('.details');
            if (details)
                return focus(available(details)[0]);
        }
        if (scope === root && horizontal) {
            if (direction === deckyFrontendLib.GamepadButton.DIR_RIGHT && pane?.matches('.channel-list'))
                return focus(available(root.querySelector('.details'))[0]);
            if (direction === deckyFrontendLib.GamepadButton.DIR_LEFT && pane?.matches('.details'))
                return focus(root.querySelector('.channel-row.selected button, .channel-row.selected [role="button"]') || undefined);
        }
        const candidates = available(scope).filter(element => element !== active && !element.contains(active) &&
            (!vertical || !pane || pane.contains(element) || !!element.closest('.editor-header, .editor-footer')))
            .map(element => {
            const rect = element.getBoundingClientRect();
            const dx = rect.left + rect.width / 2 - centerX, dy = rect.top + rect.height / 2 - centerY;
            const advance = (horizontal ? dx : dy) * forward;
            const cross = Math.abs(horizontal ? dy : dx);
            return { element, advance, score: advance + cross * 3 };
        }).filter(candidate => candidate.advance > 2).sort((a, b) => a.score - b.score);
        return focus(candidates[0]?.element);
    }
    function moveEditorKeyFocus(root, event) {
        const directions = { ArrowLeft: deckyFrontendLib.GamepadButton.DIR_LEFT, ArrowRight: deckyFrontendLib.GamepadButton.DIR_RIGHT, ArrowUp: deckyFrontendLib.GamepadButton.DIR_UP, ArrowDown: deckyFrontendLib.GamepadButton.DIR_DOWN };
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !(event.key in directions))
            return false;
        const target = event.target;
        // Keep caret movement while editing text. Escape/Tab or the controller can
        // leave the field; physical arrows navigate when a button has focus.
        if (target.matches('input, textarea, select, [contenteditable="true"]'))
            return false;
        return moveEditorFocus(root, directions[event.key], target);
    }

    var languages = {
      en: {
        name: "English",
        channels: {
          party: [
            "party"
          ],
          raid: [
            "raid"
          ],
          squad: [
            "squad"
          ],
          map: [
            "map"
          ],
          team: [
            "team"
          ],
          guild: [
            "guild"
          ],
          guild_one: [
            "guild one",
            "guild 1"
          ],
          guild_two: [
            "guild two",
            "guild 2"
          ],
          guild_three: [
            "guild three",
            "guild 3"
          ],
          guild_four: [
            "guild four",
            "guild 4"
          ],
          guild_five: [
            "guild five",
            "guild 5"
          ],
          guild_six: [
            "guild six",
            "guild 6"
          ],
          officer: [
            "officer"
          ],
          say: [
            "say"
          ],
          yell: [
            "yell"
          ],
          instance: [
            "instance"
          ],
          whisper: [
            "whisper"
          ],
          reply: [
            "reply"
          ],
          type: [
            "type"
          ],
          alert: [
            "alert"
          ],
          channel_1: [
            "channel one",
            "channel 1"
          ],
          channel_2: [
            "channel two",
            "channel 2"
          ],
          channel_3: [
            "channel three",
            "channel 3"
          ],
          channel_4: [
            "channel four",
            "channel 4"
          ],
          channel_5: [
            "channel five",
            "channel 5"
          ],
          general_chat: [
            "general chat"
          ],
          trade_chat: [
            "trade chat"
          ],
          local_defense_chat: [
            "local defense chat",
            "local defence chat"
          ],
          services_chat: [
            "services chat",
            "trade services chat"
          ],
          looking_for_group_chat: [
            "looking for group chat",
            "lfg chat"
          ]
        }
      },
      fr: {
        name: "Français",
        channels: {
          party: [
            "groupe",
            "party",
            "partie"
          ],
          raid: [
            "raid"
          ],
          guild: [
            "guilde"
          ],
          officer: [
            "officier"
          ],
          say: [
            "dis",
            "dire",
            "dites"
          ],
          yell: [
            "crie",
            "crier",
            "criez"
          ],
          instance: [
            "instance"
          ],
          whisper: [
            "chuchote",
            "chuchoter",
            "chuchotez"
          ],
          reply: [
            "réponse",
            "réponds",
            "répondre"
          ],
          type: [
            "tape",
            "taper",
            "tapez"
          ],
          alert: [
            "alerte",
            "alert"
          ]
        }
      }
    };
    var localized_channels = {
      af: {
        party: [
          "groepklets"
        ],
        raid: [
          "strooptogklets"
        ],
        guild: [
          "gildeklets"
        ],
        officer: [
          "offisiersklets"
        ],
        say: [
          "plaaslike klets"
        ],
        yell: [
          "roep uit"
        ],
        instance: [
          "instansieklets"
        ],
        whisper: [
          "fluister"
        ],
        reply: [
          "antwoord op fluister"
        ],
        squad: [
          "eskaderklets"
        ],
        map: [
          "kaartklets"
        ],
        team: [
          "spanklets"
        ],
        type: [
          "tik net"
        ],
        alert: [
          "strooptogwaarskuwing"
        ],
        channel_1: [
          "kletskanaal 1"
        ],
        channel_2: [
          "kletskanaal 2"
        ],
        channel_3: [
          "kletskanaal 3"
        ],
        channel_4: [
          "kletskanaal 4"
        ],
        channel_5: [
          "kletskanaal 5"
        ],
        guild_one: [
          "gildeklets 1"
        ],
        guild_two: [
          "gildeklets 2"
        ],
        guild_three: [
          "gildeklets 3"
        ],
        guild_four: [
          "gildeklets 4"
        ],
        guild_five: [
          "gildeklets 5"
        ],
        guild_six: [
          "gildeklets 6"
        ]
      },
      am: {
        party: [
          "የቡድን ውይይት"
        ],
        raid: [
          "የወረራ ውይይት"
        ],
        guild: [
          "የማህበር ውይይት"
        ],
        officer: [
          "የኃላፊዎች ውይይት"
        ],
        say: [
          "የአካባቢ ውይይት"
        ],
        yell: [
          "ጩህ"
        ],
        instance: [
          "የወህኒ ውይይት"
        ],
        whisper: [
          "ሹክሹክታ"
        ],
        reply: [
          "ለሹክሹክታ መልስ"
        ],
        squad: [
          "የክፍለ ቡድን ውይይት"
        ],
        map: [
          "የካርታ ውይይት"
        ],
        team: [
          "የቡድን ቻናል"
        ],
        type: [
          "ጽሑፍ ብቻ"
        ],
        alert: [
          "የወረራ ማስጠንቀቂያ"
        ],
        channel_1: [
          "የውይይት ቻናል 1"
        ],
        channel_2: [
          "የውይይት ቻናል 2"
        ],
        channel_3: [
          "የውይይት ቻናል 3"
        ],
        channel_4: [
          "የውይይት ቻናል 4"
        ],
        channel_5: [
          "የውይይት ቻናል 5"
        ],
        guild_one: [
          "የማህበር ውይይት 1"
        ],
        guild_two: [
          "የማህበር ውይይት 2"
        ],
        guild_three: [
          "የማህበር ውይይት 3"
        ],
        guild_four: [
          "የማህበር ውይይት 4"
        ],
        guild_five: [
          "የማህበር ውይይት 5"
        ],
        guild_six: [
          "የማህበር ውይይት 6"
        ]
      },
      ar: {
        party: [
          "دردشة المجموعة"
        ],
        raid: [
          "دردشة الغارة"
        ],
        guild: [
          "دردشة النقابة"
        ],
        officer: [
          "دردشة الضباط"
        ],
        say: [
          "الدردشة المحلية"
        ],
        yell: [
          "اصرخ"
        ],
        instance: [
          "دردشة المثيل"
        ],
        whisper: [
          "همس"
        ],
        reply: [
          "رد على الهمس"
        ],
        squad: [
          "دردشة الفرقة"
        ],
        map: [
          "دردشة الخريطة"
        ],
        team: [
          "دردشة الفريق"
        ],
        type: [
          "اكتب فقط"
        ],
        alert: [
          "تحذير الغارة"
        ],
        channel_1: [
          "قناة الدردشة 1"
        ],
        channel_2: [
          "قناة الدردشة 2"
        ],
        channel_3: [
          "قناة الدردشة 3"
        ],
        channel_4: [
          "قناة الدردشة 4"
        ],
        channel_5: [
          "قناة الدردشة 5"
        ],
        guild_one: [
          "دردشة النقابة 1"
        ],
        guild_two: [
          "دردشة النقابة 2"
        ],
        guild_three: [
          "دردشة النقابة 3"
        ],
        guild_four: [
          "دردشة النقابة 4"
        ],
        guild_five: [
          "دردشة النقابة 5"
        ],
        guild_six: [
          "دردشة النقابة 6"
        ]
      },
      as: {
        party: [
          "গোটৰ আড্ডা"
        ],
        raid: [
          "অভিযানৰ আড্ডা"
        ],
        guild: [
          "গিল্ডৰ আড্ডা"
        ],
        officer: [
          "বিষয়াৰ আড্ডা"
        ],
        say: [
          "স্থানীয় আড্ডা"
        ],
        yell: [
          "চিঞৰা"
        ],
        instance: [
          "ইনষ্টেন্সৰ আড্ডা"
        ],
        whisper: [
          "ফুচফুচনি"
        ],
        reply: [
          "ফুচফুচনিৰ উত্তৰ"
        ],
        squad: [
          "দলৰ আড্ডা"
        ],
        map: [
          "মানচিত্ৰৰ আড্ডা"
        ],
        team: [
          "টীমৰ আড্ডা"
        ],
        type: [
          "কেৱল লিখা"
        ],
        alert: [
          "অভিযানৰ সতৰ্কবাণী"
        ],
        channel_1: [
          "আড্ডাৰ চেনেল 1"
        ],
        channel_2: [
          "আড্ডাৰ চেনেল 2"
        ],
        channel_3: [
          "আড্ডাৰ চেনেল 3"
        ],
        channel_4: [
          "আড্ডাৰ চেনেল 4"
        ],
        channel_5: [
          "আড্ডাৰ চেনেল 5"
        ],
        guild_one: [
          "গিল্ডৰ আড্ডা 1"
        ],
        guild_two: [
          "গিল্ডৰ আড্ডা 2"
        ],
        guild_three: [
          "গিল্ডৰ আড্ডা 3"
        ],
        guild_four: [
          "গিল্ডৰ আড্ডা 4"
        ],
        guild_five: [
          "গিল্ডৰ আড্ডা 5"
        ],
        guild_six: [
          "গিল্ডৰ আড্ডা 6"
        ]
      },
      az: {
        party: [
          "qrup söhbəti"
        ],
        raid: [
          "reyd söhbəti"
        ],
        guild: [
          "gildiya söhbəti"
        ],
        officer: [
          "zabit söhbəti"
        ],
        say: [
          "yerli söhbət"
        ],
        yell: [
          "qışqır"
        ],
        instance: [
          "instansiya söhbəti"
        ],
        whisper: [
          "pıçıltı"
        ],
        reply: [
          "pıçıltıya cavab"
        ],
        squad: [
          "dəstə söhbəti"
        ],
        map: [
          "xəritə söhbəti"
        ],
        team: [
          "komanda söhbəti"
        ],
        type: [
          "yalnız yaz"
        ],
        alert: [
          "reyd xəbərdarlığı"
        ],
        channel_1: [
          "çat kanalı 1"
        ],
        channel_2: [
          "çat kanalı 2"
        ],
        channel_3: [
          "çat kanalı 3"
        ],
        channel_4: [
          "çat kanalı 4"
        ],
        channel_5: [
          "çat kanalı 5"
        ],
        guild_one: [
          "gildiya söhbəti 1"
        ],
        guild_two: [
          "gildiya söhbəti 2"
        ],
        guild_three: [
          "gildiya söhbəti 3"
        ],
        guild_four: [
          "gildiya söhbəti 4"
        ],
        guild_five: [
          "gildiya söhbəti 5"
        ],
        guild_six: [
          "gildiya söhbəti 6"
        ]
      },
      ba: {
        party: [
          "төркөм чаты"
        ],
        raid: [
          "рейд чаты"
        ],
        guild: [
          "гильдия чаты"
        ],
        officer: [
          "офицерҙар чаты"
        ],
        say: [
          "урындағы чат"
        ],
        yell: [
          "ҡысҡыр"
        ],
        instance: [
          "инстанс чаты"
        ],
        whisper: [
          "шыбырлау"
        ],
        reply: [
          "шыбырлауға яуап"
        ],
        squad: [
          "отряд чаты"
        ],
        map: [
          "карта чаты"
        ],
        team: [
          "команда чаты"
        ],
        type: [
          "яҙ ғына"
        ],
        alert: [
          "рейд иҫкәртеүе"
        ],
        channel_1: [
          "чат каналы 1"
        ],
        channel_2: [
          "чат каналы 2"
        ],
        channel_3: [
          "чат каналы 3"
        ],
        channel_4: [
          "чат каналы 4"
        ],
        channel_5: [
          "чат каналы 5"
        ],
        guild_one: [
          "гильдия чаты 1"
        ],
        guild_two: [
          "гильдия чаты 2"
        ],
        guild_three: [
          "гильдия чаты 3"
        ],
        guild_four: [
          "гильдия чаты 4"
        ],
        guild_five: [
          "гильдия чаты 5"
        ],
        guild_six: [
          "гильдия чаты 6"
        ]
      },
      be: {
        party: [
          "чат групы"
        ],
        raid: [
          "чат рэйду"
        ],
        guild: [
          "чат гільдыі"
        ],
        officer: [
          "чат афіцэраў"
        ],
        say: [
          "лакальны чат"
        ],
        yell: [
          "крыкні"
        ],
        instance: [
          "чат падзямелля"
        ],
        whisper: [
          "шэпт"
        ],
        reply: [
          "адказ на шэпт"
        ],
        squad: [
          "чат атрада"
        ],
        map: [
          "чат карты"
        ],
        team: [
          "чат каманды"
        ],
        type: [
          "толькі тэкст"
        ],
        alert: [
          "папярэджанне рэйду"
        ],
        channel_1: [
          "канал чата 1"
        ],
        channel_2: [
          "канал чата 2"
        ],
        channel_3: [
          "канал чата 3"
        ],
        channel_4: [
          "канал чата 4"
        ],
        channel_5: [
          "канал чата 5"
        ],
        guild_one: [
          "чат гільдыі 1"
        ],
        guild_two: [
          "чат гільдыі 2"
        ],
        guild_three: [
          "чат гільдыі 3"
        ],
        guild_four: [
          "чат гільдыі 4"
        ],
        guild_five: [
          "чат гільдыі 5"
        ],
        guild_six: [
          "чат гільдыі 6"
        ]
      },
      bg: {
        party: [
          "чат на групата"
        ],
        raid: [
          "чат на рейда"
        ],
        guild: [
          "чат на гилдията"
        ],
        officer: [
          "офицерски чат"
        ],
        say: [
          "локален чат"
        ],
        yell: [
          "извикай"
        ],
        instance: [
          "чат на инстанцията"
        ],
        whisper: [
          "шепот"
        ],
        reply: [
          "отговор на шепот"
        ],
        squad: [
          "чат на отряда"
        ],
        map: [
          "чат на картата"
        ],
        team: [
          "отборен чат"
        ],
        type: [
          "само писане"
        ],
        alert: [
          "предупреждение за рейда"
        ],
        channel_1: [
          "чат канал 1"
        ],
        channel_2: [
          "чат канал 2"
        ],
        channel_3: [
          "чат канал 3"
        ],
        channel_4: [
          "чат канал 4"
        ],
        channel_5: [
          "чат канал 5"
        ],
        guild_one: [
          "чат на гилдията 1"
        ],
        guild_two: [
          "чат на гилдията 2"
        ],
        guild_three: [
          "чат на гилдията 3"
        ],
        guild_four: [
          "чат на гилдията 4"
        ],
        guild_five: [
          "чат на гилдията 5"
        ],
        guild_six: [
          "чат на гилдията 6"
        ]
      },
      bn: {
        party: [
          "গ্রুপ চ্যাট"
        ],
        raid: [
          "রেইড চ্যাট"
        ],
        guild: [
          "গিল্ড চ্যাট"
        ],
        officer: [
          "অফিসার চ্যাট"
        ],
        say: [
          "স্থানীয় চ্যাট"
        ],
        yell: [
          "চিৎকার করো"
        ],
        instance: [
          "ইনস্ট্যান্স চ্যাট"
        ],
        whisper: [
          "ফিসফিস"
        ],
        reply: [
          "ফিসফিসের উত্তর"
        ],
        squad: [
          "স্কোয়াড চ্যাট"
        ],
        map: [
          "মানচিত্র চ্যাট"
        ],
        team: [
          "দলীয় চ্যাট"
        ],
        type: [
          "শুধু টাইপ"
        ],
        alert: [
          "রেইড সতর্কতা"
        ],
        channel_1: [
          "চ্যাট চ্যানেল 1"
        ],
        channel_2: [
          "চ্যাট চ্যানেল 2"
        ],
        channel_3: [
          "চ্যাট চ্যানেল 3"
        ],
        channel_4: [
          "চ্যাট চ্যানেল 4"
        ],
        channel_5: [
          "চ্যাট চ্যানেল 5"
        ],
        guild_one: [
          "গিল্ড চ্যাট 1"
        ],
        guild_two: [
          "গিল্ড চ্যাট 2"
        ],
        guild_three: [
          "গিল্ড চ্যাট 3"
        ],
        guild_four: [
          "গিল্ড চ্যাট 4"
        ],
        guild_five: [
          "গিল্ড চ্যাট 5"
        ],
        guild_six: [
          "গিল্ড চ্যাট 6"
        ]
      },
      bo: {
        party: [
          "ཚོགས་ཆུང་གླེང་མོལ"
        ],
        raid: [
          "འཇབ་རྒོལ་གླེང་མོལ"
        ],
        guild: [
          "མཐུན་ཚོགས་གླེང་མོལ"
        ],
        officer: [
          "འགོ་དཔོན་གླེང་མོལ"
        ],
        say: [
          "ས་གནས་གླེང་མོལ"
        ],
        yell: [
          "སྐད་ཆེན་པོ་རྒྱོབ"
        ],
        instance: [
          "དཔེ་གཞིའི་གླེང་མོལ"
        ],
        whisper: [
          "ཤུབ་ཤུབ"
        ],
        reply: [
          "ཤུབ་ཤུབ་ལ་ལན"
        ],
        squad: [
          "རུ་ཁག་ཆུང་བའི་གླེང་མོལ"
        ],
        map: [
          "ས་ཁྲའི་གླེང་མོལ"
        ],
        team: [
          "རུ་ཁག་གླེང་མོལ"
        ],
        type: [
          "ཡི་གེ་ཁོ་ན"
        ],
        alert: [
          "འཇབ་རྒོལ་ཉེན་བརྡ"
        ],
        channel_1: [
          "གླེང་མོལ་རྒྱུ་ལམ 1"
        ],
        channel_2: [
          "གླེང་མོལ་རྒྱུ་ལམ 2"
        ],
        channel_3: [
          "གླེང་མོལ་རྒྱུ་ལམ 3"
        ],
        channel_4: [
          "གླེང་མོལ་རྒྱུ་ལམ 4"
        ],
        channel_5: [
          "གླེང་མོལ་རྒྱུ་ལམ 5"
        ],
        guild_one: [
          "མཐུན་ཚོགས་གླེང་མོལ 1"
        ],
        guild_two: [
          "མཐུན་ཚོགས་གླེང་མོལ 2"
        ],
        guild_three: [
          "མཐུན་ཚོགས་གླེང་མོལ 3"
        ],
        guild_four: [
          "མཐུན་ཚོགས་གླེང་མོལ 4"
        ],
        guild_five: [
          "མཐུན་ཚོགས་གླེང་མོལ 5"
        ],
        guild_six: [
          "མཐུན་ཚོགས་གླེང་མོལ 6"
        ]
      },
      br: {
        party: [
          "kaoz ar strollad"
        ],
        raid: [
          "kaoz an dagadenn"
        ],
        guild: [
          "kaoz ar gild"
        ],
        officer: [
          "kaoz an ofiserien"
        ],
        say: [
          "kaoz lec'hel"
        ],
        yell: [
          "kri"
        ],
        instance: [
          "kaoz an instañs"
        ],
        whisper: [
          "gourmoul"
        ],
        reply: [
          "respont d'ar gourmoul"
        ],
        squad: [
          "kaoz ar garvan"
        ],
        map: [
          "kaoz ar gartenn"
        ],
        team: [
          "kaoz ar skipailh"
        ],
        type: [
          "skrivañ hepken"
        ],
        alert: [
          "diwall an dagadenn"
        ],
        channel_1: [
          "kanol kaozeal 1"
        ],
        channel_2: [
          "kanol kaozeal 2"
        ],
        channel_3: [
          "kanol kaozeal 3"
        ],
        channel_4: [
          "kanol kaozeal 4"
        ],
        channel_5: [
          "kanol kaozeal 5"
        ],
        guild_one: [
          "kaoz ar gild 1"
        ],
        guild_two: [
          "kaoz ar gild 2"
        ],
        guild_three: [
          "kaoz ar gild 3"
        ],
        guild_four: [
          "kaoz ar gild 4"
        ],
        guild_five: [
          "kaoz ar gild 5"
        ],
        guild_six: [
          "kaoz ar gild 6"
        ]
      },
      bs: {
        party: [
          "grupni chat"
        ],
        raid: [
          "chat pohoda"
        ],
        guild: [
          "chat ceha"
        ],
        officer: [
          "oficirski chat"
        ],
        say: [
          "lokalni chat"
        ],
        yell: [
          "vikni"
        ],
        instance: [
          "chat instance"
        ],
        whisper: [
          "šapat"
        ],
        reply: [
          "odgovori na šapat"
        ],
        squad: [
          "chat odreda"
        ],
        map: [
          "chat mape"
        ],
        team: [
          "timski chat"
        ],
        type: [
          "samo upiši"
        ],
        alert: [
          "upozorenje pohoda"
        ],
        channel_1: [
          "kanal za razgovor 1"
        ],
        channel_2: [
          "kanal za razgovor 2"
        ],
        channel_3: [
          "kanal za razgovor 3"
        ],
        channel_4: [
          "kanal za razgovor 4"
        ],
        channel_5: [
          "kanal za razgovor 5"
        ],
        guild_one: [
          "chat ceha 1"
        ],
        guild_two: [
          "chat ceha 2"
        ],
        guild_three: [
          "chat ceha 3"
        ],
        guild_four: [
          "chat ceha 4"
        ],
        guild_five: [
          "chat ceha 5"
        ],
        guild_six: [
          "chat ceha 6"
        ]
      },
      ca: {
        party: [
          "xat de grup"
        ],
        raid: [
          "xat de banda"
        ],
        guild: [
          "xat de germandat"
        ],
        officer: [
          "xat d'oficials"
        ],
        say: [
          "xat local"
        ],
        yell: [
          "crida"
        ],
        instance: [
          "xat d'instància"
        ],
        whisper: [
          "xiuxiueig"
        ],
        reply: [
          "respon al xiuxiueig"
        ],
        squad: [
          "xat d'esquadró"
        ],
        map: [
          "xat de mapa"
        ],
        team: [
          "xat d'equip"
        ],
        type: [
          "només escriu"
        ],
        alert: [
          "avís de banda"
        ],
        channel_1: [
          "canal de xat 1"
        ],
        channel_2: [
          "canal de xat 2"
        ],
        channel_3: [
          "canal de xat 3"
        ],
        channel_4: [
          "canal de xat 4"
        ],
        channel_5: [
          "canal de xat 5"
        ],
        guild_one: [
          "xat de germandat 1"
        ],
        guild_two: [
          "xat de germandat 2"
        ],
        guild_three: [
          "xat de germandat 3"
        ],
        guild_four: [
          "xat de germandat 4"
        ],
        guild_five: [
          "xat de germandat 5"
        ],
        guild_six: [
          "xat de germandat 6"
        ]
      },
      cs: {
        party: [
          "skupinový chat"
        ],
        raid: [
          "raidový chat"
        ],
        guild: [
          "cechovní chat"
        ],
        officer: [
          "důstojnický chat"
        ],
        say: [
          "místní chat"
        ],
        yell: [
          "zakřič"
        ],
        instance: [
          "chat instance"
        ],
        whisper: [
          "šeptání"
        ],
        reply: [
          "odpověz na šeptání"
        ],
        squad: [
          "chat oddílu"
        ],
        map: [
          "chat mapy"
        ],
        team: [
          "týmový chat"
        ],
        type: [
          "jen napsat"
        ],
        alert: [
          "varování raidu"
        ],
        channel_1: [
          "chatový kanál 1"
        ],
        channel_2: [
          "chatový kanál 2"
        ],
        channel_3: [
          "chatový kanál 3"
        ],
        channel_4: [
          "chatový kanál 4"
        ],
        channel_5: [
          "chatový kanál 5"
        ],
        guild_one: [
          "cechovní chat 1"
        ],
        guild_two: [
          "cechovní chat 2"
        ],
        guild_three: [
          "cechovní chat 3"
        ],
        guild_four: [
          "cechovní chat 4"
        ],
        guild_five: [
          "cechovní chat 5"
        ],
        guild_six: [
          "cechovní chat 6"
        ]
      },
      cy: {
        party: [
          "sgwrs y grŵp"
        ],
        raid: [
          "sgwrs y cyrch"
        ],
        guild: [
          "sgwrs yr urdd"
        ],
        officer: [
          "sgwrs y swyddogion"
        ],
        say: [
          "sgwrs leol"
        ],
        yell: [
          "gweiddi"
        ],
        instance: [
          "sgwrs yr enghraifft"
        ],
        whisper: [
          "sibrwd"
        ],
        reply: [
          "ateb y sibrwd"
        ],
        squad: [
          "sgwrs y garfan"
        ],
        map: [
          "sgwrs y map"
        ],
        team: [
          "sgwrs y tîm"
        ],
        type: [
          "teipio yn unig"
        ],
        alert: [
          "rhybudd cyrch"
        ],
        channel_1: [
          "sianel sgwrs 1"
        ],
        channel_2: [
          "sianel sgwrs 2"
        ],
        channel_3: [
          "sianel sgwrs 3"
        ],
        channel_4: [
          "sianel sgwrs 4"
        ],
        channel_5: [
          "sianel sgwrs 5"
        ],
        guild_one: [
          "sgwrs yr urdd 1"
        ],
        guild_two: [
          "sgwrs yr urdd 2"
        ],
        guild_three: [
          "sgwrs yr urdd 3"
        ],
        guild_four: [
          "sgwrs yr urdd 4"
        ],
        guild_five: [
          "sgwrs yr urdd 5"
        ],
        guild_six: [
          "sgwrs yr urdd 6"
        ]
      },
      da: {
        party: [
          "gruppechat"
        ],
        raid: [
          "raidchat"
        ],
        guild: [
          "guildchat"
        ],
        officer: [
          "officerchat"
        ],
        say: [
          "lokalchat"
        ],
        yell: [
          "råb"
        ],
        instance: [
          "instanschat"
        ],
        whisper: [
          "hvisk"
        ],
        reply: [
          "svar på hvisken"
        ],
        squad: [
          "delingens chat"
        ],
        map: [
          "kortchat"
        ],
        team: [
          "holdchat"
        ],
        type: [
          "skriv kun"
        ],
        alert: [
          "raidadvarsel"
        ],
        channel_1: [
          "chatkanal 1"
        ],
        channel_2: [
          "chatkanal 2"
        ],
        channel_3: [
          "chatkanal 3"
        ],
        channel_4: [
          "chatkanal 4"
        ],
        channel_5: [
          "chatkanal 5"
        ],
        guild_one: [
          "guildchat 1"
        ],
        guild_two: [
          "guildchat 2"
        ],
        guild_three: [
          "guildchat 3"
        ],
        guild_four: [
          "guildchat 4"
        ],
        guild_five: [
          "guildchat 5"
        ],
        guild_six: [
          "guildchat 6"
        ]
      },
      de: {
        party: [
          "gruppenchat",
          "gruppe"
        ],
        raid: [
          "schlachtzugschat",
          "schlachtzug"
        ],
        guild: [
          "gildenchat",
          "gilde"
        ],
        officer: [
          "offizierschat"
        ],
        say: [
          "lokaler chat"
        ],
        yell: [
          "schreien"
        ],
        instance: [
          "instanzchat"
        ],
        whisper: [
          "flüstern"
        ],
        reply: [
          "auf flüstern antworten"
        ],
        squad: [
          "einsatztruppchat"
        ],
        map: [
          "kartenchat"
        ],
        team: [
          "teamchat"
        ],
        type: [
          "nur tippen"
        ],
        alert: [
          "schlachtzugswarnung"
        ],
        channel_1: [
          "chatkanal 1"
        ],
        channel_2: [
          "chatkanal 2"
        ],
        channel_3: [
          "chatkanal 3"
        ],
        channel_4: [
          "chatkanal 4"
        ],
        channel_5: [
          "chatkanal 5"
        ],
        guild_one: [
          "gildenchat 1"
        ],
        guild_two: [
          "gildenchat 2"
        ],
        guild_three: [
          "gildenchat 3"
        ],
        guild_four: [
          "gildenchat 4"
        ],
        guild_five: [
          "gildenchat 5"
        ],
        guild_six: [
          "gildenchat 6"
        ]
      },
      el: {
        party: [
          "συνομιλία ομάδας"
        ],
        raid: [
          "συνομιλία επιδρομής"
        ],
        guild: [
          "συνομιλία συντεχνίας"
        ],
        officer: [
          "συνομιλία αξιωματικών"
        ],
        say: [
          "τοπική συνομιλία"
        ],
        yell: [
          "φώναξε"
        ],
        instance: [
          "συνομιλία μπουντρουμιού"
        ],
        whisper: [
          "ψίθυρος"
        ],
        reply: [
          "απάντηση σε ψίθυρο"
        ],
        squad: [
          "συνομιλία αποσπάσματος"
        ],
        map: [
          "συνομιλία χάρτη"
        ],
        team: [
          "ομαδική συνομιλία"
        ],
        type: [
          "μόνο πληκτρολόγηση"
        ],
        alert: [
          "προειδοποίηση επιδρομής"
        ],
        channel_1: [
          "κανάλι συνομιλίας 1"
        ],
        channel_2: [
          "κανάλι συνομιλίας 2"
        ],
        channel_3: [
          "κανάλι συνομιλίας 3"
        ],
        channel_4: [
          "κανάλι συνομιλίας 4"
        ],
        channel_5: [
          "κανάλι συνομιλίας 5"
        ],
        guild_one: [
          "συνομιλία συντεχνίας 1"
        ],
        guild_two: [
          "συνομιλία συντεχνίας 2"
        ],
        guild_three: [
          "συνομιλία συντεχνίας 3"
        ],
        guild_four: [
          "συνομιλία συντεχνίας 4"
        ],
        guild_five: [
          "συνομιλία συντεχνίας 5"
        ],
        guild_six: [
          "συνομιλία συντεχνίας 6"
        ]
      },
      en: {
        party: [
          "party chat"
        ],
        raid: [
          "raid chat"
        ],
        guild: [
          "guild chat"
        ],
        officer: [
          "officer chat"
        ],
        say: [
          "local chat"
        ],
        yell: [
          "yell in chat"
        ],
        instance: [
          "instance chat"
        ],
        whisper: [
          "whisper to player"
        ],
        reply: [
          "reply to whisper"
        ],
        squad: [
          "squad chat"
        ],
        map: [
          "map chat"
        ],
        team: [
          "team chat"
        ],
        type: [
          "type only"
        ],
        alert: [
          "raid warning"
        ],
        channel_1: [
          "chat channel 1"
        ],
        channel_2: [
          "chat channel 2"
        ],
        channel_3: [
          "chat channel 3"
        ],
        channel_4: [
          "chat channel 4"
        ],
        channel_5: [
          "chat channel 5"
        ],
        guild_one: [
          "guild chat 1"
        ],
        guild_two: [
          "guild chat 2"
        ],
        guild_three: [
          "guild chat 3"
        ],
        guild_four: [
          "guild chat 4"
        ],
        guild_five: [
          "guild chat 5"
        ],
        guild_six: [
          "guild chat 6"
        ]
      },
      es: {
        party: [
          "chat de grupo",
          "grupo"
        ],
        raid: [
          "chat de banda",
          "banda"
        ],
        guild: [
          "chat de hermandad",
          "hermandad"
        ],
        officer: [
          "chat de oficiales"
        ],
        say: [
          "chat local",
          "decir"
        ],
        yell: [
          "grita"
        ],
        instance: [
          "chat de instancia"
        ],
        whisper: [
          "susurra"
        ],
        reply: [
          "responde al susurro"
        ],
        squad: [
          "chat de escuadrón"
        ],
        map: [
          "chat de mapa"
        ],
        team: [
          "chat de equipo"
        ],
        type: [
          "solo escribe"
        ],
        alert: [
          "aviso de banda"
        ],
        channel_1: [
          "canal de chat 1"
        ],
        channel_2: [
          "canal de chat 2"
        ],
        channel_3: [
          "canal de chat 3"
        ],
        channel_4: [
          "canal de chat 4"
        ],
        channel_5: [
          "canal de chat 5"
        ],
        guild_one: [
          "chat de hermandad 1"
        ],
        guild_two: [
          "chat de hermandad 2"
        ],
        guild_three: [
          "chat de hermandad 3"
        ],
        guild_four: [
          "chat de hermandad 4"
        ],
        guild_five: [
          "chat de hermandad 5"
        ],
        guild_six: [
          "chat de hermandad 6"
        ]
      },
      et: {
        party: [
          "rühmavestlus"
        ],
        raid: [
          "reidivestlus"
        ],
        guild: [
          "gildi vestlus"
        ],
        officer: [
          "ohvitseride vestlus"
        ],
        say: [
          "kohalik vestlus"
        ],
        yell: [
          "hüüa"
        ],
        instance: [
          "instantsi vestlus"
        ],
        whisper: [
          "sosin"
        ],
        reply: [
          "vasta sosinale"
        ],
        squad: [
          "jao vestlus"
        ],
        map: [
          "kaardivestlus"
        ],
        team: [
          "meeskonnavestlus"
        ],
        type: [
          "ainult kirjuta"
        ],
        alert: [
          "reidihoiatus"
        ],
        channel_1: [
          "vestluskanal 1"
        ],
        channel_2: [
          "vestluskanal 2"
        ],
        channel_3: [
          "vestluskanal 3"
        ],
        channel_4: [
          "vestluskanal 4"
        ],
        channel_5: [
          "vestluskanal 5"
        ],
        guild_one: [
          "gildi vestlus 1"
        ],
        guild_two: [
          "gildi vestlus 2"
        ],
        guild_three: [
          "gildi vestlus 3"
        ],
        guild_four: [
          "gildi vestlus 4"
        ],
        guild_five: [
          "gildi vestlus 5"
        ],
        guild_six: [
          "gildi vestlus 6"
        ]
      },
      eu: {
        party: [
          "talde txata"
        ],
        raid: [
          "raid txata"
        ],
        guild: [
          "gremio txata"
        ],
        officer: [
          "ofizialen txata"
        ],
        say: [
          "tokiko txata"
        ],
        yell: [
          "oihu egin"
        ],
        instance: [
          "instantziako txata"
        ],
        whisper: [
          "xuxurla"
        ],
        reply: [
          "erantzun xuxurlari"
        ],
        squad: [
          "eskuadroi txata"
        ],
        map: [
          "mapako txata"
        ],
        team: [
          "ekipoaren txata"
        ],
        type: [
          "idatzi bakarrik"
        ],
        alert: [
          "raid abisua"
        ],
        channel_1: [
          "txat kanala 1"
        ],
        channel_2: [
          "txat kanala 2"
        ],
        channel_3: [
          "txat kanala 3"
        ],
        channel_4: [
          "txat kanala 4"
        ],
        channel_5: [
          "txat kanala 5"
        ],
        guild_one: [
          "gremio txata 1"
        ],
        guild_two: [
          "gremio txata 2"
        ],
        guild_three: [
          "gremio txata 3"
        ],
        guild_four: [
          "gremio txata 4"
        ],
        guild_five: [
          "gremio txata 5"
        ],
        guild_six: [
          "gremio txata 6"
        ]
      },
      fa: {
        party: [
          "گفتگوی گروه"
        ],
        raid: [
          "گفتگوی یورش"
        ],
        guild: [
          "گفتگوی صنف"
        ],
        officer: [
          "گفتگوی افسران"
        ],
        say: [
          "گفتگوی محلی"
        ],
        yell: [
          "فریاد بزن"
        ],
        instance: [
          "گفتگوی نمونه"
        ],
        whisper: [
          "نجوا"
        ],
        reply: [
          "پاسخ به نجوا"
        ],
        squad: [
          "گفتگوی جوخه"
        ],
        map: [
          "گفتگوی نقشه"
        ],
        team: [
          "گفتگوی تیم"
        ],
        type: [
          "فقط تایپ کن"
        ],
        alert: [
          "هشدار یورش"
        ],
        channel_1: [
          "کانال گفتگو 1"
        ],
        channel_2: [
          "کانال گفتگو 2"
        ],
        channel_3: [
          "کانال گفتگو 3"
        ],
        channel_4: [
          "کانال گفتگو 4"
        ],
        channel_5: [
          "کانال گفتگو 5"
        ],
        guild_one: [
          "گفتگوی صنف 1"
        ],
        guild_two: [
          "گفتگوی صنف 2"
        ],
        guild_three: [
          "گفتگوی صنف 3"
        ],
        guild_four: [
          "گفتگوی صنف 4"
        ],
        guild_five: [
          "گفتگوی صنف 5"
        ],
        guild_six: [
          "گفتگوی صنف 6"
        ]
      },
      fi: {
        party: [
          "ryhmäkeskustelu"
        ],
        raid: [
          "raidikeskustelu"
        ],
        guild: [
          "kiltakeskustelu"
        ],
        officer: [
          "upseerikeskustelu"
        ],
        say: [
          "lähikeskustelu"
        ],
        yell: [
          "huuda"
        ],
        instance: [
          "instanssikeskustelu"
        ],
        whisper: [
          "kuiskaa"
        ],
        reply: [
          "vastaa kuiskaukseen"
        ],
        squad: [
          "komppaniakeskustelu"
        ],
        map: [
          "karttakeskustelu"
        ],
        team: [
          "joukkuekeskustelu"
        ],
        type: [
          "vain kirjoitus"
        ],
        alert: [
          "raidivaroitus"
        ],
        channel_1: [
          "keskustelukanava 1"
        ],
        channel_2: [
          "keskustelukanava 2"
        ],
        channel_3: [
          "keskustelukanava 3"
        ],
        channel_4: [
          "keskustelukanava 4"
        ],
        channel_5: [
          "keskustelukanava 5"
        ],
        guild_one: [
          "kiltakeskustelu 1"
        ],
        guild_two: [
          "kiltakeskustelu 2"
        ],
        guild_three: [
          "kiltakeskustelu 3"
        ],
        guild_four: [
          "kiltakeskustelu 4"
        ],
        guild_five: [
          "kiltakeskustelu 5"
        ],
        guild_six: [
          "kiltakeskustelu 6"
        ]
      },
      fo: {
        party: [
          "bólkakjatt"
        ],
        raid: [
          "álopskjatt"
        ],
        guild: [
          "gildiskjatt"
        ],
        officer: [
          "liðforingjakjatt"
        ],
        say: [
          "lokalt kjatt"
        ],
        yell: [
          "rópa"
        ],
        instance: [
          "instanskjatt"
        ],
        whisper: [
          "teska"
        ],
        reply: [
          "svara teskan"
        ],
        squad: [
          "flokkakjatt"
        ],
        map: [
          "kortkjatt"
        ],
        team: [
          "liðkjatt"
        ],
        type: [
          "skriva bara"
        ],
        alert: [
          "álopsávaring"
        ],
        channel_1: [
          "kjattrás 1"
        ],
        channel_2: [
          "kjattrás 2"
        ],
        channel_3: [
          "kjattrás 3"
        ],
        channel_4: [
          "kjattrás 4"
        ],
        channel_5: [
          "kjattrás 5"
        ],
        guild_one: [
          "gildiskjatt 1"
        ],
        guild_two: [
          "gildiskjatt 2"
        ],
        guild_three: [
          "gildiskjatt 3"
        ],
        guild_four: [
          "gildiskjatt 4"
        ],
        guild_five: [
          "gildiskjatt 5"
        ],
        guild_six: [
          "gildiskjatt 6"
        ]
      },
      fr: {
        party: [
          "chat de groupe"
        ],
        raid: [
          "chat de raid"
        ],
        guild: [
          "chat de guilde"
        ],
        officer: [
          "chat des officiers"
        ],
        say: [
          "chat local"
        ],
        yell: [
          "crier"
        ],
        instance: [
          "chat d'instance"
        ],
        whisper: [
          "chuchoter"
        ],
        reply: [
          "répondre au chuchotement"
        ],
        squad: [
          "chat d'escouade"
        ],
        map: [
          "chat de carte"
        ],
        team: [
          "chat d'équipe"
        ],
        type: [
          "taper seulement"
        ],
        alert: [
          "avertissement de raid"
        ],
        channel_1: [
          "canal de discussion 1"
        ],
        channel_2: [
          "canal de discussion 2"
        ],
        channel_3: [
          "canal de discussion 3"
        ],
        channel_4: [
          "canal de discussion 4"
        ],
        channel_5: [
          "canal de discussion 5"
        ],
        guild_one: [
          "chat de guilde 1"
        ],
        guild_two: [
          "chat de guilde 2"
        ],
        guild_three: [
          "chat de guilde 3"
        ],
        guild_four: [
          "chat de guilde 4"
        ],
        guild_five: [
          "chat de guilde 5"
        ],
        guild_six: [
          "chat de guilde 6"
        ]
      },
      gl: {
        party: [
          "chat de grupo"
        ],
        raid: [
          "chat de banda"
        ],
        guild: [
          "chat da irmandade"
        ],
        officer: [
          "chat de oficiais"
        ],
        say: [
          "chat local"
        ],
        yell: [
          "berra"
        ],
        instance: [
          "chat de instancia"
        ],
        whisper: [
          "murmura"
        ],
        reply: [
          "responde ao murmurio"
        ],
        squad: [
          "chat de escuadrón"
        ],
        map: [
          "chat do mapa"
        ],
        team: [
          "chat de equipo"
        ],
        type: [
          "só escribe"
        ],
        alert: [
          "aviso de banda"
        ],
        channel_1: [
          "canle de chat 1"
        ],
        channel_2: [
          "canle de chat 2"
        ],
        channel_3: [
          "canle de chat 3"
        ],
        channel_4: [
          "canle de chat 4"
        ],
        channel_5: [
          "canle de chat 5"
        ],
        guild_one: [
          "chat da irmandade 1"
        ],
        guild_two: [
          "chat da irmandade 2"
        ],
        guild_three: [
          "chat da irmandade 3"
        ],
        guild_four: [
          "chat da irmandade 4"
        ],
        guild_five: [
          "chat da irmandade 5"
        ],
        guild_six: [
          "chat da irmandade 6"
        ]
      },
      gu: {
        party: [
          "જૂથ ચેટ"
        ],
        raid: [
          "રેઇડ ચેટ"
        ],
        guild: [
          "ગિલ્ડ ચેટ"
        ],
        officer: [
          "અધિકારી ચેટ"
        ],
        say: [
          "સ્થાનિક ચેટ"
        ],
        yell: [
          "બૂમ પાડો"
        ],
        instance: [
          "ઇન્સ્ટન્સ ચેટ"
        ],
        whisper: [
          "ફૂસફૂસાટ"
        ],
        reply: [
          "ફૂસફૂસાટનો જવાબ"
        ],
        squad: [
          "ટુકડી ચેટ"
        ],
        map: [
          "નકશા ચેટ"
        ],
        team: [
          "ટીમ ચેટ"
        ],
        type: [
          "ફક્ત લખો"
        ],
        alert: [
          "રેઇડ ચેતવણી"
        ],
        channel_1: [
          "ચેટ ચેનલ 1"
        ],
        channel_2: [
          "ચેટ ચેનલ 2"
        ],
        channel_3: [
          "ચેટ ચેનલ 3"
        ],
        channel_4: [
          "ચેટ ચેનલ 4"
        ],
        channel_5: [
          "ચેટ ચેનલ 5"
        ],
        guild_one: [
          "ગિલ્ડ ચેટ 1"
        ],
        guild_two: [
          "ગિલ્ડ ચેટ 2"
        ],
        guild_three: [
          "ગિલ્ડ ચેટ 3"
        ],
        guild_four: [
          "ગિલ્ડ ચેટ 4"
        ],
        guild_five: [
          "ગિલ્ડ ચેટ 5"
        ],
        guild_six: [
          "ગિલ્ડ ચેટ 6"
        ]
      },
      ha: {
        party: [
          "hirar rukuni"
        ],
        raid: [
          "hirar farmaki"
        ],
        guild: [
          "hirar ƙungiya"
        ],
        officer: [
          "hirar jami'ai"
        ],
        say: [
          "hirar kusa"
        ],
        yell: [
          "yi ihu"
        ],
        instance: [
          "hirar rami"
        ],
        whisper: [
          "raɗa"
        ],
        reply: [
          "amsa raɗa"
        ],
        squad: [
          "hirar runduna"
        ],
        map: [
          "hirar taswira"
        ],
        team: [
          "hirar ƙungiyar wasa"
        ],
        type: [
          "rubuta kawai"
        ],
        alert: [
          "gargadin farmaki"
        ],
        channel_1: [
          "tashar hira 1"
        ],
        channel_2: [
          "tashar hira 2"
        ],
        channel_3: [
          "tashar hira 3"
        ],
        channel_4: [
          "tashar hira 4"
        ],
        channel_5: [
          "tashar hira 5"
        ],
        guild_one: [
          "hirar ƙungiya 1"
        ],
        guild_two: [
          "hirar ƙungiya 2"
        ],
        guild_three: [
          "hirar ƙungiya 3"
        ],
        guild_four: [
          "hirar ƙungiya 4"
        ],
        guild_five: [
          "hirar ƙungiya 5"
        ],
        guild_six: [
          "hirar ƙungiya 6"
        ]
      },
      haw: {
        party: [
          "kamaʻilio hui liʻiliʻi"
        ],
        raid: [
          "kamaʻilio hoʻouka"
        ],
        guild: [
          "kamaʻilio hui paʻa"
        ],
        officer: [
          "kamaʻilio luna"
        ],
        say: [
          "kamaʻilio kūloko"
        ],
        yell: [
          "hoʻōho"
        ],
        instance: [
          "kamaʻilio o ka lua"
        ],
        whisper: [
          "hāwanawana"
        ],
        reply: [
          "pane i ka hāwanawana"
        ],
        squad: [
          "kamaʻilio pūʻali"
        ],
        map: [
          "kamaʻilio palapala ʻāina"
        ],
        team: [
          "kamaʻilio kime"
        ],
        type: [
          "kikokiko wale nō"
        ],
        alert: [
          "ʻōlelo aʻoaʻo hoʻouka"
        ],
        channel_1: [
          "kahawai kamaʻilio 1"
        ],
        channel_2: [
          "kahawai kamaʻilio 2"
        ],
        channel_3: [
          "kahawai kamaʻilio 3"
        ],
        channel_4: [
          "kahawai kamaʻilio 4"
        ],
        channel_5: [
          "kahawai kamaʻilio 5"
        ],
        guild_one: [
          "kamaʻilio hui paʻa 1"
        ],
        guild_two: [
          "kamaʻilio hui paʻa 2"
        ],
        guild_three: [
          "kamaʻilio hui paʻa 3"
        ],
        guild_four: [
          "kamaʻilio hui paʻa 4"
        ],
        guild_five: [
          "kamaʻilio hui paʻa 5"
        ],
        guild_six: [
          "kamaʻilio hui paʻa 6"
        ]
      },
      he: {
        party: [
          "צ'אט קבוצה"
        ],
        raid: [
          "צ'אט פשיטה"
        ],
        guild: [
          "צ'אט גילדה"
        ],
        officer: [
          "צ'אט קצינים"
        ],
        say: [
          "צ'אט מקומי"
        ],
        yell: [
          "צעק"
        ],
        instance: [
          "צ'אט מופע"
        ],
        whisper: [
          "לחישה"
        ],
        reply: [
          "ענה ללחישה"
        ],
        squad: [
          "צ'אט חוליה"
        ],
        map: [
          "צ'אט מפה"
        ],
        team: [
          "צ'אט צוות"
        ],
        type: [
          "הקלד בלבד"
        ],
        alert: [
          "אזהרת פשיטה"
        ],
        channel_1: [
          "ערוץ צ'אט 1"
        ],
        channel_2: [
          "ערוץ צ'אט 2"
        ],
        channel_3: [
          "ערוץ צ'אט 3"
        ],
        channel_4: [
          "ערוץ צ'אט 4"
        ],
        channel_5: [
          "ערוץ צ'אט 5"
        ],
        guild_one: [
          "צ'אט גילדה 1"
        ],
        guild_two: [
          "צ'אט גילדה 2"
        ],
        guild_three: [
          "צ'אט גילדה 3"
        ],
        guild_four: [
          "צ'אט גילדה 4"
        ],
        guild_five: [
          "צ'אט גילדה 5"
        ],
        guild_six: [
          "צ'אט גילדה 6"
        ]
      },
      hi: {
        party: [
          "ग्रुप चैट"
        ],
        raid: [
          "रेड चैट"
        ],
        guild: [
          "गिल्ड चैट"
        ],
        officer: [
          "अधिकारी चैट"
        ],
        say: [
          "स्थानीय चैट"
        ],
        yell: [
          "चिल्लाओ"
        ],
        instance: [
          "इंस्टेंस चैट"
        ],
        whisper: [
          "फुसफुसाहट"
        ],
        reply: [
          "फुसफुसाहट का जवाब"
        ],
        squad: [
          "दस्ता चैट"
        ],
        map: [
          "नक्शा चैट"
        ],
        team: [
          "टीम चैट"
        ],
        type: [
          "केवल टाइप"
        ],
        alert: [
          "रेड चेतावनी"
        ],
        channel_1: [
          "चैट चैनल 1"
        ],
        channel_2: [
          "चैट चैनल 2"
        ],
        channel_3: [
          "चैट चैनल 3"
        ],
        channel_4: [
          "चैट चैनल 4"
        ],
        channel_5: [
          "चैट चैनल 5"
        ],
        guild_one: [
          "गिल्ड चैट 1"
        ],
        guild_two: [
          "गिल्ड चैट 2"
        ],
        guild_three: [
          "गिल्ड चैट 3"
        ],
        guild_four: [
          "गिल्ड चैट 4"
        ],
        guild_five: [
          "गिल्ड चैट 5"
        ],
        guild_six: [
          "गिल्ड चैट 6"
        ]
      },
      hr: {
        party: [
          "grupni chat"
        ],
        raid: [
          "chat pohoda"
        ],
        guild: [
          "chat ceha"
        ],
        officer: [
          "časnički chat"
        ],
        say: [
          "lokalni chat"
        ],
        yell: [
          "vikni"
        ],
        instance: [
          "chat instance"
        ],
        whisper: [
          "šapat"
        ],
        reply: [
          "odgovori na šapat"
        ],
        squad: [
          "chat odreda"
        ],
        map: [
          "chat karte"
        ],
        team: [
          "timski chat"
        ],
        type: [
          "samo upiši"
        ],
        alert: [
          "upozorenje pohoda"
        ],
        channel_1: [
          "kanal za razgovor 1"
        ],
        channel_2: [
          "kanal za razgovor 2"
        ],
        channel_3: [
          "kanal za razgovor 3"
        ],
        channel_4: [
          "kanal za razgovor 4"
        ],
        channel_5: [
          "kanal za razgovor 5"
        ],
        guild_one: [
          "chat ceha 1"
        ],
        guild_two: [
          "chat ceha 2"
        ],
        guild_three: [
          "chat ceha 3"
        ],
        guild_four: [
          "chat ceha 4"
        ],
        guild_five: [
          "chat ceha 5"
        ],
        guild_six: [
          "chat ceha 6"
        ]
      },
      ht: {
        party: [
          "chat gwoup la"
        ],
        raid: [
          "chat atak la"
        ],
        guild: [
          "chat gild la"
        ],
        officer: [
          "chat ofisye yo"
        ],
        say: [
          "chat lokal"
        ],
        yell: [
          "rele byen fò"
        ],
        instance: [
          "chat enstans lan"
        ],
        whisper: [
          "chichote"
        ],
        reply: [
          "reponn chichotman"
        ],
        squad: [
          "chat eskwadwon an"
        ],
        map: [
          "chat kat la"
        ],
        team: [
          "chat ekip la"
        ],
        type: [
          "sèlman tape"
        ],
        alert: [
          "avètisman atak"
        ],
        channel_1: [
          "chanèl chat 1"
        ],
        channel_2: [
          "chanèl chat 2"
        ],
        channel_3: [
          "chanèl chat 3"
        ],
        channel_4: [
          "chanèl chat 4"
        ],
        channel_5: [
          "chanèl chat 5"
        ],
        guild_one: [
          "chat gild la 1"
        ],
        guild_two: [
          "chat gild la 2"
        ],
        guild_three: [
          "chat gild la 3"
        ],
        guild_four: [
          "chat gild la 4"
        ],
        guild_five: [
          "chat gild la 5"
        ],
        guild_six: [
          "chat gild la 6"
        ]
      },
      hu: {
        party: [
          "csoportcsevegés"
        ],
        raid: [
          "raid csevegés"
        ],
        guild: [
          "céhes csevegés"
        ],
        officer: [
          "tiszti csevegés"
        ],
        say: [
          "helyi csevegés"
        ],
        yell: [
          "kiálts"
        ],
        instance: [
          "példánycsevegés"
        ],
        whisper: [
          "suttogás"
        ],
        reply: [
          "válasz a suttogásra"
        ],
        squad: [
          "osztagcsevegés"
        ],
        map: [
          "térképcsevegés"
        ],
        team: [
          "csapatcsevegés"
        ],
        type: [
          "csak írj"
        ],
        alert: [
          "raid figyelmeztetés"
        ],
        channel_1: [
          "csevegőcsatorna 1"
        ],
        channel_2: [
          "csevegőcsatorna 2"
        ],
        channel_3: [
          "csevegőcsatorna 3"
        ],
        channel_4: [
          "csevegőcsatorna 4"
        ],
        channel_5: [
          "csevegőcsatorna 5"
        ],
        guild_one: [
          "céhes csevegés 1"
        ],
        guild_two: [
          "céhes csevegés 2"
        ],
        guild_three: [
          "céhes csevegés 3"
        ],
        guild_four: [
          "céhes csevegés 4"
        ],
        guild_five: [
          "céhes csevegés 5"
        ],
        guild_six: [
          "céhes csevegés 6"
        ]
      },
      hy: {
        party: [
          "խմբի զրույց"
        ],
        raid: [
          "արշավանքի զրույց"
        ],
        guild: [
          "գիլդիայի զրույց"
        ],
        officer: [
          "սպաների զրույց"
        ],
        say: [
          "տեղական զրույց"
        ],
        yell: [
          "բղավիր"
        ],
        instance: [
          "ինստանսի զրույց"
        ],
        whisper: [
          "շշուկ"
        ],
        reply: [
          "պատասխան շշուկին"
        ],
        squad: [
          "ջոկատի զրույց"
        ],
        map: [
          "քարտեզի զրույց"
        ],
        team: [
          "թիմի զրույց"
        ],
        type: [
          "միայն գրիր"
        ],
        alert: [
          "արշավանքի զգուշացում"
        ],
        channel_1: [
          "զրույցի ալիք 1"
        ],
        channel_2: [
          "զրույցի ալիք 2"
        ],
        channel_3: [
          "զրույցի ալիք 3"
        ],
        channel_4: [
          "զրույցի ալիք 4"
        ],
        channel_5: [
          "զրույցի ալիք 5"
        ],
        guild_one: [
          "գիլդիայի զրույց 1"
        ],
        guild_two: [
          "գիլդիայի զրույց 2"
        ],
        guild_three: [
          "գիլդիայի զրույց 3"
        ],
        guild_four: [
          "գիլդիայի զրույց 4"
        ],
        guild_five: [
          "գիլդիայի զրույց 5"
        ],
        guild_six: [
          "գիլդիայի զրույց 6"
        ]
      },
      id: {
        party: [
          "obrolan grup"
        ],
        raid: [
          "obrolan raid"
        ],
        guild: [
          "obrolan guild"
        ],
        officer: [
          "obrolan perwira"
        ],
        say: [
          "obrolan lokal"
        ],
        yell: [
          "teriak"
        ],
        instance: [
          "obrolan instans"
        ],
        whisper: [
          "bisik"
        ],
        reply: [
          "balas bisikan"
        ],
        squad: [
          "obrolan regu"
        ],
        map: [
          "obrolan peta"
        ],
        team: [
          "obrolan tim"
        ],
        type: [
          "ketik saja"
        ],
        alert: [
          "peringatan raid"
        ],
        channel_1: [
          "kanal obrolan 1"
        ],
        channel_2: [
          "kanal obrolan 2"
        ],
        channel_3: [
          "kanal obrolan 3"
        ],
        channel_4: [
          "kanal obrolan 4"
        ],
        channel_5: [
          "kanal obrolan 5"
        ],
        guild_one: [
          "obrolan guild 1"
        ],
        guild_two: [
          "obrolan guild 2"
        ],
        guild_three: [
          "obrolan guild 3"
        ],
        guild_four: [
          "obrolan guild 4"
        ],
        guild_five: [
          "obrolan guild 5"
        ],
        guild_six: [
          "obrolan guild 6"
        ]
      },
      is: {
        party: [
          "hópspjall"
        ],
        raid: [
          "árásarspjall"
        ],
        guild: [
          "gildisspjall"
        ],
        officer: [
          "foringjaspjall"
        ],
        say: [
          "staðarspjall"
        ],
        yell: [
          "hrópaðu"
        ],
        instance: [
          "tilviksspjall"
        ],
        whisper: [
          "hvísla"
        ],
        reply: [
          "svara hvíslinu"
        ],
        squad: [
          "sveitarspjall"
        ],
        map: [
          "kortaspjall"
        ],
        team: [
          "liðsspjall"
        ],
        type: [
          "skrifa eingöngu"
        ],
        alert: [
          "árásarviðvörun"
        ],
        channel_1: [
          "spjallrás 1"
        ],
        channel_2: [
          "spjallrás 2"
        ],
        channel_3: [
          "spjallrás 3"
        ],
        channel_4: [
          "spjallrás 4"
        ],
        channel_5: [
          "spjallrás 5"
        ],
        guild_one: [
          "gildisspjall 1"
        ],
        guild_two: [
          "gildisspjall 2"
        ],
        guild_three: [
          "gildisspjall 3"
        ],
        guild_four: [
          "gildisspjall 4"
        ],
        guild_five: [
          "gildisspjall 5"
        ],
        guild_six: [
          "gildisspjall 6"
        ]
      },
      it: {
        party: [
          "chat di gruppo"
        ],
        raid: [
          "chat di incursione"
        ],
        guild: [
          "chat di gilda"
        ],
        officer: [
          "chat degli ufficiali"
        ],
        say: [
          "chat locale"
        ],
        yell: [
          "grida"
        ],
        instance: [
          "chat di istanza"
        ],
        whisper: [
          "sussurra"
        ],
        reply: [
          "rispondi al sussurro"
        ],
        squad: [
          "chat di squadrone"
        ],
        map: [
          "chat della mappa"
        ],
        team: [
          "chat di squadra"
        ],
        type: [
          "scrivi soltanto"
        ],
        alert: [
          "avviso incursione"
        ],
        channel_1: [
          "canale di chat 1"
        ],
        channel_2: [
          "canale di chat 2"
        ],
        channel_3: [
          "canale di chat 3"
        ],
        channel_4: [
          "canale di chat 4"
        ],
        channel_5: [
          "canale di chat 5"
        ],
        guild_one: [
          "chat di gilda 1"
        ],
        guild_two: [
          "chat di gilda 2"
        ],
        guild_three: [
          "chat di gilda 3"
        ],
        guild_four: [
          "chat di gilda 4"
        ],
        guild_five: [
          "chat di gilda 5"
        ],
        guild_six: [
          "chat di gilda 6"
        ]
      },
      ja: {
        party: [
          "パーティーチャット",
          "パーティー"
        ],
        raid: [
          "レイドチャット",
          "レイド"
        ],
        guild: [
          "ギルドチャット",
          "ギルド"
        ],
        officer: [
          "オフィサーチャット"
        ],
        say: [
          "ローカルチャット"
        ],
        yell: [
          "叫ぶ"
        ],
        instance: [
          "インスタンスチャット"
        ],
        whisper: [
          "ささやき"
        ],
        reply: [
          "ささやきに返信"
        ],
        squad: [
          "スクワッドチャット"
        ],
        map: [
          "マップチャット"
        ],
        team: [
          "チームチャット"
        ],
        type: [
          "入力のみ"
        ],
        alert: [
          "レイド警告"
        ],
        channel_1: [
          "チャットチャンネル 1",
          "チャットチャンネル1"
        ],
        channel_2: [
          "チャットチャンネル 2",
          "チャットチャンネル2"
        ],
        channel_3: [
          "チャットチャンネル 3",
          "チャットチャンネル3"
        ],
        channel_4: [
          "チャットチャンネル 4",
          "チャットチャンネル4"
        ],
        channel_5: [
          "チャットチャンネル 5",
          "チャットチャンネル5"
        ],
        guild_one: [
          "ギルドチャット 1",
          "ギルドチャット1"
        ],
        guild_two: [
          "ギルドチャット 2",
          "ギルドチャット2"
        ],
        guild_three: [
          "ギルドチャット 3",
          "ギルドチャット3"
        ],
        guild_four: [
          "ギルドチャット 4",
          "ギルドチャット4"
        ],
        guild_five: [
          "ギルドチャット 5",
          "ギルドチャット5"
        ],
        guild_six: [
          "ギルドチャット 6",
          "ギルドチャット6"
        ]
      },
      jw: {
        party: [
          "obrolan grup"
        ],
        raid: [
          "obrolan serbuan"
        ],
        guild: [
          "obrolan gilda"
        ],
        officer: [
          "obrolan perwira"
        ],
        say: [
          "obrolan lokal"
        ],
        yell: [
          "mbengok"
        ],
        instance: [
          "obrolan instans"
        ],
        whisper: [
          "bisik"
        ],
        reply: [
          "wangsulana bisikan"
        ],
        squad: [
          "obrolan regu"
        ],
        map: [
          "obrolan peta"
        ],
        team: [
          "obrolan tim"
        ],
        type: [
          "ngetik wae"
        ],
        alert: [
          "peringatan serbuan"
        ],
        channel_1: [
          "saluran obrolan 1"
        ],
        channel_2: [
          "saluran obrolan 2"
        ],
        channel_3: [
          "saluran obrolan 3"
        ],
        channel_4: [
          "saluran obrolan 4"
        ],
        channel_5: [
          "saluran obrolan 5"
        ],
        guild_one: [
          "obrolan gilda 1"
        ],
        guild_two: [
          "obrolan gilda 2"
        ],
        guild_three: [
          "obrolan gilda 3"
        ],
        guild_four: [
          "obrolan gilda 4"
        ],
        guild_five: [
          "obrolan gilda 5"
        ],
        guild_six: [
          "obrolan gilda 6"
        ]
      },
      ka: {
        party: [
          "ჯგუფის ჩატი"
        ],
        raid: [
          "რეიდის ჩატი"
        ],
        guild: [
          "გილდიის ჩატი"
        ],
        officer: [
          "ოფიცრების ჩატი"
        ],
        say: [
          "ადგილობრივი ჩატი"
        ],
        yell: [
          "იყვირე"
        ],
        instance: [
          "ინსტანსის ჩატი"
        ],
        whisper: [
          "ჩურჩული"
        ],
        reply: [
          "ჩურჩულზე პასუხი"
        ],
        squad: [
          "რაზმის ჩატი"
        ],
        map: [
          "რუკის ჩატი"
        ],
        team: [
          "გუნდის ჩატი"
        ],
        type: [
          "მხოლოდ აკრეფა"
        ],
        alert: [
          "რეიდის გაფრთხილება"
        ],
        channel_1: [
          "ჩატის არხი 1"
        ],
        channel_2: [
          "ჩატის არხი 2"
        ],
        channel_3: [
          "ჩატის არხი 3"
        ],
        channel_4: [
          "ჩატის არხი 4"
        ],
        channel_5: [
          "ჩატის არხი 5"
        ],
        guild_one: [
          "გილდიის ჩატი 1"
        ],
        guild_two: [
          "გილდიის ჩატი 2"
        ],
        guild_three: [
          "გილდიის ჩატი 3"
        ],
        guild_four: [
          "გილდიის ჩატი 4"
        ],
        guild_five: [
          "გილდიის ჩატი 5"
        ],
        guild_six: [
          "გილდიის ჩატი 6"
        ]
      },
      kk: {
        party: [
          "топ чаты"
        ],
        raid: [
          "рейд чаты"
        ],
        guild: [
          "гильдия чаты"
        ],
        officer: [
          "офицерлер чаты"
        ],
        say: [
          "жергілікті чат"
        ],
        yell: [
          "айқайла"
        ],
        instance: [
          "инстанс чаты"
        ],
        whisper: [
          "сыбыр"
        ],
        reply: [
          "сыбырға жауап"
        ],
        squad: [
          "жасақ чаты"
        ],
        map: [
          "карта чаты"
        ],
        team: [
          "команда чаты"
        ],
        type: [
          "тек жаз"
        ],
        alert: [
          "рейд ескертуі"
        ],
        channel_1: [
          "чат арнасы 1"
        ],
        channel_2: [
          "чат арнасы 2"
        ],
        channel_3: [
          "чат арнасы 3"
        ],
        channel_4: [
          "чат арнасы 4"
        ],
        channel_5: [
          "чат арнасы 5"
        ],
        guild_one: [
          "гильдия чаты 1"
        ],
        guild_two: [
          "гильдия чаты 2"
        ],
        guild_three: [
          "гильдия чаты 3"
        ],
        guild_four: [
          "гильдия чаты 4"
        ],
        guild_five: [
          "гильдия чаты 5"
        ],
        guild_six: [
          "гильдия чаты 6"
        ]
      },
      km: {
        party: [
          "ជជែកក្រុម"
        ],
        raid: [
          "ជជែកវាយឆ្មក់"
        ],
        guild: [
          "ជជែកសមាគម"
        ],
        officer: [
          "ជជែកមន្ត្រី"
        ],
        say: [
          "ជជែកក្នុងតំបន់"
        ],
        yell: [
          "ស្រែក"
        ],
        instance: [
          "ជជែកអ៊ីនស្តង់"
        ],
        whisper: [
          "ខ្សឹប"
        ],
        reply: [
          "ឆ្លើយខ្សឹប"
        ],
        squad: [
          "ជជែកកង"
        ],
        map: [
          "ជជែកផែនទី"
        ],
        team: [
          "ជជែកក្រុមប្រកួត"
        ],
        type: [
          "វាយអក្សរប៉ុណ្ណោះ"
        ],
        alert: [
          "ព្រមានវាយឆ្មក់"
        ],
        channel_1: [
          "ឆានែលជជែក 1"
        ],
        channel_2: [
          "ឆានែលជជែក 2"
        ],
        channel_3: [
          "ឆានែលជជែក 3"
        ],
        channel_4: [
          "ឆានែលជជែក 4"
        ],
        channel_5: [
          "ឆានែលជជែក 5"
        ],
        guild_one: [
          "ជជែកសមាគម 1"
        ],
        guild_two: [
          "ជជែកសមាគម 2"
        ],
        guild_three: [
          "ជជែកសមាគម 3"
        ],
        guild_four: [
          "ជជែកសមាគម 4"
        ],
        guild_five: [
          "ជជែកសមាគម 5"
        ],
        guild_six: [
          "ជជែកសមាគម 6"
        ]
      },
      kn: {
        party: [
          "ಗುಂಪಿನ ಚಾಟ್"
        ],
        raid: [
          "ರೇಡ್ ಚಾಟ್"
        ],
        guild: [
          "ಗಿಲ್ಡ್ ಚಾಟ್"
        ],
        officer: [
          "ಅಧಿಕಾರಿ ಚಾಟ್"
        ],
        say: [
          "ಸ್ಥಳೀಯ ಚಾಟ್"
        ],
        yell: [
          "ಕೂಗು"
        ],
        instance: [
          "ಇನ್‌ಸ್ಟಾನ್ಸ್ ಚಾಟ್"
        ],
        whisper: [
          "ಪಿಸುಮಾತು"
        ],
        reply: [
          "ಪಿಸುಮಾತಿಗೆ ಉತ್ತರ"
        ],
        squad: [
          "ಪಡೆಯ ಚಾಟ್"
        ],
        map: [
          "ನಕ್ಷೆ ಚಾಟ್"
        ],
        team: [
          "ತಂಡದ ಚಾಟ್"
        ],
        type: [
          "ಟೈಪ್ ಮಾತ್ರ"
        ],
        alert: [
          "ರೇಡ್ ಎಚ್ಚರಿಕೆ"
        ],
        channel_1: [
          "ಚಾಟ್ ಚಾನೆಲ್ 1"
        ],
        channel_2: [
          "ಚಾಟ್ ಚಾನೆಲ್ 2"
        ],
        channel_3: [
          "ಚಾಟ್ ಚಾನೆಲ್ 3"
        ],
        channel_4: [
          "ಚಾಟ್ ಚಾನೆಲ್ 4"
        ],
        channel_5: [
          "ಚಾಟ್ ಚಾನೆಲ್ 5"
        ],
        guild_one: [
          "ಗಿಲ್ಡ್ ಚಾಟ್ 1"
        ],
        guild_two: [
          "ಗಿಲ್ಡ್ ಚಾಟ್ 2"
        ],
        guild_three: [
          "ಗಿಲ್ಡ್ ಚಾಟ್ 3"
        ],
        guild_four: [
          "ಗಿಲ್ಡ್ ಚಾಟ್ 4"
        ],
        guild_five: [
          "ಗಿಲ್ಡ್ ಚಾಟ್ 5"
        ],
        guild_six: [
          "ಗಿಲ್ಡ್ ಚಾಟ್ 6"
        ]
      },
      ko: {
        party: [
          "파티 채팅",
          "파티"
        ],
        raid: [
          "공격대 채팅",
          "공격대"
        ],
        guild: [
          "길드 채팅",
          "길드"
        ],
        officer: [
          "관리자 채팅"
        ],
        say: [
          "지역 채팅"
        ],
        yell: [
          "외치기"
        ],
        instance: [
          "인스턴스 채팅"
        ],
        whisper: [
          "귓속말"
        ],
        reply: [
          "귓속말 답장"
        ],
        squad: [
          "분대 채팅"
        ],
        map: [
          "지도 채팅"
        ],
        team: [
          "팀 채팅"
        ],
        type: [
          "입력만"
        ],
        alert: [
          "공격대 경보"
        ],
        channel_1: [
          "채팅 채널 1"
        ],
        channel_2: [
          "채팅 채널 2"
        ],
        channel_3: [
          "채팅 채널 3"
        ],
        channel_4: [
          "채팅 채널 4"
        ],
        channel_5: [
          "채팅 채널 5"
        ],
        guild_one: [
          "길드 채팅 1"
        ],
        guild_two: [
          "길드 채팅 2"
        ],
        guild_three: [
          "길드 채팅 3"
        ],
        guild_four: [
          "길드 채팅 4"
        ],
        guild_five: [
          "길드 채팅 5"
        ],
        guild_six: [
          "길드 채팅 6"
        ]
      },
      la: {
        party: [
          "colloquium gregis"
        ],
        raid: [
          "colloquium incursionis"
        ],
        guild: [
          "colloquium sodalitatis"
        ],
        officer: [
          "colloquium praefectorum"
        ],
        say: [
          "colloquium locale"
        ],
        yell: [
          "clama"
        ],
        instance: [
          "colloquium instantiae"
        ],
        whisper: [
          "susurrus"
        ],
        reply: [
          "responde susurro"
        ],
        squad: [
          "colloquium turmae"
        ],
        map: [
          "colloquium tabulae"
        ],
        team: [
          "colloquium manipuli"
        ],
        type: [
          "tantum scribe"
        ],
        alert: [
          "monitum incursionis"
        ],
        channel_1: [
          "canalis colloquii 1"
        ],
        channel_2: [
          "canalis colloquii 2"
        ],
        channel_3: [
          "canalis colloquii 3"
        ],
        channel_4: [
          "canalis colloquii 4"
        ],
        channel_5: [
          "canalis colloquii 5"
        ],
        guild_one: [
          "colloquium sodalitatis 1"
        ],
        guild_two: [
          "colloquium sodalitatis 2"
        ],
        guild_three: [
          "colloquium sodalitatis 3"
        ],
        guild_four: [
          "colloquium sodalitatis 4"
        ],
        guild_five: [
          "colloquium sodalitatis 5"
        ],
        guild_six: [
          "colloquium sodalitatis 6"
        ]
      },
      lb: {
        party: [
          "gruppechat"
        ],
        raid: [
          "raidchat"
        ],
        guild: [
          "gildechat"
        ],
        officer: [
          "offizéierschat"
        ],
        say: [
          "lokale chat"
        ],
        yell: [
          "ruff"
        ],
        instance: [
          "instanzchat"
        ],
        whisper: [
          "flüsteren"
        ],
        reply: [
          "äntwert op flüsteren"
        ],
        squad: [
          "truppchat"
        ],
        map: [
          "kaartechat"
        ],
        team: [
          "teamchat"
        ],
        type: [
          "just tippen"
        ],
        alert: [
          "raidwarnung"
        ],
        channel_1: [
          "chatkanal 1"
        ],
        channel_2: [
          "chatkanal 2"
        ],
        channel_3: [
          "chatkanal 3"
        ],
        channel_4: [
          "chatkanal 4"
        ],
        channel_5: [
          "chatkanal 5"
        ],
        guild_one: [
          "gildechat 1"
        ],
        guild_two: [
          "gildechat 2"
        ],
        guild_three: [
          "gildechat 3"
        ],
        guild_four: [
          "gildechat 4"
        ],
        guild_five: [
          "gildechat 5"
        ],
        guild_six: [
          "gildechat 6"
        ]
      },
      ln: {
        party: [
          "lisolo ya etuluku"
        ],
        raid: [
          "lisolo ya etumba"
        ],
        guild: [
          "lisolo ya lisanga"
        ],
        officer: [
          "lisolo ya bakambi"
        ],
        say: [
          "lisolo ya esika"
        ],
        yell: [
          "gangá"
        ],
        instance: [
          "lisolo ya libulu"
        ],
        whisper: [
          "loba na nkuku"
        ],
        reply: [
          "yanolá na nkuku"
        ],
        squad: [
          "lisolo ya ekipi moke"
        ],
        map: [
          "lisolo ya karte"
        ],
        team: [
          "lisolo ya ekipi"
        ],
        type: [
          "komá kaka"
        ],
        alert: [
          "kebisi ya etumba"
        ],
        channel_1: [
          "nzela ya lisolo 1"
        ],
        channel_2: [
          "nzela ya lisolo 2"
        ],
        channel_3: [
          "nzela ya lisolo 3"
        ],
        channel_4: [
          "nzela ya lisolo 4"
        ],
        channel_5: [
          "nzela ya lisolo 5"
        ],
        guild_one: [
          "lisolo ya lisanga 1"
        ],
        guild_two: [
          "lisolo ya lisanga 2"
        ],
        guild_three: [
          "lisolo ya lisanga 3"
        ],
        guild_four: [
          "lisolo ya lisanga 4"
        ],
        guild_five: [
          "lisolo ya lisanga 5"
        ],
        guild_six: [
          "lisolo ya lisanga 6"
        ]
      },
      lo: {
        party: [
          "ສົນທະນາກຸ່ມ"
        ],
        raid: [
          "ສົນທະນາໂຈມຕີ"
        ],
        guild: [
          "ສົນທະນາສະມາຄົມ"
        ],
        officer: [
          "ສົນທະນາເຈົ້າໜ້າທີ່"
        ],
        say: [
          "ສົນທະນາທ້ອງຖິ່ນ"
        ],
        yell: [
          "ຮ້ອງດັງ"
        ],
        instance: [
          "ສົນທະນາອິນສະແຕນ"
        ],
        whisper: [
          "ກະຊິບ"
        ],
        reply: [
          "ຕອບກະຊິບ"
        ],
        squad: [
          "ສົນທະນາກອງ"
        ],
        map: [
          "ສົນທະນາແຜນທີ່"
        ],
        team: [
          "ສົນທະນາທີມ"
        ],
        type: [
          "ພິມເທົ່ານັ້ນ"
        ],
        alert: [
          "ເຕືອນການໂຈມຕີ"
        ],
        channel_1: [
          "ຊ່ອງສົນທະນາ 1"
        ],
        channel_2: [
          "ຊ່ອງສົນທະນາ 2"
        ],
        channel_3: [
          "ຊ່ອງສົນທະນາ 3"
        ],
        channel_4: [
          "ຊ່ອງສົນທະນາ 4"
        ],
        channel_5: [
          "ຊ່ອງສົນທະນາ 5"
        ],
        guild_one: [
          "ສົນທະນາສະມາຄົມ 1"
        ],
        guild_two: [
          "ສົນທະນາສະມາຄົມ 2"
        ],
        guild_three: [
          "ສົນທະນາສະມາຄົມ 3"
        ],
        guild_four: [
          "ສົນທະນາສະມາຄົມ 4"
        ],
        guild_five: [
          "ສົນທະນາສະມາຄົມ 5"
        ],
        guild_six: [
          "ສົນທະນາສະມາຄົມ 6"
        ]
      },
      lt: {
        party: [
          "grupės pokalbis"
        ],
        raid: [
          "reido pokalbis"
        ],
        guild: [
          "gildijos pokalbis"
        ],
        officer: [
          "karininkų pokalbis"
        ],
        say: [
          "vietinis pokalbis"
        ],
        yell: [
          "šauk"
        ],
        instance: [
          "požemio pokalbis"
        ],
        whisper: [
          "šnabždesys"
        ],
        reply: [
          "atsakyti į šnabždesį"
        ],
        squad: [
          "būrio pokalbis"
        ],
        map: [
          "žemėlapio pokalbis"
        ],
        team: [
          "komandos pokalbis"
        ],
        type: [
          "tik rašyti"
        ],
        alert: [
          "reido įspėjimas"
        ],
        channel_1: [
          "pokalbių kanalas 1"
        ],
        channel_2: [
          "pokalbių kanalas 2"
        ],
        channel_3: [
          "pokalbių kanalas 3"
        ],
        channel_4: [
          "pokalbių kanalas 4"
        ],
        channel_5: [
          "pokalbių kanalas 5"
        ],
        guild_one: [
          "gildijos pokalbis 1"
        ],
        guild_two: [
          "gildijos pokalbis 2"
        ],
        guild_three: [
          "gildijos pokalbis 3"
        ],
        guild_four: [
          "gildijos pokalbis 4"
        ],
        guild_five: [
          "gildijos pokalbis 5"
        ],
        guild_six: [
          "gildijos pokalbis 6"
        ]
      },
      lv: {
        party: [
          "grupas tērzēšana"
        ],
        raid: [
          "reida tērzēšana"
        ],
        guild: [
          "ģildes tērzēšana"
        ],
        officer: [
          "virsnieku tērzēšana"
        ],
        say: [
          "vietējā tērzēšana"
        ],
        yell: [
          "kliedz"
        ],
        instance: [
          "instances tērzēšana"
        ],
        whisper: [
          "čuksts"
        ],
        reply: [
          "atbildi uz čukstu"
        ],
        squad: [
          "vienības tērzēšana"
        ],
        map: [
          "kartes tērzēšana"
        ],
        team: [
          "komandas tērzēšana"
        ],
        type: [
          "tikai raksti"
        ],
        alert: [
          "reida brīdinājums"
        ],
        channel_1: [
          "tērzēšanas kanāls 1"
        ],
        channel_2: [
          "tērzēšanas kanāls 2"
        ],
        channel_3: [
          "tērzēšanas kanāls 3"
        ],
        channel_4: [
          "tērzēšanas kanāls 4"
        ],
        channel_5: [
          "tērzēšanas kanāls 5"
        ],
        guild_one: [
          "ģildes tērzēšana 1"
        ],
        guild_two: [
          "ģildes tērzēšana 2"
        ],
        guild_three: [
          "ģildes tērzēšana 3"
        ],
        guild_four: [
          "ģildes tērzēšana 4"
        ],
        guild_five: [
          "ģildes tērzēšana 5"
        ],
        guild_six: [
          "ģildes tērzēšana 6"
        ]
      },
      mg: {
        party: [
          "resaky ny vondrona"
        ],
        raid: [
          "resaky ny fanafihana"
        ],
        guild: [
          "resaky ny fikambanana"
        ],
        officer: [
          "resaky ny mpifehy"
        ],
        say: [
          "resaka eto an-toerana"
        ],
        yell: [
          "miantsoa"
        ],
        instance: [
          "resaky ny anaty zohy"
        ],
        whisper: [
          "bitsika"
        ],
        reply: [
          "valio ny bitsika"
        ],
        squad: [
          "resaky ny andiany"
        ],
        map: [
          "resaky ny sarintany"
        ],
        team: [
          "resaky ny ekipa"
        ],
        type: [
          "soraty fotsiny"
        ],
        alert: [
          "fampitandremana fanafihana"
        ],
        channel_1: [
          "fantsona firesahana 1"
        ],
        channel_2: [
          "fantsona firesahana 2"
        ],
        channel_3: [
          "fantsona firesahana 3"
        ],
        channel_4: [
          "fantsona firesahana 4"
        ],
        channel_5: [
          "fantsona firesahana 5"
        ],
        guild_one: [
          "resaky ny fikambanana 1"
        ],
        guild_two: [
          "resaky ny fikambanana 2"
        ],
        guild_three: [
          "resaky ny fikambanana 3"
        ],
        guild_four: [
          "resaky ny fikambanana 4"
        ],
        guild_five: [
          "resaky ny fikambanana 5"
        ],
        guild_six: [
          "resaky ny fikambanana 6"
        ]
      },
      mi: {
        party: [
          "kōrero rōpū"
        ],
        raid: [
          "kōrero huaki"
        ],
        guild: [
          "kōrero kāhui"
        ],
        officer: [
          "kōrero āpiha"
        ],
        say: [
          "kōrero ā-rohe"
        ],
        yell: [
          "karanga"
        ],
        instance: [
          "kōrero wāhi motuhake"
        ],
        whisper: [
          "komuhumuhu"
        ],
        reply: [
          "whakautu komuhumuhu"
        ],
        squad: [
          "kōrero tira"
        ],
        map: [
          "kōrero mahere"
        ],
        team: [
          "kōrero tīma"
        ],
        type: [
          "patopato anake"
        ],
        alert: [
          "whakatūpato huaki"
        ],
        channel_1: [
          "hongere kōrerorero 1"
        ],
        channel_2: [
          "hongere kōrerorero 2"
        ],
        channel_3: [
          "hongere kōrerorero 3"
        ],
        channel_4: [
          "hongere kōrerorero 4"
        ],
        channel_5: [
          "hongere kōrerorero 5"
        ],
        guild_one: [
          "kōrero kāhui 1"
        ],
        guild_two: [
          "kōrero kāhui 2"
        ],
        guild_three: [
          "kōrero kāhui 3"
        ],
        guild_four: [
          "kōrero kāhui 4"
        ],
        guild_five: [
          "kōrero kāhui 5"
        ],
        guild_six: [
          "kōrero kāhui 6"
        ]
      },
      mk: {
        party: [
          "групен разговор"
        ],
        raid: [
          "разговор за рација"
        ],
        guild: [
          "разговор на еснафот"
        ],
        officer: [
          "офицерски разговор"
        ],
        say: [
          "локален разговор"
        ],
        yell: [
          "извикај"
        ],
        instance: [
          "разговор во инстанца"
        ],
        whisper: [
          "шепот"
        ],
        reply: [
          "одговори на шепот"
        ],
        squad: [
          "разговор на одредот"
        ],
        map: [
          "разговор на картата"
        ],
        team: [
          "тимски разговор"
        ],
        type: [
          "само пишувај"
        ],
        alert: [
          "предупредување за рација"
        ],
        channel_1: [
          "канал за разговор 1"
        ],
        channel_2: [
          "канал за разговор 2"
        ],
        channel_3: [
          "канал за разговор 3"
        ],
        channel_4: [
          "канал за разговор 4"
        ],
        channel_5: [
          "канал за разговор 5"
        ],
        guild_one: [
          "разговор на еснафот 1"
        ],
        guild_two: [
          "разговор на еснафот 2"
        ],
        guild_three: [
          "разговор на еснафот 3"
        ],
        guild_four: [
          "разговор на еснафот 4"
        ],
        guild_five: [
          "разговор на еснафот 5"
        ],
        guild_six: [
          "разговор на еснафот 6"
        ]
      },
      ml: {
        party: [
          "ഗ്രൂപ്പ് ചാറ്റ്"
        ],
        raid: [
          "റെയ്ഡ് ചാറ്റ്"
        ],
        guild: [
          "ഗിൽഡ് ചാറ്റ്"
        ],
        officer: [
          "ഓഫീസർ ചാറ്റ്"
        ],
        say: [
          "പ്രാദേശിക ചാറ്റ്"
        ],
        yell: [
          "ഉറക്കെ വിളിക്കൂ"
        ],
        instance: [
          "ഇൻസ്റ്റൻസ് ചാറ്റ്"
        ],
        whisper: [
          "സ്വകാര്യം"
        ],
        reply: [
          "സ്വകാര്യത്തിന് മറുപടി"
        ],
        squad: [
          "സ്ക്വാഡ് ചാറ്റ്"
        ],
        map: [
          "മാപ്പ് ചാറ്റ്"
        ],
        team: [
          "ടീം ചാറ്റ്"
        ],
        type: [
          "ടൈപ്പ് മാത്രം"
        ],
        alert: [
          "റെയ്ഡ് മുന്നറിയിപ്പ്"
        ],
        channel_1: [
          "ചാറ്റ് ചാനൽ 1"
        ],
        channel_2: [
          "ചാറ്റ് ചാനൽ 2"
        ],
        channel_3: [
          "ചാറ്റ് ചാനൽ 3"
        ],
        channel_4: [
          "ചാറ്റ് ചാനൽ 4"
        ],
        channel_5: [
          "ചാറ്റ് ചാനൽ 5"
        ],
        guild_one: [
          "ഗിൽഡ് ചാറ്റ് 1"
        ],
        guild_two: [
          "ഗിൽഡ് ചാറ്റ് 2"
        ],
        guild_three: [
          "ഗിൽഡ് ചാറ്റ് 3"
        ],
        guild_four: [
          "ഗിൽഡ് ചാറ്റ് 4"
        ],
        guild_five: [
          "ഗിൽഡ് ചാറ്റ് 5"
        ],
        guild_six: [
          "ഗിൽഡ് ചാറ്റ് 6"
        ]
      },
      mn: {
        party: [
          "бүлгийн чат"
        ],
        raid: [
          "дайралтын чат"
        ],
        guild: [
          "гилдийн чат"
        ],
        officer: [
          "офицерын чат"
        ],
        say: [
          "орон нутгийн чат"
        ],
        yell: [
          "хашгир"
        ],
        instance: [
          "инстансын чат"
        ],
        whisper: [
          "шивнээ"
        ],
        reply: [
          "шивнээнд хариулах"
        ],
        squad: [
          "отрядын чат"
        ],
        map: [
          "газрын зургийн чат"
        ],
        team: [
          "багийн чат"
        ],
        type: [
          "зөвхөн бич"
        ],
        alert: [
          "дайралтын анхааруулга"
        ],
        channel_1: [
          "чат суваг 1"
        ],
        channel_2: [
          "чат суваг 2"
        ],
        channel_3: [
          "чат суваг 3"
        ],
        channel_4: [
          "чат суваг 4"
        ],
        channel_5: [
          "чат суваг 5"
        ],
        guild_one: [
          "гилдийн чат 1"
        ],
        guild_two: [
          "гилдийн чат 2"
        ],
        guild_three: [
          "гилдийн чат 3"
        ],
        guild_four: [
          "гилдийн чат 4"
        ],
        guild_five: [
          "гилдийн чат 5"
        ],
        guild_six: [
          "гилдийн чат 6"
        ]
      },
      mr: {
        party: [
          "गट चॅट"
        ],
        raid: [
          "रेड चॅट"
        ],
        guild: [
          "गिल्ड चॅट"
        ],
        officer: [
          "अधिकारी चॅट"
        ],
        say: [
          "स्थानिक चॅट"
        ],
        yell: [
          "ओरडा"
        ],
        instance: [
          "इन्स्टन्स चॅट"
        ],
        whisper: [
          "कुजबुज"
        ],
        reply: [
          "कुजबुजीला उत्तर"
        ],
        squad: [
          "तुकडी चॅट"
        ],
        map: [
          "नकाशा चॅट"
        ],
        team: [
          "संघ चॅट"
        ],
        type: [
          "फक्त टाइप करा"
        ],
        alert: [
          "रेड इशारा"
        ],
        channel_1: [
          "चॅट चॅनेल 1"
        ],
        channel_2: [
          "चॅट चॅनेल 2"
        ],
        channel_3: [
          "चॅट चॅनेल 3"
        ],
        channel_4: [
          "चॅट चॅनेल 4"
        ],
        channel_5: [
          "चॅट चॅनेल 5"
        ],
        guild_one: [
          "गिल्ड चॅट 1"
        ],
        guild_two: [
          "गिल्ड चॅट 2"
        ],
        guild_three: [
          "गिल्ड चॅट 3"
        ],
        guild_four: [
          "गिल्ड चॅट 4"
        ],
        guild_five: [
          "गिल्ड चॅट 5"
        ],
        guild_six: [
          "गिल्ड चॅट 6"
        ]
      },
      ms: {
        party: [
          "sembang kumpulan"
        ],
        raid: [
          "sembang serbuan"
        ],
        guild: [
          "sembang persatuan"
        ],
        officer: [
          "sembang pegawai"
        ],
        say: [
          "sembang setempat"
        ],
        yell: [
          "jerit"
        ],
        instance: [
          "sembang instans"
        ],
        whisper: [
          "bisik"
        ],
        reply: [
          "balas bisikan"
        ],
        squad: [
          "sembang skuad"
        ],
        map: [
          "sembang peta"
        ],
        team: [
          "sembang pasukan"
        ],
        type: [
          "taip sahaja"
        ],
        alert: [
          "amaran serbuan"
        ],
        channel_1: [
          "saluran sembang 1"
        ],
        channel_2: [
          "saluran sembang 2"
        ],
        channel_3: [
          "saluran sembang 3"
        ],
        channel_4: [
          "saluran sembang 4"
        ],
        channel_5: [
          "saluran sembang 5"
        ],
        guild_one: [
          "sembang persatuan 1"
        ],
        guild_two: [
          "sembang persatuan 2"
        ],
        guild_three: [
          "sembang persatuan 3"
        ],
        guild_four: [
          "sembang persatuan 4"
        ],
        guild_five: [
          "sembang persatuan 5"
        ],
        guild_six: [
          "sembang persatuan 6"
        ]
      },
      mt: {
        party: [
          "chat tal-grupp"
        ],
        raid: [
          "chat tar-rejd"
        ],
        guild: [
          "chat tax-xirka"
        ],
        officer: [
          "chat tal-uffiċjali"
        ],
        say: [
          "chat lokali"
        ],
        yell: [
          "għajjat"
        ],
        instance: [
          "chat tal-istanza"
        ],
        whisper: [
          "tpespis"
        ],
        reply: [
          "wieġeb għat-tpespis"
        ],
        squad: [
          "chat tal-iskwadra"
        ],
        map: [
          "chat tal-mappa"
        ],
        team: [
          "chat tat-tim"
        ],
        type: [
          "ittajpja biss"
        ],
        alert: [
          "twissija tar-rejd"
        ],
        channel_1: [
          "kanal taċ-chat 1"
        ],
        channel_2: [
          "kanal taċ-chat 2"
        ],
        channel_3: [
          "kanal taċ-chat 3"
        ],
        channel_4: [
          "kanal taċ-chat 4"
        ],
        channel_5: [
          "kanal taċ-chat 5"
        ],
        guild_one: [
          "chat tax-xirka 1"
        ],
        guild_two: [
          "chat tax-xirka 2"
        ],
        guild_three: [
          "chat tax-xirka 3"
        ],
        guild_four: [
          "chat tax-xirka 4"
        ],
        guild_five: [
          "chat tax-xirka 5"
        ],
        guild_six: [
          "chat tax-xirka 6"
        ]
      },
      my: {
        party: [
          "အုပ်စုစကားဝိုင်း"
        ],
        raid: [
          "စီးနင်းတိုက်ခိုက်မှုစကားဝိုင်း"
        ],
        guild: [
          "အသင်းစကားဝိုင်း"
        ],
        officer: [
          "အရာရှိစကားဝိုင်း"
        ],
        say: [
          "ဒေသတွင်းစကားဝိုင်း"
        ],
        yell: [
          "အော်ပြော"
        ],
        instance: [
          "အင်စတန့်စကားဝိုင်း"
        ],
        whisper: [
          "တိုးတိုးပြော"
        ],
        reply: [
          "တိုးတိုးပြောတာကိုပြန်ဖြေ"
        ],
        squad: [
          "တပ်စုစကားဝိုင်း"
        ],
        map: [
          "မြေပုံစကားဝိုင်း"
        ],
        team: [
          "အဖွဲ့စကားဝိုင်း"
        ],
        type: [
          "စာရိုက်ရုံ"
        ],
        alert: [
          "စီးနင်းတိုက်ခိုက်မှုသတိပေးချက်"
        ],
        channel_1: [
          "စကားပြောချန်နယ် 1"
        ],
        channel_2: [
          "စကားပြောချန်နယ် 2"
        ],
        channel_3: [
          "စကားပြောချန်နယ် 3"
        ],
        channel_4: [
          "စကားပြောချန်နယ် 4"
        ],
        channel_5: [
          "စကားပြောချန်နယ် 5"
        ],
        guild_one: [
          "အသင်းစကားဝိုင်း 1"
        ],
        guild_two: [
          "အသင်းစကားဝိုင်း 2"
        ],
        guild_three: [
          "အသင်းစကားဝိုင်း 3"
        ],
        guild_four: [
          "အသင်းစကားဝိုင်း 4"
        ],
        guild_five: [
          "အသင်းစကားဝိုင်း 5"
        ],
        guild_six: [
          "အသင်းစကားဝိုင်း 6"
        ]
      },
      ne: {
        party: [
          "समूह च्याट"
        ],
        raid: [
          "रेड च्याट"
        ],
        guild: [
          "गिल्ड च्याट"
        ],
        officer: [
          "अधिकारी च्याट"
        ],
        say: [
          "स्थानीय च्याट"
        ],
        yell: [
          "कराऊ"
        ],
        instance: [
          "इन्स्टेन्स च्याट"
        ],
        whisper: [
          "फुसफुस"
        ],
        reply: [
          "फुसफुसको जवाफ"
        ],
        squad: [
          "दस्ता च्याट"
        ],
        map: [
          "नक्सा च्याट"
        ],
        team: [
          "टोली च्याट"
        ],
        type: [
          "टाइप मात्र"
        ],
        alert: [
          "रेड चेतावनी"
        ],
        channel_1: [
          "च्याट च्यानल 1"
        ],
        channel_2: [
          "च्याट च्यानल 2"
        ],
        channel_3: [
          "च्याट च्यानल 3"
        ],
        channel_4: [
          "च्याट च्यानल 4"
        ],
        channel_5: [
          "च्याट च्यानल 5"
        ],
        guild_one: [
          "गिल्ड च्याट 1"
        ],
        guild_two: [
          "गिल्ड च्याट 2"
        ],
        guild_three: [
          "गिल्ड च्याट 3"
        ],
        guild_four: [
          "गिल्ड च्याट 4"
        ],
        guild_five: [
          "गिल्ड च्याट 5"
        ],
        guild_six: [
          "गिल्ड च्याट 6"
        ]
      },
      nl: {
        party: [
          "groepschat"
        ],
        raid: [
          "raidchat"
        ],
        guild: [
          "gildechat"
        ],
        officer: [
          "officierschat"
        ],
        say: [
          "lokale chat"
        ],
        yell: [
          "schreeuw"
        ],
        instance: [
          "instantiechat"
        ],
        whisper: [
          "fluister"
        ],
        reply: [
          "beantwoord gefluister"
        ],
        squad: [
          "eskaderchat"
        ],
        map: [
          "kaartchat"
        ],
        team: [
          "teamchat"
        ],
        type: [
          "alleen typen"
        ],
        alert: [
          "raidwaarschuwing"
        ],
        channel_1: [
          "chatkanaal 1"
        ],
        channel_2: [
          "chatkanaal 2"
        ],
        channel_3: [
          "chatkanaal 3"
        ],
        channel_4: [
          "chatkanaal 4"
        ],
        channel_5: [
          "chatkanaal 5"
        ],
        guild_one: [
          "gildechat 1"
        ],
        guild_two: [
          "gildechat 2"
        ],
        guild_three: [
          "gildechat 3"
        ],
        guild_four: [
          "gildechat 4"
        ],
        guild_five: [
          "gildechat 5"
        ],
        guild_six: [
          "gildechat 6"
        ]
      },
      nn: {
        party: [
          "gruppeprat"
        ],
        raid: [
          "raidprat"
        ],
        guild: [
          "laugprat"
        ],
        officer: [
          "offisersprat"
        ],
        say: [
          "lokal prat"
        ],
        yell: [
          "rop"
        ],
        instance: [
          "instansprat"
        ],
        whisper: [
          "kviskr"
        ],
        reply: [
          "svar på kviskringa"
        ],
        squad: [
          "troppsprat"
        ],
        map: [
          "kartprat"
        ],
        team: [
          "lagprat"
        ],
        type: [
          "berre skriv"
        ],
        alert: [
          "raidvarsel"
        ],
        channel_1: [
          "pratekanal 1"
        ],
        channel_2: [
          "pratekanal 2"
        ],
        channel_3: [
          "pratekanal 3"
        ],
        channel_4: [
          "pratekanal 4"
        ],
        channel_5: [
          "pratekanal 5"
        ],
        guild_one: [
          "laugprat 1"
        ],
        guild_two: [
          "laugprat 2"
        ],
        guild_three: [
          "laugprat 3"
        ],
        guild_four: [
          "laugprat 4"
        ],
        guild_five: [
          "laugprat 5"
        ],
        guild_six: [
          "laugprat 6"
        ]
      },
      no: {
        party: [
          "gruppechat"
        ],
        raid: [
          "raidchat"
        ],
        guild: [
          "laugschat"
        ],
        officer: [
          "offiserschat"
        ],
        say: [
          "lokal chat"
        ],
        yell: [
          "rop"
        ],
        instance: [
          "instanschat"
        ],
        whisper: [
          "hvisk"
        ],
        reply: [
          "svar på hviskingen"
        ],
        squad: [
          "troppschat"
        ],
        map: [
          "kartchat"
        ],
        team: [
          "lagchat"
        ],
        type: [
          "bare skriv"
        ],
        alert: [
          "raidvarsel"
        ],
        channel_1: [
          "chattekanal 1"
        ],
        channel_2: [
          "chattekanal 2"
        ],
        channel_3: [
          "chattekanal 3"
        ],
        channel_4: [
          "chattekanal 4"
        ],
        channel_5: [
          "chattekanal 5"
        ],
        guild_one: [
          "laugschat 1"
        ],
        guild_two: [
          "laugschat 2"
        ],
        guild_three: [
          "laugschat 3"
        ],
        guild_four: [
          "laugschat 4"
        ],
        guild_five: [
          "laugschat 5"
        ],
        guild_six: [
          "laugschat 6"
        ]
      },
      oc: {
        party: [
          "discussion de grop"
        ],
        raid: [
          "discussion de raid"
        ],
        guild: [
          "discussion de guilda"
        ],
        officer: [
          "discussion dels oficièrs"
        ],
        say: [
          "discussion locala"
        ],
        yell: [
          "crida"
        ],
        instance: [
          "discussion d'instància"
        ],
        whisper: [
          "murmura"
        ],
        reply: [
          "respond al murmur"
        ],
        squad: [
          "discussion d'esquadra"
        ],
        map: [
          "discussion de mapa"
        ],
        team: [
          "discussion d'equipa"
        ],
        type: [
          "escriu solament"
        ],
        alert: [
          "avís de raid"
        ],
        channel_1: [
          "canal de discussion 1"
        ],
        channel_2: [
          "canal de discussion 2"
        ],
        channel_3: [
          "canal de discussion 3"
        ],
        channel_4: [
          "canal de discussion 4"
        ],
        channel_5: [
          "canal de discussion 5"
        ],
        guild_one: [
          "discussion de guilda 1"
        ],
        guild_two: [
          "discussion de guilda 2"
        ],
        guild_three: [
          "discussion de guilda 3"
        ],
        guild_four: [
          "discussion de guilda 4"
        ],
        guild_five: [
          "discussion de guilda 5"
        ],
        guild_six: [
          "discussion de guilda 6"
        ]
      },
      pa: {
        party: [
          "ਗਰੁੱਪ ਚੈਟ"
        ],
        raid: [
          "ਰੇਡ ਚੈਟ"
        ],
        guild: [
          "ਗਿਲਡ ਚੈਟ"
        ],
        officer: [
          "ਅਧਿਕਾਰੀ ਚੈਟ"
        ],
        say: [
          "ਸਥਾਨਕ ਚੈਟ"
        ],
        yell: [
          "ਚੀਕੋ"
        ],
        instance: [
          "ਇੰਸਟੈਂਸ ਚੈਟ"
        ],
        whisper: [
          "ਫੁਸਫੁਸਾਹਟ"
        ],
        reply: [
          "ਫੁਸਫੁਸਾਹਟ ਦਾ ਜਵਾਬ"
        ],
        squad: [
          "ਦਸਤਾ ਚੈਟ"
        ],
        map: [
          "ਨਕਸ਼ਾ ਚੈਟ"
        ],
        team: [
          "ਟੀਮ ਚੈਟ"
        ],
        type: [
          "ਸਿਰਫ਼ ਟਾਈਪ"
        ],
        alert: [
          "ਰੇਡ ਚੇਤਾਵਨੀ"
        ],
        channel_1: [
          "ਚੈਟ ਚੈਨਲ 1"
        ],
        channel_2: [
          "ਚੈਟ ਚੈਨਲ 2"
        ],
        channel_3: [
          "ਚੈਟ ਚੈਨਲ 3"
        ],
        channel_4: [
          "ਚੈਟ ਚੈਨਲ 4"
        ],
        channel_5: [
          "ਚੈਟ ਚੈਨਲ 5"
        ],
        guild_one: [
          "ਗਿਲਡ ਚੈਟ 1"
        ],
        guild_two: [
          "ਗਿਲਡ ਚੈਟ 2"
        ],
        guild_three: [
          "ਗਿਲਡ ਚੈਟ 3"
        ],
        guild_four: [
          "ਗਿਲਡ ਚੈਟ 4"
        ],
        guild_five: [
          "ਗਿਲਡ ਚੈਟ 5"
        ],
        guild_six: [
          "ਗਿਲਡ ਚੈਟ 6"
        ]
      },
      pl: {
        party: [
          "czat grupy"
        ],
        raid: [
          "czat rajdu"
        ],
        guild: [
          "czat gildii"
        ],
        officer: [
          "czat oficerski"
        ],
        say: [
          "czat lokalny"
        ],
        yell: [
          "krzyknij"
        ],
        instance: [
          "czat instancji"
        ],
        whisper: [
          "szept"
        ],
        reply: [
          "odpowiedz na szept"
        ],
        squad: [
          "czat oddziału"
        ],
        map: [
          "czat mapy"
        ],
        team: [
          "czat drużyny"
        ],
        type: [
          "tylko pisz"
        ],
        alert: [
          "ostrzeżenie rajdowe"
        ],
        channel_1: [
          "kanał czatu 1"
        ],
        channel_2: [
          "kanał czatu 2"
        ],
        channel_3: [
          "kanał czatu 3"
        ],
        channel_4: [
          "kanał czatu 4"
        ],
        channel_5: [
          "kanał czatu 5"
        ],
        guild_one: [
          "czat gildii 1"
        ],
        guild_two: [
          "czat gildii 2"
        ],
        guild_three: [
          "czat gildii 3"
        ],
        guild_four: [
          "czat gildii 4"
        ],
        guild_five: [
          "czat gildii 5"
        ],
        guild_six: [
          "czat gildii 6"
        ]
      },
      ps: {
        party: [
          "د ډلې خبرې"
        ],
        raid: [
          "د برید خبرې"
        ],
        guild: [
          "د ټولنې خبرې"
        ],
        officer: [
          "د افسرانو خبرې"
        ],
        say: [
          "سیمه ییزې خبرې"
        ],
        yell: [
          "چیغه کړه"
        ],
        instance: [
          "د انسټانس خبرې"
        ],
        whisper: [
          "پسپسکی"
        ],
        reply: [
          "پسپسکي ته ځواب"
        ],
        squad: [
          "د قطعې خبرې"
        ],
        map: [
          "د نقشې خبرې"
        ],
        team: [
          "د ټیم خبرې"
        ],
        type: [
          "یوازې لیکل"
        ],
        alert: [
          "د برید خبرداری"
        ],
        channel_1: [
          "د خبرو چینل 1"
        ],
        channel_2: [
          "د خبرو چینل 2"
        ],
        channel_3: [
          "د خبرو چینل 3"
        ],
        channel_4: [
          "د خبرو چینل 4"
        ],
        channel_5: [
          "د خبرو چینل 5"
        ],
        guild_one: [
          "د ټولنې خبرې 1"
        ],
        guild_two: [
          "د ټولنې خبرې 2"
        ],
        guild_three: [
          "د ټولنې خبرې 3"
        ],
        guild_four: [
          "د ټولنې خبرې 4"
        ],
        guild_five: [
          "د ټولنې خبرې 5"
        ],
        guild_six: [
          "د ټولنې خبرې 6"
        ]
      },
      pt: {
        party: [
          "chat de grupo"
        ],
        raid: [
          "chat de raide"
        ],
        guild: [
          "chat de guilda"
        ],
        officer: [
          "chat de oficiais"
        ],
        say: [
          "chat local"
        ],
        yell: [
          "grite"
        ],
        instance: [
          "chat de instância"
        ],
        whisper: [
          "sussurre"
        ],
        reply: [
          "responda ao sussurro"
        ],
        squad: [
          "chat de esquadrão"
        ],
        map: [
          "chat do mapa"
        ],
        team: [
          "chat de equipe"
        ],
        type: [
          "só digite"
        ],
        alert: [
          "aviso de raide"
        ],
        channel_1: [
          "canal de chat 1"
        ],
        channel_2: [
          "canal de chat 2"
        ],
        channel_3: [
          "canal de chat 3"
        ],
        channel_4: [
          "canal de chat 4"
        ],
        channel_5: [
          "canal de chat 5"
        ],
        guild_one: [
          "chat de guilda 1"
        ],
        guild_two: [
          "chat de guilda 2"
        ],
        guild_three: [
          "chat de guilda 3"
        ],
        guild_four: [
          "chat de guilda 4"
        ],
        guild_five: [
          "chat de guilda 5"
        ],
        guild_six: [
          "chat de guilda 6"
        ]
      },
      ro: {
        party: [
          "chat de grup"
        ],
        raid: [
          "chat de raid"
        ],
        guild: [
          "chat de breaslă"
        ],
        officer: [
          "chatul ofițerilor"
        ],
        say: [
          "chat local"
        ],
        yell: [
          "strigă"
        ],
        instance: [
          "chat de instanță"
        ],
        whisper: [
          "șoaptă"
        ],
        reply: [
          "răspunde la șoaptă"
        ],
        squad: [
          "chat de escadră"
        ],
        map: [
          "chatul hărții"
        ],
        team: [
          "chat de echipă"
        ],
        type: [
          "doar tastează"
        ],
        alert: [
          "avertizare de raid"
        ],
        channel_1: [
          "canal de chat 1"
        ],
        channel_2: [
          "canal de chat 2"
        ],
        channel_3: [
          "canal de chat 3"
        ],
        channel_4: [
          "canal de chat 4"
        ],
        channel_5: [
          "canal de chat 5"
        ],
        guild_one: [
          "chat de breaslă 1"
        ],
        guild_two: [
          "chat de breaslă 2"
        ],
        guild_three: [
          "chat de breaslă 3"
        ],
        guild_four: [
          "chat de breaslă 4"
        ],
        guild_five: [
          "chat de breaslă 5"
        ],
        guild_six: [
          "chat de breaslă 6"
        ]
      },
      ru: {
        party: [
          "чат группы",
          "группа"
        ],
        raid: [
          "чат рейда",
          "рейд"
        ],
        guild: [
          "чат гильдии",
          "гильдия"
        ],
        officer: [
          "чат офицеров",
          "офицеры"
        ],
        say: [
          "локальный чат",
          "сказать"
        ],
        yell: [
          "крикни",
          "крик"
        ],
        instance: [
          "чат подземелья",
          "подземелье"
        ],
        whisper: [
          "шёпот",
          "шепот",
          "шепнуть"
        ],
        reply: [
          "ответ на шёпот",
          "ответить"
        ],
        squad: [
          "чат отряда",
          "отряд"
        ],
        map: [
          "чат карты",
          "карта"
        ],
        team: [
          "чат команды",
          "команда"
        ],
        type: [
          "только ввод",
          "напечатай"
        ],
        alert: [
          "предупреждение рейду",
          "рейдовое предупреждение"
        ],
        channel_1: [
          "канал чата 1"
        ],
        channel_2: [
          "канал чата 2"
        ],
        channel_3: [
          "канал чата 3"
        ],
        channel_4: [
          "канал чата 4"
        ],
        channel_5: [
          "канал чата 5"
        ],
        guild_one: [
          "чат гильдии 1"
        ],
        guild_two: [
          "чат гильдии 2"
        ],
        guild_three: [
          "чат гильдии 3"
        ],
        guild_four: [
          "чат гильдии 4"
        ],
        guild_five: [
          "чат гильдии 5"
        ],
        guild_six: [
          "чат гильдии 6"
        ],
        general_chat: [
          "общий чат"
        ],
        trade_chat: [
          "торговый чат"
        ],
        local_defense_chat: [
          "локальная оборона"
        ],
        services_chat: [
          "торговля услугами"
        ],
        looking_for_group_chat: [
          "поиск группы"
        ]
      },
      sa: {
        party: [
          "समूहसंवादः"
        ],
        raid: [
          "आक्रमणसंवादः"
        ],
        guild: [
          "श्रेणीसंवादः"
        ],
        officer: [
          "अधिकारिसंवादः"
        ],
        say: [
          "स्थानीयसंवादः"
        ],
        yell: [
          "उच्चैर्वद"
        ],
        instance: [
          "विशेषस्थानसंवादः"
        ],
        whisper: [
          "कर्णे वद"
        ],
        reply: [
          "कर्णवचनस्य उत्तरम्"
        ],
        squad: [
          "दलसंवादः"
        ],
        map: [
          "मानचित्रसंवादः"
        ],
        team: [
          "गणसंवादः"
        ],
        type: [
          "केवलं लिख"
        ],
        alert: [
          "आक्रमणसावधानता"
        ],
        channel_1: [
          "संवादमार्गः 1"
        ],
        channel_2: [
          "संवादमार्गः 2"
        ],
        channel_3: [
          "संवादमार्गः 3"
        ],
        channel_4: [
          "संवादमार्गः 4"
        ],
        channel_5: [
          "संवादमार्गः 5"
        ],
        guild_one: [
          "श्रेणीसंवादः 1"
        ],
        guild_two: [
          "श्रेणीसंवादः 2"
        ],
        guild_three: [
          "श्रेणीसंवादः 3"
        ],
        guild_four: [
          "श्रेणीसंवादः 4"
        ],
        guild_five: [
          "श्रेणीसंवादः 5"
        ],
        guild_six: [
          "श्रेणीसंवादः 6"
        ]
      },
      sd: {
        party: [
          "گروپ چيٽ"
        ],
        raid: [
          "حملي جي چيٽ"
        ],
        guild: [
          "گلڊ چيٽ"
        ],
        officer: [
          "آفيسر چيٽ"
        ],
        say: [
          "مقامي چيٽ"
        ],
        yell: [
          "رڙ ڪر"
        ],
        instance: [
          "انسٽنس چيٽ"
        ],
        whisper: [
          "سرگوشي"
        ],
        reply: [
          "سرگوشي جو جواب"
        ],
        squad: [
          "دستي جي چيٽ"
        ],
        map: [
          "نقشي جي چيٽ"
        ],
        team: [
          "ٽيم چيٽ"
        ],
        type: [
          "صرف لکو"
        ],
        alert: [
          "حملي جي خبرداري"
        ],
        channel_1: [
          "چيٽ چينل 1"
        ],
        channel_2: [
          "چيٽ چينل 2"
        ],
        channel_3: [
          "چيٽ چينل 3"
        ],
        channel_4: [
          "چيٽ چينل 4"
        ],
        channel_5: [
          "چيٽ چينل 5"
        ],
        guild_one: [
          "گلڊ چيٽ 1"
        ],
        guild_two: [
          "گلڊ چيٽ 2"
        ],
        guild_three: [
          "گلڊ چيٽ 3"
        ],
        guild_four: [
          "گلڊ چيٽ 4"
        ],
        guild_five: [
          "گلڊ چيٽ 5"
        ],
        guild_six: [
          "گلڊ چيٽ 6"
        ]
      },
      si: {
        party: [
          "කණ්ඩායම් කතාබහ"
        ],
        raid: [
          "වැටලීම් කතාබහ"
        ],
        guild: [
          "සංසද කතාබහ"
        ],
        officer: [
          "නිලධාරී කතාබහ"
        ],
        say: [
          "දේශීය කතාබහ"
        ],
        yell: [
          "කෑගසන්න"
        ],
        instance: [
          "ඉන්ස්ටන්ස් කතාබහ"
        ],
        whisper: [
          "රහසින් කියන්න"
        ],
        reply: [
          "රහසට පිළිතුරු"
        ],
        squad: [
          "ඛණ්ඩ කතාබහ"
        ],
        map: [
          "සිතියම් කතාබහ"
        ],
        team: [
          "කණ්ඩායම් නාලිකාව"
        ],
        type: [
          "ටයිප් කරන්න පමණයි"
        ],
        alert: [
          "වැටලීම් අනතුරු ඇඟවීම"
        ],
        channel_1: [
          "කතාබස් නාලිකාව 1"
        ],
        channel_2: [
          "කතාබස් නාලිකාව 2"
        ],
        channel_3: [
          "කතාබස් නාලිකාව 3"
        ],
        channel_4: [
          "කතාබස් නාලිකාව 4"
        ],
        channel_5: [
          "කතාබස් නාලිකාව 5"
        ],
        guild_one: [
          "සංසද කතාබහ 1"
        ],
        guild_two: [
          "සංසද කතාබහ 2"
        ],
        guild_three: [
          "සංසද කතාබහ 3"
        ],
        guild_four: [
          "සංසද කතාබහ 4"
        ],
        guild_five: [
          "සංසද කතාබහ 5"
        ],
        guild_six: [
          "සංසද කතාබහ 6"
        ]
      },
      sk: {
        party: [
          "skupinový chat"
        ],
        raid: [
          "raidový chat"
        ],
        guild: [
          "cechový chat"
        ],
        officer: [
          "dôstojnícky chat"
        ],
        say: [
          "miestny chat"
        ],
        yell: [
          "zakrič"
        ],
        instance: [
          "chat inštancie"
        ],
        whisper: [
          "šepot"
        ],
        reply: [
          "odpovedz na šepot"
        ],
        squad: [
          "chat oddielu"
        ],
        map: [
          "chat mapy"
        ],
        team: [
          "tímový chat"
        ],
        type: [
          "len píš"
        ],
        alert: [
          "varovanie raidu"
        ],
        channel_1: [
          "kanál chatu 1"
        ],
        channel_2: [
          "kanál chatu 2"
        ],
        channel_3: [
          "kanál chatu 3"
        ],
        channel_4: [
          "kanál chatu 4"
        ],
        channel_5: [
          "kanál chatu 5"
        ],
        guild_one: [
          "cechový chat 1"
        ],
        guild_two: [
          "cechový chat 2"
        ],
        guild_three: [
          "cechový chat 3"
        ],
        guild_four: [
          "cechový chat 4"
        ],
        guild_five: [
          "cechový chat 5"
        ],
        guild_six: [
          "cechový chat 6"
        ]
      },
      sl: {
        party: [
          "skupinski klepet"
        ],
        raid: [
          "klepet napada"
        ],
        guild: [
          "cehovski klepet"
        ],
        officer: [
          "častniški klepet"
        ],
        say: [
          "krajevni klepet"
        ],
        yell: [
          "zakriči"
        ],
        instance: [
          "klepet instance"
        ],
        whisper: [
          "šepet"
        ],
        reply: [
          "odgovori na šepet"
        ],
        squad: [
          "klepet odreda"
        ],
        map: [
          "klepet zemljevida"
        ],
        team: [
          "ekipni klepet"
        ],
        type: [
          "samo vtipkaj"
        ],
        alert: [
          "opozorilo o napadu"
        ],
        channel_1: [
          "kanal klepeta 1"
        ],
        channel_2: [
          "kanal klepeta 2"
        ],
        channel_3: [
          "kanal klepeta 3"
        ],
        channel_4: [
          "kanal klepeta 4"
        ],
        channel_5: [
          "kanal klepeta 5"
        ],
        guild_one: [
          "cehovski klepet 1"
        ],
        guild_two: [
          "cehovski klepet 2"
        ],
        guild_three: [
          "cehovski klepet 3"
        ],
        guild_four: [
          "cehovski klepet 4"
        ],
        guild_five: [
          "cehovski klepet 5"
        ],
        guild_six: [
          "cehovski klepet 6"
        ]
      },
      sn: {
        party: [
          "hurukuro yeboka"
        ],
        raid: [
          "hurukuro yekupamba"
        ],
        guild: [
          "hurukuro yemubatanidzwa"
        ],
        officer: [
          "hurukuro yevakuru"
        ],
        say: [
          "hurukuro yemuno"
        ],
        yell: [
          "daidzira"
        ],
        instance: [
          "hurukuro yemugomba"
        ],
        whisper: [
          "zevezera"
        ],
        reply: [
          "pindura zevezeve"
        ],
        squad: [
          "hurukuro yechikwata chidiki"
        ],
        map: [
          "hurukuro yemepu"
        ],
        team: [
          "hurukuro yechikwata"
        ],
        type: [
          "nyora chete"
        ],
        alert: [
          "yambiro yekupamba"
        ],
        channel_1: [
          "chiteshi chekutaura 1"
        ],
        channel_2: [
          "chiteshi chekutaura 2"
        ],
        channel_3: [
          "chiteshi chekutaura 3"
        ],
        channel_4: [
          "chiteshi chekutaura 4"
        ],
        channel_5: [
          "chiteshi chekutaura 5"
        ],
        guild_one: [
          "hurukuro yemubatanidzwa 1"
        ],
        guild_two: [
          "hurukuro yemubatanidzwa 2"
        ],
        guild_three: [
          "hurukuro yemubatanidzwa 3"
        ],
        guild_four: [
          "hurukuro yemubatanidzwa 4"
        ],
        guild_five: [
          "hurukuro yemubatanidzwa 5"
        ],
        guild_six: [
          "hurukuro yemubatanidzwa 6"
        ]
      },
      so: {
        party: [
          "sheekada koox yar"
        ],
        raid: [
          "sheekada weerarka"
        ],
        guild: [
          "sheekada ururka"
        ],
        officer: [
          "sheekada saraakiisha"
        ],
        say: [
          "sheekada deegaanka"
        ],
        yell: [
          "qayli"
        ],
        instance: [
          "sheekada godka"
        ],
        whisper: [
          "faq"
        ],
        reply: [
          "u jawaab faqa"
        ],
        squad: [
          "sheekada cutubka"
        ],
        map: [
          "sheekada khariidadda"
        ],
        team: [
          "sheekada kooxda"
        ],
        type: [
          "qor keliya"
        ],
        alert: [
          "digniinta weerarka"
        ],
        channel_1: [
          "kanaalka sheekada 1"
        ],
        channel_2: [
          "kanaalka sheekada 2"
        ],
        channel_3: [
          "kanaalka sheekada 3"
        ],
        channel_4: [
          "kanaalka sheekada 4"
        ],
        channel_5: [
          "kanaalka sheekada 5"
        ],
        guild_one: [
          "sheekada ururka 1"
        ],
        guild_two: [
          "sheekada ururka 2"
        ],
        guild_three: [
          "sheekada ururka 3"
        ],
        guild_four: [
          "sheekada ururka 4"
        ],
        guild_five: [
          "sheekada ururka 5"
        ],
        guild_six: [
          "sheekada ururka 6"
        ]
      },
      sq: {
        party: [
          "biseda e grupit"
        ],
        raid: [
          "biseda e bastisjes"
        ],
        guild: [
          "biseda e gildës"
        ],
        officer: [
          "biseda e oficerëve"
        ],
        say: [
          "biseda lokale"
        ],
        yell: [
          "bërtit"
        ],
        instance: [
          "biseda e instancës"
        ],
        whisper: [
          "pëshpërit"
        ],
        reply: [
          "përgjigju pëshpëritjes"
        ],
        squad: [
          "biseda e skuadrës"
        ],
        map: [
          "biseda e hartës"
        ],
        team: [
          "biseda e ekipit"
        ],
        type: [
          "vetëm shkruaj"
        ],
        alert: [
          "paralajmërim bastisjeje"
        ],
        channel_1: [
          "kanali i bisedës 1"
        ],
        channel_2: [
          "kanali i bisedës 2"
        ],
        channel_3: [
          "kanali i bisedës 3"
        ],
        channel_4: [
          "kanali i bisedës 4"
        ],
        channel_5: [
          "kanali i bisedës 5"
        ],
        guild_one: [
          "biseda e gildës 1"
        ],
        guild_two: [
          "biseda e gildës 2"
        ],
        guild_three: [
          "biseda e gildës 3"
        ],
        guild_four: [
          "biseda e gildës 4"
        ],
        guild_five: [
          "biseda e gildës 5"
        ],
        guild_six: [
          "biseda e gildës 6"
        ]
      },
      sr: {
        party: [
          "чет групе"
        ],
        raid: [
          "чет рације"
        ],
        guild: [
          "чет цеха"
        ],
        officer: [
          "официрски чет"
        ],
        say: [
          "локални чет"
        ],
        yell: [
          "викни"
        ],
        instance: [
          "чет инстанце"
        ],
        whisper: [
          "шапат"
        ],
        reply: [
          "одговори на шапат"
        ],
        squad: [
          "чет одреда"
        ],
        map: [
          "чет мапе"
        ],
        team: [
          "тимски чет"
        ],
        type: [
          "само пиши"
        ],
        alert: [
          "упозорење за рацију"
        ],
        channel_1: [
          "канал за разговор 1"
        ],
        channel_2: [
          "канал за разговор 2"
        ],
        channel_3: [
          "канал за разговор 3"
        ],
        channel_4: [
          "канал за разговор 4"
        ],
        channel_5: [
          "канал за разговор 5"
        ],
        guild_one: [
          "чет цеха 1"
        ],
        guild_two: [
          "чет цеха 2"
        ],
        guild_three: [
          "чет цеха 3"
        ],
        guild_four: [
          "чет цеха 4"
        ],
        guild_five: [
          "чет цеха 5"
        ],
        guild_six: [
          "чет цеха 6"
        ]
      },
      su: {
        party: [
          "obrolan grup"
        ],
        raid: [
          "obrolan razia"
        ],
        guild: [
          "obrolan gilda"
        ],
        officer: [
          "obrolan perwira"
        ],
        say: [
          "obrolan lokal"
        ],
        yell: [
          "ngagorowok"
        ],
        instance: [
          "obrolan instans"
        ],
        whisper: [
          "harewos"
        ],
        reply: [
          "bales harewos"
        ],
        squad: [
          "obrolan regu"
        ],
        map: [
          "obrolan peta"
        ],
        team: [
          "obrolan tim"
        ],
        type: [
          "ketik wungkul"
        ],
        alert: [
          "panggeuing razia"
        ],
        channel_1: [
          "saluran obrolan 1"
        ],
        channel_2: [
          "saluran obrolan 2"
        ],
        channel_3: [
          "saluran obrolan 3"
        ],
        channel_4: [
          "saluran obrolan 4"
        ],
        channel_5: [
          "saluran obrolan 5"
        ],
        guild_one: [
          "obrolan gilda 1"
        ],
        guild_two: [
          "obrolan gilda 2"
        ],
        guild_three: [
          "obrolan gilda 3"
        ],
        guild_four: [
          "obrolan gilda 4"
        ],
        guild_five: [
          "obrolan gilda 5"
        ],
        guild_six: [
          "obrolan gilda 6"
        ]
      },
      sv: {
        party: [
          "gruppchatt"
        ],
        raid: [
          "raidchatt"
        ],
        guild: [
          "gillets chatt"
        ],
        officer: [
          "officerschatt"
        ],
        say: [
          "lokal chatt"
        ],
        yell: [
          "ropa"
        ],
        instance: [
          "instanschatt"
        ],
        whisper: [
          "viska"
        ],
        reply: [
          "svara på viskningen"
        ],
        squad: [
          "truppchatt"
        ],
        map: [
          "kartchatt"
        ],
        team: [
          "lagchatt"
        ],
        type: [
          "skriv bara"
        ],
        alert: [
          "raidvarning"
        ],
        channel_1: [
          "chattkanal 1"
        ],
        channel_2: [
          "chattkanal 2"
        ],
        channel_3: [
          "chattkanal 3"
        ],
        channel_4: [
          "chattkanal 4"
        ],
        channel_5: [
          "chattkanal 5"
        ],
        guild_one: [
          "gillets chatt 1"
        ],
        guild_two: [
          "gillets chatt 2"
        ],
        guild_three: [
          "gillets chatt 3"
        ],
        guild_four: [
          "gillets chatt 4"
        ],
        guild_five: [
          "gillets chatt 5"
        ],
        guild_six: [
          "gillets chatt 6"
        ]
      },
      sw: {
        party: [
          "mazungumzo ya kikundi"
        ],
        raid: [
          "mazungumzo ya uvamizi"
        ],
        guild: [
          "mazungumzo ya chama"
        ],
        officer: [
          "mazungumzo ya maafisa"
        ],
        say: [
          "mazungumzo ya eneo"
        ],
        yell: [
          "piga kelele"
        ],
        instance: [
          "mazungumzo ya shimo"
        ],
        whisper: [
          "nong'ona"
        ],
        reply: [
          "jibu mnong'ono"
        ],
        squad: [
          "mazungumzo ya kikosi"
        ],
        map: [
          "mazungumzo ya ramani"
        ],
        team: [
          "mazungumzo ya timu"
        ],
        type: [
          "andika tu"
        ],
        alert: [
          "onyo la uvamizi"
        ],
        channel_1: [
          "kituo cha mazungumzo 1"
        ],
        channel_2: [
          "kituo cha mazungumzo 2"
        ],
        channel_3: [
          "kituo cha mazungumzo 3"
        ],
        channel_4: [
          "kituo cha mazungumzo 4"
        ],
        channel_5: [
          "kituo cha mazungumzo 5"
        ],
        guild_one: [
          "mazungumzo ya chama 1"
        ],
        guild_two: [
          "mazungumzo ya chama 2"
        ],
        guild_three: [
          "mazungumzo ya chama 3"
        ],
        guild_four: [
          "mazungumzo ya chama 4"
        ],
        guild_five: [
          "mazungumzo ya chama 5"
        ],
        guild_six: [
          "mazungumzo ya chama 6"
        ]
      },
      ta: {
        party: [
          "குழு அரட்டை"
        ],
        raid: [
          "ரெய்டு அரட்டை"
        ],
        guild: [
          "கில்ட் அரட்டை"
        ],
        officer: [
          "அதிகாரி அரட்டை"
        ],
        say: [
          "உள்ளூர் அரட்டை"
        ],
        yell: [
          "கத்துங்கள்"
        ],
        instance: [
          "இன்ஸ்டன்ஸ் அரட்டை"
        ],
        whisper: [
          "கிசுகிசு"
        ],
        reply: [
          "கிசுகிசுவுக்கு பதில்"
        ],
        squad: [
          "படை அரட்டை"
        ],
        map: [
          "வரைபட அரட்டை"
        ],
        team: [
          "அணி அரட்டை"
        ],
        type: [
          "தட்டச்சு மட்டும்"
        ],
        alert: [
          "ரெய்டு எச்சரிக்கை"
        ],
        channel_1: [
          "அரட்டை சேனல் 1"
        ],
        channel_2: [
          "அரட்டை சேனல் 2"
        ],
        channel_3: [
          "அரட்டை சேனல் 3"
        ],
        channel_4: [
          "அரட்டை சேனல் 4"
        ],
        channel_5: [
          "அரட்டை சேனல் 5"
        ],
        guild_one: [
          "கில்ட் அரட்டை 1"
        ],
        guild_two: [
          "கில்ட் அரட்டை 2"
        ],
        guild_three: [
          "கில்ட் அரட்டை 3"
        ],
        guild_four: [
          "கில்ட் அரட்டை 4"
        ],
        guild_five: [
          "கில்ட் அரட்டை 5"
        ],
        guild_six: [
          "கில்ட் அரட்டை 6"
        ]
      },
      te: {
        party: [
          "సమూహ చాట్"
        ],
        raid: [
          "రైడ్ చాట్"
        ],
        guild: [
          "గిల్డ్ చాట్"
        ],
        officer: [
          "అధికారి చాట్"
        ],
        say: [
          "స్థానిక చాట్"
        ],
        yell: [
          "అరువు"
        ],
        instance: [
          "ఇన్‌స్టాన్స్ చాట్"
        ],
        whisper: [
          "గుసగుస"
        ],
        reply: [
          "గుసగుసకు జవాబు"
        ],
        squad: [
          "దళ చాట్"
        ],
        map: [
          "పటం చాట్"
        ],
        team: [
          "జట్టు చాట్"
        ],
        type: [
          "టైప్ మాత్రమే"
        ],
        alert: [
          "రైడ్ హెచ్చరిక"
        ],
        channel_1: [
          "చాట్ చానల్ 1"
        ],
        channel_2: [
          "చాట్ చానల్ 2"
        ],
        channel_3: [
          "చాట్ చానల్ 3"
        ],
        channel_4: [
          "చాట్ చానల్ 4"
        ],
        channel_5: [
          "చాట్ చానల్ 5"
        ],
        guild_one: [
          "గిల్డ్ చాట్ 1"
        ],
        guild_two: [
          "గిల్డ్ చాట్ 2"
        ],
        guild_three: [
          "గిల్డ్ చాట్ 3"
        ],
        guild_four: [
          "గిల్డ్ చాట్ 4"
        ],
        guild_five: [
          "గిల్డ్ చాట్ 5"
        ],
        guild_six: [
          "గిల్డ్ చాట్ 6"
        ]
      },
      tg: {
        party: [
          "чати гурӯҳ"
        ],
        raid: [
          "чати рейд"
        ],
        guild: [
          "чати гилдия"
        ],
        officer: [
          "чати афсарон"
        ],
        say: [
          "чати маҳаллӣ"
        ],
        yell: [
          "фарёд зан"
        ],
        instance: [
          "чати инстанс"
        ],
        whisper: [
          "пичиррос"
        ],
        reply: [
          "ҷавоб ба пичиррос"
        ],
        squad: [
          "чати дастаи хурд"
        ],
        map: [
          "чати харита"
        ],
        team: [
          "чати даста"
        ],
        type: [
          "танҳо навис"
        ],
        alert: [
          "огоҳии рейд"
        ],
        channel_1: [
          "канали чат 1"
        ],
        channel_2: [
          "канали чат 2"
        ],
        channel_3: [
          "канали чат 3"
        ],
        channel_4: [
          "канали чат 4"
        ],
        channel_5: [
          "канали чат 5"
        ],
        guild_one: [
          "чати гилдия 1"
        ],
        guild_two: [
          "чати гилдия 2"
        ],
        guild_three: [
          "чати гилдия 3"
        ],
        guild_four: [
          "чати гилдия 4"
        ],
        guild_five: [
          "чати гилдия 5"
        ],
        guild_six: [
          "чати гилдия 6"
        ]
      },
      th: {
        party: [
          "แชทปาร์ตี้"
        ],
        raid: [
          "แชทเรด"
        ],
        guild: [
          "แชทกิลด์"
        ],
        officer: [
          "แชทเจ้าหน้าที่"
        ],
        say: [
          "แชทท้องถิ่น"
        ],
        yell: [
          "ตะโกน"
        ],
        instance: [
          "แชทอินสแตนซ์"
        ],
        whisper: [
          "กระซิบ"
        ],
        reply: [
          "ตอบกลับกระซิบ"
        ],
        squad: [
          "แชทหน่วย"
        ],
        map: [
          "แชทแผนที่"
        ],
        team: [
          "แชททีม"
        ],
        type: [
          "พิมพ์เท่านั้น"
        ],
        alert: [
          "คำเตือนเรด"
        ],
        channel_1: [
          "ช่องแชท 1"
        ],
        channel_2: [
          "ช่องแชท 2"
        ],
        channel_3: [
          "ช่องแชท 3"
        ],
        channel_4: [
          "ช่องแชท 4"
        ],
        channel_5: [
          "ช่องแชท 5"
        ],
        guild_one: [
          "แชทกิลด์ 1"
        ],
        guild_two: [
          "แชทกิลด์ 2"
        ],
        guild_three: [
          "แชทกิลด์ 3"
        ],
        guild_four: [
          "แชทกิลด์ 4"
        ],
        guild_five: [
          "แชทกิลด์ 5"
        ],
        guild_six: [
          "แชทกิลด์ 6"
        ]
      },
      tk: {
        party: [
          "topar söhbeti"
        ],
        raid: [
          "reýd söhbeti"
        ],
        guild: [
          "gildiýa söhbeti"
        ],
        officer: [
          "ofiserleriň söhbeti"
        ],
        say: [
          "ýerli söhbet"
        ],
        yell: [
          "gygyr"
        ],
        instance: [
          "instans söhbeti"
        ],
        whisper: [
          "pyşyrdy"
        ],
        reply: [
          "pyşyrda jogap"
        ],
        squad: [
          "bölüm söhbeti"
        ],
        map: [
          "karta söhbeti"
        ],
        team: [
          "komanda söhbeti"
        ],
        type: [
          "diňe ýaz"
        ],
        alert: [
          "reýd duýduryşy"
        ],
        channel_1: [
          "çat kanaly 1"
        ],
        channel_2: [
          "çat kanaly 2"
        ],
        channel_3: [
          "çat kanaly 3"
        ],
        channel_4: [
          "çat kanaly 4"
        ],
        channel_5: [
          "çat kanaly 5"
        ],
        guild_one: [
          "gildiýa söhbeti 1"
        ],
        guild_two: [
          "gildiýa söhbeti 2"
        ],
        guild_three: [
          "gildiýa söhbeti 3"
        ],
        guild_four: [
          "gildiýa söhbeti 4"
        ],
        guild_five: [
          "gildiýa söhbeti 5"
        ],
        guild_six: [
          "gildiýa söhbeti 6"
        ]
      },
      tl: {
        party: [
          "chat ng grupo"
        ],
        raid: [
          "chat ng raid"
        ],
        guild: [
          "chat ng guild"
        ],
        officer: [
          "chat ng mga opisyal"
        ],
        say: [
          "lokal na chat"
        ],
        yell: [
          "sumigaw"
        ],
        instance: [
          "chat ng instance"
        ],
        whisper: [
          "bulong"
        ],
        reply: [
          "sagutin ang bulong"
        ],
        squad: [
          "chat ng pulutong"
        ],
        map: [
          "chat ng mapa"
        ],
        team: [
          "chat ng koponan"
        ],
        type: [
          "mag-type lang"
        ],
        alert: [
          "babala sa raid"
        ],
        channel_1: [
          "channel ng chat 1"
        ],
        channel_2: [
          "channel ng chat 2"
        ],
        channel_3: [
          "channel ng chat 3"
        ],
        channel_4: [
          "channel ng chat 4"
        ],
        channel_5: [
          "channel ng chat 5"
        ],
        guild_one: [
          "chat ng guild 1"
        ],
        guild_two: [
          "chat ng guild 2"
        ],
        guild_three: [
          "chat ng guild 3"
        ],
        guild_four: [
          "chat ng guild 4"
        ],
        guild_five: [
          "chat ng guild 5"
        ],
        guild_six: [
          "chat ng guild 6"
        ]
      },
      tr: {
        party: [
          "grup sohbeti"
        ],
        raid: [
          "baskın sohbeti"
        ],
        guild: [
          "lonca sohbeti"
        ],
        officer: [
          "subay sohbeti"
        ],
        say: [
          "yerel sohbet"
        ],
        yell: [
          "bağır"
        ],
        instance: [
          "örnek sohbeti"
        ],
        whisper: [
          "fısıltı"
        ],
        reply: [
          "fısıltıya yanıt"
        ],
        squad: [
          "manga sohbeti"
        ],
        map: [
          "harita sohbeti"
        ],
        team: [
          "takım sohbeti"
        ],
        type: [
          "yalnızca yaz"
        ],
        alert: [
          "baskın uyarısı"
        ],
        channel_1: [
          "sohbet kanalı 1"
        ],
        channel_2: [
          "sohbet kanalı 2"
        ],
        channel_3: [
          "sohbet kanalı 3"
        ],
        channel_4: [
          "sohbet kanalı 4"
        ],
        channel_5: [
          "sohbet kanalı 5"
        ],
        guild_one: [
          "lonca sohbeti 1"
        ],
        guild_two: [
          "lonca sohbeti 2"
        ],
        guild_three: [
          "lonca sohbeti 3"
        ],
        guild_four: [
          "lonca sohbeti 4"
        ],
        guild_five: [
          "lonca sohbeti 5"
        ],
        guild_six: [
          "lonca sohbeti 6"
        ]
      },
      tt: {
        party: [
          "төркем чаты"
        ],
        raid: [
          "рейд чаты"
        ],
        guild: [
          "гильдия чаты"
        ],
        officer: [
          "офицерлар чаты"
        ],
        say: [
          "җирле чат"
        ],
        yell: [
          "кычкыр"
        ],
        instance: [
          "инстанс чаты"
        ],
        whisper: [
          "пышылдау"
        ],
        reply: [
          "пышылдауга җавап"
        ],
        squad: [
          "отряд чаты"
        ],
        map: [
          "карта чаты"
        ],
        team: [
          "команда чаты"
        ],
        type: [
          "яз гына"
        ],
        alert: [
          "рейд кисәтүе"
        ],
        channel_1: [
          "чат каналы 1"
        ],
        channel_2: [
          "чат каналы 2"
        ],
        channel_3: [
          "чат каналы 3"
        ],
        channel_4: [
          "чат каналы 4"
        ],
        channel_5: [
          "чат каналы 5"
        ],
        guild_one: [
          "гильдия чаты 1"
        ],
        guild_two: [
          "гильдия чаты 2"
        ],
        guild_three: [
          "гильдия чаты 3"
        ],
        guild_four: [
          "гильдия чаты 4"
        ],
        guild_five: [
          "гильдия чаты 5"
        ],
        guild_six: [
          "гильдия чаты 6"
        ]
      },
      uk: {
        party: [
          "чат групи",
          "група"
        ],
        raid: [
          "чат рейду",
          "рейд"
        ],
        guild: [
          "чат гільдії",
          "гільдія"
        ],
        officer: [
          "чат офіцерів"
        ],
        say: [
          "локальний чат"
        ],
        yell: [
          "крикни"
        ],
        instance: [
          "чат підземелля"
        ],
        whisper: [
          "шепіт"
        ],
        reply: [
          "відповісти на шепіт"
        ],
        squad: [
          "чат загону"
        ],
        map: [
          "чат мапи"
        ],
        team: [
          "чат команди"
        ],
        type: [
          "лише введення"
        ],
        alert: [
          "попередження рейду"
        ],
        channel_1: [
          "канал чату 1"
        ],
        channel_2: [
          "канал чату 2"
        ],
        channel_3: [
          "канал чату 3"
        ],
        channel_4: [
          "канал чату 4"
        ],
        channel_5: [
          "канал чату 5"
        ],
        guild_one: [
          "чат гільдії 1"
        ],
        guild_two: [
          "чат гільдії 2"
        ],
        guild_three: [
          "чат гільдії 3"
        ],
        guild_four: [
          "чат гільдії 4"
        ],
        guild_five: [
          "чат гільдії 5"
        ],
        guild_six: [
          "чат гільдії 6"
        ]
      },
      ur: {
        party: [
          "گروپ چیٹ"
        ],
        raid: [
          "چھاپے کی چیٹ"
        ],
        guild: [
          "گلڈ چیٹ"
        ],
        officer: [
          "افسران کی چیٹ"
        ],
        say: [
          "مقامی چیٹ"
        ],
        yell: [
          "چلاؤ"
        ],
        instance: [
          "انسٹینس چیٹ"
        ],
        whisper: [
          "سرگوشی"
        ],
        reply: [
          "سرگوشی کا جواب"
        ],
        squad: [
          "دستے کی چیٹ"
        ],
        map: [
          "نقشے کی چیٹ"
        ],
        team: [
          "ٹیم چیٹ"
        ],
        type: [
          "صرف ٹائپ کریں"
        ],
        alert: [
          "چھاپے کی تنبیہ"
        ],
        channel_1: [
          "چیٹ چینل 1"
        ],
        channel_2: [
          "چیٹ چینل 2"
        ],
        channel_3: [
          "چیٹ چینل 3"
        ],
        channel_4: [
          "چیٹ چینل 4"
        ],
        channel_5: [
          "چیٹ چینل 5"
        ],
        guild_one: [
          "گلڈ چیٹ 1"
        ],
        guild_two: [
          "گلڈ چیٹ 2"
        ],
        guild_three: [
          "گلڈ چیٹ 3"
        ],
        guild_four: [
          "گلڈ چیٹ 4"
        ],
        guild_five: [
          "گلڈ چیٹ 5"
        ],
        guild_six: [
          "گلڈ چیٹ 6"
        ]
      },
      uz: {
        party: [
          "guruh chati"
        ],
        raid: [
          "reyd chati"
        ],
        guild: [
          "gildiya chati"
        ],
        officer: [
          "ofitserlar chati"
        ],
        say: [
          "mahalliy chat"
        ],
        yell: [
          "baqir"
        ],
        instance: [
          "instans chati"
        ],
        whisper: [
          "shivirla"
        ],
        reply: [
          "shivirga javob"
        ],
        squad: [
          "otryad chati"
        ],
        map: [
          "xarita chati"
        ],
        team: [
          "jamoa chati"
        ],
        type: [
          "faqat yoz"
        ],
        alert: [
          "reyd ogohlantirishi"
        ],
        channel_1: [
          "chat kanali 1"
        ],
        channel_2: [
          "chat kanali 2"
        ],
        channel_3: [
          "chat kanali 3"
        ],
        channel_4: [
          "chat kanali 4"
        ],
        channel_5: [
          "chat kanali 5"
        ],
        guild_one: [
          "gildiya chati 1"
        ],
        guild_two: [
          "gildiya chati 2"
        ],
        guild_three: [
          "gildiya chati 3"
        ],
        guild_four: [
          "gildiya chati 4"
        ],
        guild_five: [
          "gildiya chati 5"
        ],
        guild_six: [
          "gildiya chati 6"
        ]
      },
      vi: {
        party: [
          "chat nhóm"
        ],
        raid: [
          "chat đột kích"
        ],
        guild: [
          "chat bang hội"
        ],
        officer: [
          "chat sĩ quan"
        ],
        say: [
          "chat địa phương"
        ],
        yell: [
          "hét lên"
        ],
        instance: [
          "chat phụ bản"
        ],
        whisper: [
          "thì thầm"
        ],
        reply: [
          "trả lời lời thì thầm"
        ],
        squad: [
          "chat tiểu đội"
        ],
        map: [
          "chat bản đồ"
        ],
        team: [
          "chat đội"
        ],
        type: [
          "chỉ nhập chữ"
        ],
        alert: [
          "cảnh báo đột kích"
        ],
        channel_1: [
          "kênh chat 1"
        ],
        channel_2: [
          "kênh chat 2"
        ],
        channel_3: [
          "kênh chat 3"
        ],
        channel_4: [
          "kênh chat 4"
        ],
        channel_5: [
          "kênh chat 5"
        ],
        guild_one: [
          "chat bang hội 1"
        ],
        guild_two: [
          "chat bang hội 2"
        ],
        guild_three: [
          "chat bang hội 3"
        ],
        guild_four: [
          "chat bang hội 4"
        ],
        guild_five: [
          "chat bang hội 5"
        ],
        guild_six: [
          "chat bang hội 6"
        ]
      },
      yi: {
        party: [
          "גרופּע שמועס"
        ],
        raid: [
          "רייד שמועס"
        ],
        guild: [
          "גילדיע שמועס"
        ],
        officer: [
          "אָפיצירן שמועס"
        ],
        say: [
          "אָרטיקער שמועס"
        ],
        yell: [
          "שרײַ"
        ],
        instance: [
          "אינסטאַנץ שמועס"
        ],
        whisper: [
          "שעפּטשען"
        ],
        reply: [
          "ענטפער אויפֿן שעפּטשען"
        ],
        squad: [
          "אָפּטיילונג שמועס"
        ],
        map: [
          "מאַפּע שמועס"
        ],
        team: [
          "מאַנשאַפֿט שמועס"
        ],
        type: [
          "נאָר טיפּן"
        ],
        alert: [
          "רייד ווארענונג"
        ],
        channel_1: [
          "שמועס קאַנאַל 1"
        ],
        channel_2: [
          "שמועס קאַנאַל 2"
        ],
        channel_3: [
          "שמועס קאַנאַל 3"
        ],
        channel_4: [
          "שמועס קאַנאַל 4"
        ],
        channel_5: [
          "שמועס קאַנאַל 5"
        ],
        guild_one: [
          "גילדיע שמועס 1"
        ],
        guild_two: [
          "גילדיע שמועס 2"
        ],
        guild_three: [
          "גילדיע שמועס 3"
        ],
        guild_four: [
          "גילדיע שמועס 4"
        ],
        guild_five: [
          "גילדיע שמועס 5"
        ],
        guild_six: [
          "גילדיע שמועס 6"
        ]
      },
      yo: {
        party: [
          "ìjíròrò ẹgbẹ́ kékeré"
        ],
        raid: [
          "ìjíròrò ìkọlù"
        ],
        guild: [
          "ìjíròrò ẹgbẹ́ iṣẹ́"
        ],
        officer: [
          "ìjíròrò àwọn olórí"
        ],
        say: [
          "ìjíròrò agbègbè"
        ],
        yell: [
          "kígbe"
        ],
        instance: [
          "ìjíròrò ihò"
        ],
        whisper: [
          "sọ̀rọ̀ kẹ́lẹ́kẹ́lẹ́"
        ],
        reply: [
          "dáhùn sí ọ̀rọ̀ àṣírí"
        ],
        squad: [
          "ìjíròrò ẹgbẹ́ ọmọ ogun"
        ],
        map: [
          "ìjíròrò maapu"
        ],
        team: [
          "ìjíròrò ẹgbẹ́"
        ],
        type: [
          "kọ nìkan"
        ],
        alert: [
          "ìkìlọ̀ ìkọlù"
        ],
        channel_1: [
          "ikanni ìjíròrò 1"
        ],
        channel_2: [
          "ikanni ìjíròrò 2"
        ],
        channel_3: [
          "ikanni ìjíròrò 3"
        ],
        channel_4: [
          "ikanni ìjíròrò 4"
        ],
        channel_5: [
          "ikanni ìjíròrò 5"
        ],
        guild_one: [
          "ìjíròrò ẹgbẹ́ iṣẹ́ 1"
        ],
        guild_two: [
          "ìjíròrò ẹgbẹ́ iṣẹ́ 2"
        ],
        guild_three: [
          "ìjíròrò ẹgbẹ́ iṣẹ́ 3"
        ],
        guild_four: [
          "ìjíròrò ẹgbẹ́ iṣẹ́ 4"
        ],
        guild_five: [
          "ìjíròrò ẹgbẹ́ iṣẹ́ 5"
        ],
        guild_six: [
          "ìjíròrò ẹgbẹ́ iṣẹ́ 6"
        ]
      },
      yue: {
        party: [
          "小隊聊天",
          "小隊"
        ],
        raid: [
          "團隊聊天",
          "團隊"
        ],
        guild: [
          "公會聊天",
          "公會"
        ],
        officer: [
          "幹部聊天"
        ],
        say: [
          "附近聊天"
        ],
        yell: [
          "大嗌"
        ],
        instance: [
          "副本聊天"
        ],
        whisper: [
          "密語"
        ],
        reply: [
          "回覆密語"
        ],
        squad: [
          "分隊聊天"
        ],
        map: [
          "地圖聊天"
        ],
        team: [
          "隊伍聊天"
        ],
        type: [
          "淨係打字"
        ],
        alert: [
          "團隊警告"
        ],
        channel_1: [
          "聊天頻道 1",
          "聊天頻道1"
        ],
        channel_2: [
          "聊天頻道 2",
          "聊天頻道2"
        ],
        channel_3: [
          "聊天頻道 3",
          "聊天頻道3"
        ],
        channel_4: [
          "聊天頻道 4",
          "聊天頻道4"
        ],
        channel_5: [
          "聊天頻道 5",
          "聊天頻道5"
        ],
        guild_one: [
          "公會聊天 1",
          "公會聊天1"
        ],
        guild_two: [
          "公會聊天 2",
          "公會聊天2"
        ],
        guild_three: [
          "公會聊天 3",
          "公會聊天3"
        ],
        guild_four: [
          "公會聊天 4",
          "公會聊天4"
        ],
        guild_five: [
          "公會聊天 5",
          "公會聊天5"
        ],
        guild_six: [
          "公會聊天 6",
          "公會聊天6"
        ]
      },
      zh: {
        party: [
          "小队聊天",
          "小队"
        ],
        raid: [
          "团队聊天",
          "团队"
        ],
        guild: [
          "公会聊天",
          "公会"
        ],
        officer: [
          "官员聊天"
        ],
        say: [
          "附近聊天"
        ],
        yell: [
          "大喊"
        ],
        instance: [
          "副本聊天"
        ],
        whisper: [
          "密语"
        ],
        reply: [
          "回复密语"
        ],
        squad: [
          "分队聊天"
        ],
        map: [
          "地图聊天"
        ],
        team: [
          "队伍聊天"
        ],
        type: [
          "仅输入"
        ],
        alert: [
          "团队警告"
        ],
        channel_1: [
          "聊天频道 1",
          "聊天频道1"
        ],
        channel_2: [
          "聊天频道 2",
          "聊天频道2"
        ],
        channel_3: [
          "聊天频道 3",
          "聊天频道3"
        ],
        channel_4: [
          "聊天频道 4",
          "聊天频道4"
        ],
        channel_5: [
          "聊天频道 5",
          "聊天频道5"
        ],
        guild_one: [
          "公会聊天 1",
          "公会聊天1"
        ],
        guild_two: [
          "公会聊天 2",
          "公会聊天2"
        ],
        guild_three: [
          "公会聊天 3",
          "公会聊天3"
        ],
        guild_four: [
          "公会聊天 4",
          "公会聊天4"
        ],
        guild_five: [
          "公会聊天 5",
          "公会聊天5"
        ],
        guild_six: [
          "公会聊天 6",
          "公会聊天6"
        ]
      }
    };
    var channel_commands = {
      party: "/p ",
      raid: "/raid ",
      guild: "/g ",
      officer: "/o ",
      say: "/s ",
      yell: "/y ",
      instance: "/i ",
      whisper: "/w ",
      reply: "/r ",
      type: "",
      alert: "/rw ",
      channel_1: "/1 ",
      channel_2: "/2 ",
      channel_3: "/3 ",
      channel_4: "/4 ",
      channel_5: "/5 ",
      general_chat: "/1 ",
      trade_chat: "/2 ",
      local_defense_chat: "/3 ",
      services_chat: "/4 ",
      looking_for_group_chat: "/5 "
    };
    var enabled_languages = [
      "en",
      "fr"
    ];
    var default_channel = "say";
    var channelLanguages = {
      languages: languages,
      localized_channels: localized_channels,
      channel_commands: channel_commands,
      enabled_languages: enabled_languages,
      default_channel: default_channel
    };

    const PROFILE_EDITOR_ROUTE = "/decktation/profiles";
    function openProfileEditor() {
        deckyFrontendLib.Navigation.Navigate(PROFILE_EDITOR_ROUTE);
        deckyFrontendLib.Navigation.CloseSideMenus();
    }
    const chatOpenKeyLabels = {
        enter: "Enter",
        ctrl_enter: "Ctrl+Enter",
        shift_enter: "Shift+Enter",
        ctrl_shift_enter: "Ctrl+Shift+Enter",
    };
    const loadProfile = callable("get_profile_editor");
    const saveProfile = callable("save_profile_editor");
    const getPresets$1 = callable("get_presets");
    const getActivePreset = callable("get_active_preset");
    const createProfile = callable("create_profile");
    const deleteProfile = callable("delete_profile");
    const title = (channel) => channel.replace(/_/g, " ");
    const spokenLanguages = Object.entries(languageNames).map(([data, label]) => ({ data, label }));
    const localizedChannels = channelLanguages.localized_channels;
    const legacyLanguages = channelLanguages.languages;
    // Use raw full-screen controls, rather than Steam's tall quick-access form rows.
    function EditorTextField({ label, description, ...props }) {
        return React__default["default"].createElement("div", { className: "editor-field" },
            React__default["default"].createElement("div", { className: "editor-label" }, label),
            React__default["default"].createElement(deckyFrontendLib.TextField, { ...props, "aria-label": String(label), style: { height: 32, minHeight: 32, padding: "5px 8px", fontSize: 14, lineHeight: "20px", margin: 0 } }),
            description && React__default["default"].createElement("div", { className: "hint" }, description));
    }
    // Resolve Steam's keyboard styles rather than relying on version-specific hashes.
    const keyboardStyles = deckyFrontendLib.findModuleChild((module) => module?.VirtualKeyboardContainer && module?.Keyboard ? module : undefined) || {};
    const useSteamKeyboardManager = deckyFrontendLib.findModuleChild((module) => {
        if (!module || typeof module !== 'object')
            return undefined;
        return Object.values(module).find(value => typeof value === 'function' &&
            value.toString().length < 180 && value.toString().includes('?.VirtualKeyboardManager'));
    });
    const styles = `
.decktation-editor { position:fixed; inset:0; z-index:1; box-sizing:border-box; height:100vh; padding:44px 20px calc(56px + env(safe-area-inset-bottom,0px)); background:#101923; color:#ecf1f6; display:flex; flex-direction:column; gap:10px; font-size:14px; line-height:1.35; overflow:hidden; }
.decktation-editor * { box-sizing:border-box; }
.decktation-editor h1 { font-size:20px; line-height:1.2; margin:0; white-space:nowrap; }
.decktation-editor h2 { font-size:17px; line-height:1.25; margin:0; text-transform:capitalize; }
.decktation-editor .editor-header,.decktation-editor .editor-footer,.decktation-editor .tabs,.decktation-editor .inline { display:flex; align-items:center; gap:8px; min-width:0; }
.decktation-editor .editor-header { flex-shrink:0; justify-content:space-between; background:transparent; padding:0; min-height:36px; }
.decktation-editor .tabs { flex-shrink:0; }
.decktation-editor .profile-picker { display:flex; align-items:center; gap:8px; min-width:0; }
.decktation-editor .profile-picker > span { font-size:12px; color:#aab8c7; white-space:nowrap; }
.decktation-editor .profile-picker > :last-child { width:210px; min-width:0; }
.decktation-editor .profile-picker button,.decktation-editor .profile-picker [role="button"],.decktation-editor .profile-picker select { min-height:32px !important; height:32px !important; padding:4px 8px !important; font-size:14px !important; margin:0 !important; }
.decktation-editor .editor-button { display:block; min-height:32px !important; height:32px; min-width:0 !important; width:auto; margin:0 !important; padding:5px 10px !important; font-size:14px !important; line-height:20px !important; flex-shrink:0; white-space:nowrap; }
.decktation-editor .tabs .editor-button { width:100px; }
.decktation-editor .workspace { display:grid; grid-template-columns:minmax(210px,30%) minmax(0,1fr); gap:12px; min-height:0; flex:1; }
.decktation-editor .channel-list,.decktation-editor .details { min-height:0; min-width:0; padding:12px; border-radius:6px; background:#1b2836; }
.decktation-editor .channel-list { display:flex; flex-direction:column; gap:8px; overflow:hidden; }
.decktation-editor .channel-list > :not(.channel-rows) { flex-shrink:0; }
.decktation-editor .channel-rows { flex:1; overflow-y:auto; min-height:0; }
.decktation-editor .channel-row { margin:0 0 3px; border-left:3px solid transparent; }
.decktation-editor .channel-row.selected { border-color:#66c0f4; background:#263f53; }
.decktation-editor .channel-row .editor-button { width:100%; text-align:left; border-radius:3px; }
.decktation-editor .channel-label { display:flex; justify-content:space-between; align-items:center; gap:10px; width:100%; text-transform:capitalize; }
.decktation-editor .channel-label > span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.decktation-editor code { color:#9cc7e3; text-transform:none; font-size:13px; }
.decktation-editor .details { overflow-y:auto; }
.decktation-editor .details,.decktation-editor .keywords { scrollbar-gutter:stable; }
.decktation-editor .details[data-editor-editing="true"],.decktation-editor .keywords[data-editor-editing="true"] { padding-bottom:var(--editor-keyboard-padding,0px); scroll-padding-top:10px; }
.decktation-editor .details::-webkit-scrollbar,.decktation-editor .keywords::-webkit-scrollbar { width:8px; }
.decktation-editor .details::-webkit-scrollbar-thumb,.decktation-editor .keywords::-webkit-scrollbar-thumb { background:#60788a; border-radius:4px; }
.decktation-editor .details-body { display:flex; flex-direction:column; gap:12px; }
.decktation-editor .editor-field { display:flex; flex-direction:column; gap:4px; min-width:0; }
.decktation-editor .editor-label { font-size:13px; color:#cdd7e2; line-height:18px; }
.decktation-editor .editor-field input { width:100%; min-width:0; height:32px !important; min-height:32px !important; margin:0 !important; padding:5px 8px !important; font-size:14px !important; line-height:20px !important; background:#101923 !important; color:#ecf1f6 !important; border:1px solid #53687c !important; border-radius:4px; }
.decktation-editor .field { margin:0; }
.decktation-editor .trigger-section { display:flex; flex-direction:column; gap:8px; }
.decktation-editor .trigger-section .inline { align-items:flex-end; }
.decktation-editor .inline .editor-field { flex:1; }
.decktation-editor .chat-open-key { flex:1; min-width:0; max-width:240px; }
.decktation-editor .chat-open-key > * { width:100%; min-width:0; }
.decktation-editor .editor-button.chat-modifier { background:#374250 !important; color:#e3e8ee !important; border:1px solid #637286; }
.decktation-editor .editor-button.chat-modifier.is-active { background:#66c0f4 !important; color:#102334 !important; border-color:#9ddcff; font-weight:700; }
.decktation-editor .editor-button.chat-modifier:focus-visible { outline:2px solid #fff; outline-offset:2px; }
.decktation-editor .editor-button.chat-modifier:disabled { opacity:.45; }
.decktation-editor .chips { display:flex; flex-wrap:wrap; gap:6px; margin:0; }
.decktation-editor .hint { color:#aab8c7; font-size:12px; line-height:1.4; margin:0; }
.decktation-editor .editor-footer { flex-shrink:0; border-top:1px solid #344659; padding-top:8px; justify-content:space-between; min-height:40px; }
.decktation-editor .editor-footer [role="alert"],.decktation-editor .editor-footer [role="status"] { flex:1; min-width:0; text-align:center; }
.decktation-editor .keywords { flex:1; min-height:0; overflow-y:auto; background:#1b2836; padding:16px; border-radius:6px; display:flex; flex-direction:column; gap:12px; }
.decktation-editor .notice { padding:10px; background:#354557; border-radius:6px; flex-shrink:0; }
.decktation-editor .error { color:#ffb7b7; font-size:12px; }
@media (max-width:850px) { .decktation-editor { padding:36px 12px calc(56px + env(safe-area-inset-bottom,0px)); gap:8px; } .decktation-editor h1 { font-size:18px; } .decktation-editor .profile-picker > span { display:none; } .decktation-editor .profile-picker > :last-child { width:190px; } .decktation-editor .tabs .editor-button { width:88px; } .decktation-editor .channel-list,.decktation-editor .details { padding:10px; } }
`;
    function ProfileEditor() {
        const [game, setGame] = React.useState("");
        const [presets, setPresets] = React.useState([]);
        const [profile, setProfile] = React.useState(null);
        const [transcriptionLanguage, setTranscriptionLanguage] = React.useState("auto");
        const [selected, setSelected] = React.useState("");
        const [tab, setTab] = React.useState("channels");
        const [canDelete, setCanDelete] = React.useState(false);
        const [confirmDelete, setConfirmDelete] = React.useState(false);
        const [activeGame, setActiveGame] = React.useState("");
        const [creatingProfile, setCreatingProfile] = React.useState(false);
        const [profileName, setProfileName] = React.useState("");
        const [search, setSearch] = React.useState("");
        const [newChannel, setNewChannel] = React.useState("");
        const [addingChannel, setAddingChannel] = React.useState(false);
        const [trigger, setTrigger] = React.useState("");
        const [keyword, setKeyword] = React.useState("");
        const [busy, setBusy] = React.useState(false);
        const [dirty, setDirty] = React.useState(false);
        const [message, setMessage] = React.useState("");
        const [error, setError] = React.useState("");
        const [pendingAction, setPendingAction] = React.useState(null);
        const keyboardManager = useSteamKeyboardManager?.();
        const details = React.useRef(null);
        const editor = React.useRef(null);
        React.useEffect(() => {
            const root = editor.current;
            if (!root)
                return;
            const document = root.ownerDocument;
            const window = document.defaultView;
            let frame = 0;
            let input = null;
            let keyboardVisible = !!keyboardManager?.IsShowingVirtualKeyboard?.Value;
            const initialViewportHeight = window.visualViewport?.height ?? window.innerHeight;
            let adjustedPane = null;
            let originalScroll = 0;
            const restore = () => {
                if (!adjustedPane)
                    return;
                adjustedPane.removeAttribute('data-editor-editing');
                adjustedPane.style.removeProperty('--editor-keyboard-padding');
                adjustedPane.scrollTop = originalScroll;
                adjustedPane = null;
            };
            const revealInput = () => {
                cancelAnimationFrame(frame);
                frame = requestAnimationFrame(() => {
                    if (!input || !root.contains(input)) {
                        restore();
                        return;
                    }
                    const pane = input.closest('.details, .keywords');
                    if (!pane) {
                        restore();
                        return;
                    }
                    let visibleBottom = window.innerHeight;
                    let measuredKeyboard = false;
                    for (const className of [keyboardStyles.Keyboard]) {
                        if (!className)
                            continue;
                        for (const keyboard of Array.from(document.getElementsByClassName(className))) {
                            const bounds = keyboard.getBoundingClientRect();
                            if (bounds.height > 0 && bounds.width > 0 && bounds.bottom > 0 && bounds.top < window.innerHeight &&
                                getComputedStyle(keyboard).visibility !== 'hidden') {
                                visibleBottom = Math.min(visibleBottom, Math.max(0, bounds.top));
                                measuredKeyboard = true;
                            }
                        }
                    }
                    // Steam may render the keyboard in another window. Only reserve
                    // fallback space when its own manager confirms it is open.
                    if (keyboardVisible && !measuredKeyboard)
                        visibleBottom = Math.min(visibleBottom, window.innerHeight * 0.45);
                    // Use a viewport reduction only after mount; Steam's initial
                    // visual viewport can describe an unrelated overlay.
                    const viewport = window.visualViewport;
                    const viewportReduced = !!viewport && initialViewportHeight - viewport.height > 100;
                    if (viewportReduced && viewport)
                        visibleBottom = Math.min(visibleBottom, viewport.offsetTop + viewport.height);
                    if (visibleBottom >= window.innerHeight && !viewportReduced) {
                        restore();
                        return;
                    }
                    const bottom = input.getBoundingClientRect().bottom;
                    const limit = Math.min(visibleBottom, pane.getBoundingClientRect().bottom) - 40;
                    if (bottom <= limit)
                        return;
                    if (adjustedPane !== pane) {
                        restore();
                        adjustedPane = pane;
                        originalScroll = pane.scrollTop;
                    }
                    const padding = `${Math.ceil(window.innerHeight - visibleBottom + input.offsetHeight + 80)}px`;
                    if (pane.style.getPropertyValue('--editor-keyboard-padding') !== padding)
                        pane.style.setProperty('--editor-keyboard-padding', padding);
                    if (!pane.hasAttribute('data-editor-editing'))
                        pane.setAttribute('data-editor-editing', 'true');
                    pane.scrollTop += Math.ceil(bottom - limit);
                });
            };
            const keyboardSubscription = keyboardManager?.IsShowingVirtualKeyboard?.Subscribe((visible) => {
                keyboardVisible = visible;
                revealInput();
            });
            const resize = revealInput;
            const observer = new MutationObserver(revealInput);
            observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
            const onFocus = (event) => {
                const target = event.target;
                restore();
                input = target.matches('input, textarea') ? target : null;
                revealInput();
            };
            const onDirection = (event) => {
                if (moveEditorFocus(root, event.detail.button, event.target)) {
                    event.preventDefault();
                    event.stopPropagation();
                }
            };
            const onKey = (event) => {
                if (moveEditorKeyFocus(root, event)) {
                    event.preventDefault();
                    event.stopPropagation();
                }
            };
            root.addEventListener('vgp_ondirection', onDirection, true);
            root.addEventListener('keydown', onKey, true);
            root.addEventListener('focusin', onFocus);
            window.addEventListener('resize', resize);
            window.visualViewport?.addEventListener('resize', resize);
            window.visualViewport?.addEventListener('scroll', resize);
            return () => {
                keyboardSubscription?.Unsubscribe?.();
                observer.disconnect();
                cancelAnimationFrame(frame);
                restore();
                root.removeEventListener('vgp_ondirection', onDirection, true);
                root.removeEventListener('keydown', onKey, true);
                root.removeEventListener('focusin', onFocus);
                window.removeEventListener('resize', resize);
                window.visualViewport?.removeEventListener('resize', resize);
                window.visualViewport?.removeEventListener('scroll', resize);
            };
        }, [keyboardManager]);
        const mounted = React.useRef(true);
        React.useEffect(() => {
            mounted.current = true;
            Promise.all([getPresets$1(), getActivePreset()]).then(([result, active]) => {
                if (!mounted.current)
                    return;
                if (!result.success || !active.success) {
                    setError(result.error || active.error);
                    return;
                }
                setPresets(result.presets);
                setGame(active.game);
                setActiveGame(active.game);
            }).catch(error => { if (mounted.current)
                setError(String(error)); });
            return () => { mounted.current = false; };
        }, []);
        React.useEffect(() => {
            if (!game)
                return;
            let active = true;
            setCanDelete(false);
            setProfile(null);
            setError("");
            setMessage("");
            setDirty(false);
            setSearch("");
            setTrigger("");
            setKeyword("");
            setNewChannel("");
            setAddingChannel(false);
            loadProfile(game).then(result => {
                if (!active)
                    return;
                if (!result.success) {
                    setError(result.error);
                    return;
                }
                setCanDelete(!!result.can_delete);
                setTranscriptionLanguage(result.transcription_language || "auto");
                const loaded = result.profile;
                setProfile({ ...loaded, hotwords: Array.isArray(loaded.hotwords) ? loaded.hotwords : loaded.hotwords ? [loaded.hotwords] : [] });
                setSelected(loaded.default_channel);
            }).catch(error => { if (active)
                setError(String(error)); });
            return () => { active = false; };
        }, [game]);
        function update(next) { setProfile(next); setDirty(true); setMessage(""); setError(""); }
        const channelOpenKey = profile?.channel_open_keys?.[selected];
        const effectiveOpenKey = channelOpenKey === undefined
            ? (profile?.chat_open_key === undefined ? "enter" : profile.chat_open_key)
            : channelOpenKey;
        const hasCtrl = effectiveOpenKey === "ctrl_enter" || effectiveOpenKey === "ctrl_shift_enter";
        const hasShift = effectiveOpenKey === "shift_enter" || effectiveOpenKey === "ctrl_shift_enter";
        function setChannelOpenKey(key) {
            if (!profile)
                return;
            const keys = { ...profile.channel_open_keys };
            if (key === undefined)
                delete keys[selected];
            else
                keys[selected] = key;
            update({ ...profile, channel_open_keys: keys });
        }
        function setChatModifiers(ctrl, shift) {
            const key = ctrl ? (shift ? "ctrl_shift_enter" : "ctrl_enter")
                : (shift ? "shift_enter" : "enter");
            setChannelOpenKey(key);
        }
        function leave(nextGame) {
            if (busy)
                return;
            if (dirty || trigger.trim() || keyword.trim() || newChannel.trim()) {
                setPendingAction(nextGame ? { game: nextGame } : {});
                return;
            }
            if (nextGame)
                setGame(nextGame);
            else
                deckyFrontendLib.Navigation.NavigateBack();
        }
        async function save() {
            if (!profile)
                return;
            if (trigger.trim() || keyword.trim() || newChannel.trim()) {
                setError(t("Add or clear the text you entered before saving."));
                return;
            }
            setBusy(true);
            setError("");
            try {
                const channels = Object.fromEntries(Object.entries(profile.channels).map(([key, command]) => {
                    const prefix = command.trim();
                    return [key, prefix && !/^[@$#%&]$/.test(prefix) ? prefix + " " : prefix];
                }));
                const result = await saveProfile(game, { ...profile, channels });
                if (!mounted.current)
                    return;
                if (!result.success)
                    throw new Error(result.error);
                setProfile({ ...profile, channels });
                setDirty(false);
                setMessage(t("Saved"));
            }
            catch (error) {
                if (mounted.current)
                    setError(String(error));
            }
            finally {
                if (mounted.current)
                    setBusy(false);
            }
        }
        const pending = pendingAction !== null;
        const disabled = busy || pending || creatingProfile || confirmDelete;
        const filtered = profile ? Object.keys(profile.channels).filter(channel => `${title(channel)} ${profile.channels[channel]} ${Object.entries(profile.channel_triggers).filter(([, value]) => value === channel).map(([key]) => key).join(" ")}`.toLowerCase().includes(search.toLowerCase())) : [];
        const aliases = profile ? Object.entries(profile.channel_triggers).filter(([, channel]) => channel === selected).map(([phrase]) => phrase) : [];
        const triggerLanguage = profile?.channel_trigger_language || "auto";
        const effectiveLanguage = triggerLanguage === "auto" ? transcriptionLanguage : triggerLanguage;
        const builtInTriggers = localizedChannels[effectiveLanguage]?.[selected]
            ?? channelLanguages.enabled_languages.flatMap(language => legacyLanguages[language]?.channels[selected] || []);
        const navigate = (event) => {
            if (!busy && editor.current && moveEditorFocus(editor.current, event.detail.button, event.target)) {
                event.preventDefault();
                event.stopPropagation();
            }
        };
        return React__default["default"].createElement(deckyFrontendLib.Focusable, { ref: editor, className: "decktation-editor", "flow-children": "column", onGamepadDirection: navigate, onCancel: (event) => { event.stopPropagation(); event.preventDefault(); if (busy)
                return; if (confirmDelete)
                setConfirmDelete(false);
            else if (pending)
                setPendingAction(null);
            else if (creatingProfile)
                setCreatingProfile(false);
            else
                leave(); }, onCancelActionDescription: t("Back") },
            React__default["default"].createElement("style", null, styles),
            React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "editor-header", role: "banner", "flow-children": "row", "data-nav-row": true },
                React__default["default"].createElement("h1", null, t("Game profiles")),
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "tabs", "flow-children": "row", "data-nav-row": true },
                    React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled, onClick: () => setTab("channels") },
                        tab === "channels" ? "● " : "",
                        t("Channels")),
                    React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled, onClick: () => setTab("keywords") },
                        tab === "keywords" ? "● " : "",
                        t("Keywords")),
                    React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled, onClick: () => setTab("sending") },
                        tab === "sending" ? "● " : "",
                        t("Sending"))),
                React__default["default"].createElement("div", { className: "profile-picker" },
                    React__default["default"].createElement("span", null, t("Game profile")),
                    React__default["default"].createElement(deckyFrontendLib.Dropdown, { menuLabel: t("Game profile"), rgOptions: presets.map(preset => ({ data: preset.id, label: t(preset.name) })), selectedOption: game, disabled: disabled, onChange: option => { if (String(option.data) !== game)
                            leave(String(option.data)); } }))),
            confirmDelete && React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "notice", role: "alertdialog", "aria-label": t("Delete profile") },
                React__default["default"].createElement("div", null, t('Delete profile "{name}" and all its settings? Unsaved changes will also be lost.', { name: presets.find(preset => preset.id === game)?.name || game })),
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "inline", "flow-children": "row", "data-nav-row": true },
                    React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", autoFocus: true, disabled: busy, onClick: () => setConfirmDelete(false) }, t("Cancel")),
                    React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: busy, onClick: async () => {
                            setBusy(true);
                            setError("");
                            try {
                                const result = await deleteProfile(game);
                                if (!result.success) {
                                    setError(t(result.error));
                                    return;
                                }
                                setPresets(current => current.filter(preset => preset.id !== game));
                                setGame(result.active_game);
                                setActiveGame(result.active_game);
                                setConfirmDelete(false);
                            }
                            catch (error) {
                                setError(String(error));
                            }
                            finally {
                                setBusy(false);
                            }
                        } }, t("Delete profile")))),
            creatingProfile && React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "notice", "flow-children": "column" },
                React__default["default"].createElement(EditorTextField, { label: t("New profile name"), autoFocus: true, value: profileName, disabled: busy, onChange: event => setProfileName(event.target.value) }),
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "inline", "flow-children": "row", "data-nav-row": true },
                    React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: busy || !profileName.trim(), onClick: async () => {
                            setBusy(true);
                            setError("");
                            try {
                                const result = await createProfile(profileName.trim());
                                if (!result.success) {
                                    setError(result.error);
                                    return;
                                }
                                setPresets(current => [...current, { id: result.id, name: result.name }]);
                                setGame(result.id);
                                setTab("channels");
                                setCreatingProfile(false);
                                setProfileName("");
                            }
                            catch (error) {
                                setError(String(error));
                            }
                            finally {
                                setBusy(false);
                            }
                        } }, t("Create profile")),
                    React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: busy, onClick: () => setCreatingProfile(false) }, t("Cancel")))),
            pending && React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "notice", role: "alertdialog", "aria-label": t("Unsaved changes") },
                React__default["default"].createElement("div", null, t("Discard unsaved changes?")),
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "inline", "flow-children": "row", "data-nav-row": true },
                    React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", onClick: () => setPendingAction(null) }, t("Keep editing")),
                    React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", onClick: () => { const next = pendingAction?.game; setPendingAction(null); if (next)
                            setGame(next);
                        else
                            deckyFrontendLib.Navigation.NavigateBack(); } }, t("Discard changes")))),
            !profile && React__default["default"].createElement("div", { role: "status" }, error || t("Loading...")),
            profile && tab === "sending" && React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "keywords", "flow-children": "column" },
                React__default["default"].createElement("h2", null, t("Sending")),
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "inline", "flow-children": "row", "data-nav-row": true },
                    React__default["default"].createElement("span", null, t("Spoken channel language")),
                    React__default["default"].createElement(deckyFrontendLib.Dropdown, { menuLabel: t("Spoken channel language"), disabled: disabled, rgOptions: [{ data: "auto", label: t("Follow transcription language") }, ...spokenLanguages], selectedOption: triggerLanguage, onChange: option => update({ ...profile, channel_trigger_language: String(option.data) }) })),
                effectiveLanguage === "auto" && React__default["default"].createElement("p", { className: "hint" }, t("Auto Detect matches channel phrases across all supported languages.")),
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "inline", "flow-children": "row", "data-nav-row": true },
                    React__default["default"].createElement("span", null, t("Submit chat with")),
                    React__default["default"].createElement(deckyFrontendLib.Dropdown, { menuLabel: t("Submit chat with"), disabled: disabled, selectedOption: profile.chat_send_key === null ? "none" : profile.chat_send_key || "enter", rgOptions: [{ data: "enter", label: t("Enter") }, { data: "controller_a", label: t("Controller A") }, { data: "none", label: t("Do not submit") }], onChange: option => update({ ...profile, chat_send_key: option.data === "none" ? null : option.data }) })),
                React__default["default"].createElement("p", { className: "hint" }, t("Applies to this profile. Manual send still leaves chat unsent.")),
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "inline", "flow-children": "row", "data-nav-row": true },
                    React__default["default"].createElement("span", null, t("Casual chat formatting")),
                    React__default["default"].createElement(deckyFrontendLib.Dropdown, { menuLabel: t("Casual chat formatting"), disabled: disabled, selectedOption: profile.casual_case ? "on" : "off", rgOptions: [{ data: "on", label: t("On") }, { data: "off", label: t("Off") }], onChange: option => update({ ...profile, casual_case: option.data === "on" }) })),
                React__default["default"].createElement("p", { className: "hint" }, t("Lowercase the first letter and remove automatic trailing periods. Turn off to preserve transcription capitalization and punctuation."))),
            profile && tab === "channels" && React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "workspace", "flow-children": "row" },
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "channel-list", "flow-children": "column", onGamepadDirection: navigate },
                    React__default["default"].createElement(EditorTextField, { label: t("Search channels"), value: search, disabled: disabled, onChange: event => setSearch(event.target.value) }),
                    React__default["default"].createElement(deckyFrontendLib.Focusable, { "flow-children": "column", onGamepadDirection: navigate, className: "channel-rows", "aria-label": t("Channel list") },
                        filtered.map(channel => React__default["default"].createElement("div", { key: channel, className: `channel-row ${selected === channel ? "selected" : ""}` },
                            React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled, onClick: () => {
                                    if (trigger.trim()) {
                                        setError(t("Add or clear the spoken trigger before selecting another channel."));
                                        return;
                                    }
                                    setSelected(channel);
                                    setError("");
                                    details.current?.querySelector('input, button, [role="button"]')?.focus();
                                } },
                                React__default["default"].createElement("span", { className: "channel-label" },
                                    React__default["default"].createElement("span", null,
                                        title(channel),
                                        profile.default_channel === channel ? " ★" : ""),
                                    React__default["default"].createElement("code", null, profile.channels[channel].trim() || t("Text only")))))),
                        !filtered.length && React__default["default"].createElement("p", { className: "hint" }, t("No matching channels"))),
                    !addingChannel && React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled, onClick: () => setAddingChannel(true) }, t("Add channel")),
                    addingChannel && React__default["default"].createElement(React__default["default"].Fragment, null,
                        React__default["default"].createElement(EditorTextField, { label: t("New channel name"), value: newChannel, disabled: disabled, onChange: event => setNewChannel(event.target.value) }),
                        React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled || !/^[a-z][a-z0-9_]{0,39}$/.test(newChannel) || newChannel in profile.channels || Object.keys(profile.channels).length >= 40, onClick: () => {
                                if (trigger.trim()) {
                                    setError(t("Add or clear the spoken trigger before adding a channel."));
                                    return;
                                }
                                if (profile.channel_triggers[title(newChannel)]) {
                                    setError(t("This name is already a spoken trigger for another channel."));
                                    return;
                                }
                                update({ ...profile, channels: { ...profile.channels, [newChannel]: "" }, channel_triggers: { ...profile.channel_triggers, [title(newChannel)]: newChannel } });
                                setSelected(newChannel);
                                setSearch("");
                                setNewChannel("");
                                setAddingChannel(false);
                            } }, t("Add channel")),
                        React__default["default"].createElement("div", { className: "hint" }, t("Use lowercase letters, numbers, or underscores. Start with a letter.")),
                        React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled, onClick: () => { setAddingChannel(false); setNewChannel(""); } }, t("Cancel")))),
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "details", "flow-children": "column", onGamepadDirection: navigate },
                    React__default["default"].createElement(deckyFrontendLib.Focusable, { ref: details, className: "details-body", "flow-children": "column" },
                        React__default["default"].createElement("h2", null, title(selected)),
                        React__default["default"].createElement("div", { className: "field" },
                            React__default["default"].createElement(EditorTextField, { label: t("Chat command"), value: profile.channels[selected] || "", disabled: disabled, description: t('Include a space after the chat command, for example "/p ". Leave empty to type without a channel command.'), onChange: event => update({ ...profile, channels: { ...profile.channels, [selected]: event.target.value } }) })),
                        React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "inline", "flow-children": "row", "data-nav-row": true },
                            React__default["default"].createElement("span", null, t("Open chat with")),
                            React__default["default"].createElement("div", { className: "chat-open-key" },
                                React__default["default"].createElement(deckyFrontendLib.Dropdown, { menuLabel: t("Open chat with"), disabled: disabled, selectedOption: channelOpenKey === undefined ? "default" : channelOpenKey === null ? "none" : "enter", rgOptions: [
                                        { data: "default", label: `${t("Profile default")} (${t(profile.chat_open_key === null
                                            ? "None (chat already open)" : chatOpenKeyLabels[profile.chat_open_key ?? "enter"] ?? profile.chat_open_key)})` },
                                        { data: "enter", label: t("Enter") },
                                        { data: "none", label: t("None (chat already open)") },
                                    ], onChange: option => {
                                        if (option.data === "default")
                                            setChannelOpenKey(undefined);
                                        else if (option.data === "none")
                                            setChannelOpenKey(null);
                                        else
                                            setChatModifiers(hasCtrl, hasShift);
                                    } })),
                            React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: `editor-button chat-modifier${hasCtrl ? " is-active" : ""}`, "aria-pressed": hasCtrl, disabled: disabled || effectiveOpenKey === null, onClick: () => setChatModifiers(!hasCtrl, hasShift) },
                                hasCtrl ? "✓ " : "",
                                t("Ctrl")),
                            React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: `editor-button chat-modifier${hasShift ? " is-active" : ""}`, "aria-pressed": hasShift, disabled: disabled || effectiveOpenKey === null, onClick: () => setChatModifiers(hasCtrl, !hasShift) },
                                hasShift ? "✓ " : "",
                                t("Shift"))),
                        React__default["default"].createElement("div", { className: "field" },
                            React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled || profile.default_channel === selected, onClick: () => update({ ...profile, default_channel: selected }) },
                                profile.default_channel === selected ? "★ " : "☆ ",
                                t("Use as default channel"))),
                        React__default["default"].createElement("div", { className: "trigger-section" },
                            React__default["default"].createElement("h2", null, t("Additional spoken triggers")),
                            React__default["default"].createElement("p", { className: "hint" }, builtInTriggers.length
                                ? t("Trigger examples: {triggers}", { triggers: builtInTriggers.join(" · ") })
                                : t("Say a trigger before your message to select this channel. Built-in language triggers remain available.")),
                            React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "chips", "flow-children": "row", "data-nav-row": true }, aliases.map(phrase => React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", key: phrase, disabled: disabled, onClick: () => {
                                    const next = { ...profile.channel_triggers };
                                    delete next[phrase];
                                    update({ ...profile, channel_triggers: next });
                                } },
                                t("Remove trigger"),
                                ": ",
                                phrase,
                                " \u00D7"))),
                            React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "inline", "flow-children": "row", "data-nav-row": true },
                                React__default["default"].createElement(EditorTextField, { label: t("New spoken trigger"), value: trigger, disabled: disabled, onChange: event => setTrigger(event.target.value) }),
                                React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled || !trigger.trim(), onClick: () => {
                                        const phrase = trigger.trim().toLowerCase();
                                        if (phrase in profile.channel_triggers && profile.channel_triggers[phrase] !== selected) {
                                            setError(t("Each spoken trigger must belong to one channel."));
                                            return;
                                        }
                                        update({ ...profile, channel_triggers: { ...profile.channel_triggers, [phrase]: selected } });
                                        setTrigger("");
                                    } }, t("Add trigger"))))))),
            profile && tab === "keywords" && React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "keywords", "flow-children": "column" },
                React__default["default"].createElement("h2", null, t("Recognition keywords")),
                React__default["default"].createElement("p", { className: "hint" }, t("Names and game terms that help Whisper recognize speech. These hints apply to every channel in this game profile.")),
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "inline", "flow-children": "row", "data-nav-row": true },
                    React__default["default"].createElement(EditorTextField, { label: t("New keyword"), value: keyword, disabled: disabled, onChange: event => setKeyword(event.target.value) }),
                    React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled || !keyword.trim() || profile.hotwords.length >= 100, onClick: () => {
                            const word = keyword.trim();
                            if (!profile.hotwords.includes(word))
                                update({ ...profile, hotwords: [...profile.hotwords, word] });
                            setKeyword("");
                        } }, t("Add keyword"))),
                React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "chips", "flow-children": "row", "data-nav-row": true }, profile.hotwords.map((word, index) => React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", key: `${index}-${word}`, disabled: disabled, onClick: () => update({ ...profile, hotwords: profile.hotwords.filter((_, position) => position !== index) }) },
                    t("Remove keyword"),
                    ": ",
                    word,
                    " \u00D7"))),
                !profile.hotwords.length && React__default["default"].createElement("p", { className: "hint" }, t("No custom keywords yet. Add character names, places, or unusual game terms."))),
            React__default["default"].createElement(deckyFrontendLib.Focusable, { className: "editor-footer", role: "contentinfo", "flow-children": "row", "data-nav-row": true },
                React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled || !profile, onClick: () => {
                        if (dirty) {
                            setError(t("Save or discard your changes before creating a profile."));
                            return;
                        }
                        setCreatingProfile(true);
                        setError("");
                    } }, t("New profile")),
                canDelete && React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled, onClick: () => {
                        if (game === activeGame) {
                            setError(t("Switch to another active profile in Mode before deleting this profile."));
                            return;
                        }
                        setConfirmDelete(true);
                        setError("");
                    } }, t("Delete profile")),
                React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: busy || confirmDelete, onClick: () => leave() }, t("Back")),
                React__default["default"].createElement("div", { role: error ? "alert" : "status", className: error ? "error" : "hint" }, error || (dirty ? t("Unsaved changes") : message)),
                React__default["default"].createElement(deckyFrontendLib.DialogButton, { className: "editor-button", disabled: disabled || !profile || !dirty, onClick: save }, busy ? t("Saving...") : t("Save changes"))));
    }

    const ACTIVE = new Set(["starting", "recording", "stopping"]);
    const STATES = new Set(["idle", ...ACTIVE, "ready", "failed"]);
    const idle = () => ({ success: true, session: null, revision: 0, state: "idle",
        remaining_ms: 0, event_count: 0, device_count: 0, metadata: {}, report: null });
    const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
    const LIVE_BUTTONS = new Set(["A", "B", "X", "Y", "L1", "R1", "L2", "R2", "L3", "R3",
        "L4", "R4", "L5", "R5", "View", "Menu", "D-pad Up", "D-pad Down", "D-pad Left", "D-pad Right",
        "Left Trackpad", "Right Trackpad"]);
    const liveSource = (value) => typeof value === "string" && /^source_([1-9]|1[0-6])$/.test(value);
    const liveCode = (value) => Number.isInteger(value) &&
        ((value >= 0x100 && value <= 0x15f) || (value >= 0x220 && value <= 0x223) || (value >= 0x2c0 && value <= 0x2ff));
    function liveInput(value) {
        if (!object(value) || !Array.isArray(value.pressed) || value.pressed.length > 32 ||
            !value.pressed.every((entry) => object(entry) && liveSource(entry.source) && LIVE_BUTTONS.has(entry.button)))
            return null;
        const event = value.last_event;
        if (event !== null && (!object(event) || !Number.isFinite(event.at_ms) || event.at_ms < 0 || event.at_ms > 30000 ||
            !liveSource(event.source) || !["key", "hid", "mapped", "binding"].includes(event.kind) || typeof event.pressed !== "boolean" ||
            (event.button !== undefined && !LIVE_BUTTONS.has(event.button)) ||
            (event.code !== undefined && !liveCode(event.code)) ||
            (event.kind === "key" ? !liveCode(event.code) : !LIVE_BUTTONS.has(event.button))))
            return null;
        return { pressed: value.pressed.map(({ source, button }) => ({ source, button })),
            last_event: event === null ? null : { at_ms: event.at_ms, source: event.source, kind: event.kind,
                ...(event.button !== undefined ? { button: event.button } : {}),
                ...(event.code !== undefined ? { code: event.code } : {}), pressed: event.pressed } };
    }
    class ControllerDebugClient {
        constructor(rpc) {
            this.rpc = rpc;
            this.view = { snapshot: idle(), pending: null, error: "" };
            this.listeners = new Set();
            this.epoch = 0;
            this.disposed = false;
            this.cancelRequests = new Set();
        }
        subscribe(listener) {
            this.listeners.add(listener);
            listener(this.view);
            return () => { this.listeners.delete(listener); };
        }
        emit(patch) {
            this.view = { ...this.view, ...patch };
            for (const listener of this.listeners)
                listener(this.view);
        }
        clearPoll() {
            if (this.pollTimer !== undefined)
                clearTimeout(this.pollTimer);
            this.pollTimer = undefined;
        }
        async request(invoke, timeout = 5000) {
            let timer;
            let cancel = () => { };
            try {
                return await new Promise((resolve, reject) => {
                    cancel = () => reject(new Error("Controller debugger disconnected."));
                    this.cancelRequests.add(cancel);
                    timer = setTimeout(() => reject(new Error("Controller debugger did not respond. Try a new capture.")), timeout);
                    Promise.resolve().then(invoke).then(resolve, reject);
                });
            }
            finally {
                if (timer !== undefined)
                    clearTimeout(timer);
                this.cancelRequests.delete(cancel);
            }
        }
        accept(result, expectedSession) {
            if (!result?.success)
                throw new Error(result?.error || "Could not read controller report");
            if (!STATES.has(result.state) || !Number.isInteger(result.revision) || result.revision < 0 ||
                !Number.isInteger(result.remaining_ms) || result.remaining_ms < 0 || result.remaining_ms > 30000 ||
                !Number.isInteger(result.event_count) || result.event_count < 0 ||
                !Number.isInteger(result.device_count) || result.device_count < 0 ||
                !object(result.metadata) ||
                (result.state === "idle" ? result.session !== null : typeof result.session !== "string" || !result.session) ||
                (expectedSession !== undefined && result.session !== expectedSession) ||
                (result.state === "ready" && (!object(result.report) || !["complete", "stopped"].includes(result.report.phase)))) {
                throw new Error("Invalid controller capture status. Reopen Diagnostics to reconnect.");
            }
            const current = this.view.snapshot;
            if (current.session === result.session && result.revision < current.revision)
                return;
            // Even a newer stale transport response cannot resurrect a terminal session.
            if (current.session === result.session && ["ready", "failed"].includes(current.state) && ACTIVE.has(result.state))
                return;
            this.emit({ snapshot: { ...result, report: result.state === "ready" ? result.report : null,
                    live_input: result.state === "recording" ? liveInput(result.live_input) : null }, error: "" });
        }
        schedulePoll() {
            this.clearPoll();
            if (this.disposed || this.view.pending || this.view.error || !ACTIVE.has(this.view.snapshot.state))
                return;
            this.pollTimer = setTimeout(() => this.poll(), 250);
        }
        async poll() {
            this.pollTimer = undefined;
            const token = this.epoch;
            const session = this.view.snapshot.session;
            if (!session || this.disposed || this.view.pending)
                return;
            try {
                const result = await this.request(() => this.rpc.get(session));
                if (!this.disposed && token === this.epoch)
                    this.accept(result, session);
            }
            catch (error) {
                if (!this.disposed && token === this.epoch)
                    this.emit({ error: error.message, snapshot: { ...this.view.snapshot, live_input: null } });
            }
            finally {
                if (!this.disposed && token === this.epoch)
                    this.schedulePoll();
            }
        }
        async command(pending, invoke, expectedSession) {
            const token = ++this.epoch;
            this.clearPoll();
            this.emit({ pending, error: "" });
            try {
                const result = await this.request(invoke, pending === "upload" ? 15000 : 5000);
                if (!this.disposed && token === this.epoch)
                    this.accept(result, expectedSession);
            }
            catch (error) {
                if (!this.disposed && token === this.epoch)
                    this.emit({ error: error.message, snapshot: { ...this.view.snapshot, live_input: null } });
            }
            finally {
                if (!this.disposed && token === this.epoch) {
                    this.emit({ pending: null });
                    this.schedulePoll();
                }
            }
        }
        async connect() {
            this.disposed = false;
            await this.command("resume", () => this.rpc.resume());
        }
        async start() {
            if (this.disposed || (this.view.pending && this.view.pending !== "resume") || ACTIVE.has(this.view.snapshot.state))
                return;
            await this.command("start", () => this.rpc.start());
        }
        async stop() {
            const { snapshot, pending } = this.view;
            if (this.disposed || pending || !snapshot.session || !["starting", "recording"].includes(snapshot.state))
                return;
            await this.command("stop", () => this.rpc.stop(snapshot.session), snapshot.session);
        }
        async refresh() {
            if (!this.disposed && !this.view.pending)
                await this.command("resume", () => this.rpc.resume());
        }
        async upload() {
            const { snapshot, pending } = this.view;
            if (this.disposed || pending || snapshot.state !== "ready" || !snapshot.session || snapshot.event_id)
                return;
            await this.command("upload", () => this.rpc.upload(snapshot.session, true), snapshot.session);
        }
        dispose() {
            this.disposed = true;
            ++this.epoch;
            this.clearPoll();
            for (const cancel of this.cancelRequests)
                cancel();
            this.listeners.clear();
        }
    }

    var version = "0.5.0";

    // Read the actual QAM surface. Document visibility alone does not establish
    // whether a persistent Steam sidebar is on screen.
    function quickAccessVisibility(documents, classNames) {
        let foundMenu = false;
        for (const doc of documents) {
            // Prefer the sidebar itself over its full-screen transparent container.
            for (const name of classNames) {
                if (!name)
                    continue;
                const menus = Array.from(doc.getElementsByClassName(name));
                if (!menus.length)
                    continue;
                foundMenu = true;
                if (doc.hidden)
                    break;
                const view = doc.defaultView;
                if (!view)
                    break;
                for (const menu of menus) {
                    if (!menu.isConnected)
                        continue;
                    const rect = menu.getBoundingClientRect();
                    if (rect.width <= 0 || rect.height <= 0 || rect.right <= 0 || rect.bottom <= 0 || rect.left >= view.innerWidth || rect.top >= view.innerHeight)
                        continue;
                    let visible = true;
                    for (let node = menu; node; node = node.parentElement) {
                        const style = view.getComputedStyle(node);
                        if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse" || Number(style.opacity) === 0) {
                            visible = false;
                            break;
                        }
                    }
                    if (visible)
                        return true;
                }
                break;
            }
        }
        // Missing markup is unknown, rather than an assertion that QAM is open.
        return foundMenu ? false : null;
    }

    var DefaultContext = {
      color: undefined,
      size: undefined,
      className: undefined,
      style: undefined,
      attr: undefined
    };
    var IconContext = React__default["default"].createContext && React__default["default"].createContext(DefaultContext);

    var __assign = window && window.__assign || function () {
      __assign = Object.assign || function (t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
          s = arguments[i];
          for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p)) t[p] = s[p];
        }
        return t;
      };
      return __assign.apply(this, arguments);
    };
    var __rest = window && window.__rest || function (s, e) {
      var t = {};
      for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0) t[p] = s[p];
      if (s != null && typeof Object.getOwnPropertySymbols === "function") for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
        if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i])) t[p[i]] = s[p[i]];
      }
      return t;
    };
    function Tree2Element(tree) {
      return tree && tree.map(function (node, i) {
        return React__default["default"].createElement(node.tag, __assign({
          key: i
        }, node.attr), Tree2Element(node.child));
      });
    }
    function GenIcon(data) {
      // eslint-disable-next-line react/display-name
      return function (props) {
        return React__default["default"].createElement(IconBase, __assign({
          attr: __assign({}, data.attr)
        }, props), Tree2Element(data.child));
      };
    }
    function IconBase(props) {
      var elem = function (conf) {
        var attr = props.attr,
          size = props.size,
          title = props.title,
          svgProps = __rest(props, ["attr", "size", "title"]);
        var computedSize = size || conf.size || "1em";
        var className;
        if (conf.className) className = conf.className;
        if (props.className) className = (className ? className + " " : "") + props.className;
        return React__default["default"].createElement("svg", __assign({
          stroke: "currentColor",
          fill: "currentColor",
          strokeWidth: "0"
        }, conf.attr, attr, svgProps, {
          className: className,
          style: __assign(__assign({
            color: props.color || conf.color
          }, conf.style), props.style),
          height: computedSize,
          width: computedSize,
          xmlns: "http://www.w3.org/2000/svg"
        }), title && React__default["default"].createElement("title", null, title), props.children);
      };
      return IconContext !== undefined ? React__default["default"].createElement(IconContext.Consumer, null, function (conf) {
        return elem(conf);
      }) : elem(DefaultContext);
    }

    // THIS FILE IS AUTO GENERATED
    function FaArrowCircleUp (props) {
      return GenIcon({"tag":"svg","attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M8 256C8 119 119 8 256 8s248 111 248 248-111 248-248 248S8 393 8 256zm143.6 28.9l72.4-75.5V392c0 13.3 10.7 24 24 24h16c13.3 0 24-10.7 24-24V209.4l72.4 75.5c9.3 9.7 24.8 9.9 34.3.4l10.9-11c9.4-9.4 9.4-24.6 0-33.9L273 107.7c-9.4-9.4-24.6-9.4-33.9 0L106.3 240.4c-9.4 9.4-9.4 24.6 0 33.9l10.9 11c9.6 9.5 25.1 9.3 34.4-.4z"}}]})(props);
    }function FaMicrophone (props) {
      return GenIcon({"tag":"svg","attr":{"viewBox":"0 0 352 512"},"child":[{"tag":"path","attr":{"d":"M176 352c53.02 0 96-42.98 96-96V96c0-53.02-42.98-96-96-96S80 42.98 80 96v160c0 53.02 42.98 96 96 96zm160-160h-16c-8.84 0-16 7.16-16 16v48c0 74.8-64.49 134.82-140.79 127.38C96.71 376.89 48 317.11 48 250.3V208c0-8.84-7.16-16-16-16H16c-8.84 0-16 7.16-16 16v40.16c0 89.64 63.97 169.55 152 181.69V464H96c-8.84 0-16 7.16-16 16v16c0 8.84 7.16 16 16 16h160c8.84 0 16-7.16 16-16v-16c0-8.84-7.16-16-16-16h-56v-33.77C285.71 418.47 352 344.9 352 256v-48c0-8.84-7.16-16-16-16z"}}]})(props);
    }

    const ModelDownloadProgress = ({ progress }) => {
        const total = progress?.total && progress.total > 0 ? progress.total : undefined;
        const received = progress?.received || 0;
        const percent = total ? Math.min(100, Math.floor(received / total * 100)) : null;
        const mib = (bytes) => (bytes / 1048576).toFixed(1);
        return React__default["default"].createElement("div", { role: "status", "aria-live": "polite", style: { width: "100%" } },
            React__default["default"].createElement("progress", { "aria-label": t("Downloading transcription model..."), max: total || 1, value: total ? Math.min(received, total) : undefined, style: { width: "100%" } }),
            React__default["default"].createElement("div", null, percent !== null ? `${percent}% · ${mib(received)} / ${mib(total)} MiB` : `${mib(received)} MiB`),
            React__default["default"].createElement("div", null, !progress || received === 0 ? t("Waiting for download data...")
                : progress.seconds_since_data >= 10
                    ? t("No download data received for {seconds} seconds.", { seconds: progress.seconds_since_data })
                    : t("Receiving download data...")));
    };
    const setOverlayLabel = callable("set_overlay_transcribing_label");
    const syncOverlayLanguage = () => setOverlayLabel(t("Transcribing...")).catch(() => { });
    const getPluginUpdate = callable("get_plugin_update");
    const preparePluginUpdate = callable("prepare_plugin_update");
    const getStatus = callable("get_status");
    const startBindingCapture = callable("start_binding_capture");
    const getBindingCapture = callable("get_binding_capture");
    const cancelBindingCapture = callable("cancel_binding_capture");
    const startControllerDebug = callable("start_controller_debug");
    const getControllerDebug = callable("get_controller_debug");
    const stopControllerDebug = callable("stop_controller_debug");
    const uploadControllerDebug = callable("upload_controller_debug");
    const resumeControllerDebug = callable("resume_controller_debug");
    const getButtonConfig = callable("get_button_config");
    const setControllerBackendRpc = callable("set_controller_backend");
    const getPresets = callable("get_presets");
    const setEnabledRpc = callable("set_enabled");
    const loadModel = callable("load_model");
    const startRecording = callable("start_recording");
    const stopRecording = callable("stop_recording");
    const getLastTranscription = callable("get_last_transcription");
    const setSendingModeRpc = callable("set_sending_mode");
    const cancelDraftRpc = callable("cancel_draft");
    const armDraftRpc = callable("arm_draft");
    const setReviewContextRpc = callable("set_review_context");
    const sendArmedDraftRpc = callable("send_armed_draft");
    const setManualSendRpc = callable("set_manual_send");
    const setTextInsertionModeRpc = callable("set_text_insertion_mode");
    const setKeyboardBackendRpc = callable("set_keyboard_backend");
    const setRememberLastChannelRpc = callable("set_remember_last_channel");
    const setShareDiagnosticsRpc = callable("set_share_diagnostics");
    const setRecordingIndicatorRpc = callable("set_recording_indicator");
    const setRecordingVolumeRpc = callable("set_recording_volume");
    const setHapticFeedbackRpc = callable("set_haptic_feedback");
    const setExactBindingRpc = callable("set_exact_binding");
    const setActivePresetRpc = callable("set_active_preset");
    const setModelSizeRpc = callable("set_model_size");
    const cancelModelDownloadRpc = callable("cancel_model_download");
    const setSpokenPunctuationRpc = callable("set_spoken_punctuation");
    const setTranscriptionOptionsRpc = callable("set_transcription_options");
    class DecktationLogic {
        constructor() {
            this.updateAvailable = false;
            this.updateListeners = new Set();
            this.enabled = false;
            this.recording = false;
            this.recordingIndicator = "overlay";
            this.prevRecordingStartCount = 0;
            this.prevPendingId = "";
            this.pendingSince = 0;
            this.announcedDraftId = "";
            this.qamVisible = false;
            this.qamKnown = false;
            this.readQamVisibility = null;
            this.qamClosedAt = Date.now();
            this.armedDraftId = "";
            this.lastPendingToastId = -1;
            this.notify = async (message, duration = 2000, body = "") => {
                if (!body) {
                    body = message;
                }
                const toast = {
                    title: message,
                    body: body,
                    duration: duration,
                    critical: false,
                };
                const id = window.NotificationStore ? window.NotificationStore.m_nNextTestNotificationID++ : 0;
                const toastData = {
                    nNotificationID: id,
                    bNewIndicator: false,
                    rtCreated: Date.now(),
                    eType: 43,
                    eSource: 1,
                    nToastDurationMS: duration,
                    data: toast,
                    decky: true,
                };
                const info = {
                    showToast: true,
                    sound: 6,
                    playSound: false,
                    eFeature: 0,
                    toastDurationMS: duration,
                    bCritical: false,
                    fnTray: (_t, tray) => { tray.unshift({ eType: 31, notifications: [toastData] }); },
                };
                try {
                    window.NotificationStore.ProcessNotification(info, toastData, 0);
                }
                catch (_e) {
                    // fallback to standard toaster if direct call fails
                    toaster.toast({ title: message, body: toast.body, duration: duration, critical: false });
                }
                return id;
            };
            this.dismissNotification = (id) => {
                // Force-expire the toast by reprocessing it with a 1ms duration
                try {
                    const toastData = {
                        nNotificationID: id,
                        bNewIndicator: false,
                        rtCreated: Date.now(),
                        eType: 43,
                        eSource: 1,
                        nToastDurationMS: 1,
                        data: { title: "", body: "", duration: 1, critical: false },
                        decky: true,
                    };
                    const info = {
                        showToast: true,
                        sound: 6,
                        playSound: false,
                        eFeature: 0,
                        toastDurationMS: 1,
                        bCritical: false,
                        fnTray: (_t, tray) => { tray.unshift({ eType: 31, notifications: [toastData] }); },
                    };
                    window.NotificationStore.ProcessNotification(info, toastData, 0);
                }
                catch (_e) { }
            };
            this.testRecording = async (onComplete, onPhase) => {
                onPhase("recording");
                try {
                    const started = await startRecording();
                    if (!started.success)
                        throw new Error(started.error || t("Could not start test recording"));
                    await new Promise(resolve => setTimeout(resolve, 3000));
                    // Keep the no-send argument: test text must never reach the active game.
                    onPhase("transcribing");
                    const transcription = stopRecording(false);
                    const stopped = await transcription;
                    if (!stopped.success)
                        throw new Error(stopped.error || t("Could not transcribe test recording"));
                    const result = await getLastTranscription();
                    if (!result.success)
                        throw new Error(result.error || t("Could not read test transcription"));
                    const data = result.transcription;
                    onComplete(data?.text || "", data?.timestamp ? new Date(data.timestamp * 1000).toLocaleTimeString() : "");
                }
                finally {
                    onPhase("idle");
                }
            };
        }
        setUpdateAvailable(available) {
            this.updateAvailable = available;
            this.updateListeners.forEach(listener => listener(available));
        }
    }
    const WHISPER_LANGUAGE_OPTIONS = [
        { data: "auto", label: "Auto Detect" },
        { data: "af", label: "Afrikaans" },
        { data: "am", label: "Amharic" },
        { data: "ar", label: "Arabic" },
        { data: "as", label: "Assamese" },
        { data: "az", label: "Azerbaijani" },
        { data: "ba", label: "Bashkir" },
        { data: "be", label: "Belarusian" },
        { data: "bg", label: "Bulgarian" },
        { data: "bn", label: "Bengali" },
        { data: "bo", label: "Tibetan" },
        { data: "br", label: "Breton" },
        { data: "bs", label: "Bosnian" },
        { data: "ca", label: "Catalan" },
        { data: "cs", label: "Czech" },
        { data: "cy", label: "Welsh" },
        { data: "da", label: "Danish" },
        { data: "de", label: "German" },
        { data: "el", label: "Greek" },
        { data: "en", label: "English" },
        { data: "es", label: "Spanish" },
        { data: "et", label: "Estonian" },
        { data: "eu", label: "Basque" },
        { data: "fa", label: "Persian" },
        { data: "fi", label: "Finnish" },
        { data: "fo", label: "Faroese" },
        { data: "fr", label: "French" },
        { data: "gl", label: "Galician" },
        { data: "gu", label: "Gujarati" },
        { data: "ha", label: "Hausa" },
        { data: "haw", label: "Hawaiian" },
        { data: "he", label: "Hebrew" },
        { data: "hi", label: "Hindi" },
        { data: "hr", label: "Croatian" },
        { data: "ht", label: "Haitian Creole" },
        { data: "hu", label: "Hungarian" },
        { data: "hy", label: "Armenian" },
        { data: "id", label: "Indonesian" },
        { data: "is", label: "Icelandic" },
        { data: "it", label: "Italian" },
        { data: "ja", label: "Japanese" },
        { data: "jw", label: "Javanese" },
        { data: "ka", label: "Georgian" },
        { data: "kk", label: "Kazakh" },
        { data: "km", label: "Khmer" },
        { data: "kn", label: "Kannada" },
        { data: "ko", label: "Korean" },
        { data: "la", label: "Latin" },
        { data: "lb", label: "Luxembourgish" },
        { data: "ln", label: "Lingala" },
        { data: "lo", label: "Lao" },
        { data: "lt", label: "Lithuanian" },
        { data: "lv", label: "Latvian" },
        { data: "mg", label: "Malagasy" },
        { data: "mi", label: "Maori" },
        { data: "mk", label: "Macedonian" },
        { data: "ml", label: "Malayalam" },
        { data: "mn", label: "Mongolian" },
        { data: "mr", label: "Marathi" },
        { data: "ms", label: "Malay" },
        { data: "mt", label: "Maltese" },
        { data: "my", label: "Myanmar" },
        { data: "ne", label: "Nepali" },
        { data: "nl", label: "Dutch" },
        { data: "nn", label: "Norwegian Nynorsk" },
        { data: "no", label: "Norwegian" },
        { data: "oc", label: "Occitan" },
        { data: "pa", label: "Punjabi" },
        { data: "pl", label: "Polish" },
        { data: "ps", label: "Pashto" },
        { data: "pt", label: "Portuguese" },
        { data: "ro", label: "Romanian" },
        { data: "ru", label: "Russian" },
        { data: "sa", label: "Sanskrit" },
        { data: "sd", label: "Sindhi" },
        { data: "si", label: "Sinhala" },
        { data: "sk", label: "Slovak" },
        { data: "sl", label: "Slovenian" },
        { data: "sn", label: "Shona" },
        { data: "so", label: "Somali" },
        { data: "sq", label: "Albanian" },
        { data: "sr", label: "Serbian" },
        { data: "su", label: "Sundanese" },
        { data: "sv", label: "Swedish" },
        { data: "sw", label: "Swahili" },
        { data: "ta", label: "Tamil" },
        { data: "te", label: "Telugu" },
        { data: "tg", label: "Tajik" },
        { data: "th", label: "Thai" },
        { data: "tk", label: "Turkmen" },
        { data: "tl", label: "Tagalog" },
        { data: "tr", label: "Turkish" },
        { data: "tt", label: "Tatar" },
        { data: "uk", label: "Ukrainian" },
        { data: "ur", label: "Urdu" },
        { data: "uz", label: "Uzbek" },
        { data: "vi", label: "Vietnamese" },
        { data: "yi", label: "Yiddish" },
        { data: "yo", label: "Yoruba" },
        { data: "yue", label: "Cantonese" },
        { data: "zh", label: "Chinese" },
    ];
    const MODEL_TYPES = [
        { data: "whisper", label: "Whisper", variants: [
                { data: "base", label: "Base · Fast" },
                { data: "small", label: "Small · Balanced" },
                { data: "medium", label: "Medium · More accurate" },
            ] },
        { data: "parakeet", label: "Parakeet", variants: [
                { data: "parakeet-v3", label: "V3" },
                { data: "parakeet-ultra", label: "Ultra · More accurate" },
            ] },
        { data: "tinyasr", label: "TinyASR", variants: [{ data: "tinyasr-en", label: "Multilingual" }] },
    ];
    const modelTypeOf = (modelId) => modelId === "tinyasr-en" ? "tinyasr" : modelId.startsWith("parakeet") ? "parakeet" : "whisper";
    const modelLabel = (modelId, translate) => {
        const type = MODEL_TYPES.find(item => item.data === modelTypeOf(modelId));
        const variant = type?.variants.find(item => item.data === modelId);
        return type && variant ? `${translate(type.label)} · ${translate(String(variant.label))}` : modelId;
    };
    const POPULAR_STEAM_LANGUAGE_CODES = new Set(["en", "zh", "ru", "es", "pt", "de", "ja", "fr", "pl", "ko"]);
    const byLanguageName = (left, right) => String(left.label).localeCompare(String(right.label));
    const POPULAR_LANGUAGE_OPTIONS = WHISPER_LANGUAGE_OPTIONS.filter(option => POPULAR_STEAM_LANGUAGE_CODES.has(String(option.data))).sort(byLanguageName);
    const OTHER_LANGUAGE_OPTIONS = WHISPER_LANGUAGE_OPTIONS.filter(option => option.data !== "auto" && !POPULAR_STEAM_LANGUAGE_CODES.has(String(option.data))).sort(byLanguageName);
    // Languages the pinned TinyASR packs cover. Others fall back to English.
    const TINYASR_LANGUAGE_CODES = new Set(["af", "am", "ar", "as", "az", "ba", "be", "bg", "bn", "bs", "cs", "da", "de", "el", "en", "es", "et", "fa", "fi", "fr", "gu", "he", "hi", "hr", "hu", "hy", "id", "is", "it", "ja", "ka", "kk", "km", "kn", "ko", "ku", "ky", "lo", "lt", "lv", "mk", "ml", "mn", "mr", "ms", "my", "nl", "no", "or", "pa", "pl", "pt", "ro", "ru", "si", "sk", "sl", "sq", "sr", "sv", "ta", "te", "tg", "th", "tk", "tr", "tt", "uk", "ur", "uz", "vi", "yue", "zh"]);
    const TINYASR_LANGUAGE_OPTIONS = WHISPER_LANGUAGE_OPTIONS.filter(option => TINYASR_LANGUAGE_CODES.has(String(option.data))).sort(byLanguageName);
    const PRESET_DISPLAY_NAMES = {
        wow: "World of Warcraft",
        guildwars2: "Guild Wars 2",
        generic: "Generic",
    };
    const DecktationPanel = ({ logic }) => {
        const [interfaceLanguage, updateInterfaceLanguage] = React.useState(getInterfacePreference);
        const [, refreshLocale] = React.useState(0);
        React.useEffect(() => {
            let mounted = true;
            void initializeSteamLanguage().then(() => { if (mounted) {
                refreshLocale(value => value + 1);
                void syncOverlayLanguage();
            } });
            return () => { mounted = false; };
        }, []);
        const [page, setPage] = React.useState("main");
        const pageRef = React.useRef(page);
        pageRef.current = page;
        const panelRef = React.useRef(null);
        const languageMenuAnchorRef = React.useRef(null);
        const advancedModelRowRef = React.useRef(null);
        const updateActionRowRef = React.useRef(null);
        const [capture, setCapture] = React.useState(null);
        const captureRef = React.useRef(null);
        const captureFocusRef = React.useRef(null);
        const [bindingMessage, setBindingMessage] = React.useState("");
        const [enabled, setEnabled] = React.useState(false);
        const [recording, setRecording] = React.useState(false);
        const [serviceReady, setServiceReady] = React.useState(false);
        const [modelReady, setModelReady] = React.useState(false);
        const [inferenceDevice, setInferenceDevice] = React.useState(null);
        const [modelLoading, setModelLoading] = React.useState(false);
        const [modelDownload, setModelDownload] = React.useState(null);
        const [modelStage, setModelStage] = React.useState("idle");
        const [modelCancelling, setModelCancelling] = React.useState(false);
        const modelChangeInFlight = React.useRef(false);
        const [isToggling, setIsToggling] = React.useState(false);
        const [inputReady, setInputReady] = React.useState(true);
        const [buttonState, setButtonState] = React.useState("None");
        const [controllerReady, setControllerReady] = React.useState(false);
        const [controllerStatus, setControllerStatus] = React.useState("Waiting for input");
        const [controllerComboSupported, setControllerComboSupported] = React.useState(true);
        const [buttons, setButtons] = React.useState(["L1", "R1"]);
        const [recordingIndicator, setRecordingIndicator] = React.useState("overlay");
        const [recordingVolume, setRecordingVolume] = React.useState("off");
        const [hapticFeedback, setHapticFeedback] = React.useState(false);
        const [exactBinding, setExactBinding] = React.useState(false);
        const [activePreset, setActivePreset] = React.useState("wow");
        const [presets, setPresets] = React.useState([]);
        const [sendingMode, setSendingMode] = React.useState("immediate");
        const [pendingDraft, setPendingDraft] = React.useState(null);
        const microphoneHelpRef = React.useRef(null);
        const reviewTextRef = React.useRef(null);
        const [draftBusy, setDraftBusy] = React.useState(false);
        const [qamVisible, setQamVisible] = React.useState(false);
        React.useEffect(() => {
            const read = () => {
                const documents = [];
                if (panelRef.current)
                    documents.push(panelRef.current.ownerDocument);
                try {
                    for (const tree of deckyFrontendLib.getGamepadNavigationTrees() || []) {
                        if (!String(tree?.id || "").startsWith("QuickAccess"))
                            continue;
                        const doc = tree?.m_Root?.m_element?.ownerDocument;
                        if (doc && !documents.includes(doc))
                            documents.push(doc);
                    }
                }
                catch (_error) { /* Inspect the mounted panel's document instead. */ }
                return quickAccessVisibility(documents, [deckyFrontendLib.quickAccessMenuClasses.QuickAccessMenu, deckyFrontendLib.quickAccessMenuClasses.Menu]);
            };
            const update = () => {
                const visible = read();
                if (visible === false && logic.qamVisible)
                    logic.qamClosedAt = Date.now();
                const changed = logic.qamKnown !== (visible !== null) || logic.qamVisible !== (visible === true);
                logic.qamKnown = visible !== null;
                logic.qamVisible = visible === true;
                setQamVisible(visible === true);
                if (changed)
                    void setReviewContextRpc(logic.qamVisible, logic.qamKnown).catch(() => { });
            };
            logic.readQamVisibility = read;
            update();
            const interval = setInterval(update, 200);
            return () => { clearInterval(interval); logic.readQamVisibility = null; logic.qamKnown = false; };
        }, []);
        const [manualSend, setManualSend] = React.useState(false);
        const [textInsertionMode, setTextInsertionMode] = React.useState("paste");
        const [keyboardBackend, setKeyboardBackend] = React.useState("xtest");
        const [rememberLastChannel, setRememberLastChannel] = React.useState(false);
        const [shareDiagnostics, setShareDiagnostics] = React.useState(false);
        const [controllerBackend, setControllerBackend] = React.useState("legacy");
        const [controllerClient] = React.useState(() => new ControllerDebugClient({
            start: startControllerDebug, get: getControllerDebug, stop: stopControllerDebug,
            resume: resumeControllerDebug, upload: uploadControllerDebug,
        }));
        const [controllerDebug, setControllerDebug] = React.useState(controllerClient.view);
        React.useEffect(() => {
            const unsubscribe = controllerClient.subscribe(setControllerDebug);
            void controllerClient.connect();
            return () => { unsubscribe(); controllerClient.dispose(); };
        }, [controllerClient]);
        const controllerSnapshot = controllerDebug.snapshot;
        const controllerReport = controllerSnapshot.report;
        const controllerDebugError = controllerDebug.error || controllerSnapshot.error || "";
        const controllerSeconds = Math.ceil(controllerSnapshot.remaining_ms / 1000);
        const debugCaptureFocusRef = React.useRef(null);
        const debugCaptureActive = !controllerDebug.error && (controllerDebug.pending === "start" ||
            ["starting", "recording", "stopping"].includes(controllerSnapshot.state));
        // Review is separate from Diagnostics; Back dismisses only this frozen session.
        const [dismissedReportSession, setDismissedReportSession] = React.useState(null);
        const debugReportReady = controllerSnapshot.state === "ready" && !!controllerReport &&
            controllerSnapshot.session !== dismissedReportSession;
        const closeControllerReport = () => {
            setDismissedReportSession(controllerSnapshot.session);
            setPage("diagnostics");
        };
        React.useEffect(() => {
            if (!debugCaptureActive)
                return;
            const frame = requestAnimationFrame(() => debugCaptureFocusRef.current?.focus());
            return () => cancelAnimationFrame(frame);
        }, [debugCaptureActive]);
        // The primary control stays mounted and focusable: repeat Start is a no-op,
        // never a Stop caused by Decky moving focus after an activation.
        const controllerButtonLabel = controllerDebug.pending === "start" || controllerSnapshot.state === "starting"
            ? t("Starting controller capture...")
            : controllerDebug.pending === "stop" || controllerSnapshot.state === "stopping"
                ? t("Finalizing controller report...")
                : controllerDebug.pending === "resume" ? t("Reconnecting controller capture...")
                    : controllerDebug.error ? t("Retry controller status")
                        : controllerSnapshot.state === "recording"
                            ? `${t("Recording controller input")} · ${controllerSeconds} ${t("seconds remaining")}`
                            : t("Start 30-second capture");
        const [modelSize, setModelSize] = React.useState("base");
        const [transcriptionLanguage, setTranscriptionLanguage] = React.useState("auto");
        const parakeetSelected = modelTypeOf(modelSize) === "parakeet";
        const tinyasrSelected = modelTypeOf(modelSize) === "tinyasr";
        const effectiveTranscriptionLanguage = tinyasrSelected
            ? (transcriptionLanguage === "auto" ? "auto" : TINYASR_LANGUAGE_CODES.has(transcriptionLanguage) ? transcriptionLanguage : "en")
            : parakeetSelected ? "auto" : transcriptionLanguage;
        const [spokenPunctuation, setSpokenPunctuation] = React.useState(false);
        const [lastTranscription, setLastTranscription] = React.useState("");
        const [lastTranscriptionTime, setLastTranscriptionTime] = React.useState("");
        const [rpcError, setRpcError] = React.useState("");
        const [reviewBlockReason, setReviewBlockReason] = React.useState("");
        const [statusError, setStatusError] = React.useState("");
        const [testPhase, setTestPhase] = React.useState("idle");
        const [hasTestResult, setHasTestResult] = React.useState(false);
        const [transcribing, setTranscribing] = React.useState(false);
        const [updateInfo, setUpdateInfo] = React.useState(null);
        const [updateError, setUpdateError] = React.useState("");
        const [updatePhase, setUpdatePhase] = React.useState("idle");
        const [checkingUpdate, setCheckingUpdate] = React.useState(false);
        const updateChecked = React.useRef(false);
        const updateMounted = React.useRef(true);
        const updateInFlight = React.useRef(false);
        const updateTimer = React.useRef();
        const checkUpdate = async (force = false) => {
            setCheckingUpdate(true);
            try {
                const result = await getPluginUpdate(force);
                if (!updateMounted.current)
                    return;
                setUpdateInfo(result);
                logic.setUpdateAvailable(result.success && result.update_available === true);
                setUpdateError(result.success ? "" : t("Could not check for updates."));
            }
            catch (_error) {
                if (updateMounted.current) {
                    setUpdateInfo(null);
                    logic.setUpdateAvailable(false);
                    setUpdateError(t("Could not check for updates."));
                }
            }
            finally {
                if (updateMounted.current)
                    setCheckingUpdate(false);
            }
        };
        React.useEffect(() => {
            updateMounted.current = true;
            return () => {
                updateMounted.current = false;
                if (updateTimer.current)
                    clearTimeout(updateTimer.current);
            };
        }, []);
        React.useEffect(() => {
            if (qamVisible && !updateChecked.current) {
                updateChecked.current = true;
                void checkUpdate();
            }
        }, [qamVisible]);
        const updateBusy = recording || transcribing || modelLoading || testPhase !== "idle" ||
            !!pendingDraft || !!capture || draftBusy || updatePhase !== "idle";
        const startUpdate = async () => {
            if (updateBusy || updateInFlight.current || !updateInfo?.update_available || logic.readQamVisibility?.() !== true)
                return;
            updateInFlight.current = true;
            setUpdatePhase("preparing");
            setUpdateError("");
            try {
                const prepared = await preparePluginUpdate(updateInfo.version);
                if (!updateMounted.current || logic.readQamVisibility?.() !== true)
                    return;
                if (!prepared.success) {
                    setUpdateError(t(prepared.error || "The update could not be verified, so it was not installed."));
                    return;
                }
                const result = await requestPluginUpdate({ artifact: prepared.artifact, version: prepared.version, hash: prepared.hash });
                if (!updateMounted.current)
                    return;
                if (!result.success) {
                    setUpdateError(t(result.error || "Decky's plugin installer is not available in this version. Update manually using the packaged Decktation ZIP."));
                    return;
                }
                setUpdatePhase("waiting");
                // Loader has no reliable cancellation callback. Recover if this instance survives.
                updateTimer.current = setTimeout(() => {
                    updateTimer.current = undefined;
                    updateInFlight.current = false;
                    setUpdatePhase("idle");
                }, 8000);
            }
            catch (_error) {
                if (updateMounted.current)
                    setUpdateError(t("The update could not be verified, so it was not installed."));
            }
            finally {
                if (!updateTimer.current) {
                    updateInFlight.current = false;
                    if (updateMounted.current)
                        setUpdatePhase("idle");
                }
            }
        };
        React.useEffect(() => {
            setEnabled(logic.enabled);
            setRecording(logic.recording);
            // Load button configuration, settings, and active game preset
            getButtonConfig().then((result) => {
                if (result.success) {
                    const config = result.config;
                    if (config) {
                        if (config.buttons) {
                            setButtons(config.buttons);
                        }
                        const indicator = config.recordingIndicator === "none" || (config.recordingIndicator == null && config.showNotifications === false) ? "none" : "overlay";
                        setRecordingIndicator(indicator);
                        setRecordingVolume(config.recordingVolume === "mute" ? "mute" : "off");
                        logic.recordingIndicator = indicator;
                        if (config.exactBindingMs !== undefined) {
                            setExactBinding(config.exactBindingMs > 0);
                        }
                        if (config.hapticFeedback !== undefined) {
                            setHapticFeedback(config.hapticFeedback);
                        }
                        if (config.game) {
                            setActivePreset(config.game);
                        }
                        setSendingMode(config.sendingMode || (config.confirmMode ? "countdown" : "immediate"));
                        if (config.manualSend !== undefined) {
                            setManualSend(config.manualSend);
                        }
                        setTextInsertionMode(config.textInsertionMode || (config.typeAsKeys === true ? "ydotool" : "paste"));
                        setKeyboardBackend(config.keyboardBackend || "xtest");
                        if (config.rememberLastChannel !== undefined) {
                            setRememberLastChannel(config.rememberLastChannel);
                        }
                        if (config.shareDiagnostics !== undefined) {
                            setShareDiagnostics(config.shareDiagnostics);
                        }
                        setControllerBackend(config.controllerBackend === "sdl" ? "sdl" : "legacy");
                        if (config.modelSize) {
                            setModelSize(config.modelSize);
                        }
                        if (config.transcriptionLanguage) {
                            setTranscriptionLanguage(config.transcriptionLanguage);
                        }
                        setSpokenPunctuation(config.spokenPunctuation === true);
                        // Restore enabled state
                        if (config.enabled) {
                            setEnabled(true);
                            logic.enabled = true;
                            setModelLoading(true);
                            void loadModel().then(result => {
                                if (!result.success)
                                    setRpcError(result.cancelled ? t(result.error || "Model download cancelled.") : result.error || t("Model not ready"));
                            }).catch(error => setRpcError(String(error))).finally(() => {
                                setModelCancelling(false);
                                setModelLoading(false);
                            });
                        }
                    }
                }
            }).catch((error) => setRpcError(String(error)));
            // Load available game presets
            getPresets().then((result) => {
                if (result.success) {
                    const opts = result.presets.map((p) => ({
                        data: p.id,
                        label: PRESET_DISPLAY_NAMES[p.id] || p.name,
                    }));
                    setPresets(opts);
                }
            }).catch((error) => setRpcError(String(error)));
        }, []);
        React.useEffect(() => {
            if (page !== "game")
                return;
            let active = true;
            getPresets().then(result => {
                if (active && result.success)
                    setPresets(result.presets.map((preset) => ({
                        data: preset.id, label: PRESET_DISPLAY_NAMES[preset.id] || preset.name,
                    })));
            }).catch(error => { if (active)
                setRpcError(String(error)); });
            return () => { active = false; };
        }, [page, qamVisible]);
        React.useEffect(() => {
            let cancelled = false;
            let timeout;
            const poll = async () => {
                try {
                    const result = await getStatus();
                    if (cancelled)
                        return;
                    if (result.success) {
                        setButtonState(result.detected_button || "None");
                        setControllerReady(result.controller_ready === true);
                        setControllerStatus(result.controller_status || "Waiting for input");
                        setControllerComboSupported(result.controller_combo_supported !== false);
                        setStatusError("");
                        setPendingDraft(result.pending_draft || null);
                        setReviewBlockReason(result.review_block_reason || "");
                        setServiceReady(result.service_ready);
                        setModelReady(result.model_ready);
                        setInferenceDevice(result.inference_device === "gpu" || result.inference_device === "cpu"
                            ? result.inference_device
                            : null);
                        setModelLoading(result.model_loading === true || modelChangeInFlight.current);
                        setModelDownload(result.model_download || null);
                        if (result.model_size)
                            setModelSize(result.model_size);
                        setModelStage(result.model_stage === "downloading" ? "downloading" : result.model_loading ? "loading" : "idle");
                        setTranscribing(result.transcribing === true);
                        setInputReady(result.input_ready !== false);
                        if (logic.enabled) {
                            setRecording(result.recording);
                        }
                    }
                    else {
                        setControllerReady(false);
                        setControllerStatus("Status unavailable");
                        setStatusError(result.error || t("Backend status request failed"));
                    }
                }
                catch (error) {
                    setControllerReady(false);
                    setControllerStatus("Status unavailable");
                    setStatusError(String(error));
                }
                finally {
                    if (!cancelled)
                        timeout = setTimeout(poll, 100);
                }
            };
            void poll();
            return () => {
                cancelled = true;
                if (timeout)
                    clearTimeout(timeout);
            };
        }, [logic.enabled]);
        React.useEffect(() => {
            // Steam's QAM keeps its scroll position when the content changes in place.
            const resetScroll = () => {
                let node = panelRef.current?.parentElement;
                while (node) {
                    if (node.scrollHeight > node.clientHeight)
                        node.scrollTop = 0;
                    node = node.parentElement;
                }
            };
            resetScroll();
            const frame = requestAnimationFrame(() => {
                resetScroll();
                if (page === "microphone-help") {
                    if (microphoneHelpRef.current) {
                        microphoneHelpRef.current.scrollTop = 0;
                        microphoneHelpRef.current.focus();
                    }
                }
                if (page === "advanced" || page === "updates") {
                    (page === "updates" ? updateActionRowRef.current : advancedModelRowRef.current)?.querySelector('[role="button"], button')?.focus();
                }
            });
            return () => cancelAnimationFrame(frame);
        }, [page, pendingDraft?.id, debugCaptureActive, debugReportReady, controllerSnapshot.session]);
        React.useEffect(() => {
            if (!qamVisible || !pendingDraft)
                return;
            const frame = requestAnimationFrame(() => {
                if (reviewTextRef.current) {
                    reviewTextRef.current.scrollTop = 0;
                    reviewTextRef.current.focus();
                }
            });
            return () => cancelAnimationFrame(frame);
        }, [qamVisible, pendingDraft?.id]);
        React.useEffect(() => {
            if (!capture)
                return;
            let disposed = false;
            let timer;
            const pollCapture = async () => {
                try {
                    const result = await getBindingCapture(capture.session);
                    if (disposed)
                        return;
                    if (!result.success || result.phase === "cancelled" || result.phase === "saved") {
                        if (result.phase === "saved") {
                            setButtons(result.buttons);
                            setBindingMessage(t("Binding saved: {binding}", { binding: result.buttons.join(" + ") }));
                        }
                        else
                            setRpcError(t(result.error || "Binding cancelled. Your previous binding is unchanged."));
                        captureRef.current = null;
                        setCapture(null);
                        return;
                    }
                    setCapture({ session: capture.session, phase: result.phase, buttons: result.buttons || [] });
                }
                catch (error) {
                    if (!disposed) {
                        setRpcError(String(error));
                        void cancelCapture();
                    }
                    return;
                }
                if (!disposed)
                    timer = setTimeout(pollCapture, 80);
            };
            captureFocusRef.current?.focus();
            void pollCapture();
            return () => { disposed = true; clearTimeout(timer); };
        }, [capture?.session]);
        React.useEffect(() => () => {
            if (captureRef.current)
                void cancelBindingCapture(captureRef.current);
        }, []);
        const beginCapture = async () => {
            setRpcError("");
            setBindingMessage("");
            try {
                const result = await startBindingCapture();
                if (!result.success) {
                    setRpcError(t(result.error || "Could not start binding capture"));
                    return;
                }
                captureRef.current = result.session;
                setCapture({ session: result.session, phase: "release", buttons: [] });
            }
            catch (error) {
                setRpcError(String(error));
            }
        };
        const cancelCapture = async () => {
            const session = captureRef.current;
            captureRef.current = null;
            setCapture(null);
            if (session)
                await cancelBindingCapture(session);
        };
        const scrollReview = (direction) => {
            const node = reviewTextRef.current;
            if (!node || (direction < 0 ? node.scrollTop <= 0 : node.scrollTop + node.clientHeight >= node.scrollHeight - 1))
                return false;
            node.scrollTop += direction * 96;
            return true;
        };
        const scrollMicrophoneHelp = (direction) => {
            const node = microphoneHelpRef.current;
            if (!node || (direction < 0 ? node.scrollTop <= 0 : node.scrollTop + node.clientHeight >= node.scrollHeight - 1))
                return false;
            node.scrollTop += direction * 96;
            return true;
        };
        const goBack = () => setPage(page === "microphone-help" ? "diagnostics" : page === "updates" || page === "diagnostics" || page === "help" || page === "model" ? "advanced" : "main");
        const chooseLanguage = async (language) => {
            if (parakeetSelected)
                return;
            const result = await setTranscriptionOptionsRpc(language);
            if (result.success) {
                setTranscriptionLanguage(language);
                setRpcError("");
            }
            else {
                setRpcError(result.error || t("Could not update language setting"));
            }
        };
        // Applying a model is a single action shared by the type buttons (which pick
        // the type's default variant) and the variant buttons.
        const applyModelSize = async (next) => {
            if (modelLoading || modelChangeInFlight.current)
                return;
            modelChangeInFlight.current = true;
            setRpcError("");
            setModelLoading(true);
            setModelDownload(null);
            try {
                const result = await setModelSizeRpc(next);
                if (result.success) {
                    setModelSize(next);
                }
                else if (result.cancelled) {
                    setModelSize(result.modelSize || modelSize);
                    setRpcError(t(result.error || "Model download cancelled."));
                }
                else
                    setRpcError(result.error || t("Could not update model size"));
            }
            catch (error) {
                setRpcError(String(error));
            }
            finally {
                modelChangeInFlight.current = false;
                setModelCancelling(false);
                setModelLoading(false);
            }
        };
        const runTest = async () => {
            if (testPhase !== "idle")
                return;
            setRpcError("");
            setHasTestResult(false);
            try {
                await logic.testRecording((text, time) => {
                    setLastTranscription(text);
                    setLastTranscriptionTime(time);
                    setHasTestResult(true);
                }, setTestPhase);
            }
            catch (error) {
                setRpcError(String(error));
            }
        };
        const cancelDownload = async () => {
            if (modelCancelling || modelStage !== "downloading")
                return;
            setModelCancelling(true);
            try {
                const result = await cancelModelDownloadRpc();
                if (!result.success) {
                    setModelCancelling(false);
                    setRpcError(result.error || t("Could not cancel model download."));
                }
            }
            catch (error) {
                setModelCancelling(false);
                setRpcError(String(error));
            }
        };
        const statusMessage = statusError ? t("Backend unavailable: {error}", { error: statusError })
            : rpcError ? rpcError
                : !serviceReady ? t("Connecting to Decktation...")
                    : enabled && !inputReady && !isToggling ? t("Keyboard helper unavailable. Reload or reinstall Decktation.")
                        : recording ? t("Recording...")
                            : modelCancelling ? t("Cancelling model download...")
                                : modelStage === "downloading" ? t("Downloading transcription model...")
                                    : modelLoading ? t("Loading transcription model...")
                                        : !enabled ? t("Decktation is off")
                                            : !modelReady ? t("Model not ready")
                                                : !controllerReady ? t(controllerStatus === "Waiting for input" ? "Waiting for input" : "Controller unavailable")
                                                    : t("Ready");
        const statusProblem = !!(statusError || rpcError || (enabled && serviceReady && !isToggling && (!inputReady || !controllerReady)));
        if (debugCaptureActive) {
            const swallow = (event) => { event.preventDefault(); event.stopPropagation(); };
            const stopping = controllerDebug.pending === "stop" || controllerSnapshot.state === "stopping";
            const live = controllerSnapshot.live_input;
            // Reserve each changing region: held controls scroll inside the card, not
            // the panel, and lifecycle/count updates never move the touch-only Stop.
            return React__default["default"].createElement(deckyFrontendLib.Focusable, { ref: debugCaptureFocusRef, tabIndex: 0, onButtonDown: swallow, onButtonUp: swallow, onOKButton: swallow, onCancelButton: swallow, onGamepadDirection: swallow, onActivate: swallow, onCancel: swallow },
                React__default["default"].createElement("div", { ref: panelRef, style: { minWidth: 0 } },
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Controller input debugger") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "status", "aria-live": "polite", style: { height: "64px", overflow: "hidden", lineHeight: "20px" } },
                                React__default["default"].createElement("strong", { style: { display: "block", height: "40px" } }, stopping ? t("Finalizing controller report...")
                                    : controllerSnapshot.state === "recording" ? t("Recording controller input")
                                        : t("Starting controller capture...")),
                                React__default["default"].createElement("div", { style: { height: "24px", fontVariantNumeric: "tabular-nums" } }, controllerSnapshot.state === "recording" && !stopping
                                    ? React__default["default"].createElement(React__default["default"].Fragment, null,
                                        controllerSeconds,
                                        " ",
                                        t("seconds remaining")) : "\u00a0"))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "status", "aria-live": "off", style: { height: "40px", lineHeight: "20px", fontSize: "13px", fontVariantNumeric: "tabular-nums", overflow: "hidden" } },
                                t("Events captured"),
                                ": ",
                                controllerSnapshot.event_count,
                                " \u00B7 ",
                                t("Controller interfaces"),
                                ": ",
                                controllerSnapshot.device_count)),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "status", "aria-live": "polite", style: { height: "96px", overflowY: "auto", overflowWrap: "anywhere", fontSize: "14px", lineHeight: "20px" } },
                                React__default["default"].createElement("strong", null, t("Held buttons")),
                                controllerSnapshot.state === "recording" && !stopping && live ? React__default["default"].createElement(React__default["default"].Fragment, null, live.pressed.length ? live.pressed.map((entry, index) => React__default["default"].createElement("div", { key: `${entry.source}-${entry.button}-${index}` },
                                    entry.button,
                                    " \u00B7 ",
                                    t("Source"),
                                    ": ",
                                    entry.source))
                                    : React__default["default"].createElement("div", null, t("No buttons held"))) : React__default["default"].createElement("div", null, t("Live input unavailable")))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("button", { tabIndex: -1, disabled: !!controllerDebug.pending || stopping || !controllerSnapshot.session, onClick: () => controllerClient.stop(), style: { padding: "10px 12px", maxWidth: "100%", color: "white", background: "#3b4252", border: 0, borderRadius: "4px" } }, t("Stop and review (touch or mouse)"))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: "12px", lineHeight: "16px", marginTop: "8px" } }, t("Controller navigation is paused. Steam/Quick Access may open menus. Ends after 30 seconds; touch or mouse can stop early."))))));
        }
        if (debugReportReady) {
            return React__default["default"].createElement(deckyFrontendLib.Focusable, { key: controllerSnapshot.session, onCancel: (event) => {
                    event.stopPropagation();
                    closeControllerReport();
                }, onCancelActionDescription: t("Back") },
                React__default["default"].createElement("div", { ref: panelRef, style: { minWidth: 0 } },
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Controller input debugger") },
                        !controllerSnapshot.event_id && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: !!controllerDebug.pending, onClick: () => controllerClient.upload() }, t("Send this report to Sentry"))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: closeControllerReport }, t("Back"))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "status", "aria-live": "polite", style: { fontSize: "13px", overflowWrap: "anywhere" } }, controllerDebug.pending === "upload" ? t("Sending") : controllerSnapshot.event_id
                                ? React__default["default"].createElement(React__default["default"].Fragment, null,
                                    t("Report submitted. Event ID"),
                                    ": ",
                                    controllerSnapshot.event_id)
                                : t("Controller report ready for review"))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: "13px" } },
                                t("Events captured"),
                                ": ",
                                controllerSnapshot.event_count,
                                " \u00B7 ",
                                t("Controller interfaces"),
                                ": ",
                                controllerSnapshot.device_count)),
                        controllerDebugError && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "alert" }, t(controllerDebugError))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: "12px", marginTop: "8px" } }, t("Nothing is sent automatically. Send shares only this report with Sentry."))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: "12px", marginTop: "8px" } },
                                React__default["default"].createElement("strong", null, t("Full sanitized report (scroll to inspect all fields)")),
                                React__default["default"].createElement("pre", { tabIndex: 0, style: { whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: "min(160px, 22vh)", overflowY: "auto", fontSize: "11px" } }, JSON.stringify(controllerReport, null, 2)))))));
        }
        if (capture) {
            const swallow = (event) => { event.preventDefault(); event.stopPropagation(); };
            return React__default["default"].createElement(deckyFrontendLib.Focusable, { ref: captureFocusRef, tabIndex: 0, onButtonDown: swallow, onButtonUp: swallow, onOKButton: swallow, onCancelButton: swallow, onGamepadDirection: swallow, onActivate: swallow, onCancel: swallow },
                React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Recording binding") },
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement("div", { role: "status" }, capture.phase === "release"
                            ? t("Release all buttons to start listening.")
                            : t("Hold your new combination together. Release to save."))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement("div", null,
                            t("Detected:"),
                            " ",
                            React__default["default"].createElement("strong", null, capture.buttons.join(" + ") || t("Listening…")))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement("div", { style: { fontSize: "12px", opacity: 0.85 } }, t("One to five buttons. Steam and Quick Access are excluded. Capture times out after 20 seconds."))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement("button", { tabIndex: -1, onClick: () => { void cancelCapture(); }, style: { padding: "10px 20px", color: "white", background: "#3b4252", border: 0, borderRadius: "4px" } }, t("Cancel (touch)")))));
        }
        return (React__default["default"].createElement(deckyFrontendLib.Focusable, { onCancel: page === "main" ? undefined : (event) => {
                event.stopPropagation();
                goBack();
            }, onCancelActionDescription: page === "main" ? undefined : t("Back") },
            React__default["default"].createElement("div", { ref: panelRef },
                React__default["default"].createElement("style", null, `.decktation-trash-focused { outline: 3px solid #66c0f4 !important; outline-offset: 2px; background-color: #456b90 !important; box-shadow: 0 0 0 2px rgba(102, 192, 244, 0.38) !important; }`),
                pendingDraft && React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Review transcription") },
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement(deckyFrontendLib.Focusable, { ref: reviewTextRef, tabIndex: 0, "aria-label": t("Transcription. Use Up and Down to scroll."), style: { fontSize: '16px', lineHeight: '1.5', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: '260px', overflowY: 'auto', padding: '4px' }, onGamepadDirection: (event) => {
                                const direction = event.detail.button === deckyFrontendLib.GamepadButton.DIR_UP ? -1 : event.detail.button === deckyFrontendLib.GamepadButton.DIR_DOWN ? 1 : 0;
                                if (direction && scrollReview(direction)) {
                                    event.preventDefault();
                                    event.stopPropagation();
                                }
                            }, onKeyDown: (event) => {
                                const direction = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
                                if (direction && scrollReview(direction)) {
                                    event.preventDefault();
                                    event.stopPropagation();
                                }
                            } }, pendingDraft.text)),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement("div", { style: { fontSize: '13px', color: '#adb8c4' } },
                            t(pendingDraft.destination),
                            pendingDraft.manual ? " · " + t("After typing, press Enter in the game") : "")),
                    pendingDraft.error && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement("div", { role: "alert" }, t(pendingDraft.error))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: draftBusy || pendingDraft.sending, onClick: async () => {
                                setDraftBusy(true);
                                try {
                                    await setReviewContextRpc(true, true);
                                    const result = await armDraftRpc(pendingDraft.id);
                                    if (result.success) {
                                        logic.armedDraftId = pendingDraft.id;
                                        deckyFrontendLib.Router.CloseSideMenus();
                                    }
                                    else
                                        setRpcError(result.error || t("Could not approve draft"));
                                }
                                catch (error) {
                                    setRpcError(String(error));
                                }
                                finally {
                                    setDraftBusy(false);
                                }
                            } }, t(pendingDraft.action))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement("div", { style: { fontSize: '12px' } }, t("Closes this menu before typing into your game. Keep your game in the foreground."))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: draftBusy || pendingDraft.sending, onClick: async () => {
                                setDraftBusy(true);
                                try {
                                    const result = await cancelDraftRpc(pendingDraft.id);
                                    if (result.success)
                                        setPendingDraft(null);
                                    else
                                        setRpcError(result.error || t("Could not cancel draft"));
                                }
                                catch (error) {
                                    setRpcError(String(error));
                                }
                                finally {
                                    setDraftBusy(false);
                                }
                            } }, t("Cancel")))),
                page !== "main" && (React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                    React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: goBack }, t("Back")))),
                page === "main" && React__default["default"].createElement(React__default["default"].Fragment, null,
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: "Decktation" },
                        updateInfo?.success && updateInfo.update_available && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => setPage("updates") },
                                React__default["default"].createElement("span", { style: { display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" } },
                                    React__default["default"].createElement(FaArrowCircleUp, { "aria-hidden": "true", style: { color: "#7cdb98", flexShrink: 0 } }),
                                    React__default["default"].createElement("span", null, t("Update available: {version}", { version: updateInfo.version }))))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ToggleField, { label: t("Enable"), checked: enabled, disabled: !serviceReady || modelLoading || isToggling, onChange: async (next) => {
                                    if (isToggling)
                                        return;
                                    setIsToggling(true);
                                    setRpcError("");
                                    setEnabled(next);
                                    logic.enabled = next;
                                    if (!next) {
                                        setModelReady(false);
                                        logic.recording = false;
                                        setRecording(false);
                                    }
                                    try {
                                        const result = await setEnabledRpc(next);
                                        if (!result.success) {
                                            setEnabled(!next);
                                            logic.enabled = !next;
                                            setRpcError(result.error || t("Could not update enabled state"));
                                            return;
                                        }
                                        if (next && logic.enabled) {
                                            setModelLoading(true);
                                            const modelResult = await loadModel();
                                            if (!modelResult.success) {
                                                setRpcError(modelResult.error || t("Could not load Whisper model"));
                                            }
                                        }
                                    }
                                    catch (error) {
                                        setEnabled(!next);
                                        logic.enabled = !next;
                                        setRpcError(String(error));
                                    }
                                    finally {
                                        setModelCancelling(false);
                                        setIsToggling(false);
                                    }
                                } })),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "status", style: { padding: statusProblem ? '10px' : '4px 0', borderRadius: '6px', backgroundColor: statusProblem ? '#713030' : undefined } }, statusMessage)),
                        modelStage === "downloading" && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(ModelDownloadProgress, { progress: modelDownload })),
                        modelStage === "downloading" && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: modelCancelling, onClick: cancelDownload }, modelCancelling ? t("Cancelling model download...") : t("Cancel download")))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Quick settings") },
                        presets.length > 0 && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => setPage("game") },
                                t("Mode"),
                                ": ",
                                t(String(presets.find(option => option.data === activePreset)?.label || activePreset)))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { position: 'relative', width: '100%' } },
                                React__default["default"].createElement("span", { ref: languageMenuAnchorRef, "aria-hidden": "true", style: { position: 'absolute', left: 0, top: 0, width: '1px', height: '1px', pointerEvents: 'none' } }),
                                React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: parakeetSelected, onClick: (event) => {
                                        if (parakeetSelected)
                                            return;
                                        deckyFrontendLib.showContextMenu(React__default["default"].createElement(deckyFrontendLib.Menu, { label: t("Language") }, tinyasrSelected ? (React__default["default"].createElement(React__default["default"].Fragment, null,
                                            React__default["default"].createElement("div", { className: deckyFrontendLib.gamepadContextMenuClasses.MenuSectionHeader }, t("TinyASR languages")),
                                            React__default["default"].createElement(deckyFrontendLib.MenuItem, { selected: effectiveTranscriptionLanguage === "auto", onSelected: () => { void chooseLanguage("auto"); } }, t("Auto Detect")),
                                            React__default["default"].createElement("div", { className: deckyFrontendLib.gamepadContextMenuClasses.ContextMenuSeparator }),
                                            TINYASR_LANGUAGE_OPTIONS.map(option => React__default["default"].createElement(deckyFrontendLib.MenuItem, { key: String(option.data), selected: option.data === effectiveTranscriptionLanguage, onSelected: () => { void chooseLanguage(String(option.data)); } }, languageName(String(option.data), String(option.label)))))) : (React__default["default"].createElement(React__default["default"].Fragment, null,
                                            React__default["default"].createElement(deckyFrontendLib.MenuItem, { selected: effectiveTranscriptionLanguage === "auto", onSelected: () => { void chooseLanguage("auto"); } }, t("Auto Detect")),
                                            React__default["default"].createElement("div", { className: deckyFrontendLib.gamepadContextMenuClasses.ContextMenuSeparator }),
                                            React__default["default"].createElement("div", { className: deckyFrontendLib.gamepadContextMenuClasses.MenuSectionHeader }, t("Popular Steam languages")),
                                            POPULAR_LANGUAGE_OPTIONS.map(option => React__default["default"].createElement(deckyFrontendLib.MenuItem, { key: String(option.data), selected: option.data === effectiveTranscriptionLanguage, onSelected: () => { void chooseLanguage(String(option.data)); } }, languageName(String(option.data), String(option.label)))),
                                            React__default["default"].createElement("div", { className: deckyFrontendLib.gamepadContextMenuClasses.ContextMenuSeparator }),
                                            React__default["default"].createElement("div", { className: deckyFrontendLib.gamepadContextMenuClasses.MenuSectionHeader }, t("Other languages")),
                                            OTHER_LANGUAGE_OPTIONS.map(option => React__default["default"].createElement(deckyFrontendLib.MenuItem, { key: String(option.data), selected: option.data === effectiveTranscriptionLanguage, onSelected: () => { void chooseLanguage(String(option.data)); } }, languageName(String(option.data), String(option.label))))))), languageMenuAnchorRef.current || event.currentTarget || undefined);
                                    } },
                                    t("Language"),
                                    ": ",
                                    languageName(effectiveTranscriptionLanguage, String(WHISPER_LANGUAGE_OPTIONS.find(option => option.data === effectiveTranscriptionLanguage)?.label || effectiveTranscriptionLanguage))),
                                parakeetSelected && React__default["default"].createElement("div", { style: { fontSize: "12px" } }, t("Parakeet automatically detects the spoken language.")),
                                tinyasrSelected && React__default["default"].createElement("div", { style: { fontSize: "12px" } }, t("TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.")))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null,
                                t("Binding"),
                                ": ",
                                React__default["default"].createElement("strong", null, buttons.join(' + ')))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: !enabled || isToggling || !controllerReady || recording || !!pendingDraft || testPhase !== "idle", onClick: beginCapture }, t("Change binding"))),
                        bindingMessage && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "status" }, bindingMessage))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Try it") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: runTest, disabled: !enabled || !modelReady || modelLoading || recording || testPhase !== "idle" },
                                React__default["default"].createElement(FaMicrophone, { size: 14 }),
                                " ",
                                testPhase === "recording" ? t("Recording...") : testPhase === "transcribing" ? t("Transcribing...") : t("Test Dictation (3s)"))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: '12px', opacity: 0.85 } }, t("Shows a transcription here without sending text to your game."))),
                        hasTestResult && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "status", style: { padding: '10px', backgroundColor: '#233829', borderRadius: '6px', overflowWrap: 'anywhere' } },
                                React__default["default"].createElement("strong", null, t("Result")),
                                React__default["default"].createElement("div", null, lastTranscription || t("No speech detected")),
                                React__default["default"].createElement("small", null, lastTranscriptionTime)))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => setPage("advanced") }, t("Advanced settings")))),
                page === "updates" && React__default["default"].createElement(React__default["default"].Fragment, null,
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Updates") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null, t("Version {version}", { version: updateInfo?.current || version }))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "status" }, updateError || (updateInfo?.success ?
                                updateInfo.manual_update ? t("Install Decktation-rootless.zip from GitHub Releases to update.")
                                    : updateInfo.update_available ? t("Update available: {version}", { version: updateInfo.version }) : t("Up to date") : t("Checking for updates...")))),
                        updateInfo?.success && updateInfo.update_available && React__default["default"].createElement(React__default["default"].Fragment, null,
                            React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                                React__default["default"].createElement("div", null,
                                    updateInfo.current,
                                    " \u2192 ",
                                    updateInfo.version)),
                            React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                                React__default["default"].createElement("div", { ref: updateActionRowRef },
                                    React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: updateBusy, onClick: startUpdate }, updatePhase === "preparing" ? t("Preparing update...") : updatePhase === "waiting" ? t("Waiting for Decky confirmation...") : t("Update to {version}", { version: updateInfo.version }))))),
                        !updateInfo?.manual_update && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { ref: updateInfo?.update_available ? undefined : updateActionRowRef },
                                React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: checkingUpdate || updatePhase !== "idle", onClick: () => { void checkUpdate(true); } }, t("Check again")))))),
                page === "advanced" && React__default["default"].createElement(React__default["default"].Fragment, null,
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Interface") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.DropdownItem, { label: t("Interface language"), menuLabel: t("Interface language"), rgOptions: [{ data: "auto", label: t("Automatic (system)") }, ...INTERFACE_LANGUAGE_OPTIONS], selectedOption: interfaceLanguage, onChange: (option) => {
                                    const next = option.data;
                                    setInterfacePreference(next);
                                    updateInterfaceLanguage(next);
                                    refreshLocale(value => value + 1);
                                    void syncOverlayLanguage();
                                } }))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Transcription model") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { ref: advancedModelRowRef },
                                React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => setPage("model") },
                                    t("Model"),
                                    ": ",
                                    modelLabel(modelSize, t)))),
                        modelReady && !modelLoading && inferenceDevice && (React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null, modelTypeOf(modelSize) === "parakeet"
                                ? t("Parakeet runs on the CPU via transcribe.cpp.")
                                : tinyasrSelected ? t("TinyASR runs locally on the CPU and downloads a model for the selected language.")
                                    : inferenceDevice === "gpu"
                                        ? t("whisper.cpp runs on the GPU via Vulkan.")
                                        : t("whisper.cpp runs on the CPU.")))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: '12px' } }, tinyasrSelected ? t("TinyASR runs locally on the CPU and downloads a model for the selected language.") : parakeetSelected ? t("Parakeet automatically detects the spoken language.") : t("Base is fastest. Small balances speed and accuracy. Medium is more accurate but slower and may download on first use.")))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Sending") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.DropdownItem, { label: t("Transcription sending"), menuLabel: t("Transcription sending"), rgOptions: [{ data: "immediate", label: t("Send immediately") }, { data: "review", label: t("Review before sending") }, { data: "countdown", label: t("Send after countdown") }], selectedOption: sendingMode, onChange: async (option) => {
                                    const next = option.data;
                                    const result = await setSendingModeRpc(next);
                                    if (result.success) {
                                        setSendingMode(next);
                                        setRpcError("");
                                    }
                                    else
                                        setRpcError(result.error || t("Could not update sending mode"));
                                } })),
                        sendingMode === "review" && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: '13px', lineHeight: '1.5' } }, t("Review stays visible until you decide. Tap {binding} to send; hold it to cancel. Open Decktation to review longer text.", { binding: buttons.join("+") }))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.DropdownItem, { label: t("Text insertion"), menuLabel: t("Text insertion"), rgOptions: [{ data: "paste", label: t("Paste") }, { data: "ydotool", label: t("Type (only English keyboard)") }], selectedOption: textInsertionMode, onChange: async (option) => {
                                    try {
                                        const next = String(option.data);
                                        const result = await setTextInsertionModeRpc(next);
                                        if (result.success) {
                                            setTextInsertionMode(next);
                                            setRpcError("");
                                        }
                                        else
                                            setRpcError(result.error || t("Could not update text insertion mode"));
                                    }
                                    catch (error) {
                                        setRpcError(String(error));
                                    }
                                } })),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.DropdownItem, { label: t("Keyboard backend"), menuLabel: t("Keyboard backend"), rgOptions: [{ data: "xtest", label: "XTEST (X11)" }, { data: "ydotool", label: "ydotool" }], selectedOption: keyboardBackend, onChange: async (option) => {
                                    try {
                                        const next = String(option.data);
                                        const result = await setKeyboardBackendRpc(next);
                                        if (result.success) {
                                            setKeyboardBackend(next);
                                            setRpcError("");
                                        }
                                        else
                                            setRpcError(result.error || t("Could not update keyboard backend"));
                                    }
                                    catch (error) {
                                        setRpcError(String(error));
                                    }
                                } })),
                        textInsertionMode === "ydotool" && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: '12px' } }, t("Type requires an English (US) keyboard layout and ASCII text. Other text fails without sending."))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ToggleField, { label: t("Press Enter yourself"), description: t("Type into chat without submitting"), checked: manualSend, onChange: async (next) => { setManualSend(next); await setManualSendRpc(next); } })),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ToggleField, { label: t("Remember channel"), description: t("Reuse the last spoken channel"), checked: rememberLastChannel, onChange: async (next) => {
                                    setRememberLastChannel(next);
                                    const result = await setRememberLastChannelRpc(next);
                                    if (!result.success) {
                                        setRememberLastChannel(!next);
                                        setRpcError(result.error || t("Could not update channel setting"));
                                    }
                                } })),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ToggleField, { label: t("Spoken punctuation"), checked: spokenPunctuation, description: t("With English or Auto Detect, say comma, period, or question mark to insert punctuation. Turn off to type these words literally."), onChange: async (next) => {
                                    try {
                                        const result = await setSpokenPunctuationRpc(next);
                                        if (result.success) {
                                            setSpokenPunctuation(next);
                                            setRpcError("");
                                        }
                                        else
                                            setRpcError(result.error || t("Could not set spoken punctuation"));
                                    }
                                    catch (error) {
                                        setRpcError(String(error));
                                    }
                                } })),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ToggleField, { label: t("Exact binding only"), description: t("Waits 150 ms. If another button joins, it's a different binding and dictation doesn't start."), checked: exactBinding, disabled: recording, onChange: async (next) => {
                                    const result = await setExactBindingRpc(next);
                                    if (result.success)
                                        setExactBinding(next);
                                    else
                                        setRpcError(result.error || t("Could not update exact binding"));
                                } }))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Feedback") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.DropdownItem, { label: t("Output volume while recording"), menuLabel: t("Output volume while recording"), rgOptions: [{ data: "off", label: t("Unchanged") }, { data: "mute", label: t("Mute") }], selectedOption: recordingVolume, onChange: async (option) => {
                                    try {
                                        const mode = option.data;
                                        const result = await setRecordingVolumeRpc(mode);
                                        if (result.success)
                                            setRecordingVolume(mode);
                                        else
                                            setRpcError(result.error || t("Could not update recording volume"));
                                    }
                                    catch (error) {
                                        setRpcError(String(error));
                                    }
                                } })),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.DropdownItem, { label: t("Recording cue"), menuLabel: t("Recording cue"), rgOptions: [{ data: "overlay", label: t("Overlay") }, { data: "none", label: t("None") }], selectedOption: recordingIndicator, onChange: async (option) => { const mode = option.data; setRecordingIndicator(mode); logic.recordingIndicator = mode; const result = await setRecordingIndicatorRpc(mode); if (!result.success)
                                    setRpcError(result.error || t("Could not update recording cue")); } })),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ToggleField, { label: t("Haptic feedback"), description: t("Cues on the controller when recording starts and stops"), checked: hapticFeedback, onChange: async (next) => {
                                    const result = await setHapticFeedbackRpc(next);
                                    if (result.success)
                                        setHapticFeedback(next);
                                    else
                                        setRpcError(result.error || t("Could not update haptic feedback"));
                                } }))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => { setPage("updates"); void checkUpdate(true); } }, t("Check for updates"))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => setPage("diagnostics") }, t("Diagnostics"))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => setPage("help") }, t("Help & permissions")))),
                page === "microphone-help" && React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Microphone troubleshooting") },
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement(deckyFrontendLib.Focusable, { ref: microphoneHelpRef, tabIndex: 0, "aria-label": t("Microphone guide. Use Up and Down to scroll."), style: { maxHeight: '300px', overflowY: 'auto', overflowWrap: 'anywhere', fontSize: '15px', lineHeight: '1.5', padding: '8px' }, onGamepadDirection: (event) => {
                                const direction = event.detail.button === deckyFrontendLib.GamepadButton.DIR_UP ? -1 : event.detail.button === deckyFrontendLib.GamepadButton.DIR_DOWN ? 1 : 0;
                                if (direction && scrollMicrophoneHelp(direction)) {
                                    event.preventDefault();
                                    event.stopPropagation();
                                }
                            }, onKeyDown: (event) => {
                                const direction = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
                                if (direction && scrollMicrophoneHelp(direction)) {
                                    event.preventDefault();
                                    event.stopPropagation();
                                }
                            } },
                            React__default["default"].createElement("p", null,
                                React__default["default"].createElement("strong", null, t("Start with a dictation test"))),
                            React__default["default"].createElement("p", null, t("Enable Decktation, wait for Ready, then run Test Dictation (3s) on the main page. Speak clearly. The result stays in the panel and is not typed into your game.")),
                            React__default["default"].createElement("p", null, t("Check that your built-in microphone or headset works in another app. If Steam sounds clear but dictation fails, check the system default recording device.")),
                            React__default["default"].createElement("p", null,
                                React__default["default"].createElement("strong", null, t("If audio crackles, pops, or cuts out"))),
                            React__default["default"].createElement("p", null, t("A Steam Deck LCD user reported improvement after disabling Steam voice processing. This is a community workaround, not a guaranteed fix. Its effect on Decktation’s audio input has not been established.")),
                            React__default["default"].createElement("ol", { style: { paddingLeft: '24px' } },
                                React__default["default"].createElement("li", null, t("Open Steam → Power → Switch to Desktop.")),
                                React__default["default"].createElement("li", null, t("In Steam, open Friends & Chat → gear icon → Voice. Some versions also have Steam → Settings → Voice.")),
                                React__default["default"].createElement("li", null, t("Select your Voice Input Device. Run Start Microphone Test, speak, listen for crackling or missing words, then stop the test.")),
                                React__default["default"].createElement("li", null, t("Note your current settings. Under Show Advanced Settings, try turning off Noise Cancellation, Echo Cancellation and Automatic Volume/Gain Control.")),
                                React__default["default"].createElement("li", null, t("Repeat the microphone test. If it improves, re-enable the options one at a time to identify which setting helps.")),
                                React__default["default"].createElement("li", null, t("Return to Gaming Mode and repeat Decktation’s three-second dictation test before trying it in a game."))),
                            React__default["default"].createElement("p", null, t("Restore your previous settings if this does not help. Disabling processing can increase background noise or speaker echo and affect Steam voice chat.")),
                            React__default["default"].createElement("p", null,
                                React__default["default"].createElement("strong", null, t("If the problem persists"))),
                            React__default["default"].createElement("p", null, t("Include your Deck model (LCD or OLED), SteamOS and Steam client versions, microphone or headset, and whether any improvement survives Gaming Mode and a reboot when reporting the problem. Check the latest plugin log for errors.")))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => deckyFrontendLib.Router.NavigateToExternalWeb("https://github.com/silverfoxy/decktation/blob/master/doc/TROUBLESHOOTING.md#microphone-crackles-pops-or-cuts-out") }, t("Open full guide online")))),
                page === "diagnostics" && React__default["default"].createElement(React__default["default"].Fragment, null,
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Microphone help") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null, t("Voice not recognized, missing words, or crackling audio? Read the microphone guide here."))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => setPage("microphone-help") }, t("Having problems with your microphone?")))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Input and service") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.DropdownItem, { label: t("Controller input (test build)"), menuLabel: t("Controller input (test build)"), rgOptions: [{ data: "legacy", label: t("Legacy (evdev / HID)") }, { data: "sdl", label: t("SDL 3 (experimental)") }], selectedOption: controllerBackend, onChange: async (option) => { const backend = option.data; const result = await setControllerBackendRpc(backend); if (result.success)
                                    setControllerBackend(backend);
                                else
                                    setRpcError(result.error || t("Could not switch controller input")); } })),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null,
                                t("Controller"),
                                ": ",
                                t(controllerStatus))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null,
                                t("Binding supported"),
                                ": ",
                                controllerComboSupported ? t("Yes") : t("No"))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null,
                                t("Held buttons"),
                                ": ",
                                React__default["default"].createElement("strong", null, t(buttonState)))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null,
                                t("Keyboard helper"),
                                ": ",
                                !enabled ? t("Off") : inputReady ? t("Ready") : t("Unavailable"))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null,
                                t("Backend"),
                                ": ",
                                serviceReady ? t("Ready") : t("Unavailable"))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null,
                                t("Model"),
                                ": ",
                                modelLoading ? t("Loading") : modelReady ? t("Ready") : t("Unavailable"))),
                        pendingDraft && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null,
                                t("Review confirmation"),
                                ": ",
                                t(reviewBlockReason || "Ready"))),
                        (statusError || rpcError) && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "alert" }, statusError || rpcError))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Controller input debugger") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null, t("Record up to 30 seconds of controller input."))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null, enabled ? t("Press each paddle, then A. Do not type.") : t("Decktation is off"))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "status", "aria-live": "polite" },
                                controllerSnapshot.state === "starting" && React__default["default"].createElement("div", null, t("Waiting for controller listener...")),
                                controllerSnapshot.state === "recording" && React__default["default"].createElement("div", null,
                                    t("Recording controller input"),
                                    " \u00B7 ",
                                    controllerSeconds,
                                    " ",
                                    t("seconds remaining")),
                                controllerSnapshot.state === "stopping" && React__default["default"].createElement("div", null, t("Finalizing controller report...")),
                                controllerSnapshot.state === "ready" && React__default["default"].createElement("div", null, t("Controller report ready for review")),
                                React__default["default"].createElement("div", null,
                                    t("Events captured"),
                                    ": ",
                                    controllerSnapshot.event_count,
                                    " \u00B7 ",
                                    t("Controller interfaces"),
                                    ": ",
                                    controllerSnapshot.device_count),
                                controllerSnapshot.session && React__default["default"].createElement("div", null, t("Capture continues if you close this panel.")))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { key: "controller-debug-start", layout: "below", disabled: isToggling || (!enabled && !controllerDebug.error), onClick: () => controllerDebug.error ? controllerClient.refresh() : controllerClient.start() }, controllerButtonLabel)),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: "12px" } }, t("Includes host/build details, controller interfaces and button transitions. Excludes typing, audio, transcripts, serials and input paths."))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null, t("Nothing is sent automatically. Send shares only this report with Sentry."))),
                        controllerSnapshot.session && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", null,
                                React__default["default"].createElement("div", null,
                                    t("Host metadata available"),
                                    ": ",
                                    Object.keys(controllerSnapshot.metadata).length,
                                    "/16. ",
                                    t("Unavailable values are omitted.")))),
                        controllerReport && controllerSnapshot.state === "ready" && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => setDismissedReportSession(null) }, t("Controller report ready for review"))),
                        controllerDebugError && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "alert" }, t(controllerDebugError)))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Diagnostics sharing") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ToggleField, { label: t("Share"), description: t("Sends scrubbed errors, usage counts, and performance metrics to Sentry, including inference backend and coarse device/OS details. Audio and transcripts stay local."), checked: shareDiagnostics, onChange: async (next) => {
                                    setShareDiagnostics(next);
                                    const result = await setShareDiagnosticsRpc(next);
                                    if (!result.success) {
                                        setShareDiagnostics(!next);
                                        setRpcError(result.error || t("Could not update diagnostics setting"));
                                    }
                                } })))),
                page === "game" && React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Mode") },
                    React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: () => openProfileEditor() }, t("Edit game profile"))),
                    rpcError && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                        React__default["default"].createElement("div", { role: "alert" }, rpcError)),
                    presets.map(option => React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, { key: String(option.data) },
                        React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", onClick: async () => {
                                const next = option.data;
                                setRpcError("");
                                const result = await setActivePresetRpc(next);
                                if (result.success) {
                                    setActivePreset(next);
                                    setPage("main");
                                }
                                else
                                    setRpcError(result.error || t("Could not update game"));
                            } },
                            option.data === activePreset ? "✓ " : "",
                            t(String(option.label)))))),
                page === "model" && React__default["default"].createElement(React__default["default"].Fragment, null,
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Model type") }, MODEL_TYPES.map(type => React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, { key: type.data },
                        React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: modelLoading || modelChangeInFlight.current, onClick: () => { const preferred = type.variants[0]?.data; if (preferred)
                                void applyModelSize(preferred); } },
                            type.data === modelTypeOf(modelSize) ? "✓ " : "",
                            t(type.label))))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Model variant") },
                        rpcError && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "alert" }, rpcError)),
                        modelLoading && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { role: "status", "aria-live": "polite" }, modelCancelling ? t("Cancelling model download...") : modelStage === "downloading" ? t("Downloading transcription model...") : t("Loading transcription model..."))),
                        modelStage === "downloading" && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(ModelDownloadProgress, { progress: modelDownload })),
                        modelStage === "downloading" && React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: modelCancelling, onClick: cancelDownload }, modelCancelling ? t("Cancelling model download...") : t("Cancel download"))),
                        (MODEL_TYPES.find(type => type.data === modelTypeOf(modelSize))?.variants || []).map(option => React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, { key: String(option.data) },
                            React__default["default"].createElement(deckyFrontendLib.ButtonItem, { layout: "below", disabled: modelLoading || modelChangeInFlight.current, onClick: () => { void applyModelSize(String(option.data)); } },
                                option.data === modelSize ? "✓ " : "",
                                t(String(option.label))))))),
                page === "help" && React__default["default"].createElement(React__default["default"].Fragment, null,
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("How to use") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: '13px', lineHeight: '1.6' } }, t("Hold {binding} {together}to record. Release to transcribe and type into the active game or app. Keep it in the foreground.", { binding: buttons.join("+"), together: buttons.length > 1 ? t("together ") : "" }))),
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: '13px', lineHeight: '1.6' } }, t("Say command gg to enter /gg, or command ready for /ready. Use English or Auto Detect. Commands follow your sending settings.")))),
                    React__default["default"].createElement(deckyFrontendLib.PanelSection, { title: t("Permissions") },
                        React__default["default"].createElement(deckyFrontendLib.PanelSectionRow, null,
                            React__default["default"].createElement("div", { style: { fontSize: '13px', lineHeight: '1.5' } }, t("Decktation uses Decky root access only to read raw Steam Deck controller input and to create virtual keyboard events for dictated text. Your transcription is passed to the bundled keyboard helper as data, never as a shell command."))))))));
    };
    const DecktationIcon = ({ logic }) => {
        const [available, setAvailable] = React.useState(logic.updateAvailable);
        React.useEffect(() => {
            logic.updateListeners.add(setAvailable);
            setAvailable(logic.updateAvailable);
            return () => { logic.updateListeners.delete(setAvailable); };
        }, [logic]);
        return React__default["default"].createElement("span", { style: { position: "relative", display: "inline-flex" }, "aria-label": available ? t("Decktation update available") : "Decktation" },
            React__default["default"].createElement(FaMicrophone, null),
            available && React__default["default"].createElement("span", { "aria-hidden": "true", style: { position: "absolute", right: "-3px", top: "-3px", width: "7px", height: "7px", borderRadius: "50%", background: "#7cdb98" } }));
    };
    var index = deckyFrontendLib.definePlugin(() => {
        routerHook.addRoute(PROFILE_EDITOR_ROUTE, ProfileEditor, { exact: true });
        let logic = new DecktationLogic();
        let disposed = false;
        // One cached discovery check per plugin lifecycle, even before opening its panel.
        void getPluginUpdate(false).then(result => {
            if (!disposed)
                logic.setUpdateAvailable(result.success && result.update_available === true);
        }).catch(() => { });
        // Seed the recording start count so we don't fire a spurious toast on load
        getStatus().then((result) => {
            if (result.success) {
                logic.prevRecordingStartCount = result.recording_start_count || 0;
            }
        });
        // Background notification polling — runs for the full plugin lifetime regardless
        // of whether the Decky panel is open, so toasts appear while in-game.
        let notifyPollInFlight = false;
        const bgNotifyInterval = setInterval(async () => {
            if (!logic.enabled || notifyPollInFlight)
                return;
            notifyPollInFlight = true;
            try {
                const visible = logic.readQamVisibility?.() ?? null;
                if (visible === false && logic.qamVisible)
                    logic.qamClosedAt = Date.now();
                logic.qamKnown = visible !== null;
                logic.qamVisible = visible === true;
                await setReviewContextRpc(logic.qamVisible, logic.qamKnown);
                if (logic.armedDraftId && logic.qamKnown && !logic.qamVisible && Date.now() - logic.qamClosedAt >= 500) {
                    const draftId = logic.armedDraftId;
                    logic.armedDraftId = "";
                    const sent = await sendArmedDraftRpc(draftId);
                    if (!sent.success)
                        void logic.notify(t("Review transcription"), 5000, sent.error || t("Open Decktation to retry"));
                }
                const result = await getStatus();
                if (result.success) {
                    logic.prevRecordingStartCount = result.recording_start_count || 0;
                    const draft = result.pending_draft;
                    const draftId = draft?.id || "";
                    if (draftId !== logic.prevPendingId) {
                        logic.pendingSince = Date.now();
                        logic.announcedDraftId = "";
                        if (logic.lastPendingToastId >= 0) {
                            logic.dismissNotification(logic.lastPendingToastId);
                            logic.lastPendingToastId = -1;
                        }
                    }
                    // Allow the native renderer time to start; notify on later failure too.
                    if (draft && !result.preview_overlay?.visible && logic.announcedDraftId !== draftId && Date.now() - logic.pendingSince >= 2000) {
                        logic.announcedDraftId = draftId;
                        logic.lastPendingToastId = await logic.notify(t("Review transcription"), 6000, t("“{text}” — open Decktation to review, send or cancel", { text: draft.text }));
                    }
                    logic.prevPendingId = draftId;
                }
            }
            catch (_e) {
            }
            finally {
                notifyPollInFlight = false;
            }
        }, 1000);
        return {
            title: React__default["default"].createElement("div", { className: deckyFrontendLib.quickAccessMenuClasses.Title }, "Decktation"),
            content: React__default["default"].createElement(DecktationPanel, { logic: logic }),
            icon: React__default["default"].createElement(DecktationIcon, { logic: logic }),
            onDismount() {
                disposed = true;
                routerHook.removeRoute(PROFILE_EDITOR_ROUTE);
                logic.updateListeners.clear();
                clearInterval(bgNotifyInterval);
                if (logic.recording) {
                    void stopRecording();
                }
            },
            alwaysRender: true
        };
    });

    return index;

})(DFL, SP_REACT);
