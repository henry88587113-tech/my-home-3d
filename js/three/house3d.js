// 🏠 우리 집 · 일상 3D — 살아 숨 쉬는 밝고 따뜻한 3D 우리 집 (6개 공간 · 창문 햇빛 · 나무 바닥 · 러그 · 벽시계 · 화분)
// · 모든 것이 코드로 만든 절차적 3D (외부 모델·이미지 파일 0개 → 0원 · 빠른 로딩)
// · 6개 공간: 🛋️ 거실 · 🍳 주방 · 🚿 욕실 · 🛏️ 침실 · 🚪 현관 · 🧺 세탁실/베란다 (열린 오픈 플랜)
import { THREE, canvasTex, std, makeLabelSprite } from './engine.js?v=20261221-muse1';
import { ROOMS, ROOM_MAP, SPAWN, HOUSE } from '../data/home.js?v=20261221-muse1';
import { getLang } from '../core/i18n.js?v=20261221-muse1';

function makeRng(seed = 20261220) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const FLOOR_RECTS = {
  living:   { x1: -10.72, x2: -2.22, z1: -6.24, z2: -0.12 },
  kitchen:  { x1: -2.18, x2: 4.22, z1: -6.24, z2: -0.12 },
  bathroom: { x1: 4.24, x2: 10.72, z1: -6.24, z2: -0.12 },
  bedroom:  { x1: -10.72, x2: -3.62, z1: 0.12, z2: 6.24 },
  entrance: { x1: -3.58, x2: 3.22, z1: 0.12, z2: 6.24 },
  laundry:  { x1: 3.26, x2: 10.72, z1: 0.12, z2: 6.24 },
};

