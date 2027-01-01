// 주인공 다섯 종족 「어두운 동화」. moves3d.js 다음에 불러온다. 도구(K4)와 모형
// 주인공 새 모습의 도구: 가닥 머리, 주름 천, 그린 얼굴, 손, 몸
window.K4 = (() => {
'use strict';
const H3 = window.H3; if (!H3 || !H3.ok) return null;
const { TH, PI, add, G, S, mat, ball, dome, cyl, cone, torus, lathe, limb, horn, lerp, ramp, poseHero, strike, heroAtk } = H3.kit, sin = Math.sin, cos = Math.cos;
const V = (x, y, z) => new TH.Vector3(x, y, z), CL = c => new TH.Color(c), mix = (a, b, t) => CL(a).lerp(CL(b), Math.min(1, Math.max(0, t)));
// 꼭짓점마다 색을 정한다
const tint = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = f(p.getX(i), p.getY(i), p.getZ(i), i); c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; } g.setAttribute('color', new TH.BufferAttribute(c, 3)); return g; };
const fadeY = (g, top, bot) => { g.computeBoundingBox(); const b = g.boundingBox; return tint(g, (x, y) => mix(bot, top, (y - b.min.y) / (b.max.y - b.min.y))); };
const geo = (P, I) => { const g = new TH.BufferGeometry(); g.setAttribute('position', new TH.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
// 머리카락 한 가닥: 넓적하고 끝이 뾰족하다. 바깥쪽은 기준점(o)에서 멀어지는 쪽
function lock(pts, w, th, c1, c2, o, hi) {
  const n = 11, m = 8, cu = new TH.CatmullRomCurve3(pts.map(p => V(...p))), P = [], C = [], I = [], ce = V(...(o || [0, 0, 0]));
  for (let i = 0; i <= n; i++) { const t = i / n, q = cu.getPoint(t), T = cu.getTangent(t), O = q.clone().sub(ce).normalize(), s = T.clone().cross(O).normalize(), u = s.clone().cross(T).normalize(), k = Math.max(.01, t < .3 ? lerp(.72, 1, t / .3) : 1 - Math.pow((t - .3) / .7, 1.7));
    const c = hi && t > .3 && t < .46 ? CL(hi) : mix(c1, c2, (t - .15) * 1.25);
    for (let j = 0; j < m; j++) { const b = j / m * PI * 2, x = cos(b) * w * k, y = sin(b) * th * k; P.push(q.x + s.x * x + u.x * y, q.y + s.y * x + u.y * y, q.z + s.z * x + u.z * y); C.push(c.r, c.g, c.b); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, a + m, b, b, a + m, b + m); }
  const g = geo(P, I); g.setAttribute('color', new TH.BufferAttribute(new Float32Array(C), 3)); return g;
}
// 주름 잡힌 천. a: 각도 범위(0이 앞, PI가 뒤), top·bot 반지름, len 길이, n 주름 수, amp 주름 깊이, sz 앞뒤 눌림, back 아래로 갈수록 뒤로, jag 찢어진 끝, dip 가운데가 길어짐
function cloth(o) {
  const [a0, a1] = o.a || [0, PI * 2], n = o.n || 8, nx = Math.max(10, Math.round(n * 5)), ny = o.ny || 9, P = [], C = [], I = [], sz = o.sz || .85;
  for (let i = 0; i <= ny; i++) for (let j = 0; j <= nx; j++) { const v = i / ny, u = j / nx, a = lerp(a0, a1, u), w = cos(u * n * PI * 2), r = lerp(o.top, o.bot, Math.pow(v, o.pow || 1)) + w * (o.amp || .03) * (.25 + .75 * v), L = o.len * (1 + (o.dip || 0) * sin(u * PI)) - (o.jag ? (Math.round(u * nx) % 5 === 2 ? 0 : (Math.round(u * nx) % 3) * .5) * o.jag * (v > .92 ? 1 : 0) : 0);
    P.push(sin(a) * r, -v * L, cos(a) * r * sz - v * v * (o.back || 0)); const c = o.hem && v > .86 ? CL(o.hem) : mix(o.c, o.c2 || o.c, v * .75 + (1 - w) * .18); C.push(c.r, c.g, c.b); }
  for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { const a = i * (nx + 1) + j, d = a + nx + 1; o.flip ? I.push(a, a + 1, d, a + 1, d + 1, d) : I.push(a, d, a + 1, a + 1, d, d + 1); }
  const g = geo(P, I); g.setAttribute('color', new TH.BufferAttribute(new Float32Array(C), 3)); return g;
}
// 망토: 겉과 안, 어두운 테두리
const cloak = (m, o, inn) => { add(m.cape, cloth(o), 0, null, { noLine: true, two: true }); add(m.cape, cloth(Object.assign({}, o, { top: o.top + .035, bot: o.bot + .05, len: o.len + .045, c: 0x1d120d, c2: 0x1d120d, hem: 0, flip: 1 })), 0, null, { noLine: true }); };
// 그린 얼굴: 머리 겉에 얇게 붙인다. 256×256 칸에 그린다
const FM = {};
function face(head, r, key, draw, s) {
  if (!FM[key]) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.scale(2, 2); g.lineCap = g.lineJoin = 'round'; draw(g); const t = new TH.CanvasTexture(c); t.anisotropy = 4; FM[key] = new TH.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
  const g = new TH.SphereGeometry(r * 1.012, 28, 24, PI / 2 - .95, 1.9, PI / 2 - .85, 1.7); if (s) g.scale(...s); add(head, g, FM[key]);
}
// 눈 하나. x,y 가운데, w,h 반지름, k 바깥쪽(-1 왼, 1 오른), o.c 눈동자 색 [어두움, 가운데, 밝음], o.t 눈꼬리 올림, o.lid 윗눈꺼풀이 덮는 정도
function eye(g, x, y, w, h, k, o) {
  g.save(); g.translate(x, y); g.scale(k, 1); const L = o.line || '#2a1512', t = o.t || 0, lid = o.lid || 0, top = -h * (1 - lid);
  const shape = () => { g.beginPath(); g.moveTo(-w, h * .12); g.bezierCurveTo(-w * .85, top * 1.02, w * .5, top * 1.18, w * 1.04, -h * .12 - t); g.bezierCurveTo(w * .95, h * .75, w * .35, h * 1.02, 0, h); g.bezierCurveTo(-w * .55, h, -w * .9, h * .7, -w, h * .12); g.closePath(); };
  shape(); g.fillStyle = '#fffaf4'; g.fill(); g.save(); g.clip(); const q = g.createLinearGradient(0, -h, 0, h); q.addColorStop(0, o.c[0]); q.addColorStop(.52, o.c[1]); q.addColorStop(1, o.c[2]);
  g.fillStyle = q; g.beginPath(); g.ellipse(-w * .04, h * .02, w * .74, h * .98, 0, 0, 7); g.fill(); g.strokeStyle = o.c[0]; g.lineWidth = 2.2; g.stroke(); g.fillStyle = '#180c10'; g.beginPath(); g.ellipse(-w * .04, -h * .02, w * .32, h * .5, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(30,12,30,.26)'; g.fillRect(-w * 1.2, -h * 1.3, w * 2.5, h * (.75 + lid * .8)); g.fillStyle = '#ffffff70'; g.beginPath(); g.ellipse(0, h * .66, w * .42, h * .2, 0, 0, 7); g.fill(); g.restore();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-w * .3 * k, -h * .36, w * .25, h * .24, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w * .3 * k, h * .32, w * .12, 0, 7); g.fill();
  g.fillStyle = L; g.beginPath(); g.moveTo(-w * 1.06, h * .2); g.bezierCurveTo(-w * .9, top * 1.12, w * .5, top * 1.32, w * 1.04, -h * .14 - t); g.lineTo(w * 1.42, -h * .3 - t * 1.5); g.bezierCurveTo(w * 1.3, 0, w * 1.12, h * .1, w * 1.03, h * .14); g.bezierCurveTo(w * .55, top * .84, -w * .6, top * .82, -w * 1.06, h * .2); g.fill();
  if (o.lash) { g.strokeStyle = L; g.lineWidth = 2.6; for (const a of [0, 1]) { g.beginPath(); g.moveTo(w * (1.02 - a * .24), -h * (.24 + a * .36) - t); g.lineTo(w * (1.5 - a * .16), -h * (.62 + a * .42) - t); g.stroke(); } }
  g.strokeStyle = o.fold || '#b0705e'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-w * .5, top * 1.22); g.quadraticCurveTo(w * .4, top * 1.62, w * 1.02, top * .72 - t); g.stroke(); g.beginPath(); g.moveTo(w * .1, h * 1.08); g.quadraticCurveTo(w * .6, h, w * .86, h * .56); g.strokeStyle = L + 'aa'; g.stroke(); g.restore();
}
const brow = (g, x, y, w, k, tilt, th, c) => { g.save(); g.translate(x, y); g.scale(k, 1); g.rotate(tilt); g.fillStyle = c; g.beginPath(); g.moveTo(-w, th * .5); g.quadraticCurveTo(0, -th * 1.5, w * 1.1, -th * .1); g.quadraticCurveTo(0, th * .1, -w * .95, th * 1.3); g.fill(); g.restore(); };
const blush = (g, x, y, r, c) => { for (const k of [-1, 1]) { const q = g.createRadialGradient(128 + k * x, y, 0, 128 + k * x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.save(); g.fillStyle = q; g.translate(0, y * .42); g.scale(1, .58); g.fillRect(0, 0, 256, 440); g.restore(); } };
const mouth = (g, y, w, c, open) => { g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); g.moveTo(128 - w, y); g.quadraticCurveTo(128, y + w * .75, 128 + w, y); if (open) { g.closePath(); g.fillStyle = '#8a2c30'; g.fill(); } g.stroke(); };
// 손: 손바닥, 말아 쥔 손가락, 엄지
function hand(f, sk, q, k) { add(f, ball(.115 * q, 14, 10), sk, [0, -.35, 0], { s: [.95, 1, 1.05] }); if (q < 1.3) for (let i = 0; i < 3; i++) add(f, ball(.05 * q, 9, 7), sk, [(i - 1) * .062 * q, -.4, .09 * q], { s: [.9, 1.15, 1], noLine: true }); add(f, ball(.05 * q, 9, 7), sk, [-k * .1 * q, -.33, .06 * q], { s: [.8, 1.4, .9], r: [0, 0, k * .5], noLine: true }); }
// 몸 뼈대. dh: 다리 길이 더함, lw 다리 굵기, sx·sy 어깨, ar 팔 굵기, hy 머리 높이, hr 머리 반지름
function boots(B, l, w, L, b) {
  const y = -L * (1 - b), [C, D, T] = B.m, g = n => { const q = G(l, 0, 0, 0); q.visible = false; B[n].push(q); return q; }, t = g('tall'), s = g('low'), f = g('fur'), c = g('claw');
  add(t, limb(w * .92 + .03, w * .8 + .03, L * (b - .08)), C, [0, y + .02, 0]); add(t, cyl(w * 1.3, w * 1.12, .12, 16), D, [0, y + .04, 0]); add(t, torus(w * .8 + .035, .024), T, [0, -L + w * 1.55, .01], { r: [PI / 2, 0, 0] });
  add(s, ball(w + .022, 18, 14), C, [0, -L + w * .64, w * .58], { s: [.96, .72, 1.8] }); add(s, ball(w + .02, 16, 10), D, [0, -L + w * .22, w * .56], { s: [1.02, .3, 1.86] }); add(s, torus(w * .72, .026), T, [0, -L + w * .95, w * 1.0], { r: [.5, 0, 0], s: [1.05, .72, 1] });
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; add(f, ball(w * .44, 9, 7), T, [Math.sin(a) * w * 1.12, y + .05, Math.cos(a) * w * 1.12], { noLine: true }); }
  for (let i = -1; i < 2; i++) add(c, cone(w * .2, w * .75, 6), T, [i * w * .5, -L + w * .42, w * (2.5 - Math.abs(i) * .25)], { r: [PI / 2 + .35, 0, 0] });
}
function body4(o) {
  const dh = o.dh || 0, root = new TH.Group(), tilt = G(root, 0, .95, 0), body = G(tilt, 0, -.95, 0), m = { root, tilt, body, dh }, L = .78 + dh, w = o.lw || .15; m.lgw = w;
  const bm = c => new TH.MeshToonMaterial({ color: c, gradientMap: ramp }), BM = [bm(0xffffff), bm(0xffffff), bm(0xffffff)]; m.bt = { m: BM, tall: [], low: [], fur: [], claw: [] };
  m.legs = [-1, 1].map(k => { const l = G(body, k * (o.lx || .17), L, 0), b = o.bh || .5; add(l, limb(w, w * .78, L * .5), o.leg); add(l, fadeY(limb(w * .92, w * .8, L * (b - .08)), o.boot, o.boot2 || o.boot), 0, [0, -L * (1 - b) + .02, 0]); add(l, ball(w, 16, 12), o.boot2 || o.boot, [0, -L + w * .62, w * .55], { s: [.92, .66, 1.75] }); add(l, cyl(w * 1.12, w * .98, .1, 14), o.cuff || o.boot, [0, -L * (1 - b) + .03, 0]); boots(m.bt, l, w, L, b); return l; });
  const up = m.up = G(body, 0, .82 + dh, 0); m.cape = G(up, 0, o.cy || .74, -.1);
  const arm = k => { const s = G(up, k * (o.sx || .34), o.sy || .66, 0), q = o.ar || 1; add(s, limb(.115 * q, .09 * q, .34), o.sl, null); const f = G(s, k * .03, -.42, 0); add(f, limb(.095 * q, .075 * q, .24), o.fl || o.sk); if (o.gl) { add(f, fadeY(cyl(.115 * q, .09 * q, .24, 14), o.gl, o.gl2 || o.gl), 0, [0, -.15, 0]); add(f, torus(.115 * q, .02), o.tr || o.gl, [0, -.03, 0], { r: [PI / 2, 0, 0], noLine: true }); } hand(f, o.hd || o.sk, o.hq || q, k); return { s, f }; };
  m.L = arm(1); m.R = arm(-1); const head = m.head = G(up, 0, o.hy, .03); add(up, cyl(.09 * (o.nk || 1), .11 * (o.nk || 1), .22, 12), o.sk, [0, o.hy - o.hr - .02, .0]);
  // 턱으로 갈수록 갸름한 머리
  const h = new TH.SphereGeometry(o.hr, 34, 26), p = h.attributes.position, j = o.jaw === undefined ? .2 : o.jaw; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / o.hr; if (y < 0) { const q = 1 - j * y * y; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * (1 - j * .35 * y * y)); } } h.scale(...(o.hs || [1, .98, .95])); h.computeVertexNormals(); add(head, h, o.sk);
  m.mane = G(head, 0, 0, -.06); m.edge = new TH.MeshToonMaterial({ color: 0xffffff, gradientMap: ramp, emissive: 0, emissiveIntensity: .3 }); return m;
}
// 머리 덮개: 앞 이마선은 높고 뒤는 목까지. 윤기 띠가 한 줄 돈다
function cap(to, r, c, hi, o) { o = o || {}; const g = new TH.SphereGeometry(r, 40, 24, 0, PI * 2, 0, PI * (o.t || .66)); tint(g, (x, y, z) => { const a = Math.atan2(x, z), e = y / r + sin(a * 9) * .035; return hi && e > .5 && e < .66 ? CL(hi) : mix(c, o.c2 || c, .5 - y / r); }); add(to, g, 0, o.p || [0, .02, -.03], { r: [o.rx === undefined ? -.55 : o.rx, 0, 0], s: o.s || [1.02, 1, 1] }); }
// 긴 활
function bow(m, w0, tip) { const w = m.axe = G(m.L.f, 0, -.36, .03); for (const k of [-1, 1]) { add(w, horn([[0, 0, .15], [0, k * .4, .12], [0, k * .74, -.14], [0, k * .92, .02]], .055, 14, .35), w0); add(w, lock([[0, k * .25, .17], [.02, k * .42, .26], [.0, k * .62, .16]], .07, .02, tip, tip, [0, 0, -1]), 0); add(w, torus(.055, .02), 0xf0b03c, [0, k * .42, .1], { r: [PI / 2, 0, 0], noLine: true }); add(w, cone(.055, .24, 6), m.edge, [0, k * .95, .03], { r: [k > 0 ? 0 : PI, 0, 0] }); }
  add(w, cyl(.065, .065, .24, 10), 0x5b3620, [0, 0, .15]); add(w, cyl(.011, .011, 1.5, 5), 0xf8f4e4, [0, 0, -.15], { noLine: true }); m.arrow = G(w, 0, 0, 0); add(m.arrow, cyl(.02, .02, .85, 6), 0xd8b888, [0, 0, .18], { r: [PI / 2, 0, 0] }); add(m.arrow, cone(.055, .17, 6), 0xdfe8f0, [0, 0, .66], { r: [PI / 2, 0, 0] }); return w; }
