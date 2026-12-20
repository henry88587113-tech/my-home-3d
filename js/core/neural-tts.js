// 🎙️ 공용 성우 음성(neural TTS) 재생 엔진 — 0원 younggo-voice-api (Edge-TTS) · PLAY ON 3D 4곳 공통
//
//   GET https://younggo-voice-api.vercel.app/api/tts?text=...&voice=...&rate=...  → audio/mpeg (MP3)
//
// · 1순위 성우: 한국어 ko-KR-SunHiNeural (선희) · 영어 en-US-JennyNeural (Jenny)
//   (ko-KR-JiMinNeural 은 502 이력이 있어 사용하지 않습니다)
// · rate 는 서버가 그대로 반영합니다 (0.75배속 → rate=-25%). 혹시 서버가 rate 를 거부하면(400 invalid_rate)
//   rate 없이 다시 받아 <audio>.playbackRate 로 속도를 맞춥니다(안전망).
// · 같은 문장은 메모리 캐시(Map)에 MP3 Blob 을 담아 두어 두 번째부터 0ms 즉시 재생 + 트래픽 절약.
// · 모바일/Safari 자동재생 안전: 공용 <audio playsinline> 1개를 계속 재사용하고,
//   첫 사용자 제스처(pointerdown/touchstart/keydown)에서 무음 WAV 를 재생해 오디오 잠금을 미리 풀어 둡니다.
// · 요청 타임아웃 3초 · 오프라인/HTTP 오류/재생 거부 → 'failed' 를 돌려주고, 부른 쪽(tts.js)이
//   즉시 브라우저 내장 speechSynthesis 로 폴백합니다.
// · stopNeural(): 진행 중인 재생을 끊고, 뒤늦게 도착한 응답은 재생하지 않습니다(소리 겹침 방지).
//   (이미 보낸 요청은 그냥 캐시에 남겨 두어 다음 같은 문장이 즉시 재생되게 합니다)
//
//   neuralSpeak(text, { lang, rate }) → 'neural' | 'failed' | 'cancelled' | 'empty'

export const NEURAL_TTS_API = 'https://younggo-voice-api.vercel.app/api/tts';
export const NEURAL_VOICES = {
  ko: 'ko-KR-SunHiNeural', // 선희 · 한국어 여성 (자연스러운 대화체)
  en: 'en-US-JennyNeural', // Jenny · 영어 여성 (친근한 대화체)
};
export const NEURAL_TIMEOUT_MS = 3000;
export const NEURAL_CACHE_LIMIT = 48;
const MAX_TEXT = 480; // 서버 한도 500자 — 여유를 두고 문장 단위로 나눔
const SILENT_UNLOCK_MS = 800;

const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{1F1E6}-\u{1F1FF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}]/gu;

const blobCache = new Map(); // key → { blob, playbackRate }
const inflight = new Map(); // key → Promise<{ blob, playbackRate }>

let audioEl = null;
let silentUrl = null;
let seq = 0;
let current = null; // { token, playing, cancelPlay }
let unlockBound = false;

/* ────────────────────────────── 언어·속도 → 성우/파라미터 ────────────────────────────── */

/** 'ko' | 'en' | 'ko-KR' | 'en-US' … → 'ko-KR' | 'en-US' */
export function langTagOf(lang) {
  const v = String(lang || 'ko').toLowerCase();
  return v === 'en' || v.startsWith('en-') ? 'en-US' : 'ko-KR';
}

/** 문장에 맞는 성우 이름 (한국어 ↔ 영어) */
export function voiceOf(lang, text = '') {
  const tag = langTagOf(lang);
  if (tag === 'en-US') {
    // 영어 발화 안에 한국어가 절반 이상이면 한국어 성우가 자연스럽다
    const hangul = (String(text).match(/[\uac00-\ud7a3]/g) || []).length;
    const latin = (String(text).match(/[A-Za-z]/g) || []).length;
    if (hangul > 0 && hangul * 2 >= latin + hangul) return NEURAL_VOICES.ko;
    return NEURAL_VOICES.en;
  }
  return NEURAL_VOICES.ko;
}

