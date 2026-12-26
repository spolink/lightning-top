// 서버 없이 폰끼리 하기. 방을 만든 폰이 심판(TopRoom)을 맡고, 다른 폰은 그 폰에 직접 붙습니다.
// 폰끼리 처음 서로를 찾을 때만 무료 연결 서비스(PeerJS)를 거치고, 그 뒤에는 거치지 않습니다.
import { Peer } from '../vendor/peerjs.js?v=2607a71e'; import { TopRoom } from './room.js?v=2607a71e';
const now = () => performance.now(), idOf = c => 'lightningtop-kr-' + c, opt = () => window.__peer || {}, MAX = 12;
// ---- 심판 폰 ----
export class Referee {
  constructor(code, restore, ready, fail) { this.code = code; this.room = new TopRoom(code, now(), restore || undefined); this.ready = ready; this.fail = fail; this.conns = new Set(); this.tries = 0; this.dead = false;
    this.iv = setInterval(() => { this.room.tick(now()); for (const c of this.conns) if (now() - c.seen > 9000) this.cut(c); }, 33);
    const wake = () => { if (document.visibilityState === 'visible') this.wake(); }; document.addEventListener('visibilitychange', wake); addEventListener('online', wake); addEventListener('pageshow', wake); setInterval(() => this.wake(), 2500); addEventListener('pagehide', e => { if (!e.persisted) this.peer.destroy(); }); this.open(); }
  open() { if (this.dead) return; const p = this.peer = new Peer(idOf(this.code), opt()); p.on('open', () => { if (p !== this.peer) return; this.tries = 0; this.up = true; this.ready?.(this.code); this.ready = null; });
    p.on('connection', c => this.accept(c)); p.on('error', e => { if (p !== this.peer) return; if (e.type === 'unavailable-id' && this.ready && !this.keep) return this.stop('taken'); if (['unavailable-id', 'network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { if (this.ready && ++this.tries === 4) this.fail?.('net'); this.again(); } }); }
  // 연결 서비스와만 끊긴 것이면 하던 게임은 그대로 두고 새 사람을 받을 수 있게 다시 붙음
  again() { clearTimeout(this.rt); this.rt = setTimeout(() => { if (this.dead) return; const p = this.peer; if (p.destroyed) this.open(); else if (p.disconnected) { try { p.reconnect(); } catch { p.destroy(); this.open(); } } }, 700); }
  wake() { if (!this.dead && (this.peer.destroyed || this.peer.disconnected)) this.again(); }
  stop(why) { this.dead = true; clearInterval(this.iv); this.peer.destroy(); if (why) this.fail?.(why); }
  accept(c) { c.on('open', () => { if (this.conns.size >= MAX) { c.send({ c: 'p', m: { t: 'err', err: 'full' } }); setTimeout(() => c.close(), 500); return; } c.seen = now(); c.bud = 90; c.bt = now(); this.conns.add(c); });
    c.on('data', d => { if (!this.conns.has(c) || !d || typeof d !== 'object' || !d.m || typeof d.m !== 'object') return; const t = now(), m = d.m; c.seen = t; c.bud = Math.min(90, c.bud + (t - c.bt) / 1000 * 60); c.bt = t; if (--c.bud < 0) return;
      const out = ch => o => { if (!c.open) return; if (o.t === 's' && (c.dataChannel?.bufferedAmount || 0) > 32768) return; try { c.send({ c: ch, m: o }); } catch {} };
      if (d.c === 'w') { if (m.t === 'p') return out('w')({ t: 'q', c: m.c }); if (m.t === 'watch' && !c.w) { c.w = out('w'); this.room.addHost(c.w); } return; }
      if (d.c !== 'p') return; if (m.t === 'join') { if (c.id || typeof m.id !== 'string' || !/^[\w-]{8,40}$/.test(m.id)) return; c.id = m.id; c.p = out('p'); c.p({ t: 'room', code: this.code }); this.room.join(m.id, m, c.p); } else if (c.id) this.room.fromPlayer(c.id, m); });
    c.on('close', () => this.cut(c)); c.on('error', () => this.cut(c)); c.on('iceStateChanged', s => { if (s === 'failed') this.cut(c); }); }
  cut(c) { if (!this.conns.delete(c)) return; if (c.w) this.room.hosts.delete(c.w); if (c.id) this.room.leave(c.id, c.p); try { c.close(); } catch {} }
  // 심판 폰 자신의 화면 두 개(경기장, 조종)
  local() { const mk = () => { const l = { on() {}, onState() {}, rx: null, state: 'on', send(o) { const m = JSON.parse(JSON.stringify(o)); queueMicrotask(() => l.rx?.(m)); return true; }, poke() {}, hello: () => ({}) }; l.tx = o => { const m = JSON.parse(JSON.stringify(o)); queueMicrotask(() => l.on(m)); }; return l; };
    return { host: () => { const l = mk(); l.start = () => { l.rx = this.room.addHost(l.tx); }; return l; }, play: hello => { const l = mk(); l.start = () => { const h = hello(); l.rx = m => this.room.fromPlayer(h.id, m); this.room.join(h.id, h, l.tx); }; return l; } }; }
}
// ---- 다른 폰: 심판 폰에 붙고, 끊기면 스스로 다시 붙음 ----
export class Guest {
  constructor(code, note) { this.code = code; this.note = note; this.ch = {}; this.state = 'wait'; this.tries = 0; this.seen = now(); this.at = 0;
    setInterval(() => this.beat(), 1000); const wake = () => { if (document.visibilityState === 'visible') { this.tries = 0; this.beat(); } }; document.addEventListener('visibilitychange', wake); addEventListener('online', wake); addEventListener('pageshow', wake); this.go(); }
  set(s) { if (s === this.state) return; this.state = s; for (const l of Object.values(this.ch)) { l.state = s; l.onState(s); } }
  link(k, hello) { const l = this.ch[k] = { on() {}, onState() {}, hello, state: this.state, rtt: 0, poke: () => this.beat(), send: o => this.put(k, o) }; if (this.state === 'on') this.put(k, hello()); return l; }
  put(k, m) { if (!this.conn?.open) return false; try { this.conn.send({ c: k, m }); return true; } catch { return false; } }
  go() { clearTimeout(this.tm); this.at = now(); this.seen = now(); const P = this.peer; if (!P || P.destroyed || P.disconnected || this.fresh) { this.fresh = false; try { P?.destroy(); } catch {} const p = this.peer = new Peer(opt()); p.on('open', () => p === this.peer && this.dial()); p.on('error', e => { if (p !== this.peer) return; if (e.type !== 'peer-unavailable') this.fresh = !this.conn?.open; if (!this.conn?.open) { this.note?.(e.type === 'peer-unavailable' ? 'none' : 'net', this.tries); this.again(); } }); } else this.dial(); }
  dial() { try { this.conn?.close(); } catch {} const c = this.conn = this.peer.connect(idOf(this.code), { reliable: true, serialization: 'json' }); if (!c) return this.again(); const D = this.d = { srv: 1, ans: 0, c: {}, ice: '' }, pc = c.peerConnection; pc?.addEventListener('icecandidate', e => { const t = e.candidate?.type; if (t) D.c[t] = (D.c[t] || 0) + 1; }); pc?.addEventListener('signalingstatechange', () => { if (pc.remoteDescription) D.ans = 1; }); pc?.addEventListener('iceconnectionstatechange', () => { D.ice = pc.iceConnectionState; }); c.on('open', () => { if (c !== this.conn) return; this.tries = 0; this.seen = now(); this.set('on'); this.note?.('ok'); for (const [k, l] of Object.entries(this.ch)) this.put(k, l.hello()); });
    c.on('data', d => { if (c !== this.conn) return; this.seen = now(); const l = this.ch[d?.c]; if (!l || !d.m) return; if (d.m.t === 'q' && d.m.c) l.rtt = Math.round(now() - d.m.c); l.on(d.m); }); c.on('close', () => c === this.conn && this.again()); c.on('iceStateChanged', s => { if (s === 'failed' && c === this.conn) { this.note?.('ice', this.tries); this.again(); } }); }
  again() { if (this.tm) clearTimeout(this.tm); this.set('off'); const c = this.conn; this.conn = null; try { c?.close(); } catch {} if (++this.tries % 4 === 0) this.fresh = true; this.tm = setTimeout(() => this.go(), Math.min(1800, 300 * 1.4 ** Math.min(this.tries, 6))); this.at = Infinity; }
  // 막혔을 때 어디까지 됐는지 한 줄로
  why() { const d = this.d; if (!d) return '연결 서비스에 붙지 못함'; const n = k => d.c[k] || 0; return `방장 폰 응답 ${d.ans ? '있음' : '없음'}, 주소 ${n('host')}/${n('srflx')}/${n('relay')}, ${d.ice || '대기'}`; }
  beat() { if (this.conn?.open) { if (now() - (this.pg || 0) > 1900) { this.pg = now(); for (const [k, l] of Object.entries(this.ch)) this.put(k, { t: 'p', c: Math.round(now()), r: l.rtt }); } if (now() - this.seen > 6000) this.again(); } else if (now() - this.at > 9000) { this.note?.('ice', this.tries); this.fresh = true; this.again(); } }
}
