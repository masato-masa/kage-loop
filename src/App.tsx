import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { type Dir, parse } from './game/engine';
import { ALL_LEVELS, WORLDS } from './game/levels';
import { backLoop, endLoop, newPlay, onPlate, type Play, resetLoop, starsFor, step, timeOf, undo } from './game/play';
import { doorOpen, ghostMasks, plateBit } from './game/engine';
import { IMG } from './ui/assets';
import solutions from './game/solutions.json';
import { BoardView, Minimap, Timeline, viewOf } from './ui/Board';
import { isMuted, setMuted, sfx, startBgm, stopBgm } from './ui/sound';
import { clearStars, hasSeen, loadLast, loadStars, markSeen, saveLast, saveStar, type Stars } from './ui/storage';

const QS = new URLSearchParams(location.search);
/** 確認用: ?all で全面を開く、?lv=2-1 でその面から始める */
const UNLOCK_ALL = QS.has('all');

type Screen = { name: 'home' } | { name: 'play'; idx: number };

const Star = ({ on }: { on: boolean }) => <span className={`star${on ? ' on' : ''}`}>★</span>;

/** 説明・設定のシート。Esc と外側のタップで閉じる。開いている間は盤のキー操作を止める（Game 側で .modal を見る）。 */
function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="modal" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

