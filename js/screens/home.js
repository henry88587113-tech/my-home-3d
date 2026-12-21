// 🏠 우리 집 · 일상 3D — 홈(랜딩): 첫 화면에서 3D 우리 집으로 바로 출발!
import { t, esc } from '../core/i18n.js?v=20261221-ctrl1';
import { header, bindHeader, openHowTo, footer } from './common.js?v=20261221-ctrl1';
import { summary, TOTAL_MISSIONS } from '../core/store.js?v=20261221-ctrl1';
import { ROOMS, ACTIONS } from '../data/home.js?v=20261221-ctrl1';

export function mountHome(root, { rerender } = {}) {
  const sm = summary();
  const missionPct = Math.round((sm.doneCount / TOTAL_MISSIONS) * 100);
  const chips = ['🛋️', '🍳', '🚿', '🛏️', '🚪', '🧺'].map((e, i) => `<span class="hero-pet" style="--i:${i}" aria-hidden="true">${e}</span>`).join('');
  const steps = [1, 2, 3].map((i) => `
    <div class="safe-step s${i}">
      <div class="ss-num">${i}</div>
      <h3>${esc(t(`home.step${i}t`))}</h3>
      <p>${esc(t(`home.step${i}d`))}</p>
    </div>`).join('');
  const feats = [1, 2, 3, 4, 5, 6].map((i) => `
    <div class="feat-card">
      <h3>${esc(t(`home.f${i}t`))}</h3>
      <p>${esc(t(`home.f${i}d`))}</p>
    </div>`).join('');
  const roomCards = ROOMS.map((p) => `
    <div class="place-card" style="--c:${p.accent}">
      <div class="pc-emoji">${p.emoji}</div>
      <div class="pc-body">
        <b>${esc(p.ko.name)} <small>${esc(p.en.name)}</small></b>
        <p>${esc(p.ko.desc)}</p>
        <div class="pc-items">${p.actions.map((id) => `<span title="${esc(ACTIONS[id].ko)}">${ACTIONS[id].emoji}</span>`).join('')}</div>
      </div>
    </div>`).join('');

  root.innerHTML = `
  <div class="landing notranslate" translate="no">
    ${header('home')}
    <section class="hero">
      <div class="hero-inner">
        <div class="hero-copy">
          <span class="hero-badge">${esc(t('home.badge'))}</span>
          <h1>${esc(t('home.title'))}</h1>
          <p class="hero-lead">${esc(t('home.lead'))}</p>
          <div class="hero-cta">
            <a class="btn btn-hero btn-xl" href="#/play" id="cta-play">${esc(t('home.ctaPlay'))}</a>
            <a class="btn btn-white" href="#/stickers" id="cta-stickers">${esc(t('home.ctaStickers'))}</a>
            <a class="btn btn-white btn-ghosty" href="#/play?mode=2d" id="cta-2d">${esc(t('home.cta2d'))}</a>
          </div>
          <div class="hero-stats">
            <div class="hero-stat"><b>6</b><span>${esc(t('home.statRooms'))}</span></div>
            <div class="hero-stat"><b>24</b><span>${esc(t('home.statMissions'))}</span></div>
            <div class="hero-stat"><b>7</b><span>${esc(t('home.statLangs'))}</span></div>
            <div class="hero-stat"><b>${esc(t('home.statFreeVal'))}</b><span>${esc(t('home.statFree'))}</span></div>
          </div>
          ${sm.doneCount > 0 || sm.stickerCount > 0 ? `
          <div class="hero-progress">
            <div class="hp-label">${esc(t('home.progress', { m: sm.doneCount, r: sm.stickerCount }))}</div>
            <div class="hp-bar"><i style="width:${missionPct}%"></i></div>
          </div>` : ''}
        </div>
        <div class="hero-visual" id="hero-visual">
          <img class="hero-img" src="./assets/hero-home.jpg" alt="우리 집 · 일상 3D 미리보기" onerror="this.style.display='none'">
          <div class="hero-scene-fallback" aria-hidden="true">🛋️🍳🛏️🚿🧺🚪</div>
          <div class="hero-chips" aria-hidden="true">${chips}</div>
          <div class="hero-tagline">👂 → 🎤 → ⭐</div>
        </div>
      </div>
    </section>

    <section class="section" id="modes">
      <div class="section-head">
        <div>
          <div class="kicker">TWO-WAY MISSION</div>
          <h2>${esc(t('home.modesTitle'))}</h2>
        </div>
      </div>
      <div class="mode-grid">
        <div class="mode-card mode-a">
          <h3>${esc(t('home.modeAt'))}</h3>
          <p>${esc(t('home.modeAd'))}</p>
          <div class="mode-chat"><span class="mc-ai">🤖</span><span class="mc-say">“거실 불 끄고 침실 침대로 가!”</span></div>
        </div>
        <div class="mode-card mode-b">
          <h3>${esc(t('home.modeBt'))}</h3>
          <p>${esc(t('home.modeBd'))}</p>
          <div class="mode-chat"><span class="mc-ai">🧒</span><span class="mc-say">“주방가서물마셔” → 🚶🍳 → ⭐</span></div>
        </div>
      </div>
    </section>

    <section class="section" id="steps">
      <div class="section-head">
        <div>
          <div class="kicker">SAFE 3-STEP LOOP</div>
          <h2>${esc(t('home.stepsTitle'))}</h2>
        </div>
      </div>
      <div class="safe-grid">${steps}</div>
    </section>

    <section class="section" id="rooms">
      <div class="section-head">
        <div>
          <div class="kicker">6 ROOMS</div>
          <h2>${esc(t('home.roomsTitle'))}</h2>
          <p class="section-sub">${esc(t('home.roomsSub'))}</p>
        </div>
      </div>
      <div class="place-grid cols-3">${roomCards}</div>
    </section>

    <section class="section" id="features">
      <div class="section-head">
        <div>
          <div class="kicker">FEATURES</div>
          <h2>${esc(t('home.featTitle'))}</h2>
        </div>
      </div>
      <div class="feat-grid">${feats}</div>
    </section>

    <section class="section quick-row">
      <a class="quick-card" href="#/stickers"><b>${esc(t('nav.stickers'))}</b><span>${esc(t('stickers.sub'))}</span></a>
      <a class="quick-card" href="#/admin"><b>${esc(t('nav.admin'))}</b><span>${esc(t('admin.sub'))}</span></a>
      <button type="button" class="quick-card qc-btn" id="home-how"><b>${esc(t('nav.guide'))}</b><span>${esc(t('how.title'))}</span></button>
    </section>
    ${footer()}
  </div>`;

  bindHeader(root, { rerender });
  root.querySelector('#home-how')?.addEventListener('click', openHowTo);
  return () => {};
}
