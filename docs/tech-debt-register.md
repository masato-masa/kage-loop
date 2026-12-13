## Technical Debt Register
Last updated: 2026-12-13
Total items: 8 | Estimated total effort: 5×S + 3×M

`/tech-debt scan`（2026-12-13、lead-programmer。automation: autonomous のため質問せずに書いた）。
走査したもの: src/ のソース 12 本（`App.tsx` `main.tsx` `ui/Board.tsx` `ui/storage.ts` `ui/sound.ts` `ui/assets.ts` `game/engine.ts` `game/play.ts` `game/levels.ts` `__tests__/game.test.ts` `styles.css` `a11y.css`）と `game/solutions.json`。
TODO / FIXME / HACK / @deprecated: 0 件（12 本中）。500 行を超えるファイル: `App.tsx`（638 行）。50 行を超える関数: `Game`（約 356 行）、`BoardView`（約 120 行）、`Home`（約 90 行）。
バグそのもの（R1〜R11）は `production/reviews/code-review-2026-12-13.md` にあり、ここには載せない。

| ID | Category | Description | Files | Effort | Impact | Priority | Status | Added | Sprint |
|----|----------|-------------|-------|--------|--------|----------|--------|-------|--------|
| TD-001 | Architecture | `Game` が入力・音・追従スクロール・保存・モーダル 5 種を 1 関数（約 356 行）で持つ。ブラッシュアップで機能を足し続けた結果。キー入力・スワイプ・追従を hook に、モーダルを共通 `Modal` に分ける | src/App.tsx | M | Med | — | Open | 2026-12-13 | Backlog |
| TD-002 | Architecture | 「1 ループ = T 手」の不変条件が `step` の自動確定でしか守られず、`backLoop` が t = T を作れる（レビュー R1 の根）。不変条件を play.ts の `step` 自身に置く | src/game/play.ts | S | High | — | Open | 2026-12-13 | Backlog |
| TD-003 | Code Quality | 使われていないコード: `hintFrom`（と、それ専用の分岐）、`occNow`、`onPlate`、`ghostPos`（`ghostAt` と重複）、`isAnyDoor`、`sfx.plateOn`。ヒント機能をやめた名残 | src/game/engine.ts, src/game/play.ts, src/ui/sound.ts | S | Low | — | Open | 2026-12-13 | Backlog |
| TD-004 | Code Quality | 「逆の扉が付かないスイッチ = mono」の計算が engine.ts に 3 回、`nextMasks` と `nextWithPaths` がほぼ同じ探索の写し。ソルバー側の重複（規則は変えない整理） | src/game/engine.ts | M | Low | — | Open | 2026-12-13 | Backlog |
| TD-005 | Code Quality | CSS の後付け上書き: `.board` の width が 98・181・302・305 行で 4 回定義され、`100dvh - 400px` は下の段の高さの見込み値。ブラッシュアップを末尾に足して上書きした形。container query（`cqw/cqh`）にまとめる（レビュー R4） | src/styles.css | M | Med | — | Open | 2026-12-13 | Backlog |
| TD-006 | Test | UI 側の遷移（`backLoop` 後の `step`、クリア後の保存、3 手待つの境界）にテストが無い。`play.ts` の規則外の状態と保存判定を純粋関数にしてテストする | src/__tests__/game.test.ts, src/game/play.ts, src/App.tsx | S | High | — | Open | 2026-12-13 | Backlog |
| TD-007 | Documentation | 公開 API の doc comment 抜け（`App` `BoardView` `Minimap` `viewOf` `sfx` `startBgm` `stopBgm` `isMuted` `setMuted` storage 全関数 `newPlay` `step` `endLoop` `undo` `resetLoop` `parse`） | src/App.tsx, src/ui/*.ts*, src/game/play.ts, src/game/engine.ts | S | Low | — | Open | 2026-12-13 | Backlog |
| TD-008 | Dependency | `react` と `react-dom` が dependencies にあるが、実行時は vite.config.ts の別名で preact/compat に差し替わる（KL-PERF1）。型は `@types/react*` で足りるはず。外すならビルドとテストで確認 | package.json | S | Low | — | Open | 2026-12-13 | Backlog |
