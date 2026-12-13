# Security Audit Report

**Date**: 2026-12-13
**Scope**: full（軽め。呼び出し側の指定でファイル名に scope を付けていない）
**Engine**: Web — Vite 8.3.6 / TypeScript / Preact 10.29.8（preact/compat）
**Audited by**: this session（lead-programmer）— security-engineer not spawned: このサブエージェントに Agent ツールが無い
**Files scanned**: ソース 12 本（src/ の .ts/.tsx/.css）、設定・配布 6 本（index.html、vite.config.ts、package.json、public/manifest.webmanifest、scripts/deploy-pages.mjs、dist/index.html）

判断の記録（automation: autonomous のため質問せず進めた）:
- `platform.multiplayer` / `platform.online` は project.yaml に**無い（unset）**。Phase 1 の答えは「single-player」とした。根拠は呼び出し側の指示（「GitHub Pages の静的なゲーム、保存は localStorage だけ」）と、コード上にネットワーク API が 1 つも無いこと（`fetch` `WebSocket` `XMLHttpRequest` `sendBeacon` `postMessage` 0 件）。次回のために `/project-settings platform.multiplayer=false platform.online=false` で記録しておくこと。
- `workflow: full`（rigor: full）なので、この報告は Polish → Release ゲームの必須項目。

---

## Executive Summary

| Severity | Count | Must Fix Before Release |
|----------|-------|------------------------|
| CRITICAL | 0 | Yes — all |
| HIGH | 2 | Yes — all |
| MEDIUM | 1 | Recommended |
| LOW | 3 | Optional |

**Release recommendation**: **FIX BEFORE SHIPPING**（HIGH 2 件が Open。どちらも「進行を飛ばせる」ことによる機械的な HIGH で、金銭・ランキング・他人のデータは関わらない。ユーザーが Accepted Risk にすれば外れる — 下の「Accepted Risk」参照）

カテゴリごとの結果:
- Category 1（Save / serialization）: **NOT ASSESSED — Category 1 has no sourced pattern set for Web**（Phase 3 の表は Godot/Unity/Unreal だけ）。保存コード（`src/ui/storage.ts`）は他カテゴリのために読んだので、見つけたことは下に載せるが、このカテゴリは「確認済み」ではない。
- Category 2（Network / multiplayer）: 対象外 — 上の判断のとおり single-player。ネットワーク API の検索は 0 件。
- Category 3（Input）: **NOT ASSESSED — Category 3 has no sourced pattern set for Web**。URL の `?lv` `?all` `?mute` とキー・ポインタ入力は読んだ（下の SEC-001）。
- Category 4（Data exposure）: 実施。秘密情報の検索（`api_key` `secret` `password` `token` `private_key` `sk_live` `BEGIN PRIVATE KEY`）0 件。`console.*` 0 件。dist にソースマップ 0 件。
- Category 5（Cheat / anti-tamper）: 実施（判断）。
- Category 6（Dependency）: 実施。`npm audit` 0 件（本番・開発とも）。

---

## CRITICAL Findings

なし。

---

## HIGH Findings

### SEC-001: 公開版で `?all` が全面を開く（デバッグ用の口が本番に残っている）
**Category**: Cheat / Input
**File**: `src/App.tsx` line 13-15（`UNLOCK_ALL = QS.has('all')`）、line 623-626（`?lv`）
**Description**: 確認用の URL パラメータがビルドにそのまま入っている。`?all` で全ワールドが開き、`?lv=10-4` でロック中の面から始められ、そこでクリアすると星が保存されて次の面も開く。
**Attack scenario**: URL に `?all` を付けるだけで進行を飛ばせる。単独プレイ・無料・ランキング無しなので、影響は本人の遊びだけ。
**Remediation**: 残すと決めるなら Accepted Risk にする（CLAUDE.md に「確認用 URL」として書かれている意図的な機能）。外すなら `import.meta.env.DEV` の時だけ読む。
**Effort**: Low
**Status**: Open

### SEC-002: localStorage の星を書き換えると進行を飛ばせる
**Category**: Save / Cheat
**File**: `src/ui/storage.ts` line 6-13、`src/App.tsx` line 87
**Description**: 面の解放は `kage-loop:stars:v1` の中身だけで決まり、署名もチェックも無い。
**Attack scenario**: 開発者ツールで `{"10-4":3, ...}` を書けば全面解放・全星。
**Remediation**: サーバーが無いので本当の防止は無理。ハッシュを付けても難読化にしかならない。単独プレイの無料ゲームとしては Accepted Risk が妥当（判断はユーザー）。
**Effort**: Low（受け入れ）／ Medium（難読化）
**Status**: Open

---

## MEDIUM Findings

