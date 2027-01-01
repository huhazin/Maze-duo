// 새 몸(heroface.js)에 전직 투구를 맞춘다. job6look.js 바로 다음에 불러온다
(() => {
'use strict';
const H3 = window.H3, K = window.K4; if (!K || !H3) return; const { TH, add, mat } = K, D = H3.defs0;
// 투구 밖으로 삐져나온 머리카락을 안쪽으로 당긴다
const tuck = (B, a, b, R, y0, dark) => { for (let i = a; i < b; i++) { const q = B[i], P = q && q.geo && q.geo.attributes.position; if (!P) continue; for (let j = 0; j < P.count; j++) { const x = P.getX(j), y = P.getY(j), z = P.getZ(j), l = Math.hypot(x, y, z); if (y > y0 && l > R) P.setXYZ(j, x * R / l, y * R / l, z * R / l); } const C = q.geo.attributes.color; if (dark && C) for (let j = 0; j < C.count; j++) C.setXYZ(j, C.getX(j) * dark[0], C.getY(j) * dark[1], C.getZ(j) * dark[2]); } };
const FIT = {
  // 성문 투구: 눈구멍 대신 이마에 금빛 문장, 얼굴은 그대로 보인다
  'hero:crusher': m => { const B = m.head.userData.bag; for (const i of [16, 14, 12]) B.splice(i, 1); B.splice(1, 6); for (const [x, y, w, h, r] of [[0, .3, .1, .1, .785], [.15, .3, .05, .16, .3], [-.15, .3, .05, .16, -.3]]) add(m.head, new TH.BoxGeometry(w, h, .05), mat(0xffc04a, 1), [x, y, .51 - Math.abs(x) * .2], { r: [0, x * 1.4, r], noLine: true }); },
  // 까마귀 두건: 부리 가면은 이마 위로 올려 얼굴을 드러내고, 머리카락은 두건 안에 넣어 밤빛으로 가라앉힌다
  'elf:shadow': m => { const B = m.head.userData.bag; B[5].geo.rotateX(-.3); B[5].geo.translate(0, .03, -.02); for (const q of B.slice(7, 11)) { q.geo.scale(.8, .8, .72); q.geo.rotateX(-.78); q.geo.translate(0, .1, .04); } B.splice(8, 1); tuck(B, 1, 5, .44, .16, [.62, .55, 1.15]); const M = m.mane.userData.bag; if (M) M.length = 0; },
  // 잎 두건: 얼굴 앞으로 내려온 잎 셋을 걷고, 두건을 이마 뒤로 넘기고, 앞머리는 짧게 옆으로 갈라 두 눈과 화관을 드러낸다
  'fairy:grove': m => { const B = m.head.userData.bag; B[5].geo.rotateX(-.34); B[5].geo.translate(0, .03, -.04);
    for (let i = 1; i < 5; i++) { const g = B[i].geo; g.translate(0, -.46, -.1); g.scale(.92, .62, .86); g.translate(0, .47, .11); }
    for (const q of B.slice(24, 78)) { const e = q.mx.elements; e[12] *= 1.13; e[13] -= .035; e[14] *= 1.13; for (let j = 0; j < 11; j++) e[j] *= 1.25; } // 화관을 머리카락 밖으로
    for (const i of [23, 14, 6]) B.splice(i, 1); } };
for (const id in FIT) { const d = D[id]; if (d) { const [build, pose, scale, fine, trail] = d; H3.def(id, () => { const m = build(); FIT[id](m); return m; }, pose, scale, fine, trail); } }
})();
