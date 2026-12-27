// 3D 경기장: 가을 운동회 운동장, 곰(왼쪽) 대 호랑이(오른쪽)
import * as T from '../vendor/three.module.js?v=a53f2fbc';

const V = (x, y, z) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const TEAM = [0x1f62d6, 0xe2412a];
const LINE = 3.2, ROPE_Y = 1.02, PULLERS = 6;

// 여러 도형을 색까지 입혀 하나로 합치기 (그리는 횟수를 줄여 노트북에서도 부드럽게)
function merge(parts) {
  const P = [], N = [], C = [], c = new T.Color();
  for (const [g0, color, m] of parts) {
    let g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m);
    g.computeVertexNormals();
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
    c.set(color); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b);
  }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  return o;
}
const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));
const box = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new T.CylinderGeometry(a, b, h, n), ico = (r, d = 1) => new T.IcosahedronGeometry(r, d), cone = (r, h, n = 5) => new T.ConeGeometry(r, h, n);
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const FONT = '"Do Hyeon","Noto Sans KR",sans-serif';

const PAPER = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.82, metalness: 0 });

// ---------- 캐릭터 도형 ----------
function animalKit(team) {
  const bear = team === 0, col = TEAM[team], fur = bear ? 0x8b5a36 : 0xf08a24, light = bear ? 0xe0b98a : 0xfff0d8, dark = bear ? 0x3d2415 : 0x2a1a12, pants = bear ? 0x17397f : 0x8a1f17;
  const head = [
    [ico(0.40), fur, at(0, 0, 0, 1, .93, 1.06)],
    [ico(0.2), light, at(.29, -.11, 0, 1, .74, 1.25)],
    [ico(0.075, 0), dark, at(.47, -.04, 0, 1, .8, 1.35)],
    [box(.05, .1, .2), 0x5c1712, at(.425, -.2, 0, 1, 1, 1, 0, 0, -.25)],
    [box(.03, .035, .15), 0xffffff, at(.45, -.165, 0)],
    // 머리띠와 매듭
    [cyl(.415, .425, .12, 10), col, at(0, .15, 0, .97, 1, 1.03, 0, 0, .1)],
    [cyl(.42, .427, .028, 10), 0xffffff, at(0, .15, 0, .97, 1, 1.03, 0, 0, .1)],
    [ico(.075, 0), col, at(-.42, .13, 0)],
  ];
  for (const s of [-1, 1]) {
    head.push([ico(.072), 0x120c09, at(.325, .035, s * .165, .7, 1.15, 1)], [ico(.024, 0), 0xffffff, at(.375, .07, s * .15)],
      [box(.04, .035, .15), dark, at(.355, .125, s * .165, 1, 1, 1, s * .42, 0, 0)]);
    if (bear) head.push([ico(.135), fur, at(-.04, .37, s * .28, .6, 1, 1)], [ico(.08), light, at(.03, .37, s * .28, .5, 1, 1)]);
    else {
      head.push([cone(.14, .24, 4), fur, at(-.04, .42, s * .24, .6, 1, 1, s * .3, 0, 0)], [cone(.08, .15, 4), light, at(.02, .41, s * .24, .6, 1, 1, s * .3, 0, 0)]);
      for (const [x, y, r] of [[.12, -.02, .2], [-.03, -.08, 0], [-.18, -.05, -.2]]) head.push([cone(.05, .24, 3), dark, at(x, y, s * .4, 1, 1, .35, s * 1.35, 0, r)]);
      head.push([box(.16, .012, .02), 0xffffff, at(.33, -.1, s * .27, 1, 1, 1, 0, -s * 1.1, .1)]);
    }
  }
  const torso = [
    [cyl(.27, .37, .62, 8), col, at(0, .33, 0, .92, 1, 1.06)],
    [cyl(.352, .372, .1, 8), 0xffffff, at(0, .12, 0, .93, 1, 1.07)],
    [cyl(.2, .27, .12, 8), fur, at(0, .66, 0)],
    [ico(.31), pants, at(0, .02, 0, 1, .62, 1.12)],
  ];
  if (bear) torso.push([ico(.1, 0), fur, at(-.36, .08, 0)]);
  else for (let i = 0; i < 6; i++) torso.push([cyl(.055, .06, .17, 5), i % 2 ? dark : fur, at(-.36 - i * .1, .06 + i * i * .022, 0, 1, 1, 1, 0, 0, 1.45 - i * .2)]);
  const seg = (a, b, c1, c2) => merge([[cyl(a, b, 1, 6), c1, at(0, .5, 0)], ...(c2 ? [[cyl(a * 1.06, a * 1.1, .16, 6), c2, at(0, .62, 0)]] : [])]);
  return {
    head: merge(head), torso: merge(torso),
    uarm: seg(.105, .12, col, 0xffffff), farm: seg(.085, .1, fur, bear ? null : dark), hand: merge([[ico(.125), fur, at(0, 0, 0, 1, .95, 1)]]),
    thigh: seg(.125, .16, pants), shin: seg(.09, .12, fur, bear ? null : dark),
    foot: merge([[ico(.16), 0xfaf6ec, at(.07, .075, 0, 1.45, .68, .95)], [box(.42, .05, .26), col, at(.07, .02, 0)]]),
    tail: merge([[box(.3, .1, .015), col, at(-.15, 0, 0)]]),
  };
}

