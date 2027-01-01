// ── 늑대인간 새 모습 「달의 짐승」 ── 마스터 결정(2026-12-28 04:37). heroes.js 바로 다음에 불러온다. 'wolf'를 새로 정의한다
(() => {
'use strict';
const K = window.K4, H3 = window.H3; if (!K || !H3 || !H3.ok) return;
const { TH, PI, add, G, S, mat, ball, cyl, cone, torus, lathe, limb, horn, mix, tint, fadeY, lock, cloth, cloak, body4, sin, cos } = K, D = H3.defs0, two = f => { for (const k of [-1, 1]) f(k); };
const box = (x, y, z) => new TH.BoxGeometry(x, y, z), lit = c => mat(c, 1), SZ = .88, BONE = 0xe8dcc0, NL = { noLine: true };
// 짐승의 몸: o.F 털, F2 어두운 털, F3 밝은 배털, T 갈기 끝, E 눈빛
function beast(o) {
  const { F, F2, F3, T, E } = o, hr = .33, m = body4({ sk: F, leg: o.leg || F2, boot: F, boot2: F2, cuff: o.cuff || F, bh: .52, lw: .18, lx: .23, sl: F, fl: F, gl: o.gl || F2, gl2: F2, tr: o.tr || F2, hd: F2, ar: 1.62, hq: 1.55, sx: .52, sy: .72, hy: 1.16, hr, jaw: 0, hs: [1, .86, 1.12], nk: 2.1, cy: .86 }), { up, head } = m;
  // 역삼각형 몸통
  add(up, fadeY(lathe([[.001, -.1], [.25, -.06], [.24, .12], [.37, .42], [.46, .64], [.36, .82], [.12, .92]]), F, F2), 0, null, { s: [1.06, 1, .8] });
  if (o.chest !== 0) for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const x = (i - 2) * .13 * (1 - j * .17); add(up, lock([[x, .74 - j * .15, .27], [x * 1.05, .62 - j * .15, .38 - Math.abs(x) * .32], [x * .85, .44 - j * .15, .33 - Math.abs(x) * .3]], .085, .04, F3, mix(F3, F2, .55).getHex(), [0, .5, 0]), 0); }
  // 갈기: 목을 두른 세 겹, 뒤로 갈수록 길고 등까지 흐른다
  const ml = o.ml || 1; for (let r = 0; r < 3; r++) for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2 + r * .24, b = (1 - cos(a)) / 2, l = (.2 + .44 * b) * ml * (1 - r * .1) * (i % 2 ? 1 : .8), x = sin(a), z = cos(a), y = 1.0 - r * .13 - .16 * (1 - b), R = .2 + r * .09; add(up, lock([[x * R, y, z * R * .8 - .02], [x * (R + l * .55), y + .04 + .1 * b, z * (R + l * .5) * .8 - .06 * b], [x * (R + l * .92), y - .16 - .12 * (1 - b), z * (R + l * .85) * .8 - .2 * b]], .125, .055, i % 2 ? F2 : mix(F, F2, .45).getHex(), T, [0, .7, 0]), 0); }
  two(k => { for (let i = 0; i < 4; i++) add(up, lock([[k * (.4 + i * .04), .86 - i * .05, .1 - i * .1], [k * (.66 + i * .03), .92 - i * .08, .06 - i * .14], [k * (.84 - i * .03), .68 - i * .08, .0 - i * .16]], .12, .055, i % 2 ? F : F2, T, [0, .5, 0]), 0); });
  // 머리: 낮은 이마, 긴 주둥이, 벌어진 턱
  add(head, fadeY(limb(.17, .1, .42), mix(F, F3, .25).getHex(), F), 0, [0, -.02, .2], { r: [-1.5, 0, 0], s: [1, 1, .78] }); add(head, horn([[0, .14, .16], [0, .1, .4], [0, .06, .66]], .07, 10, .7), F2, null, NL); add(head, ball(.066, 12, 9), 0x0e0a0c, [0, .035, .73], { s: [1.15, .85, .9] });
  add(head, ball(.13, 12, 9), 0x3a0c14, [0, -.12, .42], { s: [.95, .5, 1.9], noLine: true }); add(head, limb(.115, .07, .32), F3, [0, -.2, .22], { r: [-1.28, 0, 0], s: [1, 1, .6] });
  two(k => { for (const [x, z, l] of [[.07, .67, .15], [.1, .55, .09], [.115, .44, .11]]) add(head, cone(.024, l, 5), 0xfff6e0, [k * x, -.09 - l * .3, z], { r: [PI, 0, 0], noLine: true }); for (const z of [.6, .5]) add(head, cone(.02, .09, 5), 0xfff6e0, [k * .075, -.16, z], NL);
    // 눈은 가늘고 치켜 올라간다. 눈썹뼈가 위를 덮는다
    add(head, ball(.085, 12, 8), 0x0c080c, [k * .15, .09, .285], { s: [1.5, .8, .6], r: [0, k * .45, k * .5], noLine: true }); add(head, ball(.075, 10, 7), lit(E), [k * .155, .095, .315], { s: [1.4, .52, .5], r: [0, k * .45, k * .5], noLine: true });
    add(head, lock([[k * .03, .15, .34], [k * .17, .25, .27], [k * .36, .38, .04]], .06, .045, F2, T, [0, 0, 0]), 0);
    for (let i = 0; i < 4; i++) add(head, lock([[k * .2, .02 - i * .07, .16], [k * .36, -.06 - i * .08, .06], [k * (.52 - i * .04), -.2 - i * .1, -.12]], .085, .04, i % 2 ? F : F3, T, [0, 0, 0]), 0);
    // 귀: 뒤로 눕힌 긴 귀, 한쪽은 찢겨 있다
    const e = S(head, k * .19, .22, -.08); e.rotation.set(-.16, 0, -k * .36); add(e, tint(cone(.145, .6, 10), (x, y) => mix(F, F2, y * 1.6 + .5)), 0, [0, .26, 0], { s: [1, 1, .5] }); add(e, cone(.085, .42, 8), o.ear || 0x4a3038, [0, .22, .05], { s: [1, 1, .35], noLine: true }); if (k > 0) add(e, cone(.05, .12, 4), 0x120c10, [.075, .3, .01], { r: [0, 0, 1.4], noLine: true }); });
  for (let i = 0; i < 6; i++) add(m.mane, lock([[(i % 2 - .5) * .1, .24 - i * .03, .16 - i * .08], [(i % 2 - .5) * .14, .42 - i * .05, -.02 - i * .11], [(i % 2 - .5) * .1, .4 - i * .1, -.26 - i * .12]], .085, .05, F2, T, [0, 0, 0]), 0);
  // 팔: 팔꿈치 털과 크고 휜 발톱
  for (const a of [m.L, m.R]) { for (let i = 0; i < 7; i++) { const b = i / 7 * PI * 2, z = cos(b); add(a.f, lock([[sin(b) * .1, .08, z * .1], [sin(b) * .22, -.06, z * .22 - .04], [sin(b) * .17, -.3 + (z < 0 ? .12 : 0), z * .2 - (z < 0 ? .14 : 0)]], .08, .035, i % 2 ? F : F2, T, [0, 0, 0]), 0); } for (let i = -1; i < 3; i++) add(a.f, horn([[i * .085 - .042, -.44, .08], [i * .1 - .048, -.66, .19], [i * .1 - .048, -.88, .08]], .054, 9), m.edge); }
  two(k => { const l = m.legs[k < 0 ? 0 : 1]; for (let i = 0; i < 5; i++) { const b = PI + (i - 2) * .6; add(l, lock([[sin(b) * .13, -.26, cos(b) * .13], [sin(b) * .24, -.36, cos(b) * .24], [sin(b) * .17, -.56, cos(b) * .2]], .085, .035, i % 2 ? F : F2, T, [0, -.3, 0]), 0); } for (let i = -1; i < 2; i++) add(l, cone(.035, .16, 6), 0x1a1418, [i * .085, -.71, .42], { r: [PI / 2 + .4, 0, 0] }); });
  // 꼬리
  m.tail = G(up, 0, .02, -.24); for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + r * .4; add(m.tail, lock([[0, .02, -.02 - r * .2], [cos(a) * .15, .02 + sin(a) * .12 + r * .06, -.36 - r * .24], [cos(a) * .06, .2 + sin(a) * .06 + r * .2, -.74 - r * .22]], .12, .07, i % 2 ? F : F2, T, [0, 0, -.3]), 0); }
  m.axe = G(m.R.f, 0, 0, 0); return m;
}
const rag = (up, c, c2, len) => { add(up, cloth({ top: .27, bot: .44, len: len || .44, n: 7, amp: .045, sz: .86, jag: .24, c, c2 }), 0, [0, .04, 0]); add(up, cyl(.275, .285, .11, 18), 0x2a1c18, [0, .04, 0], { s: [1, 1, .86] }); };
const strap = (up, pts, c, w) => add(up, horn(pts, w || .05, 14, 1), c);
const EDGE = (m, s) => (s.hit === 0 ? [m.R] : s.hit === 1 ? [m.L] : [m.R, m.L]).map(a => [a.f, [0, -.45, .05], [0, -1.05, .1]]);
// 앞으로 숙인 짐승의 자세
const pose = (m, s) => { D0(m, s); m.head.position.z = .16; m.tail.rotation.x -= .75; if (!(s.swing > 0) && !s.spin && !(s.roll > 0) && !s.dash) { m.up.rotation.x -= .04; m.head.rotation.x -= .1; m.L.s.rotation.z += .16; m.R.s.rotation.z -= .16; m.L.f.rotation.x -= .15; m.R.f.rotation.x -= .15; if (!s.moving) { const b = sin(s.time * 2.1); m.up.position.y += b * .012; m.L.s.rotation.x += b * .03; m.R.s.rotation.x -= b * .03; } } if (m.moon) m.moon.scale.setScalar(1 + .08 * sin(s.time * 3)); };
const D0 = D.wolf[1], def = b => H3.def('wolf', b, pose, .98 * SZ, true, EDGE);
// C. 달의 짐승: 검푸른 털, 늑대 해골 어깨, 가슴과 팔에 갈라져 새는 달빛, 발톱 같은 검은 띠 망토
def(() => { const M = 0xbfe4ff, m = beast({ F: 0x36466a, F2: 0x141a30, F3: 0x5a6e98, T: 0xaed4ff, E: 0xe8f8ff, leg: 0x1c2036, chest: 0, ml: 1.12, ear: 0x28304c }), { up } = m; rag(up, 0x2a2c40, 0x10101c, .5);
  // 가슴의 달과 금
  m.moon = G(up, 0, .52, .37); const s = new TH.Shape(); s.absarc(0, 0, .15, .7, PI * 2 - .7, false); s.absarc(.075, 0, .118, PI * 2 - 1.0, 1.0, true); const e = new TH.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false, curveSegments: 14 }); add(m.moon, e, lit(M), null, { r: [-.12, 0, .5], noLine: true }); const cr = (to, p, w) => add(to, horn(p, w || .022, 9, .3), lit(M), null, NL);
  two(k => { cr(up, [[k * .15, .6, .39], [k * .27, .68, .34], [k * .4, .66, .22]]); cr(up, [[k * .1, .44, .38], [k * .18, .3, .32], [k * .13, .15, .27]]); const a = k > 0 ? m.L : m.R; cr(a.s, [[k * .08, .06, .16], [k * .02, -.08, .185], [k * .07, -.24, .16]], .024); cr(a.f, [[0, .04, .16], [k * .05, -.1, .17], [-k * .02, -.26, .15]], .024); });
  // 어깨의 늑대 해골
  const q = S(up, -.6, .98, .1); q.scale.set(.92, .92, 1.12); q.rotation.set(.2, -.45, .25); add(q, ball(.2, 16, 12), BONE, null, { s: [1, .7, 1.15] }); add(q, limb(.13, .07, .36), BONE, [0, -.04, .12], { r: [-1.45, 0, 0], s: [1, 1, .75] }); two(k => { add(q, ball(.065, 10, 7), 0x140c14, [k * .1, .05, .16], { s: [1.3, .8, .6], noLine: true }); add(q, horn([[k * .1, .08, -.1], [k * .2, .16, -.2], [k * .22, .2, -.36]], .05, 7), BONE); for (const z of [.4, .3, .2]) add(q, cone(.02, .09, 5), 0xfff8e8, [k * .055, -.13, z], { r: [PI, 0, 0], noLine: true }); }); add(up, torus(.3, .034), 0x6a5a50, [-.3, .72, .1], { r: [.2, .3, 1.0] });
  // 등의 띠 망토
  for (let i = 0; i < 5; i++) { const x = (i - 2) * .19; add(m.cape, lock([[x * .8, .02, -.24], [x * 1.25, -.5, -.42], [x * 1.55, -1.02 - (i % 2) * .16, -.62]], .13, .03, 0x1a1c30, 0x4a5a86, [0, -.4, .4]), 0); } return m; });
})();