const quiver = (up, c, f, p) => { const q = S(up, ...(p || [-.14, .5, -.3])); q.rotation.z = .5; add(q, fadeY(cyl(.12, .09, .62, 12), c, 0x3c2416), 0); add(q, torus(.12, .025), 0xf0b03c, [0, .3, 0], { r: [PI / 2, 0, 0], noLine: true }); for (let i = 0; i < 4; i++) add(q, cone(.05, .2, 4), i % 2 ? 0xfff6e4 : f, [cos(i * 1.6) * .06, .42, sin(i * 1.6) * .06]); };
// 쉬는 자세: 무게를 한쪽에 싣고 허리를 튼다. 걷거나 싸울 때는 지금 동작 그대로
const T0 = m => { m.up.position.y += m.dh; };
function rest(m, s, k) { if (s.moving || s.spin || s.roll > 0 || s.dash) return; k = k === undefined ? 1 : k; m.legs[0].rotation.set(-.1 * k, -.25 * k, -.1 * k); m.legs[1].rotation.set(.14 * k, .3 * k, .16 * k); m.up.rotation.y += .16 * k; m.up.rotation.z += -.05 * k; m.head.rotation.y -= .12 * k; m.head.rotation.z += .06 * k; }
const legs0 = m => { for (const l of m.legs) l.rotation.set(0, 0, 0); };
const poseAxe = (m, s, k) => { legs0(m); poseHero(m, Object.assign({}, s, { swing: 0 })); T0(m); rest(m, s, k); if (s.swing > 0 && !s.spin && !(s.roll > 0)) strike(m, s, (a, h, p, q) => { m.legs[0].rotation.set(0, 0, 0); m.legs[1].rotation.set(0, 0, 0); heroAtk(a, h, p, q); }); };
const poseBow = (base) => (m, s) => { legs0(m); base(m, s); T0(m); if (!(s.swing > 0)) rest(m, s); };
return { TH, PI, add, G, S, mat, ball, dome, cyl, cone, torus, lathe, limb, horn, lerp, V, CL, mix, tint, fadeY, lock, cloth, cloak, face, eye, brow, blush, mouth, hand, body4, cap, bow, quiver, poseAxe, poseBow, sin, cos };
})();

