// 🏠 우리 집 · 일상 3D — 모드 B "말로 시키기" 명령 해석기 (오프라인 0원 규칙 기반 · 한국어/English · 무공백 OK!)
// 예) "주방가서물마셔" → [주방에서 물 마시기]
//     "turn off the light" → [거실에서 불 끄기]
//     "wash hands in bathroom" → [욕실에서 손 씻기]
//     "거실 불 끄고 침실 가서 침대에 누워" → 2개 공간을 순서대로 실행
//     "왼쪽으로 가" / "go left" / "멈춰" → 방향 이동·정지
import { ROOMS, ROOM_MAP, ACTIONS, ACTION_MAP } from './home.js?v=20261221-ctrl1';

export function normOf(s) {
  return String(s || '').toLowerCase().replace(/[\s.,!?~'"“”‘’()\[\]{}·:;\/\\_\-]/g, '');
}

const ROOM_TABLE = ROOMS.map((r) => ({ roomId: r.id, kws: r.keywords }));
const ACTION_TABLE = Object.values(ACTIONS).map((a) => ({ actionId: a.id, kws: a.kws }));

const DIR_TABLE = [
  { dir: 'forward', kws: ['앞으로', '앞쪽', '직진', '전진', '앞으로가', 'goforward', 'forward', 'straight'] },
  { dir: 'back', kws: ['뒤로', '뒤쪽', '후진', '뒤로가', 'goback', 'backward', 'back'] },
  { dir: 'left', kws: ['왼쪽', '왼편', '좌회전', '왼쪽으로', 'turnleft', 'goleft', 'left'] },
  { dir: 'right', kws: ['오른쪽', '오른편', '우회전', '오른쪽으로', 'turnright', 'goright', 'right'] },
  { dir: 'stop', kws: ['멈춰', '정지', '그만', '스톱', '멈춰줘', 'stop', 'halt', 'freeze'] },
];

function findMatches(norm, table) {
  const cands = [];
  table.forEach((entry) => {
    (entry.kws || []).forEach((kw) => {
      const k = normOf(kw);
      if (!k) return;
      let from = 0; let idx;
      while ((idx = norm.indexOf(k, from)) !== -1) {
        cands.push({ entry, kw: k, start: idx, end: idx + k.length });
        from = idx + 1;
      }
    });
  });
  // 긴 키워드 우선(예: '스탠드꺼' > '스탠드', '침대정리' > '침대') · 겹치면 버림
  cands.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const picked = [];
  for (const c of cands) {
    if (picked.some((p) => !(c.end <= p.start || c.start >= p.end))) continue;
    picked.push(c);
  }
  picked.sort((a, b) => a.start - b.start);
  return picked;
}

// 행동 하나에 딸린 공간 이름 고르기
// · 바로 뒤에 나오는 공간("wash hands in bathroom" · "물 마셔, 주방") → 최대 16글자까지
// · 바로 앞에 나오는 공간("거실 불 꺼" · "go to the kitchen and drink water") → 최대 6글자까지
// · 둘 다 없으면 그 행동의 기본 공간(예: 손 씻기 = 욕실)
function pickRoomForAction(roomHits, hit) {
  if (!roomHits || !roomHits.length) return null;
  let after = null; let afterD = Infinity;
  let before = null; let beforeD = Infinity;
  for (const r of roomHits) {
    if (r.start >= hit.end) {
      const d = r.start - hit.end;
      if (d < afterD) { afterD = d; after = r; }
    } else if (r.end <= hit.start) {
      const d = hit.start - r.end;
      if (d < beforeD) { beforeD = d; before = r; }
    } else {
      return r;   // 겹치면 바로 그 공간
    }
  }
  if (before && beforeD <= 6) return before;
  if (after && afterD <= 16) return after;
  return null;
}

/**
 * 자유 명령 문장 → 실행 계획
 * @returns {{ ok:boolean, actions:Array, notes:Array, heard:string }}
 *   action: { type:'room', roomId, auto:{action:string}|null, pos?:number }
 *         | { type:'dir', dir:'left'|'right'|'forward'|'back' } | { type:'stop' }
 */
export function parseCommand(raw) {
  const text = String(raw || '').trim();
  const norm = normOf(text);
  if (!norm) return { ok: false, actions: [], notes: [], heard: text };

  const actionHits = findMatches(norm, ACTION_TABLE);
  const roomHits = findMatches(norm, ROOM_TABLE);

  if (!actionHits.length && !roomHits.length) {
    const dirHits = findMatches(norm, DIR_TABLE);
    if (dirHits.length) {
      const actions = dirHits.map((h) => (h.entry.dir === 'stop' ? { type: 'stop' } : { type: 'dir', dir: h.entry.dir }));
      return { ok: true, actions, notes: [], heard: text };
    }
    return { ok: false, actions: [], notes: [], heard: text };
  }

  const ops = []; const notes = [];
  const usedRoomHits = new Set();
  const roomById = {}; roomHits.forEach((r) => { roomById[r.entry.roomId] = r; });

  actionHits.forEach((hit) => {
    const a = ACTION_MAP[hit.entry.actionId];
    const near = pickRoomForAction(roomHits, hit);
    const mentionedId = near ? near.entry.roomId : null;
    const roomId = mentionedId || a.room;
    if (mentionedId) usedRoomHits.add(near);
    if (roomId !== a.room) {
      // 그 공간에는 할 수 없는 행동 → 부드럽게 다른 공간을 안내
      notes.push({ type: 'noSuchAction', actionId: a.id, actionKo: a.ko, roomId, defaultRoomId: a.room });
      return;
    }
    ops.push({ type: 'room', roomId, auto: { action: a.id }, pos: hit.start, _roomHit: near });
  });

  if (notes.some((n) => n.type === 'noSuchAction')) {
    return { ok: false, actions: [], notes, heard: text };
  }

  // 행동 없이 공간만 말한 경우("거실 가서", "go to the entrance") → 그 공간 팝업 열기
  roomHits.forEach((r) => {
    if (usedRoomHits.has(r)) return;
    ops.push({ type: 'room', roomId: r.entry.roomId, auto: null, pos: r.start });
  });

  ops.sort((a, b) => a.pos - b.pos);
  ops.forEach((o) => { delete o.pos; delete o._roomHit; });

  // 같은 공간에서 "거실 가서 불 꺼"처럼 공간 이름이 행동의 nearest 로 쓰였으면 중복 없음.
  // 공간 이름이 두 번 나오면(예: "거실 불 끄고 거실 소파에 앉아") 첫 이름은 null op 로 남지 않도록 정리
  const cleaned = [];
  ops.forEach((o) => {
    if (o.auto === null) {
      // 바로 뒤에 같은 공간의 행동 op 가 이어지면 그 이름은 행동을 위한 것이므로 null op 생략
      const idx = ops.indexOf(o);
      const next = ops[idx + 1];
      if (next && next.type === 'room' && next.roomId === o.roomId && next.auto) return;
    }
    cleaned.push(o);
  });

  return { ok: cleaned.length > 0, actions: cleaned, notes, heard: text };
}

// ================= 명령 칩 · 구조 칩 도우미 =================
export function suggestCommandForStep(step, lang = 'ko') {
  const room = ROOM_MAP[step.room];
  const a = ACTIONS[step.action];
  if (!a) return '';
  if (lang === 'en') return `Go to the ${room.en.short.toLowerCase()} and ${a.cmdEn}`;
  return `${room.ko.short} 가서 ${a.cmdKo}`;
}

// 모드 B에서 보여 주는 자주 쓰는 명령 칩 6개
export function quickCommands(lang = 'ko') {
  if (lang === 'en') {
    return [
      { emoji: '🛋️', text: 'Go to the living room and turn off the light', label: 'Living · light off' },
      { emoji: '🍳', text: 'Go to the kitchen and drink water', label: 'Kitchen · water' },
      { emoji: '🛏️', text: 'Go to the bedroom and make the bed', label: 'Bedroom · bed' },
      { emoji: '🚿', text: 'Go to the bathroom and wash your hands', label: 'Bath · hands' },
      { emoji: '🚪', text: 'Go to the entrance and put on your shoes', label: 'Entrance · shoes' },
      { emoji: '🧺', text: 'Go to the balcony and water the plant', label: 'Balcony · plant' },
    ];
  }
  return [
    { emoji: '🛋️', text: '거실 가서 불 꺼', label: '거실 · 불 끄기' },
    { emoji: '🍳', text: '주방 가서 물 마셔', label: '주방 · 물 마시기' },
    { emoji: '🛏️', text: '침실 가서 이불 개', label: '침실 · 이불 개기' },
    { emoji: '🚿', text: '욕실 가서 손 씻어', label: '욕실 · 손 씻기' },
    { emoji: '🚪', text: '현관 가서 신발 신어', label: '현관 · 신발 신기' },
    { emoji: '🧺', text: '베란다 가서 화분에 물 줘', label: '베란다 · 화분' },
  ];
}

// 미션 단계 ↔ 명령 동작 비교 (모드 B에서 명령이 현재 미션 단계와 맞는지)
export function opMatchesStep(auto, step) {
  if (!auto || !step) return false;
  return auto.action === step.action;
}
