// 트리플 샷을 쓸 때의 둘째 스킬(디자인2팀 2027-01-03): 엘프의 화살비와 야만전사의 대지 강타의 옆 두 자리. 뿔은 디자인3팀의 triart.js('fx:tshorn', 'fx:tshornv')를 그대로 쓴다
// 그리기만 한다. 피해와 자리는 게임의 것. 끄기 TRIUSE.on=0이면 옆 자리도 가운데와 같은 그림
window.TRIUSE = { on: 1, init(FXK) { 'use strict';
  const S = window.TRIUSE, { sin, cos, PI, min, max } = Math, TAU = PI * 2, CL = v => v < 0 ? 0 : v > 1 ? 1 : v, rn = (a, b) => a + Math.random() * (b - a);
  const K = () => { const k = S.on && window.TRIART && TRIART.on && TRIART.shoot && window.VFE && VFE.on && VFE.kit; return k && k.model && k.D3 ? k : 0; };
  const VI = { h: '#e6dcff', l: '#5a34c0', H: '#ffffff', L: '#a98af8', r: '#2a1c48', s: ['#3a2a62', '#0a0614'], b: [.7, .4, 1, 0] }, WT = 'fx:tshorn', PU = 'fx:tshornv', back = u => { u = CL(u) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; };
  // 하늘에서 뿔 하나가 비스듬히 떨어져 꽂혔다가 사그라든다
  const drop = (k, kd, x, y, z, v, hold, d) => { const b = rn(-.35, .35), r = PI / 4 + b; k.model(kd, x, y, v + hold, { d: d || 0, up: .01, fade: .01, f: s => { const u = CL(s / v), e = CL((s - v - hold * .6) / (hold * .4)), w = s > v ? sin((s - v) * 46) * .16 * max(0, 1 - (s - v) / .2) : 0, h = 9 * (1 - u); return { x: x - 46 * (1 - u), y: y - 46 * (1 - u), lift: h + .95 * z, r, rx: PI / 2 - .32 + w, u: z * (1 - e), big: 420 }; } }); };
  // 땅에서 뿔이 솟는다. b 쪽으로 기운다
  const rise = (k, kd, x, y, z, b, tilt, T, d) => k.model(kd, x, y, T, { d: d || 0, up: .01, fade: .01, f: s => { const g = back(s / .11), e = CL((s - T + .2) / .2); return { x, y, lift: -.1 * z - 1.1 * z * e, r: PI / 2 - b, rx: -PI / 2 + tilt, u: z * max(.02, g * (1 - .5 * e)), big: 420 }; } });
  // ── 엘프의 화살비 ── 가운데에 흰 뿔이 먼저 꽂히고, 양옆에는 보랏빛 뿔이 비로 쏟아진다
  S.rain = (f, side) => { const k = K(); if (!k) return; TRIART.crest(.4, .9); drop(k, WT, f.x, f.y, 2.3, .2, .7); k.wave(f.x, f.y, f.R * .7, VI, .35, .16, { d: .2, i: .7 }); side.forEach((q, i) => { drop(k, PU, q.x, q.y, 2, .2, .6, .08 + i * .05); k.flare(q.x, q.y, 44, VI, .08, .9, 14); }); };
  const A0 = FXK.rainArrow, G0 = FXK.rainGround, seen = new WeakMap;
  FXK.rainArrow = function (f) { const k = f.ts && K(); if (!k) return A0.apply(this, arguments); const t = performance.now() / 1000, l = seen.get(f) || 0; if (t - l < .12) return; seen.set(f, t); const n = (f._n = (f._n || 0) + 1), b = n * 2.4, R = f.R * (.25 + .62 * (n * .618 % 1)), x = f.x + cos(b) * R, y = f.y + sin(b) * R; drop(k, PU, x, y, 1.35, .15, .42); k.spark(x, y, 2, VI, 120, .3, { d: .15, up: 130 }); if (n % 2) k.puff(x, y, 14, 2, 11, VI, .4, { a: .4, d: .15 }); };
  FXK.rainGround = function (f, p) { const k = f.ts && K(); if (!k) return G0.apply(this, arguments); if (f._g) return; f._g = 1; const src = { get t() { return max(0, f.t); } }; k.soot(f.x, f.y, f.R * 1.05, (f.t || 1.9), .5); k.A({ k: 'ring', gd: 1, x: f.x, y: f.y, r: f.R, hi: VI.L, lo: VI.l, b: [.05, .7], i: .7, a: .17, T: f.t || 1.9, kill: src, in: .1, out: .3 }); };
  // ── 야만전사의 대지 강타 ── 가운데를 찍은 힘이 뿔이 되어 양옆 땅속을 달려가 솟는다
  S.slam = (x, y, R, a, L) => { const k = K(); if (!k) return 0; TRIART.crest(.4, .9);
    L.forEach(([X, Y, Q], i) => { const b0 = Math.atan2(Y - y, X - x), l = Math.hypot(X - x, Y - y), d = .07; for (let j = 1; j < 4; j++) { const q = .25 + j * .17; rise(k, PU, x + cos(b0) * l * q, y + sin(b0) * l * q, .6 + j * .16, b0, .55, .3, j * .02); }
      rise(k, PU, X, Y, 2.7, b0, .22, .75, d); for (let j = 0; j < 5; j++) { const b = b0 + j * TAU / 5 + .5; rise(k, PU, X + cos(b) * Q * .62, Y + sin(b) * Q * .62, 1.25 + .2 * (j % 2), b, .55, .6, d + .02 + j * .012); }
      k.crack(X, Y, Q * 1.05, VI, 1, { i: 1, d }); k.flare(X, Y, Q, VI, .08, .9, 14); k.wave(X, Y, Q * 1.15, VI, .34, .18, { i: .8, d }); k.puff(X, Y, Q, 6, 22, VI, .7, { a: .55, up: 20, d }); k.rocks(X, Y, 5, 200, '#8a7ab0', '#2a1c48', 7, .8, { up: 260 }); k.spark(X, Y, 7, VI, 230, .45, { up: 240, d }); }); return 1; };
} };
