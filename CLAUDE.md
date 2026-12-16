# かげループ（kage-loop） + Claude Code Game Studios

このリポジトリはゲーム本体に [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) 1.3.0 を
直接入れてある（2026-12-13）。**ゲームの決まり（下の「このゲームの決まり」）が Game Studios の一般論より優先**。
Game Studios の元の README・LICENSE・CHANGELOG は `.claude/ccgs-template/` に置いた。

## Claude Code Game Studios -- Game Studio Agent Architecture

Indie game development managed through 49 coordinated Claude Code subagents.
Each agent owns a specific domain, enforcing separation of concerns and quality.

## Technology Stack

- **Engine**: Web (Vite 8.3.6; Preact 10 via preact/compat)
- **Language**: TypeScript
- **Version Control**: Git (main + 作業ブランチ。公開は gh-pages)
- **Build System**: Vite — `npm run build`（tsc -b && vite build、dist/）。公開は `npm run deploy`
- **Asset Pipeline**: the project's own, as it is（ChatGPT 製の絵 refs/gen → `node scripts/slice-gen.mjs` → src/assets/gen/）

> **Note**: Engine-specialist agents exist for Godot, Unity, and Unreal with
> dedicated sub-specialists. Use the set matching your engine.

## Project Structure

@.claude/docs/directory-structure.md

## Engine Version Reference

<!-- ENGINE-REFERENCE-IMPORT: the line under this comment is engine-specific,
     and there is none until an engine is set. /setup-engine, the grow's record
     step and /project-settings (engine.name) write
     @docs/engine-reference/<engine>/VERSION.md here for the chosen engine. Skills
     that need the pinned version read that file on demand either way. -->
@docs/engine-reference/web/VERSION.md


## Technical Preferences

`project.yaml` at the repo root is the primary config store — engine, specialists,
naming, platform, performance, modes. Skills resolve it via `resolve_config`
(see `.claude/docs/config-resolution.md`).

`.claude/docs/technical-preferences.md` is the **legacy fallback**, read on demand
when a key is absent from `project.yaml`. It is not imported here: before
`/setup-engine` runs it is almost entirely `[TO BE CONFIGURED]` placeholders, and
after it runs `project.yaml` holds the real values.

## Coordination Rules

@.claude/docs/coordination-rules.md

## Collaboration Protocol

**User-driven collaboration, not autonomous execution.**
Every task follows: **Question -> Options -> Decision -> Draft -> Approval**

- Agents MUST ask "May I write this to [filepath]?" before using Write/Edit tools
  (exempt: `active.md` appends, agent memory, a subagent's new file at the path
  its orchestrating skill named; see `.claude/rules/agent-memory.md`)
- Agents MUST show drafts or summaries before requesting approval
- Multi-file changes require explicit approval for the full changeset
- No commits without user instruction
- A skipped or dismissed question is not an answer: act on nothing, re-ask in
  plain text and wait
- Started outside this file's folder? Warn first: hooks, deny rules and the
  ask-first mode load only when Claude Code starts here

See `docs/COLLABORATIVE-DESIGN-PRINCIPLE.md` for full protocol and examples.

> **First session?** Say "make me a game" (`/prototype`), or run `/start` to begin
> the guided onboarding flow.

## Coding Standards

@.claude/docs/coding-standards.md

## Context Management

Read `.claude/docs/context-management.md` on demand — it is a reference, not
session context. Two of its conventions are load-bearing and cited by name
elsewhere in the repo, so they are restated here rather than lost:

- **`production/session-state/active.md` is the session checkpoint.** The file is
  the memory, not the conversation. Read it first after any compaction, crash, or
  `/clear`.
- **Helpers in `.claude/scripts/` emit observations, never verdicts.** A script
  that scores or judges will eventually contradict a mode or override it cannot
  see. (Cited by `artifact-check.sh` and `adr-dep-graph.sh`.)

---

## このゲームの決まり（kage-loop）

**ユーザーの仕様ではなく、Claude が 0 から考えて作ったゲーム**（2026-11-08、「新しいゲームを 0 から考えて作ってみて」の依頼）。
過去の自分の動き（かげ）に協力させて、出口へ着くパズル。

- 公開: https://masato-masa.github.io/kage-loop/ （`npm run deploy`）。ゲーム棚（all-game）にも載せてある。
- 規則（`src/game/engine.ts` の冒頭コメントが正本）: 1 ループ = T 手。動きが次のループで「かげ」になり、終わった場所に立ち続ける。
  スイッチ（a b c）に誰かが乗っている間だけ同じ名前の扉（A B C）が開く。**逆の扉（1 2 3）は、同じスイッチが空いている間だけ開く**
  → かげを置きっぱなしにすると詰む。いつ降ろすかの時間の駆け引きが核。かげは自分にぶつからず、記録どおり歩く（扉は自分だけをふさぐ）。
