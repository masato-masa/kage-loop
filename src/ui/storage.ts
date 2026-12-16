// クリア記録（面 id → 最高の星）。保存できなくても遊べる。
// 2026-12-16 に星の評価をやめた（ループ数に上限がつき、クリアすれば毎回同じになるため）。
// 保存の形はそのままで、記録がある面＝クリア済みとして扱う（古いセーブの星 1〜2 もクリア済み）。
// v2: 2026-12-14 に面の並びを易しい順に入れ替え、番号を振り直した。v1 の記録は新しい番号へ移す。
const KEY = 'kage-loop:stars:v2';
const KEY_V1 = 'kage-loop:stars:v1';

// 旧番号 → 新番号。旧 5-4 は別の盤に作り替えたので、記録を移さない（null）。
const OLD_TO_NEW: Record<string, string | null> = {
  '3-1': '4-1', '3-2': '4-2', '3-3': '4-3',
  '4-1': '5-1', '4-2': '5-2', '6-1': '5-3',
  '5-1': '3-1', '5-2': '3-2', '5-3': '3-3', '5-4': null,
  '7-1': '6-1', '7-2': '6-2', '7-3': '6-3', '7-4': '6-4', '7-5': '6-5', '7-6': '6-6',
  '10-1': '7-1', '10-2': '7-2', '10-3': '7-3', '10-4': '7-4',
};
export const migrateId = (id: string): string | null => (id in OLD_TO_NEW ? OLD_TO_NEW[id]! : id);

function pick(v: unknown): Stars {
  const out: Stars = {};
  if (v && typeof v === 'object' && !Array.isArray(v))
    for (const [k, s] of Object.entries(v as Record<string, unknown>)) if (s === 1 || s === 2 || s === 3) out[k] = s;
  return out;
}

// v2 がまだ無く v1 があれば、一度だけ移す（v1 は消さずに残す）
function migrate() {
  try {
    if (localStorage.getItem(KEY) !== null) return;
    const old = localStorage.getItem(KEY_V1);
    if (old !== null) {
      const out: Stars = {};
      for (const [k, s] of Object.entries(pick(JSON.parse(old)))) {
        const n = migrateId(k);
        if (n) out[n] = s;
      }
      localStorage.setItem(KEY, JSON.stringify(out));
    }
    const last = localStorage.getItem(LAST_V1);
    if (last !== null && localStorage.getItem(LAST) === null) {
      const n = migrateId(last);
      if (n) localStorage.setItem(LAST, n);
    }
  } catch {
    /* 無視 */
  }
}

export type Stars = Record<string, 1 | 2 | 3>;

export function loadStars(): Stars {
  migrate();
  try {
    const raw = localStorage.getItem(KEY);
    // 壊れた値でホームが真っ白にならないよう、1〜3 の数だけ拾う
    return pick(raw ? JSON.parse(raw) : {});
  } catch {
    return {};
  }
}

export function saveStar(id: string, stars: 1 | 2 | 3): Stars {
  const all = loadStars();
  if ((all[id] ?? 0) < stars) all[id] = stars;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* 無視 */
  }
  return all;
}

/** クリア済みの面 id */
export const loadCleared = (): Set<string> => new Set(Object.keys(loadStars()));

/** クリアを記録して、クリア済みの面 id を返す */
export const saveCleared = (id: string): Set<string> => new Set(Object.keys(saveStar(id, 3)));

export function clearStars() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(KEY_V1);
    localStorage.removeItem(LAST);
    localStorage.removeItem(LAST_V1);
    localStorage.removeItem('kage-loop:seen:v1');
  } catch {
    /* 無視 */
  }
}

// 最後に遊んだ面と、説明を見たかどうか
const LAST = 'kage-loop:last:v2';
const LAST_V1 = 'kage-loop:last:v1';
const SEEN = 'kage-loop:seen:v1';

export function loadLast(): string | null {
  migrate();
  try {
    return localStorage.getItem(LAST);
  } catch {
    return null;
  }
}

export function saveLast(id: string) {
  try {
    localStorage.setItem(LAST, id);
  } catch {
    /* 無視 */
  }
}

export function hasSeen(k: string): boolean {
  try {
    return (localStorage.getItem(SEEN) ?? '').split(',').includes(k);
  } catch {
    return false;
  }
}

export function markSeen(k: string) {
  try {
    const cur = (localStorage.getItem(SEEN) ?? '').split(',').filter(Boolean);
    if (!cur.includes(k)) localStorage.setItem(SEEN, [...cur, k].join(','));
  } catch {
    /* 無視 */
  }
}