(() => {
'use strict';
const K = window.K4; if (!K) return;
const { TH, PI, add, G, S, mat, ball, dome, cyl, cone, torus, lathe, limb, horn, lerp, CL, mix, tint, fadeY, lock, cloth, cloak, face, eye, brow, blush, mouth, body4, cap, bow, quiver, poseAxe, poseBow, sin, cos } = K, H3 = window.H3;
const OLD = {}; for (const n of ['elf', 'fairy', 'wolf']) OLD[n] = H3.defs0 ? H3.defs0[n][1] : H3.defs[n].pose; const old = n => OLD[n];
const GOLD = 0xf2b844, STEEL = 0xaab6c8, elfPose = poseBow(old('elf')), axe0 = m => { const h = H3.kit.buildHero(); m.R.f.add(h.axe); m.axe = h.axe; m.edge = h.edge; };
const torso = (up, c, c2, k, sz) => add(up, fadeY(lathe([[.001, -.06], [.2, -.03], [.15, .2], [.2, .42], [.225, .55], [.15, .67], [.07, .73]].map(p => [p[0] * (k || 1), p[1]])), c, c2 || c), 0, null, { s: [1, 1, sz || .74] });
// 앞머리: [가르마에서 끝까지의 가로 자리, 길이, 폭]
const back = (m, r, c1, c2, hi, n, len, sp, w, o) => { o = o || {}; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) / ((n - 1) / 2), j = i % 2, l = len * (1 - Math.abs(x) * .22) * (j ? 1 : .88), a = PI + x * 1.35, R = r * 1.0; add(m.mane, lock([[sin(a) * R * .55, r * .5, cos(a) * R * .55], [sin(a) * R * 1.06, -r * .1, cos(a) * R * .95], [sin(a) * R * (1.02 + sp * .4), -r * .9 - l * .3, cos(a) * R * .95 - .04], [sin(a) * R * (.8 + sp) + (o.wx || 0), -r * .7 - l, cos(a) * R * .72 - .1 - (o.wz || 0)]], w * r, r * .13, j ? c1 : mix(c1, c2, .35).getHex(), c2, [0, 0, .1], j ? 0 : hi), 0); } };

