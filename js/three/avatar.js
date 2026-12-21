// 🏠 우리 집 · 일상 3D — 3D 집 친구 아바타 (걷기/듣기/가리키기/축하/움직임)
import { THREE } from './engine.js?v=20261221-muse1';

const SKIN = '#f7cfa8';
const HAIR = '#2b1d16';
const PANTS = '#35507a';
const SHOE = '#2b2018';

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
const mat = (color, opts = {}) => {
  const { rough, metal, ...rest } = opts;
  return new THREE.MeshStandardMaterial({ color, roughness: rough ?? 0.78, metalness: metal ?? 0.02, ...rest });
};

export function createAvatar(opts = {}) {
  const skin = opts.skin || SKIN;
  const shirt = opts.shirt || '#ffcf4d';
  const jacket = opts.jacket || '#ff8a4c';
  const hairColor = opts.hair || HAIR;
  const capColor = opts.cap || '#2f9e5b';
  const packColor = opts.pack || '#e2564a';

  const mSkin = mat(skin, { rough: 0.86 });
  const mHair = mat(hairColor, { rough: 0.75 });
  const mShirt = mat(shirt, { rough: 0.82 });
  const mJacket = mat(jacket, { rough: 0.8 });
  const mPants = mat(PANTS, { rough: 0.86 });
  const mShoe = mat(SHOE, { rough: 0.75 });
  const mWhite = mat('#ffffff', { rough: 0.6 });
  const mCap = mat(capColor, { rough: 0.72 });
  const mPack = mat(packColor, { rough: 0.82 });
  const mDark = mat('#241c16', { rough: 0.6 });
  const mYellow = mat('#ffd23f', { rough: 0.6 });

  const root = new THREE.Group();
  const bob = new THREE.Group();
  root.add(bob);
  const hips = new THREE.Group();
  hips.position.y = 0.86;
  bob.add(hips);

  // 몸통 (노란 티셔츠 + 주황 가디건 조끼)
  const torso = new THREE.Group();
  hips.add(torso);
  torso.add(mesh(new THREE.CapsuleGeometry(0.2, 0.33, 6, 12), mShirt, 0, 0.3, 0));
  torso.add(mesh(new THREE.CapsuleGeometry(0.208, 0.16, 6, 12), mJacket, 0, 0.2, 0));
  torso.add(mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.09, 10), mSkin, 0, 0.56, 0));
  // 작은 가슴 별 배지
  torso.add(mesh(new THREE.CircleGeometry(0.035, 12), mYellow, 0.09, 0.36, 0.201));

  // 🎒 빨간 가방 (뒤)
  const pack = mesh(new THREE.BoxGeometry(0.3, 0.34, 0.16), mPack, 0, 0.32, -0.21);
  torso.add(pack);
  torso.add(mesh(new THREE.BoxGeometry(0.2, 0.1, 0.05), mat('#c73a2a', { rough: 0.85 }), 0, 0.26, -0.3));
  torso.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), mYellow, 0, 0.52, -0.22));

  // 머리
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);
  torso.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.185, 22, 18), mSkin, 0, 0.02, 0);
  skull.scale.set(1, 1.05, 0.98);
  head.add(skull);
  const hairCap = mesh(new THREE.SphereGeometry(0.196, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mHair, 0, 0.04, -0.012);
  hairCap.scale.set(1, 1.02, 1.02);
  head.add(hairCap);
  head.add(mesh(new THREE.SphereGeometry(0.07, 12, 10), mHair, 0, 0.07, -0.165));
  const bangs = mesh(new THREE.SphereGeometry(0.12, 14, 10), mHair, 0, 0.135, 0.09);
  bangs.scale.set(1.05, 0.42, 0.75);
  head.add(bangs);
  const nose = mesh(new THREE.ConeGeometry(0.02, 0.045, 8), mSkin, 0, -0.005, 0.185);
  nose.rotation.x = Math.PI / 2;
  head.add(nose);
  head.add(mesh(new THREE.SphereGeometry(0.026, 10, 8), mDark, -0.066, 0.03, 0.168));
  head.add(mesh(new THREE.SphereGeometry(0.026, 10, 8), mDark, 0.066, 0.03, 0.168));
  head.add(mesh(new THREE.SphereGeometry(0.009, 6, 5), mWhite, -0.058, 0.04, 0.19));
  head.add(mesh(new THREE.SphereGeometry(0.009, 6, 5), mWhite, 0.074, 0.04, 0.19));
  const blushL = mesh(new THREE.SphereGeometry(0.03, 8, 6), mat('#f0998f', { rough: 1 }), -0.115, -0.03, 0.14);
  const blushR = mesh(new THREE.SphereGeometry(0.03, 8, 6), mat('#f0998f', { rough: 1 }), 0.115, -0.03, 0.14);
  blushL.scale.set(1, 0.7, 0.4); blushR.scale.set(1, 0.7, 0.4);
  head.add(blushL, blushR);
  const mouth = mesh(new THREE.SphereGeometry(0.024, 8, 6), mat('#a4402f', { rough: 1 }), 0, -0.055, 0.172);
  mouth.scale.set(1.5, 0.7, 0.5);
  head.add(mouth);

  // 🧢 초록 야구 모자
  const cap = new THREE.Group();
  cap.position.y = 0.12;
  head.add(cap);
  const crown = mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mCap, 0, 0.03, 0);
  crown.scale.set(1, 0.82, 1);
  cap.add(crown);
  const brim = mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.03, 18, 1, false, -Math.PI / 2, Math.PI), mCap, 0, 0.035, 0.1);
  brim.scale.set(1.05, 1, 1.25);
  brim.rotation.x = 0.12;
  cap.add(brim);
  cap.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), mYellow, 0, 0.2, 0));

  // 팔
  function makeArm(side) {
    const sh = new THREE.Group();
    sh.position.set(0.24 * side, 0.47, 0);
    torso.add(sh);
    sh.add(mesh(new THREE.CapsuleGeometry(0.06, 0.19, 5, 10), mJacket, 0, -0.12, 0));
    const el = new THREE.Group();
    el.position.set(0, -0.25, 0);
    sh.add(el);
    el.add(mesh(new THREE.CapsuleGeometry(0.05, 0.18, 5, 10), mSkin, 0, -0.1, 0));
    const hand = new THREE.Group();
    hand.position.set(0, -0.23, 0);
    el.add(hand);
    hand.add(mesh(new THREE.SphereGeometry(0.06, 12, 10), mSkin, 0, 0, 0));
    return { sh, el, hand };
  }
  const armR = makeArm(1);
  const armL = makeArm(-1);

  // 다리
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(0.092 * side, -0.02, 0);
    hips.add(hip);
    hip.add(mesh(new THREE.CapsuleGeometry(0.072, 0.2, 5, 10), mPants, 0, -0.14, 0));
    const knee = new THREE.Group();
    knee.position.set(0, -0.3, 0);
    hip.add(knee);
    knee.add(mesh(new THREE.CapsuleGeometry(0.06, 0.19, 5, 10), mPants, 0, -0.13, 0));
    knee.add(mesh(new THREE.BoxGeometry(0.11, 0.07, 0.2), mShoe, 0, -0.27, 0.035));
    // 하얀 운동화 끈
    knee.add(mesh(new THREE.BoxGeometry(0.085, 0.02, 0.03), mWhite, 0, -0.235, 0.08));
    return { hip, knee };
  }
  const legR = makeLeg(1);
  const legL = makeLeg(-1);

  // ---------- 포즈 ----------
  const IDLE = {
    hipY: 0.86, torsoX: 0, torsoY: 0, headX: 0, headY: 0, headZ: 0,
    shRX: 0.06, shRZ: 0.12, shLX: 0.06, shLZ: -0.12, elRX: -0.12, elLX: -0.12,
    thighRX: 0, thighLX: 0, kneeRX: 0, kneeLX: 0, rootY: 0,
  };
  let pose = { ...IDLE };
  let anim = { name: 'idle', t: 0, dur: 0, onEnd: null, loop: true, startT: null };
  let faceTargetY = null;

  const ANIMS = {
    idle(p, ph, t) {
      p.torsoX = Math.sin(t * 1.6) * 0.02;
      p.headY = Math.sin(t * 0.7) * 0.14;
      p.shRX = 0.06 + Math.sin(t * 1.4) * 0.03;
      p.shLX = 0.06 - Math.sin(t * 1.4) * 0.03;
      p.rootY = Math.sin(t * 1.8) * 0.008;
    },
    walk(p, ph, t) {
      const s = Math.sin(t * 10.5), c = Math.cos(t * 10.5);
      p.thighRX = s * 0.62; p.thighLX = -s * 0.62;
      p.kneeRX = Math.max(0, -c * 0.7 + 0.15); p.kneeLX = Math.max(0, c * 0.7 + 0.15);
      p.shRX = -s * 0.55; p.shLX = s * 0.55;
      p.elRX = -0.25; p.elLX = -0.25;
      p.torsoX = 0.05; p.rootY = Math.abs(c) * 0.035;
      p.headY = Math.sin(t * 5) * 0.04;
    },
    listen(p, ph, t) {
      p.headZ = 0.12 + Math.sin(t * 6) * 0.03;
      p.headY = Math.sin(t * 3) * 0.15;
      p.shRX = 0.1; p.elRX = -0.6;
      p.shRZ = 0.55;
      p.rootY = Math.sin(t * 4) * 0.01;
    },
    greet(p, ph, t) {
      p.shRZ = 2.2 + Math.sin(t * 12) * 0.3;
      p.shRX = -0.2;
      p.headZ = Math.sin(t * 12) * 0.06;
      p.rootY = Math.abs(Math.sin(t * 8)) * 0.02;
    },
    point(p) {
      p.shRX = -1.35; p.shRZ = 0.05; p.elRX = -0.05;
      p.torsoX = 0.04;
    },
    reach(p, ph) {
      const k = Math.min(1, ph * 3.2);
      const wig = Math.sin(ph * Math.PI * 5) * 0.12;
      p.shRX = -1.45 * k; p.shRZ = 0.18; p.elRX = -0.35 + wig;
      p.shLX = -0.3 * k; p.elLX = -0.6;
      p.torsoX = 0.08 * k; p.headX = 0.05;
    },
    bow(p, ph) {
      const b = Math.max(0, Math.sin(Math.min(1, ph * 1.15) * Math.PI));
      p.torsoX = 0.06 + 0.55 * b; p.headX = 0.1 + 0.3 * b;
      p.hipY = 0.86 - 0.04 * b;
      p.shRX = 0.25 * b; p.shLX = 0.25 * b;
    },
    drink(p, ph) {
      const lift = Math.max(0, Math.sin(ph * Math.PI));
      p.shRX = -1.0 - lift * 0.6; p.shRZ = 0.32; p.elRX = -1.9 - lift * 0.45;
      p.headX = -0.26 * lift;
    },
    eat(p, ph) {
      const lift = Math.max(0, Math.sin(ph * Math.PI * 2));
      p.shRX = -1.0 - lift * 0.35; p.shRZ = 0.36; p.elRX = -2.0 - lift * 0.3;
      p.headX = -0.08 - 0.14 * lift;
    },
    celebrate(p, ph, t) {
      p.rootY = Math.abs(Math.sin(t * 6)) * 0.16;
      p.shRZ = 2.5 + Math.sin(t * 6) * 0.25;
      p.shLZ = -2.5 - Math.sin(t * 6) * 0.25;
      p.shRX = -0.1; p.shLX = -0.1;
      p.headZ = Math.sin(t * 4) * 0.12;
      p.thighRX = -0.2 * Math.abs(Math.sin(t * 6)); p.thighLX = -0.2 * Math.abs(Math.sin(t * 6));
    },
  };
  const ANIM_META = {
    idle: { dur: 0, loop: true }, walk: { dur: 0, loop: true }, listen: { dur: 0, loop: true },
    greet: { dur: 1.8 }, point: { dur: 1.6 }, reach: { dur: 1.6 }, bow: { dur: 1.6 },
    drink: { dur: 1.8 }, eat: { dur: 1.8 }, celebrate: { dur: 0, loop: true },
  };

  function play(name, { onEnd = null, hold = false } = {}) {
    const meta = ANIM_META[name] || ANIM_META.idle;
    anim = { name: ANIMS[name] ? name : 'idle', t: 0, dur: meta.dur, onEnd, loop: !!meta.loop, startT: null, hold: !!hold };
  }
  function stop() {
    anim = { name: 'idle', t: 0, dur: 0, onEnd: null, loop: true, startT: null, hold: false };
  }

  // ---------- 경로 따라 걷기 ----------
  const move = { active: false, pts: [], segLens: [], total: 0, dist: 0, speed: 2.6, onArrive: null, onStep: null };
  function walkPath(points, { speed = 2.6, onArrive = null, onStep = null } = {}) {
    const pts = points.map((p) => (p.isVector3 ? p.clone() : new THREE.Vector3(p.x, p.y ?? 0, p.z)));
    const cur = root.position.clone();
    const route = [cur, ...pts];
    const segLens = []; let tot = 0;
    for (let i = 1; i < route.length; i++) { const d = route[i].distanceTo(route[i - 1]); segLens.push(d); tot += d; }
    if (tot < 0.06) { root.position.copy(pts[pts.length - 1]); onArrive && onArrive(); return; }
    move.active = true; move.pts = route; move.segLens = segLens; move.total = tot; move.dist = 0;
    move.speed = speed; move.onArrive = onArrive; move.onStep = onStep;
    faceTargetY = null;
    play('walk');
  }
  function cancelWalk() { move.active = false; move.onArrive = null; play('idle'); }
  function faceTo(x, z, smooth = true) {
    const a = Math.atan2(x - root.position.x, z - root.position.z);
    if (!smooth) { root.rotation.y = a; faceTargetY = null; return; }
    faceTargetY = a;
  }
  function faceAngle(rad, smooth = true) {
    if (!smooth) { root.rotation.y = rad; faceTargetY = null; return; }
    faceTargetY = rad;
  }
  function turn(rad) { faceTargetY = null; root.rotation.y = rad; }

  function lerpAngle(a, b, k) {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * k;
  }

  function update(dt, t, realDt = null) {
    if (move.active) {
      const step = move.speed * (realDt == null ? dt : realDt);
      move.dist += step;
      let d = move.dist;
      let i = 1;
      while (i < move.pts.length && d > move.segLens[i - 1]) { d -= move.segLens[i - 1]; i++; }
      if (i >= move.pts.length) {
        root.position.copy(move.pts[move.pts.length - 1]);
        move.active = false;
        const cb = move.onArrive; move.onArrive = null;
        play('idle');
        if (cb) cb();
      } else {
        const a = move.pts[i - 1], b = move.pts[i];
        const k = move.segLens[i - 1] > 0 ? Math.min(1, d / move.segLens[i - 1]) : 1;
        root.position.lerpVectors(a, b, k);
        const dx = b.x - a.x, dz = b.z - a.z;
        if (Math.hypot(dx, dz) > 0.01) root.rotation.y = lerpAngle(root.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 9));
        if (anim.name !== 'walk') play('walk');
        if (move.onStep) { try { move.onStep(root.position); } catch (_) {} }
      }
    }
    if (anim.startT == null) anim.startT = t;
    const at = Math.max(0, t - anim.startT);
    const p = { ...IDLE };
    const fn = ANIMS[anim.name] || ANIMS.idle;
    const ph = anim.dur ? Math.min(1, at / anim.dur) : (at * 0.5) % 1;
    fn(p, ph, t);
    const s = Math.min(1, dt * (anim.name === 'walk' ? 14 : 9));
    Object.keys(p).forEach((k) => { pose[k] = pose[k] == null ? p[k] : pose[k] + (p[k] - pose[k]) * s; });

    hips.position.y = pose.hipY;
    torso.rotation.x = pose.torsoX; torso.rotation.y = pose.torsoY;
    head.rotation.x = pose.headX; head.rotation.y = pose.headY; head.rotation.z = pose.headZ;
    armR.sh.rotation.x = pose.shRX; armR.sh.rotation.z = pose.shRZ;
    armL.sh.rotation.x = pose.shLX; armL.sh.rotation.z = pose.shLZ;
    armR.el.rotation.x = pose.elRX; armL.el.rotation.x = pose.elLX;
    legR.hip.rotation.x = pose.thighRX; legL.hip.rotation.x = pose.thighLX;
    legR.knee.rotation.x = pose.kneeRX; legL.knee.rotation.x = pose.kneeLX;
    bob.position.y = pose.rootY;
    if (faceTargetY != null && !move.active) root.rotation.y = lerpAngle(root.rotation.y, faceTargetY, Math.min(1, dt * 6));

    if (anim.dur && at >= anim.dur && !anim.hold) {
      const cb = anim.onEnd;
      anim = { name: 'idle', t: 0, dur: 0, onEnd: null, loop: true, startT: null, hold: false };
      if (cb) cb();
    }
    anim.t = at;
  }

  root.position.set(0, 0, 0);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  // 자유 이동(키보드 WASD·방향키 / 바닥 클릭)용 헬퍼
  function faceDir(dx, dz, dt = 0.05) {
    if (move.active) return;
    if (Math.hypot(dx, dz) < 0.0001) return;
    faceTargetY = null;
    root.rotation.y = lerpAngle(root.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 12));
  }
  function setWalking(on) {
    if (move.active) return;
    if (on) { if (anim.name !== 'walk') play('walk'); }
    else if (anim.name === 'walk') play('idle');
  }

  return {
    root, play, stop, walkPath, cancelWalk, faceTo, faceAngle, turn, update, faceDir, setWalking,
    get animName() { return anim.name; }, get isMoving() { return move.active; },
    get position() { return root.position; },
  };
}
