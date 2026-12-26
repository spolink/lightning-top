// 소리 파일 없이 브라우저가 직접 만들어 내는 효과음
export class Sound {
  constructor() { this.on = true; }
  wake() { if (!this.c) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.c = new C(); this.out = this.c.createGain(); this.out.gain.value = this.on ? .7 : 0; const k = this.c.createDynamicsCompressor(); this.out.connect(k); k.connect(this.c.destination);
      const b = this.nb = this.c.createBuffer(1, this.c.sampleRate * 2, this.c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = this.c.createBufferSource(); n.buffer = b; n.loop = true; const f = this.c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 850; f.Q.value = .6; this.cr = this.c.createGain(); this.cr.gain.value = 0; n.connect(f); f.connect(this.cr); this.cr.connect(this.out); n.start(); }
    this.c?.resume?.(); }
  mute(v) { this.on = !v; if (this.out) this.out.gain.value = v ? 0 : .7; }
  tone(f, d, { t = 0, type = 'square', g = .2, to } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + t, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + d); a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(g, T + .01); a.gain.exponentialRampToValueAtTime(.001, T + d); o.connect(a); a.connect(this.out); o.start(T); o.stop(T + d + .05); }
  noise(d, { t = 0, g = .3, f = 1800, type = 'highpass' } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + t, n = c.createBufferSource(), a = c.createGain(), q = c.createBiquadFilter(); n.buffer = this.nb; q.type = type; q.frequency.value = f; a.gain.setValueAtTime(g, T); a.gain.exponentialRampToValueAtTime(.001, T + d); n.connect(q); q.connect(a); a.connect(this.out); n.start(T, Math.random()); n.stop(T + d); }
  drum(t = 0, g = .7) { this.tone(135, .28, { t, type: 'sine', g, to: 48 }); this.noise(.05, { t, g: g * .18, f: 900, type: 'lowpass' }); }
  count(last) { this.tone(last ? 880 : 520, last ? .5 : .18, { type: 'triangle', g: .4 }); this.drum(0, .5); }
  whistle() { for (let i = 0; i < 2; i++) { this.tone(2350, i ? .55 : .16, { t: i * .2, g: .1 }); this.tone(2420, i ? .55 : .16, { t: i * .2, g: .1 }); } }
  warn() { [0, .16, .32].forEach((t, i) => this.tone(392 * 1.19 ** i, .15, { t, type: 'sawtooth', g: .16 })); }
  slam() { this.drum(0, 1); this.drum(.12, .9); this.noise(.5, { g: .3, f: 700, type: 'lowpass' }); }
  pop() { this.noise(.35, { g: .5, f: 1200 }); this.tone(300, .2, { type: 'triangle', to: 900, g: .3 }); }
  win(big) { const n = [523, 659, 784, 1047, 784, 1047, ...(big ? [1319, 1568] : [])]; n.forEach((f, i) => { this.tone(f, .32, { t: .5 + i * .13, type: 'triangle', g: .28 }); this.tone(f / 2, .3, { t: .5 + i * .13, g: .05 }); }); setTimeout(() => this.pop(), 550); }
  join() { this.tone(700, .09, { type: 'sine', g: .14, to: 1100 }); }
  // 경기 중: 북소리가 힘에 따라 빨라지고 함성이 커집니다
  update(playing, heat) { if (!this.c) return; const t = this.c.currentTime; this.cr.gain.setTargetAtTime(playing ? .03 + heat * .1 : this.cheer > t ? .16 : 0, t, .25); if (!playing) { this.nx = 0; return; } if (!this.nx) this.nx = t + .1; while (this.nx < t + .15) { const b = this.bt = (this.bt || 0) + 1, w = this.nx - t; this.drum(w, b % 2 ? .55 : .32); if (b % 4 === 0) this.noise(.06, { t: w, g: .08, f: 5000 }); this.nx += .42 - Math.min(.2, heat * .2); } }
}
