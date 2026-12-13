# Adoption Plan

> **Generated**: 2026-12-13
> **Project phase**: Polish（`project.yaml` の `project.stage`。`production/stage.txt` も Polish で一致）
> **Engine**: Web — Vite 8.3.6 / TypeScript / Preact 10（preact/compat）、DOM + CSS
> **Template version**: v1.0+（CCGS 1.3.0、2026-12-13 導入）
> **Audit mode**: `full` · workflow `full`（`modes.rigor: full` から）· automation `autonomous`（判断は `production/session-logs/decision-log.md`）

Work through these steps in order. Check off each item as you complete it.
Re-run `/adopt` anytime to check remaining gaps.

**前提（このゲームの決まり）**: CLAUDE.md の「このゲームの決まり」が CCGS の一般論より優先。
規則（`src/game/engine.ts`）・面（`levels.ts`）・par・星の条件・こたえ（`solutions.json`）・保存キーは、
この計画のどの手順でも変えない。下の手順はすべて「記録を足す」ものに限る。

---

## Adoption Audit Summary

```
Phase detected: Polish（設定値。成果物から見た段階は Production。詳細は production/project-stage-report.md）
Engine: configured（project.yaml の engine.*、docs/engine-reference/web/VERSION.md あり）
GDDs audited: 0（design/gdd/ が無い）
ADRs audited: 0（docs/architecture/adr-*.md が無い）
Stories audited: 0（production/epics/ が無い）

Gap counts:
  BLOCKING: 0 — いま動いているスキルが黙って間違える箇所は無い
  HIGH:     4 — GDD・systems-index が無い / ADR が無い / control manifest が無い / Polish に入る gate-check が走っていない
  MEDIUM:   7 — TR registry が空、sprint-status 無し、traceability 無し、性能予算が一部未設定、
               UX・アクセシビリティの記録無し、CI のテスト定義無し、Polish 段の成果物（playtest・security）無し
  LOW:      4 — データ駆動の規約と levels.ts の食い違い、Forbidden/Allowed が空、art bible 無し、
               既存の見直し記録（docs/gamestudio-review.md）が CCGS の書式でない

Estimated remediation: blocking 0。HIGH 4 件 ≈ 2〜3 セッション（うち GDD 一式はこの回に作成済み）
```

**Gap Preview**

- BLOCKING: なし
- HIGH: 4, MEDIUM: 7, LOW: 4

前回の計画: なし（`docs/adoption-plan-*.md` はこれが最初）。

### Phase 1 の観察（何があるか）

| 項目 | 結果 |
|---|---|
| `project.stage` / `stage.txt` | 両方 `Polish`。値は一致（v1.0 からの移行は不要。`project.yaml` がある） |
| `design/gdd/game-concept.md` | 無い |
| `design/gdd/systems-index.md` | 無い |
| GDD の数 | 0 |
| ADR の数 | 0 |
| ストーリーの数 | 0 |
| エンジン設定 | `project.yaml` に name/version/language/rendering/physics あり |
| `docs/engine-reference/web/VERSION.md` | あり |
| 標準外の設計記録 | `docs/gamestudio-review.md`（柱・問題点・決定・バランス所見。GDD/ADR の見出しは無い）、CLAUDE.md「このゲームの決まり」、`src/game/engine.ts` 冒頭コメント（規則の正本） |
| コード | `src/` に TS/TSX 10 本（engine・levels・play・App・Board・assets・sound・storage・main・テスト 1 本）＋CSS 2 本＋`solutions.json` |

標準外の記録は移さない（決定ログ参照）。中身は `/reverse-document` で GDD に取り込む。

### Phase 2 の観察（書式）

- **2a GDD**: 対象なし（0 本）。
- **2b ADR**: 対象なし（0 本）。
- **2c systems-index**: 無い。
- **2d ストーリー**: 対象なし。
- **2e 基盤**:

| Artifact | Path | 結果 |
|---|---|---|
| TR registry | `docs/architecture/tr-registry.yaml` | あるが `requirements: []`（空） |
| Control manifest | `docs/architecture/control-manifest.md` | 無い |
| Manifest version stamp | — | manifest が無いので該当なし |
| Sprint status | `production/sprint-status.yaml` | 無い |
| Stage file | `project.yaml` の `project.stage` | あり（Polish） |
| Engine reference | `docs/engine-reference/web/VERSION.md` | あり |
| Architecture traceability | `docs/architecture/requirements-traceability.md` | 無い |

