// 🏠 우리 집 · 일상 3D — 3D 우리 집 플레이 화면 (양방향 미션 · 모드 A 듣고 실행 / 모드 B 말로 시키기)
// · 황금 레퍼런스 UX: 모바일 기본 3D 80%+ 오픈 · 맨 위 1줄 📍 지금 할 일 내비 배지 · 좌하단 작은 패드 · 우하단 방 이동 퀵 칩
// · 바닥 빛나는 화살표 · 목표 앞 [👆 클릭하세요] 큰 버튼 → 방 행동 선택 팝업 → 생활 스티커!
import { createStage, THREE } from '../three/engine.js?v=20261221-muse1';
import { createAvatar } from '../three/avatar.js?v=20261221-muse1';
import { createHouse } from '../three/house3d.js?v=20261221-muse1';
import { t, tFor, esc, getLang, setLang } from '../core/i18n.js?v=20261221-muse1';
import { toast, ICON_X, openModal, closeModal } from '../core/ui.js?v=20261221-muse1';
import * as sfx from '../core/sfx.js?v=20261221-muse1';
import { speak, stopSpeak } from '../core/tts.js?v=20261221-muse1';
import * as store from '../core/store.js?v=20261221-muse1';
import { speechSupported, createRecognizer, SPEECH_LANG } from '../core/voice.js?v=20261221-muse1';
import { reportWebGLError, showWebGLFallback, isWebGLError } from '../core/webgl-fallback.js?v=20261221-muse1';
import { langDropHtml, HUB_URL, uiRoom, uiAction } from './common.js?v=20261221-muse1';
import { mountInstallButtons, triggerInstall } from '../core/pwa.js?v=20261221-muse1';
import {
  ROOMS, ROOM_MAP, ACTIONS, ACTION_MAP, MISSIONS, TOTAL_MISSIONS, HOUSE, SPAWN,
  pickMission, missionSay, missionTitle, stepRequirement, stepAction, stepRoom, roomSpot, roomFace,
  actionTitle, missionStepCount,
} from '../data/home.js?v=20261221-muse1';
import { parseCommand, quickCommands, suggestCommandForStep, opMatchesStep, normOf } from '../data/commands.js?v=20261221-muse1';

const PHASE = { GO: 'go', WALK: 'walk', DOOR: 'door', POPUP: 'popup', RECEIPT: 'receipt', DONE: 'done' };
const MOVE_KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };

// ---------- 2D 집 평면도 좌표 (월드 → %) ----------
const dateLoc = () => { const l = getLang(); return l === 'ko' ? 'ko-KR' : l === 'ja' ? 'ja-JP' : l === 'zh' ? 'zh-CN' : l === 'vi' ? 'vi-VN' : l === 'id' ? 'id-ID' : l === 'es' ? 'es-ES' : 'en-US'; };
const W2P = { left: (x) => 50 + (x / 11) * 42, top: (z) => 50 + (z / 6.5) * 38 };
function pctToWorld(px, py) {
  const x = ((px - 50) / 42) * 11;
  const z = ((py - 50) / 38) * 6.5;
  return { x: Math.max(HOUSE.minX, Math.min(HOUSE.maxX, x)), z: Math.max(HOUSE.minZ, Math.min(HOUSE.maxZ, z)) };
}

