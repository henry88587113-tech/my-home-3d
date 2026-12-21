// 🏠 우리 집 · 일상 3D — AI 안내 듣기 (성우 음성 neural TTS 1순위 · 브라우저 TTS 자동 폴백)
// · 1순위: younggo-voice-api 성우 음성 (한국어 ko-KR-SunHiNeural · English en-US-JennyNeural · 0원)
// · 3초 타임아웃·오프라인·오류 → 즉시 브라우저 내장 speechSynthesis 폴백 (게임이 막히지 않음)
// · 천천히 모드 0.75배속 → 성우 서버 rate 파라미터(-25%)로 반영
import { neuralSpeak, stopNeural } from './neural-tts.js?v=20261221-ctrl1';

const LANG_TAG = { ko: 'ko-KR', en: 'en-US' };
let seq = 0;

export function ttsSupported() {
  if (typeof window === 'undefined') return false;
  const browser = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  return browser || typeof fetch === 'function';
}

export function pickVoice(langTag) {
  try {
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const pref = langTag === 'ko-KR' ? /^ko/i : /^en[-_]US/i;
    const exact = voices.find((v) => pref.test(v.lang) && /Google|Samantha|Microsoft|Yuna|Heami|Jenny/i.test(v.name));
    if (exact) return exact;
    const any = voices.find((v) => pref.test(v.lang));
    if (any) return any;
    if (langTag === 'en-US') return voices.find((v) => /^en/i.test(v.lang)) || null;
    return null;
  } catch (_) { return null; }
}

export function stopSpeak() {
  seq += 1;
  try { stopNeural(); } catch (_) {}
  try { if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (_) {}
}

/** 2순위: 브라우저 내장 음성 (기존 동작 그대로 — 성우 음성 실패 시 즉시 폴백) */
function browserSpeak(clean, langTag, rate, pitch, alive) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') { resolve(false); return; }
    if (!alive()) { resolve(false); return; }
    try {
      window.speechSynthesis.cancel();
      const u = new window.SpeechSynthesisUtterance(clean);
      u.lang = langTag;
      u.rate = rate;
      u.pitch = pitch ?? 1.05;
      u.volume = 1;
      const v = pickVoice(langTag);
      if (v) u.voice = v;
      let done = false;
      const finish = (ok) => { if (done) return; done = true; resolve(ok); };
      u.onend = () => finish(true);
      u.onerror = () => finish(false);
      window.speechSynthesis.speak(u);
      // 일부 브라우저(헤드리스·음성 없음)는 onend 가 오지 않음 → 글자 수 기준으로 안전 종료
      const guard = Math.min(14000, 1200 + (clean.length * 260) / Math.max(0.5, rate));
      setTimeout(() => finish(true), guard);
    } catch (_) { resolve(false); }
  });
}

/**
 * @param {string} text
 * @param {'ko'|'en'} lang
 * @param {{rate?: number, pitch?: number, tag?: string}} opts  rate 0.75 = 천천히 모드
 * @returns {Promise<boolean>} 실제 발화를 시작했으면 true
 */
export function speak(text, lang = 'ko', opts = {}) {
  const clean = String(text || '').replace(/[🏙️🔊🇰🇷🇺🇸👇]/g, '').trim();
  const rate = Number(opts.rate) || 1;
  const langTag = LANG_TAG[lang] || 'ko-KR';
  const meta = { text: clean, lang: langTag, rate, tag: opts.tag || '', ts: Date.now(), engine: '' };
  try { window.__mhLastTts = meta; try { window.__rlLastTts = meta; } catch (_) {} } catch (_) {}
  if (!clean) return Promise.resolve(false);

  stopSpeak(); // 이전 성우 음성·브라우저 음성 모두 중단 (겹침 방지)
  const my = ++seq;
  const alive = () => my === seq;

  return (async () => {
    // 1순위: 성우 음성 (younggo-voice-api)
    let result = 'failed';
    const onPlay = () => { try { meta.engine = 'neural'; } catch (_) {} };
    try { result = await neuralSpeak(clean, { lang: langTag, rate, pitch: opts.pitch, onPlay }); } catch (_) { result = 'failed'; }
    if (!alive() || result === 'cancelled') return false;
    if (result === 'neural') {
      try { meta.engine = 'neural'; } catch (_) {}
      return true;
    }
    if (result === 'empty') return false;
    // 2순위: 브라우저 내장 음성 — 오프라인·타임아웃·오류 시 즉시 폴백
    try { meta.engine = 'browser'; } catch (_) {}
    return await browserSpeak(clean, langTag, rate, opts.pitch, alive);
  })();
}
