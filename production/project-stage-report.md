# Project Stage Analysis

**Date**: 2026-12-13
**Stage**: Polish（設定値）／ 成果物から見た段階は Production
**Stage Confidence**: CONCERNS — ambiguous signals（設定の段階と、成果物が示す段階が食い違う。下の「Stage Classification Rationale」）
**Analysis Scope**: Full project（役割の絞り込みなし）
**Workflow tier**: `full`（`modes.rigor: full`）· automation `autonomous`

> この報告は `/adopt full` の直後、`/reverse-document` の前の状態を測ったもの。
> 同じ日のうちに GDD 一式を逆起こししたので、末尾の「Addendum」に、その後の状態を足した。

## Completeness Overview
- Design: 0%（0 本。`design/gdd/` が無い。規則の正本は `src/game/engine.ts` の冒頭コメント、柱は `docs/gamestudio-review.md`、決まりは CLAUDE.md にだけある）
- Code: 約 100%（公開中のゲーム。`src/` に TS/TSX 10 本・約 2,080 行＋CSS 2 本、面 35・ワールド 10。`npm test` 7/7 通過、2026-12-13 に確認）
- Architecture: 0%（ADR 0 本、architecture.md 無し、TR registry は空、control manifest 無し）
- Production: 0%（スプリント・マイルストーン・エピック・ストーリー無し。作業はコミットと CLAUDE.md で追っている）
- Tests: 規則とコンテンツの検証は厚い／画面は手動のみ（`src/__tests__/game.test.ts`: 規則 5 本、全面の par 証明 1 本、全面のこたえ再生 1 本。UI のテストと CI は無い。スクリーンショットの記録が `production/qa/evidence/before/` に 7 枚）

## Stage Classification Rationale
**Configured stage**: `Polish`（`project.yaml` の `project.stage`。`production/stage.txt` も `Polish`）
**Observed stage**: `Production`

`artifact-check.sh` の観察（49 手順中 25 は存在検査が無い NO_CHECK）:

| 段階 | 必須の成果物 | 状態 |
|---|---|---|
| Concept | game-concept.md / art-bible.md / systems-index.md | 3 つとも ABSENT（engine-setup だけ PRESENT） |
| Systems Design | gdd-cross-review-*.md | ABSENT |
| Technical Setup | architecture.md / adr-*.md / architecture-review / control-manifest / accessibility / interaction-patterns / tests.yml | すべて ABSENT |
| Pre-Production | ux / epics / stories / sprint | すべて ABSENT |
| Production | sprint | ABSENT（実装そのものは完了している） |
| Polish | playtest / security-audit | ABSENT |

段階表の上から見ると、コードの根（`src/`、Web）に 10 本以上のソースがあるので **Production**。
Polish と Release は `/gate-check` でしか入れない段階だが、Polish は `/gate-check` ではなく導入時（`/setup-engine` 相当）に書かれた値で、
Polish の必須成果物（playtest・security-audit）も無い。

**食い違い**: 設定は Polish、成果物は Production。設定が古いのではなく、**ゲームは公開済みで、CCGS の記録が後から入った**ため
（2026-11-08 に作って公開、2026-12-13 に CCGS 導入）。作業はこのリポジトリの外（コミット履歴・CLAUDE.md・公開ページ）で進んでいた。
実態に近いのは「Polish（公開後の磨き）」で、欠けているのは段階ではなく記録の方。

## Gaps Identified
workflow `full` なので、無い文書はすべて欠けとして挙げる。

1. **GDD が無い**（規則・スイッチと扉・ワープ・面の構成・ヒント・初見シート・画面）。
   問い: 先に作ってから記録しなかったもの、で合っているか → 自動モードでは「逆起こしする」を選んだ（決定ログ）。
2. **game-concept.md・game-pillars.md・systems-index.md が無い**。柱は `docs/gamestudio-review.md` にある（3 本）。
   問い: その 3 本を正式な柱として採るか → 逆起こしで取り込み、確定はオーナーに残した。
