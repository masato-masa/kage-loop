# Review Log — hints-and-answers

## Review — 2026-12-13 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: full（full が設定されているが、この環境にサブエージェントを起こす道具がないため、専門家の観点は同じセッション内でチェックリストとして当てた）
Scope signal: S（逆起こしの初回見直し）
Specialists: none spawned; game-designer / systems-designer / ux-designer / qa-lead の観点をセッション内で適用
Blocking items: 1 | Recommended: 2
Summary: ヒント 20 面／なし 15 面、表示条件（1 ループ目の 0 手目だけ）は実装どおり。こたえ表示が経路しか見せず、待つ手の時刻が伝わらない。
Prior verdict resolved: First review

### Findings
- BLOCKING: こたえが道筋だけで、待つ手・手番号が見えない（柱1・2 に反する）。見せ方を仕様化
- RECOMMENDED: 一度消えたヒントを読み返す手段を仕様に入れる
- RECOMMENDED: hintFrom（未使用）を使うかは要相談として残す

### Receipt
Reviewed-Content-Hash: design/gdd/hints-and-answers.md 3af8592e0b05d27e700996e7d3bde7888ef6acf7
Reviewed-Content-Hash: design/registry/entities.yaml 3e3def10436f59c992a89a5aeee1811815a2d1b0
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md df153b817e4b052995de63802a8c2a004eb58180
Reviewed-Content-Hash: design/gdd/onboarding.md e0ffa5ea01366b337df511712ee555349194023b
