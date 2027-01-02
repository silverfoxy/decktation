"""Shared Cairo/Pango drawing for the live overlay and offline PNG previews."""
import math
import time
import gi

gi.require_version('Pango', '1.0')
gi.require_version('PangoCairo', '1.0')
from gi.repository import Pango, PangoCairo

CARD_WIDTH = 600
TEXT_WIDTH = 544
MAX_LINES = 6


def rounded(ctx, x, y, width, height, radius):
    ctx.new_sub_path()
    for cx, cy, start in ((x + width - radius, y + radius, -math.pi / 2),
                          (x + width - radius, y + height - radius, 0),
                          (x + radius, y + height - radius, math.pi / 2),
                          (x + radius, y + radius, math.pi)):
        ctx.arc(cx, cy, radius, start, start + math.pi / 2)
    ctx.close_path()


def layout_text(ctx, text, size=22, width=TEXT_WIDTH, bold=False):
    layout = PangoCairo.create_layout(ctx)
    font = Pango.FontDescription('Sans')
    font.set_absolute_size(size * Pango.SCALE)
    font.set_weight(Pango.Weight.BOLD if bold else Pango.Weight.NORMAL)
    layout.set_font_description(font)
    layout.set_width(int(width * Pango.SCALE))
    layout.set_wrap(Pango.WrapMode.WORD_CHAR)
    layout.set_spacing(5 * Pango.SCALE)
    layout.set_text(str(text), -1)
    return layout


def paint_text(ctx, layout, x, y, color=(0.96, 0.97, 0.98)):
    ctx.set_source_rgb(*color)
    ctx.move_to(x, y)
    PangoCairo.show_layout(ctx, layout)


def draw_review(ctx, width, height, state, now=None):
    """Draw the transcript card; recording mode never grants review readiness."""
    now = time.time() if now is None else now
    scale = min(height / 800, width / (CARD_WIDTH + 32))
    ctx.save()
    # Measure at the actual render scale so truncation matches what is displayed.
    ctx.scale(scale, scale)
    mode = state.get('mode')
    recording = mode in ('recording', 'finalizing')
    live_card = recording or state.get('live_card')
    if recording:
        confirmed, partial = (' '.join(text.split()) for text in state['live_preview'])
        prefix = confirmed + (' ' if confirmed and partial else '')
        body = layout_text(ctx, prefix + partial)
        attrs = Pango.AttrList()
        muted = Pango.attr_foreground_new(46000, 49000, 54000)
        muted.start_index = len(prefix.encode('utf-8'))
        attrs.insert(muted)
        body.set_attributes(attrs)
    else:
        body = layout_text(ctx, state.get('text', ''))
    truncated = body.get_line_count() > MAX_LINES
    body_top = 0
    if truncated and recording:
        # Scroll by whole shaped lines, keeping Unicode and partial styling intact.
        iterator = body.get_iter()
        for _ in range(body.get_line_count() - MAX_LINES):
            iterator.next_line()
        body_top = iterator.get_line_yrange()[0] / Pango.SCALE
    elif truncated:
        body.set_height(-MAX_LINES)
        body.set_ellipsize(Pango.EllipsizeMode.END)
    body_height = body.get_pixel_size()[1] - body_top
    error = state.get('error', '')
    block_reason = state.get('send_block_reason', '')
    note = ('Open Decktation to review all' if truncated else
            'After typing, press Enter in the game' if state.get('manual') else '')
    if block_reason and not truncated:
        note = block_reason
    if error:
        note = 'Typing failed · Check game focus, then retry in Decktation'
    note_layout = layout_text(ctx, note, 16) if note and not recording else None
    if live_card and note_layout:
        note_layout.set_height(-2)
        note_layout.set_ellipsize(Pango.EllipsizeMode.END)
    note_height = note_layout.get_pixel_size()[1] + 14 if note_layout else 0
    # Keep only the controls slot so the same transcript stays aligned when
    # review replaces finalizing. Empty text still measures one line in Pango.
    card_height = 134 + body_height + note_height
    x = (width / scale - CARD_WIDTH) / 2
    y = height / scale - card_height - 48
    ctx.translate(x, y)
    rounded(ctx, 0, 0, CARD_WIDTH, card_height, 22)
    ctx.set_source_rgba(0.08, 0.10, 0.13, 0.96)
    ctx.fill_preserve()
    ctx.set_source_rgba(1, 1, 1, 0.19)
    ctx.set_line_width(1)
    ctx.stroke()
    if recording:
        header = 'Recording…' if mode == 'recording' else 'Finalizing…'
    else:
        header = 'Sending…' if state.get('sending') else 'Review transcription'
    if mode == 'countdown' and not state.get('sending'):
        remaining = max(0, (state.get('deadline') or now) - now)
        header = f'{"Typing" if state.get("manual") else "Sending"} in {math.ceil(remaining)}s'
    paint_text(ctx, layout_text(ctx, header, 18, 340, True), 28, 23, (0.65, 0.82, 0.98))
    if recording:
        phase = state.get('working_phase')
        for i in range(3):
            alpha = 0.55 if phase is None else 0.55 + 0.15 * math.cos(phase * math.pi - i)
            ctx.arc(550 + 10 * i, 34, 2.3, 0, math.tau)
            ctx.set_source_rgba(0.65, 0.82, 0.98, alpha)
            ctx.fill()
        ctx.rectangle(28, 66, TEXT_WIDTH, body_height)
        ctx.clip()
        paint_text(ctx, body, 28, 66 - body_top)
        ctx.restore()
        return False
    destination = layout_text(ctx, state.get('destination', ''), 16, 170)
    destination.set_height(-1)
    destination.set_ellipsize(Pango.EllipsizeMode.END)
    paint_text(ctx, destination, 402, 25, (0.70, 0.75, 0.81))
    language = state.get('language', '')
    if language:
        # The language the engine picked, right-aligned under the destination.
        paint_text(ctx, layout_text(ctx, language, 13, 170), 402, 45, (0.58, 0.64, 0.72))
    paint_text(ctx, body, 28, 66)
    if note_layout:
        paint_text(ctx, note_layout, 28, 66 + body_height + 14, (0.95, 0.70, 0.48) if error else (0.72, 0.77, 0.82))
    binding = state.get('binding', 'PTT')
    label = state.get('action', 'Send').lower()
    if state.get('mode') == 'countdown':
        hints = f'Press {binding} to cancel'
    elif truncated or error or block_reason:
        hints = f'Hold {binding} to cancel'
    else:
        hints = f'Tap {binding} to {label}     ·     Hold {binding} to cancel'
    hint_layout = layout_text(ctx, hints, 17, TEXT_WIDTH, True)
    hint_layout.set_height(-1)
    hint_layout.set_ellipsize(Pango.EllipsizeMode.END)
    paint_text(ctx, hint_layout, 28, card_height - 43)
    progress = state.get('cancel_progress', 0)
    if progress:
        rounded(ctx, 28, card_height - 12, TEXT_WIDTH * min(1, progress), 4, 2)
        ctx.set_source_rgb(0.99, 0.51, 0.63)
        ctx.fill()
    ctx.restore()
    return not truncated and not error and not state.get('sending')


