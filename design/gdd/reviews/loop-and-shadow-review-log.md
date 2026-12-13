# Review Log — loop-and-shadow

## Review — 2026-12-13 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: full（full が設定されているが、この環境にサブエージェントを起こす道具がないため、専門家の観点は同じセッション内でチェックリストとして当てた）
Scope signal: S（逆起こしの初回見直し）
Specialists: none spawned; game-designer / systems-designer / ux-designer / qa-lead の観点をセッション内で適用
Blocking items: 1 | Recommended: 3
Summary: ループ・かげ・手数の規則は engine.ts とテストに忠実に書けている。ただし play.ts の「自動でかげになった直後に『前のループへ』」で T+1 手目が打てる抜け道（7-1 を 1 ループ ★3、7-6 を 1 ループ）が仕様に定まっていない。
Prior verdict resolved: First review

### Findings
- BLOCKING: T+1 手目の抜け道をどう扱うか未決（核の規則＝要相談。GDD には現状の挙動と未決を明記済み）
- RECOMMENDED: engine.ts 冒頭の「ここでおわる」とUIの「かげにする」の用語を GDD 上で一本化
- RECOMMENDED: 待つ手（・）がかげの再生でどう見えるかの受け入れ基準を追加
- RECOMMENDED: ゲーム側の色（かげの色分け）の上限を Tuning Knobs に明記

### Receipt
Reviewed-Content-Hash: design/gdd/loop-and-shadow.md 5e18a7a888628bba7ca01e2692b5ca5ed3ca3972
Reviewed-Content-Hash: design/registry/entities.yaml 3e3def10436f59c992a89a5aeee1811815a2d1b0
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md df153b817e4b052995de63802a8c2a004eb58180
Reviewed-Content-Hash: design/gdd/switches-and-doors.md b7eb227fda91ffcc2375acf0a4e54ea19cce2e4c
