// 動きの点検用のキー（URL に ?test を付けたときだけ）。点検表（docs/quality-check-2026-12-16.md）の M1〜M5 で使う。
//   f: 動きを止める／動かす   .: 止めたまま 1 コマ（1/60 秒）進める   x: ふつう → 1/4 のスロー → ふつう（s は下へ動くキーなので x）
// CSS のアニメーションとトランジションを document.getAnimations() でまとめて止め・進め・遅くする。
let frozen = false;
let rate = 1;

function apply() {
  for (const a of document.getAnimations()) {
    a.playbackRate = rate;
    if (frozen) a.pause();
    else if (a.playState === 'paused') a.play();
  }
}

export function installTestKeys() {
  if (!new URLSearchParams(location.search).has('test')) return;
  // 止めている間に始まった動きも止める
  new MutationObserver(() => {
    if (frozen || rate !== 1) requestAnimationFrame(apply);
  }).observe(document.body, { subtree: true, childList: true, attributes: true });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'f') {
      frozen = !frozen;
      apply();
    } else if (e.key === '.' && frozen) {
      for (const a of document.getAnimations()) {
        const t = a.currentTime;
        if (typeof t === 'number') a.currentTime = t + 1000 / 60;
      }
    } else if (e.key === 'x') {
      rate = rate === 1 ? 0.25 : 1;
      apply();
    }
  });
}
