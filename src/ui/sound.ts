// 効果音は WebAudio で合成する。BGM だけは Suno の曲（ファイル）。URL に ?mute を付けると鳴らさない。
import bgmUrl from '../assets/bgm/main.mp3';
let ctx: AudioContext | null = null;
let muted = false;
try {
  muted = new URLSearchParams(location.search).has('mute') || localStorage.getItem('kage-mute') === '1';
} catch {
  /* 保存領域が使えない環境 */
}

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  if (m) stopBgm();
  else startBgm();
  try {
    localStorage.setItem('kage-mute', m ? '1' : '0');
  } catch {
    /* 無視 */
  }
}

function ac(): AudioContext | null {
  if (muted) return null;
  try {
    ctx ??= new AudioContext();
    // iOS は電話などで 'interrupted' になることがある。running 以外ならいつでも戻す
    if (ctx.state !== 'running') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// 全部の音をひとつのマスター（コンプレッサー）に通す。連打や BGM との重なりで割れないようにする。
let master: GainNode | null = null;
let masterCtx: AudioContext | null = null;
function out(c: AudioContext): AudioNode {
  if (master && masterCtx === c) return master;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.knee.value = 24;
  comp.ratio.value = 6;
  comp.attack.value = 0.004;
  comp.release.value = 0.18;
  master = c.createGain();
  master.gain.value = 4.2;
  master.connect(comp).connect(c.destination);
  masterCtx = c;
  return master;
}

// 同じ種類の音は短い間隔で重ねない（足音の連打など）
const lastAt: Record<string, number> = {};
function gate(key: string, ms: number): boolean {
  const n = performance.now();
  if (n - (lastAt[key] ?? -1e9) < ms) return false;
  lastAt[key] = n;
  return true;
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, at = 0, slide = 0, soft = 0) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  if (soft) {
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = soft;
    o.connect(lp).connect(g);
  } else o.connect(g);
  g.connect(out(c));
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

const buzz = (ms: number) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* 無視 */
  }
};

export const sfx = {
  step: () => {
    if (!gate('step', 55)) return;
    tone(480 + Math.random() * 50, 0.08, 'triangle', 0.07, 0, 0, 2400);
  },
  blocked: () => {
    if (gate('blocked', 120)) tone(150, 0.14, 'triangle', 0.1, 0, -40, 900);
    buzz(25);
  },
  plateOn: () => {
    tone(660, 0.12, 'sine', 0.09);
    tone(990, 0.16, 'sine', 0.06, 0.07);
  },
  doorOpen: () => tone(320, 0.22, 'triangle', 0.07, 0, 380, 1600),
  doorClose: () => tone(560, 0.22, 'triangle', 0.07, 0, -300, 1600),
  record: () => {
    tone(880, 0.35, 'sine', 0.08, 0, -600);
    tone(660, 0.35, 'triangle', 0.05, 0.05, -400, 2000);
    buzz(40);
  },
  win: () => {
    [523, 659, 784, 1047].forEach((f, i) => {
      tone(f, 0.34, 'triangle', 0.09, i * 0.1, 0, 3200);
      tone(f * 2, 0.22, 'sine', 0.03, i * 0.1 + 0.02);
    });
    tone(1319, 0.6, 'sine', 0.05, 0.42);
    buzz(80);
  },
  undo: () => {
    if (gate('undo', 60)) tone(400, 0.09, 'sine', 0.06, 0, -120);
  },
};

// ---------------------------------------------------------------------------
// BGM: Suno で作った曲（src/assets/bgm/main.mp3）を <audio> でループする。
// 開いたら鳴らし（ブラウザが止めたら最初のタップで）、ミュート・画面が裏に回ると止まる。

const BGM_VOLUME = 0.35; // 曲のファイル自体を 2026-12-16 に 0.6 倍へ下げた（iPhone の Safari は volume を無視するため）
let bgmEl: HTMLAudioElement | null = null;
let bgmOn = false;

function bgmAudio(): HTMLAudioElement | null {
  if (bgmEl) return bgmEl;
  try {
    bgmEl = new Audio(bgmUrl);
    bgmEl.loop = true;
    bgmEl.preload = 'auto';
    bgmEl.volume = BGM_VOLUME;
    return bgmEl;
  } catch {
    return null;
  }
}

export function startBgm() {
  if (muted || bgmOn) return;
  const a = bgmAudio();
  if (!a) return;
  bgmOn = true;
  void a.play().catch(() => {
    // 操作の前など、ブラウザが再生を許さないときは次のタップで試し直す
    bgmOn = false;
  });
}

export function stopBgm() {
  bgmOn = false;
  bgmEl?.pause();
}
