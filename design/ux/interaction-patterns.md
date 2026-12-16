# かげループ — Interaction Pattern Library

> **Template**: Interaction Pattern Library
> **Status**: Draft — describes what is implemented (2026-12-13) plus recommendations marked **REC**
> **Author**: ux-designer (CCGS 1.3.0 adoption)
> **Platform Target**: Web, portrait phone first; Touch primary, Keyboard secondary, no gamepad
> **Constraint**: puzzle games keep the ニャンドク-based UI (stage-select cards, chunky 3D buttons, gold primary, night palette). Art and sound stay. Rules/levels do not change.
> **Accessibility tier**: Standard (`design/accessibility-requirements.md`)

## Catalog

| # | Pattern | Where | Status |
|---|---|---|---|
| P1 | Primary button (gold) | home はじめる, sheet とじる/わかった, clear つぎへ | implemented — **bug in clear sheet** |
| P2 | Secondary button (dark) | clear もういちど, settings rows | implemented |
| P3 | Round icon button 44px | ‹, 🔊, ?, ⚙ | implemented |
| P4 | Direction pad 3×2 | play | implemented |
| P5 | Action grid 3×2 | play (undo, reset, かげにする, back loop, restart, answer) | implemented — REC fixed slots |
| P6 | Emphasised action (かげ色) | かげにする | implemented — REC contrast |
| P7 | Stage card | home level grid | implemented |
| P8 | Collapsible section header | home world headings | implemented |
| P9 | Modal sheet | help, settings, intro sheets, clear | implemented — REC scroll + dialog semantics |
| P10 | Toggle switch | settings sound | implemented |
| P11 | Toast | blocked by door | implemented — REC role=status |
| P12 | Level hint | first moment of a level | implemented — REC in-flow |
| P13 | Status pills | ループ / のこり | implemented |
| P14 | Timeline | under board | implemented — REC labels/contrast |
| P15 | Minimap + edge fade | wide boards | implemented |
| P16 | Loop rewind feedback | end of loop | implemented — REC reduced motion |
| P17 | Answer stepper | こたえ | implemented |
| P18 | Coach mark (contextual tutorial) | 1-1 only | **REC new pattern** |
| — | Slider, dropdown, text input, tab bar, tooltip, progress bar | — | not used in this game (N/A) |

---

## P1 Primary button
- **When**: the one action that moves the player forward on a screen. One per screen/sheet.
- **When not**: destructive actions; secondary choices.
- **States**: default gold gradient `#ffc933→#ff9d00`, text `#2a1a00` (9.5:1); pressed translateY(3px) shadow shrink; disabled opacity .5.
- **A11y**: min-height 48px; text ≥ 15px.
- **Implementation note (bug)**: `.row button, .primary` sets `background:#2a2358`; `.primary` alone (0,1,0) loses to `.row button` (0,1,1) inside the clear sheet's `.row`, so つぎへ renders dark text on dark (1.19:1). **REC**: define the primary look as `.primary, .row .primary { … }` or move the shared base to `.row > button:not(.primary)`.

## P2 Secondary button
- Dark `#2a2358`, border `--line`, white bold text. min-height 48px.

## P3 Round icon button
- 44×44, circle, `aria-label` in Japanese. Header order since 2026-12-16: ‹ (back) | title | (spacer). Sound and help moved into the hint sheet.

## P4 Direction pad (removed 2026-12-16: swipe anywhere on the stage area, fires once the finger passes 22px, one step per touch)
- Inverted T: row 1 `3手待つ ▲ 待つ`, row 2 `◀ ▼ ▶`. 54px rows (46px under `max-height:640px`, 44px landscape).
- Swipe on the board (≥24px) = the same move. Keys ↑↓←→ / WASD, Space = wait.
- **REC**: DOM order should match the visual order (wait3, up, wait, left, down, right) so Tab order reads row by row.

## P5 Action grid (replaced 2026-12-16 by one row of five: もどす | 最初から | かげにする | 待つ | ヒント. もどす at time 0 takes back the last loop. See design/gdd/ui-screens.md)
- 3 columns. Row 1: `↶ 1手もどす | ↺ やり直す | かげにする`. Row 2: `⇠ 前のループへ | ⇤ 最初から | こたえをみる`.
- Currently row-2 buttons that do not apply are `visibility:hidden`, which leaves こたえをみる alone in the right corner on a fresh level.
- **REC (fixed slots)**: always render all six; use `disabled` (opacity .5) instead of `visibility:hidden`. Same slot = same action in every state (cognitive C4). こたえをみる keeps its gold outline as the visual "optional help" cue.
- Keys **REC**: E or Enter (when no button focused) = かげにする, R = やり直す, Q = 前のループへ, H or ? = help, Esc = close sheet.

## P6 Emphasised action (かげにする)
- Ghost-blue gradient with ghost icon, white text.
- **REC**: gradient `#4a73b8 → #3b5fa8` (white text 4.7–6.2:1; the current top `#5d8fd0` is 3.3:1). When the player is standing on a plate and has moves left in 1-1/1-2, pulse it once (coach mark P18).

## P7 Stage card (ニャンドク style — keep)
- 3 per row, id 20px gold, name 11px, three stars. Next level gold border + pulse. Locked = greyscale, disabled.
- **REC**: `word-break: keep-all; overflow-wrap: anywhere` on `.lv-name` so 320px doesn't break inside a word ("まかせ/る"); unlit star `#7d72b8` (3.7:1 on the card instead of 1.7:1).

## P8 Collapsible section header
- Full-width 44px button, ▾/▸, `aria-expanded`. Folded when complete or not yet reached.