### SEC-003: 保存の中身を検証せずに使うので、壊れた値で起動できなくなる
**Category**: Save / Input validation
**File**: `src/ui/storage.ts` line 9, 17、`src/App.tsx` line 23
**Description**: `JSON.parse` の結果をそのまま `Stars` として使う。`"null"` なら `Object.values(null)` でホームが落ち、真っ白になる。`saveStar` の `all[id]` は try の外なので、勝った瞬間にも落ちる。値が文字列なら星の合計が文字列連結になる。
**Attack scenario**: 悪意より事故。`masato-masa.github.io` は全ゲームで同じオリジン（同じ localStorage）なので、他のページの不具合や手での書き換えでも起こる。回復は保存の削除しか無く、設定の「きろくをけす」はホーム（落ちている画面）にある。
**Remediation**: 読んだ値が普通のオブジェクトで、各値が 1〜3 の整数のものだけ残す。だめなら `{}`。
**Effort**: Low
**Status**: Open

---

## LOW Findings

### SEC-004: 同じオリジンの他のページから保存を読める・書ける
**Category**: Data exposure
**File**: `src/ui/storage.ts`、`src/ui/sound.ts` line 5, 16（`kage-mute` は `kage-loop:` の名前空間の外）
**Description**: GitHub Pages のユーザーサイトはリポジトリごとにパスが違うだけで同じオリジン。どのゲームのページの不具合（XSS など）からも、このゲームの保存に届く。保存しているのは星・最後の面・見た説明・ミュートだけで、個人情報や秘密は無い。
**Remediation**: 防御の層として、キーを `kage-loop:` にそろえる（`kage-mute` → `kage-loop:mute:v1`。移行は旧キーも読む）。独自ドメインにすれば分離できるが、この規模では不要。
**Effort**: Low
**Status**: Open

### SEC-005: Content-Security-Policy が無い
**Category**: Data exposure（hardening）
**File**: `index.html`
**Description**: GitHub Pages はヘッダーを付けられないが、`<meta http-equiv="Content-Security-Policy">` なら置ける。今は外部スクリプトも `innerHTML`/`eval` も無く（検索 0 件）、直接の穴は無い。index.html の頭にズーム止めのインラインスクリプトがあるので、置くならそのハッシュを `script-src` に入れる。
**Remediation**: `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'sha256-…'`（インラインの style 属性を多用しているので style は unsafe-inline が要る）。
**Effort**: Low
**Status**: Open

### SEC-006: 実行時に使っていない依存が dependencies にある
**Category**: Dependency
**File**: `package.json`
**Description**: `react` / `react-dom` 19.3.1 は vite.config.ts の別名で preact/compat に置き換わり、本番の束には入らない。脆弱性は 0 件だが、監査の対象が増える。
**Remediation**: 外してビルド・テストで確認（docs/tech-debt-register.md の TD-008）。
**Effort**: Low
**Status**: Open

---

## Accepted Risk

まだ無い。SEC-001・SEC-002 は、無料・単独プレイ・ランキング無し・課金無しのゲームとして Accepted Risk にするのが妥当と考えるが、受け入れるかどうかはユーザーの判断なので Open のままにした。受け入れると決めたら、ここに理由を書き、Status を `Accepted Risk` に変えれば、推奨は CLEAR TO SHIP にはならず **NOT ASSESSED**（Category 1・3 が Web で未実施のため）になる。

---

## Dependency Inventory

| Plugin / Library | Version | Source | Known CVEs |
|-----------------|---------|--------|------------|
| preact | 10.29.8 | npm | none（npm audit 2026-12-13） |
| react / react-dom | 19.3.1 | npm（実行時は不使用） | none |
| vite | 8.3.6 | npm（開発） | none |
| @vitejs/plugin-react | 6.2.1 | npm（開発） | none |
| vitest | 5.1.0 | npm（開発） | none |
| typescript | ~7.0.2 | npm（開発） | none |
| sharp / tsx / @types/* | package.json のとおり | npm（開発・素材処理） | none |

addons/ plugins/ third_party/ vendor/ は無い。scripts/deploy-pages.mjs は `execFileSync` で git を直接呼び（シェルを通さない）、トークンをコードに持たない。

---

## Remediation Priority Order

1. SEC-003 — 保存の中身を検証する（起動不能を防ぐ）— Est. effort: Low
2. SEC-001 — `?all`/`?lv` を DEV 限定にするか、Accepted Risk にする — Est. effort: Low
3. SEC-002 — Accepted Risk にする（判断のみ）— Est. effort: Low
4. SEC-004 — `kage-mute` を名前空間へ — Est. effort: Low
5. SEC-005 — meta CSP — Est. effort: Low
6. SEC-006 — 不要な依存を外す — Est. effort: Low

---

## Re-Audit Trigger

HIGH を直すか受け入れたら `/security-audit quick` を再実行。`workflow: full` なので、Polish → Release ゲーム（`/gate-check release`）はこの報告に Open の CRITICAL / HIGH が無いことを求める。Category 1・3 は Web 用の検索パターンが engine-reference に無いため、`docs/engine-reference/web/modules/` に保存・入力のモジュールを足すまで NOT ASSESSED のまま。
