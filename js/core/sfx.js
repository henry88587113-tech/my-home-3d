// 🏠 우리 집 · 일상 3D — Web Audio 효과음 (영수증 팡파레 · 반짝임 · 버튼 · 부드러운 안내음 · 버스 출발)
// · 외부 오디오 파일 0개 — 0원 · 오프라인 동작. 실패해도 게임에는 영향 없음.
let ctx = null;
let muted = false;
try { muted = localStorage.getItem('mh3d_muted') === '1'; } catch (_) {}

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { ctx = new C(); } catch (_) { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
export function isMuted() { return muted; }
export function setMuted(v) { muted = !!v; try { localStorage.setItem('mh3d_muted', muted ? '1' : '0'); } catch (_) {} }

function tone(freq, start, dur, { type = 'sine', gain = 0.14 } = {}) {
  const a = ac(); if (!a || muted) return;
  try {
    const o = a.createOscillator(); const g = a.createGain();
    o.type = type; o.frequency.value = freq;
    const t0 = a.currentTime + start;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  } catch (_) {}
}
export function sfxCorrect() {
  tone(660, 0, 0.1, { type: 'sine', gain: 0.12 });
  tone(880, 0.08, 0.14, { type: 'sine', gain: 0.12 });
  tone(1320, 0.17, 0.14, { type: 'triangle', gain: 0.08 });
}
export function sfxSparkle() {
  [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, i * 0.055, 0.16, { type: 'sine', gain: 0.055 }));
}
export function sfxSoft() { tone(520, 0, 0.12, { type: 'sine', gain: 0.07 }); tone(440, 0.1, 0.16, { type: 'sine', gain: 0.06 }); }
export function sfxFanfare() {
  const notes = [523, 523, 523, 659, 784, 1046, 1318];
  const times = [0, 0.12, 0.24, 0.36, 0.5, 0.66, 0.86];
  notes.forEach((f, i) => tone(f, times[i], i === notes.length - 1 ? 0.7 : 0.18, { type: 'triangle', gain: 0.15 }));
  [523, 659, 784, 1046].forEach((f) => tone(f, 1.0, 0.85, { type: 'sine', gain: 0.11 }));
}
export function sfxTap() { tone(720, 0, 0.05, { type: 'square', gain: 0.045 }); }
export function sfxPop() { tone(880, 0, 0.08, { type: 'triangle', gain: 0.1 }); tone(1174, 0.06, 0.1, { type: 'triangle', gain: 0.08 }); }
export function sfxCoins() {
  [1318, 1568, 1976, 2637].forEach((f, i) => tone(f, i * 0.06, 0.14, { type: 'triangle', gain: 0.075 }));
}
export function sfxBus() {
  tone(180, 0, 0.35, { type: 'sawtooth', gain: 0.05 });
  tone(140, 0.3, 0.5, { type: 'sawtooth', gain: 0.045 });
  tone(220, 0.9, 0.16, { type: 'square', gain: 0.05 });
}
