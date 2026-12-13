# Review Log — ui-screens

## Review — 2026-12-13 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: full（full が設定されているが、この環境にサブエージェントを起こす道具がないため、専門家の観点は同じセッション内でチェックリストとして当てた）
Scope signal: S（逆起こしの初回見直し）
Specialists: none spawned; game-designer / systems-designer / ux-designer / qa-lead の観点をセッション内で適用
Blocking items: 2 | Recommended: 5
Summary: 画面構成・タイムライン・ミニマップ・HUD は実装どおりに書けている。一言の誤り、取り消せない操作の無確認、細い画面での切れが残る。
Prior verdict resolved: First review

### Findings
- BLOCKING: しましまの扉への一言が誤り（switches-and-doors と同じ）
- BLOCKING: 「最初から」が確認なしで面の進みを消す
- RECOMMENDED: めやす表記を「★3: n ループ以内」に
- RECOMMENDED: トーストが nowrap で 320px 幅だと切れる
- RECOMMENDED: 「テスト用」ラベルを本番画面から外す
- RECOMMENDED: 全面クリア時の演出がない
- RECOMMENDED: かげにする／前のループへ のキー割り当て

### Receipt
Reviewed-Content-Hash: design/gdd/ui-screens.md 09073dddea3f33f2db13b622c6c63b2f595c51ed
Reviewed-Content-Hash: design/registry/entities.yaml 3e3def10436f59c992a89a5aeee1811815a2d1b0
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md df153b817e4b052995de63802a8c2a004eb58180
Reviewed-Content-Hash: design/gdd/onboarding.md e0ffa5ea01366b337df511712ee555349194023b
Reviewed-Content-Hash: design/gdd/hints-and-answers.md 3af8592e0b05d27e700996e7d3bde7888ef6acf7
