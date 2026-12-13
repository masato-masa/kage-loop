import { type Board as B, doorOpen, ghostMasks, plateBit } from '../game/engine';
import { ghostAt, type Play, timeOf } from '../game/play';
import { type ReactNode, useRef } from 'react';

import { IMG } from './assets';

export const LINK_COLORS = ['#59b4ff', '#ffb84d', '#7ee08a'];
const GHOST_HUES = ['#bfe6ff', '#ffe0b0', '#c9f5cf'];
// かげの絵は青白い。2 人目・3 人目は色相を回して見分ける。
const GHOST_FILTER = ['none', 'hue-rotate(150deg) saturate(1.3)', 'hue-rotate(-60deg) saturate(1.2)'];
/** 色だけに頼らないための形の目印（スイッチ・扉・タイムラインで共通） */
export const LINK_SHAPES = ['●', '▲', '■'];

/** 表示する範囲: 床のある範囲＋まわり少し（外側の壁の塊は描かない。規則には関係しない） */
export interface View {
  x0: number;
  y0: number;
  w: number;
  h: number;
}
const viewCache = new WeakMap<B, View>();
export function viewOf(b: B): View {
  const hit = viewCache.get(b);
  if (hit) return hit;
  let x0 = b.w, y0 = b.h, x1 = -1, y1 = -1;
  b.cells.forEach((c, i) => {
    if (c === '#') return;
    const x = i % b.w, y = Math.floor(i / b.w);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  });
  // まわりは 0.4 マスだけ壁を見せる（小数でよい。位置はすべて割合で置く）。
  // 上だけは 0.6 マス: 立ち絵はマスより 0.5 マスほど上にはみ出すので、上の段で頭が切れないように
  const P = 0.4;
  const PT = 0.6;
  const v = { x0: x0 - P, y0: y0 - PT, w: x1 - x0 + 1 + 2 * P, h: y1 - y0 + 1 + P + PT };
  viewCache.set(b, v);
  return v;
}