## P9 Modal sheet
- Dim `#000b`, gold-bordered sheet, title 22px gold, one primary at the bottom. Tap outside = close (help/settings/intros); clear sheet has no outside-close.
- **REC**:
  - `.sheet { max-height: calc(100dvh - 32px); overflow-y: auto; overscroll-behavior: contain; }` and keep the close button visible (`position: sticky; bottom: 0` inside the sheet). Today the help sheet is cut off top and bottom at 320×568 and 844×390.
  - `role="dialog" aria-modal="true" aria-labelledby`, focus the primary on open, return focus on close, Esc closes.
  - While any sheet is open the game's global keydown handler must ignore keys (today arrows move the hero behind the help sheet).
  - Clear sheet: open ~600ms after `won` so the hero's cheer on the exit is seen (skip the delay under reduced motion is not needed — the delay itself is not motion).

## P10 Toggle switch
- `role="switch"`, `aria-checked`, 52×30 with an enlarged ::before hit area.

## P11 Toast
- Bottom of the stage, 1.5s, one at a time (newer replaces).
- **REC**: `role="status"`; position at the top of the stage on short screens so it never covers the exit row.

## P12 Level hint
- Shown only on loop 1, t = 0. Currently `position:absolute; bottom:-4px` inside `.stage-wrap` → overlaps the board on 1-1 (390), covers the exit on 1-1 and the whole bottom row on 8-1/6-1 at 320×568, and overlaps the board in landscape.
- **REC**: make it an in-flow block between `.stage-wrap` and `.timeline` (`flex:none`, max 2 lines, 13px, `--sub`), so the board shrinks instead of being covered. Keep the "disappears on first move" rule, but reserve its height for the first move only (no jump mid-play: let it collapse with a 200ms height transition, instant under reduced motion). Re-show via a small "ヒント" chip in the status row.

## P13 Status pills
- `ループ N / めやす P` and `のこり N 手`.
- **REC (wording)**: `ループ 1 ・ ★3は 2 回まで` reads as a goal; "N / P" reads as "N of a maximum P".

## P14 Timeline
- Row ⌛ = time used (gold) / now (white outline). One row per link colour: shape + door glyph(s) (plain ∩, striped ∩ for inverse); cell lights when a ghost (or the player, at now) is on that plate.
- **REC**:
  - Empty slot colour `#4a4278` → `#6a5fb0` (3.4:1 against the panel; today 1.4:1, slots are nearly invisible).
  - Door glyphs 9×12 px are too small to read; 12×16 px, and on the first level where both door kinds share a row show a one-line legend under the timeline: `光る＝ふつうの扉が あく ／ 暗い＝しましまの扉が あく`.
  - Give the timeline a real accessible name (`role="img"` + `aria-label`, or a visually hidden table) — `aria-label` on a plain div is not announced.

## P15 Minimap + edge fade
- Appears only when the board is wider than the stage. Keep, but see the board-fit REC in the review: most boards should fit instead.

## P16 Loop rewind feedback
- Conic ring 0.7s + pill "N 回目が かげに" 0.9s + new ghost "born" puff + `sfx.record`.
- **REC**: under reduced motion, keep the pill visible ≥ 1.2s with an opacity-only fade (the current global `animation-duration:1ms` deletes it).

## P17 Answer stepper
- こたえをみる toggles a gold dotted path for loop k, with ‹ › stepper bar.
- **REC**: mark wait steps on the path (small "×N" chip where the answer waits N turns) — the path alone hides timing, which is the whole puzzle.

## P18 Coach mark (new — 1-1 only, optional 1-2)
- Purpose: teach "your moves become a shadow" by doing, before reading.
- Sequence driven only by play state (no rule change):
  1. loop 1, t=0: hint chip "スイッチまで あるこう" + soft pulse on the plate.
  2. loop 1, standing on the plate: pulse かげにする, chip "ここで かげにする（のこりは まつ）".
  3. loop 2, t=0: chip "1 回目の あなたが かげになって、スイッチを ふむ" pointing at the ghost; then "扉が ひらいたら 出口へ".
- Dismissed for good after 1-1 is cleared (`seen` key `coach11`, same storage helper as `inv`/`warp`).

## Animation standards

| Event | Duration | Easing | Reduced motion |
|---|---|---|---|
| Move | 160ms | overshoot cubic | instant |
| Blocked shake | 280ms | — | none (toast still shows) |
| Plate press | 150ms | — | instant |
| Door open/close | 250ms | — | instant |
| Loop rewind ring | 700ms | ease | removed |
| Loop pill | 900ms | ease-out | **1.2s opacity only (REC)** |
| Sheet open | 300ms pop + 200ms fade | overshoot | fade only |
| Confetti | 2.4s | ease-in | removed |
| Next-level pulse / exit glow / ghost bob | loop | ease-in-out | stopped |

## Sound standards (existing WebAudio, `src/ui/sound.ts`)

| Event | Sound |
|---|---|
| Step | `step` |
| Blocked | `blocked` (+ shake, + toast if door) |
| Plate occupancy change | `doorOpen` / `doorClose` |
| End loop (auto or button) | `record` |
| Undo | `undo` |
| Win | `win` |
| Mute | header 🔊 and settings switch share one state |

Every sound has a visual counterpart (no audio-only information).

## Back / close behaviour (consistent across patterns)
- ‹ in play → home (no confirmation; progress within a level is not saved — acceptable for short puzzles).
- Sheets: tap outside or primary closes; **REC** Esc closes; clear sheet only via its buttons.
