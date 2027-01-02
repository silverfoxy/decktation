"""Optional renderer checks run when the host has SteamOS's Cairo/Pango deps."""
import pytest

cairo = pytest.importorskip('cairo')
gi = pytest.importorskip('gi')
from overlay_render import draw_review, draw_result


def canvas(width=1280, height=800):
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, width, height)
    return surface, cairo.Context(surface)


@pytest.mark.parametrize('size', [(1280, 800), (1920, 1080), (800, 1280)])
def test_short_unicode_message_is_fully_visible(size):
    _, ctx = canvas(*size)
    assert draw_review(ctx, *size, {'text': 'Mañana estaré allí. À bientôt !\n明天见！', 'mode': 'review'})


def test_long_message_cannot_be_quick_confirmed():
    _, ctx = canvas()
    assert not draw_review(ctx, 1280, 800, {'text': 'Please meet at the entrance. ' * 100})


@pytest.mark.parametrize('extra', [{'error': 'Typing failed'}, {'sending': True}])
def test_failed_or_sending_card_cannot_be_quick_confirmed(extra):
    _, ctx = canvas()
    assert not draw_review(ctx, 1280, 800, dict(text='Hello', **extra))


def test_render_countdown_and_result_to_png(tmp_path):
    surface, ctx = canvas()
    draw_review(ctx, 1280, 800, {'text': 'Hello', 'mode': 'countdown', 'deadline': 1003}, now=1000)
    draw_result(ctx, 1280, 800, 'Cancelled')
    path = tmp_path / 'preview.png'
    surface.write_to_png(str(path))
    assert path.read_bytes().startswith(b'\x89PNG')


def test_blocked_confirmation_explains_reason_without_advertising_tap(monkeypatch):
    import overlay_render
    texts = []
    original = overlay_render.layout_text

    def capture(ctx, text, *args, **kwargs):
        texts.append(text)
        return original(ctx, text, *args, **kwargs)

    monkeypatch.setattr(overlay_render, 'layout_text', capture)
    _, ctx = canvas()
    assert draw_review(ctx, 1280, 800, {
        'text': 'Hello', 'binding': 'L2+R2+X',
        'send_block_reason': 'Close Steam menus and return to your game',
    })  # Readability remains true so clearing the focus block can enable sending.
    assert 'Close Steam menus and return to your game' in texts
    assert not any(text.startswith('Tap ') for text in texts)


def test_recording_wave_moves_but_transcribing_pill_is_static():
    from overlay_render import draw_recording

    def pixels(mode, phase):
        surface, ctx = canvas(184, 40)
        draw_recording(ctx, mode, phase)
        surface.flush()
        return bytes(surface.get_data())

    recording = pixels('compact', 0)
    assert recording != pixels('compact', 0.4)
    assert pixels('transcribing', 0) == pixels('transcribing', 0.4)
    assert recording != pixels('transcribing', 0)
    # Rounded corners stay transparent while the pill interior is painted.
    assert recording[3] == 0
    assert recording[(20 * 184 + 22) * 4 + 3] > 0


def test_language_hint_renders_with_the_card():
    """A detected language is drawn as a muted hint under the destination."""
    _, ctx = canvas()
    assert draw_review(ctx, 1280, 800, {'text': 'Bonjour', 'destination': 'Party', 'language': 'FR'})


def test_recording_pill_shows_a_status_line():
    _, ctx = canvas()
    from overlay_render import draw_recording
    draw_recording(ctx, "transcribing", 0.5, "Transcribing...", "fr · 42%")


@pytest.mark.parametrize('overflow', [False, True])
def test_recording_card_wraps_and_keeps_latest_lines_without_review_controls(monkeypatch, overflow):
    import overlay_render
    from gi.repository import Pango

    painted = {}
    original = overlay_render.paint_text

    def capture(ctx, layout, x, y, *args):
        painted[layout.get_text()] = (layout, y, ctx.clip_extents())
        original(ctx, layout, x, y, *args)

    monkeypatch.setattr(overlay_render, 'paint_text', capture)
    _, ctx = canvas()
    confirmed = 'Déjà at the entrance with everyone. ' * (25 if overflow else 2)
    partial = 'The newest words'
    assert not draw_review(ctx, 1280, 800, {
        'mode': 'recording', 'live_preview': (confirmed, partial),
        'error': 'ignored', 'send_block_reason': 'ignored', 'cancel_progress': 1,
    })
    text = confirmed + partial
    assert set(painted) == {'Recording…', text}
    layout, y, (_, top, _, bottom) = painted[text]
    assert layout.get_line_count() > 1
    iterator = layout.get_iter()
    for _ in range(max(0, layout.get_line_count() - overlay_render.MAX_LINES)):
        assert iterator.next_line()
    assert abs(top - y - iterator.get_line_yrange()[0] / Pango.SCALE) <= 1
    assert bottom >= y + layout.get_pixel_size()[1] - 1
    assert layout.get_attributes().get_attributes()[0].start_index == len(confirmed.encode())


def test_live_card_and_fallback_never_acknowledge_but_final_review_does(monkeypatch, tmp_path):
    import json
    from pathlib import Path
    import runpy
    import sys
    from types import SimpleNamespace
    from gi import repository
    import overlay_render

    # Use the real overlay draw callback without a display server or GTK window.
    script = Path(overlay_render.__file__).with_name('recording_overlay.py')
    state_file = tmp_path / 'state'
    ack = tmp_path / 'ack' / 'status'
    ack.parent.mkdir()
    monkeypatch.setattr(sys, 'argv', [str(script), str(state_file), '0'])
    monkeypatch.setattr(gi, 'require_version', lambda *_: None)
    for name in ('Gdk', 'GdkX11', 'GLib', 'Gtk'):
        monkeypatch.setattr(repository, name, SimpleNamespace(Window=object), raising=False)
    indicator = runpy.run_path(str(script))['Indicator']
    painted = []
    original = overlay_render.paint_text

    def capture(ctx, layout, *args):
        painted.append(layout.get_text())
        original(ctx, layout, *args)

    monkeypatch.setattr(overlay_render, 'paint_text', capture)
    window = SimpleNamespace(mode='compact', phase=0, state={'live_preview': ('hello', 'world')},
                             get_allocation=lambda: SimpleNamespace(width=1280, height=800),
                             focused_app=lambda: 123)
    indicator.draw_indicator(window, None, canvas()[1])
    assert painted == ['Recording…', 'hello world']
    assert not ack.exists()

    window.state = {}  # Failed/unavailable preview falls back to the recording pill.
    painted.clear()
    indicator.draw_indicator(window, None, canvas()[1])
    assert not painted and not ack.exists()

    window.mode = 'transcribing'
    indicator.draw_indicator(window, None, canvas()[1])
    assert not ack.exists()

    window.mode = 'review'
    window.state = {'id': 'final', 'text': 'Final file transcript'}
    indicator.draw_indicator(window, None, canvas()[1])
    assert 'Final file transcript' in painted
    assert any(text.startswith('Tap ') for text in painted)
    observed = json.loads(ack.read_text())
    assert (observed['id'], observed['ready'], observed['focus_app']) == ('final', True, 123)