- **面は必ずソルバーで検証する**: `npm run audit`（全面の最少ループ数 = par を照合）。`npm test` も同じ検証を含む。面を足したら両方走らせる。
  ソルバーは「かげの組み合わせ = スイッチ占有の列（時刻ごとのビット）」で状態を畳み、通常の扉だけのスイッチは下位互換を捨てる（`prune`）。
- 面の探索: `npx tsx scripts/gen-levels.ts <幅> <高さ> <T> <目標ループ> <秒> [逆の扉の数]`。全扉・全スイッチが必要な盤だけを出す。
  逆の扉入りは状態が多く遅い（T=10 で数秒〜）。1 度に 1〜2 本まで（メモリ）。
- 既存の par 4 の盤をいじって探す: `npx tsx scripts/mutate-levels.ts <秒> [シード]`。2026-11-22 に試して出た 15 件は、床 1 枚を足しただけなど見かけだけの違いで、新しい配置は出なかった。
- **ワープ床（w が盤に 2 つ。2026-11-23 に追加、ワールド 10）**: 一方に入った手でもう一方のマスへ移る。`engine.ts` の `target` の最後で `b.warp` を引くだけ（かげは記録どおりに歩くので何もしなくてよい）。ソルバーの枝刈りはそのまま使える。ワープを含む盤の「全部品が必要」の探索はランダムでは 0 件（`scripts/gen-warp.ts`）だったので、手で描いて `scripts/eval-board.ts <T> <行...>` で par と各部品の必要性を測った。solutions.json の位置はワープで隣のマスとは限らない（テストは動く先が一致する向きを探す）。初見のシートは `WarpIntro`（保存は seen の 'warp'）。
- 確認用 URL: `?mute`（消音）、`?all`（全面を開く）、`?lv=3-2`（その面から）。
- 素材は ChatGPT 製: `refs/gen/{props,chars}.png`（git 管理外・元データは game-assets）→ `node scripts/slice-gen.mjs` → `src/assets/gen/`。
  かげの色違いは CSS の hue-rotate。逆の扉の縞は CSS（`.inv-mark`）。
- 効果音は WebAudio で合成（`src/ui/sound.ts`）。BGM は Suno の「かげループ 02 Twilight Echo」（`src/assets/bgm/main.mp3`、2026-12-16）を <audio> でループ（ファイル自体を 0.6 倍に下げてあり、要素の音量は 0.35。iPhone の Safari は音量の指定を無視するため。開いた時点で再生を試み、ブラウザに止められたら最初のタップ・キーで開始。消音・画面が裏に回ると停止）。Suno のワークスペース「かげループ BGM」にほかの候補 3 曲（未ダウンロード）。
- **こたえ**: `npm run solutions`（`scripts/make-solutions.ts`）が各面の最少ループの動きを `src/game/solutions.json` に書く。面を足したら audit → solutions の順に走らせる。
  テストが答えを実際の操作で再生して出口に着くか確かめる（面を直して答えが古くなると落ちる）。
- **重い面（逆の扉が 2 組以上）は witness**: 全探索が TooBig で落ちる面は、`Level.witness`（ループごとの動き `u d l r w`）を手で書く。
  `verify` が「下限 = 逆の扉を床にした緩い版の厳密解」と「上限 = witness の再生」で挟んで par を証明する。こたえ（solutions.json）にも witness を使う。

### 画面まわり（2026-11-08、375×812 で通して直した）
- ホーム: 「つづきから／はじめる」ボタン（まだ星の無い最初の面）、次の面は金色に脈打つ（`.lv.next`）、そこへ自動スクロール。クリア済みワールドと、まだ来ていないワールドは見出しだけにたたむ（タップで開く）。星は見出しにワールド別に出す。
- プレイ: 丸ボタン 44px、2 行目は 1 行（ベスト星のピルは削除。条件はクリア画面へ）、下のボタン 6 つは 3×2 の格子で 44px 以上。クリア画面に「あと N 回へらすと ★3」と次の面の名前。
- しましまの扉が初めて出る面で 1 度だけ説明シート（`InvIntro`）。保存は `kage-loop:last:v1`（最後に遊んだ面）と `kage-loop:seen:v1`（見た説明）。