const shadowFace = (c, sl) => g => { g.fillStyle = 'rgba(18,10,22,.93)'; g.fillRect(0, 0, 256, 128); const q = g.createLinearGradient(0, 122, 0, 172); q.addColorStop(0, 'rgba(18,10,22,.93)'); q.addColorStop(1, 'rgba(18,10,22,0)'); g.fillStyle = q; g.fillRect(0, 128, 256, 128); for (const k of [-1, 1]) { g.save(); g.translate(128 + k * 42, 142); g.scale(k * 1.45, 1.6); const u = g.createRadialGradient(0, 0, 0, 0, 0, 34); u.addColorStop(0, c + 'bb'); u.addColorStop(1, c + '00'); g.fillStyle = u; g.fillRect(-36, -36, 72, 72); g.fillStyle = c; g.beginPath(); g.moveTo(-15, 5); g.quadraticCurveTo(0, -11, 20, -9 - sl); g.quadraticCurveTo(10, 9, -15, 5); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(2, -2, 6, 3.6, -.2, 0, 7); g.fill(); g.restore(); } mouth(g, 188, 7, '#8a4a48'); };
const SZ = 0.88; // 크기. 여기만 바꾸면 다섯 종족이 함께 커지고 작아진다
H3.def('elf', () => {
  const H = 0xe8ecf4, H2 = 0x8a94b4, SK = 0xe8d0c4, GR = 0x3a5a48, GD = 0x18281f, r = .41, m = body4({ dh: .06, sk: SK, leg: 0x3a3430, boot: 0x54402f, boot2: 0x2c2018, cuff: 0x7a6248, bh: .62, lw: .13, lx: .14, sl: 0x4a5a4c, fl: 0x4a5a4c, gl: 0x5c4430, gl2: 0x33251a, tr: 0x9a7a4a, hd: 0x4c3a2c, ar: .86, sx: .28, sy: .6, hy: 1.12, hr: r, jaw: .22 }), { up, head } = m;
  torso(up, 0x4a5a4c, 0x2c3830, 1.05); add(up, cloth({ top: .19, bot: .4, len: .5, n: 8, amp: .035, sz: .86, c: 0x5a6a50, c2: 0x263024, jag: .14 }), 0, [0, .08, 0]); add(up, cyl(.185, .195, .1, 18), 0x4c3424, [0, .1, 0], { s: [1, 1, .8] }); add(up, ball(.05, 10, 8), 0xc8a45a, [0, .1, .16], { s: [1, 1, .5] }); for (const q of [-.12, .12]) add(up, cone(.035, .14, 5), 0xf0e6d0, [q, .0, .19], { r: [PI, 0, 0] });
  add(up, cloth({ top: .15, bot: .44, len: .4, n: 8, amp: .035, sz: .86, c: 0x4c7458, c2: 0x1e3428, jag: .12, pow: .7 }), 0, [0, .76, 0]);
  cloak(m, { a: [PI - 1.45, PI + 1.45], top: .26, bot: .6, len: 1.12, n: 6, amp: .065, sz: .74, back: .2, jag: .2, c: 0x426a50, c2: 0x15241c });
  face(head, r, 'eD', shadowFace('#5affd0', 4)); for (const k of [-1, 1]) { add(head, lock([[k * r * .55, .1, r * .8], [k * r * .78, -.2, r * .84], [k * r * .6, -.72, r * .72]], .085, .045, H, H2, [0, 0, 0]), 0); add(head, lock([[k * r * .75, .1, r * .6], [k * r * 1.0, -.22, r * .62], [k * r * .92, -.56, r * .56]], .07, .04, H, H2, [0, 0, 0]), 0); }
  // 깊은 두건과 나뭇가지 뿔
  const hd = new TH.SphereGeometry(r * 1.24, 36, 22, 0, PI * 2, 0, PI * .7); tint(hd, (x, y, z) => mix(0x5a8a68, 0x1c3226, .55 - y / r * .5)); add(head, hd, 0, [0, .04, -.06], { r: [-.95, 0, 0], s: [1, 1.04, 1.02], two: true }); add(head, lock([[0, r * 1.05, .05], [0, r * 1.05, -r * .8], [0, r * .5, -r * 1.75]], .22, .14, 0x4c7458, 0x1c3226, [0, 0, 0]), 0); add(head, torus(r * 1.02, .03), 0x9a7a4a, [0, -.0, .16], { r: [-.12, 0, 0], s: [1, 1.02, 1], noLine: true });
  for (const k of [-1, 1]) { add(head, horn([[k * .22, r * .95, .02], [k * .34, r * 1.45, -.02], [k * .5, r * 1.8, .04]], .04, 10, .3), 0x8a6a4c); add(head, horn([[k * .32, r * 1.38, -.02], [k * .48, r * 1.4, .06], [k * .58, r * 1.56, .1]], .028, 8, .3), 0x8a6a4c); add(head, lock([[k * .46, r * 1.75, .04], [k * .56, r * 1.88, .06], [k * .64, r * 1.84, .1]], .045, .015, 0x6ad8a0, 0x2a7a58, [0, 0, 0]), 0); }
  quiver(up, 0x54402f, 0x5affd0); bow(m, 0x5a4636, 0x3a8a68); return m;
}, elfPose, 1.02 * SZ, true);

