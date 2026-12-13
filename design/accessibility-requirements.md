# かげループ — Accessibility Requirements

> **Status**: Committed (autonomous run, 2026-12-13 — logged decision, see below)
> **Author**: accessibility-specialist (CCGS 1.3.0 adoption)
> **Platform Target**: Web (GitHub Pages), portrait phone first. Touch (tap / swipe) primary, keyboard secondary. No gamepad.
> **Reference sizes**: 390×844 (base), 320×568 (minimum, must not break), landscape 844×390 (supported, secondary)
> **Compliance target**: WCAG 2.1 AA, scoped to the items below

## 1. Tier

**Committed tier: Standard.**

| Tier | Meaning here | Chosen |
|---|---|---|
| Basic | No colour-only information, readable text, tap targets | — (already met in most places) |
| **Standard** | Basic + contrast ratios specified and met, keyboard-complete, focus order defined, reduced-motion honoured without information loss, dialogs behave as dialogs | **yes** |
| Comprehensive | Standard + screen-reader announcements for all key state changes, a text alternative of the board | not committed (partial items listed as ADVISORY) |

Decision log (automation = autonomous, no question asked): the game is a hobby web puzzle with no dialogue/audio-critical content.
Standard is the highest tier the current DOM/CSS architecture can meet without redesigning the board renderer.
A full screen-reader board description is a Comprehensive item and is recorded as a recommendation only.

### Accepted deviation (project policy beats the generic standard)

- **SC 1.4.4 Resize Text / pinch zoom**: `index.html` sets `maximum-scale=1, user-scalable=no`.
  `.claude/docs/technical-preferences.md` states "ピンチ拡大は禁止（全アプリ共通方針）". This is a WCAG AA failure that the
  owner's cross-app policy accepts. Mitigation required instead: no text below 12px in play (see 2.1), and the help sheet must
  scroll so nothing is cut off at 320×568.

## 2. Requirements

### 2.1 Visual

| ID | Requirement | Measure |
|---|---|---|
| V1 | Body/UI text contrast ≥ 4.5:1 against its actual background (SC 1.4.3) | includes button labels in every state except `disabled` |
| V2 | Non-text information (star states, timeline slots, link marks, door state) ≥ 3:1 against neighbours (SC 1.4.11) | timeline empty slot vs panel, unlit star vs card |
| V3 | Never colour alone (SC 1.4.1): every link colour pairs with a shape ● ▲ ■; inverse doors also carry stripes | already true on board, timeline, intro sheets |
| V4 | Minimum text size in play: 12px; 11px allowed only for secondary labels on the home cards | `.lv-name` 11px is the floor |
| V5 | Text must never sit on top of gameplay-critical tiles (exit, doors, plates, hero) at 390×844, 320×568 and 844×390 | hint / toast placement |
| V6 | All modal sheets fit the viewport or scroll; title and close action always reachable at 320×568 and 844×390 (SC 1.4.10 Reflow) | `.sheet` max-height + overflow |

### 2.2 Motion

| ID | Requirement |
|---|---|
| M1 | `prefers-reduced-motion: reduce` removes looping/scale/rotate motion (already in `src/a11y.css`) |
| M2 | **No information may be lost under reduced motion.** Anything that carries meaning (the "N 回目が かげに" pill, the win moment) must still be shown, as a static fade ≥ 1s, not shortened to 1ms |
| M3 | No flashing above 3 per second (SC 2.3.1). Current effects comply |

### 2.3 Input / motor

| ID | Requirement |
|---|---|
| I1 | Every tappable control ≥ 44×44 CSS px at 390×844; ≥ 40px allowed only in the short-screen media query (`max-height: 640px`) and only for the secondary action row |
| I2 | Every action reachable by keyboard (SC 2.1.1): move ↑↓←→/WASD, wait Space, undo Z/Backspace, **end loop (かげにする)**, reset loop, back one loop, restart, answer, help |
| I3 | Global game keys are inactive while any modal is open; Esc closes the top modal |
| I4 | Space on a focused button activates the button (the global Space = wait mapping must not swallow it) |
| I5 | No timed input. Swipe has a tap alternative (the pad). No multi-touch |
| I6 | Focus order follows visual order (SC 2.4.3); focus is always visible (SC 2.4.7) |

### 2.4 Cognitive

| ID | Requirement |
|---|---|
| C1 | The core idea ("this loop's moves become a shadow next loop") is taught by doing, in 1-1, before the player has to read the help sheet |
| C2 | Rules reference (help ?) reachable from every play screen, and lists keyboard keys |
| C3 | New mechanics get a one-time intro sheet (inverse door, warp) — already implemented; replayable from help |
| C4 | Consistent placement: the same action is in the same grid slot in every state (no buttons appearing/disappearing and reflowing) |

### 2.5 Assistive technology (Standard subset)

| ID | Requirement |
|---|---|
| A1 | Modals: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` the sheet title, focus moved into the sheet on open and back on close |
| A2 | Toasts and the loop-change pill are announced (`role="status"` / polite live region) |
| A3 | Icon-only buttons have Japanese `aria-label`s (already true for ‹ 🔊 ? ⚙ and the pad) |
| A4 | (ADVISORY, Comprehensive) a visually hidden summary of the board state for screen readers |

## 3. Test matrix

Run with `node /home/claude/shots/shot.mjs dist <out> <spec.json>`; specs used in the 2026-12-13 audit are in
`production/qa/evidence/ux-review-2026-12-13/ux1.json` and `ux2.json`.

| Size | Screens |
|---|---|
| 390×844 | home, settings, 1-1 (start / on plate / rewind / loop 2 / blocked / answer / clear), 2-1, 3-1 + intro, 4-1, 5-1, 6-1, 7-1, 8-1, 9-1, 10-1, 10-4 + intro, help |
| 320×568 | home, 1-1, 1-1 clear, help, 3-1, 6-1, 8-1, 2-1 |
| 844×390 | home, 1-1, 1-1 clear, help, 6-1, 8-4 |