/** 0.75 → '-25%', 1 → '+0%' (Edge-TTS rate 형식 · 서버 정규식 ^[+-]\d{1,3}%$) */
export function rateToPercent(rate) {
  const r = Math.max(0.5, Math.min(1.5, Number(rate) || 1));
  const pct = Math.round((r - 1) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}

/** 음성으로 읽지 않아도 되는 이모지·제어문자를 걷어 낸다 */
export function cleanForSpeech(text) {
  return String(text || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(EMOJI_RE, ' ')
    .replace(/[★☆♥♡]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 480자 초과 문장은 문장부호 → 쉼표 → 공백 순으로 끊는다 (게임 문장은 대부분 한 덩어리) */
function chunkText(text, max = MAX_TEXT) {
  if (text.length <= max) return [text];
  const out = [];
  let rest = text;
  while (rest.length > max) {
    const win = rest.slice(0, max);
    let cut = -1;
    for (const mark of ['. ', '! ', '? ', '。', '！', '？', '\n', ', ', ' ']) {
      const at = win.lastIndexOf(mark);
      if (at > cut) cut = at + mark.length;
    }
    if (cut < max * 0.4) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out.filter(Boolean);
}

/* ────────────────────────────── 공용 오디오 엘리먼트 · 자동재생 잠금 해제 ────────────────────────────── */

function getAudioEl() {
  if (audioEl) return audioEl;
  if (typeof Audio === 'undefined') return null;
  const el = new Audio();
  el.preload = 'auto';
  el.setAttribute('playsinline', '');
  el.playsInline = true;
  audioEl = el;
  return el;
}

/** 무음 WAV(0.25초) — 사용자 제스처 안에서 재생해 오디오 잠금을 푸는 용도 */
function silentWavUrl() {
  if (silentUrl) return silentUrl;
  const sr = 8000;
  const n = Math.floor(sr * 0.25);
  const buf = new ArrayBuffer(44 + n);
  const view = new DataView(buf);
  const put = (offset, text) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };
  put(0, 'RIFF');
  view.setUint32(4, 36 + n, true);
  put(8, 'WAVE');
  put(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sr, true);
  view.setUint32(28, sr, true);
  view.setUint16(32, 1, true); // block align
  view.setUint16(34, 8, true); // 8bit
  put(36, 'data');
  view.setUint32(40, n, true);
  const bytes = new Uint8Array(buf);
  bytes.fill(128, 44); // 8bit 무음
  silentUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
  return silentUrl;
}

/**
 * 첫 사용자 제스처 안에서 부르면 공용 <audio> 의 자동재생 잠금을 미리 풀어 둔다.
 * (사용자 제스처 밖에서 불려도 조용히 무시되므로 안심하고 불러도 됩니다)
 */
export function unlockAudio() {
  if (typeof window === 'undefined') return;
  try {
    const el = getAudioEl();
    if (!el) return;
    if (current && current.playing) return;
    if (el.dataset.unlocked === '1') return;
    el.loop = true;
    el.src = silentWavUrl();
    const p = el.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        el.dataset.unlocked = '1';
        // 잠금 해제는 됐으니 잠깐 뒤 조용히 멈춘다(재생 중이면 건드리지 않음)
        setTimeout(() => {
          if (current && current.playing) return;
          try { if (el.src === silentWavUrl()) el.pause(); } catch (_) {}
        }, SILENT_UNLOCK_MS);
      }).catch(() => {});
    }
  } catch (_) { /* noop */ }
}

/** 페이지 어디를 처음 누르든 그 순간 오디오 잠금을 미리 풀어 둔다 */
function bindAutoUnlock() {
  if (unlockBound || typeof window === 'undefined' || !window.addEventListener) return;
  unlockBound = true;
  const onGesture = () => { unlockAudio(); };
  try {
    ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => {
      window.addEventListener(ev, onGesture, { capture: true, passive: true, once: true });
    });
  } catch (_) {
    ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => {
      try { window.addEventListener(ev, onGesture, true); } catch (__) {}
    });
  }
}
bindAutoUnlock();

/* ────────────────────────────── 요청 · 메모리 캐시 ────────────────────────────── */

function cacheKey(text, voice, ratePct) {
  return `${voice}|${ratePct}|${text}`;
}

function cacheGet(key) {
  const hit = blobCache.get(key);
  if (hit) {
    // 최근 사용으로 올려 둔다 (LRU)
    blobCache.delete(key);
    blobCache.set(key, hit);
  }
  return hit || null;
}

function cacheSet(key, clip) {
  if (blobCache.size >= NEURAL_CACHE_LIMIT && !blobCache.has(key)) {
    blobCache.delete(blobCache.keys().next().value);
  }
  blobCache.set(key, clip);
}

function buildUrl(text, voice, ratePct) {
  const params = new URLSearchParams();
  params.set('text', text);
  params.set('voice', voice);
  if (ratePct) params.set('rate', ratePct);
  return `${NEURAL_TTS_API}?${params.toString()}`;
}

async function fetchClip(chunk, lang, rate, timeoutMs) {
  const voice = voiceOf(lang, chunk);
  const ratePct = rateToPercent(rate);
  const key = cacheKey(chunk, voice, ratePct);
  const hit = cacheGet(key);
  if (hit) return hit;
  const running = inflight.get(key);
  if (running) return running;

  const task = (async () => {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : 0;
    try {
      const headers = { Accept: 'audio/mpeg' };
      let res = await fetch(buildUrl(chunk, voice, ratePct), { mode: 'cors', signal: ctrl && ctrl.signal, headers });
      let playbackRate = 1;
      if (res.status === 400) {
        // 서버가 rate 를 거부하면(미지원) rate 없이 다시 받아 playbackRate 로 속도를 맞춘다
        let errName = '';
        try { const j = await res.clone().json(); errName = j && j.error; } catch (_) {}
        if (errName === 'invalid_rate') {
          res = await fetch(buildUrl(chunk, voice, ''), { mode: 'cors', signal: ctrl && ctrl.signal, headers });
          playbackRate = Math.max(0.5, Math.min(1.25, Number(rate) || 1)); // 예: 0.75배속 → playbackRate 0.75
        }
      }
      if (!res.ok) {
        const err = new Error(`tts_http_${res.status}`);
        err.status = res.status;
        throw err;
      }
      const ct = res.headers.get('content-type') || '';
      if (ct && !/audio/i.test(ct)) throw new Error('tts_not_audio');
      const blob = await res.blob();
      if (!blob || blob.size < 256) throw new Error('tts_empty');
      const clip = { blob, playbackRate };
      cacheSet(key, clip);
      return clip;
    } finally {
      if (timer) clearTimeout(timer);
      inflight.delete(key);
    }
  })();

  inflight.set(key, task);
  task.catch(() => {}); // 실패는 부른 쪽이 받는다 (Unhandled rejection 방지)
  return task;
}