H3.def('hero', () => {
  const H = 0x8a2c1c, H2 = 0x3a0e0c, SK = 0xc88a64, SD = 0x9a6044, r = .4, FU = 0x5c5660, FU2 = 0x26222c, m = body4({ dh: .06, sk: SK, leg: 0x3a3238, boot: 0x4a3a34, boot2: 0x241c1c, cuff: FU, bh: .6, lw: .175, lx: .19, sl: SK, fl: SK, gl: 0x4a4450, gl2: 0x28242e, tr: 0x8a7a5a, hd: SK, ar: 1.24, sx: .44, sy: .6, hy: 1.12, hr: r, jaw: .1, nk: 1.3 }), { up, head } = m;
  add(up, tint(lathe([[.001, -.06], [.27, -.03], [.26, .18], [.32, .42], [.34, .54], [.22, .68], [.09, .74]]), (x, y) => mix(SD, SK, y * 1.6)), 0, null, { s: [1, 1, .76] }); for (const k of [-1, 1]) add(up, ball(.17, 16, 12), SK, [k * .14, .5, .16], { s: [1, .7, .5], noLine: true });
  for (const y of [.36, .24]) for (let i = 0; i < 3; i++) add(up, torus(.085, .02, PI * .7), 0x8a1c1c, [(i - 1) * .15, y, .235 - Math.abs(i - 1) * .03], { r: [0, (i - 1) * .4, .4], noLine: true });
  add(up, cloth({ top: .28, bot: .46, len: .46, n: 8, amp: .045, sz: .86, c: 0x4a3a40, c2: 0x201820, jag: .2 }), 0, [0, .06, 0]); add(up, cyl(.285, .295, .13, 20), 0x30222a, [0, .07, 0], { s: [1, 1, .82] }); add(up, ball(.1, 14, 10), 0xe8dcc4, [0, .06, .24], { s: [1, 1, .7] }); for (const k of [-1, 1]) add(up, ball(.028, 8, 6), 0x1a1014, [k * .036, .07, .305], { noLine: true });
  // 어깨를 덮은 커다란 털가죽
  for (let j = 0; j < 2; j++) for (let i = 0; i < 17; i++) { const a = (i + j * .5) / 17 * PI * 2, R = j ? 1.18 : .88; add(up, lock([[sin(a) * .2, .78 - j * .06, cos(a) * .15 - .03], [sin(a) * .46 * R, .84 - j * .12, cos(a) * .32 * R - .04], [sin(a) * .62 * R, .56 - j * .2, cos(a) * .42 * R - .04]], .125, .07, j ? 0x4a444e : FU, FU2, [0, .4, 0]), 0); }
  cloak(m, { a: [PI - 1.4, PI + 1.4], top: .4, bot: .74, len: 1.14, n: 6, amp: .08, sz: .68, back: .22, jag: .26, c: 0x5a1c24, c2: 0x1c0a10 });
  face(head, r, 'bD', shadowFace('#ff9a3c', 6)); for (let i = 0; i < 7; i++) { const x = (i - 3) / 3; add(head, lock([[x * r * .72, -.16 - (1 - x * x) * .1, r * (.55 + .4 * (1 - x * x))], [x * r * .8, -.36, r * (.6 + .4 * (1 - x * x))], [x * .16, -.66 - (1 - x * x) * .2, r * .8]], .085, .055, H, H2, [0, -.1, 0]), 0); }
  back(m, r, H, H2, 0, 9, .55, .4, .34, { wz: .1 });
  // 늑대 머리뼈 투구
  const BO = 0xeee2ca, B2 = 0xa89478; add(head, tint(new TH.SphereGeometry(r * 1.2, 30, 18, 0, PI * 2, 0, PI * .52), (x, y) => mix(B2, BO, y * 3)), 0, [0, .13, -.06], { r: [-.3, 0, 0], s: [1, .95, 1.04] }); add(head, fadeY(limb(.2, .15, .34), BO, B2), 0, [0, .4, .28], { r: [-1.5, 0, 0], s: [1.1, .8, .8] }); for (const k of [-1, 1]) { add(head, ball(.085, 12, 9), 0x1a1016, [k * .2, .42, .33], { s: [1.2, .8, .6], r: [0, k * .4, k * .3], noLine: true }); add(head, ball(.03, 8, 6), 0x1a1016, [k * .05, .5, .73], { noLine: true }); for (let i = 0; i < 4; i++) add(head, cone(.032, .13 - (i % 2) * .04, 6), 0xfff6e0, [k * (.13 + i * .045), .27 - i * .02, .64 - i * .11], { r: [PI, 0, 0] });
    add(head, tint(horn([[0, 0, 0], [k * .28, .1, -.04], [k * .4, .38, -.02], [k * .22, .7, .06]], .1, 18), (x, y) => mix(0x6a5a5a, 0x1e181e, y * 1.7)), 0, [k * r * .85, .34, -.08]); add(head, lock([[k * r * .9, .2, -.1], [k * r * 1.3, .1, -.16], [k * r * 1.4, -.24, -.14]], .14, .07, FU, FU2, [0, 0, 0]), 0); }
  axe0(m); return m;
}, (m, s) => poseAxe(m, s, 1.1), 1.08 * SZ, true, m => [[m.axe, [0, .55, 0], [0, 1.5, 0]]]);

const box = (x, y, z) => new TH.BoxGeometry(x, y, z);
const BRASS = 0xb8924a, BONE = 0xeee0c4;
// 그늘진 얼굴: 눈만 빛난다. y는 그늘이 끝나는 높이
const shade = (c, sl, o) => g => { o = o || {}; const y = o.y || 122; g.fillStyle = 'rgba(18,10,22,.93)'; g.fillRect(0, 0, 256, y); const q = g.createLinearGradient(0, y, 0, y + 52); q.addColorStop(0, 'rgba(18,10,22,.93)'); q.addColorStop(1, 'rgba(18,10,22,0)'); g.fillStyle = q; g.fillRect(0, y, 256, 256 - y); for (const k of [-1, 1]) { g.save(); g.translate(128 + k * 43, o.ey || 142); g.scale(k * (o.w || 1.5), o.h || 1.7); const u = g.createRadialGradient(0, 0, 0, 0, 0, 34); u.addColorStop(0, c + 'cc'); u.addColorStop(1, c + '00'); g.fillStyle = u; g.fillRect(-36, -36, 72, 72); g.fillStyle = c; g.beginPath(); if (o.round) g.ellipse(2, -1, 12, 11, 0, 0, 7); else { g.moveTo(-15, 5); g.quadraticCurveTo(0, -11, 20, -9 - sl); g.quadraticCurveTo(10, 9, -15, 5); } g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(2, -2, 6, o.round ? 6 : 3.6, -.2, 0, 7); g.fill(); g.restore(); } if (!o.nm) mouth(g, 190, 6, '#8a4a58'); };

