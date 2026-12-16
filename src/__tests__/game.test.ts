import { describe, expect, it } from 'vitest';

import { canExit, ghostMasks, occAt, parse, solve, target, verify } from '../game/engine';
import { ALL_LEVELS } from '../game/levels';
import { migrateId } from '../ui/storage';
import { backLoop, commit, endLoop, newPlay, shadowsLeft, step, undo, undoStep } from '../game/play';
import solutions from '../game/solutions.json';

const lv = (rows: string[], T = 8) => parse({ id: 't', name: 't', T, par: 0, rows });

describe('ルール', () => {
  it('かげがスイッチを踏むと扉が開き、踏んでいなければ閉じている', () => {
    const b = lv(['#######', '#S.a###', '#.#####', '#.#####', '#A#####', '#E#####', '#######']);
    // 何もしないかげ: 扉は閉まったまま
    expect(canExit(b, new Array(b.T + 1).fill(0))).toBe(false);
    // スイッチに立つかげ
    let p = newPlay(b);
    for (const d of [4, 4] as const) {
      const r = step(b, p, d);
      expect(r.kind).toBe('ok');
      if (r.kind === 'ok') p = r.play;
    }
    p = endLoop(p);
    expect(p.ghosts.length).toBe(1);
    expect(canExit(b, ghostMasks(b, p.ghosts))).toBe(true);
  });

  it('閉じた扉・壁には進めず、手を使わない', () => {
    const b = lv(['#####', '#SA.#', '#..E#', '#####']);
    const p = newPlay(b);
    const r = step(b, p, 4);
    expect(r.kind).toBe('blocked');
    if (r.kind === 'blocked') expect(r.reason).toBe('door');
    const w = step(b, p, 3);
    expect(w.kind === 'blocked' && w.reason === 'wall').toBe(true);
  });

  it('前のループへ で T 手使い切った動きに戻っても、T+1 手目は打てない', () => {
    const b = lv(['#######', '#S...E#', '#######'], 3);
    let p = newPlay(b);
    for (const d of [0, 0, 0] as const) {
      const r = step(b, p, d);
      if (r.kind === 'ok') p = r.play;
    }
    expect(p.ghosts.length).toBe(1);
    p = backLoop(p);
    expect(p.cur.length - 1).toBe(3);
    const r = step(b, p, 4);
    expect(r.kind === 'blocked' && r.reason === 'time').toBe(true);
    // かげにするで次のループへは進める
    expect(endLoop(p).ghosts.length).toBe(1);
  });

  it('T 手でループが終わり、かげになる', () => {
    const b = lv(['#######', '#S...E#', '#######'], 3);
    let p = newPlay(b);
    let committed = false;
    for (let i = 0; i < 3; i++) {
      const r = step(b, p, 0);
      if (r.kind === 'ok') {
        p = r.play;
        committed = r.committed;
      }
    }
    expect(committed).toBe(true);
    expect(p.loops).toBe(2);
    expect(p.ghosts).toHaveLength(1);
    expect(p.cur).toEqual([b.start]);
  });

  it('出口に着けば勝ち、undo と backLoop が効く', () => {
    const b = lv(['#####', '#SE##', '#####']);
    const r = step(b, newPlay(b), 4);
    expect(r.kind === 'ok' && r.play.won).toBe(true);
    const b2 = lv(['########', '#S...E##', '########']);
    let p = newPlay(b2);
    p = (step(b2, p, 4) as { play: typeof p }).play;
    expect(undo(p).cur).toHaveLength(1);
    p = commit(p);
    expect(p.loops).toBe(2);
    expect(backLoop(p).cur).toHaveLength(2);
  });

  it('最後のループ（上限）では、かげにできず、T 手を使い切ったら進めない', () => {
    const b = lv(['#######', '#S...E#', '#######'], 2);
    let p = newPlay(b);
    p = endLoop((step(b, p, 0) as { play: typeof p }).play, 2);
    expect(p.loops).toBe(2);
    // 2 ループ目（最後）は かげにできない
    const r1 = step(b, p, 0, 2);
    if (r1.kind === 'ok') p = r1.play;
    expect(endLoop(p, 2)).toBe(p);
    const r2 = step(b, p, 0, 2);
    expect(r2.kind === 'ok' && !r2.committed).toBe(true);
    if (r2.kind === 'ok') p = r2.play;
    expect(p.loops).toBe(2);
    const r3 = step(b, p, 0, 2);
    expect(r3.kind === 'blocked' && r3.reason === 'out').toBe(true);
  });

  it('全面: 表示の「かげ あと◯回」と同じ回数だけ かげにでき、0 になったらもう かげにできない', () => {
    for (const level of ALL_LEVELS) {
      const b = parse(level);
      let p = newPlay(b);
      expect(shadowsLeft(p, level.par)).toBe(level.par - 1);
      let made = 0;
      for (;;) {
        const before = shadowsLeft(p, level.par);
        const r = step(b, p, 0, level.par);
        if (r.kind !== 'ok') break;
        p = r.play;
        const q = endLoop(p, level.par);
        if (q === p) break;
        p = q;
        made++;
        expect(shadowsLeft(p, level.par)).toBe(before - 1);
      }
      expect(made, level.id).toBe(level.par - 1);
      expect(shadowsLeft(p, level.par)).toBe(0);
    }
  });

  it('逆の扉は、スイッチが空いている間だけ開く', () => {
    const b = lv(['#########', '#S.A.1.E#', '##a######'], 8);
    const none = new Array(b.T + 1).fill(0);
    expect(canExit(b, none)).toBe(false); // A が閉じている
    expect(solve(b, 3).loops).toBe(2);
  });
});

