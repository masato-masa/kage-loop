# Code Review: かげループ src/ 全体（2026-12-13）

- 実行: CCGS `/code-review src/`（lead-programmer、qa-lead・performance-analyst の目も入れて）。`automation: autonomous`（project.yaml）なので質問せず、判断はこの文書に残して進めた。
- 対象: `src/App.tsx` `src/main.tsx` `src/ui/{Board.tsx,storage.ts,sound.ts,assets.ts}` `src/game/{engine.ts,play.ts,levels.ts,solutions.json}` `src/styles.css` `src/a11y.css` `src/__tests__/game.test.ts`、あわせて `index.html` `vite.config.ts`。
- 読んだ入力（FOUND）: 上の全ファイル、CLAUDE.md・src/CLAUDE.md、`.claude/docs/coding-standards.md`、`.claude/skills/code-review/references/lens-engine.md`、`docs/engine-reference/web/VERSION.md`、`docs/gamestudio-review.md`、`production/qa/evidence/before/*.png`（6-1 の画面）。
- 走らせたもの: `bash .claude/hooks/yaml-helper.sh resolve_config --keys automation` → `autonomous`。`npm test` 7/7 通過（46 秒）。`npm run audit` 35 面すべて一致。`npm run build` 成功（JS 57.3KB / gzip 20.6KB、CSS 5.35KB gzip）。`npm audit` 0 件。
- 自前の検証スクリプト（リポジトリ外 `/tmp/klrev/`、src・scripts は触っていない）: `exploit.ts` `exploit71.ts`（下の R1 を実操作で再現）、`sizes.ts`（盤の大きさの計算）。
- 規則エンジン（engine.ts）と面は、ソルバーの検証が通っていることを確かめただけで、規則の変更は提案しない。

---

### Engine Specialist Findings: ISSUES FOUND（ただし fresh-context helper は未実施）
Phase 7 の「別の文脈の lead-programmer helper 1 体」は、このサブエージェントに Agent ツールが無いため起動できなかった。lens-engine.md の Code / UI / Primary の項目は、この文脈（＝コードを書いていない側だが、同じレビュー担当）で自分で当てた。下の指摘はすべて自分で入力を並べて確かめたもの（VERIFIED）か、実機が要るものは UNVERIFIED と書いた。

- Web 固有: ゲームループは無く（手番制）、毎フレームの DOM 処理は追従スクロールの rAF（App.tsx:355-366）だけ。delta 時間の問題は無い（イージングは 1 フレーム 30% だが、到達で止まり、手番ごとに作り直す）。
- 毎フレームのレイアウト: `@keyframes bob/hop` が `margin-top` をアニメーションしている（styles.css:125-126）→ R3。

### Testability: N/A — no story path given
ストーリー指定なし。参考として抜けを書く:
- `play.ts` の `backLoop` → `step` の組み合わせ（R1）にテストが無い。`step` が「t ≥ T なら動けない」ことを確かめるテストを足すべき。
- 「クリア → もういちど → よりよくクリア」で保存されるか（R2）は、保存判定が Game 内の ref にあるためテストできない。判定を純粋関数（例: `shouldSave(prevWon, won)`）にするか、`saveStar` の呼び出しを毎回の勝利で行う形にすればテストできる。
- storage の壊れた値（R11）にテストが無い。
- UI の確認は `production/qa/evidence/before/` に画面があるが、6-1 で影が上の段に立った状態・320×568 の 7-x/9-x は無い（R3・R4 の確認に要る）。

### ADR Compliance: NO ADRS FOUND
`docs/architecture/` は `tr-registry.yaml` だけ。src の先頭コメントとコミットに ADR 参照なし。