function Home({ stars, onPlay }: { stars: Stars; onPlay: (i: number) => void }) {
  const total = ALL_LEVELS.length;
  const got = Object.values(stars).reduce((a, s) => a + s, 0);
  // 次にやる面 = まだ星の無い最初の面（全部終わっていたら最後に遊んだ面）
  const nextIdx = (() => {
    const i = ALL_LEVELS.findIndex((l) => !stars[l.id]);
    if (i >= 0) return i;
    const j = ALL_LEVELS.findIndex((l) => l.id === loadLast());
    return j >= 0 ? j : 0;
  })();
  const next = ALL_LEVELS[nextIdx];
  const started = Object.keys(stars).length > 0;
  // 全面クリア済みのワールドは、見出しだけにたたむ（タップで開く）
  const [fold, setFold] = useState<Record<string, boolean>>({});
  const isFolded = (name: string, ls: { id: string }[]) => {
    if (fold[name] !== undefined) return fold[name];
    if (ls.some((l) => l.id === next.id)) return false;
    if (ls.every((l) => stars[l.id])) return true; // クリア済み
    const k = ALL_LEVELS.findIndex((l) => l.id === ls[0].id);
    return !UNLOCK_ALL && !stars[ls[0].id] && k > 0 && !stars[ALL_LEVELS[k - 1].id]; // まだ来ていない
  };
  useEffect(() => {
    if (nextIdx > 2) document.querySelector('.lv.next')?.scrollIntoView({ block: 'center' });
  }, [nextIdx]);
  const [settings, setSettings] = useState(false);
  let idx = 0;
  return (
    <div className="home">
      <button className="round home-gear" onClick={() => setSettings(true)} aria-label="設定">
        ⚙
      </button>
      {settings && <Settings onClose={() => setSettings(false)} />}
      <div className="home-hero">
        <div className="home-chars" aria-hidden>
          <img className="hc hc-hero" src={IMG.hero} alt="" draggable={false} />
          <img className="hc hc-ghost" src={IMG.ghost} alt="" draggable={false} />
          <img className="hc hc-exit" src={IMG.exit} alt="" draggable={false} />
        </div>
        <h1>かげループ</h1>
        <p className="tag">過去の自分と、力を合わせて出口へ。</p>
        <button className="primary go" onClick={() => onPlay(nextIdx)}>
          {started ? 'つづきから' : 'はじめる'}　<b>{next.id}</b> {next.name}
        </button>
      </div>
      {WORLDS.map((w) => {
        const folded = isFolded(w.name, w.levels);
        const wGot = w.levels.reduce((a, l) => a + (stars[l.id] ?? 0), 0);
        const start = idx;
        idx += w.levels.length;
        return (
          <section key={w.name} className="world">
            <h2>
              <button className="world-head" aria-expanded={!folded} onClick={() => setFold({ ...fold, [w.name]: !folded })}>
                <span>
                  {folded ? '▸' : '▾'} {w.name}
                </span>
                <span className="world-got">
                  ★ {wGot} / {w.levels.length * 3}
                </span>
              </button>
            </h2>
            {!folded && (
              <div className="lv-grid">
                {w.levels.map((lv, k) => {
                  const i = start + k;
                  const s = stars[lv.id] ?? 0;
                  const open = UNLOCK_ALL || i === 0 || stars[ALL_LEVELS[i - 1].id] !== undefined || s > 0;
                  return (
                    <button key={lv.id} className={`lv${open ? '' : ' locked'}${i === nextIdx ? ' next' : ''}`} disabled={!open} onClick={() => onPlay(i)}>
                      <b>{lv.id}</b>
                      <span className="lv-name">{lv.name}</span>
                      <span className="lv-stars">
                        <Star on={s >= 1} />
                        <Star on={s >= 2} />
                        <Star on={s >= 3} />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
      <p className="count">
        ★ {got} / {total * 3}
      </p>
    </div>
  );
}

/** ホームの設定（ほかのパズルと同じ、右上の歯車から）。音と、記録の削除（テスト用）をここに置く。 */
function Settings({ onClose }: { onClose: () => void }) {
  const [, force] = useState(0);
  return (
    <Modal label="設定" onClose={onClose}>
        <h3>設定</h3>
        <div className="sheet-row">
          <span>効果音・BGM</span>
          <button
            className="switch"
            role="switch"
            aria-checked={!isMuted()}
            aria-label="音の入切"
            onClick={() => {
              setMuted(!isMuted());
              force((n) => n + 1);
            }}
          />
        </div>
        <button
          className="sheet-row danger"
          onClick={() => {
            if (confirm('きろくをぜんぶ消しますか？')) {
              clearStars();
              location.reload();
            }
          }}
        >
          きろくを ぜんぶ けす
        </button>
        <button className="primary sheet-close" onClick={onClose}>
          とじる
        </button>
    </Modal>
  );
}

function Help({ onClose, hint }: { onClose: () => void; hint?: string }) {
  return (
    <Modal label="あそびかた" onClose={onClose}>
        <h3>あそびかた</h3>
        {hint && (
          <p className="help-hint">
            <b>この面のヒント</b>
            {hint}
          </p>
        )}
        <ul>
          <li>1 ループは決まった手数。上下左右に 1 マス動くか、その場で待つ。</li>
          <li>
            「<b>かげにする</b>」を押すか手数を使い切ると、あなたの動きが<b>かげ</b>になって、次のループで同じ時刻に同じ道を歩く。かげは終わった場所に立ち続ける。
          </li>
          <li>「前のループへ」で、直前のかげを自分の動きに戻せる。何度でもやり直せる。</li>
          <li>
            <b>スイッチ</b>（床の丸）にかげか自分が乗っている間だけ、同じ色の<b>扉</b>が開く。
          </li>
          <li>
            <b>しましまの扉</b>は逆。同じ色のスイッチが<b>空いている間だけ</b>開く。
          </li>
          <li>かげは自分にぶつからない。出口に着けばクリア。ループが少ないほど星が多い。</li>
          <li>
            盤の下の<b>タイムライン</b>は、かげがスイッチを踏んでいる時刻が光る。白い枠がいまの時刻。かげの<b>次の一歩</b>は盤に小さな番号で出る。
          </li>
          <li>色ごとに ● ▲ ■ の目印がついている。スイッチと扉は同じ目印どうしが対。</li>
          <li className="keys">キー: 矢印/WASD 移動・Space 待つ・E かげにする・Z もどす・R やり直す・Q 前のループへ</li>
        </ul>
        <button className="primary sheet-close" onClick={onClose}>
          とじる
        </button>
    </Modal>
  );
}

/** しましまの扉の初見説明（その扉が初めて出る面で 1 度だけ） */
function InvIntro({ onClose }: { onClose: () => void }) {
  return (
    <Modal label="しましまの扉" onClose={onClose}>
        <h3>しましまの扉</h3>
        <div className="inv-demo" aria-hidden>
          <div className="inv-pair">
            <div className="inv-cell">
              <img src={IMG.plate[0]} alt="" />
              <small>だれかが乗る</small>
            </div>
            <span>→</span>
            <div className="inv-cell">
              <img src={IMG.gate[0]} alt="" />
              <span className="inv-mark" />
              <small>とじる</small>
            </div>
          </div>
          <div className="inv-pair">
            <div className="inv-cell">
              <img src={IMG.plate[0]} alt="" />
              <small>だれもいない</small>
            </div>
            <span>→</span>
            <div className="inv-cell open">
              <img src={IMG.gate[0]} alt="" />
              <span className="inv-mark" />
              <small>あく</small>
            </div>
          </div>
        </div>
        <p>ふつうの扉と<b>反対</b>。同じ色のスイッチが<b>空いている間だけ</b>開く。かげを置きっぱなしにすると閉じたままになる。</p>
        <button className="primary sheet-close" onClick={onClose}>
          わかった
        </button>
    </Modal>
  );
}

/** ワープ床の初見説明（その床が初めて出る面で 1 度だけ） */
function WarpIntro({ onClose }: { onClose: () => void }) {
  return (
    <Modal label="ワープの渦" onClose={onClose}>
        <h3>ワープの渦</h3>
        <div className="inv-demo" aria-hidden>
          <div className="inv-pair">
            <div className="inv-cell">
              <span className="warp-swirl" />
              <small>入る</small>
            </div>
            <span>→</span>
            <div className="inv-cell">
              <span className="warp-swirl" />
              <small>もう片方へ</small>
            </div>
          </div>
        </div>
        <p>渦に入ると、同じ手の中でもう片方の渦に出る。<b>かげも同じ</b>に動く。</p>
        <button className="primary sheet-close" onClick={onClose}>
          わかった
        </button>
    </Modal>
  );
}

function Game({ idx, onBack, onStars, onNext }: { idx: number; onBack: () => void; onStars: (s: Stars) => void; onNext: () => void }) {
  const level = ALL_LEVELS[idx];
  const b = useMemo(() => parse(level), [level]);
  const [p, setP] = useState<Play>(() => newPlay(b));
  const [shake, setShake] = useState(false);
  const [help, setHelp] = useState(false);
  const hasInv = level.rows.some((r) => /[123]/.test(r));
  const [invIntro, setInvIntro] = useState(() => hasInv && !hasSeen('inv'));
  const hasWarp = level.rows.some((r) => r.includes('w'));
  const [warpIntro, setWarpIntro] = useState(() => hasWarp && !hasSeen('warp'));
  const [ans, setAns] = useState<number | null>(null);
  const sol = (solutions as Record<string, number[][]>)[level.id] ?? null;
  const [toast, setToast] = useState('');
  const [flash, setFlash] = useState(0);
  const [, force] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const pRef = useRef(p);
  pRef.current = p;
  const savedRef = useRef(false);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    saveLast(level.id);
  }, [level.id]);

  useEffect(() => {
    setP(newPlay(b));
    setAns(null);
    savedRef.current = false;
  }, [b]);

  const say = useCallback((m: string) => {
    setToast(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 1500);
  }, []);

  // 盤の扉のマス（開け閉めの音を、実際に扉の向きが変わったときだけ鳴らすため）
  const doorCells = useMemo(() => b.cells.flatMap((c, i) => (/[A-C1-3]/.test(c) ? [i] : [])), [b]);
  const occOf = (q: Play) => {
    const tt = Math.min(timeOf(q), b.T);
    return ghostMasks(b, q.ghosts)[tt] | plateBit(b.cells[q.cur[q.cur.length - 1]]);
  };

  /** 1 手動かす。戻り値: ループが終わって かげになったか（3手待つ を止めるため） */
  const move = useCallback(
    (d: Dir): boolean => {
      const cur = pRef.current;
      const r = step(b, cur, d);
      if (r.kind === 'blocked') {
        if (cur.won) return true;
        sfx.blocked();
        setShake(true);
        window.setTimeout(() => setShake(false), 280);
        if (r.reason === 'time') say('このループの手数を使い切った。「かげにする」で次のループへ。');
        else if (r.reason === 'door') {
          const me = cur.cur[cur.cur.length - 1];
          const to = me + [0, -b.w, b.w, -1, 1][d];
          const c = b.cells[to] ?? '';
          say(/[1-3]/.test(c) ? 'しましまの扉は、同じ印のスイッチに だれかが乗っている間は閉じている。' : '扉が閉まっている。同じ印のスイッチに だれかが乗ると開く。');
        }
        return true;
      }
      const next = r.play;
      // 扉が実際に開いた・閉じたときだけ扉の音
      const o0 = occOf(cur);
      const o1 = occOf(next);
      let opened = false;
      let closed = false;
      for (const i of doorCells) {
        const a = doorOpen(b.cells[i], o0);
        const z = doorOpen(b.cells[i], o1);
        if (!a && z) opened = true;
        if (a && !z) closed = true;
      }
      if (r.committed) {
        sfx.record();
        setFlash((n) => n + 1);
      } else if (next.won) sfx.win();
      else if (opened) sfx.doorOpen();
      else if (closed) sfx.doorClose();
      else sfx.step();
      pRef.current = next;
      setP(next);
      return r.committed || next.won;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [b, say, doorCells],
  );

  // 3手待つ: ループの終わりをまたがない。面を離れたら止める
  const waiting = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const waitN = useCallback(
    async (n: number) => {
      if (waiting.current) return;
      waiting.current = true;
      for (let i = 0; i < n && alive.current; i++) {
        if (move(0)) break;
        await new Promise((r) => window.setTimeout(r, 140));
      }
      waiting.current = false;
    },
    [move],
  );

  const doEndLoop = useCallback(() => {
    const cur = pRef.current;
    const next = endLoop(cur);
    if (next === cur) return;
    sfx.record();
    setFlash((n) => n + 1);
    pRef.current = next;
    setP(next);
  }, []);
  const doReset = useCallback(() => {
    const next = resetLoop(pRef.current);
    pRef.current = next;
    setP(next);
  }, []);
  const doBackLoop = useCallback(() => {
    const next = backLoop(pRef.current);
    pRef.current = next;
    setP(next);
  }, []);

  const doUndo = useCallback(() => {
    sfx.undo();
    const next = undo(pRef.current);
    pRef.current = next;
    setP(next);
  }, []);

  // 横長の盤は、主人公が真ん中に来るように横スクロールで追う
  const view = viewOf(b);
  const meX = (p.cur[p.cur.length - 1] % b.w) - view.x0;
  // 描画の前にスクロールを合わせる（useEffect だと、主人公が先に動いて 1 フレームだけ画面外になる）
  useLayoutEffect(() => {
    const el = stageRef.current;
    const board = el?.querySelector<HTMLElement>('.board');
    if (!el || !board || board.offsetWidth <= el.clientWidth) return;
    const cell = board.offsetWidth / view.w;
    const target = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, (meX + 0.5) * cell - el.clientWidth / 2));
    // ループの頭に戻るような大きなジャンプは即座に。それ以外は毎フレーム近づける（連打しても遅れない）
    const heroX = (meX + 0.5) * cell - el.scrollLeft;
    if (Math.abs(target - el.scrollLeft) > cell * 3 || heroX < cell * 0.75 || heroX > el.clientWidth - cell * 0.75) {
      el.scrollLeft = target;
      return;
    }
    let raf = 0;
    const tick = () => {
      const d = target - el.scrollLeft;
      if (Math.abs(d) < 0.5) {
        el.scrollLeft = target;
        return;
      }
      el.scrollLeft += d * 0.3;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [meX, view.w, p.loops]);

  // 盤が見切れている側を縁のぼかしで知らせ、ミニマップの窓を動かす
  const [vp, setVp] = useState<{ l: number; w: number } | null>(null);
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const upd = () => {
      const nv = el.scrollWidth > el.clientWidth + 4 ? { l: el.scrollLeft / el.scrollWidth, w: el.clientWidth / el.scrollWidth } : null;
      setVp((o) => (o === nv || (o && nv && Math.abs(o.l - nv.l) < 0.002 && Math.abs(o.w - nv.w) < 0.002) ? o : nv));
      el.dataset.l = el.scrollLeft > 4 ? '1' : '';
      el.dataset.r = el.scrollLeft + el.clientWidth < el.scrollWidth - 4 ? '1' : '';
    };
    upd();
    el.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    // 盤の大きさは容器で決まるので、容器の大きさが変わったときも測り直す
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', upd);
      window.removeEventListener('resize', upd);
      ro.disconnect();
    };
  }, [b.w, level.id]);

  // クリアしたら記録
  useEffect(() => {
    if (!p.won) {
      savedRef.current = false; // 「もういちど」のあとも、また記録できるように
      return;
    }
    if (!savedRef.current) {
      savedRef.current = true;
      onStars(saveStar(level.id, starsFor(p.loops, level.par)));
    }
  }, [p.won, p.loops, level, onStars]);

  // クリアの画面は、出口で喜ぶ主人公を少し見せてから出す
  const [showWin, setShowWin] = useState(false);
  useEffect(() => {
    if (!p.won) {
      setShowWin(false);
      return;
    }
    const id = window.setTimeout(() => setShowWin(true), 650);
    return () => window.clearTimeout(id);
  }, [p.won]);

  // 「最初から」は、かげがあるときは 2 度押しで確かめる
  const [armReset, setArmReset] = useState(false);
  useEffect(() => {
    if (!armReset) return;
    const id = window.setTimeout(() => setArmReset(false), 2500);
    return () => window.clearTimeout(id);
  }, [armReset]);
  const doRestart = () => {
    if (pRef.current.ghosts.length > 0 && !armReset) {
      setArmReset(true);
      return;
    }
    setArmReset(false);
    const next = newPlay(b);
    pRef.current = next;
    setP(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // シートが開いている間・修飾キーつき・ボタンの上の Space/Enter は、盤を動かさない
      if (document.querySelector('.modal') || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === ' ' || e.key === 'Enter') && (e.target as HTMLElement | null)?.closest?.('button')) return;
      const map: Record<string, Dir> = { ArrowUp: 1, w: 1, ArrowDown: 2, s: 2, ArrowLeft: 3, a: 3, ArrowRight: 4, d: 4, ' ': 0 };
      const d = map[e.key];
      if (d !== undefined) {
        e.preventDefault();
        move(d);
      } else if (e.key === 'z' || e.key === 'Backspace') doUndo();
      else if (e.key === 'e') doEndLoop();
      else if (e.key === 'r') doReset();
      else if (e.key === 'q') doBackLoop();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, doUndo, doEndLoop, doReset, doBackLoop]);

  // スワイプ
  const sw = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    sw.current = { x: e.clientX, y: e.clientY };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* 無視 */
    }
  };
  const onCancel = () => {
    sw.current = null;
  };
  const onUp = (e: React.PointerEvent) => {
    const s = sw.current;
    sw.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 4 : 3) : dy > 0 ? 2 : 1);
  };

  const t = timeOf(p);
  const left = b.T - t;
  const earned = starsFor(p.loops, level.par);
  const last = idx === ALL_LEVELS.length - 1;

  // 盤の下の一言。1-1 だけは、いまの状態に合わせた手引き（かげの考え方を 1 歩ずつ）
  const tut = level.id === '1-1' && !p.won;
  const onSwitch = onPlate(b, p) !== 0;
  const guide = tut
    ? p.ghosts.length === 0
      ? onSwitch
        ? 'スイッチの上で「かげにする」。いまの動きが かげになって残る。'
        : 'まず、青いスイッチ（●）まで あるこう。'
      : 'さっきの あなたが かげになって、スイッチを押さえている。扉をぬけて出口へ。'
    : level.hint;
  const pulseGhost = tut && p.ghosts.length === 0 && onSwitch;

  // こたえの動きを、記号の列で見せる（いつ待つかが分かるように）
  const ansPath = ans !== null && sol ? sol[ans] : null;
  const ansSteps = ansPath
    ? ansPath.slice(1).map((q, i) => {
        const dlt = q - ansPath[i];
        return dlt === 0 ? '待' : dlt === 1 ? '→' : dlt === -1 ? '←' : dlt === b.w ? '↓' : dlt === -b.w ? '↑' : '渦';
      })
    : [];
  const ansLive = ans !== null && ans === p.ghosts.length && !p.won;
  const allStars = p.won ? Object.values(loadStars()).reduce((a, s) => a + s, 0) : 0;

  return (
    <div className="play">
      <header className="bar">
        <button className="round" onClick={onBack} aria-label="もどる">
          ‹
        </button>
        <div className="title">
          <b>{level.id}</b> {level.name}
        </div>
        <button className="round" onClick={() => {
            setMuted(!isMuted());
            force((n) => n + 1);
          }} aria-label="音">
          {isMuted() ? '🔇' : '🔊'}
        </button>
        <button className="round" onClick={() => setHelp(true)} aria-label="あそびかた">
          ?
        </button>
      </header>
      <div className="status">
        <span className="pill">
          ループ <b>{p.loops}</b> <span className="par">・ ★3は {level.par} 回まで</span>
        </span>
        <span className="pill clock">
          のこり <b>{left}</b> 手
        </span>
      </div>

      <div className="stage-wrap">
        <div className="stage" ref={stageRef} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={onCancel}>
          <BoardView b={b} p={p} shake={shake} answer={ans !== null && sol ? sol[ans] : null} />
        </div>
        {vp && <Minimap b={b} p={p} t={t} vp={vp} />}
        {flash > 0 && (
          <div key={flash} className="rewind" aria-hidden>
            <span className="rewind-ring" />
            <span className="rewind-text">{p.loops - 1} 回目が かげに</span>
          </div>
        )}
        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
      {guide && <p className={`hint${tut ? ' tut' : ''}`}>{guide}</p>}

      <Timeline b={b} p={p} />

      <div className="pad">
        <button onClick={() => move(1)} aria-label="上" className="up">
          ▲
        </button>
        <button onClick={() => move(3)} aria-label="左" className="left">
          ◀
        </button>
        <button onClick={() => move(0)} aria-label="待つ" className="wait">
          待つ
        </button>
        <button onClick={() => move(4)} aria-label="右" className="right">
          ▶
        </button>
        <button onClick={() => void waitN(3)} aria-label="3手待つ" className="wait3">
          3手待つ
        </button>
        <button onClick={() => move(2)} aria-label="下" className="down">
          ▼
        </button>
      </div>

      <div className="actions">
        <button onClick={doUndo} disabled={t === 0}>
          <span className="ic">↶</span>1手もどす
        </button>
        <button onClick={doReset} disabled={t === 0}>
          <span className="ic">↺</span>やり直す
        </button>
        <button className={`ghost-btn${pulseGhost ? ' pulse' : ''}`} onClick={doEndLoop} disabled={t === 0}>
          <img src={IMG.ghost} alt="" draggable={false} />
          かげにする
        </button>
        <button onClick={doBackLoop} disabled={p.ghosts.length === 0}>
          <span className="ic">⇠</span>前のループへ
        </button>
        <button className={armReset ? 'armed' : ''} onClick={doRestart} disabled={p.ghosts.length === 0 && t === 0}>
          <span className="ic">⇤</span>
          {armReset ? 'もう一度で最初から' : '最初から'}
        </button>
        <button className="answer-btn" onClick={() => setAns(ans === null ? 0 : null)} disabled={!sol}>
          {ans === null ? 'こたえをみる' : 'こたえをとじる'}
        </button>
      </div>
      {ans !== null && sol && (
        <div className="answer-bar">
          <button disabled={ans === 0} onClick={() => setAns(ans - 1)} aria-label="前のループのこたえ">
            ‹
          </button>
          <div className="ans-body">
            <span>
              こたえ {ans + 1} / {sol.length} ループ目{ans === sol.length - 1 ? '（出口へ）' : '（かげになる動き）'}
            </span>
            <span className="ans-steps" aria-label={ansSteps.join(' ')}>
              {ansSteps.map((s, i) => (
                <i key={i} className={`${s === '待' ? 'w' : ''}${ansLive && i === t ? ' now' : ''}${ansLive && i < t ? ' done' : ''}`}>
                  {s}
                </i>
              ))}
            </span>
          </div>
          <button disabled={ans === sol.length - 1} onClick={() => setAns(ans + 1)} aria-label="次のループのこたえ">
            ›
          </button>
        </div>
      )}

      {p.won && showWin && (
        <div className="modal win">
          <div className="confetti" aria-hidden>
            {Array.from({ length: 28 }, (_, i) => (
              <i key={i} style={{ ['--x' as string]: `${(i * 37) % 100}%`, ['--d' as string]: `${(i % 7) * 0.12}s`, ['--c' as string]: ['#ffd479', '#59b4ff', '#7ee08a', '#ffb84d', '#ff8fb0'][i % 5], ['--r' as string]: `${(i * 53) % 360}deg` }} />
            ))}
          </div>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="クリア">
            <h3>{last && allStars > 0 ? 'ぜんぶの面をクリア！' : 'クリア！'}</h3>
            <div className="big-stars">
              {[1, 2, 3].map((n) => (
                <Star key={n} on={n <= earned} />
              ))}
            </div>
            <p>
              {p.loops} 回のループ
              <br />
              <span className="par">
                {earned === 3
                  ? p.loops === level.par
                    ? 'さいしょうの回数！'
                    : `★3 の条件（${level.par} 回以内）を達成`
                  : `あと ${p.loops - level.par} 回へらすと ★3（${level.par} 回以内）`}
              </span>
            </p>
            {!last ? (
              <p className="par">
                つぎ: <b>{ALL_LEVELS[idx + 1].id}</b> {ALL_LEVELS[idx + 1].name}
              </p>
            ) : (
              <p className="par">
                あつめた星 ★ {allStars} / {ALL_LEVELS.length * 3}
              </p>
            )}
            <div className="row">
              <button onClick={() => setP(newPlay(b))}>もういちど</button>
              {last ? (
                <button className="primary" onClick={onBack}>
                  面の一覧へ
                </button>
              ) : (
                <button className="primary" onClick={onNext}>
                  つぎへ
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {help && <Help onClose={() => setHelp(false)} hint={level.hint} />}
      {warpIntro && !help && !invIntro && (
        <WarpIntro
          onClose={() => {
            markSeen('warp');
            setWarpIntro(false);
          }}
        />
      )}
      {invIntro && !help && (
        <InvIntro
          onClose={() => {
            markSeen('inv');
            setInvIntro(false);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  // 最初のタップ・キーで BGM を始める（ブラウザは操作前の音を許さない）
  useEffect(() => {
    const go = () => startBgm();
    window.addEventListener('pointerdown', go, { once: true });
    window.addEventListener('keydown', go, { once: true });
    // 画面が裏に回ったら止める
    const vis = () => (document.hidden ? stopBgm() : startBgm());
    document.addEventListener('visibilitychange', vis);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('pointerdown', go);
      window.removeEventListener('keydown', go);
    };
  }, []);
  const [screen, setScreen] = useState<Screen>(() => {
    const i = ALL_LEVELS.findIndex((l) => l.id === QS.get('lv'));
    return i >= 0 ? { name: 'play', idx: i } : { name: 'home' };
  });
  const [stars, setStars] = useState<Stars>(() => loadStars());
  if (screen.name === 'home') return <Home stars={stars} onPlay={(i) => setScreen({ name: 'play', idx: i })} />;
  return (
    <Game
      key={screen.idx}
      idx={screen.idx}
      onStars={setStars}
      onBack={() => setScreen({ name: 'home' })}
      onNext={() => setScreen({ name: 'play', idx: screen.idx + 1 })}
    />
  );
}