3. **ADR が 1 本も無い**。ソルバーによる par の証明、witness で上下限を挟む方式、Preact compat、保存キー、DOM 描画。
   問い: 技術判断はコミットメッセージと CLAUDE.md にしか無い、で合っているか。ADR にするか。
4. **スプリント計画が無い**。問い: 趣味のプロジェクトとして、作業は CLAUDE.md とコミットで追う方針か（それなら sprint は不要と明記する）。
5. **Polish の成果物（プレイテストの記録・security-audit）が無い**。問い: 公開前後に人に遊んでもらった記録はあるか。
6. **UX・アクセシビリティの記録が無い**。2026-12-13 の見直しで色覚対応（● ▲ ■）などは実装済みだが、要件として書かれていない。
7. **art bible が無い**。絵は既存素材のまま変えない方針。現状を写す記録で足りるか。
8. **UI と CI のテストが無い**。規則と全面の検証は `npm test` で厚い。

## Recommended Next Steps
1. `/reverse-document design src/...`（システムごと）で GDD・concept・pillars・systems-index を起こす → **同日に実施**（Addendum）
2. `/design-review` を各 GDD に、`/balance-check` を面の一覧に → **同日に実施**
3. オーナーが GDD の `INTENT UNKNOWN` を確かめる（柱の確定を含む）
4. `/reverse-document architecture src/game`・`src/ui` で ADR を起こす → `/architecture-review` → `/create-control-manifest`
5. `/gate-check polish`（常にオーナーの確認つき）で段階を正式にする
6. `/ux-design accessibility` と `/playtest-report`

## Role-Specific Recommendations

役割の絞り込みなし。

## Follow-Up Skills to Run

- `/reverse-document design src/game`（ほか）— GDD が無い（実施済み）
- `/design-review design/gdd/[system].md` — 各 GDD（実施済み）
- `/balance-check level-set` — 面の並び（実施済み）
- `/reverse-document architecture src/game` — ADR が無い
- `/architecture-review` → `/create-control-manifest`
- `/ux-design accessibility`、`/ux-review`
- `/playtest-report`、`/security-audit`
- `/gate-check polish`

## Appendix: File Counts by Directory

```
design/
  gdd/           0 files（この報告の時点。Addendum 参照）
  narrative/     0 files（フォルダ無し）
  levels/        0 files（フォルダ無し。面は src/game/levels.ts に 35 面）

src/             （コードの根。Web）
  game/          3 files（engine.ts 428 行・levels.ts 302 行・play.ts 74 行）＋ solutions.json
  ui/            4 files（Board.tsx 223・sound.ts 202・storage.ts 71・assets.ts 22）
  App.tsx        638 行（画面すべて: ホーム・設定・あそびかた・初見シート 2 枚・プレイ・クリア）
  main.tsx       （起動のみ）
  __tests__/     1 file（game.test.ts 107 行、7 テスト）
  core/ gameplay/ ai/ networking/  — 無い（Web の小さな構成。game/ が gameplay に当たる）

docs/
  architecture/  0 ADRs（tr-registry.yaml は空）

production/
  sprints/       0 plans
  milestones/    0 definitions
  qa/evidence/   7 枚（before/）

tests/           無い（テストは src/__tests__/）
prototypes/      無い
studio-tests/    CCGS 自体のテスト一式（ゲームのテストではない）
```

## Addendum（同日、/reverse-document・/design-review・/balance-check の後）

- Design: concept・pillars・systems-index と GDD 7 本ができた（すべて逆起こし。`INTENT UNKNOWN` が残る）。
  各 GDD の見直しは `design/gdd/reviews/`、面の並びのバランスは `design/balance/balance-check-level-set-2026-12-13.md`。
- 段階の見立ては変わらない（設定 Polish／成果物 Production、記録が後追い）。Concept・Systems Design の必須成果物のうち
  game-concept と systems-index は PRESENT になった。art bible・gdd-cross-review は無いまま。

*Generated by `/project-stage-detect`*