### Standards Compliance: 2/6 passing
- ✗ 公開 API の doc comment: `App`、`BoardView`、`Minimap`（`//` コメントのみ）、`viewOf`（interface にだけある）、`LINK_COLORS`、`sfx`/`startBgm`/`stopBgm`/`isMuted`/`setMuted`、storage の全関数、`newPlay`/`step`/`endLoop`/`undo`/`resetLoop`、`parse` に無い。
- ✗ 循環的複雑度 10 未満: `Game`（App.tsx:250-606）、`BoardView` のセルの map（Board.tsx:122-166）、`Home`。
- ✗ 1 関数 40 行以内: `Game` 約 356 行、`BoardView` 約 120 行、`Home` 約 90 行。
- ✓ 状態のシングルトン無し: 遊びの状態は `Play`（純粋な遷移関数）。sound.ts のモジュール変数は音の装置で、ゲーム状態ではない。
- ✗ 設定値をデータから: 面は levels.ts（データ）だが、星の条件（play.ts:74）、3 手待つの 140ms、スワイプ 24px、1 マス 38px などは直書き。趣味の規模なので優先度は低い。
- ✓ インターフェース: `Level`/`Board`/`Play`/`StepResult` で UI と規則が分かれている。

### Architecture: MINOR ISSUES
- 依存の向きは正しい: engine.ts（DOM なし）← play.ts（純粋）← UI。循環なし。
- **不変条件の置き場所**: 「1 ループは T 手まで」は `step` の自動確定（play.ts:45）でしか守られておらず、`backLoop`（play.ts:61-64）が t = T の状態を作れる → R1。不変条件は play.ts の中で `step` 自身が守るべき。
- 規則のヒント用コード（`hintFrom`、engine.ts 後半）と `occNow`/`onPlate`/`ghostPos`/`isAnyDoor`/`sfx.plateOn` はどこからも使われていない（死んだコード）。`ghostPos`（engine.ts:114）と `ghostAt`（play.ts）が同じもの。
- `Game` が入力・音・追従スクロール・保存・5 種のモーダルを全部持っている。

### SOLID: ISSUES FOUND
- SRP: `Game`（上記）。モーダル 5 つ（Settings/Help/InvIntro/WarpIntro/クリア）が同じ外枠を毎回書いている → 共通の `Modal`（role=dialog・Esc・フォーカス）にまとめれば R5 も一緒に直る。
- 他（OCP/LSP/ISP/DIP）は、この規模で問題になる箇所なし。

---

### Game-Specific Concerns（正しさ）

**R1【本物のバグ・S2】「前のループへ」で T+1 手目が打てて、par より少ないループでクリアできる** — `src/game/play.ts:28-45, 61-64`
- 入力: T 手ちょうど歩く（自動で確定 → ループ 2）→「前のループへ」→ `cur` が長さ T+1 で戻り、`のこり 0 手` → もう 1 手押すと `step` は t = T を拒まず動く。出口なら `won: true`。
- 実操作で再現（`/tmp/klrev/exploit71.ts`）: **7-1（par 3）が 1 ループでクリア、★3「さいしょうの回数！」**。全面チェック（`exploit.ts`）で 7-5（par 4 → 3）、7-6（par 4 → 1）も同様。4-1・6-1・8-4・9-4・10-4 は状態が多く未判定。
- 出口以外へ動いた場合も、長さ T+2 のかげが記録され、軌跡（`trailPoints`）に実際には歩かない 1 歩が描かれる。
- 直し方（規則は変えない。「1 ループ = T 手」をそのまま守る）: `step` の頭で `if (timeOf(p) >= b.T) return { kind: 'blocked', reason: 'time' }`（StepResult に `'time'` を足す）。UI は `'time'` で「のこり 0 手。かげにする か 1手もどす」と出す。テストを 1 本足す。

**R2【本物のバグ・S2】クリア後「もういちど」で取り直した、よりよい星が保存されない** — `src/App.tsx:268, 275-279, 389-394, 573`
- `savedRef.current` を false に戻すのはマウント時の effect だけ。「もういちど」（`setP(newPlay(b))`）では戻らないので、2 回目の勝利で `saveStar` も `onStars` も呼ばれない。ホームに戻って入り直せば保存される。
- 直し方: `useEffect(() => { if (!p.won) savedRef.current = false; }, [p.won]);` を足す（または「もういちど」の onClick で false に戻す）。