// ── 요정: 시든 꽃두건, 나방 날개, 가시 지팡이 ──
H3.def('fairy', () => { const r = .42, SK = 0xe8d4d8, P1 = 0x7a4a86, P2 = 0x33203f, H = 0xf0b8d8, H2 = 0xa0609a, m = body4({ dh: -.04, sk: SK, leg: 0x4a3452, boot: 0x3c2c44, boot2: 0x1e1626, cuff: 0x8a9a5a, bh: .55, lw: .105, lx: .115, sl: 0x5a3a66, fl: SK, gl: 0x4a5a3a, gl2: 0x2a3424, tr: 0x9ab05a, hd: SK, ar: .72, sx: .245, sy: .57, hy: 1.08, hr: r, jaw: .22 }), { up, head } = m;
  add(up, fadeY(lathe([[.001, -.06], [.17, -.03], [.13, .18], [.18, .42], [.2, .54], [.12, .65], [.06, .7]]), P1, P2), 0, null, { s: [1, 1, .78] });
  for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const a = (i + j * .5) / 9 * PI * 2, R = j ? 1 : 1.2; add(up, lock([[sin(a) * .13, .12, cos(a) * .11], [sin(a) * .3 * R, -.04, cos(a) * .26 * R], [sin(a) * .36 * R, -.34 - (j ? 0 : .12), cos(a) * .31 * R]], .1, .022, j ? 0xa05a9a : P1, j ? 0x4a2a56 : 0x1e1428, [0, .1, 0]), 0); } add(up, cyl(.145, .15, .06, 16), 0x6a7a42, [0, .12, 0], { s: [1, 1, .82] });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; add(up, lock([[sin(a) * .08, .66, cos(a) * .07], [sin(a) * .2, .7, cos(a) * .17], [sin(a) * .3, .52, cos(a) * .25]], .07, .02, 0x7a8a4a, 0x343e26, [0, .4, 0]), 0); }
  face(head, r, 'fD', shade('#ff7ae0', 0, { round: 1, y: 116, w: 1.35, h: 1.55 }));
  for (const k of [-1, 1]) { add(head, lock([[k * r * .5, .12, r * .82], [k * r * .8, -.16, r * .84], [k * r * .72, -.62, r * .7], [k * r * .5, -.84, r * .74]], .085, .045, H, H2, [0, 0, 0]), 0); add(head, lock([[k * r * .74, .1, r * .62], [k * r * 1.05, -.2, r * .6], [k * r * 1.0, -.6, r * .5]], .07, .04, H, H2, [0, 0, 0]), 0); }
  // 거꾸로 쓴 꽃송이 두건: 꽃잎 끝이 이마와 어깨로 처진다
  add(head, tint(new TH.SphereGeometry(r * 1.2, 34, 20, 0, PI * 2, 0, PI * .66), (x, y) => mix(0x9a5aa0, 0x2e1a3a, .5 - y / r * .5)), 0, [0, .05, -.05], { r: [-.85, 0, 0], two: true }); for (let i = 0; i < 9; i++) { const a = (i - 4) * .56; if (Math.abs(i - 4) < 1) continue; add(head, lock([[sin(a) * r * .5, r * 1.12, cos(a) * r * .4 - .05], [sin(a) * r * 1.2, r * .74, cos(a) * r * 1.12 - .05], [sin(a) * r * 1.5, r * (.05 + (Math.abs(a) < 1 ? .25 : -.25)), cos(a) * r * 1.35 - .05]], .16, .03, 0xb06ab0, 0x3a2048, [0, 0, 0]), 0); }
  add(head, horn([[0, r * 1.12, -.08], [.02, r * 1.5, -.16], [.12, r * 1.75, -.1]], .05, 10, .4), 0x5a6a3a); for (const k of [-1, 1]) { add(head, horn([[k * .12, r * 1.05, .12], [k * .2, r * 1.5, .22], [k * .36, r * 1.62, .34]], .018, 9, .8), 0x4a5a34); add(head, ball(.05, 10, 8), mat(0xff9ae8, 1), [k * .37, r * 1.63, .35]); }
  // 나방 날개
  const wing = k => { const g = G(up, k * .08, .46, -.18); const leaf = (l, w, r2, c, c2, e) => { const q = S(g, 0, 0, 0); q.rotation.set(0, k * .35, k * r2); add(q, tint(lock([[0, 0, 0], [k * .02, l * .5, 0], [0, l, 0]], w, .02, c, c2, [0, 0, 5]), (x, y) => mix(c, c2, Math.abs(y / l - .35) * 1.7)), 0); add(q, ball(.1 * e, 14, 10), 0x1a1020, [0, l * .52, .02], { s: [1, 1.2, .2], noLine: true }); add(q, ball(.06 * e, 12, 9), mat(0xffa8ea, 1), [0, l * .52, .03], { s: [1, 1.2, .3] }); add(q, ball(.06 * e, 12, 9), mat(0xffa8ea, 1), [0, l * .52, -.03], { s: [1, 1.2, .3] }); }; leaf(1.2, .3, -.95, 0x9a7aa8, 0x3a2a4a, 1.3); leaf(.85, .24, -2.0, 0x7a5a8a, 0x2a1c38, 1); return g; }; m.wl = wing(1); m.wr = wing(-1);
  const w = m.axe = G(m.R.f, 0, -.35, 0); add(w, horn([[0, -.2, 0], [.03, .1, .02], [-.02, .4, 0], [.02, .66, 0]], .034, 14, .9), 0x4a3a34); for (let i = 0; i < 4; i++) add(w, cone(.022, .09, 5), 0x6a5a48, [(i % 2 ? 1 : -1) * .045, .02 + i * .13, 0], { r: [0, 0, (i % 2 ? -1 : 1) * 1.2] }); for (const k of [-1, 1]) add(w, horn([[0, .58, 0], [k * .18, .7, 0], [k * .16, .94, 0], [k * .02, 1.02, 0]], .026, 10, .4), 0x4a3a34); for (let i = 0; i < 5; i++) { const a = i * PI * .4; add(w, cone(.05, .16, 4), m.edge, [sin(a) * .075, .8 + cos(a) * .075, 0], { s: [1, 1, .6], r: [0, 0, -a] }); } add(w, ball(.065), mat(0xffc8f4, 1), [0, .8, 0]); return m;
}, (m, s) => { for (const l of m.legs) l.rotation.set(0, 0, 0); old('fairy')(m, s); m.up.position.y += m.dh; }, .94 * SZ, true, m => [[m.axe, [0, .5, 0], [0, 1.0, 0]]]);