/** 時刻ごとに、かげが踏んでいるスイッチを並べた帯。普通の扉は光っている間、しましまの扉は暗い間あく。 */
export function Timeline({ b, p }: { b: B; p: Play }) {
  const t = Math.min(timeOf(p), b.T);
  const masks = ghostMasks(b, p.ghosts);
  const meBit = plateBit(b.cells[p.cur[p.cur.length - 1]]);
  const kinds = [0, 1, 2].filter((k) => b.cells.includes(String.fromCharCode(97 + k)));
  const inv = (k: number) => b.cells.includes(String.fromCharCode(49 + k));
  const norm = (k: number) => b.cells.includes(String.fromCharCode(65 + k));
  const cols = Array.from({ length: b.T }, (_, i) => i);
  return (
    <div className="timeline" style={{ ['--T' as string]: b.T }} aria-label={`のこり ${b.T - t} 手`}>
      <div className="tl-row tl-time">
        <span className="tl-head">⌛</span>
        <div className="tl-cells">
          {cols.map((i) => (
            <i key={i} className={i < t ? 'used' : i === t ? 'now' : ''} />
          ))}
        </div>
      </div>
      {kinds.map((k) => (
        <div key={k} className="tl-row" style={{ ['--lc' as string]: LINK_COLORS[k] }}>
          <span className="tl-head">
            <b>{LINK_SHAPES[k]}</b>
            {norm(k) && <i className="tl-door" title="扉" />}
            {inv(k) && <i className="tl-door inv" title="しましまの扉" />}
          </span>
          <div className="tl-cells">
            {cols.map((i) => {
              const ghostOn = (masks[i] & (1 << k)) !== 0;
              const meOn = i === t && (meBit & (1 << k)) !== 0;
              return <i key={i} className={`${ghostOn ? 'on' : ''}${meOn ? ' me' : ''}${i === t ? ' now' : ''}`} />;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// 盤が画面より広いときの全体図。いま見えている範囲を枠で示す。
export function Minimap({ b, p, t, vp }: { b: B; p: Play; t: number; vp: { l: number; w: number } }) {
  const S = 8;
  const v = viewOf(b);
  const at = (i: number) => ({ left: ((i % b.w) - v.x0) * S, top: (Math.floor(i / b.w) - v.y0) * S, width: S, height: S });
  const inView = (i: number) => {
    const x = i % b.w, y = Math.floor(i / b.w);
    return x + 1 > v.x0 && y + 1 > v.y0 && x < v.x0 + v.w && y < v.y0 + v.h;
  };
  const me = p.cur[p.cur.length - 1];
  return (
    <div className="minimap" aria-hidden>
      <div className="mm" style={{ width: v.w * S, height: v.h * S }}>
        {b.cells.map((c, i) => (!inView(i) ? null : c === '#' ? <i key={i} className="w" style={at(i)} /> : <i key={i} className="f" style={at(i)} />))}
        <i className="e" style={at(b.exit)} />
        {p.ghosts.map((g, gi) => (
          <i key={gi} className="gh" style={at(ghostAt(g, t))} />
        ))}
        <i className="me" style={at(me)} />
        <i className="vp" style={{ left: vp.l * v.w * S, width: vp.w * v.w * S, top: 0, height: v.h * S }} />
      </div>
    </div>
  );
}

export function BoardView({ b, p, shake, answer }: { b: B; p: Play; shake: boolean; answer?: number[] | null }) {
  const t = Math.min(timeOf(p), b.T);
  const masks = ghostMasks(b, p.ghosts);
  const me = p.cur[p.cur.length - 1];
  const occ = masks[t] | plateBit(b.cells[me]);
  const v = viewOf(b);
  const pct = (n: number, d: number) => `${(n * 100) / d}%`;
  const pos = (i: number) => ({ x: i % b.w, y: Math.floor(i / b.w) });
  // 目印は人の絵に隠れないよう、マスとは別に一番上の層に置く
  const marks: ReactNode[] = [];
  const mark = (k: number, i: number, dim = false) => {
    const { x, y } = pos(i);
    marks.push(
      <span
        key={`m${i}`}
        className={`link-mark${dim ? ' dim' : ''}`}
        style={{ left: pct(x - v.x0 + 0.03, v.w), top: pct(y - v.y0 + 0.03, v.h), width: pct(0.3, v.w), ['--lc' as string]: LINK_COLORS[k] }}
        aria-hidden
      >
        {LINK_SHAPES[k]}
      </span>,
    );
    return null;
  };

  // 向き: 最後に左右へ動いた向きを覚えておく（上下・待つでは変えない）
  const faceRef = useRef<Record<string, number>>({});
  const faceOf = (key: string, path: number[], upTo: number) => {
    for (let k = Math.min(upTo, path.length - 1); k > 0; k--) {
      const dx = (path[k] % b.w) - (path[k - 1] % b.w);
      if (dx === 1 || dx === -1) return (faceRef.current[key] = dx);
    }
    return faceRef.current[key] ?? 1;
  };

  const cells = b.cells.map((c, i) => {
    const { x, y } = pos(i);
    if (x + 1 <= v.x0 || y + 1 <= v.y0 || x >= v.x0 + v.w || y >= v.y0 + v.h) return null;
    const style = { left: pct(x - v.x0, v.w), top: pct(y - v.y0, v.h), width: pct(1, v.w), height: pct(1, v.h) };
    if (c === '#') return <div key={i} className="cell wall" style={style} />;
    if (i === b.exit)
      return (
        <div key={i} className="cell exit" style={style}>
          <img className="prop exit-img" src={IMG.exit} alt="" draggable={false} />
        </div>
      );
    if (c >= 'a' && c <= 'c') {
      const k = c.charCodeAt(0) - 97;
      const on = (occ & (1 << k)) !== 0;
      return (
        <div key={i} className={`cell floor plate${on ? ' on' : ''}`} style={{ ...style, ['--lc' as string]: LINK_COLORS[k] }}>
          <img className="prop plate-img" src={IMG.plate[k]} alt="" draggable={false} />
          {mark(k, i)}
        </div>
      );
    }
    if (c === 'w')
      return (
        <div key={i} className="cell floor warp" style={style}>
          <span className="warp-swirl" />
        </div>
      );
    if ((c >= 'A' && c <= 'C') || (c >= '1' && c <= '3')) {
      const inv = c >= '1' && c <= '3';
      const k = inv ? c.charCodeAt(0) - 49 : c.charCodeAt(0) - 65;
      const open = doorOpen(c, occ);
      return (
        <div key={i} className={`cell floor door${inv ? ' inv' : ''}${open ? ' open' : ''}`} style={{ ...style, ['--lc' as string]: LINK_COLORS[k] }}>
          <img className="prop gate-img" src={IMG.gate[k]} alt="" draggable={false} />
          {inv && <span className="inv-mark" />}
          {mark(k, i, open)}
        </div>
      );
    }
    return (
      <div key={i} className={`cell floor${i === b.start ? ' start' : ''}`} style={style}>
        {i === b.start && <img className="prop start-img" src={IMG.start} alt="" draggable={false} />}
      </div>
    );
  });

  const trailPoints = (g: number[]) => {
    const pts: string[] = [];
    let prev = -1;
    for (const q of g) {
      if (q === prev) continue;
      prev = q;
      const { x, y } = pos(q);
      pts.push(`${x + 0.5},${y + 0.5}`);
    }
    return pts.join(' ');
  };

  const entStyle = (i: number) => {
    const { x, y } = pos(i);
    return { width: pct(1, v.w), height: pct(1, v.h), transform: `translate(${(x - v.x0) * 100}%, ${(y - v.y0) * 100}%)` };
  };
  const meFace = faceOf('me', p.cur, p.cur.length - 1);

  return (
    <div className={`board${shake ? ' shake' : ''}`} style={{ aspectRatio: `${v.w} / ${v.h}`, ['--ratio' as string]: v.w / v.h, ['--w' as string]: v.w }}>
      {cells}
      <svg className="trails" viewBox={`${v.x0} ${v.y0} ${v.w} ${v.h}`} preserveAspectRatio="none" aria-hidden>
        {p.ghosts.map((g, gi) => (
          <polyline key={gi} points={trailPoints(g)} fill="none" stroke={GHOST_HUES[gi % 3]} strokeWidth="0.09" strokeDasharray="0.18 0.14" strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
        ))}
        {answer && <polyline points={trailPoints(answer)} fill="none" stroke="#ffd479" strokeWidth="0.14" strokeDasharray="0.05 0.2" strokeLinecap="round" strokeLinejoin="round" className="answer-line" />}
        <polyline points={trailPoints(p.cur)} fill="none" stroke="#fff1c9" strokeWidth="0.11" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
      </svg>
      {!p.won &&
        t < b.T &&
        p.ghosts.map((g, gi) => {
          const now = ghostAt(g, t);
          const nx = ghostAt(g, t + 1);
          if (nx === now) return null;
          return (
            <div key={`n${gi}`} className="ent ghost-next" style={entStyle(nx)} aria-hidden>
              <i style={{ ['--gc' as string]: GHOST_HUES[gi % 3] }}>{gi + 1}</i>
            </div>
          );
        })}
      {p.ghosts.map((g, gi) => {
        const f = faceOf(`g${gi}`, g, t);
        const born = gi === p.ghosts.length - 1 && t === 0;
        return (
          <div key={`${p.loops}-${gi}`} className={`ent ghost${born ? ' born' : ''}`} style={entStyle(ghostAt(g, t))}>
            <img className="sprite" src={IMG.ghost} alt="" draggable={false} style={{ filter: GHOST_FILTER[gi % 3], transform: f < 0 ? 'scaleX(-1)' : undefined }} />
            <i className="ghost-no">{gi + 1}</i>
          </div>
        );
      })}
      <div key={`me-${p.loops}`} className={`ent me${p.won ? ' won' : ''}`} style={entStyle(me)}>
        <img className="sprite" src={p.won ? IMG.heroCheer : IMG.hero} alt="" draggable={false} style={{ transform: meFace < 0 ? 'scaleX(-1)' : undefined }} />
      </div>
      {marks}
    </div>
  );
}