**R3【本物の見た目のバグ・S3】広い盤で、かげ・主人公の頭が盤の上端で切れる** — `src/styles.css:122-126`、`src/ui/Board.tsx:32`
- `bob`/`hop` は `margin-top: -3% / -10%`。％の margin は**包含ブロック（.board）の幅**に対する割合なので、6-1（盤 524px）では bob が約 16px（0.41 マス）、クリアの hop が約 52px（1.4 マス）になる。345px の盤の 1.5 倍。
- 立ち絵は高さ 150%・bottom 4% なので、セルの上へ 0.54 マスはみ出す。`viewOf` の余白は 0.4 マス（Board.tsx:32）なので、上の段では常に 0.14 マス、bob の頂点で約 0.55 マス切れる。6-1 はスイッチが上の段にあり、かげがそこに立つのが解き方そのもの。クリアの hop では下の段の主人公も約 0.5 マス切れる。
- 直し方: アニメーションを `.ent` の margin から `.sprite` の `transform: translateY(-x%)`（立ち絵自身に対する割合）へ移す（`.ent` は位置に transform を使っているので子へ）。上の余白を 0.6 マス程度に（`viewOf` の y0 側だけ。位置はすべて割合なので小数でよい）。レイアウトの再計算も毎フレーム起きなくなる（性能にも効く）。
- 確認: 計算で確かめた（スクリーンショットはまだ）。6-1 で影が上の段に立った画面を evidence に残すこと。

**R4【一部バグ・一部は設計の判断】6-1 の盤が枠からはみ出す（`viewOf` のマス目と幅の式）** — `src/styles.css:98, 181, 302, 305`
- 幅は `max(min(92vw, 496px, (100dvh - 400px) × 比), 表示マス数 × 38px)`。6-1 は表示 13.8 × 2.8 マス → 38px の下限が勝って **524px**、375 幅の舞台は 351px。盤の枠（角丸・縁取り・影）は `.board` 自身に付いているので、枠ごと右側が切れ、舞台は `overflow-x: hidden` で手では動かせない（追従とミニマップだけ）。1-3・2-1（372px）、3-2（410px）、4-x・8-3・8-4（448px）、10-2/3/4 も同じ形で、1-3・2-1 は 21px だけのはみ出しのために横スクロールになっている。
- 加えて `100dvh - 400px` は下の段の高さの見込みの数字で、タイムラインが 3 行のときは舞台より 13px ほど高くなる。320×568 では 38px の下限のせいで 7-x・9-x（表示 7.8 × 5.8）の盤が高さ約 220px、舞台は約 200px と見積もられ、`max-height: 100%` で縦だけ縮む（マスが正方形でなくなる）。見積もりなので実画面で確認が要る。
- 直し方（案）: `.stage { container-type: size; }` にして、幅を `min(100cqw, 100cqh × 比)` から決める（魔法の 400px が要らなくなり、縦つぶれも消える）。横に長い 1〜2 行の盤（表示の高さ ≤ 3）は下限を 24px 程度にして全体を見せる（6-1 は 375 幅で 13.8 × 24 = 331px に収まる。盤のマスはタップしないので小さくてよい）か、スクロールを残すなら枠（縁取り・角丸・影）を `.stage` 側に移して、中身だけが動くようにする。どちらにするかは見た目の判断なのでユーザーに。

**R5【本物のバグ・S3】キーボードがモーダルの下でも動く／ボタンの Space を横取りする** — `src/App.tsx:396-407`
- 遊び方・しましまの説明・ワープの説明を開いたまま矢印や Space を押すと、裏で主人公が動き、手を使う（Space は「待つ」）。
- Space をグローバルに preventDefault して「待つ」にしているので、フォーカスのあるボタンを Space で押せない（キーボードだけの人が「わかった」「つぎへ」を Space で押せない。ブラウザ差は UNVERIFIED）。
- Ctrl/Cmd 付き（Ctrl+D・Ctrl+S・Ctrl+A）も移動になり、ブラウザの操作を止める。CapsLock 中は WASD が効かない（`e.key` が大文字）。
- 直し方: モーダルが開いている間は無視、`e.ctrlKey || e.metaKey || e.altKey` は無視、`e.target` がボタンなら Space/Enter は無視、`e.key.toLowerCase()` で引く。クリア画面中の z/Backspace で undo 音だけ鳴るのも同じ所で止まる。

