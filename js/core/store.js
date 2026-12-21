// 🏠 우리 집 · 일상 3D — 0원 영구 저장소 (localStorage)
// · 스티커 도감(stickers) · 완료 미션(missionsDone) · 말한 문장 · 누적 놀이 시간 · 최근 기록(log)
// · 새로고침 · 앱을 껐다 켜도 그대로 남습니다. 서버·로그인·결제 0원.
import {
  MISSIONS, MISSION_MAP, ROOMS, ROOM_MAP, ACTIONS, TOTAL_MISSIONS, missionStepCount, missionTitle, buildSticker,
} from '../data/home.js?v=20261221-muse1';

const KEY = 'mh3d_v1';
const LANG_KEY = 'mh3d_learning_lang_v1';
const SLOW_KEY = 'mh3d_slow_v1';
const MAX_LOG = 400;
const MAX_BAG = 200;

function pad(n) { return String(n).padStart(2, '0'); }
export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function nowIso() { return new Date().toISOString(); }

function emptyState() {
  const t = nowIso();
  return {
    v: 1, createdAt: t, updatedAt: t,
    stickers: [], missionsDone: {},
    totals: { missions: 0, stickers: 0, sentences: 0, voice: 0, typed: 0, clicks: 0, rescues: 0, fails: 0, commands: 0, playMs: 0 },
    daily: {}, log: [],
  };
}

function normalize(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const out = Object.assign(base, raw);
  out.stickers = Array.isArray(raw.stickers) ? raw.stickers : [];
  out.missionsDone = raw.missionsDone && typeof raw.missionsDone === 'object' ? raw.missionsDone : {};
  out.totals = Object.assign(emptyState().totals, raw.totals || {});
  out.daily = raw.daily && typeof raw.daily === 'object' ? raw.daily : {};
  out.log = Array.isArray(raw.log) ? raw.log : [];
  return out;
}

export function loadState() {
  try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (_) { return emptyState(); }
}
export function saveState(s) {
  try { s.updatedAt = nowIso(); localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) { /* 저장 공간이 막혀도 게임은 계속 */ }
  return s;
}
export function resetAll() { const s = emptyState(); saveState(s); return s; }

/** [🔄 다시 도전하기] — 완료 미션(진행)만 비웁니다. 스티커 도감과 학습 기록은 그대로 남아요. */
export function resetChallenge() {
  const s = loadState();
  s.missionsDone = {};
  saveState(s);
  return s;
}

// ---------- 학습 언어 (🇰🇷 한국어(말문클릭) | 🇺🇸 English(영고)) ----------
export function getLearningLang() {
  try { const v = localStorage.getItem(LANG_KEY); if (v === 'en' || v === 'ko') return v; } catch (_) {}
  return 'ko';
}
export function setLearningLang(lang) {
  const v = lang === 'en' ? 'en' : 'ko';
  try { localStorage.setItem(LANG_KEY, v); } catch (_) {}
  return v;
}

// ---------- 천천히 모드 (🐢 기본값 ON · 0.75배속 · 시간 제한 없음) ----------
export function getSlowMode() {
  try { const v = localStorage.getItem(SLOW_KEY); if (v === '0') return false; if (v === '1') return true; } catch (_) {}
  return true;
}
export function setSlowMode(on) {
  try { localStorage.setItem(SLOW_KEY, on ? '1' : '0'); } catch (_) {}
  return !!on;
}

// ---------- 기록 ----------
function ensureDay(s, dayKey) {
  if (!s.daily[dayKey]) s.daily[dayKey] = { sentences: 0, steps: 0, missions: 0, playMs: 0 };
  return s.daily[dayKey];
}
function pushLog(s, entry) {
  s.log.push(entry);
  if (s.log.length > MAX_LOG) s.log = s.log.slice(-MAX_LOG);
}

export function nextStickerNo(s = loadState()) {
  const n = (s.totals.stickers || 0) + 1;
  return 'ST-' + String(n).padStart(4, '0');
}

