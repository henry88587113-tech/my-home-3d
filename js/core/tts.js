// 🏠 우리 집 · 일상 3D — AI 안내 듣기 (0원 브라우저 TTS · 천천히 모드 0.75배속)
// · 한국어(ko-KR) · English(en-US)를 학습 언어에 맞춰 또박또박 읽어 줍니다.
// · 음성이 없는 기기에서도 게임이 막히지 않도록 조용히 false 를 돌려줍니다.
const LANG_TAG = { ko: 'ko-KR', en: 'en-US' };

export function ttsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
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
  try { if (ttsSupported()) window.speechSynthesis.cancel(); } catch (_) {}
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
  try { window.__mhLastTts = { text: clean, lang: langTag, rate, tag: opts.tag || '', ts: Date.now() }; try { window.__rlLastTts = window.__mhLastTts; } catch (_) {} } catch (_) {}
  if (!clean || !ttsSupported()) return Promise.resolve(false);
  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const u = new window.SpeechSynthesisUtterance(clean);
      u.lang = langTag;
      u.rate = rate;
      u.pitch = opts.pitch ?? 1.05;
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
