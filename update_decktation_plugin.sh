#!/bin/bash
# update_decktation_plugin.sh
# Updates the Decktation plugin in the Decky plugins directory

set -e

echo "=== Decktation Plugin Updater ==="
echo ""

# Find plugin directory
if [ -d ~/.local/share/decky/plugins/decktation ]; then
  PLUGIN_DIR=~/.local/share/decky/plugins/decktation
elif [ -d ~/homebrew/plugins/decktation ]; then
  PLUGIN_DIR=~/homebrew/plugins/decktation
else
  echo "Error: Decktation plugin directory not found!"
  echo ""
  echo "Checked locations:"
  echo "  - ~/.local/share/decky/plugins/decktation"
  echo "  - ~/homebrew/plugins/decktation"
  echo ""
  echo "Please install the plugin first or specify the directory:"
  echo "  PLUGIN_DIR=/path/to/plugin $0"
  exit 1
fi

echo "Plugin directory: $PLUGIN_DIR"

# Source directory (where this script is)
SOURCE_DIR="$(cd "$(dirname "$0")" && pwd)"

# Native wheels must run in the matching packaged interpreter, never Decky's
# or the system Python. Refuse incomplete source-only installs before changes.
if [ ! -x "$SOURCE_DIR/bin/runtime/bin/python3.11" ] || [ ! -d "$SOURCE_DIR/bin/python/numpy" ]; then
    echo "Error: the built private Python runtime is missing. Install the complete plugin ZIP or build the backend artifact first."
    exit 1
fi
echo "Source directory: $SOURCE_DIR"
echo ""

# Verify we're in the right place
if [ ! -f "$SOURCE_DIR/main.py" ]; then
  echo "Error: main.py not found in $SOURCE_DIR"
  echo "Please run this script from the decktation project directory."
  exit 1
fi

# Copy files (using sudo to handle permission issues)
echo "Copying updated files..."

# Fix ownership first
echo "  → Fixing directory ownership..."
sudo chown -R deck:deck "$PLUGIN_DIR" 2>/dev/null || true

# Core Python files
echo "  → Core Python files..."
sudo cp "$SOURCE_DIR/main.py" "$PLUGIN_DIR/"
sudo mkdir -p "$PLUGIN_DIR/bin"
sudo cp "$SOURCE_DIR/backend/src/decktation_backend.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/runtime_proxy.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/runtime_worker.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/plugin_update.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/audio_runtime.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/controller_listener.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/controller_debug_report.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/controller_sdl_diagnostics.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/controller_debug_session.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/binding_capture.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/deck_hid.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/telemetry.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/wow_voice_chat.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/resident_whisper.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/clipboard_injection.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/convert_wow_context.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/gamepad_evdev.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/legion_go_s.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/controller_profiles.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/haptic_feedback.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/recording_overlay.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/recording_overlay_manager.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/overlay_render.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/review_gesture.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/tinyasr_server.py" "$PLUGIN_DIR/bin/"
sudo cp "$SOURCE_DIR/backend/src/tinyasr_languages.py" "$PLUGIN_DIR/bin/"

# Copy the interpreter and its prebuilt native wheels as one ABI-matched unit.
echo "  → Private Python runtime..."
sudo rm -rf "$PLUGIN_DIR/bin/runtime" "$PLUGIN_DIR/bin/python"
sudo cp -R "$SOURCE_DIR/bin/runtime" "$PLUGIN_DIR/bin/"
sudo cp -R "$SOURCE_DIR/bin/python" "$PLUGIN_DIR/bin/"

# Built frontend
echo "  → Frontend (dist/index.js)..."
if [ ! -f "$SOURCE_DIR/dist/index.js" ]; then
  echo "Warning: dist/index.js not found. Building now..."
  cd "$SOURCE_DIR"
  npm run build
  cd - >/dev/null
fi
sudo cp "$SOURCE_DIR/dist/index.js" "$PLUGIN_DIR/dist/"

# Setup scripts
echo "  → Setup scripts..."

# Metadata
echo "  → Metadata files..."
sudo cp "$SOURCE_DIR/package.json" "$PLUGIN_DIR/"
[ -f "$SOURCE_DIR/plugin.json" ] && sudo cp "$SOURCE_DIR/plugin.json" "$PLUGIN_DIR/"
[ -f "$SOURCE_DIR/defaults.json" ] && sudo cp "$SOURCE_DIR/defaults.json" "$PLUGIN_DIR/"

# WoW addon (optional)
if [ -d "$SOURCE_DIR/WowAddon" ]; then
  echo "  → WoW addon..."
  sudo mkdir -p "$PLUGIN_DIR/WowAddon"
  sudo cp -r "$SOURCE_DIR/WowAddon/"* "$PLUGIN_DIR/WowAddon/"
fi

# Fix ownership back to deck user
echo "  → Setting correct ownership..."
sudo chown -R deck:deck "$PLUGIN_DIR"

echo "✓ Files copied"
echo ""

# Preserve user config (show status)
echo "User configuration files:"
if [ -f "$PLUGIN_DIR/button_config.json" ]; then
  echo "  ✓ button_config.json exists (preserved)"
  cat "$PLUGIN_DIR/button_config.json"
else
  echo "  ℹ button_config.json not found (will use default L1+R1)"
fi

if [ -f "$PLUGIN_DIR/wow_context.json" ]; then
  echo "  ✓ wow_context.json exists (preserved)"
else
  echo "  ℹ wow_context.json not found (will be created if needed)"
fi
echo ""

# Set permissions
echo "Setting permissions..."
sudo chmod +x "$PLUGIN_DIR/main.py"
sudo chmod +x "$PLUGIN_DIR/bin/controller_listener.py"
sudo chmod 644 "$PLUGIN_DIR/bin/decktation_backend.py"
sudo chmod 644 "$PLUGIN_DIR/bin/audio_runtime.py"
sudo chmod 644 "$PLUGIN_DIR/bin/telemetry.py"
sudo chmod 644 "$PLUGIN_DIR/bin/wow_voice_chat.py"
sudo chmod 644 "$PLUGIN_DIR/bin/resident_whisper.py"
[ ! -f "$PLUGIN_DIR/bin/whisper-server" ] || sudo chmod 755 "$PLUGIN_DIR/bin/whisper-server"
echo "✓ Permissions set"
echo ""

echo "========================================="
echo "Update completed successfully!"
echo "========================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Restart Decky Loader:"
echo "   systemctl --user restart plugin_loader"
echo ""
echo "2. Test the plugin:"
echo "   - Open Quick Access Menu (... button)"
echo "   - Navigate to Decktation"
echo "   - Check for button dropdowns (Button 1, Button 2)"
echo "   - Verify text shows 'Hold L1+R1 to record'"
echo ""
echo "3. Check logs if needed:"
echo "   tail -f /home/deck/homebrew/logs/decktation/*.log"