**R6【本物のバグ・S3】しましまの扉にぶつかったときの案内が逆** — `src/App.tsx:296`
- 理由が `'door'` なら一律「扉が閉まっている。スイッチを踏んだかげが要る。」。しましまの扉（1 2 3）はスイッチが**空いている**と開くので、正反対の案内になる。
- 直し方: ぶつかった先のマスの文字を見て、しましまなら「しましまの扉は、同じ色のスイッチが空くと開く。」に。あわせて `.toast` の `white-space: nowrap`（styles.css:131）は 320 幅でこの文（約 300px＋余白）がはみ出すので、折り返しを許す。

**R7【本物のバグ・S3】「3手待つ」がループの終わりをまたいで、次のループに 2 手入れてしまう** — `src/App.tsx:319-332`
- のこり 1 手で押すと、1 手目で確定し、残り 2 回の「待つ」が新しいループの頭に入る（それがそのまま次のかげになる）。面を離れても（‹）ループが続き、離れた後に足音が鳴る。
- 直し方: `move` が確定したかどうかを返し、確定したら止める。アンマウントで止める（mounted ref）。

**R8【UNVERIFIED・実機要】iOS で音が戻らないことがある／最初のタップで鳴らない** — `src/ui/sound.ts:22-31`、`src/App.tsx:609-622`
- `ac()` は `state === 'suspended'` のときだけ `resume()` する。iOS Safari は電話・別アプリの後に非標準の `'interrupted'` になることがあり、その場合は再読み込みまで無音のまま。→ `if (ctx.state !== 'running') void ctx.resume();`
- 最初の解錠を `pointerdown`（once）で取っているが、仕様上タッチの pointerdown は「利用者の操作」に数えない（pointerup/touchend が数える）。今は最初のボタン操作の効果音で解錠されるので大きな害はないが、`once` をやめて `state === 'running'` になるまで `pointerup`・`touchend`・`keydown` で試すほうが確実。裏に回ったとき `ctx.suspend()` すると電池にもよい。

**R9【UNVERIFIED・実機要】スワイプが取りこぼされうる** — `src/App.tsx:409-422, 458`
- `.stage` に `touch-action: none` が無く（祖先は `pan-x pan-y`）、`pointercancel` を扱わず、`setPointerCapture` もしない。ブラウザがパンと判断すると pointerup が来ない。舞台の外（タイムライン上など）で指を離しても取りこぼす。
- 直し方: `.stage { touch-action: none; }`、onPointerDown で `setPointerCapture`、`onPointerCancel` で `sw.current = null`。

**R10【本物・S3】横向きの切り欠きの下に操作が入る** — `src/styles.css:66, 175`
- `viewport-fit=cover`（index.html）なのに、safe-area は下しか見ていない。横向きの iPhone では左右 16px の余白しかなく、‹ ボタンや盤の左端が切り欠きにかかる。→ `padding-left/right: max(16px, env(safe-area-inset-left/right))`、上も `env(safe-area-inset-top)`。

**R11【本物・S3（壊れた保存でのみ）】保存の中身を検証していない** — `src/ui/storage.ts:9, 17`
- 保存が `"null"` などになっていると `JSON.parse` は通り、ホームの `Object.values(null)`（App.tsx:23）で落ちて真っ白、勝ったときも `all[id]`（storage.ts:17、try の外）で落ちる。GitHub Pages の `masato-masa.github.io` は全ゲームで同じ保存領域なので、他のページの不具合でも起こりうる。→ 読んだ値が普通のオブジェクトで、値が 1〜3 の整数のものだけ残す。

