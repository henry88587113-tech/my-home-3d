// 🏠 우리 집 · 일상 3D — 🎒 내 스티커 도감 (6개 공간 · 모은 생활 스티커 + 한/영 문장 🔊 다시 듣기)
import { t, esc } from '../core/i18n.js?v=20261221-muse1';
import { header, bindHeader, footer, uiRoom } from './common.js?v=20261221-muse1';
import * as sfx from '../core/sfx.js?v=20261221-muse1';
import { speak, stopSpeak } from '../core/tts.js?v=20261221-muse1';
import * as store from '../core/store.js?v=20261221-muse1';
import { ROOMS, ROOM_MAP, MISSION_MAP } from '../data/home.js?v=20261221-muse1';
import { fmtDate as fmtTs } from '../core/ui.js?v=20261221-muse1';

function stickerCard(r) {
  const p = ROOM_MAP[r.roomId] || { emoji: '⭐', accent: '#e0733a', ko: { name: '' } };
  const m = r.missionId && MISSION_MAP[r.missionId] ? MISSION_MAP[r.missionId] : null;
  const learn = store.getLearningLang();
  return `
    <article class="sticker-card" data-sid="${esc(r.id)}" style="--c:${p.accent}">
      <div class="sc-top">
        <div class="sc-medal" aria-hidden="true"><span>${r.emoji || '⭐'}</span></div>
        <div class="sc-title">
          <b>${esc(r.labelKo || '')} <small>${esc(r.labelEn || '')}</small></b>
          <span class="sc-room">${p.emoji} ${esc(uiRoom(p))} · ${esc(fmtTs(r.ts))}</span>
          <span class="sc-mission">${m ? '🎯 ' + esc(m[learn] ? m[learn].title : m.ko.title) : esc(t('stickers.freeCmd'))}</span>
        </div>
        <span class="sc-no">#${esc(r.no || '')}</span>
      </div>
      <div class="rc-sentence ko"><span class="rc-flag">🇰🇷</span><b>${esc(r.ko || '')}</b><button type="button" class="rc-say" data-say="ko" data-id="${esc(r.id)}" aria-label="${esc(t('pop.again'))}">🔊</button></div>
      <div class="rc-sentence en"><span class="rc-flag">🇺🇸</span><b>${esc(r.en || '')}</b><button type="button" class="rc-say" data-say="en" data-id="${esc(r.id)}" aria-label="${esc(t('pop.again'))}">🔊</button></div>
    </article>`;
}

export function mountStickers(root, { rerender } = {}) {
  const st = store.loadState();
  const sm = store.summary(st);
  const bag = st.stickers || [];
  const pct = Math.round((sm.roomsCollected / ROOMS.length) * 100);

  const roomCards = ROOMS.map((p) => {
    const list = bag.filter((r) => r.roomId === p.id);
    if (!list.length) {
      return `<div class="bag-place locked" data-place="${p.id}" style="--c:${p.accent}">
        <div class="bp-emoji">${p.emoji}</div>
        <div class="bp-body"><b>???</b><small>${esc(t('stickers.lockedTitle'))}</small><span>${esc(uiRoom(p))}</span></div>
      </div>`;
    }
    const last = list[0];
    return `<div class="bag-place got" data-place="${p.id}" style="--c:${p.accent}">
      <div class="bp-emoji">${p.emoji}</div>
      <div class="bp-body">
        <b>${esc(uiRoom(p))}</b>
        <span class="bp-count">⭐ ${esc(t('stickers.countN', { n: list.length }))}</span>
        <div class="bp-sentence">
          <button type="button" class="bp-say" data-say="ko" data-id="${esc(last.id)}">🇰🇷 🔊</button>
          <button type="button" class="bp-say" data-say="en" data-id="${esc(last.id)}">🇺🇸 🔊</button>
        </div>
      </div>
    </div>`;
  }).join('');

  root.innerHTML = `
  <div class="page notranslate" translate="no">
    ${header('stickers')}
    <main class="page-main">
      <section class="page-head">
        <div>
          <h1>${esc(t('stickers.title'))}</h1>
          <p>${esc(t('stickers.sub'))}</p>
        </div>
        <div class="dex-progress">
          <div class="dp-top"><b>${esc(t('stickers.progress', { p: sm.roomsCollected, n: sm.stickerCount }))}</b><span>${pct}%</span></div>
          <div class="hp-bar"><i style="width:${pct}%"></i></div>
        </div>
      </section>

      ${bag.length === 0 ? `<div class="empty-cta">
        <span>${esc(t('stickers.emptyHint'))}</span>
        <a class="btn btn-hero" href="#/play">${esc(t('stickers.goPlay'))}</a>
      </div>` : ''}

      <div class="dex-legend">💡 ${esc(t('stickers.legend'))}</div>
      <div class="bag-places rooms-6" id="bag-places">${roomCards}</div>

      <section class="panel">
        <h2>${esc(t('stickers.gridTitle', { n: bag.length }))}</h2>
        <div class="sticker-grid" id="sticker-grid">
          ${bag.length ? bag.map(stickerCard).join('') : `<p class="admin-empty">${esc(t('admin.noData'))}</p>`}
        </div>
      </section>
      <div class="row" style="margin-top:14px">
        <a class="btn btn-hero" href="#/play">${esc(t('stickers.goPlay'))}</a>
        <a class="btn btn-white" href="#/">${esc(t('nav.hubHome'))}</a>
      </div>
    </main>
    ${footer()}
  </div>`;

  bindHeader(root, { rerender });

  const say = (rid, lang) => {
    sfx.sfxTap();
    const r = bag.find((x) => x.id === rid); if (!r) return;
    const text = lang === 'en' ? r.en : r.ko;
    stopSpeak();
    speak(text, lang === 'en' ? 'en' : 'ko', { rate: 0.85, tag: 'stickers' });
  };
  root.querySelectorAll('.rc-say, .bp-say').forEach((b) => b.addEventListener('click', () => say(b.dataset.id, b.dataset.say)));
  window.__mhStickers = { count: bag.length, rooms: sm.roomsCollected, say };
  return () => { try { stopSpeak(); } catch (_) {} try { delete window.__mhStickers; } catch (_) { window.__mhStickers = null; } };
}