def draw_result(ctx, width, height, message):
    scale = min(height / 800, width / 400)
    ctx.save()
    ctx.translate((width - 368 * scale) / 2, height - 128 * scale)
    ctx.scale(scale, scale)
    rounded(ctx, 0, 0, 368, 80, 40)
    ctx.set_source_rgba(0.08, 0.10, 0.13, 0.96)
    ctx.fill()
    label = layout_text(ctx, message, 22, 320, True)
    label.set_alignment(Pango.Alignment.CENTER)
    paint_text(ctx, label, 24, 25)
    ctx.restore()


def draw_recording(ctx, mode="compact", phase=0, label="Transcribing...", status=""):
    """Draw the native 184 × 40 pill, shared with website animation exports.

    The Gamescope caller scales this by 2, producing the 368 × 80 indicator.
    Phase is elapsed time in seconds; nine bars follow the live sine waveform.
    ``status`` is an optional muted detail line (language in use, download).
    """
    rounded(ctx, 0.5, 0.5, 183, 39, 20)
    ctx.set_source_rgba(0.12, 0.13, 0.16, 0.78)
    ctx.fill_preserve()
    ctx.set_line_width(1)
    ctx.set_source_rgba(1, 1, 1, 0.17)
    ctx.stroke()
    if mode == "transcribing":
        ctx.set_source_rgb(0.96, 0.96, 0.97)
        layout = PangoCairo.create_layout(ctx)
        layout.set_font_description(Pango.FontDescription("Sans 12px"))
        layout.set_text(label or "Transcribing...", -1)
        layout.set_width(160 * Pango.SCALE)
        layout.set_ellipsize(Pango.EllipsizeMode.END)
        layout.set_alignment(Pango.Alignment.CENTER)
        _, text_height = layout.get_pixel_size()
        ctx.move_to(12, 7 if status else (40 - text_height) / 2)
        PangoCairo.show_layout(ctx, layout)
        if status:
            ctx.set_source_rgb(0.72, 0.77, 0.86)
            detail = PangoCairo.create_layout(ctx)
            detail.set_font_description(Pango.FontDescription("Sans 9px"))
            detail.set_text(status, -1)
            detail.set_width(160 * Pango.SCALE)
            detail.set_ellipsize(Pango.EllipsizeMode.END)
            detail.set_alignment(Pango.Alignment.CENTER)
            _, detail_height = detail.get_pixel_size()
            ctx.move_to(12, 34 - detail_height)
            PangoCairo.show_layout(ctx, detail)
    else:
        ctx.arc(22, 20, 4, 0, math.tau)
        ctx.set_source_rgb(0.98, 0.35, 0.45)
        ctx.fill()
        for i in range(9):
            height = 4 + 13 * (0.5 + 0.5 * math.sin(phase * 4.6 + i * 0.77))
            rounded(ctx, 68 + i * 7, 20 - height / 2, 4, height, 2)
            ctx.set_source_rgb(0.99, 0.51, 0.63)
            ctx.fill()