/** 학습 실패(마이크가 못 알아들음 등) — 감점 없음. 2번이면 그림 칩 구제. */
export function recordFail(missionId) {
  const s = loadState();
  s.totals.fails = (s.totals.fails || 0) + 1;
  saveState(s);
  return s.totals.fails;
}
export function recordRescue(missionId) {
  const s = loadState();
  s.totals.rescues = (s.totals.rescues || 0) + 1;
  saveState(s);
  return s.totals.rescues;
}

/**
 * 단계 완료 → 생활 스티커 발급 & 스티커 도감에 저장
 * @param {{missionId?:string|null, stepIndex?:number, step:object, lang:'ko'|'en', mode:'voice'|'key'|'click'|'rescue'|'walk', text?:string, tries?:number}} rec
 */
export function completeStep({ missionId = null, stepIndex = 0, step, lang = 'ko', mode = 'click', text = '', tries = 1 }) {
  const s = loadState();
  const t = nowIso();
  const day = ensureDay(s, todayKey());
  const sticker = buildSticker({ missionId, step, mode, no: nextStickerNo(s), ts: t });
  s.stickers.unshift({ ...sticker, landedAt: t });
  if (s.stickers.length > MAX_BAG) s.stickers = s.stickers.slice(0, MAX_BAG);
  s.totals.stickers = (s.totals.stickers || 0) + 1;
  day.steps = (day.steps || 0) + 1;
  s.totals.sentences = (s.totals.sentences || 0) + 1;
  day.sentences = (day.sentences || 0) + 1;
  if (mode === 'voice') s.totals.voice = (s.totals.voice || 0) + 1;
  else if (mode === 'key') s.totals.typed = (s.totals.typed || 0) + 1;
  else if (mode === 'click') s.totals.clicks = (s.totals.clicks || 0) + 1;
  else if (mode === 'rescue') s.totals.rescues = (s.totals.rescues || 0) + 1;
  else if (mode === 'walk') { s.totals.sentences = Math.max(0, s.totals.sentences - 1); day.sentences = Math.max(0, day.sentences - 1); }
  if (missionId) s.totals.commands = (s.totals.commands || 0) + 1;
  pushLog(s, {
    ts: t, type: 'step', missionId, stepIndex: stepIndex + 1, roomId: sticker.roomId, actionId: sticker.actionId, emoji: sticker.emoji,
    lang, mode, text: String(text || '').slice(0, 140), tries: Math.max(1, tries || 1), stickerNo: sticker.no,
  });
  saveState(s);
  return sticker;
}

/** 미션 하나 완료 (모든 단계를 해냈을 때) */
export function completeMission(missionId, { lang = 'ko', mode = 'click' } = {}) {
  const s = loadState();
  if (s.missionsDone[missionId]) return s;
  const t = nowIso();
  s.missionsDone[missionId] = { at: t, lang, mode };
  s.totals.missions = (s.totals.missions || 0) + 1;
  const day = ensureDay(s, todayKey());
  day.missions = (day.missions || 0) + 1;
  pushLog(s, { ts: t, type: 'mission', missionId, lang, mode });
  saveState(s);
  return s;
}

/** 모드 B 자유 명령 기록 (미션과 상관없는 자유 놀이 포함) */
export function logCommand({ text = '', lang = 'ko', mode = 'key', ok = true, roomId = null }) {
  const s = loadState();
  s.totals.commands = (s.totals.commands || 0) + (ok ? 1 : 0);
  if (mode === 'voice') s.totals.voice = (s.totals.voice || 0) + (ok ? 1 : 0);
  else if (mode === 'key') s.totals.typed = (s.totals.typed || 0) + (ok ? 1 : 0);
  pushLog(s, { ts: nowIso(), type: 'command', roomId, lang, mode, ok: !!ok, text: String(text || '').slice(0, 140) });
  saveState(s);
  return s;
}

