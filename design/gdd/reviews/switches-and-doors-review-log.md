# Review Log — switches-and-doors

## Review — 2026-12-13 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: full（full が設定されているが、この環境にサブエージェントを起こす道具がないため、専門家の観点は同じセッション内でチェックリストとして当てた）
Scope signal: S（逆起こしの初回見直し）
Specialists: none spawned; game-designer / systems-designer / ux-designer / qa-lead の観点をセッション内で適用
Blocking items: 1 | Recommended: 2
Summary: スイッチ a b c・扉 A B C・しましまの扉 1 2 3 の規則と時刻 t の占有判定は明快。プレイヤーに返す一言が扉の種類を区別していない点が仕様と実装でずれている。
Prior verdict resolved: First review

### Findings
- BLOCKING: しましまの扉にぶつかっても「スイッチを踏んだかげが要る」と出る（逆の意味）。扉の種類別の一言を仕様に定める
- RECOMMENDED: 開閉音を「扉の開閉の変化」に合わせるか、占有の増減のままにするかを決める
- RECOMMENDED: 「スイッチ（床の丸）」の呼び名を画面と GDD で揃える

### Receipt
Reviewed-Content-Hash: design/gdd/switches-and-doors.md b7eb227fda91ffcc2375acf0a4e54ea19cce2e4c
Reviewed-Content-Hash: design/registry/entities.yaml 3e3def10436f59c992a89a5aeee1811815a2d1b0
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md df153b817e4b052995de63802a8c2a004eb58180
Reviewed-Content-Hash: design/gdd/loop-and-shadow.md 5e18a7a888628bba7ca01e2692b5ca5ed3ca3972