const _q = new T.Quaternion(), _up = V(0, 1, 0), _d = V(0, 0, 0);
function bone(mesh, a, b) { _d.subVectors(b, a); const l = _d.length() || 1e-4; mesh.position.copy(a); mesh.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / l)); mesh.scale.set(1, l, 1); }
const _m = V(0, 0, 0), _a = V(0, 0, 0), _p = V(0, 0, 0);
function joint(a, c, l1, l2, pole, out) {   // 팔꿈치·무릎 위치 계산
  _a.subVectors(c, a); let d = _a.length(); const max = l1 + l2 - .005; if (d > max) { c.copy(a).addScaledVector(_a, max / d); d = max; }
  _a.normalize(); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _p.copy(pole).addScaledVector(_a, -pole.dot(_a)).normalize(); return out.copy(a).addScaledVector(_a, x).addScaledVector(_p, h);
}

class Animal {
  constructor(kit, team, i) {
    this.team = team; this.i = i; this.s = team ? -1 : 1; this.side = (i % 2 ? .36 : -.36);
    this.base = -this.s * (1.75 + i * 1.08); this.g = new T.Group(); if (team) this.g.rotation.y = Math.PI;
    const m = k => { const o = new T.Mesh(kit[k], PAPER); o.castShadow = true; o.receiveShadow = k === 'torso'; this.g.add(o); return o; };
    this.torso = m('torso'); this.head = m('head'); this.tails = [m('tail'), m('tail')];
    this.ua = [m('uarm'), m('uarm')]; this.fa = [m('farm'), m('farm')]; this.ha = [m('hand'), m('hand')];
    this.th = [m('thigh'), m('thigh')]; this.sh = [m('shin'), m('shin')]; this.ft = [m('foot'), m('foot')];
    this.plant = [null, null]; this.step = [1, 1]; this.from = [0, 0]; this.ph = rnd(.5); this.size = i === 0 ? 1.12 : rnd(.94, 1.06);
    this.w = { win: 0, lose: 0, idle: 1 }; this.e = 0; this.jt = rnd(6); this.beat = 0;
    this.v = { hip: V(0, 0, 0), neck: V(0, 0, 0), j: V(0, 0, 0), a: V(0, 0, 0), c: V(0, 0, 0), pole: V(0, 0, 0) };
  }
  update(t, dt, st) {
    const { s, side, v } = this, W = this.w, k = 5;
    W.win = damp(W.win, st.win === this.team ? 1 : 0, k, dt); W.lose = damp(W.lose, st.win === 1 - this.team ? 1 : 0, 4, dt); W.idle = damp(W.idle, st.idle ? 1 : 0, 6, dt);
    this.e = damp(this.e, st.effort[this.team], 6, dt);
    const e = this.e, free = Math.max(W.win, W.lose), pull = 1 - free;
    this.beat += dt * (4 + 5.5 * e); const b = Math.sin(this.beat - this.i * .16), hit = Math.max(0, b);
    const X = this.base + st.shift * pull + this.off(st, dt); this.g.position.set(X, 0, side + (W.win * (this.i % 2 ? .35 : -.2)));
    // 몸통
    const hop = W.win * Math.abs(Math.sin(t * 5.2 + this.jt)) * .5 + W.idle * pull * Math.max(0, Math.sin(t * 2.6 + this.jt)) * .05;
    let hy = lerp(lerp(.70, .52, e) - hit * .06 * e, .74, W.idle), hx = -lerp(.06, .34, e) * (1 - W.idle) - hit * .1 * e, lean = lerp(.16 + e * .62 + hit * .16 * e, .02 + Math.sin(t * 1.7 + this.jt) * .04, W.idle);
    hy = lerp(lerp(hy, .76, W.win), .25, W.lose) + hop; hx = lerp(lerp(hx, 0, W.win), -.1, W.lose); lean = lerp(lerp(lean, -.02 + Math.sin(t * 5 + this.jt) * .12, W.win), -.42, W.lose);
    v.hip.set(hx, hy, 0); this.torso.position.copy(v.hip); this.torso.rotation.set(0, 0, lean);
    const up = (y, x = 0) => v.neck.set(hx - Math.sin(lean) * y + Math.cos(lean) * x, hy + Math.cos(lean) * y + Math.sin(lean) * x, 0);
    up(.98, .04); this.head.position.copy(v.neck);
    this.head.rotation.set(Math.sin(t * 2 + this.jt) * .06 + W.win * Math.sin(t * 6 + this.jt) * .15, W.idle * Math.sin(t * .8 + this.jt) * .35 * (side > 0 ? -1 : 1), lerp(lerp(lean * .35 + hit * .12 * e, .25, W.win), -.5, W.lose));
    // 머리띠 꼬리
    for (const q of [0, 1]) { const o = this.tails[q]; o.position.set(-.42, .13, 0).applyEuler(this.head.rotation).add(this.head.position); o.rotation.set(0, (q ? .35 : -.35), this.head.rotation.z + .5 + q * .3 + Math.sin(t * 7 + q + this.jt) * .18); }
    // 다리
    for (const q of [0, 1]) {
      const z = q ? .19 : -.19, stand = lerp(lerp(q ? .42 : -.02, q ? .62 : .12, e), q ? .06 : -.04, Math.max(W.idle, W.win));
      let fx, fy = 0; const want = X + s * stand;
      if (this.plant[q] === null) this.plant[q] = want;
      if (this.step[q] >= 1 && Math.abs(want - this.plant[q]) > .2 && this.step[1 - q] >= .7) { this.step[q] = 0; this.from[q] = this.plant[q]; if (e > .25 && pull > .5) st.dust(this.plant[q], side, e); }
      if (this.step[q] < 1) { this.step[q] = Math.min(1, this.step[q] + dt * 6.5); this.plant[q] = lerp(this.from[q], want, this.step[q]); fy = Math.sin(this.step[q] * Math.PI) * .13; }
      fx = (this.plant[q] - X) * s; fx = lerp(fx, .55, W.lose);
      v.a.set(hx, hy - .02, z); v.c.set(fx, fy + .09 + hop * .9, z * 1.15); v.pole.set(1, .35, q ? .15 : -.15);
      joint(v.a, v.c, .36, .36, v.pole, v.j); bone(this.th[q], v.a, v.j); bone(this.sh[q], v.j, v.c);
      this.ft[q].position.set(v.c.x, v.c.y - .09, v.c.z); this.ft[q].rotation.z = W.lose * .9 + hop * -.5;
    }
    // 팔: 줄을 쥐거나(당기기), 만세(우승), 바닥 짚기(패배)
    const rz = -side * s;   // 줄은 월드 z=0
    for (const q of [0, 1]) {
      const z = q ? .3 : -.3; up(.6); v.a.set(v.neck.x, v.neck.y, z);
      const sx = v.neck.x, near = Math.sign(rz) === Math.sign(z);
      const px = sx + lerp(near ? .52 : .3, near ? .56 : .36, e) - hit * .12 * e;
      v.c.set(px, ROPE_Y + .0, rz * .97);
      if (free > .001) {
        v.j.set(hx - .08, hy + 1.22 + Math.sin(t * 9 + q * 2 + this.jt) * .08, z * 2.5); v.c.lerp(v.j, W.win);
        v.j.set(-.42, .12, z * 1.5); v.c.lerp(v.j, W.lose);
      }
      if (W.idle > .01 && this.i % 3 === 1 && q && !free) { v.j.set(sx + .1, hy + 1.15 + Math.sin(t * 8 + this.jt) * .1, z * 2); v.c.lerp(v.j, W.idle * clamp(Math.sin(t * .7 + this.jt) * 3)); }
      v.pole.set(-.3, -1, q ? .8 : -.8); joint(v.a, v.c, .33, .36, v.pole, v.j);
      bone(this.ua[q], v.a, v.j); bone(this.fa[q], v.j, v.c); this.ha[q].position.copy(v.c);
    }
    this.g.scale.setScalar(this.size);
  }
  off(st, dt) { this.o = damp(this.o || 0, st.win === 1 - this.team ? this.s * .7 : 0, 5, dt); return this.o; }
}