describe('全面の検証', () => {
  it('どの面も par のループ数で解け、par - 1 では解けない（全探索、または下限と上限で証明）', () => {
    for (const level of ALL_LEVELS) {
      const v = verify(parse(level), 5, level.witness);
      expect(v.par, `${level.id}: 下限${v.lower} 上限${v.upper}`).toBe(level.par);
    }
  }, 300_000);
});

describe('こたえ（solutions.json）', () => {
  it('どの面の答えも、実際の操作で再生して出口に着く', () => {
    const sols = solutions as Record<string, number[][]>;
    for (const level of ALL_LEVELS) {
      const sol = sols[level.id];
      expect(sol, `${level.id} の答えが無い（npx tsx scripts/make-solutions.ts）`).toBeTruthy();
      expect(sol.length, level.id).toBe(level.par);
      const b = parse(level);
      let p = newPlay(b);
      sol.forEach((path, li) => {
        for (let t = 1; t < path.length; t++) {
          // ワープ床があると位置が隣のマスとは限らないので、動く先が一致する向きを探す
          const occ = occAt(b, ghostMasks(b, p.ghosts), t - 1, path[t - 1]);
          const d = ([0, 1, 2, 3, 4] as const).find((dd) => target(b, path[t - 1], dd, occ) === path[t]) ?? 0;
          const r = step(b, p, d as 0 | 1 | 2 | 3 | 4, level.par);
          expect(r.kind, `${level.id} ループ${li + 1} の ${t} 手目`).toBe('ok');
          if (r.kind === 'ok') p = r.play;
        }
        if (li < sol.length - 1) p = endLoop(p, level.par);
      });
      expect(p.loops, `${level.id} のループ数が上限を超えた`).toBeLessThanOrEqual(level.par);
      expect(p.won, `${level.id} が答えで解けない`).toBe(true);
    }
  }, 60_000);
});


describe('2026-12-14 の並べ替えで記録を移す', () => {
  const ids = new Set(ALL_LEVELS.map((l) => l.id));
  const OLD = ['1-1', '1-2', '1-3', '2-1', '2-2', '2-3', '2-4', '3-1', '3-2', '3-3', '4-1', '4-2', '5-1', '5-2', '5-3', '5-4', '6-1',
    '7-1', '7-2', '7-3', '7-4', '7-5', '7-6', '8-1', '8-2', '8-3', '8-4', '9-1', '9-2', '9-3', '9-4', '10-1', '10-2', '10-3', '10-4'];
  it('旧 35 面の番号はすべて今ある面に移る（作り替えた旧 5-4 だけは移さない）', () => {
    const moved = OLD.map(migrateId);
    expect(migrateId('5-4')).toBeNull();
    for (const n of moved) if (n !== null) expect(ids.has(n)).toBe(true);
    expect(new Set(moved.filter(Boolean)).size).toBe(34);
  });
  it('名前で見ても同じ面に移る', () => {
    expect(migrateId('6-1')).toBe('5-3'); // みっつの かげ
    expect(migrateId('10-4')).toBe('7-4'); // うずの ドミノ
    expect(migrateId('3-1')).toBe('4-1'); // おきっぱなしは だめ
  });
});

describe('もどす（ループをまたぐ）', () => {
  it('ループの頭でもどすと、直前のかげが自分の動きに戻る', () => {
    const b = parse(ALL_LEVELS[0]);
    let p = newPlay(b);
    const r = ([1, 2, 3, 4] as const).map((d) => step(b, p, d)).find((x) => x.kind === 'ok');
    if (!r || r.kind !== 'ok') throw new Error('1-1 で動けない');
    p = r.play;
    const moved = p.cur;
    p = endLoop(p);
    expect(p.ghosts.length).toBe(1);
    const back = undoStep(p);
    expect(back.ghosts.length).toBe(0);
    expect(back.cur).toEqual(moved);
    expect(back.loops).toBe(1);
    expect(undoStep(back).cur.length).toBe(moved.length - 1);
    expect(undoStep(newPlay(b))).toEqual(newPlay(b));
  });
});