### Performance（performance-analyst）: 計測なし — 観察のみ
プロファイルの取得もフレーム予算の設定も無いので、速さの判定は NOT ASSESSED。分かっている数字はビルドの大きさだけ（上）。計測なしの観察:
- R3 の `margin-top` アニメーション: かげの数だけ、遊んでいる間ずっと毎フレームのレイアウト。`transform` に変えれば合成だけで済む。
- 追従スクロールの間、`scroll` のたびに `setVp` が新しいオブジェクトで呼ばれ（App.tsx:374-375）、1 手ごとに 10 回前後 `Game` 全体（全マス）が描き直される。値が変わらなければ set しない、または Minimap に自分で購読させる。
- `ghostMasks` は 1 手で 4〜5 回計算される（step・move・BoardView・Timeline）。T ≤ 17・かげ ≤ 4 なので実害なし。
- `.exit-img` の glow は filter を毎フレーム描き直す。body の `background-attachment: fixed`（styles.css:17）は iOS では効かず、Android では重くなりがち。

### a11y（マークアップ）
- モーダル 5 つに `role="dialog"`・`aria-modal`・`aria-labelledby` が無く、Esc で閉じず、開いたときにフォーカスが移らない（クリアしたことがスクリーンリーダーに伝わらない）。
- ループ数・のこり手数・トーストに `aria-live`/`role="status"` が無い。Timeline の `aria-label` は role の無い div なので読まれない。
- ホームの面ボタンは星が「★★★」と同じ文字で並び、取った数が伝わらない（`aria-label="1-1 かげに まかせる 星2"` など）。
- こたえの ‹ › に名前が無い。プレイ画面の音ボタンは名前が「音」だけで状態が分からない（`aria-pressed`）。
- `user-scalable=no` とジェスチャー止めは「全アプリ共通方針 2026-12-05」の意図的な選択なので、ここでは記録だけ。

### Positive Observations
- 規則（engine.ts）が DOM を持たない純粋な TS で、play.ts の遷移も純粋。ソルバー・witness・答えの再生テストで面が守られている。
- 盤の位置をすべて割合で置き、`viewOf` を WeakMap でキャッシュしている。ループの頭で key を変えて「戻る滑り」を出さない工夫、`useLayoutEffect` で追従のちらつきを消した対応がよい。
- 保存はすべて try/catch で「保存できなくても遊べる」。キーは `kage-loop:` で名前空間を切っている。
- 色に頼らない形の目印、44px の押しやすさ、reduced-motion 対応。
- 依存が少なく（preact のみ実行時）、gzip 20.6KB。

### Required Changes
1. R1 — `step` が t ≥ T を拒む（＋テスト）。play.ts:28-45
2. R2 — 「もういちど」の後も保存する。App.tsx:389-394
3. R3 — 立ち絵の上下アニメを transform に、上の余白を 0.6 マスに。styles.css:122-126、Board.tsx:32
4. R5 — キー入力をモーダル中・修飾キー・ボタンのフォーカスで無視。App.tsx:396-407
5. R6 — しましまの扉の案内を正しく。App.tsx:296
6. R7 — 「3手待つ」はループの終わりで止める。App.tsx:319-332

### Suggestions
- R4（盤の幅の式を container query に、横長の盤は全体表示か枠を舞台へ）— 見た目の判断が要る
- R8・R9（実機で確かめてから）、R10、R11
- 「1手もどす」を t = 0 でも使えるように（前のループへ戻して最後の 1 手を消す）。R1 と合わせると「1 手押しすぎてループが確定した」を自然に戻せる。
- `Game` の mount 時の `setP(newPlay(b))` effect（App.tsx:275-279）は key で作り直しているので不要（余分な描画 1 回）。
- トースト・shake の setTimeout をアンマウントで止める（App.tsx:284, 295）。「やり直す」で最後のかげの `born` 演出がもう一度出る（Board.tsx:210）。
- 死んだコードの削除（hintFrom ほか）、`ghostPos` と `ghostAt` の一本化、共通 `Modal`。
- 実行時に使っていない `react`/`react-dom` を dependencies から外す（型は `@types/*` で足りる。preact/compat の別名で解決している）— 外す前にビルドで確認。

### Verdict: CHANGES REQUIRED
（engine の fresh-context helper は Agent ツールが無く未実施。CHANGES REQUIRED が先に当たるので判定はこれ。helper を付けて再レビューするなら、R1〜R7 を直した後に。）

Next step（autonomous のため質問せず記録）: [A] R1〜R7 を直して `/code-review` を再実行、が推奨。