// ── 드워프: 갱도의 유령 같은 철가면, 그을린 땋은 수염, 등불 ──
H3.def('dwarf', () => { const r = .42, B = 0x9a4a22, B2 = 0x33140e, IR = 0x4c505e, ID = 0x20222c, CP = 0xa8703c, m = body4({ dh: -.16, sk: 0xb88a6c, leg: 0x33303a, boot: IR, boot2: ID, cuff: CP, bh: .62, lw: .185, lx: .22, sl: 0x3a3642, fl: 0x3a3642, gl: IR, gl2: ID, tr: CP, hd: 0x3c2c24, ar: 1.42, hq: 1.29, sx: .5, sy: .54, hy: .98, hr: r, jaw: 0, nk: 1.4 }), { up, head } = m;
  add(up, fadeY(lathe([[.001, -.12], [.4, -.09], [.43, .14], [.42, .38], [.32, .56], [.12, .68]]), IR, ID), 0, null, { s: [1, 1, .82] }); for (const y of [.36, .2]) add(up, torus(.43, .022), CP, [0, y, 0], { r: [PI / 2, 0, 0], s: [1, .83, 1], noLine: true }); add(up, cloth({ top: .4, bot: .52, len: .36, n: 9, amp: .035, sz: .86, jag: .12, c: 0x4a3a34, c2: 0x1e1816 }), 0, [0, .02, 0]); add(up, cyl(.43, .435, .12, 24), 0x2e2220, [0, .02, 0], { s: [1, 1, .86] }); add(up, box(.2, .16, .06), CP, [0, .02, .37]);
  add(up, box(.15, .2, .15), mat(0xffb84a, 1), [.36, -.14, .24]); for (const q of [-1, 1]) add(up, box(.19, .04, .19), 0x33261e, [.36, -.14 + q * .11, .24]); for (const q of [-1, 1]) add(up, cyl(.012, .012, .2, 5), 0x33261e, [.36 + q * .08, -.14, .32]);
  for (const [a, k] of [[m.L.s, 1], [m.R.s, -1]]) { const p = S(a, k * .03, .05, 0); p.rotation.z = k * -.4; for (let i = 0; i < 2; i++) { add(p, dome(.27 - i * .03), i ? 0x3a3e4a : 0x626878, [k * i * .08, -i * .1, 0], { s: [1, .8, 1.05] }); add(p, torus(.27 - i * .03, .022), CP, [k * i * .08, -i * .1, 0], { r: [PI / 2, 0, 0], s: [1, 1.05, 1], noLine: true }); } add(p, cone(.05, .2, 7), 0x8a8e9c, [0, .28, 0]); }
  cloak(m, { a: [PI - 1.35, PI + 1.35], top: .38, bot: .64, len: .92, n: 6, amp: .06, sz: .74, back: .16, jag: .22, c: 0x33485e, c2: 0x10161f });
  face(head, r, 'dwD', shade('#7ad8ff', 3, { y: 160, ey: 140, w: 1.35, h: 1.5, nm: 1 }));
  for (let i = 0; i < 9; i++) { const x = (i - 4) / 4, q = 1 - x * x; add(head, lock([[x * r * .86, -.12 - q * .1, r * (.42 + .52 * q)], [x * r * .95, -.32 - q * .08, r * (.5 + .58 * q)], [x * r * .62, -.62 - q * .18, r * (.5 + .5 * q)]], .115, .07, B, B2, [0, -.1, 0]), 0); } for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) add(head, ball(.085 - i * .008, 12, 9), i % 2 ? B : 0x6a2c18, [k * (.17 + i * .012), -.66 - i * .1, .38 + i * .01]); add(head, torus(.06, .028), CP, [k * .21, -1.02, .41], { r: [PI / 2, 0, 0] }); add(head, lock([[k * .02, -.12, r * 1.02], [k * r * .5, -.13, r * 1.02], [k * r * .95, -.02, r * .66]], .06, .045, 0xb85c2c, B, [0, 0, 0]), 0); }
  add(m.mane, ball(r), B2, [0, -.05, -.02], { s: [1.04, .95, .9] });
  // 챙이 낮은 철투구와 코가리개, 부러진 뿔 하나
  add(head, tint(new TH.SphereGeometry(r * 1.2, 32, 18, 0, PI * 2, 0, PI * .54), (x, y) => mix(ID, 0x767c8e, y * 2)), 0, [0, .1, -.04], { r: [-.12, 0, 0] }); add(head, torus(r * 1.2, .055), CP, [0, .1, -.04], { r: [PI / 2 - .12, 0, 0] }); add(head, torus(r * 1.17, .04, PI), CP, [0, .1, -.04], { r: [0, PI / 2, .12], noLine: true }); add(head, box(.09, .3, .05), CP, [0, .06, r * 1.18], { r: [.1, 0, 0] });
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .5; if (i === 3) continue; add(head, ball(.025, 6, 5), 0xd8a868, [sin(a) * r * 1.26, .14, cos(a) * r * 1.26 - .04], { noLine: true }); } for (const k of [-1, 1]) add(head, tint(horn(k > 0 ? [[0, 0, 0], [.16, .04, 0], [.22, .14, .02]] : [[0, 0, 0], [-.26, .04, 0], [-.38, .28, .02], [-.28, .54, .1]], .095, 14, k > 0 ? .75 : .05), (x, y) => mix(0xb8a488, 0x4a3a34, 1 - y * 2)), 0, [k * r * 1.04, .26, -.05]);
  const w = m.axe = G(m.R.f, 0, -.36, 0); add(w, cyl(.05, .055, 1.5, 10), 0x4a3428, [0, .35, 0]); for (const y of [-.1, .04, .18]) add(w, torus(.06, .022), 0x8a7454, [0, y, 0], { r: [PI / 2, 0, 0], noLine: true }); add(w, ball(.08), CP, [0, -.43, 0]); add(w, box(.86, .44, .44), 0x4a4e5c, [0, 1.1, 0]); for (const k of [-1, 1]) { add(w, box(.1, .54, .54), CP, [k * .28, 1.1, 0]); add(w, box(.14, .5, .5), m.edge, [k * .47, 1.1, 0]); } for (const z of [-1, 1]) add(w, box(.05, .26, .02), mat(0x8ae0ff, 1), [0, 1.1, z * .23]); add(w, cone(.08, .24, 6), 0x767c8e, [0, 1.42, 0]); return m;
}, (m, s) => poseAxe(m, s, .6), .96 * SZ, true, m => [[m.axe, [0, .6, 0], [0, 1.4, 0]]]);