/** 플레이 화면에 머문 시간 누적 (5초마다 저장) */
export function addPlayMs(ms) {
  if (!(ms > 0)) return;
  const s = loadState();
  s.totals.playMs = (s.totals.playMs || 0) + ms;
  ensureDay(s, todayKey()).playMs += ms;
  saveState(s);
  return s;
}

export function getDoneIds(s = loadState()) { return Object.keys(s.missionsDone || {}); }
export function getDoneCount(s = loadState()) { return Object.keys(s.missionsDone || {}).filter((id) => MISSION_MAP[id]).length; }
export function isAllDone(missions = MISSIONS, s = loadState()) {
  return missions.length > 0 && missions.every((m) => !!s.missionsDone[m.id]);
}
export function getStickerCount(s = loadState()) { return (s.stickers || []).length; }
export function getRoomsCollected(s = loadState()) {
  const set = new Set();
  (s.stickers || []).forEach((r) => { if (r && ROOM_MAP[r.roomId]) set.add(r.roomId); });
  return set;
}
export function getActionCount(s = loadState()) {
  const set = new Set();
  (s.stickers || []).forEach((r) => { if (r && r.actionId) set.add(r.actionId); });
  return set.size;
}

export function summary(s = loadState()) {
  const d = todayKey();
  const today = s.daily[d] || { sentences: 0, steps: 0, missions: 0, playMs: 0 };
  const daily7 = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const dd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const k = todayKey(dd);
    daily7.push({ key: k, ...(s.daily[k] || { sentences: 0, steps: 0, missions: 0, playMs: 0 }) });
  }
  const roomCounts = {};
  (s.stickers || []).forEach((r) => { if (r && r.roomId) roomCounts[r.roomId] = (roomCounts[r.roomId] || 0) + 1; });
  return {
    todayKey: d,
    todaySentences: today.sentences || 0, todaySteps: today.steps || 0, todayMissions: today.missions || 0, todayPlayMs: today.playMs || 0,
    totalSentences: s.totals.sentences || 0, totalMissions: s.totals.missions || 0, totalStickers: s.totals.stickers || 0,
    voice: s.totals.voice || 0, typed: s.totals.typed || 0, clicks: s.totals.clicks || 0, rescues: s.totals.rescues || 0, fails: s.totals.fails || 0, commands: s.totals.commands || 0,
    playMs: s.totals.playMs || 0,
    doneCount: getDoneCount(s), totalMissionCount: TOTAL_MISSIONS,
    stickerCount: getStickerCount(s), roomsCollected: getRoomsCollected(s).size, totalRooms: ROOMS.length, actionCount: getActionCount(s),
    roomCounts, daily7, recent: (s.log || []).slice(-40).reverse(),
  };
}

