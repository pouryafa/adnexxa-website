// The 3D layer: an eye that projects light, and a letter A that falls from section to section.
// Two stacked canvases: WebGL draws the light, 2D draws the shapes. No libraries.
(() => {
'use strict';
const CL = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const EZ = (v) => { v = CL(v); return v * v * (3 - 2 * v); };
const MIX = (a, b, t) => a + (b - a) * t;
const A_SHAPE = [[-0.16, -0.21], [0.23, 0], [-0.16, 0.21], [-0.16, 0.08], [-0.04, 0], [-0.16, -0.08]];
const CREAM = '#FFF1E8', DARK = '#08070A';
const WORDS = [null, ['', 'dnexxa'], ['ChatGPT ', 'ds'], ['Google ', 'ds']];
// colors of the light from dark to bright, then the sides of the solid letters
const THEME = { ramp: [[.27, .10, .02], [1, .50, .07], [1, .75, .40], [1, .95, .86]], side: '#7A3B08', aSide: '#C8640A', lit: '#8E480E', a: '#E86A00' };
const TURN = [0, 270, 630, 990, 1080, 1440];
class Projector {
  // glEl: canvas for the light. inkEl: canvas for the eye, the A and the headlines.
  // store: shared with main.js. read() gives scroll and element positions, light() reveals the copy.
  constructor(glEl, inkEl, store) {
    this.glEl = glEl; this.inkEl = inkEl; this.store = store;
    this.t = 0; this.ss = 0; this.gx = 0; this.gy = 0; this.born = 0; this.wink = 0; this.size = {}; this.vv = [0, 0, 0, 0]; this.dt = 0;
    this.mask = document.createElement('canvas'); this.mc = this.mask.getContext('2d'); this.ink = inkEl.getContext('2d'); this.setup();
    this.mq = matchMedia('(prefers-reduced-motion: reduce)');
    const snap = () => { this.ss = store.read().s; this.draw(); };
    new ResizeObserver(() => { this.size = {}; this.draw(); }).observe(inkEl);
    // a phone can drop the graphics context in the background: rebuild it on return
    glEl.addEventListener('webglcontextlost', (e) => e.preventDefault());
    glEl.addEventListener('webglcontextrestored', () => { this.gl = null; this.setup(); this.draw(); });
    if (document.fonts) document.fonts.load('800 expanded 100px Archivo', 'Adnexx ChatGPTogles').catch(() => {}).then(() => { this.size = {}; snap(); });
    snap(); this.play();
  }
  setup() {
    const g = this.glEl.getContext('webgl', { alpha: false, antialias: false }); if (!g) return;
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, P = g.createProgram();
    g.attachShader(P, sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
    g.attachShader(P, sh(g.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D m;uniform vec2 L;uniform float E,A;uniform vec2 Q,O;uniform vec3 F;uniform vec4 B;uniform vec3 R[4];uniform float D;
vec3 ramp(float x){vec3 c=mix(vec3(.031,.027,.039),R[0],smoothstep(0.,.30,x));c=mix(c,R[1],smoothstep(.16,.66,x));c=mix(c,R[2],smoothstep(.58,.90,x));return mix(c,R[3],smoothstep(.84,1.,x));}
void main(){float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 d=(v-L)/110.*.985;vec2 c=v-d*r;float a=0.,w=1.;
for(int i=0;i<110;i++){a+=texture2D(m,c).r*w;w*=.9846;c-=d;}
a/=53.1;float s=1.-exp(-a*E);s=max(s,texture2D(m,v).r*.93);
if(F.y+F.z>0.){vec2 p=vec2(v.x*A,v.y),q=vec2(Q.x*A,Q.y),o=vec2(O.x*A,O.y),x=o-q;float n=length(x);x/=n;float l=dot(p-q,x),e=abs(dot(p-q,vec2(-x.y,x.x))),w=mix(.015,F.x,clamp(l/n,0.,1.));
s+=F.y*(1.-smoothstep(.35,1.,e/w))*step(0.,l)*(1.-smoothstep(n*.55,n+F.x*.3,l));float g=length(p-o)/F.x;s+=F.z*(1.-smoothstep(.74,1.03,g))*(1.15-.4*g)+F.z*.25*(1.-smoothstep(.8,1.7,g));}{float gd=length((v-B.xy)*vec2(A,1.))*max(1.,.9/A);s+=B.z*(.62*exp(-gd*gd*26.)+.30*exp(-gd*3.6))*(1.-clamp(s,0.,1.)*.6);}s=s/pow(1.+pow(s/B.w,4.),.25);s+=(r-.5)*.008;
s=clamp(s,0.,1.);gl_FragColor=vec4(mix(ramp(s),mix(vec3(1.,.945,.91),R[1],s*.9),D),1.);}`));
    g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return; g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const a = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach((q) => g.texParameteri(g.TEXTURE_2D, q[0], q[1]));
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); this.U = { L: g.getUniformLocation(P, 'L'), E: g.getUniformLocation(P, 'E'), A: g.getUniformLocation(P, 'A'), Q: g.getUniformLocation(P, 'Q'), O: g.getUniformLocation(P, 'O'), F: g.getUniformLocation(P, 'F'), B: g.getUniformLocation(P, 'B'), R: g.getUniformLocation(P, 'R'), D: g.getUniformLocation(P, 'D') }; this.gl = g;
  }
  play() {
    let last = 0;
    const frame = (now) => {
      const dt = last ? Math.min(50, now - last) / 1000 : 0, calm = this.mq.matches, st = this.store; last = now;
      if (calm) this.born = 9; else { this.t += dt; this.born += dt; }
      if (st.wink) { this.wink = calm ? 0 : 0.35; st.wink = 0; } this.wink = Math.max(0, this.wink - dt);
      const target = st.read().s, before = this.ss;
      this.ss = calm || Math.abs(target - this.ss) < 0.4 ? target : this.ss + (target - this.ss) * Math.min(1, dt * 9);
      // with reduced motion, only redraw when something changed
      if (!calm || before !== this.ss || st.dirty) { st.dirty = false; this.dt = dt; this.draw(); this.dt = 0; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  almond(c, x, y, s, o) { c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x, y - 1.16 * s * o, x + s, y); c.quadraticCurveTo(x, y + 1.16 * s * o, x - s, y); c.closePath(); }
  // the eye without its A; ix, iy is the pupil centre
  eye(x, y, s, o, ix, iy, lit) {
    const M = this.mc, I = this.ink, r = s * 0.4;
    M.save(); this.almond(M, x, y, s, o); M.clip(); const g = M.createRadialGradient(ix, iy, 0, ix, iy, s * 1.05); g.addColorStop(0, 'rgb(' + Math.round(255 * lit) + ',0,0)'); g.addColorStop(1, 'rgb(' + Math.round(150 * lit) + ',0,0)'); M.fillStyle = g; M.fillRect(x - s, y - s, 2 * s, 2 * s);
    for (let i = 0; i < 46; i++) { const a = i * 0.1366 + Math.sin(i * 7.3) * 0.05 + this.t * 0.035, w = 0.018 + 0.03 * Math.abs(Math.sin(i * 3.1)); M.fillStyle = 'rgba(0,0,0,' + (0.35 + 0.5 * Math.abs(Math.sin(i * 1.7 + this.t * 0.3))) + ')'; M.beginPath(); M.moveTo(ix + Math.cos(a) * r, iy + Math.sin(a) * r); M.lineTo(ix + Math.cos(a - w) * s * 2, iy + Math.sin(a - w) * s * 2); M.lineTo(ix + Math.cos(a + w) * s * 2, iy + Math.sin(a + w) * s * 2); M.fill(); }
    M.fillStyle = '#000'; M.beginPath(); M.arc(ix, iy, r, 0, 7); M.fill(); M.restore();
    I.save(); this.almond(I, x, y, s, o); I.clip(); I.fillStyle = DARK; I.beginPath(); I.arc(ix, iy, r, 0, 7); I.fill(); I.restore();
    this.almond(I, x, y, s, o); I.lineJoin = 'miter'; I.miterLimit = 6; I.strokeStyle = 'rgba(255,235,222,.6)'; I.lineWidth = s * 0.13 + Math.max(2, s * 0.012); I.stroke(); I.strokeStyle = DARK; I.lineWidth = s * 0.13; I.stroke();
  }
  // size and letter positions of a big word, with a gap where the A lands
  word(k, W, H) {
    const key = k + ':' + W + ':' + H; if (this.size[key]) return this.size[key];
    const c = this.ink, F = (px) => '800 expanded ' + px + 'px Archivo, Arial, sans-serif', small = W < 760, tr = -0.03, q = WORDS[k]; c.font = F(100);
    const cap = c.measureText('H').actualBoundingBoxAscent / 100, aw = 0.42 / 0.39 * cap + 0.015, list = []; let x = 0, ax = 0;
    const run = (s) => { for (const ch of s) { const w = ch === ' ' ? 0.24 : c.measureText(ch).width / 100 + tr; if (ch !== ' ') list.push([ch, x]); x += w; } };
    run(q[0]); ax = x + aw / 2; x += aw; run(q[1]); const fs = Math.min(W * (small ? 0.9 : 0.89) / x, H * 0.36), left = small ? (W - x * fs) / 2 : Math.max(W * 0.045, 16), base = H * (small ? 0.34 : 0.4) + cap * fs / 2;
    return this.size[key] = { font: F(fs), fs, cap: cap * fs, base, letters: list.map((l) => [l[0], left + l[1] * fs]), ax: left + ax * fs, as: cap * fs / 0.39, left, right: left + x * fs };
  }
  // torch: { x, y, r } is the lit spot, full is 0..1 when the whole word is lit
  letters(w, dy, alpha, torch, W) {
    if (alpha <= 0) return; const M = this.mc, I = this.ink, y = w.base + dy, cy = y - w.cap / 2, { x, r, full, on } = torch, ty = torch.y; I.save(); I.font = M.font = w.font; I.textBaseline = M.textBaseline = 'alphabetic';
    const spot = (c, a, b) => { const g = c.createRadialGradient(x, ty, 0, x, ty, r); g.addColorStop(0, a); g.addColorStop(0.72, a); g.addColorStop(1, b); return g; };
    const each = (c, f) => { for (const l of w.letters) f(l, c); }, away = (l) => { const dx = l[1] + w.fs * 0.3 - x, d2 = cy - ty, d = Math.hypot(dx, d2) + w.cap * 0.6; return [dx / d, d2 / d * 0.4 + 0.7]; };
    // shadow thrown on the wall inside the spot
    if (on > 0.01 && full < 1) { I.globalAlpha = alpha * on * (1 - full) * 0.8; I.fillStyle = spot(I, '#0A0507', 'rgba(8,7,10,0)'); each(I, (l) => { const q = away(l); I.fillText(l[0], l[1] + q[0] * w.fs * 0.11, y + q[1] * w.fs * 0.11); }); }
    const N = 6, step = Math.max(0.7, w.fs * 0.009), lit = spot(I, this.th.lit, this.th.lit + '00');
    for (let n = N; n > 0; n--) each(I, (l) => { const q = away(l), X = l[1] + q[0] * step * n, Y = y + q[1] * step * n; if (on > 0.01) { I.globalAlpha = alpha * on; I.fillStyle = lit; I.fillText(l[0], X, Y); } if (full > 0) { I.globalAlpha = alpha * full; I.fillStyle = this.th.side; I.fillText(l[0], X, Y); } });
    const face = 'rgba(255,241,232,.012)', bright = spot(I, CREAM, 'rgba(255,241,232,0)');
    each(I, (l) => { I.globalAlpha = alpha * (1 - full); I.fillStyle = face; I.fillText(l[0], l[1], y); if (on > 0.01) { I.globalAlpha = alpha * on; I.fillStyle = bright; I.fillText(l[0], l[1], y); } if (full > 0) { I.globalAlpha = alpha * full; I.fillStyle = CREAM; I.fillText(l[0], l[1], y); } }); I.restore();
    M.save(); M.fillStyle = '#000'; M.globalAlpha = alpha * full; each(M, (l) => M.fillText(l[0], l[1], y)); M.globalAlpha = alpha * full; M.fillStyle = 'rgba(255,0,0,.26)'; if (full > 0) each(M, (l) => M.fillText(l[0], l[1], y)); M.restore();
  }
  theA(x, y, s, deg, hot, deep) {
    const M = this.mc, I = this.ink, a = deg * Math.PI / 180, C = Math.cos(a), S = Math.sin(a), P = (c, ox, oy) => { c.beginPath(); A_SHAPE.forEach((q, i) => { const X = x + ox + (q[0] * C - q[1] * S) * s, Y = y + oy + (q[0] * S + q[1] * C) * s; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); };
    M.fillStyle = '#f00'; s *= 0.95; P(M, 0, 0); M.fill(); s /= 0.95; const st = s * 0.0043 * deep; I.fillStyle = hot > 0.5 ? this.th.side : this.th.aSide; if (deep > 0.05) for (let i = 7; i > 0; i--) { P(I, 0, st * i); I.fill(); } I.fillStyle = CREAM; P(I, 0, 0); I.fill(); if (hot > 0) { I.save(); I.globalAlpha = hot; I.fillStyle = this.th.a; P(I, 0, 0); I.fill(); I.restore(); }
  }
  draw() {
    const el = this.inkEl; let W = el?.clientWidth, H = el?.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, self.devicePixelRatio || 1), iw = Math.round(W * dpr), ih = Math.round(H * dpr); if (el.width !== iw || el.height !== ih) { el.width = iw; el.height = ih; }
    const mw = Math.round(Math.min(1280, W)), mh = Math.max(1, Math.round(mw * H / W)); if (this.mask.width !== mw || this.mask.height !== mh) { this.mask.width = mw; this.mask.height = mh; }
    const M = this.mc, I = this.ink; M.setTransform(mw / W, 0, 0, mh / H, 0, 0); M.globalAlpha = 1; M.fillStyle = '#000'; M.fillRect(0, 0, W, H); I.setTransform(dpr, 0, 0, dpr, 0, 0); I.globalAlpha = 1; I.clearRect(0, 0, W, H);
    const st = this.store, R = st.read() || { s: 0, T: null }, T = R.T && R.T.length > 5 ? R.T : null, s = T ? this.ss : 0, t = this.t, small = W < 760, calm = this.mq?.matches;
    const U = [1], V = [0]; for (let k = 1; k < 6; k++) { U[k] = T ? CL((s - (T[k] - 0.9 * H)) / ((k < 4 ? 1.1 : 0.9) * H)) : 0; V[k] = T && k < 4 ? CL((s - (T[k] + 0.2 * H)) / (1.2 * H)) : 0; }
    let k = 0; for (let i = 1; i < 6; i++) if (U[i] > 0) k = i; const u = k ? U[k] : 1, snap = calm; for (let i = 1; i < 4; i++) { const q = this.vv[i], to = i === k && u < 1 ? 0 : V[i]; this.vv[i] = snap ? to : to > q ? Math.min(to, q + this.dt * 0.42) : Math.max(to, q - this.dt * 2.5); } const v = k > 0 && k < 4 ? this.vv[k] : 0, cam = EZ((u - 0.5) / 0.5);
    // the look: at the cursor, or wandering
    const heroX = small ? W * 0.5 : W * 0.695, heroY = small ? H * 0.32 : H * 0.46, ex = k === 5 && R.eye ? R.eye.x : heroX, ey = k === 5 && R.eye ? R.eye.y : heroY, has = st && st.x != null && !calm, px = has ? st.x * W : ex + Math.sin(t * 0.55) * W * 0.26, py = has ? st.y * H : ey + Math.sin(t * 0.83 + 1) * H * 0.3;
    const dx = px - ex, dy = py - ey, D = Math.hypot(dx, dy) || 1, mag = CL(D / (Math.min(W, H) * 0.42)), kk = 0.09; this.gx += (dx / D * mag - this.gx) * kk; this.gy += (dy / D * mag - this.gy) * kk;
    const b = t % 5.4, blink = 1 - Math.max(0, 1 - Math.abs(b - 5.1) / 0.13) * 0.95, s0 = small ? W * 0.4 : Math.min(W * 0.235, H * 0.46);
    const down = k > 1 ? 0 : T ? EZ((s - 0.04 * H) / (0.6 * H)) : 0, hold = T && k === 0 ? CL((s - 0.7 * H) / (0.4 * H)) : 0, lgx = this.gx * (1 - down * 0.85), lgy = MIX(this.gy, 2.35, down) + (calm ? 0 : Math.sin(t * 38) * 0.05 * hold), ray = MIX(this.gy, 1.15, down);
    const gaze = (x, y, q) => ({ x: x + lgx * q * 0.34, y: y + lgy * q * 0.12, s: q });
    const pupil = (x, y, q) => ({ x: x + this.gx * q * 0.34, y: y + this.gy * q * 0.12, s: q });
    const slot = (i, off) => { if (i === 0) return gaze(heroX, heroY + off, s0); if (i < 4) { const w = this.word(i, W, H); return { x: w.ax, y: w.base + off - 0.16 * w.as, s: w.as }; } if (i === 4) return { x: R.thumb.x, y: R.thumb.y, s: small ? 104 : 128 }; return pupil(R.eye.x, R.eye.y, R.eye.s); };
    // where each section's piece sits while the camera follows the A down
    const rise = -H * 0.95 * EZ((u - 0.08) / 0.75), enter = k > 0 && k < 4 ? H * 0.4 * (1 - cam) + H * 0.6 * (1 - EZ(u / 0.38)) : 0, to = slot(k, enter);
    let A = to, turn = TURN[k], deep = k && k < 5 ? 1 : 0;
    if (k && u < 1) { const from = slot(k - 1, 0), f = CL(u / 0.55), e = EZ(f), g = f * f, hop = u > 0.55 ? -Math.abs(Math.sin((u - 0.55) / 0.45 * Math.PI * 2)) * H * 0.04 * (1 - (u - 0.55) / 0.45) : 0; A = { x: MIX(from.x, to.x, e), y: MIX(from.y, to.y, g) + hop, s: MIX(from.s, to.s, e) }; turn = MIX(TURN[k - 1], TURN[k], e); deep = MIX(k === 1 ? 0 : 1, k === 5 ? 0 : 1, e); }
    const th = this.th = THEME, day = (k === 4 ? EZ((u - 0.08) / 0.4) : k === 5 ? 1 : 0); st.day(day);
    let L = [A.x, A.y], E = 3.4;
    // the torch: comes in from outside the screen, crosses the word left to right, then opens up over all of it
    const w = k > 0 && k < 4 ? this.word(k, W, H) : null, mid = w ? w.base - w.cap / 2 + enter : H * 0.4, src = [[0, 0], [-W * 0.12, -H * 0.3], [W * 1.12, -H * 0.3], [-W * 0.12, H * 1.25]][w ? k : 0], full = w ? EZ((v - 0.72) / 0.12) : 1, go = EZ(v / 0.14), run = EZ((v - 0.14) / 0.52), open = EZ((v - 0.68) / 0.16), r0 = w ? w.cap * (small ? 1.25 : 0.98) : 1;
    const hand = calm ? 0 : 1, torch = { x: w ? MIX(MIX(src[0], w.left + r0 * 0.3, go), w.right - r0 * 0.2, run) : 0, y: w ? MIX(src[1], mid, go) : 0, r: MIX(r0, W * 0.72, open), full, on: w ? CL(v / 0.05) * (1 - full) : 0 };
    if (w) { torch.x = MIX(torch.x, W / 2, open) + hand * (Math.sin(t * 1.3) * 0.12 + Math.sin(t * 2.9) * 0.05) * r0 * (1 - open) + (has ? this.gx * r0 * 0.25 * (1 - open) : 0); torch.y += hand * (Math.sin(t * 1.7 + 1) * 0.14 + Math.sin(t * 3.3) * 0.04) * r0 * (1 - open) + (has ? this.gy * r0 * 0.25 * (1 - open) : 0); }
    const beam = w ? CL(v / 0.05) * MIX(0.3, 0.07, open) : 0, glow = w ? CL(v / 0.05) * MIX(0.3, 0.1, open) : 0, LIT = { x: 0, y: 0, r: 1, full: 1, on: 0 };
    if (k === 0 || (k === 1 && u < 0.95)) { // hero eye, emptied as the A drops
      const lit = k ? 1 - EZ(u / 0.5) : 1, o = Math.max(0.03, EZ((this.born - 0.25) / 1.1) * blink * (k ? 1 - 0.75 * EZ(u / 0.6) : 1)), y = heroY + (k ? rise : 0), q = gaze(heroX, y, s0); this.eye(heroX, y, s0, o, q.x, q.y, lit);
      L = [MIX(q.x - lgx * s0 * 0.75, A.x, EZ(u * 2 * (k ? 1 : 0))), MIX(q.y - lgy * s0 * 0.12 + down * s0 * 0.1 - ray * s0 * 0.5, A.y, EZ(u * 2 * (k ? 1 : 0)))]; E = k ? MIX(5.4, 4.4, u) : 5.4;
      if (k === 0) { this.ho = o; }
    }
    if (w && u > 0.6) E = MIX(MIX(E, 0.7, EZ((u - 0.6) / 0.4)), 1.15, full); // the screen goes dark until the torch finds the word
    const halo = k > 0 && k < 5 ? (k === 1 ? EZ(u / 0.4) : 1) * (w ? MIX(0.5, 0.62, full) : 0.45) : k === 5 ? 0.45 * (1 - EZ(u / 0.6)) : 0; if (k > 0 && k < 5 && !(w && u > 0.6)) E = Math.min(E, MIX(4.4, 1.6, EZ(u / 0.6)));
    // keep the copy under each word, and under the last eye, readable
    const rgb = day > 0.5 ? '255,241,232' : '8,7,10', veil = (y0, y1, a) => { const g = I.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(1, 'rgba(' + rgb + ',' + a + ')'); I.fillStyle = g; I.fillRect(0, y0, W, H - y0); };
    if (w) veil(w.base + w.cap * 0.25 + enter, w.base + w.cap * 0.25 + enter + H * 0.16, 0.74 * EZ(u)); if (k === 5) veil(R.eye.y + R.eye.s * 0.5, R.eye.y + R.eye.s * 0.86, 0.8 * EZ((u - 0.4) / 0.4));
    if (k > 1 && k < 5 && u < 0.6) this.letters(this.word(k - 1, W, H), rise, 1 - EZ(u / 0.5), LIT, W);
    if (w) this.letters(w, enter, EZ(u / 0.3), torch, W);
    if (k === 4) E = 3;
    if (k === 5) { const lit = EZ((u - 0.4) / 0.35), o = Math.max(0.03, (0.12 + 0.88 * lit) * blink * (this.wink > 0 ? 0.05 : 1)), q = pupil(R.eye.x, R.eye.y, R.eye.s); this.eye(R.eye.x, R.eye.y, R.eye.s, o, q.x, q.y, lit); L = [MIX(A.x, q.x - this.gx * R.eye.s * 0.75, lit), MIX(A.y, q.y - this.gy * R.eye.s * 0.6, lit)]; E = MIX(3, 4.6, lit); if (u >= 1) this.ho = o; }
    // the A itself, clipped by the lids while it is in an eye
    const inEye = k === 0 || (k === 5 && u >= 1); if (inEye) { const q = k ? R.eye : { x: heroX, y: heroY, s: s0 }; [M, I].forEach((c) => { c.save(); this.almond(c, q.x, q.y, q.s * 0.94, this.ho); c.clip(); }); } this.theA(A.x, A.y, A.s, turn, k === 4 ? day : k === 5 ? (1 - EZ((u - 0.55) / 0.3)) : 0, deep); if (inEye) { M.restore(); I.restore(); }
    if (T && st.light) { st.light(0, 1, EZ(U[1] / 0.3)); for (let i = 1; i < 4; i++) st.light(i, i < k ? 1 : i === k ? v : 0, i < k ? EZ(U[i + 1] / 0.35) : 0); }
    const g = this.gl; if (!g || g.isContextLost()) { const f = I.createRadialGradient(L[0], L[1], 0, L[0], L[1], W * 0.45); f.addColorStop(0, th.a + '99'); f.addColorStop(1, th.a + '00'); I.globalCompositeOperation = 'destination-over'; I.fillStyle = f; I.fillRect(0, 0, W, H); I.globalAlpha = day; I.fillStyle = CREAM; I.fillRect(0, 0, W, H); I.globalAlpha = 1; I.globalCompositeOperation = 'source-over'; return; }
    const gs = Math.min(1, 1600 / W), gw = Math.round(W * gs), gh = Math.round(H * gs); if (this.glEl.width !== gw || this.glEl.height !== gh) { this.glEl.width = gw; this.glEl.height = gh; }
    g.viewport(0, 0, gw, gh); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, this.mask); g.uniform2f(this.U.L, L[0] / W, 1 - L[1] / H); g.uniform1f(this.U.E, E); g.uniform1f(this.U.A, W / H); g.uniform3fv(this.U.R, th.ramp.flat()); g.uniform1f(this.U.D, day); g.uniform4f(this.U.B, A.x / W, 1 - A.y / H, halo, k > 0 && k < 5 ? MIX(9, 0.6, EZ(u / 0.3)) : k === 5 ? MIX(0.6, 9, EZ(u)) : 9); g.uniform2f(this.U.Q, src[0] / W, 1 - src[1] / H); g.uniform2f(this.U.O, torch.x / W, 1 - torch.y / H); g.uniform3f(this.U.F, torch.r / H, beam, glow); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
window.Projector = Projector;
})();