/* ────────────────────────────── 재생 · 중단 ────────────────────────────── */

function playClip(clip, state) {
  return new Promise((resolve) => {
    const el = getAudioEl();
    if (!el) { resolve(false); return; }
    let url = '';
    let settled = false;
    let guardTimer = 0;

    const cleanup = () => {
      if (guardTimer) clearTimeout(guardTimer);
      guardTimer = 0;
      el.onended = null;
      el.onerror = null;
      el.onloadedmetadata = null;
      try { if (url) URL.revokeObjectURL(url); } catch (_) {}
      if (state.cancelPlay === cancel) state.cancelPlay = null;
      state.playing = false;
    };
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(ok);
    };
    const cancel = () => {
      try { el.pause(); } catch (_) {}
      finish(false);
    };
    const armGuard = () => {
      if (guardTimer) clearTimeout(guardTimer);
      const rate = clip.playbackRate || 1;
      const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 12;
      // 오디오 길이의 1.5배 + 1.5초 안에 onended 가 안 오면 안전 종료 (헤드리스·일부 기기)
      guardTimer = setTimeout(() => finish(true), Math.min(30000, (dur * 1000) / rate + 1500));
    };

    state.playing = true;
    state.cancelPlay = cancel;

    try {
      el.loop = false;
      try { el.pause(); } catch (_) {}
      url = URL.createObjectURL(clip.blob);
      el.src = url;
      el.defaultPlaybackRate = clip.playbackRate || 1;
      el.playbackRate = clip.playbackRate || 1;
      el.onended = () => finish(true);
      el.onerror = () => finish(false);
      el.onloadedmetadata = armGuard;
      armGuard();
      const p = el.play();
      if (p && typeof p.then === 'function') p.catch(() => finish(false));
    } catch (_) {
      finish(false);
    }
  });
}

/**
 * 성우 음성으로 읽는다.
 * @param {string} text
 * @param {{lang?: string, rate?: number, timeoutMs?: number, onPlay?: () => void}} opts
 * @returns {Promise<'neural'|'failed'|'cancelled'|'empty'>}
 */
export async function neuralSpeak(text, opts = {}) {
  const { lang = 'ko', rate = 1, timeoutMs = NEURAL_TIMEOUT_MS, onPlay } = opts || {};
  const clean = cleanForSpeech(text);
  if (!clean) return 'empty';
  if (typeof fetch !== 'function' || typeof Audio === 'undefined') return 'failed';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'failed'; // 오프라인 → 즉시 폴백

  stopNeural(); // 이전 재생 중단 (소리 겹침 방지)
  const token = ++seq;
  const state = { token, playing: false, cancelPlay: null, started: false };
  current = state;
  unlockAudio(); // 지금이 사용자 제스처 안이면 오디오 잠금을 미리 풀어 둔다

  const chunks = chunkText(clean);
  for (let i = 0; i < chunks.length; i += 1) {
    if (current !== state || seq !== token) return 'cancelled';
    let clip;
    try {
      clip = await fetchClip(chunks[i], lang, rate, timeoutMs);
    } catch (_) {
      if (current !== state || seq !== token) return 'cancelled';
      return 'failed';
    }
    if (current !== state || seq !== token) return 'cancelled';
    if (!state.started) {
      state.started = true;
      try { onPlay?.(); } catch (_) {}
    }
    const ok = await playClip(clip, state);
    if (current !== state || seq !== token) return 'cancelled';
    if (!ok) return 'failed';
  }
  if (current !== state || seq !== token) return 'cancelled';
  current = null;
  return 'neural';
}

/** 재생 중인 성우 음성을 즉시 멈춘다 (겹침 방지) */
export function stopNeural() {
  seq += 1;
  const st = current;
  current = null;
  if (st) {
    st.cancelPlay?.(); // 재생 중이면 멈추고 대기 중인 playClip 을 풀어 준다
    st.cancelPlay = null;
  }
  try {
    if (audioEl) {
      audioEl.onended = null;
      audioEl.onerror = null;
      audioEl.onloadedmetadata = null;
      audioEl.pause();
    }
  } catch (_) { /* noop */ }
}

/** QA·디버그용: 캐시된 문장 수 */
export function neuralCacheSize() {
  return blobCache.size;
}