// ---------- 가구를 피해 걷는 부드러운 경로 (원형 장애물 우회) ----------
function segCircleHit(a, b, c, R) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const len2 = dx * dx + dz * dz || 1e-9;
  let t = ((c.x - a.x) * dx + (c.z - a.z) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = a.x + dx * t, pz = a.z + dz * t;
  return Math.hypot(px - c.x, pz - c.z) < R;
}
function detourAround(from, to, c, R) {
  const rf = Math.max(R + 0.05, Math.hypot(from.x - c.x, from.z - c.z));
  const rt = Math.max(R + 0.05, Math.hypot(to.x - c.x, to.z - c.z));
  const af = Math.atan2(from.z - c.z, from.x - c.x), at = Math.atan2(to.z - c.z, to.x - c.x);
  const offF = Math.acos(Math.min(1, R / rf)), offT = Math.acos(Math.min(1, R / rt));
  const mod2pi = (x) => ((x % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const ccwStart = af + offF, ccwEnd = at - offT, ccwSweep = mod2pi(ccwEnd - ccwStart);
  const cwStart = af - offF, cwEnd = at + offT, cwSweep = mod2pi(cwStart - cwEnd);
  const useCcw = ccwSweep <= cwSweep;
  const start = useCcw ? ccwStart : cwStart;
  const sweep = (useCcw ? 1 : -1) * (useCcw ? ccwSweep : cwSweep);
  const steps = Math.max(2, Math.ceil(Math.abs(sweep) / (Math.PI / 7)));
  const pts = [{ x: c.x + Math.cos(start) * R, z: c.z + Math.sin(start) * R }];
  for (let i = 1; i < steps; i++) {
    const a = start + (sweep * i) / steps;
    pts.push({ x: c.x + Math.cos(a) * R, z: c.z + Math.sin(a) * R });
  }
  pts.push({ x: to.x, z: to.z });
  return pts;
}
function planPath(from, to, obstacles = [], depth = 0) {
  if (depth >= 3) return [{ x: to.x, z: to.z }];
  let hit = null; let hitT = Infinity;
  for (const o of obstacles) {
    if (!o || !(o.r > 0)) continue;
    const R = o.r + 0.34;
    if (!segCircleHit(from, to, o, R)) continue;
    const dx = to.x - from.x, dz = to.z - from.z; const len2 = dx * dx + dz * dz || 1e-9;
    let tt = ((o.x - from.x) * dx + (o.z - from.z) * dz) / len2;
    tt = Math.max(0, Math.min(1, tt));
    if (tt < hitT && tt > 0.02) { hitT = tt; hit = o; }
  }
  if (!hit) return [{ x: to.x, z: to.z }];
  const R = hit.r + 0.4;
  if (Math.hypot(from.x - hit.x, from.z - hit.z) < R && Math.hypot(to.x - hit.x, to.z - hit.z) < R) return [{ x: to.x, z: to.z }];
  const detour = detourAround(from, to, hit, R);
  const out = []; let cur = from;
  for (const p of detour) {
    const sub = planPath(cur, p, obstacles.filter((o) => o !== hit), depth + 1);
    for (const s of sub) out.push(s);
    cur = p;
  }
  return out;
}
function clampHouse(p) {
  return { x: Math.max(HOUSE.minX, Math.min(HOUSE.maxX, p.x)), z: Math.max(HOUSE.minZ, Math.min(HOUSE.maxZ, p.z)) };
}

function stepSay(step, lang = 'ko') {
  return suggestCommandForStep(step, lang);
}

export function mountPlay(root, { query = {}, rerender } = {}) {
  let cleaned = false;
  const cleanups = [];

  const S = {
    lang: store.getLearningLang(),
    slow: store.getSlowMode(),
    playMode: 'listen',           // 'listen' (모드 A 듣고 실행) | 'command' (모드 B 말로 시키기)
    use2d: query.mode === '2d',
    mission: null, stepIndex: 0, round: 0, lastMissionId: null,
    phase: PHASE.GO,
    failCount: 0, attempts: 0, cmdFailCount: 0,
    listening: false, listeningCmd: false,
    popup: null,
    playMsAcc: 0,
    panelExpanded: (typeof window !== 'undefined' ? window.innerWidth : 1200) > 980,
    autoWalk: null,
    cmdRemainder: null,
  };
  let house = null; let avatar = null; let stage = null; let board = null;
  let recog = null;

  // ---------- 화면 뼈대 ----------
  root.innerHTML = `
  <div class="play-page notranslate pmode-listen" translate="no" id="pg-page">
    <div class="play-top">
      <a class="pt-btn pt-home" href="#/" id="pg-home" title="${esc(t('nav.hubHome'))}">🏠</a>
      <span class="pt-title">🏠 <span class="hide-sm">${esc(t('brand.short'))}</span></span>
      <span class="pt-pill hide-sm">🎯 <b id="pg-done">0</b>/24</span>
      <a class="pt-pill pt-bagp" href="#/stickers" id="pg-bag-link" title="${esc(t('nav.stickers'))}">🎒 <b id="pg-bag">0</b></a>
      <span class="spacer"></span>
      <button type="button" class="pt-btn" id="pg-sound" aria-label="sound">${sfx.isMuted() ? '🔇' : '🔊'}</button>
      <span class="pt-install hide-sm" data-install-slot></span>
      <span class="pt-lang" id="pg-langbar">${langDropHtml()}</span>
    </div>

    <div class="play-stage" id="pg-stage">
      <div class="play-canvas-wrap" id="pg-canvas">
        ${S.use2d ? '' : `<canvas id="house-canvas" aria-label="${esc(t('play.canvasAria'))}"></canvas>`}
      </div>
      ${S.use2d ? '' : `<div class="load-veil" id="pg-loading" role="status" aria-live="polite">
        <div class="load-card">
          <div class="load-emoji" aria-hidden="true">🏠</div>
          <b class="load-title">${esc(t('load.title'))}</b>
          <div class="load-bar"><i id="pg-load-bar" style="width:6%"></i></div>
          <div class="load-row"><span id="pg-load-step">${esc(t('load.stage'))}</span><b id="pg-load-pct">6%</b></div>
          <small class="load-tip">${esc(t('load.tip'))}</small>
        </div>
      </div>`}
      <div class="board2d hidden" id="board2d"></div>

      <div class="nav-task" id="pg-nav" role="status" aria-live="polite">
        <span class="nt-ico" aria-hidden="true">📍</span>
        <span class="nt-main" id="pg-nav-text"></span>
        <span class="nt-meta" id="pg-nav-meta"></span>
      </div>

      <div class="hud-row" id="pg-hudrow">
        <div class="learn-lang" role="group" aria-label="Learning language">
          <span class="ll-label" aria-hidden="true">${esc(t('play.learnLabel'))}</span>
          <button type="button" class="ll-btn" data-learn="ko">🇰🇷 ${esc(t('play.langKo').replace('🇰🇷 ', ''))} <small>${esc(t('play.brandKo'))}</small></button>
          <button type="button" class="ll-btn" data-learn="en">🇺🇸 English <small>${esc(t('play.brandEn'))}</small></button>
        </div>
        <button type="button" class="hud-pill slow-btn" id="pg-slow" aria-label="slow"></button>
      </div>

      <div class="mission-card" id="pg-missioncard">
        <div class="mc-top"><span class="mc-kicker" id="pg-mc-kicker"></span><span class="mc-round" id="pg-mc-round"></span></div>
        <div class="mc-phrase" id="pg-mc-phrase"></div>
        <div class="mc-hint" id="pg-mc-hint"></div>
        <div class="mc-step"><span class="mc-step-ico" aria-hidden="true">👉</span><span id="pg-mc-step"></span></div>
        <div class="mc-dots" id="pg-mc-dots"></div>
      </div>

      <button type="button" class="near-cta" id="pg-nearcta" hidden>
        <span class="nc-main">${esc(t('play.clickHere'))}</span>
        <span class="nc-sub" id="pg-nearcta-sub"></span>
      </button>

      <div class="kbd-pad" id="pg-kbdpad" role="group" aria-label="move pad">
        <button type="button" class="kp-btn kp-up" data-kdir="up" aria-label="up">▲</button>
        <button type="button" class="kp-btn kp-left" data-kdir="left" aria-label="left">◀</button>
        <span class="kp-mid" aria-hidden="true">${esc(t('play.movePad'))}</span>
        <button type="button" class="kp-btn kp-right" data-kdir="right" aria-label="right">▶</button>
        <button type="button" class="kp-btn kp-down" data-kdir="down" aria-label="down">▼</button>
      </div>

      <div class="quick-chips" id="pg-quick" aria-label="quick move"></div>
      <div class="cam-ctl" id="pg-camctl" role="group" aria-label="${esc(t('cam.group'))}">
        <button type="button" class="cam-btn" data-cam="left" aria-label="${esc(t('cam.left'))}" title="${esc(t('cam.left'))}">◀</button>
        <button type="button" class="cam-btn cam-reset" data-cam="reset" aria-label="${esc(t('cam.reset'))}" title="${esc(t('cam.reset'))}">🔄</button>
        <button type="button" class="cam-btn" data-cam="right" aria-label="${esc(t('cam.right'))}" title="${esc(t('cam.right'))}">▶</button>
      </div>

      <div class="dock-area" id="pg-dockarea">
        <div class="assistant-bubble hide" id="pg-bubble" role="status" aria-live="polite"></div>
        <div class="rescue-box hidden" id="pg-rescue">
          <div class="rescue-head"><b id="pg-rescue-title"></b><span id="pg-rescue-sub"></span></div>
          <div class="rescue-chips" id="pg-rescue-chips"></div>
        </div>
        <div class="mode-dock" id="pg-dock">
          <div class="dock-listen" id="pg-dock-listen">
            <button type="button" class="btn-listen" id="pg-listen"><b>${esc(t('play.listen'))}</b><small id="pg-listen-sub">${esc(t('play.listenSub'))}</small></button>
            <button type="button" class="btn-mic" id="pg-repeat"><span class="mic-ico" aria-hidden="true">🎤</span><span class="mic-txt"><b>${esc(t('play.speak'))}</b><small>${esc(t('play.speakSub'))}</small></span></button>
          </div>
          <div class="dock-cmd" id="pg-dock-cmd">
            <div class="vcmd-row">
              <input type="text" class="vcmd-input" id="pg-cmd-input" maxlength="140" autocomplete="off" spellcheck="false" enterkeyhint="send" placeholder="">
              <button type="button" class="vcmd-send" id="pg-cmd-send" aria-label="${esc(t('play.cmdSend'))}">▶</button>
              <button type="button" class="vcmd-mic" id="pg-cmd-mic" aria-label="mic">🎤</button>
            </div>
            <div class="vcmd-chips" id="pg-cmd-chips"></div>
          </div>
        </div>
      </div>

      <div class="receipt-card hidden" id="pg-receipt"></div>
      <div class="complete-card hidden" id="pg-completecard"></div>
      <div class="shop-overlay hidden" id="pg-shop"></div>
    </div>

    <div class="panel-slim" id="pg-panelslim">
      <div class="ps-modes" role="tablist" aria-label="Mission mode">
        <button type="button" class="ps-mode" data-pmode="listen">${esc(t('play.modeListen'))}</button>
        <button type="button" class="ps-mode" data-pmode="command">${esc(t('play.modeCommand'))}</button>
      </div>
      <button type="button" class="ps-toggle" id="pg-panel-toggle" aria-expanded="false">
        <span class="ps-text" id="pg-panelslim-text"></span>
        <span class="ps-act" id="pg-panelslim-act">${esc(t('play.panelShow'))}</span>
      </button>
    </div>
    <div class="play-panel" id="pg-panel"></div>
  </div>`;

  const $ = (s) => root.querySelector(s);
  const el = {
    page: $('#pg-page'), stage: $('#pg-stage'), canvas: $('#house-canvas'), board2d: $('#board2d'),
    nav: $('#pg-nav'), navText: $('#pg-nav-text'), navMeta: $('#pg-nav-meta'),
    done: $('#pg-done'), bag: $('#pg-bag'), sound: $('#pg-sound'), slow: $('#pg-slow'),
    missionCard: $('#pg-missioncard'), mcKicker: $('#pg-mc-kicker'), mcRound: $('#pg-mc-round'),
    mcPhrase: $('#pg-mc-phrase'), mcHint: $('#pg-mc-hint'), mcStep: $('#pg-mc-step'), mcDots: $('#pg-mc-dots'),
    nearCta: $('#pg-nearcta'), nearCtaSub: $('#pg-nearcta-sub'),
    kbdPad: $('#pg-kbdpad'), quick: $('#pg-quick'),
    bubble: $('#pg-bubble'), rescue: $('#pg-rescue'), rescueTitle: $('#pg-rescue-title'), rescueSub: $('#pg-rescue-sub'), rescueChips: $('#pg-rescue-chips'),
    dock: $('#pg-dock'), dockListen: $('#pg-dock-listen'), dockCmd: $('#pg-dock-cmd'),
    listen: $('#pg-listen'), listenSub: $('#pg-listen-sub'), repeat: $('#pg-repeat'),
    cmdInput: $('#pg-cmd-input'), cmdSend: $('#pg-cmd-send'), cmdMic: $('#pg-cmd-mic'), cmdChips: $('#pg-cmd-chips'),
    receipt: $('#pg-receipt'), completeCard: $('#pg-completecard'), shop: $('#pg-shop'),
    panelSlim: $('#pg-panelslim'), panelToggle: $('#pg-panel-toggle'), panel: $('#pg-panel'),
    psText: $('#pg-panelslim-text'), psAct: $('#pg-panelslim-act'),
    loading: $('#pg-loading'), loadBar: $('#pg-load-bar'), loadStep: $('#pg-load-step'), loadPct: $('#pg-load-pct'),
  };
  // 로딩 진행 표시 (0~1)
  function setLoad(p, msg) {
    const pct = Math.max(0, Math.min(100, Math.round(p * 100)));
    try {
      if (el.loadBar) el.loadBar.style.width = pct + '%';
      if (el.loadPct) el.loadPct.textContent = pct + '%';
      if (el.loadStep && msg) el.loadStep.textContent = msg;
      if (el.loading) el.loading.dataset.pct = String(pct);
    } catch (_) {}
  }
  function hideLoading() {
    if (!el.loading) return;
    el.loading.classList.add('done');
    setTimeout(() => { try { el.loading && el.loading.remove(); } catch (_) {} }, 420);
  }

  if (S.use2d) el.page.classList.add('is-2d');

  // ================= 2D 집 평면도 (WebGL 없이 안전 우회) =================
  let av2d = { x: SPAWN.x, z: SPAWN.z };
  function mount2DBoard() {
    el.board2d.classList.remove('hidden');
    const tileHtml = ROOMS.map((p) => {
      const l = W2P.left(p.center.x), t = W2P.top(p.center.z);
      return `<button type="button" class="tile2d room2d" data-place="${p.id}" style="left:${l}%;top:${t}%;--c:${p.accent};--floor:${p.floor}">
        <span class="t2e">${p.emoji}</span><span class="t2n">${esc(uiRoom(p, true))}</span><span class="t2e2">${esc(getLang() === 'ko' ? p.en.short : '')}</span>
      </button>`;
    }).join('');
    el.board2d.innerHTML = `
      <div class="plan2d-house">
        <div class="plan2d-label">🏠 ${esc(t('brand.short'))}</div>
        <div class="plan2d-door">🚪</div>
        ${tileHtml}
        <div class="b2d-avatar" id="b2d-avatar" style="left:${W2P.left(av2d.x)}%;top:${W2P.top(av2d.z)}%">🧒</div>
      </div>
      <div class="b2d-hint">🎨 ${esc(t('play.2dBadge'))} · ${esc(t('play.2dHint'))}</div>`;
    const tiles = {};
    el.board2d.querySelectorAll('.tile2d').forEach((b) => {
      tiles[b.dataset.place] = b;
      b.addEventListener('click', (e) => { e.stopPropagation(); sfx.sfxTap(); if (S.phase === PHASE.GO || S.phase === PHASE.DOOR || S.phase === PHASE.WALK) walkToRoom2D(b.dataset.place); });
    });
    const avEl = el.board2d.querySelector('#b2d-avatar');
    const place2D = (x, z) => { av2d = { x, z }; avEl.style.left = W2P.left(x) + '%'; avEl.style.top = W2P.top(z) + '%'; avEl.dataset.x = x.toFixed(2); avEl.dataset.z = z.toFixed(2); };
    place2D(av2d.x, av2d.z);
    el.board2d.addEventListener('click', (e) => {
      if (e.target.closest('.tile2d') || !(S.phase === PHASE.GO || S.phase === PHASE.DOOR)) return;
      if (S.phase === PHASE.DOOR) leaveDoorSilent();
      const r = el.board2d.querySelector('.plan2d-house').getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100; const py = ((e.clientY - r.top) / r.height) * 100;
      const w = clampHouse(pctToWorld(px, py));
      if (Math.hypot(w.x - av2d.x, w.z - av2d.z) < 0.5) return;
      walkTo2D(w.x, w.z);
    });
    board = {
      setTarget(id) { Object.values(tiles).forEach((b) => b.classList.toggle('target', b.dataset.place === id)); },
      avatarPos() { return { ...av2d }; },
      setAvatarPos(x, z) { place2D(x, z); },
      walkToPoint(x, z, { onArrive } = {}) {
        avEl.classList.add('walking');
        const dist = Math.hypot(x - av2d.x, z - av2d.z);
        const ms = Math.max(350, Math.min(1100, 260 + dist * 95));
        const started = performance.now();
        const from = { ...av2d };
        // 부드럽게 이동 (CSS transition 없이도 확실히 도착하도록 requestAnimationFrame 보간)
        const tick = () => {
          if (cleaned || !board) return;
          const k = Math.min(1, (performance.now() - started) / ms);
          place2D(from.x + (x - from.x) * k, from.z + (z - from.z) * k);
          if (k < 1) requestAnimationFrame(tick);
          else { avEl.classList.remove('walking'); if (onArrive) onArrive(); }
        };
        requestAnimationFrame(tick);
      },
      celebrate(id) {
        const b = tiles[id]; if (!b) return;
        const c = document.createElement('span'); c.className = 't2-confetti'; c.textContent = '✨⭐✨'; b.appendChild(c);
        setTimeout(() => c.remove(), 1800);
      },
      tiles: () => [...el.board2d.querySelectorAll('.tile2d')].map((b) => ({ place: b.dataset.place, target: b.classList.contains('target'), left: b.style.left, top: b.style.top })),
    };
  }
  let walk2dTimer = 0;
  function walkTo2D(x, z, { onArrive } = {}) {
    if (!board) return;
    clearTimeout(walk2dTimer);
    S.phase = PHASE.WALK; el.nearCta.hidden = true; updateNav();
    let arrived = false;
    const done = () => { if (arrived) return; arrived = true; if (cleaned) return; S.phase = PHASE.GO; if (onArrive) onArrive(); else checkProximity2D(); };
    board.walkToPoint(x, z, { onArrive: done });
    walk2dTimer = setTimeout(done, 1500);
  }
  function walkToRoom2D(roomId, { onArrive } = {}) {
    const p = ROOM_MAP[roomId]; const sp = roomSpot(p);
    if (!board) return;
    if (Math.hypot(av2d.x - sp.x, av2d.z - sp.z) < 0.9) { onArrive && onArrive(); return; }
    walkTo2D(sp.x, sp.z, { onArrive });
  }
  function checkProximity2D() {
    if (!S.mission || (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR)) return;
    const step = S.mission.steps[S.stepIndex];
    const sp = roomSpot(ROOM_MAP[step.room]);
    const av = board ? board.avatarPos() : av2d;
    const d = Math.hypot(av.x - sp.x, av.z - sp.z);
    if (S.phase === PHASE.GO && d < 1.6) enterDoor();
    else if (S.phase === PHASE.DOOR && d > 3.0) leaveDoor();
  }

  // ================= 3D 스테이지 =================
  let inputDir = { x: 0, y: 0, active: false };
  const pressed = new Set();
  let manualActive = false;
  let lastMoveTs = 0;

  // 3D 렌더러가 소프트웨어(SwiftShader 등)인지 확인 — 느린 기기는 자동으로 가벼운 모드(그림자 끔)
  function isSoftwareGL(renderer) {
    try {
      const gl = renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      return /swiftshader|llvmpipe|software|basic render/i.test(String(name || ''));
    } catch (_) { return false; }
  }
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

  async function setup3D() {
    setLoad(0.06, t('load.stage'));
    await nextFrame();
    try {
      stage = createStage(el.canvas, { shadowSize: 1024, pixelRatioCap: 1.5 });
    } catch (err) {
      if (!isWebGLError(err)) throw err;
      reportWebGLError(err);
      showWebGLFallback(root, {
        error: err,
        onRetry: () => location.reload(),
        on2d: () => { location.hash = '#/play?mode=2d'; if (location.hash === '#/play?mode=2d') rerender && rerender(); },
      });
      return false;
    }
    stage.resize();
    // 병목 제거: 좁은 화면(폰) · 소프트웨어 렌더러 · ?low=1 이면 그림자를 꺼 빠르게 (고사양 PC는 고화질 유지, ?low=0으로 강제 고화질)
    const autoLow = window.innerWidth <= 820 || isSoftwareGL(stage.renderer);
    if (query.low === '1' || (query.low !== '0' && autoLow)) { try { stage.setLowQuality(true); } catch (_) {} }
    setLoad(0.14, t('load.rooms'));
    await nextFrame();
    house = await createHouse(stage, {
      onProgress: (p) => setLoad(0.14 + p * 0.72, p < 0.45 ? t('load.rooms') : p < 0.9 ? t('load.rooms') : t('load.ready')),
    });
    if (cleaned) return false;
    setLoad(0.9, t('load.ready'));
    await nextFrame();
    avatar = createAvatar({});
    avatar.root.position.set(SPAWN.x, 0, SPAWN.z);
    avatar.turn(Math.PI); // 북쪽(거실·주방)을 바라봄
    stage.scene.add(avatar.root);
    house.setAvatar(avatar);
    stage.addUpdate((dt, t, realDt) => {
      if (rotHold) { const nowRot = performance.now(); const rdt = Math.min(0.12, Math.max(0, (nowRot - (rotHold.last || nowRot)) / 1000)); rotHold.last = nowRot; const d = rotHold.dir * ROT_SPEED * rdt; camYawAdd(d); rotHold.applied += Math.abs(d); }
      stepManual(dt, realDt);
      avatar.update(dt, t, realDt);
      checkProximity();
    });
    stage.start();

    // 카메라 드래그 회전 + 바닥 탭 이동
    let drag = null;
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    const canvas = el.canvas;
    canvas.addEventListener('pointerdown', (e) => {
      if (drag) return; // 20261221-ctrl1: 이미 시점을 돌리는 손가락이 있으면 다른 손가락은 무시 (멀티터치 안전)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: house.cam.yaw, moved: 0 };
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(e.clientY - drag.y));
      if (drag.moved > 5) house.cam.yaw = drag.yaw - dx * 0.006;
    });
    const endDrag = (e) => {
      if (!drag || (e && e.pointerId != null && e.pointerId !== drag.id)) return;
      if (drag.moved < 6 && e && e.type === 'pointerup') tapToMove(e, raycaster, groundPlane, hit);
      drag = null;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', (e) => { if (!drag || e.pointerId === drag.id) drag = null; });
    canvas.addEventListener('wheel', (e) => { house.cam.dist = Math.max(6.2, Math.min(15, house.cam.dist + Math.sign(e.deltaY) * 0.7)); }, { passive: true });
    cleanups.push(() => { try { stage.dispose(); } catch (_) {} });

    // PC 키보드: WASD / 방향키를 꾹 누르면 부드럽게 연속 이동 (e.code → 한글 IME 안전!)
    const onKeyDown = (e) => {
      if (cleaned) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
      if (!MOVE_KEYS[e.code]) return;
      if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR && S.phase !== PHASE.WALK) return;
      if (isOverlayOpen()) return;
      pressed.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    };
    const onKeyUp = (e) => { pressed.delete(e.code); };
    const onBlur = () => { pressed.clear(); releasePad(); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    cleanups.push(() => { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', onBlur); });
    setLoad(0.98, t('load.ready'));
    return true;
  }

  function isOverlayOpen() {
    return !el.shop.classList.contains('hidden') || !el.receipt.classList.contains('hidden')
      || !el.completeCard.classList.contains('hidden') || S.phase === PHASE.DONE;
  }

  // ---------- 키보드·패드 연속 이동 ----------
  function keyDir() {
    let mx = 0; let mz = 0;
    pressed.forEach((code) => {
      const k = MOVE_KEYS[code];
      if (k === 'up') mz += 1; else if (k === 'down') mz -= 1; else if (k === 'right') mx += 1; else if (k === 'left') mx -= 1;
    });
    if (inputDir.active) { mx += inputDir.x; mz += inputDir.y; }
    if (!mx && !mz) return null;
    const yaw = (house && house.cam) ? house.cam.yaw : 0;
    const fx = -Math.sin(yaw); const fz = -Math.cos(yaw);
    const rx = Math.cos(yaw); const rz = -Math.sin(yaw);
    let dx = fx * mz + rx * mx; let dz = fz * mz + rz * mx;
    const len = Math.hypot(dx, dz) || 1;
    return { x: dx / len, z: dz / len };
  }

  function stepManual(dt, realDt) {
    if (!avatar || !house) return;
    if (S.phase === PHASE.POPUP || S.phase === PHASE.RECEIPT || S.phase === PHASE.DONE) return;
    const nowTs = performance.now();
    const rdt = lastMoveTs ? Math.min(0.3, (nowTs - lastMoveTs) / 1000) : realDt;
    lastMoveTs = nowTs;
    const dir = keyDir();
    if (dir) {
      if (avatar.isMoving) avatar.cancelWalk();
      if (S.phase === PHASE.WALK) { S.phase = PHASE.GO; updateNav(); }
      const speed = S.slow ? 3.8 : 4.6;
      const dist = speed * rdt;
      const p = avatar.position;
      const next = house.collide(p.x, p.z, p.x + dir.x * dist, p.z + dir.z * dist);
      avatar.position.set(next.x, 0, next.z);
      avatar.faceDir(dir.x, dir.z, dt * 2.2);
      avatar.setWalking(true);
      manualActive = true;
    } else if (manualActive) {
      manualActive = false;
      if (!avatar.isMoving) avatar.setWalking(false);
    }
  }
  // 2D 키보드 이동 (한 번 누르면 1.1칸)
  function onKeyDown2D(e) {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    const k = MOVE_KEYS[e.code]; if (!k) return;
    if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR) return;
    if (isOverlayOpen()) return;
    let mx = 0; let mz = 0;
    if (k === 'up') mz -= 1; else if (k === 'down') mz += 1; else if (k === 'right') mx += 1; else if (k === 'left') mx -= 1;
    const step = 1.1;
    const nx = Math.max(HOUSE.minX, Math.min(HOUSE.maxX, av2d.x + mx * step));
    const nz = Math.max(HOUSE.minZ, Math.min(HOUSE.maxZ, av2d.z + mz * step));
    if (S.phase === PHASE.DOOR) leaveDoorSilent();
    board.setAvatarPos(nx, nz); checkProximity2D();
    e.preventDefault();
  }

  // ---------- 바닥 탭 이동 (3D) ----------
  function tapToMove(e, raycaster, plane, out) {
    if (!stage || !avatar || !house) return;
    if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR) return;
    const r = el.canvas.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera({ x: nx, y: ny }, stage.camera);
    if (!raycaster.ray.intersectPlane(plane, out)) return;
    const target = clampHouse({ x: out.x, z: out.z });
    const from = { x: avatar.position.x, z: avatar.position.z };
    if (Math.hypot(target.x - from.x, target.z - from.z) < 0.6) return;
    const pts = planPath(from, target, house.obstacles).map((p) => ({ x: p.x, y: 0, z: p.z }));
    if (S.phase === PHASE.DOOR) leaveDoorSilent();
    S.phase = PHASE.WALK;
    avatar.walkPath(pts, {
      speed: S.slow ? 4.2 : 5.0,
      onArrive: () => { if (cleaned) return; S.phase = PHASE.GO; updateNav(); checkProximity(); },
    });
    updateNav();
    sfx.sfxTap();
  }

  // ---------- 3D 가까이 가면 [👆 클릭하세요] ----------
  function checkProximity() {
    if (!avatar || !house || !S.mission) return;
    if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR) return;
    const step = S.mission.steps[S.stepIndex];
    const sp = house.frontOf(step.room);
    const d = Math.hypot(avatar.position.x - sp.x, avatar.position.z - sp.z);
    if (S.phase === PHASE.GO && d < 2.2) enterDoor();
    else if (S.phase === PHASE.DOOR && d > 3.4) leaveDoor();
  }
  function enterDoor() {
    if (S.phase === PHASE.DOOR || S.phase === PHASE.POPUP || S.phase === PHASE.RECEIPT || S.phase === PHASE.DONE) return;
    S.phase = PHASE.DOOR;
    const step = S.mission.steps[S.stepIndex]; const room = ROOM_MAP[step.room];
    el.nearCtaSub.textContent = t('play.clickHereSub', { place: uiRoom(room) });
    el.nearCta.hidden = false;
    el.nearCta.classList.remove('pop'); void el.nearCta.offsetWidth; el.nearCta.classList.add('pop');
    if (avatar && !avatar.isMoving) avatar.play('point');
    if (board) board.setTarget(step.room);
    sfx.sfxPop();
    updateNav();
  }
  function leaveDoorSilent() { if (S.phase === PHASE.DOOR) { S.phase = PHASE.GO; el.nearCta.hidden = true; } }
  function leaveDoor() {
    if (S.phase !== PHASE.DOOR) return;
    S.phase = PHASE.GO; el.nearCta.hidden = true; updateNav();
  }

  // ================= 언어 · 모드 · UI 갱신 =================
  function updateLangUi() {
    root.querySelectorAll('.ll-btn').forEach((b) => {
      const on = b.dataset.learn === S.lang;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function updateSlowUi() {
    el.slow.textContent = S.slow ? t('play.slowOn') : t('play.slowOff');
    el.slow.classList.toggle('on', S.slow);
    el.listenSub.textContent = S.slow ? t('play.listenSub') : '1.0×';
    document.body.classList.toggle('slow-mode', !!S.slow);
  }
  function updateModeUi() {
    el.page.classList.toggle('pmode-listen', S.playMode === 'listen');
    el.page.classList.toggle('pmode-command', S.playMode === 'command');
    root.querySelectorAll('.ps-mode').forEach((b) => { const on = b.dataset.pmode === S.playMode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    if (S.playMode === 'command' && el.cmdInput) el.cmdInput.placeholder = t('play.cmdPlaceholder');
  }
  function updateHudCounts() {
    const st = store.loadState();
    el.done.textContent = String(store.getDoneCount(st));
    el.bag.textContent = String(store.getStickerCount(st));
  }
  function updateNav() {
    el.nav.classList.toggle('is-done', S.phase === PHASE.DONE);
    if (S.phase === PHASE.DONE) { el.navText.textContent = t('play.navComplete'); el.navMeta.textContent = ''; return; }
    if (!S.mission) { el.navText.textContent = ''; el.navMeta.textContent = ''; return; }
    const step = S.mission.steps[S.stepIndex]; const room = ROOM_MAP[step.room];
    const pName = uiRoom(room);
    if (S.phase === PHASE.RECEIPT) el.navText.textContent = t('play.navReceipt');
    else if (S.phase === PHASE.WALK) el.navText.textContent = t('play.navWalk', { place: pName });
    else if (S.phase === PHASE.DOOR) el.navText.textContent = t('play.navAtDoor', { place: pName });
    else if (S.playMode === 'command' && S.phase === PHASE.GO) el.navText.textContent = t('play.navCmd', { title: missionTitle(S.mission, S.lang) });
    else el.navText.textContent = t('play.navGo', { place: pName });
    const total = S.mission.steps.length;
    el.navMeta.textContent = total > 1 ? t('play.stepN', { i: S.stepIndex + 1, n: total }) : `${t('play.mission')} ${S.round || 1}`;
  }
  function updateMissionCard() {
    if (!S.mission) { el.missionCard.classList.add('hidden'); return; }
    const step = S.mission.steps[S.stepIndex];
    const total = S.mission.steps.length;
    el.missionCard.classList.remove('hidden');
    el.mcKicker.textContent = `🎯 ${t('play.mission')} ${S.round}`;
    el.mcRound.textContent = total > 1 ? `${S.stepIndex + 1}/${total}` : '';
    el.mcPhrase.textContent = missionSay(S.mission, S.lang);
    el.mcHint.textContent = S.mission[S.lang].hint;
    el.mcStep.textContent = stepRequirement(step, S.lang);
    el.mcDots.innerHTML = `<span class="md-label">${esc(t('play.hint'))}</span>` + [0, 1].map((i) => `<span class="md-dot ${i < S.failCount ? 'used' : ''}">🐾</span>`).join('');
    el.psText.textContent = `📍 ${missionTitle(S.mission, S.lang)}`;
  }
  function renderQuickChips() {
    if (!S.mission) { el.quick.innerHTML = ''; return; }
    const targetId = S.mission.steps[S.stepIndex].room;
    const idx = ROOMS.findIndex((p) => p.id === targetId);
    const ordered = [ROOMS[idx], ...[-1, 1, -2, 2].map((d) => ROOMS[(idx + d + ROOMS.length) % ROOMS.length])].filter(Boolean);
    el.quick.innerHTML = ordered.map((p) => `<button type="button" class="quick-chip ${p.id === targetId ? 'now' : ''}" data-qplace="${p.id}"><span class="qc-ic">${p.emoji}</span>${esc(uiRoom(p, true))}</button>`).join('');
    el.quick.querySelectorAll('.quick-chip').forEach((b) => b.addEventListener('click', () => {
      try { b.blur(); } catch (_) {}
      const pid = b.dataset.qplace; if (!pid || cleaned) return;
      if (!(S.phase === PHASE.GO || S.phase === PHASE.DOOR || S.phase === PHASE.WALK)) return;
      if (isOverlayOpen()) return;
      sfx.sfxTap(); stopSpeak(); hideRescue(); setBubble('');
      goToRoom(pid);
    }));
  }
  function goToRoom(roomId) {
    const p = ROOM_MAP[roomId]; if (!p) return;
    if (S.use2d || !house) { walkToRoom2D(roomId, { onArrive: () => { checkProximity2D(); } }); return; }
    const sp = house.frontOf(roomId);
    const from = { x: avatar.position.x, z: avatar.position.z };
    if (Math.hypot(sp.x - from.x, sp.z - from.z) < 1.6) { if (roomId === S.mission.steps[S.stepIndex].room) enterDoor(); return; }
    const pts = planPath(from, sp, house.obstacles).map((pt) => ({ x: pt.x, y: 0, z: pt.z }));
    S.phase = PHASE.WALK; S.autoWalk = { roomId };
    el.nearCta.hidden = true;
    setBubble(t('play.walking'), 'info');
    updateNav();
    avatar.walkPath(pts, {
      speed: S.slow ? 4.4 : 5.2,
      onArrive: () => {
        if (cleaned) return;
        const pos = house.posOf(roomId);
        if (pos) avatar.faceTo(pos.x, pos.z);
        S.autoWalk = null;
        if (S.phase === PHASE.WALK) { S.phase = PHASE.GO; setBubble(''); }
        updateNav();
        if (S.mission && roomId === S.mission.steps[S.stepIndex].room) checkProximity();
      },
    });
  }

  // ================= 플레이 패널 (펼침) =================
  function renderPanel() {
    if (!S.mission) {
      el.panel.innerHTML = `<div class="pp-empty">${esc(t('stickers.emptyHint'))}</div>`;
      return;
    }
    const step = S.mission.steps[S.stepIndex];
    const total = S.mission.steps.length;
    const doneIds = store.getDoneIds();
    const stepRows = S.mission.steps.map((st, i) => {
      const p = ROOM_MAP[st.room];
      const cls = i < S.stepIndex ? 'done' : i === S.stepIndex ? 'cur' : 'todo';
      return `<div class="pp-step ${cls}"><span class="pp-st-n">${i < S.stepIndex ? '✅' : i + 1}</span><span class="pp-st-emoji">${p.emoji}</span><span class="pp-st-txt"><b>${esc(uiRoom(p, true))}</b> <small>${esc(stepRequirement(st, S.lang))}</small></span></div>`;
    }).join('');
    const sug = suggestCommandForStep(step, S.lang);
    el.panel.innerHTML = `
      <div class="pp-head">
        <span class="pp-kicker">🎯 ${esc(t('play.mission'))} ${S.round} / ${TOTAL_MISSIONS} · ✅ ${doneIds.length}</span>
        <h2>${esc(missionTitle(S.mission, S.lang))}</h2>
      </div>
      <div class="pp-say">“${esc(missionSay(S.mission, S.lang))}”</div>
      <div class="pp-btn-row">
        <button type="button" class="btn btn-blue btn-sm" data-pp="listen">${esc(t('play.listenShort'))}${S.slow ? ' (0.75×)' : ''}</button>
        <span class="pp-step-i">${total > 1 ? esc(t('play.stepN', { i: S.stepIndex + 1, n: total })) : ''}</span>
      </div>
      <div class="pp-steps">${stepRows}</div>
      <div class="pp-hint">💡 ${esc(S.mission[S.lang].hint)}</div>
      ${S.playMode === 'command' ? `<div class="pp-cmd-sug"><div class="pp-cmd-label">🎤 ${esc(t('play.modeCommand'))} — ${esc(t('play.cmdSend'))}</div><button type="button" class="pp-cmd-chip" data-pp="fill" data-cmd="${esc(sug)}">“${esc(sug)}”</button></div>` : ''}
      <div class="pp-links">
        <a href="#/stickers">${esc(t('nav.stickers'))}</a>
        <a href="${HUB_URL}">${esc(t('nav.hub'))}</a>
      </div>`;
    el.panel.querySelectorAll('[data-pp]').forEach((b) => b.addEventListener('click', () => {
      sfx.sfxTap();
      if (b.dataset.pp === 'listen') onListen();
      else if (b.dataset.pp === 'fill') { setPlayMode('command'); el.cmdInput.value = b.dataset.cmd; try { el.cmdInput.focus(); } catch (_) {} }
    }));
    syncPanelSlim();
  }
  function syncPanelSlim() {
    el.psText.textContent = S.mission ? `📍 ${missionTitle(S.mission, S.lang)}` : '📍';
  }
  function applyPanelUi() {
    const narrow = window.innerWidth <= 980;
    el.panel.classList.toggle('desktop', !narrow);
    el.panel.classList.toggle('m-collapsed', !S.panelExpanded);
    el.panel.classList.toggle('open', narrow && S.panelExpanded);
    el.panelSlim.classList.toggle('is-open', narrow && S.panelExpanded);
    el.panelToggle.setAttribute('aria-expanded', S.panelExpanded ? 'true' : 'false');
    el.psAct.textContent = S.panelExpanded ? t('play.panelHide') : t('play.panelShow');
    el.missionCard.classList.toggle('desk-hidden', !narrow);
  }
  el.panelToggle.addEventListener('click', () => { sfx.sfxTap(); S.panelExpanded = !S.panelExpanded; applyPanelUi(); try { el.panelToggle.blur(); } catch (_) {} });
  const onResize = () => { applyPanelUi(); };
  window.addEventListener('resize', onResize);
  cleanups.push(() => window.removeEventListener('resize', onResize));

  // ================= 말풍선 · 구조 상자 =================
  let bubbleTimer = 0;
  function setBubble(text, kind = 'info', ms = 4200) {
    el.bubble.textContent = text || '';
    el.bubble.className = 'assistant-bubble' + (text ? '' : ' hide') + (text ? ' b-' + kind : '');
    clearTimeout(bubbleTimer);
    if (text) bubbleTimer = setTimeout(() => { el.bubble.classList.add('hide'); }, ms);
  }
  function hideRescue() { el.rescue.classList.add('hidden'); el.rescueChips.innerHTML = ''; }

  // ================= 라운드 · 단계 관리 =================
  let ttsSeq = 0;
  function speakSafe(text, lang = S.lang, { rate, tag } = {}) {
    const r = rate ?? (S.slow ? 0.75 : 1.0);
    const seq = ++ttsSeq;
    try { window.__mhLastTts = { text: String(text || '').slice(0, 160), lang, rate: r, tag: tag || '', seq }; } catch (_) {}
    return speak(text, lang, { rate: r, tag });
  }

  function clearOverlays() {
    el.receipt.classList.add('hidden'); el.receipt.innerHTML = '';
    el.completeCard.classList.add('hidden'); el.completeCard.innerHTML = '';
    el.shop.classList.add('hidden'); el.shop.innerHTML = '';
    el.page.classList.remove('is-done');
    el.nearCta.hidden = true;
  }

  function startStep() {
    const step = S.mission.steps[S.stepIndex];
    S.phase = PHASE.GO; S.failCount = 0; S.attempts = 0; S.cmdFailCount = 0;
    hideRescue(); setBubble(''); el.nearCta.hidden = true;
    if (house) house.setTarget(step.room);
    if (board) board.setTarget(step.room);
    updateAll();
  }

  function startRound() {
    stopSpeak(); clearOverlays();
    const st = store.loadState();
    if (store.isAllDone(MISSIONS, st)) { showComplete(); return; }
    const pick = pickMission(MISSIONS, st.missionsDone || {}, S.lastMissionId);
    if (!pick) { showComplete(); return; }
    S.mission = pick; S.stepIndex = 0; S.lastMissionId = pick.id; S.round = (S.round || 0) + 1;
    startStep();
    if (S.round > 1) { setTimeout(() => { if (!cleaned && S.mission === pick) onListen(true); }, 420); }
  }

  function nextStep() {
    if (!S.mission) return;
    el.receipt.classList.add('hidden'); el.receipt.innerHTML = '';
    S.stepIndex += 1;
    startStep();
    setTimeout(() => { if (!cleaned && S.phase === PHASE.GO) onListen(true); }, 380);
  }

  // ================= 모드 A: 🔊 AI 안내 듣기 · 🎤 따라 말하기 · 구조 칩 =================
  function missionListenText() {
    if (!S.mission) return '';
    const step = S.mission.steps[S.stepIndex];
    return S.stepIndex === 0 ? missionSay(S.mission, S.lang) : stepSay(step, S.lang);
  }
  function onListen(auto = false) {
    if (S.phase === PHASE.RECEIPT || S.phase === PHASE.DONE) return;
    if (!S.mission) return;
    if (!auto) sfx.sfxTap();
    if (!auto) { el.listen.classList.remove('pulse'); void el.listen.offsetWidth; el.listen.classList.add('pulse'); }
    if (avatar && !avatar.isMoving && S.phase !== PHASE.DOOR) avatar.play('listen');
    speakSafe(missionListenText(), S.lang, { tag: 'mission' });
  }

  function matchListenSpeech(text) {
    const step = S.mission.steps[S.stepIndex]; const room = ROOM_MAP[step.room]; const a = ACTIONS[step.action];
    const norm = normOf(text);
    if (!norm) return false;
    const kws = [...(room.keywords || []), room.ko.name, room.en.name, ...(a.kws || []), a.ko, a.en];
    if (kws.some((k) => { const kk = normOf(k); return kk && norm.includes(kk); })) return true;
    return false;
  }

  function onRepeatMic() {
    if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR) return;
    if (!speechSupported()) {
      setBubble(t('play.micUnsupported'), 'hint'); toast(t('play.micUnsupported'), 3200);
      S.failCount = Math.max(S.failCount, 1);
      return;
    }
    if (S.listening) { try { recog && recog.stop(); } catch (_) {} return; }
    stopSpeak(); sfx.sfxTap();
    recog = createRecognizer({
      lang: SPEECH_LANG[S.lang] || 'ko-KR',
      onStart: () => { S.listening = true; el.repeat.classList.add('listening'); setBubble(t('play.listening'), 'info', 9000); if (avatar && !avatar.isMoving) avatar.play('listen'); },
      onResult: (text, alts) => handleListenSpeech(alts && alts.length ? alts : [text]),
      onError: (code) => {
        if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'network') setBubble(t('play.micDenied'), 'hint', 6000);
        else setBubble(t('play.tryAgain'), 'info');
      },
      onEnd: () => { S.listening = false; el.repeat.classList.remove('listening'); if (avatar && !avatar.isMoving && S.phase !== PHASE.DOOR) avatar.play('idle'); },
    });
    if (!recog) { setBubble(t('play.micUnsupported'), 'hint'); return; }
    try {
      recog.start();
      S.listening = true; el.repeat.classList.add('listening'); setBubble(t('play.listening'), 'info', 9000);
      if (avatar && !avatar.isMoving) avatar.play('listen');
    } catch (_) {}
  }

  function handleListenSpeech(alts) {
    if (!S.mission || cleaned) return;
    if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR) return;
    const list = (Array.isArray(alts) ? alts : [alts]).map(String).filter(Boolean);
    const step = S.mission.steps[S.stepIndex];
    stopSpeak();
    S.attempts += 1;
    const ok = list.some((x) => matchListenSpeech(x));
    if (ok) {
      S.failCount = 0; hideRescue(); sfx.sfxCorrect();
      elapsedListenWalk(step.room);
      return;
    }
    store.recordFail(S.mission.id);
    S.failCount += 1;
    sfx.sfxSoft();
    setBubble(t('play.sayAgain', { phrase: stepSay(step, S.lang) }), 'hint', 6000);
    speakSafe(stepSay(step, S.lang), S.lang, { tag: 'retry' });
    updateMissionCard();
    if (S.failCount >= 2) showRescue();
  }

  function elapsedListenWalk(roomId) {
    hideRescue(); el.nearCta.hidden = true;
    setBubble(t('play.walking'), 'info');
    if (S.use2d || !house) {
      S.phase = PHASE.WALK; updateNav();
      walkToRoom2D(roomId, { onArrive: () => { if (cleaned) return; S.phase = PHASE.GO; checkProximity2D(); if (S.phase === PHASE.GO) enterDoor(); } });
      return;
    }
    const sp = house.frontOf(roomId);
    const from = { x: avatar.position.x, z: avatar.position.z };
    if (Math.hypot(sp.x - from.x, sp.z - from.z) < 1.7) { S.phase = PHASE.GO; enterDoor(); return; }
    const pts = planPath(from, sp, house.obstacles).map((p) => ({ x: p.x, y: 0, z: p.z }));
    S.phase = PHASE.WALK; updateNav();
    avatar.walkPath(pts, {
      speed: S.slow ? 4.6 : 5.4,
      onArrive: () => {
        if (cleaned) return;
        const pos = house.posOf(roomId); if (pos) avatar.faceTo(pos.x, pos.z);
        S.phase = PHASE.GO; setBubble('');
        enterDoor();
      },
    });
  }

  function showRescue() {
    if (!S.mission) return;
    el.rescueTitle.textContent = t('play.rescueTitle');
    el.rescueSub.textContent = t('play.rescueSub');
    if (S.playMode === 'command') {
      const step = S.mission.steps[S.stepIndex];
      const right = suggestCommandForStep(step, S.lang);
      const pool = quickCommands(S.lang).map((c) => c.text).filter((x) => x !== right).slice(0, 2);
      const opts = [right, ...pool];
      el.rescueChips.innerHTML = opts.map((txt) => `<button type="button" class="chip cmd-chip" data-cmd="${esc(txt)}"><span class="chip-emoji">🎤</span><span class="chip-name">${esc(txt)}</span></button>`).join('');
      el.rescueChips.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => {
        hideRescue(); el.cmdInput.value = b.dataset.cmd; submitCommand(b.dataset.cmd, 'key');
      }));
    } else {
      const step = S.mission.steps[S.stepIndex];
      const rightId = step.room;
      const others = ROOMS.filter((p) => p.id !== rightId).sort(() => Math.random() - 0.5).slice(0, 2);
      const opts = [ROOM_MAP[rightId], ...others].sort(() => Math.random() - 0.5);
      el.rescueChips.innerHTML = opts.map((p) => `<button type="button" class="chip" data-place="${p.id}" style="--c:${p.accent};--a:#f3faf0">
        <span class="chip-emoji">${p.emoji}</span><span class="chip-name">${esc(uiRoom(p, true))}</span></button>`).join('');
      el.rescueChips.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => onRescuePick(b.dataset.place)));
    }
    el.rescue.classList.remove('hidden');
    speakSafe(t('play.rescueTitle'), S.lang, { tag: 'rescue' });
  }
  function onRescuePick(roomId) {
    if (!S.mission) return;
    const step = S.mission.steps[S.stepIndex];
    if (roomId === step.room) {
      store.recordRescue(S.mission.id); sfx.sfxPop(); hideRescue(); S.failCount = 0;
      elapsedListenWalk(step.room);
    } else {
      const other = ROOM_MAP[roomId];
      sfx.sfxSoft();
      setBubble(t('play.whichOne', { other: uiRoom(other) }), 'hint');
    }
  }

  // ================= 모드 B: 🎤 말로 시키기 (명령 입력 · 실행) =================
  let cmdQueueRunning = false;

  function submitCommand(rawText, source = 'key') {
    const text = String(rawText ?? el.cmdInput.value ?? '').trim();
    if (!text) { try { el.cmdInput.focus(); } catch (_) {} return; }
    el.cmdInput.value = '';
    try { el.cmdInput.blur(); } catch (_) {}
    handleCommand([text], source);
  }

  function handleCommand(alts, source = 'key') {
    if (cleaned) return;
    if (S.phase === PHASE.POPUP || S.phase === PHASE.RECEIPT || S.phase === PHASE.DONE) return;
    const list = (Array.isArray(alts) ? alts : [alts]).map(String).filter(Boolean);
    if (!list.length) return;
    stopSpeak();
    let res = null; let usedText = list[0];
    for (const txt of list) { const r = parseCommand(txt); if (r.ok) { res = r; usedText = txt; break; } if (!res) res = r; }
    if (res && res.notes && res.notes.some((n) => n.type === 'noSuchAction')) {
      const n = res.notes.find((x) => x.type === 'noSuchAction');
      const room = ROOM_MAP[n.roomId]; const a = ACTIONS[n.actionId]; const def = ROOM_MAP[n.defaultRoomId];
      const msg = t('play.noSuchAction', {
        place: uiRoom(room), action: uiAction(a),
        emoji: def.emoji, sug: uiRoom(def),
      });
      setBubble(msg, 'hint', 6000);
      speakSafe(msg, S.lang, { tag: 'nosuch' });
      store.recordFail(S.mission ? S.mission.id : null);
      S.cmdFailCount = (S.cmdFailCount || 0) + 1; S.failCount = (S.failCount || 0) + 1;
      updateMissionCard();
      if (S.cmdFailCount >= 2) showRescue();
      return;
    }
    if (!res || !res.ok) {
      store.recordFail(S.mission ? S.mission.id : null);
      S.cmdFailCount = (S.cmdFailCount || 0) + 1; S.failCount = (S.failCount || 0) + 1;
      sfx.sfxSoft();
      setBubble(`${t('play.cmdUnknown')} (${usedText})`, 'hint', 6000);
      updateMissionCard();
      if (S.cmdFailCount >= 2) showRescue();
      return;
    }
    S.cmdFailCount = 0; S.failCount = 0; hideRescue();
    store.logCommand({ text: usedText, lang: S.lang, mode: source === 'voice' ? 'voice' : 'key', ok: true, roomId: res.actions[0] && res.actions[0].roomId ? res.actions[0].roomId : null });
    runCmdActions(res.actions, usedText, source);
  }

  async function runCmdActions(actions, text, source) {
    if (cmdQueueRunning) return;
    cmdQueueRunning = true;
    try {
      for (const act of actions) {
        if (cleaned) break;
        if (act.type === 'stop') { stopAutoWalk(); setBubble(t('play.cmdStop'), 'info', 1800); sfx.sfxTap(); continue; }
        if (act.type === 'dir') { await runDirAction(act.dir); continue; }
        if (act.type === 'room') {
          const room = ROOM_MAP[act.roomId];
          stopSpeak(); setBubble(t('play.cmdGoing', { place: uiRoom(room) }), 'info', 9000);
          updateNavToRoom(room);
          const arrived = await walkAvatarTo(act.roomId);
          if (cleaned) break;
          if (!arrived) continue;
          if (avatar) { const pos = house ? house.posOf(act.roomId) : null; if (pos) avatar.faceTo(pos.x, pos.z); }
          setBubble('');
          if (!act.auto) { openRoomPopup(act.roomId, { fromCommand: true, source }); return; }
          executeAutoCommand(act.roomId, act.auto, text, source);
          return;
        }
      }
    } finally { cmdQueueRunning = false; }
  }

  function updateNavToRoom(room) {
    el.nav.classList.remove('is-done');
    el.navText.textContent = t('play.navWalk', { place: uiRoom(room) });
  }

  function stopAutoWalk() {
    if (avatar && avatar.isMoving) avatar.cancelWalk();
    clearTimeout(walk2dTimer);
    S.phase = PHASE.GO; setBubble(''); updateNav();
  }

  function walkAvatarTo(roomId) {
    return new Promise((resolve) => {
      const p = ROOM_MAP[roomId];
      if (S.use2d || !house) {
        S.phase = PHASE.WALK; updateNav();
        const sp = roomSpot(p);
        if (Math.hypot(av2d.x - sp.x, av2d.z - sp.z) < 0.9) { S.phase = PHASE.GO; resolve(true); return; }
        let settled = false;
        const fin = (v) => { if (settled) return; settled = true; resolve(v); };
        walkToRoom2D(roomId, { onArrive: () => { if (cleaned) { fin(false); return; } S.phase = PHASE.GO; fin(true); } });
        setTimeout(() => fin(true), 1600);
        return;
      }
      const sp = house.frontOf(roomId);
      const from = { x: avatar.position.x, z: avatar.position.z };
      if (Math.hypot(sp.x - from.x, sp.z - from.z) < 1.5) { S.phase = PHASE.GO; resolve(true); return; }
      const pts = planPath(from, sp, house.obstacles).map((pt) => ({ x: pt.x, y: 0, z: pt.z }));
      S.phase = PHASE.WALK; el.nearCta.hidden = true; updateNav();
      avatar.walkPath(pts, { speed: S.slow ? 5.0 : 6.0, onArrive: () => { if (cleaned) { resolve(false); return; } S.phase = PHASE.GO; resolve(true); } });
    });
  }

  async function runDirAction(dir) {
    const labels = { left: t('play.dir.left'), right: t('play.dir.right'), forward: t('play.dir.forward'), back: t('play.dir.back') };
    setBubble(t('play.cmdDir', { dir: labels[dir] || dir }), 'info', 1800);
    sfx.sfxTap();
    const yaw = (house && house.cam) ? house.cam.yaw : 0;
    const fx = -Math.sin(yaw); const fz = -Math.cos(yaw); const rx = Math.cos(yaw); const rz = -Math.sin(yaw);
    let dx = 0; let dz = 0;
    if (dir === 'forward') { dx = fx; dz = fz; } else if (dir === 'back') { dx = -fx; dz = -fz; } else if (dir === 'left') { dx = -rx; dz = -rz; } else if (dir === 'right') { dx = rx; dz = rz; }
    const dist = 2.6;
    if (S.use2d || !house) {
      const w = clampHouse({ x: av2d.x + dx * dist, z: av2d.z + dz * dist });
      await new Promise((res) => board.walkToPoint(w.x, w.z, { onArrive: res }));
      return;
    }
    const from = { x: avatar.position.x, z: avatar.position.z };
    let c = clampHouse({ x: from.x + dx * dist, z: from.z + dz * dist });
    c = house.collide(from.x, from.z, c.x, c.z);
    await new Promise((res) => avatar.walkPath([{ x: c.x, y: 0, z: c.z }], { speed: S.slow ? 4.4 : 5.2, onArrive: res }));
  }

  function executeAutoCommand(roomId, auto, text, source) {
    const step = S.mission ? S.mission.steps[S.stepIndex] : null;
    const match = !!(step && step.room === roomId && opMatchesStep(auto, step));
    const mode = source === 'voice' ? 'voice' : 'key';
    if (match) {
      sfx.sfxCorrect();
      finishStep(step, { mode, text, missionMatch: true });
      return;
    }
    // 자유 명령 → 그 생활 행동으로 스티커 발급
    const a = ACTIONS[auto.action];
    if (!a) return;
    sfx.sfxCorrect();
    finishStep({ room: roomId, action: auto.action }, { mode, text, missionMatch: false });
  }

  // ================= 방 행동 선택 · 대화 팝업 =================
  function currentStepAtRoom(roomId) {
    if (!S.mission) return null;
    const step = S.mission.steps[S.stepIndex];
    return step && step.room === roomId ? step : null;
  }

  function openRoomPopup(roomId, { fromCommand = false, source = 'click' } = {}) {
    const room = ROOM_MAP[roomId];
    S.phase = PHASE.POPUP;
    S.autoWalk = null;
    el.nearCta.hidden = true;
    S.popup = { roomId, fromCommand, source, step: currentStepAtRoom(roomId), actionId: null };
    renderRoomPopup();
    el.shop.classList.remove('hidden');
    sfx.sfxPop();
    setTimeout(() => { if (!cleaned) speakSafe(room[S.lang].line, S.lang, { rate: S.slow ? 0.85 : 1.0, tag: 'room' }); }, 120);
  }

  function closeRoomPopup() {
    el.shop.classList.add('hidden'); el.shop.innerHTML = '';
    S.popup = null;
    if (S.phase === PHASE.POPUP) {
      S.phase = PHASE.GO;
      updateNav();
      if (S.use2d) checkProximity2D(); else checkProximity();
    }
  }

  function renderRoomPopup() {
    const P = S.popup; if (!P) return;
    const room = ROOM_MAP[P.roomId];
    const step = P.step;
    const other = S.lang === 'ko' ? 'en' : 'ko';
    const grid = room.actions.map((id) => {
      const a = ACTIONS[id];
      const on = P.actionId === id;
      return `<button type="button" class="sp-main act-tile ${on ? 'on' : ''}" data-action-pick="${id}" aria-pressed="${on ? 'true' : 'false'}">
        <span class="sp-emoji">${a.emoji}</span>
        <span class="sp-name">${esc(a[S.lang] || a.ko)}</span>
        <span class="sp-other">${esc(a[other] || '')}</span>
      </button>`;
    }).join('');
    const reqHtml = step
      ? `<div class="shop-order"><span class="so-label">📝 ${esc(t('pop.order'))}</span><b>${esc(stepRequirement(step, S.lang))}</b><button type="button" class="so-say" data-shop-listen aria-label="listen">🔊</button></div>`
      : '';
    const line = room[S.lang].line;
    el.shop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-label="${esc(uiRoom(room))}">
        <div class="shop-head" style="--c:${room.accent}">
          <span class="shop-emoji">${room.emoji}</span>
          <div class="shop-title"><b>${esc(uiRoom(room))}</b><small>${esc(getLang() === 'ko' ? room.en.name : '')}</small></div>
          <button type="button" class="shop-close" data-shop-close aria-label="${esc(t('common.close'))}">${ICON_X}</button>
        </div>
        <div class="shop-line"><button type="button" class="shop-say" data-shop-line aria-label="listen">🔊</button><span>${esc(line)}</span></div>
        ${reqHtml}
        <div class="shop-body">
          <div class="shop-sub">${esc(t('pop.selectHint'))}</div>
          <div class="act-grid">${grid}</div>
        </div>
        <div class="shop-hint" id="shop-hint" role="alert"></div>
        <div class="shop-foot">
          <button type="button" class="btn btn-hero btn-xl shop-cta" id="shop-cta" data-shop-cta><b>${esc(t('pop.doneBtn'))}</b></button>
        </div>
      </div>`;
    bindPopupEvents();
  }

  function bindPopupEvents() {
    const card = el.shop.querySelector('.shop-card'); if (!card) return;
    card.addEventListener('click', (e) => {
      const P = S.popup; if (!P) return;
      const room = ROOM_MAP[P.roomId];
      const tEl = e.target;
      if (tEl.closest('[data-shop-close]')) { sfx.sfxTap(); closeRoomPopup(); return; }
      if (tEl.closest('[data-shop-line]')) { sfx.sfxTap(); speakSafe(room[S.lang].line, S.lang, { rate: S.slow ? 0.85 : 1 }); return; }
      if (tEl.closest('[data-shop-listen]')) { sfx.sfxTap(); if (P.step) speakSafe(stepSay(P.step, S.lang), S.lang, { rate: S.slow ? 0.8 : 1 }); return; }
      if (tEl.closest('[data-shop-cta]')) { onPopupCta(); return; }
      const pick = tEl.closest('[data-action-pick]');
      if (pick) {
        const id = pick.dataset.actionPick;
        P.actionId = innerActionCheck(P, id);
        sfx.sfxTap();
        keepPopupScroll(() => renderRoomPopup());
        if (P.actionId) speakSafe(ACTIONS[P.actionId][S.lang], S.lang, { rate: S.slow ? 0.85 : 1, tag: 'pick' });
      }
    });
  }
  function innerActionCheck(P, id) { return P.actionId === id ? null : id; }
  function keepPopupScroll(fn) {
    const body = el.shop.querySelector('.shop-body'); const sc = body ? body.scrollTop : 0;
    fn();
    const nb = el.shop.querySelector('.shop-body'); if (nb) nb.scrollTop = sc;
  }
  function popupHint(msg) {
    const h = el.shop.querySelector('#shop-hint'); if (!h) return;
    h.textContent = msg; h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop');
    sfx.sfxSoft();
  }

  function validatePopup() {
    const P = S.popup; const step = P.step;
    if (!P.actionId) return { ok: false, hint: t('pop.needAction') };
    if (step && P.actionId !== step.action) {
      const got = ACTIONS[P.actionId]; const need = ACTIONS[step.action];
      return { ok: false, hint: t('pop.wrongAction', { got: `${got.emoji} ${got[S.lang]}`, need: `${need.emoji} ${need[S.lang]}` }) };
    }
    return { ok: true };
  }

  function onPopupCta() {
    const P = S.popup; if (!P) return;
    const v = validatePopup();
    if (!v.ok) { popupHint(v.hint); speakSafe(v.hint, S.lang, { rate: S.slow ? 0.85 : 1.0, tag: 'hint' }); return; }
    const step = P.step || { room: P.roomId, action: P.actionId };
    const mode = P.fromCommand ? (P.source === 'voice' ? 'voice' : 'key') : 'click';
    const text = stepRequirement(step, S.lang);
    el.shop.classList.add('hidden'); el.shop.innerHTML = ''; S.popup = null;
    sfx.sfxCorrect();
    const live = currentStepAtRoom(P.roomId);
    const doneStep = live || step;
    finishStep(doneStep, { mode, text, missionMatch: !!live });
  }

  // ================= 단계 완료 → 스티커 카드 =================
  function finishStep(step, { mode = 'click', text = '', missionMatch = false } = {}) {
    if (!S.mission) return;
    const mission = S.mission;
    const cur = mission.steps[S.stepIndex];
    // 미션 순서 안전장치: 지금 미션의 '현재 단계'와 정확히 같을 때만 미션 완료로 인정해요.
    if (missionMatch && !(cur && step && step.room === cur.room && step.action === cur.action)) missionMatch = false;
    const isLast = S.stepIndex === mission.steps.length - 1;
    const sticker = store.completeStep({ missionId: missionMatch ? mission.id : null, stepIndex: S.stepIndex, step, lang: S.lang, mode, text });
    let missionJustDone = false; let allDone = false;
    if (missionMatch && isLast) {
      store.completeMission(mission.id, { lang: S.lang, mode });
      missionJustDone = true;
      allDone = store.isAllDone(MISSIONS, store.loadState());
    }
    S.phase = PHASE.RECEIPT;
    el.nearCta.hidden = true; hideRescue(); setBubble('');
    if (house) house.celebrate(step.room);
    if (board) board.celebrate(step.room);
    if (avatar && !avatar.isMoving) avatar.play('celebrate');
    try { sfx.sfxFanfare(); } catch (_) {}
    setTimeout(() => { if (!cleaned) { try { sfx.sfxSparkle(); } catch (_) {} } }, 260);
    updateHudCounts();
    updateNav();
    renderPanel();
    renderStickerCard(sticker, { missionMatch, isLast, missionJustDone, allDone, mode });
  }

  function renderStickerCard(r, { missionMatch, isLast, missionJustDone, allDone, mode }) {
    const room = ROOM_MAP[r.roomId];
    const other = S.lang === 'ko' ? 'en' : 'ko';
    let primary = '';
    if (allDone) primary = `<button type="button" class="btn btn-hero btn-xl" data-rc="complete">${esc(t('st.allDoneTitle'))}</button>`;
    else if (missionMatch && !isLast) primary = `<button type="button" class="btn btn-hero btn-xl" data-rc="nextstep">${esc(t('st.next'))}</button>`;
    else if (missionJustDone) primary = `<button type="button" class="btn btn-hero btn-xl" data-rc="nextmission">${esc(t('st.nextMission'))}</button>`;
    else primary = `<button type="button" class="btn btn-hero btn-xl" data-rc="resume">${esc(t('common.ok'))}</button>`;
    const badge = missionMatch
      ? (missionJustDone ? t('st.missionDone') : t('st.stepDone', { i: S.stepIndex + 1, n: S.mission.steps.length }))
      : t('play.modeCommand');
    el.receipt.innerHTML = `
      <div class="rc-inner stk-inner" style="--c:${room.accent}">
        <button type="button" class="fc-x" data-rc="close" aria-label="${esc(t('common.close'))}">${ICON_X}</button>
        <div class="rc-kicker">${esc(t('st.kicker'))} <span class="rc-badge">${esc(badge)}</span></div>
        <div class="stk-medal-wrap">
          <div class="stk-medal" style="--c:${room.accent}">
            <span class="stk-emoji">${r.emoji}</span>
            <span class="stk-room">${room.emoji} ${esc(room[S.lang].short)}</span>
          </div>
          <div class="stk-labels">
            <b class="stk-ko">${esc(r.labelKo)} <small>${esc(r.labelEn)}</small></b>
            <span class="stk-no">#${esc(r.no)}</span>
            <span class="stk-time">${esc(new Date(r.ts).toLocaleString(dateLoc()))}</span>
          </div>
        </div>
        <div class="rc-echo">
          <div class="rc-sentence main"><span class="rc-flag">${S.lang === 'en' ? '🇺🇸' : '🇰🇷'}</span><b>${esc(S.lang === 'en' ? r.en : r.ko)}</b><button type="button" class="rc-say" data-rc-say="main">🔊</button></div>
          <div class="rc-sentence"><span class="rc-flag">${other === 'en' ? '🇺🇸' : '🇰🇷'}</span><b>${esc(other === 'en' ? r.en : r.ko)}</b><button type="button" class="rc-say" data-rc-say="other">🔊</button></div>
        </div>
        <div class="rc-actions">
          ${primary}
          <a class="btn btn-white" href="#/stickers">${esc(t('st.openStickers'))}</a>
        </div>
        <div class="rc-note">${esc(t('st.saved'))}</div>
      </div>`;
    el.receipt.classList.remove('hidden');
    const play = (which) => {
      sfx.sfxTap();
      if (which === 'main') speakSafe(S.lang === 'en' ? r.en : r.ko, S.lang, { rate: S.slow ? 0.8 : 1.0, tag: 'sticker' });
      else speakSafe(other === 'en' ? r.en : r.ko, other, { rate: S.slow ? 0.8 : 1.0, tag: 'sticker-other' });
    };
    el.receipt.querySelectorAll('[data-rc-say]').forEach((b) => b.addEventListener('click', () => play(b.dataset.rcSay)));
    el.receipt.querySelectorAll('[data-rc]').forEach((b) => b.addEventListener('click', () => {
      const act = b.dataset.rc;
      sfx.sfxTap();
      if (act === 'nextstep') { nextStep(); return; }
      if (act === 'nextmission') { startRound(); return; }
      if (act === 'complete') { el.receipt.classList.add('hidden'); el.receipt.innerHTML = ''; showComplete(); return; }
      // 닫기(X)·확인 버튼: 미션 단계를 지켜서 다음 단계/다음 미션으로 이어 가요 (같은 단계 반복 ・ 건너뛰기 막기)
      if (missionMatch && !isLast) { el.receipt.classList.add('hidden'); el.receipt.innerHTML = ''; nextStep(); return; }
      if (missionJustDone) { el.receipt.classList.add('hidden'); el.receipt.innerHTML = ''; startRound(); return; }
      // resume / close
      el.receipt.classList.add('hidden'); el.receipt.innerHTML = '';
      S.phase = PHASE.GO; S.failCount = 0; S.cmdFailCount = 0;
      if (S.mission) { const step = S.mission.steps[S.stepIndex]; if (house) house.setTarget(step.room); if (board) board.setTarget(step.room); }
      updateAll();
      if (allDone) { showComplete(); return; }
      if (S.use2d) setTimeout(checkProximity2D, 60); else setTimeout(checkProximity, 60);
    }));
    // 자동으로 문장 읽어 주기 (학습 언어)
    setTimeout(() => { if (!cleaned) speakSafe(S.lang === 'en' ? r.en : r.ko, S.lang, { rate: S.slow ? 0.8 : 1.0, tag: 'sticker-auto' }); }, 500);
  }

  // ================= 완주 축하 팝업 =================
  let completeModalOpen = false;
  function completeInnerHtml() {
    return `
      <div class="cp-emoji" aria-hidden="true">🏆🎉</div>
      <div class="fc-kicker">${esc(t('st.allDoneKicker'))}</div>
      <h2 class="fc-name">${esc(t('st.allDoneTitle'))}</h2>
      <p class="fc-desc">${esc(t('st.allDoneSub'))}</p>
      <div class="cp-actions">
        <button type="button" class="btn btn-hero btn-xl" data-cp="retry">${esc(t('st.retry'))}</button>
        <a class="btn btn-white btn-xl" href="#/stickers">${esc(t('st.openStickers'))}</a>
      </div>
      <div class="fc-note">${esc(t('st.retryNote'))}</div>`;
  }
  function bindCompleteButtons(scope) {
    if (!scope) return;
    scope.querySelectorAll('[data-cp="retry"]').forEach((b) => b.addEventListener('click', () => {
      closeCompletePopup(); sfx.sfxTap(); startRetry();
    }));
  }
  function renderCompleteCard() {
    el.completeCard.innerHTML = `<div class="fc-inner cp-inner">${completeInnerHtml()}</div>`;
    el.completeCard.classList.remove('hidden');
    bindCompleteButtons(el.completeCard);
  }
  function openCompletePopup() {
    openModal(`<div class="cp-modal">${completeInnerHtml()}</div>`, { cls: 'complete-modal' });
    const mr = document.getElementById('modal-root');
    if (mr) { mr.onclick = null; bindCompleteButtons(mr); }
    completeModalOpen = true;
  }
  function closeCompletePopup() {
    if (!completeModalOpen) return;
    completeModalOpen = false;
    try { closeModal(); } catch (_) {}
    renderCompleteCard();
  }
  const onCompleteKey = (e) => { if ((e.key === 'Escape' || e.key === 'Esc') && completeModalOpen) closeCompletePopup(); };
  window.addEventListener('keydown', onCompleteKey);
  cleanups.push(() => window.removeEventListener('keydown', onCompleteKey));

  function showComplete() {
    S.phase = PHASE.DONE;
    el.page.classList.add('is-done');
    el.nearCta.hidden = true; hideRescue(); setBubble('');
    el.receipt.classList.add('hidden'); el.receipt.innerHTML = '';
    el.shop.classList.add('hidden'); el.shop.innerHTML = '';
    if (house) house.setTarget(null);
    if (board) board.setTarget(null);
    updateHudCounts();
    updateNav();
    openCompletePopup();
    try { sfx.sfxFanfare(); } catch (_) {}
    speakSafe(tFor(S.lang, 'st.allDoneSub'), S.lang, { tag: 'complete' });
  }

  function startRetry() {
    store.resetChallenge();
    S.round = 0; S.lastMissionId = null; S.stepIndex = 0; S.mission = null;
    el.completeCard.classList.add('hidden'); el.completeCard.innerHTML = '';
    el.page.classList.remove('is-done');
    toast(t('st.retryToast'), 2200);
    if (house) house.burst(0, 0.6, 3.2, 70);
    startRound();
  }

  // ================= 언어 · 천천히 · 모드 전환 =================
  function setLearningLang(lang) {
    const v = store.setLearningLang(lang);
    if (v === S.lang) return;
    S.lang = v;
    stopSpeak();
    updateLangUi(); updateModeUi(); updateMissionCard(); updateNav(); renderQuickChips(); renderPanel();
    if (S.popup) renderRoomPopup();
    if (S.phase === PHASE.GO || S.phase === PHASE.DOOR) { speakSafe(missionListenText(), S.lang, { tag: 'mission-lang' }); if (avatar && !avatar.isMoving) avatar.play('listen'); }
    toast(S.lang === 'en' ? t('toast.learnEn') : t('toast.learnKo'), 1800);
  }
  function toggleSlow() {
    S.slow = store.setSlowMode(!S.slow);
    updateSlowUi(); sfx.sfxTap();
    toast(S.slow ? t('play.slowOn') : t('play.slowOff'), 1500);
    renderPanel();
  }
  function setPlayMode(mode) {
    const v = mode === 'command' ? 'command' : 'listen';
    if (v === S.playMode) return;
    S.playMode = v;
    hideRescue(); setBubble('');
    if (v === 'command') stopSpeak();
    updateModeUi(); updateNav(); updateMissionCard(); renderPanel();
    if (v === 'command') setTimeout(() => { try { el.cmdInput.focus(); } catch (_) {} }, 60);
    toast(v === 'command' ? t('play.modeCommand') : t('play.modeListen'), 1400);
  }
  function renderCmdChips() {
    const chips = quickCommands(S.lang);
    el.cmdChips.innerHTML = chips.map((c) => `<button type="button" class="vcmd-chip" data-cmd="${esc(c.text)}"><span aria-hidden="true">${c.emoji}</span> ${esc(c.label)}</button>`).join('');
    el.cmdChips.querySelectorAll('.vcmd-chip').forEach((b) => b.addEventListener('click', () => {
      try { b.blur(); } catch (_) {}
      el.cmdInput.value = b.dataset.cmd; submitCommand(b.dataset.cmd, 'key');
    }));
  }
  function toggleCmdMic() {
    if (!speechSupported()) { setBubble(t('play.micUnsupported'), 'hint', 4500); toast(t('play.micUnsupported'), 3000); return; }
    if (S.listeningCmd) { try { recog && recog.stop(); } catch (_) {} return; }
    stopSpeak(); sfx.sfxTap();
    recog = createRecognizer({
      lang: SPEECH_LANG[S.lang] || 'ko-KR',
      onStart: () => { S.listeningCmd = true; el.cmdMic.classList.add('listening'); setBubble(t('play.listening'), 'info', 9000); },
      onResult: (text, alts) => { const list = alts && alts.length ? alts : [text]; handleCommand(list, 'voice'); },
      onError: (code) => { if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'network') setBubble(t('play.micDenied'), 'hint', 6000); else setBubble(t('play.tryAgain'), 'info'); },
      onEnd: () => { S.listeningCmd = false; el.cmdMic.classList.remove('listening'); },
    });
    if (!recog) { setBubble(t('play.micUnsupported'), 'hint'); return; }
    try { recog.start(); S.listeningCmd = true; el.cmdMic.classList.add('listening'); setBubble(t('play.listening'), 'info', 9000); } catch (_) {}
  }

  function updateAll() {
    updateNav(); updateMissionCard(); updateLangUi(); updateModeUi(); updateSlowUi(); updateHudCounts(); renderQuickChips(); renderPanel();
  }

  // ================= 이벤트 연결 =================
  el.nearCta.addEventListener('click', () => {
    if (S.phase !== PHASE.DOOR) return;
    sfx.sfxTap();
    openRoomPopup(S.mission.steps[S.stepIndex].room, { fromCommand: false, source: 'click' });
  });
  el.listen.addEventListener('click', () => onListen());
  el.repeat.addEventListener('click', onRepeatMic);
  el.cmdSend.addEventListener('click', () => { try { el.cmdSend.blur(); } catch (_) {} submitCommand(el.cmdInput.value, 'key'); });
  el.cmdInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitCommand(el.cmdInput.value, 'key'); } });
  el.cmdMic.addEventListener('click', toggleCmdMic);
  el.sound.addEventListener('click', () => { sfx.setMuted(!sfx.isMuted()); el.sound.textContent = sfx.isMuted() ? '🔇' : '🔊'; });
  root.querySelectorAll('.ll-btn').forEach((b) => b.addEventListener('click', () => setLearningLang(b.dataset.learn)));
  root.querySelectorAll('.ps-mode').forEach((b) => b.addEventListener('click', () => { try { b.blur(); } catch (_) {} setPlayMode(b.dataset.pmode); }));
  el.slow.addEventListener('click', toggleSlow);
  el.nav.addEventListener('click', () => { S.panelExpanded = !S.panelExpanded; applyPanelUi(); });
  root.querySelector('#lang-select')?.addEventListener('change', (e) => {
    const code = e.target.value;
    if (code === getLang()) return;
    setLang(code);
    if (rerender) rerender();
  });

  // ---------- 오른쪽 시선 회전 필(◀ 🔄 ▶) — 톡(≈30°) · 꾹(연속) · 🔄 정면 복귀 (20261221-ctrl1) ----------
  const ROT_SPEED = 2.1, ROT_TAP_STEP = 0.52;
  let rotHold = null;
  const camCtl = root.querySelector('#pg-camctl');
  function camObj() { return house ? house.cam : null; }
  function camYawAdd(d) { const c = camObj(); if (c) c.yaw += d; }
  function endRotHold(e) {
    if (!rotHold) return;
    if (e && e.pointerId != null && rotHold.id != null && e.pointerId !== rotHold.id) return;
    const { btn, applied, dir } = rotHold;
    rotHold = null; btn.classList.remove('active');
    if (applied < ROT_TAP_STEP) camYawAdd(dir * (ROT_TAP_STEP - applied));
  }
  camCtl?.querySelectorAll('.cam-btn').forEach((btn) => {
    const kind = btn.dataset.cam;
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    if (kind === 'reset') {
      btn.addEventListener('click', (e) => {
        e.preventDefault(); try { btn.blur(); } catch (_) {}
        camYawAdd(-(camObj() ? camObj().yaw || 0 : 0));
      });
      return;
    }
    const dir = kind === 'left' ? 1 : -1; // ◀ = 시점 왼쪽 · ▶ = 시점 오른쪽
    btn.addEventListener('pointerdown', (e) => {
      if (e.button != null && e.button > 0) return;
      e.preventDefault();
      try { btn.setPointerCapture && btn.setPointerCapture(e.pointerId); } catch (_) {}
      if (rotHold && rotHold.btn) rotHold.btn.classList.remove('active');
      rotHold = { dir, id: e.pointerId, btn, applied: 0 };
      btn.classList.add('active');
    });
    btn.addEventListener('pointerup', endRotHold);
    btn.addEventListener('pointercancel', endRotHold);
    btn.addEventListener('lostpointercapture', endRotHold);
  });

  // 방향 패드 (누르고 있으면 계속 이동 · 톡 누르면 한 걸음)
  const KDIR = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
  let padHold = null;
  function releasePad() { inputDir.active = false; inputDir.x = 0; inputDir.y = 0; padHold = null; root.querySelectorAll('.kp-btn.active').forEach((b) => b.classList.remove('active')); }
  root.querySelectorAll('.kp-btn').forEach((btn) => {
    const dir = btn.dataset.kdir;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR && S.phase !== PHASE.WALK) return;
      if (isOverlayOpen()) return;
      const v = KDIR[dir]; if (!v) return;
      if (avatar && avatar.isMoving) avatar.cancelWalk();
      if (S.phase === PHASE.WALK) { S.phase = PHASE.GO; updateNav(); }
      inputDir.x = v[0]; inputDir.y = v[1]; inputDir.active = true;
      padHold = { dir, t: performance.now() };
      btn.classList.add('active');
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      if (S.use2d) {
        const nx = Math.max(HOUSE.minX, Math.min(HOUSE.maxX, av2d.x + v[0] * 1.3));
        const nz = Math.max(HOUSE.minZ, Math.min(HOUSE.maxZ, av2d.z - v[1] * 1.3));
        board.setAvatarPos(nx, nz); checkProximity2D();
      }
    });
    const end = () => { btn.classList.remove('active'); if (padHold && padHold.dir === dir) releasePad(); };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('pointerleave', () => { if (padHold && padHold.dir === dir) releasePad(); });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // 설치 버튼
  try { mountInstallButtons(root); } catch (_) {}
  const installSlot = root.querySelector('.pt-install');
  if (installSlot && !installSlot.querySelector('[data-pwa-install]')) {
    installSlot.innerHTML = `<button type="button" class="pwa-install-btn pt-install-btn" id="pg-install" title="${esc(t('nav.install'))}">📲</button>`;
    installSlot.querySelector('#pg-install')?.addEventListener('click', () => triggerInstall());
  }

  // 플레이 시간 누적
  const playTimer = setInterval(() => {
    if (cleaned || document.visibilityState === 'hidden') return;
    S.playMsAcc += 5000;
    if (S.playMsAcc >= 5000) { try { store.addPlayMs(S.playMsAcc); } catch (_) {} S.playMsAcc = 0; }
  }, 5000);
  cleanups.push(() => { clearInterval(playTimer); if (S.playMsAcc > 0) { try { store.addPlayMs(S.playMsAcc); } catch (_) {} S.playMsAcc = 0; } });

  // ================= 시작 =================
  updateSlowUi(); updateLangUi(); updateModeUi(); updateHudCounts();
  // QA · 디버그 훅 — 비동기 3D 준비(진행률 표시)가 끝나면 시작 상태로 열어요
  function installHook() {
  window.__mhPlay = {
    state: () => ({
      missionId: S.mission ? S.mission.id : null, stepIndex: S.stepIndex, steps: S.mission ? S.mission.steps.length : 0,
      phase: S.phase, playMode: S.playMode, lang: S.lang, slow: S.slow, use2d: S.use2d, round: S.round,
      failCount: S.failCount, listening: S.listening, listeningCmd: S.listeningCmd,
      doneCount: store.getDoneCount(), bagCount: store.getStickerCount(),
      nearCta: !el.nearCta.hidden, popupOpen: !el.shop.classList.contains('hidden'),
      receiptOpen: !el.receipt.classList.contains('hidden'), completeOpen: completeModalOpen,
      completeCard: !el.completeCard.classList.contains('hidden'),
      rescueOpen: !el.rescue.classList.contains('hidden'),
      missionCardVisible: !el.missionCard.classList.contains('hidden'),
      panelExpanded: S.panelExpanded, panelCollapsed: el.panel.classList.contains('m-collapsed'),
      targetRoom: S.mission ? S.mission.steps[S.stepIndex].room : null,
      targetPlace: S.mission ? S.mission.steps[S.stepIndex].room : null,
    }),
    avatar: () => (avatar ? { x: +avatar.position.x.toFixed(2), y: +avatar.position.y.toFixed(2), z: +avatar.position.z.toFixed(2), anim: avatar.animName, moving: avatar.isMoving } : { x: av2d.x, z: av2d.z, use2d: true }),
    avatar2d: () => ({ ...av2d }),
    town: () => house, house: () => house, stage: () => stage, THREE, board: () => board,
    cameraInfo: () => (house && house.cameraInfo ? house.cameraInfo() : null),
    setYaw: (y) => { if (house && house.cam) house.cam.yaw = Number(y) || 0; },
    loadingPct: () => (el.loading ? Number(el.loading.dataset.pct || 0) : null),
    frontOf: (rid) => (house ? house.frontOf(rid) : roomSpot(ROOM_MAP[rid])),
    navText: () => el.navText.textContent,
    mission: () => (S.mission ? { id: S.mission.id, title: missionTitle(S.mission, S.lang), say: missionSay(S.mission, S.lang), stepIndex: S.stepIndex, steps: S.mission.steps } : null),
    send: (text) => handleCommand([text], 'key'),
    suggest: () => (S.mission ? suggestCommandForStep(S.mission.steps[S.stepIndex], S.lang) : ''),
    stepSay: () => (S.mission ? stepSay(S.mission.steps[S.stepIndex], S.lang) : ''),
    closePopup: () => closeRoomPopup(),
    panelToggle: () => { S.panelExpanded = !S.panelExpanded; applyPanelUi(); },
    micCmd: (text) => handleCommand(Array.isArray(text) ? text : [text], 'voice'),
    speak: (text) => handleListenSpeech(Array.isArray(text) ? text : [text]),
    listen: () => onListen(),
    clickNear: () => { if (!el.nearCta.hidden) el.nearCta.click(); },
    nextStep: () => nextStep(),
    startRound: () => startRound(),
    retry: () => startRetry(),
    setMode: (m) => setPlayMode(m),
    setLang: (l) => setLearningLang(l),
    toggleSlow: () => toggleSlow(),
    teleport: (x, z) => { if (avatar) { avatar.cancelWalk(); avatar.position.set(x, 0, z); if (!S.use2d) checkProximity(); } else if (board) { board.setAvatarPos(x, z); checkProximity2D(); } },
    completeStepNow: (mode = 'click') => {
      if (!S.mission || S.phase === PHASE.DONE) return null;
      const step = S.mission.steps[S.stepIndex];
      finishStep(step, { mode, text: 'QA', missionMatch: true });
      return store.loadState().stickers[0];
    },
    store,
  };
  }
  (async () => {
    if (S.use2d) {
      mount2DBoard();
      window.addEventListener('keydown', onKeyDown2D);
      cleanups.push(() => window.removeEventListener('keydown', onKeyDown2D));
    } else {
      let ok = false;
      try { ok = await setup3D(); } catch (e) { console.error(e); ok = false; }
      if (!ok || cleaned) return;
      setLoad(1, t('load.ready'));
      applyPanelUi(); renderCmdChips(); startRound(); installHook();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (cleaned) return;
      hideLoading();
      return;
    }
    applyPanelUi(); renderCmdChips(); startRound(); installHook();
  })();

  return () => {
    cleaned = true;
    pressed.clear(); releasePad();
    try { stopSpeak(); } catch (_) {}
    try { if (recog) recog.abort && recog.abort(); } catch (_) {}
    clearTimeout(walk2dTimer); clearTimeout(bubbleTimer);
    try { closeModal(); } catch (_) {}
    if (window.__mhPlay) { try { delete window.__mhPlay; } catch (_) { window.__mhPlay = null; } }
    cleanups.forEach((fn) => { try { fn(); } catch (_) {} });
  };
}