// ---------- 경기장 ----------
export class Arena {
  constructor(canvas, { names = ['청팀', '홍팀'] } = {}) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.toneMapping = T.NeutralToneMapping; this.r.toneMappingExposure = 1.02;
    this.dpr = Math.min(1.75, globalThis.devicePixelRatio || 1); this.canvas = canvas;
    this.scene = new T.Scene(); this.scene.fog = new T.Fog(0xf7cf9c, 34, 95);
    this.cam = new T.PerspectiveCamera(36, 16 / 9, .1, 200);
    this.s = { ph: 'lobby', pos: 0, pw: [0, 0], ch: null }; this.pos = 0; this.t = 0; this.win = -1; this.names = names; this.shake = 0; this.cnt = [0, 0];
    this.look = V(0, 1.5, 0); this.eye = V(0, 4, 18); this.fit = 18; this.pwr = [0, 0]; this.ms = 16;
    this.light(); this.ground(); this.backdrop(); this.rope(); this.baskets(); this.crowd(); this.bits();
    this.team = [0, 1].map(k => { const kit = animalKit(k); return Array.from({ length: PULLERS }, (_, i) => { const a = new Animal(kit, k, i); this.scene.add(a.g); return a; }); });
    this.st = { shift: 0, win: -1, idle: true, effort: [0, 0], dust: (x, z, e) => this.puff(x, z, e) };
    this.resize();
  }
  add(geo, mat = PAPER, x = 0, y = 0, z = 0, cast = false) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; this.scene.add(m); return m; }
  light() {
    this.scene.add(new T.HemisphereLight(0xcfe6ff, 0xd99a5a, 1.25));
    const s = this.sun = new T.DirectionalLight(0xffe2b0, 3.1); s.position.set(-9, 13, 11); s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -13, right: 13, top: 11, bottom: -8, near: 2, far: 42 }); s.shadow.bias = -.0006; s.shadow.normalBias = .03; this.scene.add(s, s.target);
    const rim = new T.DirectionalLight(0xffb066, 1.1); rim.position.set(6, 6, -12); this.scene.add(rim);
    const sky = new T.Mesh(new T.SphereGeometry(120, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 p;void main(){float h=clamp(normalize(p).y,0.,1.);vec3 a=vec3(1.,.80,.55),b=vec3(.62,.83,.90),c=vec3(.16,.47,.76);vec3 k=mix(mix(a,b,smoothstep(0.,.17,h)),c,smoothstep(.12,.62,h));gl_FragColor=vec4(k,1.);}' }));
    this.scene.add(sky);
  }
  ground() {
    const tex = canvasTex(1024, 1024, (c, w) => {
      c.fillStyle = '#efcf9f'; c.fillRect(0, 0, w, w);
      for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${i % 2 ? '120,72,30' : '255,232,190'},${rnd(.03, .16)})`; const r = rnd(1, 4); c.fillRect(rnd(w), rnd(w), r, r); }
      for (let i = 0; i < 60; i++) { c.strokeStyle = 'rgba(140,90,45,.10)'; c.lineWidth = rnd(1, 5); c.beginPath(); c.arc(rnd(w), rnd(w), rnd(20, 160), 0, rnd(1, 3)); c.stroke(); }
    }); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(7, 7);
    const g = this.add(new T.PlaneGeometry(150, 150), new T.MeshStandardMaterial({ map: tex, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true;
    const chalk = canvasTex(256, 32, (c, w, h) => { for (let i = 0; i < 2600; i++) { const y = h / 2 + (rnd() + rnd() - 1) * h * .5; c.fillStyle = `rgba(255,255,255,${rnd(.3, .95)})`; c.fillRect(rnd(w), y, rnd(2, 7), rnd(1, 4)); } });
    const line = (len, wd, x, z, r = 0, color = 0xffffff) => { const m = this.add(new T.PlaneGeometry(len, wd), new T.MeshBasicMaterial({ map: chalk, color, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), x, .012, z); m.rotation.set(-Math.PI / 2, 0, r); return m; };
    line(3.6, .3, 0, 0, Math.PI / 2); line(3.2, .34, -LINE, 0, Math.PI / 2, 0x2f7bff); line(3.2, .34, LINE, 0, Math.PI / 2, 0xff4326);
    for (const z of [-3.1, 3.4]) line(26, .2, 0, z);
    for (let i = 0; i < 3; i++) line(60, .16, 0, -4.2 - i * 1.1);
  }
  backdrop() {
    const S = this.scene;
    // 학교
    const wall = canvasTex(1024, 256, (c, w, h) => {
      c.fillStyle = '#f3e3c4'; c.fillRect(0, 0, w, h);
      for (let f = 0; f < 3; f++) { c.fillStyle = '#d9764a'; c.fillRect(0, f * 84 + 74, w, 12);
        for (let i = 0; i < 16; i++) { const x = 14 + i * 64, y = f * 84 + 16; c.fillStyle = '#fffdf5'; c.fillRect(x - 3, y - 3, 48, 52); c.fillStyle = (i * 7 + f * 3) % 5 ? '#7fb2c9' : '#ffe39a'; c.fillRect(x, y, 42, 46); c.fillStyle = '#fffdf5'; c.fillRect(x + 19, y, 4, 46); c.fillRect(x, y + 20, 42, 4); } } });
    const plain = new T.MeshStandardMaterial({ color: 0xf3e3c4, roughness: 1 }), front = new T.MeshStandardMaterial({ map: wall, roughness: 1 });
    this.add(box(34, 8, 5), [plain, plain, plain, plain, front, plain], 0, 4, -29);
    this.add(merge([[box(35, .5, 5.8), 0xc75a35, at(0, 8.2, -29)], [box(5.4, 11.4, 5.6), 0xf8edd6, at(0, 5.7, -28.8)], [cone(4.4, 2.6, 4), 0xc75a35, at(0, 12.6, -28.8, 1, 1, 1, 0, Math.PI / 4, 0)], [box(2.6, 3, .2), 0x6d4a33, at(0, 1.5, -25.9)]]));
    const clock = canvasTex(128, 128, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#3b2416'; c.lineWidth = 7; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke(); c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 24); c.moveTo(64, 64); c.lineTo(90, 78); c.stroke(); });
    this.add(new T.CircleGeometry(1.15, 24), new T.MeshBasicMaterial({ map: clock }), 0, 9.6, -25.95);
    // 산과 은행나무
    const hill = []; for (const [x, z, r, c] of [[-34, -52, 20, 0xc98b3c], [-8, -62, 24, 0x9aa35a], [24, -56, 21, 0xd0793a], [50, -50, 19, 0xa9a050], [-58, -46, 18, 0x9fa257]]) hill.push([ico(r, 1), c, at(x, -r * .32, z, 1.35, .82, .8, 0, x, 0)]);
    this.add(merge(hill));
    const tree = []; for (const [x, z, k] of [[-19, -15, 1.25], [-14.5, -18, 1], [14.6, -17.5, 1.05], [19.5, -15, 1.3], [-25, -20, 1.5], [26, -20, 1.45], [-8.5, -23, .9], [9, -23, .9]]) {
      tree.push([cyl(.22, .34, 3 * k, 6), 0x6b4730, at(x, 1.5 * k, z)]);
      for (const [a, b, c, r, h] of [[0, 3.6, 0, 1.7, 0xf5b81f], [-1, 3, .4, 1.2, 0xeaa012], [1.05, 3.1, .2, 1.25, 0xffcb3a], [.1, 4.9, 0, 1.15, 0xffd65a]]) tree.push([ico(r * k), h, at(x + a * k, b * k, z + c * k, 1, .9, 1, x, z, a)]);
    }
    this.add(merge(tree), PAPER, 0, 0, 0, false);
    // 천막 본부석
    const tent = []; for (const [x, c] of [[-14.2, TEAM[0]], [14.2, TEAM[1]]]) { for (const a of [-1, 1]) for (const b of [-1, 1]) tent.push([cyl(.06, .06, 2.6, 5), 0xe9e2d2, at(x + a * 2.1, 1.3, -9.5 + b * 1.4)]); tent.push([cone(3.3, 1.25, 4), 0xfffaf0, at(x, 3.2, -9.5, 1, 1, .72, 0, Math.PI / 4, 0)], [box(4.75, .34, 3.42), c, at(x, 2.52, -9.5)], [box(3, .8, .8), 0xb98a5a, at(x, .4, -9.2)]); }
    this.add(merge(tent));
    // 구름
    const cl = []; for (const [x, y, z, k] of [[-30, 25, -70, 1.6], [26, 29, -75, 1.9], [2, 34, -80, 1.4], [52, 21, -66, 1.2], [-56, 19, -62, 1.3]]) for (const [a, b, r] of [[0, 0, 3], [3, -.4, 2.2], [-3.1, -.5, 2.3], [1.3, 1.3, 2]]) cl.push([ico(r * k), 0xffffff, at(x + a * k, y + b * k, z, 1.3, .62, .8)]);
    this.clouds = this.add(merge(cl), new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, emissive: 0xffe9d0, emissiveIntensity: .45, fog: false }));
    // 만국기 줄
    const pts = []; const cat = (a, b, sag, n) => { for (let i = 0; i <= n; i++) { const k = i / n; pts.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * sag, lerp(a[2], b[2], k), k, Math.atan2(b[2] - a[2], b[0] - a[0])]); } };
    const top = [0, 9.2, -11]; for (const p of [[-17, 6.4, 1], [17, 6.4, 1], [-19, 6.2, -13], [19, 6.2, -13]]) cat(top, p, 1.5, 24);
    this.add(merge([[cyl(.09, .13, 9.4, 6), 0xf4efe2, at(0, 4.7, -11)], [ico(.22, 0), 0xf5b81f, at(0, 9.5, -11)]]));
    const fg = new T.PlaneGeometry(.52, .36); fg.translate(0, -.2, 0);
    this.flags = new T.InstancedMesh(fg, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .9 }), pts.length); this.flagPts = pts;
    const fc = [0xe2412a, 0xfff6e2, 0x1f62d6, 0xf5b81f, 0x2f9e6b, 0xff8a4c]; pts.forEach((_, i) => this.flags.setColorAt(i, new T.Color(fc[i % 6]))); S.add(this.flags);
    const lp = []; for (let i = 0; i < pts.length - 1; i++) if (pts[i + 1][3] > pts[i][3]) lp.push(V(...pts[i].slice(0, 3)), V(...pts[i + 1].slice(0, 3)));
    S.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(lp), new T.LineBasicMaterial({ color: 0x7a5a3e })));
    // 현수막
    const ban = canvasTex(1536, 224, this.sign = (c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f62d6'; c.fillRect(0, 0, 54, h); c.fillStyle = '#e2412a'; c.fillRect(w - 54, 0, 54, h); c.fillStyle = '#2b1a10'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `124px ${FONT}`; c.fillText('가을 운동회 줄다리기 한마당', w / 2, h / 2 + 8); });
    this.ban = ban;
    this.add(new T.PlaneGeometry(10.6, 1.55), new T.MeshStandardMaterial({ map: ban, roughness: .9, side: T.DoubleSide }), 0, 4.75, -10.2);
    this.add(merge([-5.45, 5.45].map(x => [cyl(.08, .1, 5.8, 6), 0xf4efe2, at(x, 2.9, -10.25)])));
  }
  rope() {
    const tex = canvasTex(64, 64, (c, w) => { c.fillStyle = '#e8cf9a'; c.fillRect(0, 0, w, w); c.strokeStyle = '#a87b42'; c.lineWidth = 9; for (let i = -1; i < 3; i++) { c.beginPath(); c.moveTo(0, i * 32); c.lineTo(w, i * 32 + 32); c.stroke(); } c.strokeStyle = '#fff1cd'; c.lineWidth = 4; for (let i = -1; i < 3; i++) { c.beginPath(); c.moveTo(0, i * 32 + 14); c.lineTo(w, i * 32 + 46); c.stroke(); } });
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(1, 46);
    this.ropeG = new T.Group(); this.scene.add(this.ropeG);
    const p = []; for (let i = 0; i <= 60; i++) { const x = lerp(-10.6, 10.6, i / 60), a = Math.max(0, Math.abs(x) - 7.6) / 3; p.push(V(x, lerp(ROPE_Y, .08, a * a * (3 - 2 * a)), 0)); }
    const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 120, .062, 7), new T.MeshStandardMaterial({ map: tex, roughness: .95 })); tex.repeat.set(70, 1); m.castShadow = true; this.ropeG.add(m);
    const knot = new T.Mesh(merge([[ico(.17), 0xffd23f, at(0, 0, 0, 1.1, 1, 1)], [cyl(.1, .1, .5, 6), 0xffd23f, at(0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2)]]), PAPER); knot.position.y = ROPE_Y; knot.castShadow = true; this.ropeG.add(knot);
    // 줄 한가운데 깃발: 멀리서도 위치가 보이게
    this.mark = new T.Group(); this.mark.position.y = ROPE_Y; this.ropeG.add(this.mark);
    this.mark.add(new T.Mesh(merge([[cyl(.035, .035, 1.5, 5), 0xfffaf0, at(0, .75, 0)], [ico(.08, 0), 0xffd23f, at(0, 1.54, 0)]]), PAPER));
    this.pen = new T.Mesh(new T.PlaneGeometry(.95, .55, 8, 1), new T.MeshStandardMaterial({ color: 0xffd23f, side: T.DoubleSide, roughness: .8 })); this.pen.position.y = 1.2; this.pen.castShadow = true; this.mark.add(this.pen); this.penX = this.pen.geometry.attributes.position.array.slice();
    this.arrow = [0, 1].map(k => { const c = this.add(new T.PlaneGeometry(.24, 1), new T.MeshBasicMaterial({ color: k ? 0xff4326 : 0x2f7bff, transparent: true, opacity: .0, side: T.DoubleSide, depthWrite: false }), k ? LINE : -LINE, .5, 0); return c; });
  }
  baskets() {   // 박 터트리기
    this.bk = [0, 1].map(k => {
      const g = new T.Group(); g.position.set(k ? 8.1 : -8.1, 5.05, -4.4); this.scene.add(g);
      const pole = new T.Mesh(merge([[cyl(.1, .14, 6.8, 6), 0xf4efe2, at(k ? 1.6 : -1.6, -1.65, 0)], [cyl(.06, .06, 1.8, 5), 0xf4efe2, at(k ? .8 : -.8, 1.6, 0, 1, 1, 1, 0, 0, Math.PI / 2)], [cyl(.02, .02, .55, 4), 0x7a5a3e, at(0, 1.35, 0)]]), PAPER); pole.castShadow = true; g.add(pole);
      const half = s => { const h = new T.Group(); h.position.y = 1.08; const geo = new T.SphereGeometry(1.02, 9, 8, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI); const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: TEAM[k], flatShading: true, side: T.DoubleSide, roughness: .75 })); m.position.y = -1.08; m.castShadow = true; h.add(m); g.add(h); return h; };
      const b = { g, L: half(-1), R: half(1), open: 0 };
      b.cv = document.createElement('canvas'); b.cv.width = 200; b.cv.height = 640; b.tex = new T.CanvasTexture(b.cv); b.tex.colorSpace = T.SRGBColorSpace;
      b.ban = new T.Mesh(new T.PlaneGeometry(1.1, 3.1), new T.MeshStandardMaterial({ map: b.tex, side: T.DoubleSide, roughness: .9, emissive: 0xffffff, emissiveMap: b.tex, emissiveIntensity: .25 })); b.ban.geometry.translate(0, -1.55, 0); b.ban.position.set(0, -.1, .55); b.ban.visible = false; g.add(b.ban); return b; });
    this.setNames(this.names);
  }
  setNames(n) {
    this.names = n; if (this.ban) { this.sign(this.ban.image.getContext('2d'), 1536, 224); this.ban.needsUpdate = true; }
    this.bk?.forEach((b, k) => { const c = b.cv.getContext('2d'); c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 200, 640); c.fillStyle = k ? '#e2412a' : '#1f62d6'; c.fillRect(0, 0, 200, 20); c.fillRect(0, 620, 200, 20); const s = [...(n[k] + '승리').replace(/\s/g, '')], f = Math.min(150, 570 / s.length); c.font = `${f}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; s.forEach((h, i) => c.fillText(h, 100, 320 + (i - (s.length - 1) / 2) * f * 1.02)); b.tex.needsUpdate = true; });
  }
  crowd() {   // 응원석: 입장한 사람 수만큼 한 명씩 나타납니다 (팀당 최대 150)
    const steps = []; for (const s of [-1, 1]) for (let r = 0; r < 5; r++) steps.push([box(8.6, .38 * (r + 1), .92), r % 2 ? 0xd9b98a : 0xc9a472, at(s * 6.1, .19 * (r + 1), -5.6 - r * .92)]);
    const st = this.add(merge(steps)); st.receiveShadow = true;
    const body = merge([[cyl(.13, .22, .5, 6), 0xffffff, at(0, .25, 0)]]), head = merge([[ico(.17), 0xffffff, at(0, .64, 0)], [ico(.18), 0x4a3020, at(-.0, .69, -.035, 1, .85, 1)]]), arm = merge([[cyl(.045, .05, .36, 5), 0xffffff, at(-.2, .55, 0, 1, 1, 1, 0, 0, .35)], [cyl(.045, .05, .36, 5), 0xffffff, at(.2, .55, 0, 1, 1, 1, 0, 0, -.35)]]);
    this.fans = [0, 1].map(k => { const n = 150, o = [body, head, arm].map(g => { const m = new T.InstancedMesh(g, PAPER, n); m.count = 0; m.frustumCulled = false; this.scene.add(m); return m; });
      const f = Array.from({ length: n }, (_, i0) => { const i = (i0 * 67 + 11) % n, r = i % 5, q = Math.floor(i / 5); return { x: (k ? 1 : -1) * (2.1 + q * .28 + (r % 2) * .14), y: .38 * (r + 1), z: -5.6 - r * .92 + rnd(-.12, .12), t: rnd(6), j: 0, up: 0 }; });
      const C = new T.Color(), skin = [0xf2c79d, 0xe3ad80, 0xffd9b3, 0xc98d5f], hs = k ? [0xe2412a, 0xf0644a, 0xff8a6a, 0xc72f1d] : [0x1f62d6, 0x4382ea, 0x6fa6ff, 0x1a4fb0];
      f.forEach((_, i) => { o[0].setColorAt(i, C.set(hs[i % 4])); o[2].setColorAt(i, C.set(hs[i % 4])); o[1].setColorAt(i, C.set(skin[(i * 7) % 4])); }); return { o, f, n: 0 }; });
    this.M = new T.Matrix4();
  }
  bits() {
    this.dN = 90; this.dust = Array.from({ length: this.dN }, () => ({ l: 0, p: V(0, -9, 0), v: V(0, 0, 0), s: 1 })); this.dI = 0;
    const soft = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,236,205,.9)'); g.addColorStop(1, 'rgba(255,236,205,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    this.dM = this.dust.map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; this.scene.add(s); return s; });
    this.cN = 420; this.conf = new T.InstancedMesh(new T.PlaneGeometry(.15, .1), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .6, emissive: 0x222222 }), this.cN); this.conf.frustumCulled = false; this.conf.count = 0; this.scene.add(this.conf);
    this.cp = Array.from({ length: this.cN }, (_, i) => { this.conf.setColorAt(i, new T.Color([0xffd23f, 0xe2412a, 0x1f62d6, 0xffffff, 0x2fb67c, 0xff8ac0][i % 6])); return { p: V(0, -9, 0), v: V(0, 0, 0), r: V(rnd(6), rnd(6), rnd(6)), w: V(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)) }; });
    this.leaf = new T.InstancedMesh(new T.CircleGeometry(.09, 3), new T.MeshStandardMaterial({ color: 0xffc62e, side: T.DoubleSide, emissive: 0x6a4500 }), 46); this.leaf.frustumCulled = false; this.scene.add(this.leaf); this.lp = Array.from({ length: 46 }, () => ({ x: rnd(-16, 16), y: rnd(0, 9), z: rnd(-12, 5), t: rnd(9), s: rnd(.4, .9) }));
    this.O = new T.Object3D();
  }
  puff(x, z, e) { for (let i = 0; i < 2; i++) { const d = this.dust[this.dI = (this.dI + 1) % this.dN]; d.l = 1; d.p.set(x + rnd(-.1, .1), .08, z + rnd(-.1, .2)); d.v.set(rnd(-.5, .5), rnd(.3, .9) * e, rnd(-.1, .4)); d.s = rnd(.35, .8); } }
  burst(k) { const x = k ? 8.1 : -8.1; this.conf.count = this.cN; for (const [i, c] of this.cp.entries()) { if (i < 300) { c.p.set(x + rnd(-.6, .6), 5 + rnd(-.4, .6), -4.3 + rnd(-.4, .4)); c.v.set(rnd(-3.4, 3.4) + (k ? -1.4 : 1.4), rnd(.5, 6), rnd(-.5, 5)); } else { c.p.set(rnd(-10, 10), rnd(8, 13), rnd(-4, 5)); c.v.set(0, 0, 0); } } }
  // ---- 바깥에서 부르는 함수 ----
  state(s) { if (s.ph !== this.s.ph) { if (s.ph === 'count' || s.ph === 'lobby') { this.win = -1; this.conf.count = 0; } } this.s = s; }
  counts(c) { this.cnt = c; }
  event(e) { if (e.e === 'win') { this.win = e.win; this.winAt = this.t; this.fin = e.final; setTimeout(() => this.burst(e.win), 550); this.shake = .5; } if (e.e === 'slam') this.shake = .35; if (e.e === 'go') this.shake = .2; }
  resize() { const w = this.canvas.clientWidth || 2, h = this.canvas.clientHeight || 2; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.sz = w + 'x' + h; }
  update(dt) {
    if (this.sz !== this.canvas.clientWidth + 'x' + this.canvas.clientHeight) this.resize();
    dt = Math.min(dt, .05); this.t += dt; const { t, s, st } = this, play = s.ph === 'play';
    this.pos = damp(this.pos, s.ph === 'lobby' ? 0 : s.pos, 9, dt);
    const ch = s.ch; for (const k of [0, 1]) { let e = play ? clamp(.28 + s.pw[k] * .75) : s.ph === 'count' ? .3 : 0; if (ch) e = ch.st === 'prep' ? .35 : ch.atk === k ? 1 : lerp(.5, 1, ch.hold); st.effort[k] = e; }
    st.shift = this.pos * LINE; st.win = this.win; st.idle = s.ph === 'lobby';
    const jit = play ? Math.sin(t * 47) * .012 * Math.max(...st.effort) : 0;
    this.ropeG.position.set(st.shift, jit, 0); if (this.win >= 0) this.ropeG.position.y = damp(this.ropeG.position.y, 0, 5, dt);
    this.ropeDrop = damp(this.ropeDrop || 0, this.win >= 0 ? 1 : 0, 5, dt); this.ropeG.scale.y = lerp(1, .12, this.ropeDrop);
    this.mark.scale.y = 1 / this.ropeG.scale.y; this.mark.rotation.z = -clamp(this.pos * 3, -1, 1) * .12 + this.ropeDrop * 1.2;
    const pa = this.pen.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = this.penX[i * 3] + .475; pa.array[i * 3] = this.penX[i * 3] + .5; pa.array[i * 3 + 2] = Math.sin(x * 6 - t * 9) * .1 * x; } pa.needsUpdate = true;
    for (const a of this.team[0]) a.update(t, dt, st); for (const a of this.team[1]) a.update(t, dt, st);
    this.arrow.forEach((a, k) => { a.material.opacity = play ? clamp((k ? this.pos : -this.pos) * 1.4 - .4) * (.35 + .3 * Math.sin(t * 10)) : 0; a.position.y = .5; a.rotation.y = Math.PI / 2; a.scale.set(14, 1.2, 1); });
    // 박
    this.bk.forEach((b, k) => { const go = this.win === k && t - this.winAt > .5; b.open = damp(b.open, go ? 1 : 0, go ? 5 : 9, dt); b.L.rotation.z = -b.open * 1.25; b.R.rotation.z = b.open * 1.25; b.ban.visible = b.open > .02; b.ban.scale.y = Math.max(.01, clamp(b.open * 1.15)); b.g.rotation.z = Math.sin(t * 1.3 + k) * .015; });
    this.fansUp(dt); this.bitsUp(dt); this.camera(dt); this.clouds.position.x = Math.sin(t * .02) * 5;
    this.r.render(this.scene, this.cam);
  }
  fansUp(dt) {
    const { t, s, M } = this;
    this.fans.forEach((F, k) => { const want = Math.min(150, this.cnt[k]); F.n = want; const cheer = s.cheer !== undefined ? s.cheer : this.win === k ? 1 : this.win >= 0 ? .05 : s.ph === 'play' ? .25 + this.st.effort[k] * .5 : .12; let c = 0;
      for (let i = 0; i < 150; i++) { const f = F.f[i]; f.j = damp(f.j, i < want ? 1 : 0, 7, dt); if (i < want) c = i + 1; if (i >= want) continue; const y = f.y + Math.abs(Math.sin(t * (4 + cheer * 5) + f.t)) * .34 * cheer + (1 - f.j) * 1.6, sc = Math.max(.001, f.j) * 1.3; M.makeScale(sc, sc, sc); M.setPosition(f.x, y, f.z); for (const m of F.o) m.setMatrixAt(i, M); }
      for (const m of F.o) { m.count = c; m.instanceMatrix.needsUpdate = true; } });
    const O = this.O; this.flagPts.forEach((p, i) => { O.position.set(p[0], p[1], p[2]); O.rotation.set(Math.sin(t * 2.6 + i * .5) * .4, -p[4], 0); O.scale.setScalar(p[3] === 0 || p[3] === 1 ? 0 : 1); O.updateMatrix(); this.flags.setMatrixAt(i, O.matrix); }); this.flags.instanceMatrix.needsUpdate = true;
  }
  bitsUp(dt) {
    const O = this.O, t = this.t; O.scale.setScalar(1);
    this.dust.forEach((d, i) => { const m = this.dM[i]; if (d.l <= 0) { m.visible = false; return; } d.l -= dt * 1.5; d.p.addScaledVector(d.v, dt); m.visible = true; m.position.copy(d.p); m.scale.setScalar(d.s * (1.6 - d.l)); m.material.opacity = Math.max(0, d.l) * .55; });
    if (this.conf.count) { this.cp.forEach((c, i) => { c.v.y -= 5 * dt; c.v.multiplyScalar(1 - 1.7 * dt); if (c.p.y > .03) { c.p.addScaledVector(c.v, dt); c.p.x += Math.sin(t * 3 + i) * .4 * dt; c.r.addScaledVector(c.w, dt); } else c.p.y = .03; O.position.copy(c.p); O.rotation.set(c.r.x, c.r.y, c.r.z); O.updateMatrix(); this.conf.setMatrixAt(i, O.matrix); }); this.conf.instanceMatrix.needsUpdate = true; }
    this.lp.forEach((l, i) => { l.y -= l.s * dt; l.x += Math.sin(t + l.t) * .5 * dt; if (l.y < 0) { l.y = 9; l.x = rnd(-16, 16); } O.position.set(l.x, l.y, l.z); O.rotation.set(t * l.s * 2 + l.t, t + l.t, 0); O.updateMatrix(); this.leaf.setMatrixAt(i, O.matrix); }); this.leaf.instanceMatrix.needsUpdate = true;
  }
  camera(dt) {
    const { t, s, cam } = this, tan = Math.tan(cam.fov * Math.PI / 360), wide = w => Math.max(w / tan / cam.aspect, 9.5), tall = cam.aspect < 1.15;
    let tx = this.pos * LINE * .55, ty = 2.15, d = wide(tall ? 5.2 : 8.2), ex = tx + Math.sin(t * .22) * .9, ey = 3.5, k = 2.2;
    if (s.ph === 'lobby') { d = wide(tall ? 5.6 : 9.2); ey = 3.1 + Math.sin(t * .3) * .3; ty = 2.5; ex = Math.sin(t * .18) * 2.6; }
    if (s.ph === 'count') { d = wide(tall ? 4.6 : 7.2); ey = 2.3; ty = 1.95; }
    if (s.ch) { const a = s.ch.atk ? 1 : -1; tx = this.pos * LINE + a * 1.9; d = wide(tall ? 4.4 : 6.6); ex = tx + a * 2.6; ey = 2.2; ty = 1.85; k = 3.2; }
    if (this.win >= 0) { const a = this.win ? 1 : -1; tx = a * (tall ? 5 : 5.6); ty = 1.75; d = wide(tall ? 4.2 : 7.6); ex = tx - a * (2.5 + Math.sin((t - this.winAt) * .35) * 1.6); ey = 2.1; k = 1.8; }
    this.look.set(damp(this.look.x, tx, k, dt), damp(this.look.y, ty, k, dt), 0); this.eye.set(damp(this.eye.x, ex, k, dt), damp(this.eye.y, ey, k, dt), damp(this.eye.z, d, k, dt));
    this.shake = Math.max(0, this.shake - dt); const q = this.shake * .35 + (s.ph === 'play' ? .012 * Math.max(s.pw[0], s.pw[1]) : 0);
    cam.position.set(this.eye.x + Math.sin(t * 61) * q, this.eye.y + Math.sin(t * 53) * q, this.eye.z); cam.lookAt(this.look);
  }
  // 느린 노트북이면 해상도를 스스로 낮춤
  pace(ms) { this.ms = lerp(this.ms, ms, .03); this.pf = (this.pf || 0) + 1; if (this.pf > 90) { if (this.ms > 26 && this.dpr > .7) { this.dpr = Math.max(.7, this.dpr * .82); this.resize(); this.pf = 0; } else if (this.ms > 34 && this.r.shadowMap.enabled && this.dpr <= .7) { this.sun.castShadow = false; this.pf = 0; } } }
}
