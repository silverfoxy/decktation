"""Send keyboard events through an X11 or XWayland session using libXtst."""

import ctypes as c
import subprocess
import sys
from pathlib import Path


class XTestKeyboardError(RuntimeError):
    """The selected display could not accept XTEST keyboard input."""


def prepare_xtest_keyboard(typed_text=None):
    """Capture the display and window that must retain focus during insertion."""
    from clipboard_injection import _clipboard_env, _process_identity

    try:
        env = _clipboard_env()
        identity = _process_identity(env)
        args = [sys.executable, "-I", str(Path(__file__).resolve())]
        result = subprocess.run(
            [*args, "probe"], input=typed_text or "", env=env, **identity,
            capture_output=True, text=True, timeout=3, check=True,
        )
        focus = int(result.stdout)
    except (OSError, RuntimeError, subprocess.SubprocessError, ValueError) as exc:
        raise XTestKeyboardError(
            "XTEST keyboard unavailable. Focus an X11 game window or choose ydotool in Sending."
        ) from exc

    def send(action, text=None, delay=0, hold=0):
        try:
            subprocess.run(
                [*args, action, str(focus), str(delay), str(hold)], input=text,
                env=env, **identity, capture_output=True, text=True, check=True,
                timeout=3 + len(text or "") * (delay + hold) / 1000,
            )
        except (OSError, subprocess.SubprocessError) as exc:
            raise XTestKeyboardError(
                "XTEST keyboard input failed. Check game focus before retrying."
            ) from exc

    return send


def _run(action, expected_focus=0, delay=0, hold=0):
    x11 = c.CDLL("libX11.so.6")
    xtst = c.CDLL("libXtst.so.6")
    x11.XOpenDisplay.argtypes = [c.c_char_p]
    x11.XOpenDisplay.restype = c.c_void_p
    x11.XCloseDisplay.argtypes = [c.c_void_p]
    x11.XDefaultRootWindow.argtypes = [c.c_void_p]
    x11.XDefaultRootWindow.restype = c.c_ulong
    x11.XGetInputFocus.argtypes = [c.c_void_p, c.POINTER(c.c_ulong), c.POINTER(c.c_int)]
    x11.XKeysymToKeycode.argtypes = [c.c_void_p, c.c_ulong]
    x11.XKeysymToKeycode.restype = c.c_ubyte
    x11.XkbKeycodeToKeysym.argtypes = [c.c_void_p, c.c_ubyte, c.c_int, c.c_int]
    x11.XkbKeycodeToKeysym.restype = c.c_ulong
    x11.XSync.argtypes = [c.c_void_p, c.c_int]
    xtst.XTestQueryExtension.argtypes = [c.c_void_p, *([c.POINTER(c.c_int)] * 4)]
    xtst.XTestFakeKeyEvent.argtypes = [c.c_void_p, c.c_uint, c.c_int, c.c_ulong]

    display = x11.XOpenDisplay(None)
    if not display:
        return 1
    try:
        event_base, error_base, major, minor = (c.c_int() for _ in range(4))
        if not xtst.XTestQueryExtension(display, c.byref(event_base), c.byref(error_base),
                                        c.byref(major), c.byref(minor)):
            return 1
        focus, revert_to = c.c_ulong(), c.c_int()
        x11.XGetInputFocus(display, c.byref(focus), c.byref(revert_to))
        if focus.value in (0, 1, x11.XDefaultRootWindow(display)):
            return 1
        if expected_focus and expected_focus != focus.value:
            return 1

        def keycode(keysym):
            result = x11.XKeysymToKeycode(display, keysym)
            if not result:
                raise ValueError("unmapped key")
            return result

        enter = keycode(0xff0d)  # XK_Return
        control = keycode(0xffe3)  # XK_Control_L
        v = keycode(ord("v"))
        if action in ("enter", "ctrl_enter", "shift_enter", "ctrl_shift_enter"):
            modifiers = []
            if action in ("ctrl_enter", "ctrl_shift_enter"):
                modifiers.append(control)
            if action in ("shift_enter", "ctrl_shift_enter"):
                modifiers.append(keycode(0xffe1))  # XK_Shift_L
            sequence = ([(code, 1, 0) for code in modifiers] +
                        [(enter, 1, 0), (enter, 0, 30)] +
                        [(code, 0, 0) for code in reversed(modifiers)])
        elif action == "paste":
            sequence = [(control, 1, 0), (v, 1, 0), (v, 0, 30), (control, 0, 0)]
        elif action in ("probe", "type"):
            shift = keycode(0xffe1)  # XK_Shift_L
            sequence = []
            for char in sys.stdin.read():
                symbol = ord(char)
                code = keycode(symbol)
                shifted = x11.XkbKeycodeToKeysym(display, code, 0, 0) != symbol
                if shifted and x11.XkbKeycodeToKeysym(display, code, 0, 1) != symbol:
                    raise ValueError("character requires an unsupported modifier")
                if shifted:
                    sequence.append((shift, 1, delay))
                sequence.extend(((code, 1, 0 if shifted else delay), (code, 0, hold)))
                if shifted:
                    sequence.append((shift, 0, 0))
        else:
            return 1
        if action == "probe":
            print(focus.value)
            return 0
        # Queue all releases even if a request reports failure.
        results = [xtst.XTestFakeKeyEvent(display, code, down, wait)
                   for code, down, wait in sequence]
        x11.XSync(display, 0)
        return 0 if all(results) else 1
    except ValueError:
        return 1
    finally:
        x11.XCloseDisplay(display)


if __name__ == "__main__":
    sys.exit(_run(sys.argv[1], *(int(arg) for arg in sys.argv[2:])))