// ── 늑대인간: 해진 붉은 두건을 뒤집어쓴 늑대 ──
H3.def('wolf', () => { const r = .4, F = 0x4c4e5e, F2 = 0x1c1c28, F3 = 0x9a9cac, R1 = 0x7e2228, R2 = 0x3a0c16, m = body4({ dh: .0, sk: F, leg: 0x3a3038, boot: F, boot2: F2, cuff: 0x5a5c6c, bh: .5, lw: .155, lx: .19, sl: F, fl: F, gl: 0x3c3e4c, gl2: F2, tr: 0x5a5c6c, hd: 0x33343f, ar: 1.24, hq: 1.25, sx: .43, sy: .62, hy: 1.08, hr: r, jaw: 0, nk: 1.5, cy: .8 }), { up, head } = m;
  add(up, fadeY(lathe([[.001, -.08], [.24, -.05], [.21, .16], [.32, .44], [.35, .57], [.22, .72], [.08, .78]]), F, F2), 0, null, { s: [1, 1, .8] }); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const x = (i - 2) * .1 * (1 - j * .18); add(up, lock([[x, .62 - j * .13, .2], [x * 1.05, .52 - j * .13, .3 - Math.abs(x) * .3], [x * .9, .38 - j * .13, .26 - Math.abs(x) * .3]], .07, .035, F3, 0x5c5e6e, [0, .5, 0]), 0); }
  add(up, cloth({ top: .25, bot: .4, len: .42, n: 7, amp: .04, sz: .85, jag: .2, c: 0x4a3a34, c2: 0x1c1416 }), 0, [0, .06, 0]); add(up, cyl(.255, .262, .1, 18), 0x2e2220, [0, .06, 0], { s: [1, 1, .84] }); add(up, ball(.07, 12, 9), BONE, [0, .05, .22], { s: [1, 1, .7] }); for (const q of [-.14, .14]) add(up, cone(.03, .15, 5), BONE, [q, -.05, .22], { r: [PI, 0, 0] });
  for (const a of [m.L, m.R]) for (let i = 0; i < 6; i++) { const b = i / 6 * PI * 2; add(a.f, lock([[cos(b) * .08, .06, sin(b) * .08], [cos(b) * .17, -.08, sin(b) * .17], [cos(b) * .16, -.28, sin(b) * .16]], .06, .03, i % 2 ? F : 0x5c5e6e, F2, [0, 0, 0]), 0); }
  // 붉은 두건과 찢어진 망토
  add(up, cloth({ top: .17, bot: .5, len: .42, n: 9, amp: .04, sz: .84, jag: .16, c: R1, c2: R2, pow: .65 }), 0, [0, .82, 0]); cloak(m, { a: [PI - 1.35, PI + 1.35], top: .3, bot: .62, len: 1.06, n: 6, amp: .07, sz: .72, back: .24, jag: .28, c: R1, c2: 0x260810 }); add(up, ball(.06, 10, 8), BRASS, [0, .76, .27]);
  face(head, r, 'wD', shade('#ffc83c', 7, { y: 150, ey: 122, w: 1.4, h: 1.5, nm: 1 }));
  add(head, fadeY(limb(.17, .115, .34), 0x6a6c7c, F), 0, [0, -.06, .26], { r: [-1.42, 0, 0], s: [1, 1, .82] }); add(head, limb(.12, .08, .26), F3, [0, -.17, .26], { r: [-1.38, 0, 0], s: [1, 1, .7] }); add(head, ball(.06, 12, 9), 0x120c10, [0, .0, .73]); for (const k of [-1, 1]) { for (const [x, z] of [[.06, .66], [.09, .54]]) add(head, cone(.022, .09, 5), 0xfff6e4, [k * x, -.16, z], { r: [PI, 0, 0] }); for (let i = 0; i < 3; i++) add(head, lock([[k * r * .7, -.02 - i * .1, r * .66], [k * r * 1.0, -.1 - i * .11, r * .66], [k * r * (1.2 - i * .12), -.28 - i * .12, r * .56]], .08, .04, 0x6a6c7c, F2, [0, 0, 0]), 0); }
  add(head, tint(new TH.SphereGeometry(r * 1.24, 34, 20, 0, PI * 2, 0, PI * .7), (x, y) => mix(0x9a2a30, R2, .5 - y / r * .5)), 0, [0, .05, -.07], { r: [-.92, 0, 0], two: true }); add(head, lock([[0, r * 1.05, .0], [0, r * 1.05, -r * .85], [0, r * .4, -r * 1.7]], .2, .13, 0x8c262c, R2, [0, 0, 0]), 0);
  for (const k of [-1, 1]) { add(head, tint(cone(.13, .46, 10), (x, y) => mix(F2, 0x6a6c7c, y * 2 + .4)), 0, [k * .24, r * 1.32, -.02], { r: [-.1, 0, k * -.24], s: [1, 1, .55] }); add(head, cone(.075, .3, 8), 0x9a6a72, [k * .238, r * 1.27, .045], { r: [-.1, 0, k * -.24], s: [1, 1, .35], noLine: true }); add(head, torus(.125, .035), R1, [k * .215, r * 1.0, .0], { r: [PI / 2 - .1, k * .3, 0], s: [1, .7, 1] }); }
  for (const a of [m.L, m.R]) for (let i = -1; i < 3; i++) add(a.f, horn([[i * .07 - .035, -.42, .06], [i * .08 - .035, -.58, .13], [i * .08 - .035, -.74, .07]], .042, 8), m.edge);
  m.tail = G(up, 0, 0, -.24); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; add(m.tail, lock([[0, .02, 0], [cos(a) * .11, .02 + sin(a) * .09, -.34], [cos(a) * .05, .26 + sin(a) * .06, -.72]], .1, .06, i % 2 ? F : 0x6a6c7c, F3, [0, 0, -.3]), 0); } m.axe = G(m.R.f, 0, 0, 0); return m;
}, poseBow((m, s) => old('wolf')(m, s)), 1.02 * SZ, true, (m, s) => (s.hit === 0 ? [m.R] : s.hit === 1 ? [m.L] : [m.R, m.L]).map(a => [a.f, [0, -.4, .05], [0, -.95, .1]]));
})();