// ================= 관리자 · 선생님 미리보기용 샘플 데이터 (가상의 기록 · 🧪 배지) =================
export function sampleLearners() {
  const now = Date.now();
  const iso = (minsAgo) => new Date(now - minsAgo * 60000).toISOString();
  const mk = (id, name, lang, missionIds, extra) => ({ id: `sample-${id}`, demo: true, name, lang, missionIds, ...extra });
  return [
    mk('jimin', '지민 (초1 샘플)', 'ko',
      ['m01', 'm02', 'm03', 'm05', 'm06', 'm10', 'm13', 'm14'],
      {
        receipts: 10, sentences: 24, voice: 14, typed: 8, clicks: 9, rescues: 3, commands: 4, playMs: 11 * 60000 + 24000, lastAt: iso(4),
        log: [
          { ts: iso(4), type: 'mission', missionId: 'm14', lang: 'ko', mode: 'voice', roomId: 'bathroom', text: '주방 식탁에 컵 놓고 욕실에서 손 씻어' },
          { ts: iso(7), type: 'step', missionId: 'm14', stepIndex: 2, roomId: 'bathroom', actionId: 'wash_hands', lang: 'ko', mode: 'voice', text: '욕실 가서 손 씻어', tries: 1 },
          { ts: iso(11), type: 'step', missionId: 'm14', stepIndex: 1, roomId: 'kitchen', actionId: 'put_cup_table', lang: 'ko', mode: 'click', text: '컵을 식탁에 놓기' },
          { ts: iso(17), type: 'step', missionId: 'm13', stepIndex: 2, roomId: 'bedroom', actionId: 'lie_bed', lang: 'ko', mode: 'rescue', text: '침대에 눕기' },
          { ts: iso(21), type: 'step', missionId: 'm13', stepIndex: 1, roomId: 'living', actionId: 'light_off', lang: 'ko', mode: 'key', text: '거실 가서 불 꺼' },
          { ts: iso(28), type: 'step', missionId: 'm03', stepIndex: 1, roomId: 'kitchen', actionId: 'drink_water', lang: 'ko', mode: 'click', text: '물 마시기' },
        ],
      }),
    mk('seoyun', '서윤 (초2 샘플)', 'ko',
      ['m01', 'm02', 'm03', 'm04', 'm05', 'm06', 'm07', 'm08', 'm09', 'm10', 'm11', 'm12', 'm15', 'm16'],
      {
        receipts: 16, sentences: 38, voice: 21, typed: 15, clicks: 12, rescues: 1, commands: 9, playMs: 20 * 60000 + 50000, lastAt: iso(12),
        log: [
          { ts: iso(12), type: 'mission', missionId: 'm16', lang: 'ko', mode: 'key', roomId: 'bathroom', text: '침실에서 이불 개고 욕실에서 양치해' },
          { ts: iso(15), type: 'step', missionId: 'm16', stepIndex: 2, roomId: 'bathroom', actionId: 'brush_teeth', lang: 'ko', mode: 'key', text: '욕실 가서 양치해' },
          { ts: iso(19), type: 'step', missionId: 'm16', stepIndex: 1, roomId: 'bedroom', actionId: 'make_bed', lang: 'ko', mode: 'key', text: '침실 가서 이불 개' },
          { ts: iso(28), type: 'step', missionId: 'm12', stepIndex: 1, roomId: 'bedroom', actionId: 'lamp_on', lang: 'ko', mode: 'voice', text: '침실 가서 스탠드 켜' },
          { ts: iso(35), type: 'step', missionId: 'm11', stepIndex: 1, roomId: 'entrance', actionId: 'take_umbrella', lang: 'ko', mode: 'voice', text: '현관 가서 우산 챙겨' },
        ],
      }),
    mk('sunja', '순자 어르신 (70대 샘플)', 'ko',
      ['m01', 'm02', 'm03', 'm05', 'm06', 'm08', 'm10', 'm13', 'm15'],
      {
        receipts: 11, sentences: 16, voice: 5, typed: 2, clicks: 11, rescues: 4, commands: 1, playMs: 14 * 60000 + 12000, lastAt: iso(23),
        log: [
          { ts: iso(23), type: 'mission', missionId: 'm15', lang: 'ko', mode: 'click', roomId: 'living', text: '주방에서 물 마시고 거실 소파에 앉아' },
          { ts: iso(27), type: 'step', missionId: 'm15', stepIndex: 2, roomId: 'living', actionId: 'sit_sofa', lang: 'ko', mode: 'voice', text: '거실 가서 소파에 앉아' },
          { ts: iso(31), type: 'step', missionId: 'm15', stepIndex: 1, roomId: 'kitchen', actionId: 'drink_water', lang: 'ko', mode: 'click', text: '물 마시기' },
          { ts: iso(42), type: 'step', missionId: 'm08', stepIndex: 1, roomId: 'laundry', actionId: 'water_plant', lang: 'ko', mode: 'rescue', text: '화분에 물 주기' },
          { ts: iso(50), type: 'step', missionId: 'm01', stepIndex: 1, roomId: 'living', actionId: 'light_off', lang: 'ko', mode: 'click', text: '불 끄기' },
        ],
      }),
    mk('minh', 'Minh (English 학습 샘플)', 'en',
      ['m01', 'm03', 'm05', 'm06', 'm09', 'm10', 'm14', 'm22', 'm23', 'm24'],
      {
        receipts: 15, sentences: 29, voice: 18, typed: 11, clicks: 13, rescues: 2, commands: 8, playMs: 18 * 60000 + 36000, lastAt: iso(31),
        log: [
          { ts: iso(31), type: 'mission', missionId: 'm24', lang: 'en', mode: 'voice', roomId: 'entrance', text: 'Make the bed, wash your hands, and head out' },
          { ts: iso(34), type: 'step', missionId: 'm24', stepIndex: 3, roomId: 'entrance', actionId: 'go_out', lang: 'en', mode: 'voice', text: 'go to the entrance and head out' },
          { ts: iso(38), type: 'step', missionId: 'm24', stepIndex: 2, roomId: 'bathroom', actionId: 'wash_hands', lang: 'en', mode: 'key', text: 'wash hands in bathroom' },
          { ts: iso(44), type: 'step', missionId: 'm24', stepIndex: 1, roomId: 'bedroom', actionId: 'make_bed', lang: 'en', mode: 'voice', text: 'go to the bedroom and make the bed' },
          { ts: iso(52), type: 'step', missionId: 'm09', stepIndex: 1, roomId: 'laundry', actionId: 'do_laundry', lang: 'en', mode: 'voice', text: 'go to the laundry room and run the washing machine' },
          { ts: iso(58), type: 'step', missionId: 'm10', stepIndex: 1, roomId: 'entrance', actionId: 'put_shoes', lang: 'en', mode: 'click', text: 'put on your shoes' },
        ],
      }),
  ];
}

