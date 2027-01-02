// 직업마다의 주인공(디자인2팀 2027-01-02). 마스터: 「직업의 특성을 살리는 것이 제일 중요하다」. 기준은 review/직업다움.md
// 스킬마다 또렷한 물건 하나가 서고, 빛과 연기는 그것을 받치기만 한다. fxelf, fxbarb, fxfairy 다음에 FXHERO(FXK)
window.FXHERO = FXK => {
'use strict';
const F = window.VFE, k = F.kit, { E, rn, now, CL, K, cnt, A, dirOf, spark, ember, rocks, wave, soot, smoke, puff, boom, flare, crack, gust, boss, slam, model, D3 } = k, TAU = 6.2832, PI = Math.PI, sin = Math.sin, cos = Math.cos;
if (!D3) return; // 입체를 못 쓰는 기기는 지금 것 그대로
const old = (o, n) => o[n] && o[n].bind(o), io = u => { u = CL(u); return u * u * (3 - 2 * u); };
// 엘프와 야만전사도 입체 모형을 세운다
{ const u0 = FXK.dsUnder, R = { elf: 1, barb: 1 }; FXK.dsUnder = z => { u0(z); if (F.use() && E.P && R[E.P.race]) k.drawMD(); }; }
// 떠다니거나 튀는 잎과 깃 한 장
const LEAF = [['#d8ff9a', '#4e9a2c'], ['#9cf0a8', '#2c8a50'], ['#f4ffd0', '#8ab83c']], FEA = [['#ffffff', '#8ad8c8'], ['#d8fff4', '#4cb8a0']];
const flutter = (x, y, R, n, T, C, o = {}) => { n = cnt(n); for (let i = 0; i < n; i++) { const a = o.a0 === undefined ? rn(0, TAU) : o.a0 + rn(-o.as, o.as), v = R * rn(.5, 1.3), H = rn(40, 100) * (o.up || 1), c = C[i % C.length], p = rn(0, 6), w = rn(2.6, 4) * (o.w || 1); A({ k: 'rock', x, y, h: 10, w, l: w * (o.l || 2.1), rot: p, hi: c[0], lo: c[1], a: 1, b: [0, 1, 0, 0], T: T * rn(.7, 1.1), out: .2, lay: 1, f: (q, u, s) => { const e = 1 - Math.exp(-s * 4.5); q.x = x + cos(a) * v * e + 7 * sin(s * 4 + p); q.y = y + sin(a) * v * e; q.h = Math.max(3, 10 + H * e - 60 * s * s); q.rot = p + 5 * sin(s * 3 + p); q.w = w * (.35 + .65 * Math.abs(cos(s * 6 + p))); } }); } };
// 모형으로 된 깃: 쏘아져 땅에 꽂힌다
const feather = (x, y, X, Y, T, o = {}) => { const a = Math.atan2(Y - y, X - x), L = Math.hypot(X - x, Y - y), r = PI / 2 - a, H = o.h || 1.6; model('fx:jfeather', x, y, T + (o.stay || .5), { up: .01, fade: .2, f: s => { const u = CL(s / T), d = u < 1; return { x: x + (X - x) * u, y: y + (Y - y) * u, lift: H * (1 - u * u) + (d ? 0 : .5), r, rx: d ? .15 : .95 + .2 * sin(s * 50) * CL(1 - (s - T) * 6), rz: d ? s * 20 : 0, s: o.s || 1.6 }; } }); };

// ───────── 바람 궁수: 하늘빛 큰 새와 깃, 초록 회오리 ─────────
const WD = F.WD; Object.assign(WD, { h: '#a8ffe4', l: '#1c9c86', H: '#f4fffb', L: '#4cdcc0', s: ['#d4f6ec', '#5aa898'], b: [.5, 1, .84, 0] });
const MIST = { s: ['#e4fff6', '#6cc0ae'] };
// 큰 올빼미. at(s) → [x, y, 높이, 크기 0~1, 날개]
const owl = (T, w, a, at) => model('fx:jowl', 0, 0, T, { up: .01, fade: .01, f: s => { const [x, y, h, e, fl] = at(s); return { x, y, lift: h, r: PI / 2 - a, rx: -.05, rz: sin(s * 9) * .12, fl, s: w * Math.max(.02, e), big: 520 }; } });
Object.assign(F.J.wind, {
  // 발밑에서 새가 떠올라 등을 붙들고 함께 미끄러진다
  c(O) { const pl = E.pl, me = () => pl, a0 = now(); wave(O.x, O.y, 96, WD, .34, .22); flutter(O.x, O.y, 62, 9, .9, FEA); for (let i = 0; i < 4; i++) gust(me, 16, 54, 6 + i * 9, 14 + i * 10, i * 1.57, 3.4, WD, .5, 3, { i: 1.2 });
    const src = { get t() { return pl.jc && pl.jc.k === 'wind' ? 1 : 0; } }; let off = 0; model('fx:jowl', 0, 0, 3, { up: .01, fade: .01, f: s => { if (!src.t && !off) off = s; const o = off ? CL((s - off) / .22) : 0, e = CL(s / .16), a = Math.atan2(pl.fy, pl.fx); return { x: pl.x - cos(a) * 6, y: pl.y - sin(a) * 6, lift: 3.1 + .15 * sin(s * 8) + (1 - e) * 2 + o * 3, r: PI / 2 - a, rx: .12 - o * .4, rz: sin(s * 5) * .1, fl: .18 + .4 * sin(s * 14), s: 1.25 * Math.max(.01, e * (1 - o)), big: 520 }; } }); },
  // 마지막 한 발: 집채만 한 새가 등 뒤에서 나타나 앞을 쓸고 지나간다. 지나간 자리에 깃이 남는다
  e(O) { const { x, y, ax, ay } = O, a = Math.atan2(ay, ax), P = WD, L = O.L || 330, T = .62; F.own(.15); E.feel && E.feel(.07, 0, 9); flare(x + ax * 22, y + ay * 22, 92, P, .08, 1, 22); wave(x, y, 130, P, .34, .26, { i: 1 }); crack(x, y, 62, P, .9, { i: 1.1 });
    const at = s => { const u = CL(s / T), d = -26 + (L + 26) * (1 - (1 - u) ** 1.7); return [x + ax * d, y + ay * d, 1.5 + u * 1.2, CL(s * 14) * (1 - io((u - .72) / .28)), -.35 + .75 * sin(CL(s * 5) * 1.57) * cos(s * 13)]; }; owl(T, 2.5, a, at);
    for (const q of [-1, 1]) A({ k: 'streak', gd: 1, lay: 1, x, y, h: 22, w: 7, l: 60, rot: a, hi: P.H, lo: P.L, i: 1.1, a: .45, T: T * .8, keep: 1, f: (o, u, s) => { const [X, Y] = at(s); o.x = X - ax * 62 - ay * q * 30; o.y = Y - ay * 62 + ax * q * 30; } });
    for (let i = 0; i < 6; i++) { const d = L * (i + .6) / 6.4, X = x + ax * d, Y = y + ay * d; gust(() => ({ x: X, y: Y }), 12, 46 + i * 5, 10, 34, a + i * 1.9, 3.2, P, .4, 3.6, { i: 1.25, d: i * .05 }); flutter(X, Y, 40, 3, 1, FEA, { a0: a, as: 2.2, up: .8 }); rocks(X, Y, 2, 120, '#7a8a6a', '#1c2418', 5, .8, { up: 200 }); smoke(X, Y, 22, MIST, .55, { d: i * .05 + .06, a: .34, h: 8 }); }
    for (let i = 0; i < 5; i++) { const q = a + (i - 2) * .22, d = L * rn(.45, .95); feather(x, y, x + cos(q) * d, y + sin(q) * d, .28 + d / 1600, { s: 1.5, stay: .7 }); } } });
// 회오리의 몸: 아래는 좁고 위로 벌어지는 깔때기를 리본 넷이 감아 오른다
{ const H = window.H3; H.def('fx:twist', () => { const { TH, add, G } = H.kit, root = new TH.Group, a = G(root, 0, 0, 0), C = [0x8af0b0, 0xe6ffd8, 0x4cc884, 0xb8f8c0]; for (let b = 0; b < 4; b++) { const V = [], N = 44, tn = 1.35, pt = (i, e) => { const u = i / N, q = b * TAU / 4 + u * tn * TAU, h = .2 + 10.5 * u + e * (.25 + .75 * sin(PI * Math.min(1, u * 1.15)) ** .7) * (b % 2 ? .62 : .95), r = .55 + 3.5 * Math.max(0, h / 11) ** 1.35; return [cos(q) * r, h, sin(q) * r]; };
  for (let i = 0; i < N; i++) { const A0 = pt(i, 0), B = pt(i + 1, 0), c = pt(i, 1), d = pt(i + 1, 1); V.push(...A0, ...c, ...B, ...B, ...c, ...d, ...A0, ...B, ...c, ...B, ...d, ...c); } const g = new TH.BufferGeometry; g.setAttribute('position', new TH.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); add(a, g, C[b], null, { noLine: 1 }); } return { root, a }; }, (m, s) => { const g = Math.max(.02, s.g === undefined ? 1 : s.g); m.a.scale.set(g, Math.max(.02, s.h === undefined ? 1 : s.h), g); m.a.rotation.set(s.rx || 0, s.r || 0, s.rz || 0); }, 1); }
// 회오리 길: 잎이 감기는 초록 깔때기
const LF = { h: '#c8ffb0', l: '#2c9c4c', H: '#f6ffe8', L: '#5cd070', s: ['#a8ecb8', '#2c7a50'], b: [.5, 1, .6, 0] };
F.DW.wind2 = (o, tick) => { const P = LF, H = boss() ? 104 : 146, at = () => o; o.vg = (o.vg || 0);
  if (!o.vf) { o.vf = 1; A({ k: 'soot', gd: 1, x: o.x, y: o.y, r: 92, hi: '#0c1c10', a: .5, T: o.T, src: o, in: .12, out: 0, f: q => { q.x = o.x; q.y = o.y; } }); A({ k: 'vortex', gd: 1, x: o.x, y: o.y, r: 110, hi: P.h, lo: P.l, b: [2.2, 3.4], a: .35, i: .95, T: o.T, src: o, in: .12, out: 0, f: q => { q.x = o.x; q.y = o.y; } });
    for (const [m0, sp, r0] of [['fx:twist', -11, 0], ['fx:twist', -7.5, 2.2]]) model(m0, 0, 0, o.T + .3, { up: .01, fade: .01, f: e => { const g = o.t > 0 ? CL((o.T - o.t) * 5) : 1, end = o.t > 0 ? 0 : CL((e - o.T) / .25); return { x: o.x, y: o.y + 4, lift: end * 4, r: r0 + e * sp, rx: .07 * sin(e * 4), rz: .07 * cos(e * 3.3), g: g * (1 - end * .4), h: g * (1 - end), s: (r0 ? .78 : 1) * H / 146, big: 620 }; } }); }
  if (!tick(.045 / K())) return; const g = CL((o.T - o.t) * 5);
  { const a0 = rn(0, TAU), z = rn(.05, .6), T = rn(.4, .55); A({ k: 'smoke', x: o.x, y: o.y, h: 8, r: 18, rot: rn(0, 6), hi: P.s[0], lo: P.s[1], a: .42, b: [rn(3, 8), 0, 0, 0], T, in: .15, out: 0, lay: 1, f: (q, u) => { const e = z + u * .4, r = (8 + 40 * e * e) * g, a = a0 - u * 6; q.x = o.x + cos(a) * r; q.y = o.y + sin(a) * r; q.h = 6 + H * e; q.r = (11 + 20 * e) * g; } }); }
  for (let i = 0; i < 2; i++) { const a0 = rn(0, TAU), c = LEAF[i + (Math.random() < .5 ? 1 : 0)], w = rn(3, 4.6), T = rn(.7, 1); A({ k: 'rock', x: o.x, y: o.y, w, l: w * 2.1, rot: 0, hi: c[0], lo: c[1], a: 1, b: [0, 1, 0, 0], T, out: .1, lay: 1, f: (q, u, s) => { const a = a0 - s * 8, r = 92 * (1 - u) ** 2 + 20 + 52 * u * u; q.x = o.x + cos(a) * r; q.y = o.y + sin(a) * r; q.h = 6 + H * u ** 1.5; q.rot = a * 2; q.w = w * (.35 + .65 * Math.abs(cos(s * 9))); } }); } };
Object.assign(F.J2, {
  wind2e(O) { const { x, y } = O, P = LF, R = O.R || 104; F.own(.12); slam(x, y, R, { stop: .05, kick: 6, hop: 20 }); flare(x, y, 92, P, .08, .9, 40); wave(x, y, R * 1.3, P, .36, .28, { i: 1 }); crack(x, y, R * .85, P, 1); for (let i = 0; i < 9; i++) gust(() => ({ x, y }), 20, R * 1.2, 8 + i * 13, 16 + i * 17, i * .9, 3, P, .5, 4, { i: 1.25 }); flutter(x, y, R * 1.15, 22, 1.3, LEAF, { up: 1.4, w: 1.25 }); rocks(x, y, 8, 230, '#8a8a62', '#20241a', 7, 1.1, { up: 330 }); puff(x, y, R * 1.05, 8, 26, P, .7, { a: .34, d: .1, up: 26 }); } });
// 천 개의 깃: 둘레를 도는 것은 예전의 깃 열두 장 그대로. 하나씩 날아가 꽂힌다
F.plume = 1; F.DW.wind3 = (o, tick) => { const pl = E.pl, P = WD; if (!o.vf) { o.vf = 1; A({ k: 'vortex', gd: 1, x: pl.x, y: pl.y, r: 74, hi: P.h, lo: P.l, b: [1.6, 2.6], a: .28, i: .7, T: o.T, src: o, in: .15, out: .2, f: q => { q.x = pl.x; q.y = pl.y; } }); } if (tick(.12 / K()) && o.left) gust(() => pl, 40, 54, 18, 30, rn(0, TAU), 2.2, P, .34, 2.4, { i: 1 }); };
Object.assign(F.J2, {
  wind3c(O) { wave(O.x, O.y, 92, WD, .36, .26); flutter(O.x, O.y, 56, 8, .9, FEA); for (let i = 0; i < 3; i++) gust(() => E.pl, 14, 50, 8 + i * 12, 18 + i * 10, i * 2.1, 4, WD, .55, 3); },
  wind3s(O) { const { x, y } = O, X = O.tx, Y = O.ty, L = Math.hypot(X - x, Y - y) || 1, r = Math.atan2(Y - y, X - x), P = WD; feather(x, y, X + rn(-8, 8), Y + rn(-6, 6), .07, { s: 2, stay: .55 }); A({ k: 'beam', gd: 1, lay: 1, x: (x + X) / 2, y: (y + Y) / 2, h: 20, w: 9, l: L / 2, rot: r, hi: P.H, lo: P.L, i: .9, a: .35, b: [1.1, 3], T: .2 }); },
  wind3h(O) { const { x, y } = O, P = WD; flare(x, y, 46, P, .07, 1); wave(x, y, 46, P, .22, .28, { i: 1 }); spark(x, y, 7, P, 240, .36, { up: 180 }); flutter(x, y, 40, 4, .8, FEA); slam(x, y, 30, { hop: 7, kick: 2 }); } });
};