## Game Studios 流のブラッシュアップ（2026-12-13）
- 記録は `docs/gamestudio-review.md`。規則・面・par・こたえ・保存キーは変えていない（7-5 のヒント文の A/B/C を形の目印に直しただけ）。
- 元の版: ブランチ `original-before-gamestudio`（main）と `original-before-gamestudio-pages`（公開ページの中身）。戻すときは main をそこへ戻して `npm run deploy`。
- 盤の下に `Timeline`（`src/ui/Board.tsx`。かげが踏んでいるスイッチを時刻ごとに）、盤に「かげの次の一歩」。色ごとの形 ● ▲ ■ の目印は 2026-12-16 に外した（作り手:「分かるので不要」。スイッチと扉は色だけで対になる）。
- 盤は床の範囲＋0.4 マスだけ表示（`viewOf`）。位置はすべて割合なので小数でよい。スクロール・ミニマップも `viewOf` 基準。

### 面の並べ替え（2026-12-14、ユーザーの了承済み）
- ワールド順: はじめ → つながる → ちいさな へや → しましま → さんにん（旧 6-1 を合流）→ ひろば → ワープ → からまる → ゆきどまり。番号は振り直した。
- 保存の鍵は `kage-loop:stars:v2` / `last:v2`。旧番号→新番号は `src/ui/storage.ts` の `OLD_TO_NEW`（テストあり）。面を足す・並べ替えるときはここも直す。
- 旧 5-4（5-1 の色違い）は新しい盤 3-4 に差し替え。6-6・9-3・9-4 にヒントを足し、これで par 4 の面はすべてヒントあり。

### ボタン 5 つ・スワイプ操作・縦一列の面えらび（2026-12-16、作り手の頼み）
- プレイの下のボタンは **もどす・最初から・かげにする・ヒント** の 4 つだけ（待つは 2026-12-16 に盤のタップへ）。方向パッド・3手待つ・やり直す・前のループへ・タイムライン・上の帯の音と ? はやめた。足すときは作り手に聞く。
- 動かすのはスワイプ（`.stage-wrap` 全体、22px 動いた時点で 1 歩、離すまで次は出ない）。PC は矢印・WASD・Space・E・Z・H。
- 「前のループへ」は `undoStep`（`src/game/play.ts`）で もどす に合流: 時刻 0 でもどすと直前のかげが自分の動きに戻る。
- ヒントのシートに この面のヒント・こたえをみる・あそびかた。音の入切は あそびかた の中とホームの設定。
- 面えらび（ステージ一覧の画面）は縦一列のリストで中だけスクロール、**一番下が 1-1**（画面スクロール禁止の例外。面えらびだけ）。開くと次の面を真ん中へ。
- 動きの点検用キー: `?test` で f 止める・. 1 コマ・x スロー（`src/ui/testkeys.ts`）。点検表は `docs/quality-bar.md`（pachinko-td の写し）、結果は `docs/quality-check-2026-12-16.md`。
- この前の画面: ブランチ `backup/main-before-swipe-2026-12-16`（12-14 以前の main）と、公開中だった版 `gamestudio-full` / `backup/pages-before-swipe-2026-12-16`。

### ループと手数の上限・星の廃止・タップで待つ・タイトルと一覧（2026-12-16、作り手の頼み）
- **ループは par 回まで**（最後のループは かげにできない）。**1 ループの手数 = 各面の T**。T は「最少ループ（par）で解ける、1 ループの手数の最小」に下げた
  （1 ループを K 手に絞る＝T を K にするのと同じ）。`npx tsx scripts/step-limits.ts` で全面「持ち手数 = T」と出れば最小。面を足したら step-limits → audit → solutions。
- 上の帯は「かげ あと◯回」（あと何回かげにできるか＝par − 今のループ。最後のループで 0。`shadowsLeft`）「残り手数 あと◯手」だけ。★3 の説明は出さない。かげにするときの「◯回目が かげに」の文字は出さない（ぐるぐるだけ）。
- 下のボタン 4 つは同じ幅で横いっぱい（`.actions` の repeat(4, 1fr)）。
- **星は廃止**。保存（`kage-loop:stars:v2`）はそのままで、記録がある面＝クリア済み（`loadCleared`/`saveCleared`）。
- **待つボタンは外した**。盤を軽くタップ（10px 未満・350ms 以内）で 1 手待つ。キーの Space も待つ。
- **タイトルとステージ一覧を分けた**（にゃんどくと同じ）: タイトルに「つづきから（はじめる）」「ステージ一覧」。一覧は別画面（‹ でタイトル）。遊ぶ画面の ‹ とクリアの「ステージ一覧へ」は一覧へ戻る。
- ボタンの絵（もどす・最初から・かげにする・ヒント）は ChatGPT で作る予定。指示書は `docs/button-icons-chatgpt.md`。届くまでは今の記号のまま。