export function deviceLearnerRow(s = loadState()) {
  const sm = summary(s);
  return {
    id: 'device', demo: false, name: '이 기기 (실제 기록)',
    lang: getLearningLang(), missionIds: getDoneIds(s), receipts: sm.stickerCount, stickers: sm.stickerCount, sentences: sm.totalSentences,
    voice: sm.voice, typed: sm.typed, clicks: sm.clicks, rescues: sm.rescues, commands: sm.commands, playMs: sm.playMs,
    lastAt: s.updatedAt || null, log: sm.recent.slice(0, 8),
  };
}

/** 24개 미션별 현황 (실제 + 샘플) */
export function missionBreakdown({ includeSample = true, state = null } = {}) {
  const s = state || loadState();
  const samples = includeSample ? sampleLearners() : [];
  return MISSIONS.map((m) => {
    const real = s.missionsDone[m.id] || null;
    let sampleDone = 0;
    samples.forEach((l) => { if ((l.missionIds || []).includes(m.id)) sampleDone++; });
    return {
      id: m.id, titleKo: missionTitle(m, 'ko'), titleEn: missionTitle(m, 'en'), level: m.level,
      rooms: [...new Set(m.steps.map((st) => st.room))], steps: missionStepCount(m),
      done: !!real, at: real ? real.at : null, mode: real ? real.mode : null, lang: real ? real.lang : null, sampleDone,
    };
  });
}

/** 6개 공간별 스티커·행동 현황 */
export function roomBreakdown({ includeSample = true, state = null } = {}) {
  const s = state || loadState();
  const samples = includeSample ? sampleLearners() : [];
  return ROOMS.map((p) => {
    const realCount = (s.stickers || []).filter((r) => r.roomId === p.id).length;
    let sampleCount = 0;
    samples.forEach((l) => {
      const ids = l.missionIds || [];
      ids.forEach((mid) => {
        const m = MISSION_MAP[mid];
        if (m) m.steps.forEach((st) => { if (st.room === p.id) sampleCount++; });
      });
    });
    return {
      id: p.id, emoji: p.emoji, nameKo: p.ko.name, nameEn: p.en.name,
      itemsKo: p.actions.map((id) => ACTIONS[id].ko).join(' · '), realCount, sampleCount,
    };
  });
}

export { MISSIONS, MISSION_MAP, ROOMS, ROOM_MAP, ACTIONS, TOTAL_MISSIONS };
