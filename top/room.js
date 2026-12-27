// 번개 팽이 방. 기록과 팽이는 '모둠'에 저장합니다. 태블릿은 모둠을 조종하는 리모컨일 뿐이라
// 끊기거나 다른 태블릿으로 바꿔도 모둠의 기록과 팽이는 그대로 남습니다.
import { TopGame } from './rules.js?v=ff0e12df';
export const MAX_G = 24, CUP = 7, // 7모둠부터는 5모둠씩 예선을 하는 대회 방식
   TRIES = 3, MINSEC = 1, MAXSEC = 180;
const PTS = [3, 2, 1], num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, r3 = v => Math.round(v * 1000) / 1000;
const newGroup = i => ({ name: `${i + 1}모둠`, recs: [], ep: 1, pts: 0, bot: false, spin: 0, real: 0, bet: -1, taps: 0, fan: 0 });
export class TopRoom {
  constructor(code, now, restore) {
    this.code = code; this.now = now; this.usedAt = now; this.hosts = new Set(); this.links = new Map(); this.match = { players: new Map() };
    this.cfg = { groups: 6, base: 0 }; this.g = Array.from({ length: MAX_G }, (_, i) => newGroup(i)); this.ph = 'lobby'; this.round = 1; this.rev = 1; this.sent = 0; this.seq = 0; this.last = null; this.lastEv = []; this.mid = 0; this.cs = 0; this.cup = this.noCup();
    if (restore && typeof restore === 'object') this.restore(restore);
  }
  // ---- 대회: 온 모둠을 번호 순서대로 5모둠씩 나눠 예선 → 1등끼리 결승 ----
  noCup() { return { on: false, heats: [], win: [], k: 0, fin: null, champ: null, res: null }; }
  get big() { return this.cfg.groups >= CUP; }
  split(L) { if (L.length <= 5) return []; const H = Math.max(2, Math.ceil(L.length / 5)), out = []; let a = 0; for (let h = 0; h < H; h++) { const n = Math.floor(L.length / H) + (h < L.length % H ? 1 : 0); out.push(L.slice(a, a + n)); a += n; } return out; }
  adv() { return this.cup.heats.length <= 3 ? 2 : 1; }          // 예선이 2~3개뿐이면 2등까지 결승
  isFin() { return this.cup.k >= this.cup.heats.length; }
  heats() { return this.cup.on ? this.cup.heats : this.split(Array.from({ length: this.cfg.groups }, (_, i) => i)); }
  mates(i) { if (!this.big) return Array.from({ length: this.cfg.groups }, (_, k) => k); if (this.cup.on && this.isFin() && this.cup.fin?.includes(i)) return this.cup.fin; return this.heats().find(h => h.includes(i)) || [i]; }
  color(i) { return this.big ? Math.max(0, this.mates(i).indexOf(i)) % 6 : i % 6; }
  openCup() { const L = this.playing(); if (L.length < 2) return 'few'; this.cup = this.noCup(); this.cup.on = true; this.cup.heats = this.split(L); if (!this.cup.heats.length) this.cup.fin = L; for (const G of this.g) G.fan = 0; this.toPick(); }
  toPick() { const c = this.cup; this.ph = 'pick'; this.game = null; this.endAt = 0; this.mid++; this.cs = 0; c.res = null; this.map = this.isFin() ? c.fin : c.heats[c.k]; for (const G of this.g) { G.bet = -1; G.taps = 0; G.real = 0; } this.waiting().forEach(i => { if (this.g[i].bot) this.g[i].bet = this.map[Math.random() * this.map.length | 0]; }); }
  waiting() { return this.big && this.cup.on ? this.playing().filter(i => !this.map.includes(i)) : []; }
  // 늦게 온 모둠은 아직 안 한 예선 가운데 가장 적은 곳에 넣음
  late(i) { const c = this.cup; if (!this.big || !c.on || this.isFin() || c.heats.some(h => h.includes(i))) return; const from = c.k + (this.ph === 'pick' ? 0 : 1), h = c.heats.slice(from).filter(h => h.length < 6).sort((a, b) => a.length - b.length)[0]; if (h) { h.push(i); this.g[i].bet = -1; for (const G of this.g) if (G.bet === i) G.bet = -1; } }
  endCup(rank) { const c = this.cup, ok = this.waiting().filter(i => this.g[i].bet === rank[0]), avg = i => this.g[i].taps / Math.max(1, this.tabs(i)); this.keep = this.g.map(G => G.fan); for (const i of ok) this.g[i].fan += 3; const king = this.waiting().sort((a, b) => avg(b) - avg(a))[0]; const kg = king !== undefined && avg(king) >= 1 ? king : -1; if (kg >= 0) this.g[kg].fan += 1; c.res = { ok, king: kg };
    if (this.isFin()) c.champ = rank; else { c.win[c.k] = rank.slice(0, this.adv()); if (c.k === c.heats.length - 1) c.fin = c.win.flat(); } }
  reCup(q) { const okL = L => Array.isArray(L) && L.every(i => Number.isInteger(i) && i >= 0 && i < this.cfg.groups) && new Set(L).size === L.length; if (!this.big || !q?.on || q.champ || !Array.isArray(q.heats) || q.heats.length > 6 || !q.heats.every(h => okL(h) && h.length >= 2 && h.length <= 6) || !okL(q.heats.flat()) || !Array.isArray(q.win) || !Number.isInteger(q.k) || q.k < 0 || q.k > q.heats.length) return;
    const c = this.cup = this.noCup(); c.heats = q.heats; c.win = q.win.slice(0, q.k + 1); if (c.win.some((w, h) => !okL(w) || !c.heats[h] || !w.every(i => c.heats[h].includes(i)))) { this.cup = this.noCup(); return; } c.k = Math.min(c.win.length, c.heats.length); if (this.isFin()) { c.fin = c.heats.length ? c.win.flat() : okL(q.fin) ? q.fin : null; if (!c.fin || c.fin.length < 2) { this.cup = this.noCup(); return; } } c.on = true; this.toPick(); }
  restore(k) { this.config(k.cfg); if (Number.isInteger(k.round) && k.round > 0 && k.round < 100) this.round = k.round;
    if (Array.isArray(k.g)) k.g.slice(0, MAX_G).forEach((q, i) => { if (!q) return; const G = this.g[i]; this.rename(i, q.name); if (Number.isInteger(q.pts) && q.pts >= 0 && q.pts < 1000) G.pts = q.pts; if (Number.isInteger(q.ep) && q.ep > 0) G.ep = q.ep; if (Array.isArray(q.recs)) for (const r of q.recs) this.record(i, r?.id, r?.sec); if (Number.isInteger(q.fan) && q.fan >= 0 && q.fan < 200) G.fan = q.fan; }); this.reCup(k.cup); }
  rename(i, s) { if (typeof s === 'string' && s.trim()) this.g[i].name = s.trim().slice(0, 8); }
  config(c) { if (!c || typeof c !== 'object') return; if (!this.cup.on && Number.isInteger(c.groups) && c.groups >= 2 && c.groups <= MAX_G) this.cfg.groups = c.groups; if ([0, 10, 20, 40, 60].includes(c.base)) this.cfg.base = c.base; if (Array.isArray(c.names)) c.names.slice(0, MAX_G).forEach((s, i) => this.rename(i, s)); this.rev++; }
  // ---- 기록: 같은 기록이 두 번 와도 한 번만 셈 ----
  record(i, id, sec, ep) { const G = this.g[i]; if (!G || (ep !== undefined && ep !== G.ep) || typeof id !== 'string' || !/^[\w-]{4,24}$/.test(id) || !num(sec, MINSEC, MAXSEC) || G.recs.length >= TRIES || G.recs.some(r => r.id === id)) return false; if (G.bot) { G.bot = false; G.recs = []; } G.recs.push({ id, sec: Math.round(sec * 10) / 10 }); this.rev++; return true; }
  best(i) { return this.g[i].recs.reduce((m, r) => Math.max(m, r.sec), 0); }
  power(i) { const base = this.cfg.base || Math.max(1, ...this.mates(i).map(k => this.best(k))); return Math.min(1, this.best(i) / base); }
  tabs(i, on = true) { let n = 0; for (const p of this.match.players.values()) if (p.g === i && (!on || p.on)) n++; return n; }
  playing() { return this.g.map((G, i) => i).filter(i => i < this.cfg.groups && (this.g[i].bot || this.g[i].recs.length || this.tabs(i))); }
  // ---- 진행자 ----
  addHost(send, extra = {}) { this.hosts.add(send); send({ t: 'hosted', code: this.code, ...extra }); send(this.info()); if (this.ph !== 'lobby') send(this.field()); return m => this.fromHost(m, send); }
  fromHost(m, send) { let err;
    if (m.t === 'start') err = this.big && this.ph === 'lobby' ? this.openCup() : this.start(); else if (m.t === 'stop') { if (this.ph === 'count' || this.ph === 'play') { if (this.big) this.toPick(); else { this.ph = 'lobby'; this.game = null; } } }
    else if (m.t === 'retry') { if (this.ph === 'done' && this.big) { this.g.forEach((G, i) => G.fan = this.keep[i]); const c = this.cup; c.champ = null; c.win.length = Math.min(c.win.length, c.k); if (!this.isFin()) c.fin = null; this.toPick(); } }
    else if (m.t === 'again' && this.big && this.cup.on && !this.cup.champ) { if (this.ph === 'done') { this.cup.k++; this.round++; this.toPick(); } }
    else if (m.t === 'again') { if (this.ph === 'done') { this.ph = 'lobby'; this.game = null; this.round++; this.cup = this.noCup(); if (m.fresh) for (const G of this.g) { G.ep++; G.recs = []; if (G.bot) this.botRec(G); } } }
    else if (m.t === 'cfg') { if (this.ph === 'lobby' || this.ph === 'done') this.config(m.cfg); }
    else if (m.t === 'redo') { if (this.ph === 'lobby' && this.g[m.i]) { const G = this.g[m.i]; G.ep++; G.recs = []; G.bot = false; } }
    else if (m.t === 'bots') { if (this.ph === 'lobby') for (let i = 0; i < this.cfg.groups; i++) { const G = this.g[i]; if (m.on && !this.tabs(i, false) && !G.recs.length) { G.bot = true; this.botRec(G); } else if (!m.on && G.bot) { G.bot = false; G.recs = []; } } }
    else if (m.t === 'reset') { this.ph = 'lobby'; this.game = null; this.round = 1; this.cup = this.noCup(); for (const G of this.g) { G.fan = 0; G.ep++; G.recs = []; G.pts = 0; G.bot = false; } }
    this.rev++; if (err) send({ t: 'err', err }); this.flush(); }
  botRec(G) { G.recs = Array.from({ length: TRIES }, (_, k) => ({ id: 'bot-' + k, sec: Math.round((6 + Math.random() * 12) * 10) / 10 })); }
  start() { if (this.ph !== (this.big ? 'pick' : 'lobby')) return 'busy'; const list = this.big ? this.map : this.playing(); if (list.length < 2) return 'few';
    this.map = list; this.game = new TopGame(list.map(i => ({ name: this.g[i].name, power: this.power(i), bot: this.g[i].bot }))); this.ph = 'count'; this.cnt = 3.4; for (const G of this.g) G.real = 0; this.slow = 0; this.acc = 0; this.last = null; }
  // ---- 태블릿 ----
  join(id, m, send) { let p = this.match.players.get(id); if (!p) this.match.players.set(id, p = { id, g: null, sx: 0, sz: 0, rtt: 0, seq: ++this.seq, pv: 0, pt: 0, role: '' }); if (p.g === null && Number.isInteger(m.g) && m.g >= 0 && m.g < this.cfg.groups) p.g = m.g;
    p.on = true; p.at = this.now; this.links.set(id, send); if (Array.isArray(m.recs) && p.g !== null) for (const r of m.recs.slice(0, TRIES)) this.record(p.g, r?.id, r?.sec, r?.ep); if (p.g !== null) this.late(p.g); this.rev++; this.me(p); send(this.info()); if (this.game) send(this.pulse()); return p; }
  me(p) { this.links.get(p.id)?.({ t: 'me', g: p.g, role: p.role, n: p.g === null ? 0 : this.tabs(p.g) }); }
  // 역할 나누기: 1대면 혼자 다, 2대면 방향+번개 / 돌리기, 3대부터 방향 / 번개 / 나머지 모두 돌리기. 판마다 돌아가며 바뀜
  deal() { for (let i = 0; i < MAX_G; i++) { const L = [...this.match.players.values()].filter(p => p.on && p.g === i).sort((a, b) => a.seq - b.seq), n = L.length; L.forEach((p, k) => { const r = (k + this.round - 1) % n, role = n === 1 ? 'dzs' : n === 2 ? ['dz', 's'][r] : r === 0 ? 'd' : r === 1 ? 'z' : 's'; if (p.role !== role || p.n !== n) { p.role = role; p.n = n; p.sx = p.sz = 0; p.pv = 0; this.me(p); } }); } }
  leave(id, send) { if (this.links.get(id) !== send) return; this.links.delete(id); const p = this.match.players.get(id); if (p) { p.on = false; p.at = this.now; p.sx = p.sz = 0; } this.rev++; }
  fromPlayer(id, m) { const p = this.match.players.get(id); if (!p) return;
    if (m.t === 'p') { if (num(m.r, 0, 9999)) p.rtt = m.r; this.links.get(id)?.({ t: 'q', c: m.c }); }
    else if (m.t === 'group') { if (this.ph === 'lobby' || p.g === null) { p.g = Number.isInteger(m.g) && m.g >= 0 && m.g < this.cfg.groups ? m.g : null; if (p.g !== null && this.g[p.g].bot && this.ph === 'lobby') { this.g[p.g].bot = false; this.g[p.g].recs = []; } if (p.g !== null) this.late(p.g); this.rev++; this.me(p); } }
    else if (m.t === 'bet') { if (this.big && (this.ph === 'pick' || this.ph === 'count') && p.g !== null && !this.map.includes(p.g) && this.map.includes(m.i)) { this.g[p.g].bet = m.i; this.rev++; } }
    else if (m.t === 'cheer') { if (p.g !== null) this.cheer(p, m); }
    else if (p.g === null) return;
    else if (m.t === 'rec') { if (!((this.ph === 'count' || this.ph === 'play') && this.map.includes(p.g))) this.record(p.g, m.id, m.sec, m.ep); this.g[p.g].spin = 0; this.rev++; }
    else if (m.t === 'spin') { this.g[p.g].spin = m.on && num(m.e ?? 0, 0, MAXSEC) ? this.now - (m.e ?? 0) * 1000 : 0; this.rev++; }
    else if (m.t === 'st' && num(m.x, -1.01, 1.01) && num(m.y, -1.01, 1.01)) { if (p.role.includes('d')) { p.sx = m.x; p.sz = m.y; } }
    else if (m.t === 'pump' && num(m.v, 0, 1)) { p.pv = m.v; p.pt = this.now; }
    else if (m.t === 'real') { const G = this.g[p.g]; G.real = m.on && G.recs.length ? this.now : 0; }
    else if (m.t === 'd' && this.ph === 'play' && p.role.includes('z') && this.map.includes(p.g)) { this.steer(); this.game.dash(this.map.indexOf(p.g)); } }
  // 응원: 누른 횟수의 '합계'를 받아서, 끊겼다 돌아와도 빠지거나 두 번 세지 않음. 한 사람당 1초에 12번까지만 셈
  cheer(p, m) { if (this.ph !== 'play' || !this.big || m.m !== this.mid || !num(m.n, 0, 5000) || this.map.includes(p.g)) return; if (p.cm !== this.mid) { p.cm = this.mid; p.cn = 0; p.cb = this.t0; } if (m.n <= p.cn) return; const d = Math.min(m.n - p.cn, Math.floor((this.now - p.cb) / 1000 * 12) + 3 - p.cn); p.cn = m.n; if (d > 0) this.shout(p.g, d); }
  shout(i, d) { const G = this.g[i]; G.taps += d; this.cs += d; if (this.now - (this.tC || 0) > 260 && G.bet >= 0) { this.tC = this.now; for (const h of this.hosts) h({ t: 'fan', i, to: G.bet }); } }
  // 한 모둠에 태블릿이 여러 대면 방향을 합치고, 한 대도 없으면 가운데로 피하며 버팀
  steer() { this.map.forEach((gi, k) => { if (this.g[gi].bot) return; let x = 0, z = 0, n = 0, pv = 0, pn = 0; const t = this.game.tops[k], G = this.g[gi]; for (const p of this.match.players.values()) if (p.g === gi && p.on) { x += p.sx; z += p.sz; n++; if (!t.on || p.role.includes('s')) { pn++; if (this.now - p.pt < 700) pv += p.pv; } }
      // 돌리기 힘은 돌리는 사람들의 '평균'이라 모둠 인원이 달라도 공평함
      let v = pn ? pv / pn : 0; if (G.real) { if ((this.now - G.real) / 1000 > this.best(gi) * 1.1 + 1) G.real = 0; else v = Math.max(v, .8); }
      if (!n) { x = -t.x * .35; z = -t.z * .35; v = .45; } this.game.steer(k, x, z); this.game.pump(k, v); }); }
  tick(now) { const dt = Math.min(.25, (now - this.now) / 1000); this.now = now; if (this.links.size || this.hosts.size) this.usedAt = now;
    for (const [id, p] of this.match.players) if (!p.on && now - p.at > 1800e3) { this.match.players.delete(id); this.rev++; }
    if (this.ph === 'count') { this.cnt -= dt; if (this.cnt <= 0) { this.ph = 'play'; this.t0 = now; this.rev++; this.push([{ e: 'go' }]); } }
    if (this.ph === 'play' && this.big) { const W = this.waiting(); for (const i of W) if (this.g[i].bot && Math.random() < dt * 3) this.shout(i, 1); const n = W.reduce((a, i) => a + (this.g[i].bot ? .5 : this.tabs(i)), 0); this.cs *= Math.exp(-dt * 1.2); this.lv = n ? Math.min(1, this.cs * 1.2 / (n * 5)) : 0; }
    if (this.game && (this.ph === 'play' || this.ph === 'done')) { this.steer(); this.slow = Math.max(0, this.slow - dt); this.acc += dt * (this.slow > 0 ? .3 : 1); while (this.acc >= 1 / 120) { this.acc -= 1 / 120; this.game.tick(1 / 120); }
      const ev = this.game.ev.splice(0).map(e => ({ ...e, ...(e.i !== undefined && { i: this.map[e.i] }), ...(e.to !== undefined && { to: this.map[e.to] }), ...(e.a !== undefined && { a: this.map[e.a], b: this.map[e.b] }), ...(e.x !== undefined && { x: r3(e.x), z: r3(e.z) }), ...(e.v !== undefined && { v: r3(e.v) }) }));
      if (ev.length) { this.push(ev); if (ev.some(e => e.e === 'end')) { this.slow = 1.3; this.endAt = now + 2300; } }
      if (this.endAt && now >= this.endAt && this.ph === 'play') { this.endAt = 0; const rank = this.game.rank.map(k => this.map[k]); this.last = rank; if (this.big) this.endCup(rank); else rank.forEach((gi, k) => { this.g[gi].pts += PTS[k] || 0; }); this.ph = 'done'; this.rev++; } }
    if (now - (this.tFl || 0) >= 90) { this.tFl = now; this.flush(); }
    if (this.ph !== 'lobby' && this.ph !== 'pick' && now - (this.tF || 0) >= 45) { this.tF = now; const f = this.field(); for (const h of this.hosts) h(f); }
    if (this.game && now - (this.tP || 0) >= 160) { this.tP = now; const s = this.pulse(); for (const l of this.links.values()) l(s); }
    if (now - (this.tI || 0) >= 1000) { this.tI = now; const c = this.crew(); for (const h of this.hosts) h(c); } }
  push(ev) { for (const h of this.hosts) h({ t: 'ev', ev }); for (const e of ev) if (e.e === 'zap' || e.e === 'out' || e.e === 'back' || e.e === 'orb' || e.e === 'end' || e.e === 'go') { const o = { t: 'hey', ...e }; for (const [id, l] of this.links) { const p = this.match.players.get(id); if (e.e === 'go' || e.e === 'end' || p?.g === e.i || p?.g === e.to || (e.e === 'out' || e.e === 'back') && p && p.g !== null && this.g[p.g].bet === e.i) l(o); } } }
  flush() { if (this.rev === this.sent) return; this.sent = this.rev; this.deal(); const i = this.info(); for (const h of this.hosts) h(i); for (const l of this.links.values()) l(i); }
  info() { const c = this.cup; return { t: 'info', ph: this.ph, round: this.round, cfg: this.cfg, play: this.map || [], rank: this.last, cup: this.big ? { ...c, heats: this.heats(), last: this.isFin(), mid: this.mid, wait: c.on ? this.waiting() : [] } : null, g: this.g.slice(0, this.cfg.groups).map((G, i) => ({ name: G.name, c: this.color(i), bet: G.bet, fan: G.fan, taps: G.taps, ep: G.ep, recs: G.recs, best: this.best(i), power: r3(this.power(i)), pts: G.pts, bot: G.bot, on: this.tabs(i), all: this.tabs(i, false), spin: G.spin ? r3((this.now - G.spin) / 1000) : -1 })) }; }
  field() { return { t: 's', at: Math.round(this.now), ph: this.ph, lv: r3(this.lv || 0), left: r3(this.cnt || 0), p: this.game ? this.game.tops.map((q, k) => [this.map[k], r3(q.x), r3(q.z), r3(q.s), q.on ? 1 : 0, q.boost > 0 ? 1 : 0, q.out === '장외' ? 1 : 0, r3(q.c), r3(q.rev), q.lives]) : [], o: this.game ? this.game.orbs.map(o => [o.id, r3(o.x), r3(o.z), r3(o.a)]) : [] }; }
  pulse() { return { t: 's', ph: this.ph, left: r3(this.cnt || 0), p: this.game.tops.map((q, k) => [this.map[k], r3(q.s), q.on ? 1 : 0, r3(q.c), r3(q.rev), q.lives, this.g[this.map[k]].real ? 1 : 0]) }; }
  crew() { const P = [...this.match.players.values()], on = P.filter(p => p.on), r = on.map(p => p.rtt).filter(Boolean).sort((a, b) => a - b); const gone = P.filter(p => !p.on && p.g !== null && !this.tabs(p.g)).length; return { t: 'crew', all: on.length + gone, on: on.length, mid: r.length ? r[r.length >> 1] : 0, max: r.at(-1) || 0 }; }
}