- **2f 設定**: engine.* あり（OK）。naming.* あり（OK）。performance.* は `project.yaml` に無く、
  `technical-preferences.md` は Target Framerate 60fps のみ（Frame Budget・Draw Calls・Memory は `[TO BE CONFIGURED]`）→ 一部未設定。
  Forbidden Patterns・Allowed Libraries は空（初期状態として想定どおり）。
- **2g v1.0 移行**: 不要（`project.yaml` がある。stage.txt は値が一致するミラー）。

---

## Step 1: Fix Blocking Gaps

なし。いまの状態で、CCGS のスキルが黙って間違った結果を出す箇所は見つからなかった。

---

## Step 2: Fix High-Priority Gaps

### 2-1. 設計の記録（GDD・systems-index・concept・pillars）が無い
**問題**: 規則・面・画面の設計がコードとコメントの中にしか無く、`/design-review`・`/balance-check`・`/create-stories` の入力が無い。
**直し方**: `/reverse-document design src`（システムごとに）→ `/design-review` → `/balance-check`。
**この回の状況**: 2026-12-13 に実施済み。`design/gdd/` に concept・pillars・systems-index と 7 本の GDD、
`design/gdd/reviews/` に見直しの記録、`design/balance/` にバランスの記録を置いた。
**Time**: 1 session（実施済み）
- [x] design/gdd/game-concept.md
- [x] design/gdd/game-pillars.md
- [x] design/gdd/systems-index.md
- [x] システム GDD 7 本（loop-and-shadow / switches-and-doors / warp / level-progression / hints-and-answers / onboarding / ui-screens）
- [ ] 作者（オーナー）が各 GDD の `INTENT UNKNOWN` を確かめ、意図として採るものを決める

### 2-2. ADR が無い（workflow `full` ではすべての技術判断が ADR の対象）
**問題**: 「ソルバーで par を証明する」「重い面は witness で上下限を挟む」「React → preact/compat」「盤を DOM で描く」
「保存は localStorage・キー v1」など、決まっている技術判断が記録されていない。
**直し方**: `/reverse-document architecture src/game`（ソルバーと検証）、`/reverse-document architecture src/ui`（描画・保存）。
新しい判断なら `/architecture-decision`。
**Time**: 1 session
- [ ] ADR: 面の検証（ソルバー・prune・witness による上下限）
- [ ] ADR: 保存（localStorage、`kage-loop:stars:v1` ほか 3 キー、`kage-mute`）
- [ ] ADR: 描画（DOM＋CSS、`viewOf` で外周を切る、Preact compat）

### 2-3. Control manifest が無い
**問題**: ストーリーごとの層の決まり（`src/game` は DOM を import しない、など）が CCGS の形で無い。
**直し方**: ADR を書いた後で `/create-control-manifest`。
**Time**: 30 min
- [ ] docs/architecture/control-manifest.md

### 2-4. Polish に入る gate-check が走っていない
**問題**: `project.stage: Polish` は導入時に書かれた値で、`/gate-check` の判定を経ていない。
**直し方**: `/gate-check polish`（gate-check は automation 設定によらず常に collaborative。オーナーの確認が要る）。
**Time**: 5〜30 min
- [ ] /gate-check polish の結果を受ける

---

## Step 3: Bootstrap Infrastructure

### 3a. Register existing requirements (creates tr-registry.yaml)
Run `/architecture-review` — even if ADRs already exist, this run bootstraps
the TR registry from your existing GDDs and ADRs.
（ファイルはあるが空。GDD ができたので、ADR を書いた後に走らせると埋まる）
**Time**: 1 session (review can be long for large codebases)
- [ ] tr-registry.yaml created（中身が入った状態）

### 3b. Create control manifest
Run `/create-control-manifest`
**Time**: 30 min
- [ ] docs/architecture/control-manifest.md created

### 3c. Create sprint tracking file
Run `/sprint-plan update`
**Time**: 5 min (if sprint plan already exists as markdown)
（スプリント計画そのものが無い。趣味のプロジェクトなので、使うなら `/sprint-plan new` から）
- [ ] production/sprint-status.yaml created

### 3d. Set authoritative project stage
Run `/gate-check polish` (the gate into the phase the project is in)
**Time**: 5 min
- [ ] `project.stage` in `project.yaml` written (legacy `production/stage.txt` also updated)

---

## Step 4: Medium-Priority Gaps

### 4-1. TR registry が空
`/architecture-review` で埋まる（3a）。
- [ ] 3a と同時

