import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { type Dir, parse } from './game/engine';
import { ALL_LEVELS, WORLDS } from './game/levels';
import { endLoop, newPlay, onPlate, type Play, step, timeOf, undoStep } from './game/play';
import { doorOpen, ghostMasks, plateBit } from './game/engine';
import { IMG } from './ui/assets';
import solutions from './game/solutions.json';
import { BoardView, Minimap, viewOf } from './ui/Board';
import { isMuted, setMuted, sfx, startBgm, stopBgm } from './ui/sound';
import { clearStars, hasSeen, loadCleared, loadLast, markSeen, saveCleared, saveLast } from './ui/storage';

const QS = new URLSearchParams(location.search);
/** 確認用: ?all で全面を開く、?lv=2-1 でその面から始める */
const UNLOCK_ALL = QS.has('all');

type Screen = { name: 'home' } | { name: 'levels' } | { name: 'play'; idx: number };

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

/** 次にやる面 = まだクリアしていない最初の面（全部終わっていたら最後に遊んだ面） */
function nextIndex(cleared: Set<string>): number {
  const i = ALL_LEVELS.findIndex((l) => !cleared.has(l.id));
  if (i >= 0) return i;
  const j = ALL_LEVELS.findIndex((l) => l.id === loadLast());
  return j >= 0 ? j : 0;
}

/** タイトル。にゃんどくと同じく「つづきから」と「ステージ一覧」の 2 つのボタン（2026-12-16 作り手の頼み） */
function Home({ cleared, onPlay, onLevels }: { cleared: Set<string>; onPlay: (i: number) => void; onLevels: () => void }) {
  const nextIdx = nextIndex(cleared);
  const next = ALL_LEVELS[nextIdx];
  const started = cleared.size > 0;
  const [settings, setSettings] = useState(false);
  return (
    <div className="home">
      <button className="round home-gear" onClick={() => setSettings(true)} aria-label="設定">
        ⚙
      </button>
      {settings && <Settings onClose={() => setSettings(false)} />}
      <div className="home-hero title-hero">
        <div className="home-chars" aria-hidden>
          <img className="hc hc-hero" src={IMG.hero} alt="" draggable={false} />
          <img className="hc hc-ghost" src={IMG.ghost} alt="" draggable={false} />
          <img className="hc hc-exit" src={IMG.exit} alt="" draggable={false} />
        </div>
        <h1>かげループ</h1>
        <div className="home-buttons">
          <button className="primary go" onClick={() => onPlay(nextIdx)}>
            {started ? 'つづきから' : 'はじめる'}
            <small>
              {next.id} {next.name}
            </small>
          </button>
          <button className="go sub" onClick={onLevels}>
            ステージ一覧
          </button>
        </div>
        <p className="count">
          クリア {cleared.size} / {ALL_LEVELS.length}
        </p>
      </div>
    </div>
  );
}

