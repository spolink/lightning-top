// 번개 팽이 경기 규칙. 화면과 분리해 두어 나중에 실시간 서버에서도 그대로 씁니다.
export const TUNE = { R: 3.15, rad: .64, decay: .050, pump: .058, orbS: .13, orbC: .4, orbGap: 2.6, orbRipe: 1.4, zapBase: .035, zapPump: .21, revPump: .17, revS: .42, pull: 2.3, swirl: 1.05, drag: .55, steer: 5.2, dash: 6.4, dashCost: .02, dashWait: 2.0, dashHit: .5, hurt: .0034, bounce: .92, wall: 7.4, fall: .055, late: 42 };
const rnd = (a, b) => a + Math.random() * (b - a);
export class TopGame {
  constructor(list) { // list: [{name, power 0~1, bot}]
    const n = list.length; this.t = 0; this.ev = []; this.over = false; this.rank = []; this.orbs = []; this.orbT = 2; this.orbN = 0;
    this.tops = list.map((p, i) => { const a = i / n * 6.283 + .3; return { ...p, i, x: Math.cos(a) * 2.2, z: Math.sin(a) * 2.2, vx: -Math.sin(a) * 1.8, vz: Math.cos(a) * 1.8, s: .58 + .42 * Math.max(0, Math.min(1, p.power)), s0: 0, sx: 0, sz: 0, c: .3, pump: 0, rev: 0, lives: 1, boost: 0, on: true, out: '', hits: 0, ai: rnd(0, 1), mood: rnd(0, 1) }; });
    for (const p of this.tops) p.s0 = p.s;
  }
  alive() { return this.tops.filter(p => p.on); }
  steer(i, x, z) { const p = this.tops[i]; if (!p) return; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } p.sx = x; p.sz = z; }
  dash(i) { const p = this.tops[i]; if (!p?.on || p.c < 1 || this.over) return false;
    let dx = p.sx, dz = p.sz; if (Math.hypot(dx, dz) < .25) { const q = this.near(p); if (!q) return false; dx = q.x - p.x; dz = q.z - p.z; }
    const l = Math.hypot(dx, dz) || 1; p.vx = p.vx * .3 + dx / l * TUNE.dash; p.vz = p.vz * .3 + dz / l * TUNE.dash; p.c = 0; p.boost = TUNE.dashHit; p.s = Math.max(.07, p.s - TUNE.dashCost); this.ev.push({ e: 'dash', i }); return true; }
  // 경기 중 돌리기: 0(쉼) ~ 1(힘껏)
  pump(i, v) { const p = this.tops[i]; if (p) p.pump = Math.max(0, Math.min(1, v || 0)); }
  near(p) { let b = null, d = 99; for (const q of this.tops) if (q !== p && q.on) { const k = Math.hypot(q.x - p.x, q.z - p.z); if (k < d) { d = k; b = q; } } return b; }
  bot(p, dt) { p.ai -= dt; if (p.ai > 0) return; p.ai = rnd(.18, .45); p.pump = Math.max(.15, Math.min(1, .5 + .28 * Math.sin(this.t * .6 + p.mood * 9) + rnd(-.12, .12))); const q = this.near(p); if (!q) return; let dx = q.x - p.x, dz = q.z - p.z; const d = Math.hypot(dx, dz), r = Math.hypot(p.x, p.z), brave = p.s > q.s - .12 + p.mood * .15 || Math.sin(this.t * .9 + p.mood * 6) > .1 || this.alive().length < 3; if (!brave) { dx = -dx; dz = -dz; } if (r > 2.3) { dx = -p.x; dz = -p.z; } p.sx = dx / d * rnd(.5, 1); p.sz = dz / d * rnd(.5, 1); const orb = this.orbs.map(o => ({ o, d: Math.hypot(o.x - p.x, o.z - p.z) })).sort((a, b) => a.d - b.d)[0]; if (orb && orb.d < 2.4 && p.mood < .8 && r < 2.6) { p.sx = (orb.o.x - p.x) / orb.d; p.sz = (orb.o.z - p.z) / orb.d; } const l = Math.hypot(p.sx, p.sz); if (l > 1) { p.sx /= l; p.sz /= l; } if (brave && d < 2.4 && p.c >= 1 && Math.random() < .3) this.dash(p.i); }
  kill(p, why) { p.on = false; p.out = why; p.outAt = this.t; p.rev = 0; p.c = 0; this.rank.unshift(p.i); this.ev.push({ e: 'out', i: p.i, why }); const a = this.alive(); if (a.length <= 1 && !this.over) { this.over = true; if (a[0]) this.rank.unshift(a[0].i); this.ev.push({ e: 'end', i: a[0]?.i ?? p.i }); } }
  tick(dt) {
    this.t += dt;
    // 힘 구슬: 먼저 닿은 팽이가 힘과 번개를 얻음 → 방향 담당이 할 일
    if (!this.over && (this.orbT -= dt) <= 0 && this.orbs.length < 2) { this.orbT = TUNE.orbGap; let x, z, k = 0; do { const a = rnd(0, 6.283), q = rnd(.5, 2.35); x = Math.cos(a) * q; z = Math.sin(a) * q; } while (k++ < 8 && this.tops.some(p => p.on && Math.hypot(p.x - x, p.z - z) < 1.15)); this.orbs.push({ id: ++this.orbN, x, z, a: 0 }); }
    for (const o of this.orbs) o.a = Math.min(1, o.a + dt / TUNE.orbRipe); // 다 자란 뒤에만 먹을 수 있음
    for (const o of this.orbs) for (const p of this.tops) if (!o.got && o.a >= 1 && p.on && Math.hypot(p.x - o.x, p.z - o.z) < TUNE.rad + .2) { o.got = 1; p.s = Math.min(1, p.s + TUNE.orbS); p.c = Math.min(1, p.c + TUNE.orbC); this.ev.push({ e: 'orb', i: p.i, x: o.x, z: o.z }); }
    if (this.orbs.some(o => o.got)) this.orbs = this.orbs.filter(o => !o.got);
    const late = Math.max(0, this.t - TUNE.late), U = TUNE;
    // 마지막 둘은 서로 끌려가 정면 승부가 나게 함
    const L2 = this.alive(); if (L2.length === 2) { const [a, b] = L2, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, k = 3.4 * dt / d, tx = -dz / d, tz = dx / d, vt = ((b.vx - a.vx) * tx + (b.vz - a.vz) * tz) * Math.min(1, dt * 1.6); a.vx += vt * tx; a.vz += vt * tz; b.vx -= vt * tx; b.vz -= vt * tz; a.vx += dx * k; a.vz += dz * k; b.vx -= dx * k; b.vz -= dz * k; }
    for (const p of this.tops) {
      // 쓰러져도 한 번은 되살아날 수 있음: 모둠이 힘껏 돌려 부활 게이지를 채우면 됨
      if (!p.on && p.lives > 0 && !this.over && this.t < U.late) { if (p.bot) p.pump = .55; if (this.t - p.outAt > 1.2) p.rev += p.pump * U.revPump * dt; if (p.rev >= 1) { p.on = true; p.lives--; p.out = ''; p.s = U.revS; p.c = .5; p.rev = 0; p.x *= .25; p.z *= .25; p.vx = p.vz = 0; this.rank = this.rank.filter(i => i !== p.i); this.ev.push({ e: 'back', i: p.i }); } }
      if (!p.on) { p.x += p.vx * dt; p.z += p.vz * dt; const f = Math.exp(-2.4 * dt); p.vx *= f; p.vz *= f; const r = Math.hypot(p.x, p.z) || 1e-3, go = this.t - p.outAt > .7 && r < TUNE.R + 1.05 ? 2.6 : 0; if (go) { p.vx += (p.x / r * go - p.vx) * Math.min(1, dt * 6); p.vz += (p.z / r * go - p.vz) * Math.min(1, dt * 6); } continue; }
      if (p.bot && !this.over) this.bot(p, dt);
      p.c = Math.min(1, p.c + (U.zapBase + U.zapPump * p.pump) * dt); p.boost = Math.max(0, p.boost - dt);
      const r = Math.hypot(p.x, p.z) || 1e-4, g = U.pull * (.35 + r / U.R) + late * .12;
      p.vx += (-p.x / r * g - p.z / r * U.swirl * p.s * (L2.length > 2) + p.sx * U.steer) * dt; p.vz += (-p.z / r * g + p.x / r * U.swirl * p.s * (L2.length > 2) + p.sz * U.steer) * dt;
      const f = Math.exp(-(U.drag + (L2.length === 2 ? .35 : 0)) * dt); p.vx *= f; p.vz *= f; p.x += p.vx * dt; p.z += p.vz * dt;
      if (!this.over) p.s = Math.min(1, p.s + (U.pump * Math.pow(p.pump, .6) * (1.3 - .8 * p.s) - U.decay - late * .008) * dt);
      const r2 = Math.hypot(p.x, p.z), L = U.R - U.rad * .55; if (r2 > L) { const nx = p.x / r2, nz = p.z / r2, vn = p.vx * nx + p.vz * nz; if (vn > U.wall) { this.kill(p, '장외'); continue; } if (vn > 0) { p.vx -= 1.75 * vn * nx; p.vz -= 1.75 * vn * nz; if (vn > 1.5) { p.s -= .004 * vn; this.ev.push({ e: 'wall', x: p.x, z: p.z, v: vn }); } } p.x = nx * L; p.z = nz * L; }
      if (p.s <= U.fall && !this.over) this.kill(p, '멈춤');
    }
    const T = this.tops; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j]; if (!a.on || !b.on) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-4; if (d >= U.rad * 2) continue;
      const nx = dx / d, nz = dz / d, pen = (U.rad * 2 - d) / 2; a.x -= nx * pen; a.z -= nz * pen; b.x += nx * pen; b.z += nz * pen; const vr = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (vr <= 0) continue;
      const J = vr * (1 + U.bounce) / 2 + .5 * (a.s + b.s), ka = 2 * b.s / (a.s + b.s), kb = 2 - ka; const am = a.boost > 0 ? .45 : 1, bm = b.boost > 0 ? .45 : 1; // 도는 힘이 센 쪽이 덜 밀림
      a.vx -= J * nx * ka * am; a.vz -= J * nz * ka * am; b.vx += J * nx * kb * bm; b.vz += J * nz * kb * bm; const sp = (a.s + b.s) * .55; a.vx += nz * sp; a.vz -= nx * sp; b.vx -= nz * sp; b.vz += nx * sp;
      const hurt = Math.min(7, J) * U.hurt; if (!this.over) { a.s -= hurt * (b.boost > 0 ? 3.4 : 1) * (a.boost > 0 ? .25 : 1); b.s -= hurt * (a.boost > 0 ? 3.4 : 1) * (b.boost > 0 ? .25 : 1); for (const [p, q] of [[a, b], [b, a]]) if (p.boost > 0 && q.boost <= 0) { p.s = Math.min(1, p.s + .05); p.boost = 0; this.ev.push({ e: 'zap', i: p.i, to: q.i, x: q.x, z: q.z }); } } a.hits++; b.hits++;
      this.ev.push({ e: 'hit', x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, v: J, a: i, b: j }); }
  }
}