### 4-2. Sprint status が無い
3c と同じ。趣味の規模なら、作業の記録は今の運用（コミット・CLAUDE.md）で足りる可能性が高い。使うかはオーナーが決める。
- [ ] 使うか決める

### 4-3. 要件の追跡表が無い
`docs/architecture/requirements-traceability.md`。`/architecture-review` の後。
**Time**: 30 min
- [ ] requirements-traceability.md

### 4-4. 性能予算が一部未設定
60fps だけ決まっている。Frame Budget・Draw Calls・Memory は Web（DOM）では意味が薄いので、
「JS gzip の上限」「初回表示までの時間」など Web 向けの予算に置き換えるのがよい。
**直し方**: `/project-settings performance.*`（project.yaml の構造を変えるので schema_changes ＝ 常に確認が要る）
- [ ] 予算を決める

### 4-5. UX・アクセシビリティの記録が無い
`design/ux/*.md`・`design/ux/interaction-patterns.md`・`design/accessibility-requirements.md`。
画面の設計は今回 `design/gdd/ui-screens.md` と `onboarding.md` に書いたので、`/ux-design` はそれを入力にできる。
**直し方**: `/ux-design accessibility`、`/ux-design`（ホーム・プレイ・クリア）、その後 `/ux-review`。
**Time**: 1 session
- [ ] accessibility-requirements.md
- [ ] interaction-patterns.md

### 4-6. CI のテスト定義が無い
`.github/workflows/tests.yml`。`npm test` は手元で全面の par とこたえの再生を検証している。
**直し方**: `/test-setup`（CI に載せるかはオーナー判断。公開は gh-pages の手動 deploy）
- [ ] 決める

### 4-7. Polish 段の成果物が無い
`production/qa/playtests/*.md`（`/playtest-report`）、`production/security/security-audit-*.md`（`/security-audit`）。
静的サイトで通信・アカウントが無いので security は短く済むはず。
- [ ] playtest の記録（オーナー自身のプレイでもよい）
- [ ] security-audit

---

## Step 5: Optional Improvements

### 5-1. `src/CLAUDE.md` の「値はデータ駆動（外部の設定ファイル）」と現状の食い違い
面・par・T・ヒント文は `src/game/levels.ts`（コード）にある。テストとソルバー検証がこの形に依っているので、
**動かさずに「このプロジェクトでは levels.ts がデータ」と明記する**のがよい（ADR 1 本で足りる）。
- [ ] ADR か CLAUDE.md の一行で明記

### 5-2. Forbidden Patterns / Allowed Libraries が空
既に守っている決まり（`src/game` は React・DOM を import しない）を Forbidden に書くと、レビューで拾える。
- [ ] technical-preferences.md に追記

### 5-3. Art bible が無い
絵は ChatGPT 製の既存素材、色は `LINK_COLORS`。「既存の絵と音は変えない」方針なので、現状を写す短い art bible で足りる。
- [ ] `/art-bible`（現状の記録として）

### 5-4. 既存の見直し記録の書式
`docs/gamestudio-review.md` の柱は `design/gdd/game-pillars.md` に取り込んだ。元の記録は履歴としてそのまま残す。
- [x] 取り込み済み

---

## What to Expect from Existing Stories

ストーリーはまだ無い。Existing stories continue to work with all template skills. New format checks
(TR-ID validation, manifest version staleness) auto-pass when the fields are
absent — so nothing breaks. They won't benefit from staleness tracking until
regenerated. Do not regenerate stories that are in progress or done.

---

## Review Mode

Review mode resolves to `full` — from `modes.rigor`, unless something pins it.
（`modes.review_mode` は書いていない。変えたいときは `modes.rigor` を変えるか、
`/project-settings --local modes.review_mode=<full|lean|solo>` で手元だけ上書きする）

注意: この環境では `/design-review` の full が求める専門家の subagent を起動できなかった（Agent ツールが無い）。
今回の見直しは各専門家の観点を 1 つのセッションで当てたもので、記録上は `lean` 相当として残した。

---

## Re-run

Run `/adopt` again after completing Step 3 to verify all blocking and high gaps
are resolved. The new run will reflect the current state of the project.

---

## First Action (Phase 7)

BLOCKING は無く、HIGH の先頭は「GDD が無い」。自動モードなので確認せずに `/reverse-document` を実行した
（決定ログ 2026-12-13 adopt / Phase 7）。

> **Adoption plan saved to `docs/adoption-plan-2026-12-13.md`.** Re-run `/adopt` at any time to re-check remaining gaps as you complete them.