/** ステージ一覧。縦一列で、一番下が 1-1。開いたら次の面を真ん中に。‹ でタイトルへ */
function Levels({ cleared, onPlay, onBack }: { cleared: Set<string>; onPlay: (i: number) => void; onBack: () => void }) {
  const nextIdx = nextIndex(cleared);
  const listRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>('.lv-row.next');
    if (!list) return;
    if (!row) {
      list.scrollTop = list.scrollHeight;
      return;
    }
    list.scrollTop = row.offsetTop - list.clientHeight / 2 + row.offsetHeight / 2;
  }, []);
  const starts: number[] = [];
  WORLDS.reduce((a, w) => (starts.push(a), a + w.levels.length), 0);
  return (
    <div className="levels">
      <header className="bar">
        <button className="round" onClick={onBack} aria-label="タイトルへもどる">
          ‹
        </button>
        <div className="title">ステージ一覧</div>
        <span className="round-spacer" aria-hidden />
      </header>
      <div className="lv-list" ref={listRef} aria-label="ステージ一覧（下から 1 面）">
        <div className="lv-goal" aria-hidden>
          <img src={IMG.exit} alt="" draggable={false} />
        </div>
        {WORLDS.map((w, wi) => ({ w, wi })).reverse().map(({ w, wi }) => {
          const wGot = w.levels.filter((l) => cleared.has(l.id)).length;
          return (
            <section key={w.name} className="world">
              <h2 className="world-label">
                <span>
                  {wi + 1}. {w.name}
                </span>
                <span className="world-got">
                  {wGot} / {w.levels.length}
                </span>
              </h2>
              {w.levels
                .map((lv, k) => ({ lv, i: starts[wi] + k }))
                .reverse()
                .map(({ lv, i }) => {
                  const done = cleared.has(lv.id);
                  const open = UNLOCK_ALL || i === 0 || cleared.has(ALL_LEVELS[i - 1].id) || done;
                  return (
                    <button key={lv.id} className={`lv-row${open ? '' : ' locked'}${i === nextIdx ? ' next' : ''}${done ? ' cleared' : ''}`} disabled={!open} onClick={() => onPlay(i)}>
                      <span className="lv-node" aria-hidden />
                      <b className="lv-id">{lv.id}</b>
                      <span className="lv-name">{lv.name}</span>
                      <span className="lv-done">{done ? '✓' : ''}</span>
                    </button>
                  );
                })}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** ホームの設定（ほかのパズルと同じ、右上の歯車から）。音と、記録の削除（テスト用）をここに置く。 */
/** 音の入切（ホームの設定と、遊んでいる最中の「あそびかた」の両方に置く） */
function SoundRow() {
  const [, force] = useState(0);
  return (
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
  );
}

function Settings({ onClose }: { onClose: () => void }) {
  return (
    <Modal label="設定" onClose={onClose}>
        <h3>設定</h3>
        <SoundRow />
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

/** ヒントのシート。この面のヒント・こたえ・あそびかたへの入口をまとめる */
function HintSheet({ hint, hasAnswer, onAnswer, onHelp, onClose }: { hint?: string; hasAnswer: boolean; onAnswer: () => void; onHelp: () => void; onClose: () => void }) {
  return (
    <Modal label="ヒント" onClose={onClose}>
        <h3>ヒント</h3>
        <p className="help-hint">
          {hint ?? 'どのスイッチを、いつ、だれが押さえていれば扉が開いているか。出口までの道を後ろから考えてみよう。'}
        </p>
        <div className="hint-btns">
          <button onClick={onAnswer} disabled={!hasAnswer}>
            こたえをみる
          </button>
          <button onClick={onHelp}>あそびかた</button>
        </div>
        <button className="primary sheet-close" onClick={onClose}>
          とじる
        </button>
    </Modal>
  );
}

function Help({ onClose }: { onClose: () => void }) {
  return (
    <Modal label="あそびかた" onClose={onClose}>
        <h3>あそびかた</h3>
        <ul>
          <li>1 ループは決まった手数。<b>盤をスワイプ</b>した向きに 1 マス進む。<b>盤を軽くタップ</b>すると、その場で 1 手待つ。</li>
          <li>
            「<b>かげにする</b>」を押すか手数を使い切ると、あなたの動きが<b>かげ</b>になって、次のループで同じ時刻に同じ道を歩く。かげは終わった場所に立ち続ける。
          </li>
          <li>「もどす」で 1 手もどる。ループの頭でもどすと、直前のかげが自分の動きに戻る。「最初から」で全部やり直し。</li>
          <li>
            <b>スイッチ</b>（床の丸）にかげか自分が乗っている間だけ、同じ色の<b>扉</b>が開く。
          </li>
          <li>
            <b>しましまの扉</b>は逆。同じ色のスイッチが<b>空いている間だけ</b>開く。
          </li>
          <li>かげは自分にぶつからない。出口に着けばクリア。使えるループの数と、1 ループの手数は面ごとに決まっている（上に「あと◯回」「あと◯手」）。最後のループは かげにできない。</li>
          <li>かげの<b>次の一歩</b>は盤に小さな番号で出る。</li>
          <li>こまったら「<b>ヒント</b>」。こたえも そこから見られる。左上の ‹ で面えらびへ。</li>
          <li className="keys">キー: 矢印/WASD 移動・Space 待つ・E かげにする・Z もどす・H ヒント</li>
        </ul>
        <SoundRow />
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

function Game({ idx, onBack, onCleared, onNext }: { idx: number; onBack: () => void; onCleared: (c: Set<string>) => void; onNext: () => void }) {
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
  const [hintOpen, setHintOpen] = useState(false);
  const sol = (solutions as Record<string, number[][]>)[level.id] ?? null;
  const [toast, setToast] = useState('');
  const [flash, setFlash] = useState(0);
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
      const r = step(b, cur, d, level.par);
      if (r.kind === 'blocked') {
        if (cur.won) return true;
        sfx.blocked();
        setShake(true);
        window.setTimeout(() => setShake(false), 280);
        if (r.reason === 'time') say('このループの手数を使い切った。「かげにする」で次のループへ。');
        else if (r.reason === 'out') say('手数を使い切った。「もどす」か「最初から」でやり直そう。');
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
    [b, say, doorCells, level.par],
  );

  const doEndLoop = useCallback(() => {
    const cur = pRef.current;
    const next = endLoop(cur, level.par);
    if (next === cur) return;
    sfx.record();
    setFlash((n) => n + 1);
    pRef.current = next;
    setP(next);
  }, [level.par]);
  const doUndo = useCallback(() => {
    const cur = pRef.current;
    const next = undoStep(cur);
    if (next === cur) return;
    sfx.undo();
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
      onCleared(saveCleared(level.id));
    }
  }, [p.won, level, onCleared]);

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
      else if (e.key === 'h') setHintOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, doUndo, doEndLoop]);

  // スワイプ: 盤のあたりのどこでも。指が 22px 動いた時点で 1 マス進む（1 回のスワイプで 1 歩）
  // 短く軽いタップ（ほとんど動かさず、すぐ離す）は「待つ」（2026-12-16 から。待つボタンの代わり）
  const sw = useRef<{ x: number; y: number; id: number; done: boolean; at: number; far: boolean } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    sw.current = { x: e.clientX, y: e.clientY, id: e.pointerId, done: false, at: performance.now(), far: false };
  };
  const onMove = (e: React.PointerEvent) => {
    const s = sw.current;
    if (!s || s.done || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 10) s.far = true;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    s.done = true;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 4 : 3) : dy > 0 ? 2 : 1);
  };
  const onUp = (e: React.PointerEvent) => {
    const s = sw.current;
    sw.current = null;
    if (!s || s.done || s.far || s.id !== e.pointerId) return;
    if (Math.max(Math.abs(e.clientX - s.x), Math.abs(e.clientY - s.y)) >= 10) return;
    if (performance.now() - s.at > 350) return;
    // ミニマップや盤の上のボタンを押したときは待たない
    if ((e.target as HTMLElement | null)?.closest?.('button, a, .minimap')) return;
    move(0);
  };
  const onEnd = () => {
    sw.current = null;
  };

  const t = timeOf(p);
  const left = b.T - t;
  const loopsLeft = Math.max(0, level.par - p.loops + 1);
  const finalLoop = p.loops >= level.par;
  const last = idx === ALL_LEVELS.length - 1;

  // 盤の下の一言。1-1 だけは、いまの状態に合わせた手引き（かげの考え方を 1 歩ずつ）
  const tut = level.id === '1-1' && !p.won;
  const onSwitch = onPlate(b, p) !== 0;
  const guide = tut
    ? p.ghosts.length === 0
      ? onSwitch
        ? 'スイッチの上で「かげにする」。いまの動きが かげになって残る。'
        : '盤をスワイプすると その向きに あるく。まず青いスイッチまで。'
      : 'さっきの あなたが かげになって、スイッチを押さえている。扉をぬけて出口へ。'
    : '';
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
  const allClear = p.won && loadCleared().size >= ALL_LEVELS.length;

  return (
    <div className="play">
      <header className="bar">
        <button className="round" onClick={onBack} aria-label="もどる">
          ‹
        </button>
        <div className="title">
          <b>{level.id}</b> {level.name}
        </div>
        <span className="round-spacer" aria-hidden />
      </header>
      <div className="status">
        <span className={`pill${finalLoop ? ' last' : ''}`}>
          ループ あと <b>{loopsLeft}</b> 回
        </span>
        <span className="pill clock">
          残り手数 あと <b>{left}</b> 手
        </span>
      </div>

      <div className="stage-wrap" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onEnd} onPointerLeave={onEnd}>
        <div className="stage" ref={stageRef}>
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

      <div className="actions">
        <button onClick={doUndo} disabled={t === 0 && p.ghosts.length === 0} aria-label="一手もどす">
          <img className="ic-img" src={IMG.btnUndo} alt="" draggable={false} />もどす
        </button>
        <button className={armReset ? 'armed' : ''} onClick={doRestart} disabled={p.ghosts.length === 0 && t === 0} aria-label="最初から">
          <img className="ic-img" src={IMG.btnRestart} alt="" draggable={false} />
          {armReset ? 'もう一度' : '最初から'}
        </button>
        <button className={`ghost-btn${pulseGhost ? ' pulse' : ''}`} onClick={doEndLoop} disabled={t === 0 || finalLoop}>
          <img className="ic-img" src={IMG.btnGhost} alt="" draggable={false} />
          かげにする
        </button>
        <button onClick={() => setHintOpen(true)} aria-label="ヒント">
          <img className="ic-img" src={IMG.btnHint} alt="" draggable={false} />ヒント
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
          <button className="ans-close" onClick={() => setAns(null)} aria-label="こたえをとじる">
            ✕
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
            <h3>{last && allClear ? 'ぜんぶの面をクリア！' : 'クリア！'}</h3>
            {!last && (
              <p className="par">
                つぎ: <b>{ALL_LEVELS[idx + 1].id}</b> {ALL_LEVELS[idx + 1].name}
              </p>
            )}
            <div className="row">
              <button onClick={() => setP(newPlay(b))}>もういちど</button>
              {last ? (
                <button className="primary" onClick={onBack}>
                  ステージ一覧へ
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
      {hintOpen && (
        <HintSheet
          hint={level.hint}
          hasAnswer={!!sol}
          onAnswer={() => {
            setHintOpen(false);
            setAns(Math.min(p.ghosts.length, (sol?.length ?? 1) - 1));
          }}
          onHelp={() => {
            setHintOpen(false);
            setHelp(true);
          }}
          onClose={() => setHintOpen(false)}
        />
      )}
      {help && <Help onClose={() => setHelp(false)} />}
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
  // 開いたらすぐ BGM を鳴らす。ブラウザ（とくに iPhone の Safari）が操作前の音を止めたときは、最初のタップ・キーで鳴らす
  useEffect(() => {
    startBgm();
    const go = () => startBgm(); // 鳴っていれば何もしない
    const evs = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const;
    evs.forEach((e) => window.addEventListener(e, go));
    // 画面が裏に回ったら止める
    const vis = () => (document.hidden ? stopBgm() : startBgm());
    document.addEventListener('visibilitychange', vis);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      evs.forEach((e) => window.removeEventListener(e, go));
    };
  }, []);
  const [screen, setScreen] = useState<Screen>(() => {
    const i = ALL_LEVELS.findIndex((l) => l.id === QS.get('lv'));
    return i >= 0 ? { name: 'play', idx: i } : { name: 'home' };
  });
  const [cleared, setCleared] = useState<Set<string>>(() => loadCleared());
  const play = (i: number) => setScreen({ name: 'play', idx: i });
  if (screen.name === 'home') return <Home cleared={cleared} onPlay={play} onLevels={() => setScreen({ name: 'levels' })} />;
  if (screen.name === 'levels') return <Levels cleared={cleared} onPlay={play} onBack={() => setScreen({ name: 'home' })} />;
  return (
    <Game
      key={screen.idx}
      idx={screen.idx}
      onCleared={setCleared}
      onBack={() => setScreen({ name: 'levels' })}
      onNext={() => setScreen({ name: 'play', idx: screen.idx + 1 })}
    />
  );
}