export async function createHouse(stage, { onProgress } = {}) {
  const progressTick = async (p) => {
    if (onProgress) { try { onProgress(p); } catch (_) {} }
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  };
  const uiRoomName = (r) => (getLang() === 'ko' ? r.ko.name : r.en.name);
  const { scene, camera } = stage;
  const rng = makeRng(20261220);
  const updaters = [];
  const obstacles = [];

  const _m = new Map();
  function mat(color, opts = {}) {
    const key = color + '|' + JSON.stringify(opts);
    if (!_m.has(key)) _m.set(key, std(color, opts));
    return _m.get(key);
  }
  function addBox(parent, w, h, d, color, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || mat(color, o.mopts || {}));
    m.position.set(x, y, z);
    if (o.rotY) m.rotation.y = o.rotY;
    if (o.rotX) m.rotation.x = o.rotX;
    if (o.rotZ) m.rotation.z = o.rotZ;
    m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
    parent.add(m); return m;
  }
  function addCyl(parent, rTop, rBot, h, color, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, o.seg || 20), o.mat || mat(color, o.mopts || {}));
    m.position.set(x, y, z);
    if (o.rotX) m.rotation.x = o.rotX; if (o.rotZ) m.rotation.z = o.rotZ; if (o.rotY) m.rotation.y = o.rotY;
    m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
    parent.add(m); return m;
  }
  function addSphere(parent, r, color, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.seg || 16, o.seg2 || 12), o.mat || mat(color, o.mopts || {}));
    m.position.set(x, y, z);
    if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
    m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
    parent.add(m); return m;
  }
  function addLine(parent, x1, y1, z1, x2, y2, z2, color = '#556', r = 0.025) {
    const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2);
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat(color, { metal: 0.4, rough: 0.4 }));
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    m.castShadow = true; parent.add(m); return m;
  }

  // ================= 하늘 · 해 · 구름 (우리 집 위 화창한 하늘) =================
  const skyGeo = new THREE.SphereGeometry(170, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color('#4d9be8') },
      mid: { value: new THREE.Color('#b5e2ff') },
      bot: { value: new THREE.Color('#fff3dc') },
    },
    vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vPos; uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
      void main(){ float h = normalize(vPos).y;
        vec3 c = h > 0.2 ? mix(mid, top, clamp((h - 0.2) / 0.6, 0.0, 1.0)) : mix(bot, mid, clamp((h + 0.08) / 0.28, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0); }`,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
  scene.fog = new THREE.Fog('#e6f3ff', 46, 120);

  const sunTex = canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.18, 'rgba(255,246,190,0.95)');
    g.addColorStop(0.45, 'rgba(255,230,150,0.35)'); g.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sunSprite.position.set(-52, 66, -96); sunSprite.scale.set(64, 64, 1); scene.add(sunSprite);

  const cloudTex = canvasTex(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    [[150, 150, 74], [230, 120, 86], [320, 135, 78], [390, 160, 62], [255, 170, 92], [190, 175, 64]].forEach(([x, y, r]) => {
      const g = ctx.createRadialGradient(x, y - r * 0.2, r * 0.15, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.98)'); g.addColorStop(0.6, 'rgba(255,255,255,0.82)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });
  });
  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
    const ang = (i / 8) * Math.PI * 2 + rng() * 0.5; const rad = 70 + rng() * 45;
    sp.position.set(Math.cos(ang) * rad, 30 + rng() * 16, Math.sin(ang) * rad);
    const sc = 20 + rng() * 14; sp.scale.set(sc, sc * 0.5, 1);
    scene.add(sp); clouds.push({ sp, speed: 0.22 + rng() * 0.3 });
  }

  // ================= 조명 =================
  try { stage.renderer.toneMappingExposure = 0.98; } catch (_) {}
  scene.add(new THREE.HemisphereLight('#fff1dc', '#9a7448', 0.56));
  scene.add(new THREE.AmbientLight('#ffeed8', 0.1));
  const sun = new THREE.DirectionalLight('#ffe9c2', 1.38);
  sun.position.set(-15, 26, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -22; sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -18;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035;
  scene.add(sun); scene.add(sun.target);
  updaters.push(() => { sun.position.set(-15, 26, 15); sun.target.position.set(0, 0, 0); });
  // 집 안을 따뜻하게 채우는 작은 실내 조명 (바닥 반사광 느낌)
  const warmA = new THREE.PointLight('#ffd9a0', 0.26, 22, 1.8); warmA.position.set(-5.5, 3.4, -2.6); scene.add(warmA);
  const warmB = new THREE.PointLight('#ffe6c0', 0.22, 22, 1.8); warmB.position.set(5.5, 3.4, 2.4); scene.add(warmB);
  await progressTick(0.1);

  // ================= 잔디 · 바깥 정원 =================
  const GSIZE = 70;
  const lawnTex = canvasTex(1024, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#93d472'); g.addColorStop(0.5, '#9bd978'); g.addColorStop(1, '#86ca64');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const x = rng() * w, y = rng() * h, r = 5 + rng() * 22;
      ctx.fillStyle = ['rgba(124,198,90,0.30)', 'rgba(166,228,128,0.28)', 'rgba(110,184,80,0.24)', 'rgba(184,236,146,0.20)'][i % 4];
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, rng() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = ['rgba(255,255,255,0.85)', 'rgba(255,224,102,0.88)', 'rgba(255,150,190,0.82)', 'rgba(190,160,255,0.78)'][i % 4];
      ctx.beginPath(); ctx.arc(rng() * w, rng() * h, 1.5 + rng() * 1.8, 0, Math.PI * 2); ctx.fill();
    }
  });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(GSIZE, GSIZE), new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.96 }));
  lawn.rotation.x = -Math.PI / 2; lawn.position.y = -0.02; lawn.receiveShadow = true; scene.add(lawn);

  // 바깥 원경 나무·울타리 (우리 집을 감싸는 아기자기한 정원)
  const trunkC = '#8a5c34'; const leafCols = ['#4fa34a', '#5fb85a', '#3f8f3f', '#6cc063'];
  const leafGeo = new THREE.IcosahedronGeometry(1, 1);
  function addTree(x, z, scale = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const h = 2.2 * scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, h, 8), mat(trunkC, { rough: 0.9 }));
    trunk.position.y = h / 2; trunk.castShadow = true; g.add(trunk);
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(leafGeo, mat(leafCols[i % 4], { rough: 0.92, flat: true }));
      const off = [[0, 0, 0, 1.15], [0.75, -0.2, 0.2, 0.85], [-0.7, -0.15, -0.2, 0.9], [0.12, 0.72, -0.12, 0.8], [-0.25, 0.25, 0.68, 0.72]][i];
      m.position.set(off[0] * scale, h + 0.55 * scale + off[1] * scale, off[2] * scale);
      m.scale.set(off[3] * scale * 1.1, off[3] * scale * 0.95, off[3] * scale);
      m.castShadow = true; g.add(m);
    }
    scene.add(g); return g;
  }
  [[-15.5, -9.5, 1.25], [15.6, -9.2, 1.35], [-16.2, 9.0, 1.3], [16.0, 9.4, 1.2], [-13.8, 0.2, 0.95], [14.0, 0.5, 1.0], [0, -11.8, 1.3], [-6.5, 12.6, 1.15], [7.5, 12.4, 1.25]].forEach(([x, z, s]) => addTree(x, z, s));
  // 작은 울타리 (북쪽)
  const fenceMat = mat('#f7efe0', { rough: 0.85 });
  for (let i = -11; i <= 11; i++) {
    addBox(scene, 0.16, 0.75, 0.12, '', i * 1.25, 0.36, -9.4, { mat: fenceMat });
  }
  addBox(scene, 27.5, 0.12, 0.1, '', 0, 0.58, -9.4, { mat: fenceMat });
  addBox(scene, 27.5, 0.12, 0.1, '', 0, 0.28, -9.4, { mat: fenceMat });

  // ================= 우리 집 바닥 슬래브 · 외벽 =================
  const slab = addBox(scene, 22.9, 0.3, 13.9, '#e7d3b4', 0, -0.15, 0, { mopts: { rough: 0.9 } });
  slab.receiveShadow = true;
  // 발코니 현관 앞 돌계단
  addBox(scene, 2.4, 0.16, 1.0, '#e9d9bd', -0.2, 0.02, 7.15, { mopts: { rough: 0.9 } });
  addBox(scene, 1.8, 0.16, 0.7, '#e2cfae', -0.2, 0.17, 7.35, { mopts: { rough: 0.9 } });

  const WALL_H = 2.9, WALL_T = 0.26;
  const wallC = '#f7e2c6', wainscotC = '#dcb388', wallTrim = '#f3ddc0';
  function outerWall(w, h, d, x, y, z) {
    const m = addBox(scene, w, h, d, wallC, x, y, z, { mopts: { rough: 0.9 } });
    return m;
  }
  // 네 외벽 — 앞쪽(남쪽)은 인형의 집처럼 낮게 잘라 열어 둔 커트어웨이 벽!
  const SOUTH_H = 0.62;
  outerWall(22.5, WALL_H, WALL_T, 0, WALL_H / 2, -6.5);
  outerWall(22.5, SOUTH_H, WALL_T, 0, SOUTH_H / 2, 6.5);
  outerWall(WALL_T, WALL_H, 13.3, -11.13, WALL_H / 2, 0);
  outerWall(WALL_T, WALL_H, 13.3, 11.13, WALL_H / 2, 0);
  // 남쪽 낮은 벽 윗면 나무 상판 + 베란다 유리 난간
  addBox(scene, 22.7, 0.1, 0.36, '', 0, SOUTH_H + 0.05, 6.5, { mat: mat('#c98a55', { rough: 0.7 }) });
  const railGlass = new THREE.MeshStandardMaterial({ color: '#cfeeff', roughness: 0.12, metalness: 0.08, transparent: true, opacity: 0.34, emissive: '#9fd6f2', emissiveIntensity: 0.2 });
  addBox(scene, 7.2, 0.85, 0.05, '', 6.95, SOUTH_H + 0.55, 6.48, { mat: railGlass, cast: false });
  addBox(scene, 7.3, 0.07, 0.09, '#b7c3cc', 6.95, SOUTH_H + 0.99, 6.48, { mopts: { metal: 0.6, rough: 0.3 } });
  [3.35, 5.15, 6.95, 8.75, 10.55].forEach((x) => addBox(scene, 0.07, 0.9, 0.09, '#b7c3cc', x, SOUTH_H + 0.45, 6.48, { mopts: { metal: 0.6, rough: 0.3 } }));
  // 남쪽 꽃상자
  addBox(scene, 1.3, 0.2, 0.26, '#c98a55', -7.2, SOUTH_H + 0.16, 6.38);
  for (let i = 0; i < 6; i++) {
    addSphere(scene, 0.11, ['#ff7aa8', '#ffd23f', '#ff8f4d', '#b384ff', '#ff5b6a', '#ffffff'][i], -7.7 + i * 0.2, SOUTH_H + 0.33, 6.36, { mopts: { rough: 0.8 } });
    addSphere(scene, 0.09, '#4fa34a', -7.7 + i * 0.2, SOUTH_H + 0.26, 6.36, { mopts: { rough: 0.9 } });
  }
  // 안쪽 몰딩(걸레받이) · 상단 몰딩
  const skirting = mat(wainscotC, { rough: 0.85 });
  addBox(scene, 22.1, 0.22, 0.08, '', 0, 0.11, -6.33, { mat: skirting, cast: false });
  addBox(scene, 22.1, 0.22, 0.08, '', 0, 0.11, 6.33, { mat: skirting, cast: false });
  addBox(scene, 0.08, 0.22, 12.8, '', -10.96, 0.11, 0, { mat: skirting, cast: false });
  addBox(scene, 0.08, 0.22, 12.8, '', 10.96, 0.11, 0, { mat: skirting, cast: false });
  const crown = mat(wallTrim, { rough: 0.85 });
  addBox(scene, 22.3, 0.2, 0.34, '', 0, WALL_H + 0.08, -6.5, { mat: crown });
  addBox(scene, 0.34, 0.2, 13.3, '', -11.13, WALL_H + 0.08, 0, { mat: crown });
  addBox(scene, 0.34, 0.2, 13.3, '', 11.13, WALL_H + 0.08, 0, { mat: crown });
  // 벽 상단 띠 (따뜻한 포인트)
  addBox(scene, 22.0, 0.1, 0.05, '#f5c99b', 0, 2.42, -6.33, { cast: false });
  addBox(scene, 0.05, 0.1, 12.7, '#f5c99b', -10.96, 2.42, 0, { cast: false });
  addBox(scene, 0.05, 0.1, 12.7, '#f5c99b', 10.96, 2.42, 0, { cast: false });

  // ---------- 창문 (벽 위에 창틀 + 유리 + 커튼 + 햇빛) ----------
  const glassMat = new THREE.MeshStandardMaterial({ color: '#bfe9ff', roughness: 0.12, metalness: 0.08, emissive: '#8fd0f0', emissiveIntensity: 0.35, transparent: true, opacity: 0.88 });
  const frameMat = mat('#ffffff', { rough: 0.6 });
  function addWindowOnWall(side, cx, y0, w, h, { curtain = null, frosted = false } = {}) {
    const g = new THREE.Group();
    const along = side === 'N' || side === 'S' ? 'x' : 'z';
    const zOff = side === 'N' ? -6.33 : side === 'S' ? 6.33 : 0;
    const xOff = side === 'W' ? -10.96 : side === 'E' ? 10.96 : 0;
    const rotY = side === 'N' ? 0 : side === 'S' ? Math.PI : side === 'W' ? Math.PI / 2 : -Math.PI / 2;
    g.position.set(along === 'x' ? cx : xOff, 0, along === 'x' ? zOff : cx);
    g.rotation.y = rotY;
    // 로컬: 창문이 z=0 평면, 앞쪽 +z
    const fr = 0.12;
    addBox(g, w + fr * 2, fr, 0.14, '', 0, y0 + h / 2 + fr / 2, 0.02, { mat: frameMat });
    addBox(g, w + fr * 2, fr, 0.14, '', 0, y0 - h / 2 - fr / 2, 0.02, { mat: frameMat });
    addBox(g, fr, h, 0.14, '', -w / 2 - fr / 2, y0, 0.02, { mat: frameMat });
    addBox(g, fr, h, 0.14, '', w / 2 + fr / 2, y0, 0.02, { mat: frameMat });
    addBox(g, 0.07, h, 0.12, '', 0, y0, 0.04, { mat: frameMat });
    addBox(g, w, 0.07, 0.12, '', 0, y0, 0.04, { mat: frameMat });
    const glass = addBox(g, w, h, 0.06, '', 0, y0, 0.01, { mat: frosted ? mat('#e6f7ff', { rough: 0.5, emissive: '#cfeeff', ei: 0.5, opacity: 0.92 }) : glassMat, cast: false });
    glass.renderOrder = 2;
    // 창턱
    addBox(g, w + 0.5, 0.09, 0.34, '', 0, y0 - h / 2 - 0.2, 0.16, { mat: frameMat });
    // 커튼 (양옆 + 커튼봉)
    if (curtain) {
      const cm = mat(curtain, { rough: 0.92 });
      addBox(g, 0.42, h + 0.42, 0.1, '', -w / 2 - 0.16, y0 + 0.06, 0.2, { mat: cm });
      addBox(g, 0.42, h + 0.42, 0.1, '', w / 2 + 0.16, y0 + 0.06, 0.2, { mat: cm });
      addBox(g, w + 1.1, 0.07, 0.07, '#b9814f', 0, y0 + h / 2 + 0.36, 0.24, { mat: mat('#b9814f', { rough: 0.6 }) });
    }
    scene.add(g);
    return g;
  }
  // 북쪽 벽 창문 (거실 · 주방 · 욕실)
  addWindowOnWall('N', -3.8, 1.72, 2.0, 1.35, { curtain: '#f4b183' });
  addWindowOnWall('N', 0.95, 1.72, 1.7, 1.2, { curtain: '#ffe08a' });
  addWindowOnWall('N', 7.35, 1.78, 1.5, 1.05, { curtain: '#bfe3f7', frosted: true });
  // 서쪽 벽 창문 (침실 옆 창)
  addWindowOnWall('W', 4.4, 1.72, 1.2, 1.1, { curtain: '#c9b8f0' });
  // 동쪽 벽 창문 (베란다 옆 창)
  addWindowOnWall('E', 3.6, 1.72, 1.3, 1.15, { curtain: '#a8e0c0' });

  // ---------- 창문 햇빛 빛줄기 ----------
  await progressTick(0.32);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  function addBeam(x, z, w, len, rotY, tilt = 0.5) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), beamMat);
    m.position.set(x, 1.55, z); m.rotation.set(-Math.PI / 2 + tilt, rotY, 0);
    scene.add(m); return m;
  }
  addBeam(-3.8, -4.5, 1.9, 3.4, 0, 0.55);
  addBeam(0.95, -4.6, 1.5, 3.0, 0, 0.55);
  addBeam(-9.4, 4.4, 1.3, 3.0, Math.PI / 2, 0.55);
  addBeam(9.6, 3.6, 1.4, 3.0, -Math.PI / 2, 0.55);

  // ---------- 벽시계 (거실 북쪽 벽) ----------
  {
    const clockTex = canvasTex(256, 256, (ctx, w, h) => {
      const c = w / 2; const R = w * 0.46;
      ctx.clearRect(0, 0, w, h);
      ctx.beginPath(); ctx.arc(c, c, R + 6, 0, Math.PI * 2); ctx.fillStyle = '#f7e6c4'; ctx.fill();
      ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fillStyle = '#fffdf6'; ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = '#c2703d'; ctx.stroke();
      ctx.fillStyle = '#4a3220'; ctx.font = '900 26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      [[12, 0, -0.66], [3, 0.66, 0], [6, 0, 0.66], [9, -0.66, 0], [1, 0.33, -0.57], [2, 0.57, -0.33], [4, 0.57, 0.33], [5, 0.33, 0.57], [7, -0.33, 0.57], [8, -0.57, 0.33], [10, -0.57, -0.33], [11, -0.33, -0.57]].forEach(([n, dx, dy]) => ctx.fillText(String(n), c + dx * R, c + dy * R));
      const now = new Date();
      const hr = (now.getHours() % 12) + now.getMinutes() / 60;
      const mn = now.getMinutes();
      ctx.strokeStyle = '#3a2a1c'; ctx.lineCap = 'round';
      ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c + Math.sin((hr / 12) * Math.PI * 2) * R * 0.48, c - Math.cos((hr / 12) * Math.PI * 2) * R * 0.48); ctx.stroke();
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c + Math.sin((mn / 60) * Math.PI * 2) * R * 0.72, c - Math.cos((mn / 60) * Math.PI * 2) * R * 0.72); ctx.stroke();
      ctx.beginPath(); ctx.arc(c, c, 9, 0, Math.PI * 2); ctx.fillStyle = '#c2703d'; ctx.fill();
    });
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.46, 32), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.7 }));
    clock.position.set(-4.5, 2.68, -6.34); scene.add(clock);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 10, 36), mat('#c2703d', { rough: 0.5 }));
    rim.position.set(-4.5, 2.68, -6.33); scene.add(rim);
  }
  // ---------- 액자 3개 ----------
  function addFrame(x, y, z, rotY, w, h, bg, accent) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY;
    addBox(g, w + 0.1, h + 0.1, 0.06, '#8f5e34', 0, 0, 0, { mopts: { rough: 0.6 }, cast: false });
    addBox(g, w, h, 0.07, bg, 0, 0, 0.01, { cast: false });
    addBox(g, w * 0.55, h * 0.5, 0.08, accent, 0, 0.02, 0.015, { cast: false });
    scene.add(g);
  }
  addFrame(-8.9, 2.05, -6.33, 0, 1.0, 0.72, '#ffe9c9', '#e0733a');
  addFrame(1.9, 2.08, -6.33, 0, 0.8, 0.6, '#e3f4d8', '#4f9d69');
  addFrame(-3.55, 2.0, 6.32, Math.PI, 0.78, 0.6, '#f1e6ff', '#7d68cc');

  // ================= 공간별 바닥 · 러그 =================
  await progressTick(0.44);
  const woodTex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c08450'; ctx.fillRect(0, 0, w, h);
    const rows = 8; const ph = h / rows;
    const cols = ['#b97c48', '#c68a52', '#b0733f', '#cf955f', '#bd8150', '#c58a55', '#b47642', '#d09a64'];
    for (let i = 0; i < rows; i++) {
      ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(0, i * ph, w, ph - 2);
      ctx.fillStyle = 'rgba(110,68,30,0.35)'; ctx.fillRect(0, i * ph + ph - 2, w, 2);
      for (let k = 0; k < 8; k++) {
        ctx.strokeStyle = 'rgba(115,70,32,0.10)'; ctx.lineWidth = 1.5;
        const y = i * ph + 4 + rng() * (ph - 8);
        ctx.beginPath(); ctx.moveTo(rng() * w, y); ctx.lineTo(rng() * w, y); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(110,68,30,0.30)'; ctx.fillRect(((i * 151) % w), i * ph, 2, ph - 2);
    }
  });
  function tileTex(base, line, n = 4, alt = 'rgba(255,255,255,0.10)') {
    return canvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
      const s = w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2 === 0) { ctx.fillStyle = alt; ctx.fillRect(i * s, j * s, s, s); }
      ctx.strokeStyle = line; ctx.lineWidth = 3;
      for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke(); }
    });
  }
  const FLOOR_STYLE = {
    living: { tex: woodTex, repeat: [4.2, 3.0], rough: 0.72 },
    kitchen: { tex: tileTex('#f3dfba', 'rgba(196,150,96,0.62)', 4, 'rgba(255,255,255,0.20)'), repeat: [3.2, 3.0], rough: 0.72 },
    bathroom: { tex: tileTex('#c3e3f0', 'rgba(98,152,184,0.62)', 5, 'rgba(255,255,255,0.26)'), repeat: [3.2, 3.0], rough: 0.6 },
    bedroom: { tex: woodTex, repeat: [3.6, 3.0], rough: 0.74 },
    entrance: { tex: tileTex('#e2d2b8', 'rgba(172,140,100,0.66)', 4, 'rgba(255,255,255,0.22)'), repeat: [3.4, 3.0], rough: 0.8 },
    laundry: { tex: tileTex('#e6b98f', 'rgba(168,106,66,0.56)', 4, 'rgba(255,255,255,0.16)'), repeat: [3.6, 3.0], rough: 0.82 },
  };
  ROOMS.forEach((r) => {
    const rc = FLOOR_RECTS[r.id];
    const w = rc.x2 - rc.x1, d = rc.z2 - rc.z1;
    const st = FLOOR_STYLE[r.id];
    const tex = st.tex.clone(); tex.needsUpdate = true;
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(st.repeat[0], st.repeat[1]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: st.rough, metalness: 0 }));
    m.rotation.x = -Math.PI / 2; m.position.set((rc.x1 + rc.x2) / 2, 0.012, (rc.z1 + rc.z2) / 2); m.receiveShadow = true;
    scene.add(m);
  });
  // 공간 경계 나무 띠 (열린 오픈 플랜 구분선)
  const edgeMat = mat('#b9814f', { rough: 0.7 });
  [-2.2, 4.23].forEach((x) => addBox(scene, 0.07, 0.03, 6.12, '', x, 0.021, -3.18, { mat: edgeMat, cast: false }));
  [-3.6, 3.24].forEach((x) => addBox(scene, 0.07, 0.03, 6.12, '', x, 0.021, 3.18, { mat: edgeMat, cast: false }));
  addBox(scene, 21.44, 0.03, 0.07, '', 0, 0.021, 0, { mat: edgeMat, cast: false });

  // 러그
  function addRug(x, z, w, d, color, border = '#fff7ea', round = false) {
    const g = new THREE.Group(); g.position.set(x, 0.03, z);
    const m1 = round ? new THREE.Mesh(new THREE.CircleGeometry(Math.max(w, d) / 2 + 0.12, 40), mat(border, { rough: 0.98 })) : new THREE.Mesh(new THREE.PlaneGeometry(w + 0.24, d + 0.24), mat(border, { rough: 0.98 }));
    m1.rotation.x = -Math.PI / 2; m1.receiveShadow = true; g.add(m1);
    const m2 = round ? new THREE.Mesh(new THREE.CircleGeometry(Math.max(w, d) / 2, 40), mat(color, { rough: 0.98 })) : new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color, { rough: 0.98 }));
    m2.rotation.x = -Math.PI / 2; m2.position.y = 0.004; m2.receiveShadow = true; g.add(m2);
    scene.add(g); return g;
  }
  addRug(-7.6, -3.1, 4.4, 2.5, '#f6c7a5', '#fff7ea');
  addRug(-7.0, 2.85, 2.6, 1.7, '#d9ccf5', '#fbf8ff');
  addRug(6.9, 3.35, 2.1, 1.4, '#bfe7d1', '#f4fff9');
  addRug(7.4, -2.75, 1.3, 0.75, '#a9d8ee', '#f0fbff');
  // 현관 도어매트 (WELCOME)
  {
    const matTex = canvasTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#c98a55'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#8f5e34'; ctx.lineWidth = 16; ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = '#fff7e6'; ctx.font = '900 76px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('WELCOME', w / 2, h / 2 - 6);
      ctx.font = '700 34px sans-serif'; ctx.fillText('🏠 어서 오세요', w / 2, h / 2 + 64);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.8), new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.98 }));
    m.rotation.x = -Math.PI / 2; m.position.set(-0.2, 0.036, 5.45); m.receiveShadow = true; scene.add(m);
  }

  // ================= 🛋️ 거실 =================
  {
    const sofaC = '#e07a5a', cushC = '#f29a7c';
    // 소파 (북쪽 벽) — base / back / arms / cushions / pillows
    addBox(scene, 3.0, 0.42, 1.05, sofaC, -7.6, 0.3, -5.3, { mopts: { rough: 0.9 } });
    addBox(scene, 3.0, 0.8, 0.26, sofaC, -7.6, 0.88, -5.79, { mopts: { rough: 0.9 } });
    addBox(scene, 0.28, 0.62, 1.05, sofaC, -9.0, 0.64, -5.3, { mopts: { rough: 0.9 } });
    addBox(scene, 0.28, 0.62, 1.05, sofaC, -6.2, 0.64, -5.3, { mopts: { rough: 0.9 } });
    [-8.45, -7.6, -6.75].forEach((x) => addBox(scene, 0.8, 0.16, 0.82, cushC, x, 0.6, -5.24, { mopts: { rough: 0.95 } }));
    addBox(scene, 0.42, 0.42, 0.16, '#ffd166', -8.75, 0.86, -5.5, { rotZ: 0.25, rotY: 0.25, mopts: { rough: 0.95 } });
    addBox(scene, 0.42, 0.42, 0.16, '#5fb3a3', -6.55, 0.86, -5.5, { rotZ: -0.22, rotY: -0.2, mopts: { rough: 0.95 } });
    // 커피 테이블
    addBox(scene, 1.7, 0.1, 0.85, '#b9814f', -7.6, 0.52, -3.15, { mopts: { rough: 0.7 } });
    [[-8.33, -3.48], [-6.87, -3.48], [-8.33, -2.82], [-6.87, -2.82]].forEach(([x, z]) => addBox(scene, 0.09, 0.5, 0.09, '#8f5e34', x, 0.26, z));
    addCyl(scene, 0.09, 0.075, 0.14, '#ffffff', -7.15, 0.64, -3.05);
    addCyl(scene, 0.065, 0.065, 0.012, '#6b3f1d', -7.15, 0.705, -3.05);
    addBox(scene, 0.36, 0.05, 0.26, '#5b8fd6', -7.95, 0.6, -3.2, { rotY: 0.25 });
    addBox(scene, 0.34, 0.03, 0.24, '#fffdf6', -7.95, 0.635, -3.2, { rotY: 0.25 });
    // TV 세트 (남쪽 경계 쪽, 소파를 바라봄)
    addBox(scene, 2.2, 0.5, 0.45, '#8f5e34', -7.6, 0.3, -0.72, { mopts: { rough: 0.7 } });
    addBox(scene, 1.55, 0.06, 0.36, '#b9814f', -7.6, 0.58, -0.72);
    addBox(scene, 1.9, 1.1, 0.09, '#2b2f3a', -7.6, 1.32, -0.62, { mopts: { rough: 0.4 } });
    const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.96), new THREE.MeshStandardMaterial({ color: '#7fd0ff', emissive: '#3f9ad8', emissiveIntensity: 0.55, roughness: 0.2 }));
    tvScreen.position.set(-7.6, 1.32, -0.57); tvScreen.rotation.y = Math.PI; scene.add(tvScreen);
    addBox(scene, 0.7, 0.08, 0.16, '#2b2f3a', -7.6, 0.66, -0.7);
    // 스탠드 조명 (북서쪽)
    addCyl(scene, 0.24, 0.28, 0.06, '#4b5563', -10.0, 0.04, -5.4);
    addCyl(scene, 0.035, 0.035, 1.55, '#4b5563', -10.0, 0.82, -5.4);
    const lampShade = addCyl(scene, 0.24, 0.34, 0.42, '#ffe2a8', -10.0, 1.72, -5.4, { mat: new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffcf7a', emissiveIntensity: 0.55, roughness: 0.7 }) });
    lampShade.castShadow = false;
    // 책장 (서쪽 벽)
    addBox(scene, 0.55, 2.1, 1.55, '#a9713f', -10.32, 1.05, -2.7, { mopts: { rough: 0.75 } });
    for (let s = 0; s < 4; s++) {
      addBox(scene, 0.46, 0.05, 1.42, '#8f5e34', -10.28, 0.28 + s * 0.5, -2.7);
      for (let b = 0; b < 7; b++) {
        if ((s + b) % 5 === 4) continue;
        const bc = ['#e0733a', '#4f9d69', '#3f8fd4', '#ffd166', '#7d68cc', '#e05a7a', '#f0a71b'][(s * 3 + b) % 7];
        addBox(scene, 0.3, 0.32 + ((b * 7) % 5) * 0.012, 0.12, bc, -10.3, 0.46 + s * 0.5 + 0.01, -3.3 + b * 0.19);
      }
    }
    // 화분 (남서쪽)
    addCyl(scene, 0.3, 0.22, 0.42, '#d17a4a', -10.0, 0.21, -0.85, { mopts: { rough: 0.85 } });
    addSphere(scene, 0.4, '#4fa34a', -10.0, 0.82, -0.85, { mopts: { rough: 0.9, flat: true } });
    addSphere(scene, 0.3, '#5fb85a', -9.8, 1.08, -0.75, { mopts: { rough: 0.9, flat: true } });
    addSphere(scene, 0.26, '#3f8f3f', -10.2, 0.98, -1.0, { mopts: { rough: 0.9, flat: true } });
    // 벽난로 느낌의 작은 수납장? 생략 — 대신 소파 옆 사이드 테이블
    addBox(scene, 0.55, 0.06, 0.55, '#b9814f', -5.65, 0.5, -5.5);
    addBox(scene, 0.07, 0.48, 0.07, '#8f5e34', -5.65, 0.25, -5.5);
    obstacles.push({ x: -7.6, z: -5.35, r: 1.55 }, { x: -7.6, z: -3.15, r: 0.85 }, { x: -7.6, z: -0.72, r: 0.95 });
    obstacles.push({ x: -10.0, z: -5.4, r: 0.42 }, { x: -10.15, z: -2.7, r: 0.82 }, { x: -10.0, z: -0.85, r: 0.55 });
  }

  // ================= 🍳 주방 =================
  {
    // 냉장고 (북동쪽)
    addBox(scene, 1.05, 2.05, 0.85, '#eef4f7', 3.35, 1.03, -5.55, { mopts: { rough: 0.45 } });
    addBox(scene, 1.07, 0.05, 0.87, '#c9d3da', 3.35, 1.44, -5.55);
    addBox(scene, 0.07, 0.5, 0.06, '#9aa7b2', 2.98, 1.72, -5.12, { mopts: { metal: 0.5, rough: 0.35 } });
    addBox(scene, 0.07, 0.7, 0.06, '#9aa7b2', 2.98, 1.04, -5.12, { mopts: { metal: 0.5, rough: 0.35 } });
    ['#e0733a', '#ffd166', '#4f9d69', '#3a9fd4'].forEach((c, i) => addBox(scene, 0.11, 0.11, 0.02, c, 2.96 + (i % 2) * 0.4, 1.85 - Math.floor(i / 2) * 0.3, -5.115));
    // 하부장 + 상판 + 싱크대 + 가스레인지
    addBox(scene, 3.7, 0.86, 0.86, '#d9b892', 0.1, 0.43, -5.66, { mopts: { rough: 0.8 } });
    addBox(scene, 3.8, 0.09, 0.94, '#fffaf2', 0.1, 0.91, -5.66, { mopts: { rough: 0.5 } });
    [[-1.2, -5.9], [1.4, -5.9], [-1.2, -5.4], [1.4, -5.4]].forEach(([x, z]) => addBox(scene, 0.05, 0.8, 0.05, '#b99b78', x, 0.33, z));
    // 서랍 손잡이
    [-0.9, -0.1, 0.7, 1.5].forEach((x) => addBox(scene, 0.34, 0.04, 0.05, '#9aa7b2', x, 0.6, -5.21, { mopts: { metal: 0.5, rough: 0.4 } }));
    // 싱크대
    addBox(scene, 0.95, 0.05, 0.58, '#aebbc6', 1.1, 0.94, -5.62, { mopts: { metal: 0.5, rough: 0.3 } });
    addBox(scene, 0.78, 0.04, 0.42, '#6f8597', 1.1, 0.955, -5.62);
    addCyl(scene, 0.035, 0.045, 0.42, '#b7c3cc', 1.1, 1.12, -5.86, { mopts: { metal: 0.7, rough: 0.25 } });
    addLine(scene, 1.1, 1.32, -5.86, 1.1, 1.32, -5.56, '#b7c3cc', 0.028);
    addLine(scene, 1.1, 1.32, -5.56, 1.1, 1.24, -5.56, '#b7c3cc', 0.026);
    // 가스레인지 + 냄비 (김 모락모락)
    addBox(scene, 0.95, 0.035, 0.6, '#2b2f3a', -0.95, 0.955, -5.64, { mopts: { rough: 0.35 } });
    [-1.17, -0.73].forEach((x) => addCyl(scene, 0.15, 0.15, 0.02, '#4b5563', x, 0.98, -5.64));
    addCyl(scene, 0.26, 0.24, 0.3, '#e2564a', -0.95, 1.13, -5.64, { mopts: { rough: 0.45 } });
    addCyl(scene, 0.27, 0.27, 0.04, '#b23c33', -0.95, 1.3, -5.64);
    addSphere(scene, 0.05, '#fff7e0', -0.95, 1.35, -5.64);
    // 상부장 (벽걸이)
    addBox(scene, 1.2, 0.68, 0.42, '#f1dfc4', -1.2, 2.12, -6.02, { mopts: { rough: 0.75 } });
    addBox(scene, 1.1, 0.68, 0.42, '#f1dfc4', 2.0, 2.12, -6.02, { mopts: { rough: 0.75 } });
    addBox(scene, 1.05, 0.06, 0.02, '#b99b78', -1.2, 2.0, -5.8);
    // 벽 타일 포인트
    addBox(scene, 3.6, 0.5, 0.04, '#fff0d6', 0.1, 1.24, -6.24, { cast: false });
    // 식탁 + 의자 4개 + 식탁 위 소품
    addBox(scene, 2.1, 0.1, 1.15, '#c9915c', 0.9, 0.78, -3.05, { mopts: { rough: 0.7 } });
    [[-0.02, -3.42], [1.82, -3.42], [-0.02, -2.68], [1.82, -2.68]].forEach(([x, z]) => addBox(scene, 0.09, 0.74, 0.09, '#a9713f', x, 0.38, z));
    function addChair(x, z, rotY) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
      addBox(g, 0.5, 0.07, 0.5, '#b9814f', 0, 0.48, 0, { mopts: { rough: 0.75 } });
      addBox(g, 0.5, 0.55, 0.07, '#a9713f', 0, 0.78, -0.22);
      [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([lx, lz]) => addBox(g, 0.05, 0.46, 0.05, '#8f5e34', lx, 0.23, lz));
      scene.add(g);
    }
    addChair(-0.55, -3.05, -Math.PI / 2); addChair(2.35, -3.05, Math.PI / 2);
    addChair(0.4, -3.92, 0); addChair(1.4, -3.92, 0);
    // 식탁 위: 컵·주전자·과일 그릇
    addCyl(scene, 0.1, 0.08, 0.16, '#8fd3f4', 0.35, 0.91, -2.95, { mopts: { opacity: 0.92, rough: 0.2 } });
    addCyl(scene, 0.17, 0.2, 0.2, '#fffaf2', 1.45, 0.93, -3.2);
    addCyl(scene, 0.14, 0.18, 0.24, '#f2a5a5', 0.95, 0.95, -3.15);
    addCyl(scene, 0.3, 0.2, 0.1, '#f7e6c4', 1.0, 0.87, -3.05);
    ['#e2564a', '#ffd23f', '#7ad06a', '#ff8f4d'].forEach((c, i) => addSphere(scene, 0.085, c, 0.9 + (i % 2) * 0.2, 0.98, -3.08 + Math.floor(i / 2) * 0.12));
    // 펜던트 조명
    addCyl(scene, 0.02, 0.02, 0.95, '#4b5563', 0.9, 2.5, -3.05);
    const pend = addCyl(scene, 0.13, 0.34, 0.3, '#f0a71b', 0.9, 1.92, -3.05, { mat: new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#f0a71b', emissiveIntensity: 0.5, roughness: 0.55 }) });
    pend.castShadow = false;
    // 냄비 김 스프라이트
    const steam = makeLabelSprite('♨️', { bg: 'rgba(255,255,255,0)', color: '#fff', border: 'rgba(0,0,0,0)', fontSize: 80, scale: 0.85, h: 0.75 });
    steam.position.set(-0.95, 1.85, -5.64); scene.add(steam);
    updaters.push((dt, t) => { steam.position.y = 1.85 + Math.sin(t * 1.7) * 0.12; steam.material.opacity = 0.62 + Math.sin(t * 2.2) * 0.25; });
    obstacles.push({ x: 3.35, z: -5.55, r: 0.85 }, { x: 0.1, z: -5.66, r: 1.85 }, { x: 0.9, z: -3.05, r: 1.32 });
  }

  // ================= 🚿 욕실 =================
  await progressTick(0.58);
  {
    // 세면대 장 (동쪽 벽)
    addBox(scene, 0.72, 0.78, 1.55, '#e9f3f7', 10.22, 0.39, -3.7, { mopts: { rough: 0.6 } });
    addBox(scene, 0.82, 0.1, 1.65, '#ffffff', 10.18, 0.83, -3.7, { mopts: { rough: 0.4 } });
    addCyl(scene, 0.3, 0.24, 0.11, '#ffffff', 10.12, 0.93, -3.7, { seg: 24 });
    addCyl(scene, 0.23, 0.2, 0.03, '#d7eef7', 10.12, 0.975, -3.7);
    addCyl(scene, 0.035, 0.045, 0.3, '#b7c3cc', 10.42, 1.05, -3.7, { mopts: { metal: 0.7, rough: 0.25 } });
    addLine(scene, 10.42, 1.2, -3.7, 10.12, 1.2, -3.7, '#b7c3cc', 0.028);
    addLine(scene, 10.12, 1.2, -3.7, 10.12, 1.12, -3.7, '#b7c3cc', 0.026);
    // 거울 (동쪽 벽)
    addBox(scene, 0.06, 1.35, 1.3, '#f7d9a8', 10.86, 1.78, -3.7);
    const mirror = addBox(scene, 0.05, 1.22, 1.17, '#cdeeff', 10.82, 1.78, -3.7, { mat: new THREE.MeshStandardMaterial({ color: '#d6f0ff', emissive: '#9fd6f2', emissiveIntensity: 0.35, roughness: 0.08, metalness: 0.6 }), cast: false });
    mirror.renderOrder = 1;
    // 칫솔컵 · 비누 · 수건 (세면대 위)
    addCyl(scene, 0.07, 0.06, 0.14, '#ffb3c7', 10.15, 1.0, -4.22);
    addCyl(scene, 0.012, 0.012, 0.24, '#3a9fd4', 10.15, 1.16, -4.22, { rotX: 0.15 });
    addCyl(scene, 0.012, 0.012, 0.24, '#ffd166', 10.19, 1.16, -4.18, { rotX: -0.12 });
    addBox(scene, 0.16, 0.05, 0.11, '#8fd3f4', 10.13, 0.99, -3.2, { mopts: { rough: 0.4 } });
    // 수건 걸이 (북쪽 벽)
    addCyl(scene, 0.03, 0.03, 1.1, '#b7c3cc', 7.4, 1.7, -6.18, { rotZ: Math.PI / 2, mopts: { metal: 0.6 } });
    addBox(scene, 0.6, 0.9, 0.08, '#8fd3f4', 7.25, 1.24, -6.14, { mopts: { rough: 0.95 } });
    addBox(scene, 0.56, 0.9, 0.08, '#ffd7a8', 7.95, 1.24, -6.14, { mopts: { rough: 0.95 } });
    // 변기 (동쪽 벽 남쪽)
    addBox(scene, 0.5, 0.82, 0.24, '#ffffff', 10.55, 0.42, -1.15, { mopts: { rough: 0.35 } });
    addBox(scene, 0.5, 0.1, 0.3, '#eef4f7', 10.55, 0.86, -1.15);
    addCyl(scene, 0.3, 0.25, 0.42, '#ffffff', 10.12, 0.25, -1.15, { seg: 22 });
    addCyl(scene, 0.32, 0.32, 0.07, '#f7fbfd', 10.08, 0.49, -1.15, { seg: 22 });
    // 샤워 부스 (북서쪽)
    addBox(scene, 1.65, 0.12, 1.65, '#ffffff', 5.35, 0.07, -5.15, { mopts: { rough: 0.4 } });
    const showerGlass = new THREE.MeshStandardMaterial({ color: '#bfe9ff', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.34, emissive: '#8fd0f0', emissiveIntensity: 0.15 });
    addBox(scene, 1.65, 1.95, 0.05, '', 5.35, 1.05, -4.33, { mat: showerGlass, cast: false });
    addBox(scene, 0.05, 1.95, 1.65, '', 6.17, 1.05, -5.15, { mat: showerGlass, cast: false });
    addBox(scene, 1.7, 0.08, 0.08, '#b7c3cc', 5.35, 2.04, -4.33, { mopts: { metal: 0.6, rough: 0.3 } });
    addBox(scene, 0.08, 0.08, 1.7, '#b7c3cc', 6.17, 2.04, -5.15, { mopts: { metal: 0.6, rough: 0.3 } });
    addCyl(scene, 0.03, 0.03, 0.7, '#b7c3cc', 5.35, 2.2, -5.9, { rotX: 0.25 });
    addCyl(scene, 0.2, 0.2, 0.06, '#c7d3dc', 5.35, 2.52, -5.75, { rotX: 0.5, mopts: { metal: 0.7, rough: 0.3 } });
    addCyl(scene, 0.03, 0.03, 0.5, '#b7c3cc', 6.05, 1.1, -5.15, { rotZ: 0.6 });
    // 작은 세면 소품
    addBox(scene, 0.35, 0.55, 0.35, '#b9e6d0', 4.75, 0.28, -0.7, { mopts: { rough: 0.8 } });
    obstacles.push({ x: 10.1, z: -3.7, r: 1.0 }, { x: 10.3, z: -1.15, r: 0.78 }, { x: 5.35, z: -5.15, r: 1.25 });
  }

  // ================= 🛏️ 침실 =================
  {
    const bedC = '#b9814f', blankC = '#a998e0';
    // 침대 (남쪽 벽 머리)
    addBox(scene, 2.05, 0.34, 2.55, bedC, -8.6, 0.28, 4.55, { mopts: { rough: 0.78 } });
    addBox(scene, 1.92, 0.28, 2.42, '#fffaf2', -8.6, 0.57, 4.52, { mopts: { rough: 0.92 } });
    addBox(scene, 1.94, 0.17, 1.55, blankC, -8.6, 0.73, 5.02, { mopts: { rough: 0.95 } });
    addBox(scene, 1.94, 0.06, 0.34, '#f3eeff', -8.6, 0.82, 4.28);
    addBox(scene, 2.15, 0.95, 0.13, '#a9713f', -8.6, 0.86, 5.82, { mopts: { rough: 0.78 } });
    addBox(scene, 0.74, 0.16, 0.44, '#ffffff', -9.12, 0.78, 3.62, { rotX: -0.08, mopts: { rough: 0.95 } });
    addBox(scene, 0.74, 0.16, 0.44, '#ffffff', -8.08, 0.78, 3.62, { rotX: -0.08, mopts: { rough: 0.95 } });
    // 협탁 + 스탠드 램프
    addBox(scene, 0.62, 0.55, 0.58, '#c9915c', -7.2, 0.28, 4.05, { mopts: { rough: 0.75 } });
    addCyl(scene, 0.12, 0.16, 0.05, '#8f5e34', -7.2, 0.59, 4.05);
    addCyl(scene, 0.025, 0.025, 0.3, '#4b5563', -7.2, 0.76, 4.05);
    const bedLamp = addCyl(scene, 0.13, 0.2, 0.24, '#ffe6b0', -7.2, 1.0, 4.05, { mat: new THREE.MeshStandardMaterial({ color: '#ffe6b0', emissive: '#ffcf7a', emissiveIntensity: 0.55, roughness: 0.8 }) });
    bedLamp.castShadow = false;
    // 책상 (남쪽 벽 동쪽)
    addBox(scene, 1.55, 0.09, 0.66, '#c9915c', -4.85, 0.76, 5.72, { mopts: { rough: 0.72 } });
    [[-5.55, 5.95], [-4.15, 5.95], [-5.55, 5.5], [-4.15, 5.5]].forEach(([x, z]) => addBox(scene, 0.07, 0.72, 0.07, '#a9713f', x, 0.4, z));
    addBox(scene, 0.62, 0.42, 0.5, '#d9b892', -4.3, 0.5, 5.7);
    // 책상 위: 책 3권 · 연필꽂이 · 돼지저금통 · 스탠드?
    addBox(scene, 0.36, 0.06, 0.26, '#4f9d69', -5.35, 0.84, 5.62);
    addBox(scene, 0.34, 0.05, 0.24, '#e0733a', -5.35, 0.895, 5.63, { rotY: 0.12 });
    addBox(scene, 0.3, 0.05, 0.22, '#3f8fd4', -5.35, 0.945, 5.61, { rotY: -0.1 });
    addCyl(scene, 0.06, 0.05, 0.13, '#ffd166', -4.35, 0.87, 5.9);
    addSphere(scene, 0.11, '#f7a8c0', -4.75, 0.92, 5.86, { sx: 1.25, sy: 0.9, sz: 1 });
    // 의자
    addBox(scene, 0.5, 0.07, 0.5, '#b9814f', -4.85, 0.47, 4.95);
    addBox(scene, 0.5, 0.52, 0.07, '#a9713f', -4.85, 0.75, 5.2);
    [[-5.05, 4.75], [-4.65, 4.75], [-5.05, 5.15], [-4.65, 5.15]].forEach(([x, z]) => addBox(scene, 0.05, 0.45, 0.05, '#8f5e34', x, 0.23, z));
    // 옷장 (서쪽 벽)
    addBox(scene, 0.66, 2.2, 1.85, '#d9b892', -10.35, 1.1, 1.55, { mopts: { rough: 0.75 } });
    addBox(scene, 0.03, 2.1, 0.03, '#a9713f', -10.0, 1.1, 1.55);
    addBox(scene, 0.05, 0.4, 0.05, '#8f5e34', -10.0, 1.15, 1.42);
    addBox(scene, 0.05, 0.4, 0.05, '#8f5e34', -10.0, 1.15, 1.68);
    // 옷장 위 바구니
    addBox(scene, 0.55, 0.32, 0.7, '#f0c68f', -10.32, 2.36, 1.2);
    addBox(scene, 0.55, 0.3, 0.6, '#bfe3f7', -10.32, 2.35, 2.0);
    // 벽 선반? 패브릭 월행잉
    addBox(scene, 0.06, 1.1, 0.9, '#f3d6ff', -10.95, 2.05, 3.3, { cast: false });
    obstacles.push({ x: -8.6, z: 4.55, r: 1.55 }, { x: -7.2, z: 4.05, r: 0.62 }, { x: -4.85, z: 5.65, r: 0.95 }, { x: -10.25, z: 1.55, r: 0.98 }, { x: -4.85, z: 4.95, r: 0.42 });
  }

  // ================= 🚪 현관 =================
  await progressTick(0.72);
  {
    // 현관문 (남쪽 낮은 커트어웨이 벽 가운데 — 문 상단은 문패로 표시)
    addBox(scene, 1.5, 0.66, 0.18, '#f7e6c4', -0.2, 0.33, 6.3);
    addBox(scene, 1.24, 0.56, 0.12, '#9a5f38', -0.2, 0.31, 6.24, { mopts: { rough: 0.55 } });
    addBox(scene, 0.9, 0.3, 0.04, '#8a5230', -0.2, 0.36, 6.17);
    addSphere(scene, 0.06, '#ffd166', 0.26, 0.32, 6.15, { mopts: { metal: 0.6, rough: 0.25 } });
    addBox(scene, 0.3, 0.06, 0.03, '#d9c08a', -0.2, 0.22, 6.16);
    // (현관 입구는 바닥 WELCOME 매트와 낮은 문으로 표시)
    // 신발장 (남동쪽)
    addBox(scene, 1.55, 0.86, 0.52, '#c9915c', 1.85, 0.43, 5.82, { mopts: { rough: 0.78 } });
    addBox(scene, 1.55, 0.06, 0.56, '#a9713f', 1.85, 0.89, 5.82);
    addBox(scene, 1.42, 0.04, 0.46, '#8f5e34', 1.85, 0.42, 5.82);
    // 신발 4켤레
    function addShoe(x, y, z, color, rotY = 0, side = 1) {
      addBox(scene, 0.2, 0.1, 0.4, color, x, y, z, { rotY, mopts: { rough: 0.7 } });
      addBox(scene, 0.2, 0.08, 0.22, '#ffffff', x + Math.sin(rotY + Math.PI / 2) * 0.02 * side, y + 0.02, z - 0.11 * side, { rotY, mopts: { rough: 0.7 } });
    }
    addShoe(1.5, 0.97, 5.78, '#e2564a', 0.1, 1); addShoe(1.86, 0.97, 5.78, '#e2564a', -0.06, 1);
    addShoe(2.15, 0.97, 5.8, '#3f8fd4', 0.06); addShoe(2.45, 0.97, 5.8, '#3f8fd4', -0.1);
    addShoe(1.55, 0.5, 5.82, '#ffd166', 0.08); addShoe(2.15, 0.5, 5.82, '#ffffff', -0.08);
    // 우산꽂이 (남서쪽)
    addCyl(scene, 0.26, 0.22, 0.55, '#8fb8d8', -2.55, 0.28, 5.65, { mopts: { rough: 0.5 } });
    [['#e2564a', -0.07, 0.06], ['#ffd166', 0.05, -0.05], ['#4f9d69', 0.1, 0.07]].forEach(([c, dx, dz]) => {
      addCyl(scene, 0.028, 0.028, 0.95, '#8f5e34', -2.55 + dx, 0.82, 5.65 + dz, { rotZ: dx * 1.3, rotX: dz * 1.3 });
      addCyl(scene, 0.075, 0.13, 0.6, c, -2.55 + dx * 1.6, 1.02, 5.65 + dz * 1.6, { rotZ: dx * 1.3, rotX: dz * 1.3, mopts: { rough: 0.7 } });
      addCyl(scene, 0.02, 0.02, 0.16, '#8f5e34', -2.55 + dx * 0.6, 1.39, 5.65 + dz * 0.6, { rotZ: dx * 1.3, rotX: dz * 1.3 });
    });
    // 콘솔 테이블 (서쪽) + 열쇠 그릇 + 미니 화분
    addBox(scene, 1.05, 0.08, 0.42, '#c9915c', -2.65, 0.86, 3.95, { mopts: { rough: 0.75 } });
    [[-3.1, 3.79], [-2.2, 3.79], [-3.1, 4.11], [-2.2, 4.11]].forEach(([x, z]) => addBox(scene, 0.06, 0.82, 0.06, '#a9713f', x, 0.43, z));
    addCyl(scene, 0.16, 0.12, 0.07, '#ffd166', -2.45, 0.94, 3.95, { mopts: { rough: 0.4, metal: 0.3 } });
    addBox(scene, 0.12, 0.03, 0.05, '#9aa7b2', -2.47, 0.98, 3.94, { rotY: 0.4 });
    addBox(scene, 0.12, 0.03, 0.05, '#ffb347', -2.4, 1.0, 3.97, { rotY: -0.5 });
    addCyl(scene, 0.08, 0.06, 0.16, '#d17a4a', -2.95, 0.98, 3.95);
    addSphere(scene, 0.12, '#5fb85a', -2.95, 1.13, 3.95, { mopts: { flat: true, rough: 0.9 } });
    // 코트 랙 (동쪽)
    addCyl(scene, 0.05, 0.22, 0.06, '#4b5563', 2.45, 0.04, 3.6);
    addCyl(scene, 0.035, 0.035, 1.75, '#4b5563', 2.45, 0.92, 3.6);
    addSphere(scene, 0.06, '#4b5563', 2.45, 1.82, 3.6);
    addLine(scene, 2.45, 1.7, 3.6, 2.2, 1.78, 3.52, '#4b5563', 0.02);
    addLine(scene, 2.45, 1.7, 3.6, 2.68, 1.76, 3.7, '#4b5563', 0.02);
    addBox(scene, 0.44, 0.85, 0.22, '#e58e3c', 2.44, 1.22, 3.58, { mopts: { rough: 0.9 } });
    addBox(scene, 0.36, 0.14, 0.3, '#4f9d69', 2.44, 1.72, 3.58, { mopts: { rough: 0.9 } });
    addBox(scene, 0.3, 0.1, 0.28, '#4f9d69', 2.44, 1.82, 3.58);
    // 천장 조명
    addCyl(scene, 0.02, 0.02, 0.5, '#4b5563', -0.2, 2.65, 3.4);
    const entLamp = addCyl(scene, 0.16, 0.3, 0.24, '#ffe6b0', -0.2, 2.32, 3.4, { mat: new THREE.MeshStandardMaterial({ color: '#ffe6b0', emissive: '#ffcf7a', emissiveIntensity: 0.5, roughness: 0.7 }) });
    entLamp.castShadow = false;
    obstacles.push({ x: 1.85, z: 5.82, r: 0.92 }, { x: -2.55, z: 5.65, r: 0.45 }, { x: -2.65, z: 3.95, r: 0.62 }, { x: 2.45, z: 3.6, r: 0.45 });
  }

  // ================= 🧺 세탁실 · 베란다 =================
  {
    // 세탁기 (남동쪽)
    addBox(scene, 1.02, 1.36, 0.96, '#eef4f7', 9.6, 0.69, 5.55, { mopts: { rough: 0.45 } });
    addBox(scene, 1.04, 0.12, 0.98, '#c9d3da', 9.6, 1.37, 5.55);
    addBox(scene, 1.0, 0.2, 0.04, '#dbe5ec', 9.6, 1.12, 5.06);
    addCyl(scene, 0.14, 0.14, 0.05, '#9aa7b2', 10.0, 1.12, 5.05, { rotX: Math.PI / 2, mopts: { metal: 0.5, rough: 0.35 } });
    addCyl(scene, 0.2, 0.2, 0.05, '#b7c3cc', 9.45, 0.7, 5.05, { rotX: Math.PI / 2, mopts: { metal: 0.6, rough: 0.3 } });
    const wmGlass = addCyl(scene, 0.27, 0.27, 0.06, '#7fcdf4', 9.45, 0.7, 5.04, { rotX: Math.PI / 2, mopts: { rough: 0.15, emissive: '#4fa8d8', ei: 0.35 } });
    wmGlass.castShadow = false;
    // 빨래바구니
    addCyl(scene, 0.46, 0.38, 0.6, '#d9a15b', 8.0, 0.3, 5.55, { mopts: { rough: 0.95 } });
    addCyl(scene, 0.42, 0.42, 0.06, '#c4904e', 8.0, 0.6, 5.55);
    ['#f29a7c', '#8fd3f4', '#ffd166', '#ffffff', '#b8a8e8'].forEach((c, i) => addSphere(scene, 0.16, c, 7.78 + (i % 3) * 0.22, 0.67 + (i % 2) * 0.06, 5.42 + Math.floor(i / 3) * 0.2 + (i % 2) * 0.05, { mopts: { rough: 0.95 } }));
    // 빨래 건조대 (가운데) + 빨래
    [[4.25, 4.55], [5.95, 4.55], [4.25, 5.3], [5.95, 5.3]].forEach(([x, z]) => addCyl(scene, 0.028, 0.028, 1.85, '#b7c3cc', x, 0.93, z, { mopts: { metal: 0.6, rough: 0.3 } }));
    addLine(scene, 4.25, 1.85, 4.55, 5.95, 1.85, 4.55, '#b7c3cc', 0.025);
    addLine(scene, 4.25, 1.85, 5.3, 5.95, 1.85, 5.3, '#b7c3cc', 0.025);
    [['#f29a7c', 4.7, 4.55], ['#8fd3f4', 5.15, 4.55], ['#ffd166', 5.6, 4.55], ['#a8e0a8', 4.95, 5.3], ['#ffffff', 5.45, 5.3]].forEach(([c, x, z]) => {
      addBox(scene, 0.36, 0.62, 0.05, c, x, 1.52, z, { mopts: { rough: 0.95 } });
      addBox(scene, 0.3, 0.12, 0.09, '#c9915c', x, 1.85, z);
    });
    // 화분 2개 + 물뿌리개
    function addPotPlant(x, z, s, potC = '#d17a4a') {
      addCyl(scene, 0.26 * s, 0.2 * s, 0.4 * s, potC, x, 0.2 * s, z, { mopts: { rough: 0.85 } });
      addCyl(scene, 0.24 * s, 0.24 * s, 0.05 * s, '#b9663c', x, 0.4 * s, z);
      addSphere(scene, 0.34 * s, '#4fa34a', x, 0.78 * s, z, { mopts: { rough: 0.9, flat: true } });
      addSphere(scene, 0.25 * s, '#5fb85a', x + 0.2 * s, 0.98 * s, z - 0.08 * s, { mopts: { rough: 0.9, flat: true } });
      addSphere(scene, 0.22 * s, '#3f8f3f', x - 0.2 * s, 0.92 * s, z + 0.08 * s, { mopts: { rough: 0.9, flat: true } });
      addSphere(scene, 0.07 * s, '#ff7aa8', x + 0.1 * s, 1.12 * s, z + 0.1 * s, { mopts: { rough: 0.8 } });
      addSphere(scene, 0.06 * s, '#ffd23f', x - 0.15 * s, 1.02 * s, z - 0.12 * s, { mopts: { rough: 0.8 } });
    }
    addPotPlant(10.05, 1.15, 1.25);
    addPotPlant(4.25, 1.05, 0.95, '#c98a55');
    addCyl(scene, 0.13, 0.15, 0.22, '#5fb3d9', 9.05, 0.24, 3.55, { mopts: { rough: 0.5 } });
    addLine(scene, 9.17, 0.28, 3.55, 9.42, 0.42, 3.5, '#5fb3d9', 0.025);
    addCyl(scene, 0.05, 0.09, 0.12, '#5fb3d9', 9.44, 0.46, 3.5, { rotZ: -0.6 });
    // 베란다 작은 벤치/스툴
    addCyl(scene, 0.28, 0.3, 0.35, '#f0c68f', 4.6, 0.18, 2.6, { mopts: { rough: 0.85 } });
    obstacles.push({ x: 9.6, z: 5.55, r: 0.88 }, { x: 8.0, z: 5.55, r: 0.58 }, { x: 5.1, z: 4.9, r: 1.05 }, { x: 10.05, z: 1.15, r: 0.7 }, { x: 4.25, z: 1.05, r: 0.6 });
  }

  // ================= 공간 이름표 (둥둥 떠 있는 라벨) =================
  await progressTick(0.82);
  const signs = [];
  ROOMS.forEach((r) => {
    const sp = makeLabelSprite(`${r.emoji} ${uiRoomName(r)}`, { bg: 'rgba(255,250,240,0.95)', color: '#4a3220', border: r.accent, fontSize: 46, scale: 0.92, h: 0.38 });
    sp.position.set(r.center.x, 3.3, r.center.z);
    scene.add(sp);
    signs.push({ sp, baseY: 3.3, ph: rng() * 6.28 });
  });

  // ================= 목표 링 · 핀 · 바닥 안내 화살표 =================
  const handles = {};
  ROOMS.forEach((r) => {
    const sp = { x: r.spot.x, z: r.spot.z };
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.05, 48), new THREE.MeshBasicMaterial({ color: r.accent, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(sp.x, 0.05, sp.z); ring.visible = false; scene.add(ring);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.22, 48), new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
    ring2.rotation.x = -Math.PI / 2; ring2.position.set(sp.x, 0.055, sp.z); ring2.visible = false; scene.add(ring2);
    const pin = makeLabelSprite('👇', { bg: 'rgba(255,255,255,0)', color: '#fff', border: 'rgba(0,0,0,0)', fontSize: 92, scale: 1.1, h: 0.8 });
    pin.position.set(sp.x, 2.2, sp.z); pin.visible = false; scene.add(pin);
    handles[r.id] = { def: r, ring, ring2, pin, front: sp, pos: { x: r.face.x, z: r.face.z }, center: r.center };
  });

  // ================= 먼지 반짝이 · 폭죽 파티클 =================
  const dotTex = canvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const SPARK_N = 42;
  const sparkPos = new Float32Array(SPARK_N * 3); const sparkData = []; const sparkCol = new Float32Array(SPARK_N * 3);
  for (let i = 0; i < SPARK_N; i++) {
    const x = -9.5 + rng() * 19, z = -5.2 + rng() * 10.4, y = 0.7 + rng() * 2.4;
    sparkPos.set([x, y, z], i * 3);
    const c = new THREE.Color(['#fff3a8', '#ffffff', '#ffe08a', '#ffd7c2'][i % 4]); sparkCol.set([c.r, c.g, c.b], i * 3);
    sparkData.push({ bx: x, by: y, bz: z, ph: rng() * 6.28, sp: 0.35 + rng() * 0.5 });
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = new THREE.PointsMaterial({ size: 0.2, map: dotTex, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = new THREE.Points(sparkGeo, sparkMat); scene.add(sparks);

  const bursts = []; const pulses = [];
  const burstPalette = ['#ffd23f', '#ff7aa8', '#62c8ff', '#8ef07a', '#c9a6ff', '#ffffff'];
  function burst(x, y, z, count = 90) {
    const pos = new Float32Array(count * 3); const col = new Float32Array(count * 3); const vel = [];
    for (let i = 0; i < count; i++) {
      pos.set([x, y, z], i * 3);
      const c = new THREE.Color(burstPalette[i % burstPalette.length]); col.set([c.r, c.g, c.b], i * 3);
      const a = Math.random() * Math.PI * 2; const up = 1.5 + Math.random() * 3.6; const sp = 1.1 + Math.random() * 2.6;
      vel.push({ x: Math.cos(a) * sp, y: up, z: Math.sin(a) * sp });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const matP = new THREE.PointsMaterial({ size: 0.3, map: dotTex, vertexColors: true, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, matP); scene.add(pts);
    bursts.push({ pts, geo, mat: matP, vel, age: 0, life: 1.8 });
    if (bursts.length > 5) { const b = bursts.shift(); scene.remove(b.pts); b.geo.dispose(); b.mat.dispose(); }
  }
  function pulseRing(x, y, z, color = '#ffe066') {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.72, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m);
    pulses.push({ m, age: 0, life: 1.1 });
  }

  // ================= 목표 방향 안내 화살표 =================
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, -0.7); arrowShape.lineTo(0.52, 0.1); arrowShape.lineTo(0.22, 0.1);
  arrowShape.lineTo(0.22, 0.62); arrowShape.lineTo(-0.22, 0.62); arrowShape.lineTo(-0.22, 0.1);
  arrowShape.lineTo(-0.52, 0.1); arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  const guideMat1 = new THREE.MeshBasicMaterial({ color: '#ffb703', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
  const guideMat2 = new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const guideArrow = new THREE.Group();
  const gGlow = new THREE.Mesh(arrowGeo, guideMat2); gGlow.rotation.x = -Math.PI / 2; gGlow.scale.set(1.6, 1.6, 1.6); gGlow.position.y = 0.004; guideArrow.add(gGlow);
  const gTip = new THREE.Mesh(arrowGeo, guideMat1); gTip.rotation.x = -Math.PI / 2; guideArrow.add(gTip);
  guideArrow.visible = false; scene.add(guideArrow);
  let guideTargetId = null;

  // ================= 카메라 (3인칭 추적 + 드래그 회전) =================
  await progressTick(0.92);
  // 카메라 거리 하한 · 방 경계/벽 클램프 — 드래그해도 벽 밖으로 나가 화면을 가리지 않아요.
  // 남쪽은 인형의 집처럼 낮게 잘라 둔 커트어웨이 벽이라 바깥(개방감 있는 기본 시점)을 허용합니다.
  const CAM_BOUNDS = { minX: HOUSE.minX - 0.45, maxX: HOUSE.maxX + 0.45, minZ: HOUSE.minZ - 0.3, maxZ: 12.5 };
  const CAM_MIN_DIST = 6.2, CAM_MAX_DIST = 15, CAM_BASE_HEIGHT = 6.35, CAM_MIN_R = 4.2;
  const cam = { yaw: 0, dist: 9.5, height: CAM_BASE_HEIGHT, target: new THREE.Vector3(SPAWN.x, 0.95, SPAWN.z) };
  let avatarRef = null;
  function setAvatar(av) { avatarRef = av; }
  function updateCamera(dt) {
    const p = avatarRef ? avatarRef.position : { x: SPAWN.x, y: 0, z: SPAWN.z };
    const dist = Math.max(CAM_MIN_DIST, Math.min(CAM_MAX_DIST, cam.dist));
    const offX = Math.sin(cam.yaw) * dist; const offZ = Math.cos(cam.yaw) * dist;
    // 목표(아바타) → 카메라 방향을 방 경계(벽) 안에서 가능한 만큼만 따라가고,
    // 벽에 막혀 가로 거리가 짧아지면 카메라를 위로 올려 시야를 유지해요.
    let s = 1;
    if (offX > 0) s = Math.min(s, (CAM_BOUNDS.maxX - p.x) / offX);
    else if (offX < 0) s = Math.min(s, (CAM_BOUNDS.minX - p.x) / offX);
    if (offZ > 0) s = Math.min(s, (CAM_BOUNDS.maxZ - p.z) / offZ);
    else if (offZ < 0) s = Math.min(s, (CAM_BOUNDS.minZ - p.z) / offZ);
    s = Math.max(0.04, Math.min(1, s));
    const cx = p.x + offX * s; const cz = p.z + offZ * s;
    const hd = dist * s;
    const lift = Math.max(0, dist - hd) * 0.85;
    const desired = new THREE.Vector3(cx, cam.height + lift, cz);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 3.4));
    // 보간 중에도 벽 밖으로 절대 나가지 않게 한 번 더 단단히 고정
    camera.position.x = Math.max(CAM_BOUNDS.minX, Math.min(CAM_BOUNDS.maxX, camera.position.x));
    camera.position.z = Math.max(CAM_BOUNDS.minZ, Math.min(CAM_BOUNDS.maxZ, camera.position.z));
    camera.position.y = Math.max(1.6, camera.position.y);
    cam.target.lerp(new THREE.Vector3(p.x, 0.95, p.z), 1 - Math.exp(-dt * 4.6));
    // 카메라 ↔ 시선 대상 최소 거리 보장 (아바타 몸속으로 들어가지 않게)
    const dx = camera.position.x - cam.target.x; const dy = camera.position.y - cam.target.y; const dz = camera.position.z - cam.target.z;
    const d3 = Math.hypot(dx, dy, dz);
    if (d3 < CAM_MIN_R) {
      const k = CAM_MIN_R / (d3 || 1);
      camera.position.set(Math.max(CAM_BOUNDS.minX, Math.min(CAM_BOUNDS.maxX, cam.target.x + dx * k)), Math.max(1.6, cam.target.y + Math.max(0.6, dy) * k), Math.max(CAM_BOUNDS.minZ, Math.min(CAM_BOUNDS.maxZ, cam.target.z + dz * k)));
    }
    camera.lookAt(cam.target);
  }
  camera.position.set(SPAWN.x, cam.height, SPAWN.z + cam.dist);
  camera.lookAt(SPAWN.x, 0.95, SPAWN.z);

  // ================= 메인 업데이트 =================
  function update(dt, t) {
    clouds.forEach((c) => { c.sp.position.x += c.speed * dt; if (c.sp.position.x > 120) c.sp.position.x = -120; });
    signs.forEach((s) => { s.sp.position.y = s.baseY + Math.sin(t * 1.5 + s.ph) * 0.07; });
    // 먼지 반짝이
    {
      const arr = sparkGeo.attributes.position.array;
      for (let i = 0; i < SPARK_N; i++) {
        const d = sparkData[i]; const ix = i * 3;
        arr[ix] = d.bx + Math.sin(t * d.sp + d.ph) * 0.5;
        arr[ix + 1] = d.by + Math.sin(t * d.sp * 1.3 + d.ph) * 0.3;
        arr[ix + 2] = d.bz + Math.cos(t * d.sp * 0.8 + d.ph) * 0.5;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparkMat.opacity = 0.55 + Math.sin(t * 1.9) * 0.22;
    }
    // 목표 링 · 핀 반짝임
    for (const id in handles) {
      const h = handles[id];
      if (!h.ring.visible) continue;
      const k = 0.5 + Math.sin(t * 3.4) * 0.5;
      h.ring.material.opacity = 0.55 + k * 0.45;
      h.ring.scale.setScalar(1 + Math.sin(t * 2.6) * 0.06);
      h.ring2.rotation.z = t * 0.5;
      h.ring2.material.opacity = 0.3 + (1 - k) * 0.5;
      h.pin.position.y = 2.2 + Math.sin(t * 3) * 0.14;
    }
    // 폭죽
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.age += dt;
      const arr = b.geo.attributes.position.array;
      for (let j = 0; j < b.vel.length; j++) {
        const v = b.vel[j]; const k = j * 3;
        v.y -= 4.6 * dt; v.x *= (1 - dt * 0.9); v.z *= (1 - dt * 0.9);
        arr[k] += v.x * dt; arr[k + 1] += v.y * dt; arr[k + 2] += v.z * dt;
        if (arr[k + 1] < 0.05) { arr[k + 1] = 0.05; v.y = 0; }
      }
      b.geo.attributes.position.needsUpdate = true;
      b.mat.opacity = Math.max(0, 1 - b.age / b.life);
      if (b.age >= b.life) { scene.remove(b.pts); b.geo.dispose(); b.mat.dispose(); bursts.splice(i, 1); }
    }
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i]; p.age += dt; const k = p.age / p.life;
      p.m.scale.setScalar(1 + k * 5.2); p.m.material.opacity = Math.max(0, 0.95 * (1 - k));
      if (k >= 1) { scene.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); pulses.splice(i, 1); }
    }
    // 목표 방향 안내 화살표 — 아바타 앞 바닥에서 목표 공간을 가리킴
    if (guideTargetId && avatarRef && handles[guideTargetId]) {
      const h = handles[guideTargetId];
      const ax = avatarRef.position.x; const az = avatarRef.position.z;
      const dx = h.front.x - ax; const dz = h.front.z - az; const dist = Math.hypot(dx, dz);
      const show = dist > 1.9;
      guideArrow.visible = show;
      if (show) {
        const ux = dx / dist; const uz = dz / dist;
        const step = 1.55 + Math.sin(t * 4.4) * 0.2;
        guideArrow.position.set(ax + ux * step, 0.09, az + uz * step);
        guideArrow.rotation.y = Math.atan2(ux, uz);
        const k = 0.5 + Math.sin(t * 4.4) * 0.5;
        guideMat1.opacity = 0.62 + k * 0.38;
        guideMat2.opacity = 0.22 + (1 - k) * 0.4;
        guideArrow.scale.setScalar(0.85 + Math.sin(t * 4.4) * 0.07);
      }
    } else guideArrow.visible = false;
    updateCamera(dt);
  }
  stage.addUpdate(update);

  // ================= 충돌 보정 (집 벽 + 원형 가구 장애물) =================
  function collide(px, pz, nx, nz) {
    let x = Math.max(HOUSE.minX, Math.min(HOUSE.maxX, nx));
    let z = Math.max(HOUSE.minZ, Math.min(HOUSE.maxZ, nz));
    for (const o of obstacles) {
      const d = Math.hypot(x - o.x, z - o.z);
      if (d >= o.r) continue;
      const tryX = Math.hypot(nx - o.x, pz - o.z) >= o.r;
      const tryZ = Math.hypot(px - o.x, nz - o.z) >= o.r;
      if (tryX) { z = pz; x = nx; }
      else if (tryZ) { x = px; z = nz; }
      else { x = px; z = pz; }
      x = Math.max(HOUSE.minX, Math.min(HOUSE.maxX, x));
      z = Math.max(HOUSE.minZ, Math.min(HOUSE.maxZ, z));
    }
    return { x, z };
  }

  // ================= 공개 API =================
  function setTarget(roomId) {
    guideTargetId = roomId && handles[roomId] ? roomId : null;
    for (const id in handles) {
      const h = handles[id]; const on = id === roomId;
      h.ring.visible = on; h.ring2.visible = on; h.pin.visible = on;
    }
    if (!guideTargetId) guideArrow.visible = false;
  }
  function celebrate(roomId) {
    const h = handles[roomId]; if (!h) return;
    burst(h.front.x, 1.6, h.front.z, 100);
    burst(h.front.x, 2.6, h.front.z, 64);
    pulseRing(h.front.x, 0.1, h.front.z, h.def.accent);
    pulseRing(h.front.x, 0.11, h.front.z, '#ffe066');
  }
  function dispose() { /* stage.dispose 가 정리 */ }

  return {
    handles, obstacles, collide, setTarget, celebrate, burst, pulseRing, setAvatar, cam, update, dispose, SPAWN,
    camBounds: CAM_BOUNDS, camMinDist: CAM_MIN_R,
    cameraInfo: () => ({
      x: +camera.position.x.toFixed(3), y: +camera.position.y.toFixed(3), z: +camera.position.z.toFixed(3),
      tx: +cam.target.x.toFixed(3), ty: +cam.target.y.toFixed(3), tz: +cam.target.z.toFixed(3),
      dist3d: +Math.hypot(camera.position.x - cam.target.x, camera.position.y - cam.target.y, camera.position.z - cam.target.z).toFixed(3),
      inBounds: camera.position.x >= CAM_BOUNDS.minX - 1e-3 && camera.position.x <= CAM_BOUNDS.maxX + 1e-3 && camera.position.z >= CAM_BOUNDS.minZ - 1e-3 && camera.position.z <= CAM_BOUNDS.maxZ + 1e-3,
      yaw: cam.yaw,
    }),
    frontOf: (id) => (handles[id] ? handles[id].front : null),
    posOf: (id) => (handles[id] ? handles[id].pos : null),
  };
}
