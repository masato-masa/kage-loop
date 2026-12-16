// 各面の「1 ループの持ち手数」を求める: 最少ループ数（par）のまま解ける、1 ループの手数の最小値。
// 1 ループを K 手までに絞ることは T=K にするのと同じ（かげは道の終わりに立ち続けるので、早く終えても同じ）。
// 使い方: npx tsx scripts/step-limits.ts   （levels.ts の T がもう最小なら、全面で「持ち手数 = T」と出る）
// 結果を直すときは levels.ts の各面の T を書き換え、npm run audit → npm run solutions。
import { type Board, parse, solve, TooBig, witnessPaths } from '../src/game/engine';
import { ALL_LEVELS } from '../src/game/levels';

const withT = (b: Board, T: number): Board => ({ ...b, T });
const relax = (b: Board): Board => ({ ...b, cells: b.cells.map((c) => (c >= '1' && c <= '3' ? '.' : c)) });

/** T=K・par ループで解けるか。true/false/null（重くて分からない） */
function solvable(b: Board, K: number, par: number, witness?: string[]): boolean | null {
  const bk = withT(b, K);
  if (witness && witness.every((w) => w.length <= K) && witnessPaths(bk, witness)) return true;
  try {
    const r = solve(bk, par, 60000);
    return r.loops !== null && r.loops <= par;
  } catch (e) {
    if (!(e instanceof TooBig)) throw e;
  }
  // 重い面: かげの道を 1〜2 本に絞った探索で見つかれば解ける（上限）
  for (const runs of [1, 2]) {
    try {
      const r = solve(bk, par, 60000, runs);
      if (r.loops !== null && r.loops <= par) return true;
    } catch (e) {
      if (!(e instanceof TooBig)) throw e;
    }
  }
  // 逆の扉を床にした緩い版でも par で解けないなら、本物も解けない
  try {
    const r = solve(relax(bk), par, 400000);
    if (r.loops === null || r.loops > par) return false;
  } catch (e) {
    if (!(e instanceof TooBig)) throw e;
  }
  return null;
}

const result: Record<string, number> = {};
let bad = 0;
for (const lv of ALL_LEVELS) {
  const b = parse(lv);
  const t0 = Date.now();
  let K = lv.T;
  let unsure = false;
  for (let k = lv.T - 1; k >= 1; k--) {
    const s = solvable(b, k, lv.par, lv.witness);
    if (s === true) K = k;
    else if (s === false) break;
    else {
      unsure = true;
      break;
    }
  }
  // K 自体が解けることを確かめる（T のままなら par の証明済み）
  const okK = K === lv.T || solvable(b, K, lv.par, lv.witness) === true;
  if (!okK) bad++;
  result[lv.id] = K;
  console.log(`${lv.id.padEnd(5)} ${lv.name.padEnd(10)} T=${String(lv.T).padStart(2)} par=${lv.par} 持ち手数=${K}${unsure ? '（これより下は確かめきれず）' : ''} (${Date.now() - t0}ms)`);
}
if (bad) process.exit(1);
