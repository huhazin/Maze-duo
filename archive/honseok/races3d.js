// 고를 수 있는 종족의 모형: 엘프, 요정, 드워프, 늑대인간. 뼈대는 야만전사와 같아 poseHero의 동작을 나눠 쓴다.
(() => {
'use strict';
const H3 = window.H3; if (!H3 || !H3.ok) return;
const { TH, PI, add, G, S, mat, ball, dome, cyl, cone, torus, lathe, limb, horn, cape, eyes, lerp, ease, part, strike, leap, HITP, heroAtk, poseHero, ramp } = H3.kit;
const sin = Math.sin, cos = Math.cos, GOLD = 0xf0b03c, WOOD = 0x7a4c2a, STEEL = 0x9aa6b6, BONE = 0xf4ead2, LEA = 0x5b3620;
const box = (x, y, z) => new TH.BoxGeometry(x, y, z);

// 공통 뼈대. o: sk 살색, leg 다리색, boot 신발색, lk 다리 굵기, sx 어깨 너비, ar 팔 굵기, sl 소매색, gl 손목색, hy 머리 높이
function frame(o) {
  const root = new TH.Group(), tilt = G(root, 0, 0.95, 0), body = G(tilt, 0, -0.95, 0), m = { root, tilt, body };
  m.legs = [-1, 1].map(k => { const l = G(body, k * (o.lx || 0.19), 0.78, 0), q = o.lk || 0.8; add(l, limb(0.19 * q, 0.16 * q, 0.32), o.leg); add(l, limb(0.19 * q, 0.17 * q, 0.2), o.boot, [0, -0.38, 0]); add(l, ball(0.18 * q), o.boot, [0, -0.66, 0.07], { s: [0.95, 0.62, 1.4] }); return l; });
  const up = m.up = G(body, 0, 0.82, 0); m.cape = G(up, 0, o.cy || 0.76, -0.14);
  const arm = k => { const s = G(up, k * (o.sx || 0.44), o.sy || 0.66, 0), q = o.ar || 0.72; add(s, ball(0.22 * q), o.sl); add(s, limb(0.185 * q, 0.15 * q, 0.32), o.sl, [k * 0.02, -0.04, 0]); const f = G(s, k * 0.04, -0.42, 0); add(f, limb(0.16 * q, 0.135 * q, 0.22), o.sk); add(f, cyl(0.185 * q, 0.165 * q, 0.22), o.gl, [0, -0.13, 0]); add(f, ball(0.16 * q), o.sk, [0, -0.35, 0]); return { s, f }; };
  m.L = arm(1); m.R = arm(-1);
  const head = m.head = G(up, 0, o.hy || 1.18, 0.05); if (o.hd !== 0) add(head, ball(o.hd || 0.43, 32, 24), o.sk, null, { s: [1, 0.95, 0.94] });
  m.mane = G(head, 0, 0, -0.1); m.edge = new TH.MeshToonMaterial({ color: 0xffffff, gradientMap: ramp, emissive: 0, emissiveIntensity: 0.3 });
  return m;
}
const face = (h, c, y) => { eyes(h, 0.155, y || -0.02, 0.385, c, 1.5); for (const k of [-1, 1]) add(h, ball(0.065), 0xf59a8c, [k * 0.265, -0.13, 0.31], { s: [1.1, 0.6, 0.4], noLine: true }); add(h, torus(0.055, 0.016, PI), 0xa84a3a, [0, -0.13, 0.4], { r: [0.2, 0, PI], noLine: true }); };
const cloak = (m, a, b, l, c, q) => { add(m.cape, cape(a, b, l, 0.55, q), c, null, { noLine: true, two: true }); add(m.cape, cape(a + 0.035, b + 0.045, l + 0.05, 0.57, q), 0x1d120d, null, { noLine: true }); };

// ── 엘프: 긴 금발, 초록 망토, 활 ──
H3.def('elf', () => {
  const G1 = 0x3f8a52, G2 = 0x2c6440, H = 0xf4dc92, m = frame({ sk: 0xf8d8b8, leg: 0xe8dcc0, boot: 0x7a5230, sl: 0xf2ead6, gl: 0x7a5230 }), { up, head, mane } = m;
  add(up, lathe([[0.001, -0.02], [0.27, 0.0], [0.22, 0.2], [0.3, 0.52], [0.27, 0.72], [0.001, 0.8]]), G1, null, { s: [1.08, 1, 0.86] });
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; add(up, ball(0.14, 14, 10), i % 2 ? G1 : G2, [sin(a) * 0.27, -0.12, cos(a) * 0.23], { s: [0.95, 1.9, 0.45], r: [-0.2 * cos(a), a, 0] }); }
  add(up, cyl(0.27, 0.28, 0.1), 0x6b4326, [0, 0.12, 0], { s: [1.02, 1, 0.86] }); add(up, ball(0.07), GOLD, [0, 0.12, 0.25], { s: [1, 1, 0.5] }); add(up, torus(0.3, 0.03), 0x6b4326, [0, 0.42, 0], { r: [PI / 2, -0.7, 0], s: [1, 0.86, 1] });
  add(up, torus(0.24, 0.07), G2, [0, 0.74, 0], { r: [PI / 2 - 0.12, 0, 0] }); add(up, ball(0.075), 0x6ae0c0, [0, 0.7, 0.28]); cloak(m, 0.36, 0.52, 1.1, G2);
  for (const k of [-1, 1]) add(head, horn([[k * 0.38, 0.0, 0.02], [k * 0.62, 0.12, -0.04], [k * 0.92, 0.3, -0.14]], 0.105, 12, 0.06), 0xf8d0ac);
  face(head, 0x3a9a5a); for (const k of [-1, 1]) add(head, cyl(0.02, 0.025, 0.15, 7), 0xd8b860, [k * 0.16, 0.13, 0.39], { r: [0, 0, PI / 2 + k * -0.12], noLine: true });
  add(head, dome(0.475), H, [0, 0.02, -0.03]); for (const [x, z, t] of [[-0.25, 0.3, 0.55], [-0.05, 0.38, 0.15], [0.2, 0.33, -0.5]]) add(head, ball(0.16, 14, 10), H, [x, 0.24, z], { s: [1.1, 0.7, 0.55], r: [0, 0, t] });
  add(head, torus(0.455, 0.025), GOLD, [0, 0.12, 0], { r: [PI / 2 - 0.1, 0, 0] }); add(head, ball(0.05), 0x6ae0c0, [0, 0.16, 0.46]); for (const k of [-1, 1]) add(head, ball(0.1, 12, 9), G1, [k * 0.44, 0.17, 0.1], { s: [0.4, 1.3, 0.8], r: [0.3, 0, k * -0.4] });
  add(mane, ball(0.43), H, [0, -0.04, -0.1], { s: [1.08, 1.02, 0.85] }); for (let i = 0; i < 9; i++) { const x = (i - 4) / 4; add(mane, horn([[x * 0.38, 0, -0.22], [x * 0.46, -0.42, -0.36], [x * 0.4, -0.95 + Math.abs(x) * 0.2, -0.36]], 0.13, 10, 0.1), i % 2 ? H : 0xe6c874); }
  for (const k of [-1, 1]) add(head, horn([[k * 0.4, 0.05, 0.12], [k * 0.46, -0.25, 0.16], [k * 0.38, -0.55, 0.14]], 0.075, 9, 0.12), H);
  const qv = S(up, -0.16, 0.5, -0.34); qv.rotation.z = 0.4; add(qv, cyl(0.13, 0.11, 0.7, 12), 0x7a5230); for (let i = 0; i < 4; i++) add(qv, cone(0.05, 0.16, 5), i % 2 ? 0xf2ead6 : 0x6ae0c0, [cos(i * 1.6) * 0.06, 0.44, sin(i * 1.6) * 0.06]);
  const w = m.axe = G(m.L.f, 0, -0.36, 0.03); for (const k of [-1, 1]) { add(w, horn([[0, 0, 0.15], [0, k * 0.4, 0.1], [0, k * 0.74, -0.16], [0, k * 0.86, -0.04]], 0.06, 14, 0.4), 0x9a6a3c); add(w, torus(0.055, 0.02), GOLD, [0, k * 0.42, 0.08], { r: [PI / 2, 0, 0], noLine: true }); add(w, cone(0.05, 0.2, 6), m.edge, [0, k * 0.9, -0.03], { r: [k > 0 ? 0 : PI, 0, 0] }); }
  add(w, cyl(0.07, 0.07, 0.24, 10), 0x5b3620, [0, 0, 0.15]); add(w, cyl(0.011, 0.011, 1.5, 5), 0xf8f4e4, [0, 0, -0.17], { noLine: true });
  m.arrow = G(w, 0, 0, 0); add(m.arrow, cyl(0.02, 0.02, 0.85, 6), 0xd8b888, [0, 0, 0.18], { r: [PI / 2, 0, 0] }); add(m.arrow, cone(0.055, 0.17, 6), STEEL, [0, 0, 0.66], { r: [PI / 2, 0, 0] });
  return m;
}, (m, s) => {
  const q = s.swing; poseHero(m, Object.assign({}, s, { swing: 0 })); const mv = s.moving ? 1 : 0; m.arrow.visible = !(q > 0) || 1 - q < (s.hit === 2 ? HITP : 0.18); m.axe.scale.setScalar(1);
  if (s.spin || s.roll > 0) return;
  m.L.s.rotation.set(-0.75 + sin(s.walk) * 0.2 * mv, 0, 0.3); m.L.f.rotation.set(-0.3, 0, 0); m.axe.rotation.set(0.85, 0, -0.25); m.R.s.rotation.set(-0.1 - sin(s.walk) * 0.45 * mv, 0, -0.3); m.R.f.rotation.set(-0.45, 0, 0);
  if (q > 0) strike(m, s, (m, h, p) => {
    const pull = ease(part(p, 0, h === 2 ? HITP : 0.17)), shot = h === 2 ? HITP : 0.18, snap = ease(part(p, shot, shot + 0.06)), rec = sin(part(p, shot, shot + 0.4) * PI);
    const aimed = (y, roll, rel, lean) => { m.axe.scale.setScalar(1 + 0.32 * pull * (1 - part(p, 0.6, 0.95))); m.up.rotation.set(lean, y, 0); m.head.rotation.set(-0.2, -y, 0); m.L.s.rotation.set(-1.5, -y, 0); m.L.f.rotation.set(0, 0, 0); m.axe.rotation.set(1.5, 0, roll); m.R.s.rotation.set(-1.35, 0.3, -0.5 - rel * 0.9); m.R.f.rotation.set(lerp(-1.9, -0.3, rel), 0, 0.4); m.cape.rotation.x = 0.4 + rel * 0.4; m.mane.rotation.x = 0.25; };
    if (h === 0) { aimed(-0.4 - 0.35 * pull * (1 - snap), -0.2, snap, -0.24 * pull * (1 - snap) + 0.3 * rec); if (s.run != null) { m.L.s.rotation.x -= 0.3 * rec; m.R.s.rotation.z -= 0.5 * pull * (1 - snap); return; } m.L.s.rotation.x -= 0.3 * rec; m.R.s.rotation.z -= 0.5 * pull * (1 - snap); m.tilt.position.z = 0.12 * pull * (1 - snap) - 0.5 * rec; m.tilt.position.y = 0.95 - 0.1 * pull * (1 - snap); m.legs[0].rotation.x = 0.7; m.legs[1].rotation.x = -0.65; } // 1타: 뒤로 밀리며 곧게 쏜다
    else if (h === 1) { const k = ease(part(p, 0.22, 0.7)); aimed(0.45, 1.35, snap, 0.35 - 0.3 * pull * (1 - snap)); m.R.s.rotation.z -= 0.5 * pull * (1 - snap); if (s.run != null) return; m.root.rotation.y = s.dir + k * PI * 2; m.tilt.position.y = 0.95 - 0.3 * sin(part(p, 0, 0.7) * PI); m.legs[0].rotation.x = 0.95; m.legs[1].rotation.x = -0.95; m.cape.rotation.x = 1.0; } // 2타: 활을 눕혀 낮게 쏘고 한 바퀴 돈다
    else { const k = part(p, 0, HITP - 0.05), rel = ease(part(p, HITP, HITP + 0.1)); aimed(0, 0, rel, 0.35); m.tilt.rotation.x = k < 1 ? -ease(k) * PI * 2 : 0; m.tilt.position.y = 0.95 + sin(part(p, 0, 0.78) * PI) * 1.75; m.tilt.position.z = -0.7 * part(p, 0, HITP); m.legs[0].rotation.x = -1.2; m.legs[1].rotation.x = 0.5; m.cape.rotation.x = 1.0; } // 3타: 뒤로 공중제비를 돌며 떠올라 쏜다
  });
  if (s.run != null && !(q > 0 && s.hit === 2 && 1 - q < 0.78)) { // 달리며 쏠 때: 허리 아래는 가는 쪽, 위는 적 쪽. 뒤로 물러날 때는 뒷걸음질
    let r = Math.atan2(sin(s.run - s.dir), cos(s.run - s.dir)), b = 1; if (Math.abs(r) > PI / 2 + 0.05) { r -= Math.sign(r) * PI; b = -1; } r *= 0.8;
    m.root.rotation.y += r; m.up.rotation.y -= r; m.legs[0].rotation.x = sin(s.walk) * 0.9 * b; m.legs[1].rotation.x = -sin(s.walk) * 0.9 * b;
  }
}, 0.94, true);

// ── 요정: 꽃잎 옷, 반짝이는 날개, 지팡이 ──
H3.def('fairy', () => {
  const P1 = 0xf08ac0, P2 = 0xc86ae0, H = 0xff9ad0, m = frame({ sk: 0xffe0cc, leg: 0xffe0cc, boot: 0x8ad87a, sl: 0xffe0cc, gl: 0x8ad87a, lk: 0.66, lx: 0.14, sx: 0.36, ar: 0.6, sy: 0.6, hd: 0.46, hy: 1.12 }), { up, head, mane } = m;
  add(up, lathe([[0.001, 0.0], [0.2, 0.02], [0.17, 0.2], [0.24, 0.46], [0.22, 0.62], [0.001, 0.68]]), P1); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; add(up, ball(0.17, 14, 10), i % 2 ? P1 : P2, [sin(a) * 0.26, -0.08, cos(a) * 0.26], { s: [0.95, 1.6, 0.35], r: [-0.65 * cos(a), a, 0.0] }); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; add(up, ball(0.09, 10, 8), 0x8ad87a, [sin(a) * 0.21, 0.63, cos(a) * 0.19], { s: [0.8, 0.5, 1.3], r: [0.5, a, 0] }); } add(up, cyl(0.185, 0.19, 0.07), 0x8ad87a, [0, 0.16, 0]);
  eyes(head, 0.17, -0.04, 0.41, 0x9a50e0, 1.7); for (const k of [-1, 1]) { add(head, ball(0.07), 0xff8aa8, [k * 0.29, -0.16, 0.335], { s: [1.1, 0.6, 0.4], noLine: true }); add(head, horn([[k * 0.4, 0.0, 0], [k * 0.56, 0.08, -0.03], [k * 0.68, 0.2, -0.08]], 0.09, 8, 0.1), 0xffd4bc); }
  add(head, torus(0.055, 0.016, PI), 0xc04a6a, [0, -0.15, 0.43], { r: [0.2, 0, PI], noLine: true });
  add(head, dome(0.505), H, [0, 0.0, -0.03]); for (const [x, z, t] of [[-0.29, 0.31, 0.6], [0, 0.42, 0], [0.29, 0.31, -0.6]]) add(head, ball(0.18, 14, 10), H, [x, 0.23, z], { s: [1, 0.75, 0.55], r: [0, 0, t] }); add(mane, ball(0.46), H, [0, -0.05, -0.09], { s: [1.08, 1, 0.86] });
  for (const k of [-1, 1]) { add(head, ball(0.2), H, [k * 0.46, 0.27, -0.12]); add(head, torus(0.11, 0.035), 0x8ad87a, [k * 0.42, 0.24, -0.11], { r: [0, 0.9 * k, 0] }); add(mane, horn([[k * 0.5, 0.24, 0], [k * 0.72, -0.1, -0.02], [k * 0.6, -0.5, 0.03], [k * 0.74, -0.72, 0.02]], 0.15, 14, 0.12), H); add(head, horn([[k * 0.1, 0.44, 0.1], [k * 0.15, 0.7, 0.16], [k * 0.28, 0.82, 0.26]], 0.025, 8, 0.7), 0x7a4a8a); add(head, ball(0.07), mat(0xfff0a0, 1), [k * 0.29, 0.84, 0.28]); }
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; add(head, ball(0.08, 10, 8), [0xffffff, 0xffe070][i % 2], [sin(a) * 0.44, 0.31, cos(a) * 0.44 - 0.02], { s: [1, 1, 0.6] }); }
  const wing = k => { const g = G(up, k * 0.08, 0.48, -0.2); const leaf = (l, w, r, c, c2) => { const q = S(g, 0, 0, 0); q.rotation.set(0, k * 0.35, k * r); add(q, ball(0.5, 20, 12), c, [0, l * 0.5, 0], { s: [w, l, 0.05] }); add(q, ball(0.5, 16, 10), mat(c2, 1), [0, l * 0.52, 0.005], { s: [w * 0.72, l * 0.78, 0.062] }); add(q, cyl(0.012, 0.018, l * 0.8, 5), 0xffffff, [0, l * 0.45, 0.035], { noLine: true }); }; leaf(1.25, 0.62, -0.95, 0x8ad8f0, 0xc4f2ff); leaf(0.85, 0.5, -1.95, 0xb8a0f8, 0xe0d4ff); return g; };
  m.wl = wing(1); m.wr = wing(-1);
  const w = m.axe = G(m.R.f, 0, -0.35, 0); add(w, cyl(0.026, 0.035, 0.85, 8), 0xf6ecd8, [0, 0.25, 0]); add(w, torus(0.045, 0.02), GOLD, [0, 0.58, 0], { r: [PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) { const a = i * PI * 0.4; add(w, cone(0.08, 0.23, 4), m.edge, [sin(a) * 0.12, 0.8 + cos(a) * 0.12, 0], { s: [1, 1, 0.6], r: [0, 0, -a] }); } add(w, ball(0.1), mat(0xfff4b0, 1), [0, 0.8, 0]);
  return m;
}, (m, s) => {
  poseHero(m, Object.assign({}, s, { swing: 0 })); const t = s.time, f = sin(t * 34) * 0.4, q = s.swing; m.wl.rotation.set(0, -0.25 - f, 0); m.wr.rotation.set(0, 0.25 + f, 0);
  m.tilt.position.y += 0.3 + sin(t * 3.2) * 0.07; if (s.roll > 0 || s.dash) return; m.legs[0].rotation.x = 0.35 + sin(t * 3) * 0.12; m.legs[1].rotation.x = 0.12 - sin(t * 3) * 0.12; if (s.spin) return;
  if (s.moving) m.up.rotation.x = 0.25; m.R.s.rotation.set(-0.75, 0, -0.45); m.axe.rotation.set(0.95, 0, 0.35);
  if (q > 0) strike(m, s, (m, h, p) => { const y = m.tilt.position.y;
    if (h === 0) { heroAtk(m, 0, p, s); m.tilt.position.y = y; m.legs[0].rotation.x = 0.7; m.legs[1].rotation.x = 0.3; } // 1타: 지팡이로 가로로 긋는다
    else if (h === 1) { heroAtk(m, 1, p, s); m.tilt.position.y = y + sin(part(p, 0, 0.7) * PI) * 0.7; m.legs[0].rotation.x = 0.5; m.legs[1].rotation.x = -0.9; } // 2타: 돌며 솟아올라 별을 흩뿌린다
    else { const g = ease(part(p, 0, HITP - 0.08)), dn = ease(part(p, HITP - 0.12, HITP)); m.root.rotation.y = s.dir + g * PI * 4; m.tilt.position.y = y + sin(part(p, 0, 0.8) * PI) * 1.3; m.up.rotation.set(lerp(-0.35, 0.3, dn), 0, 0); m.R.s.rotation.set(lerp(-3.0, -1.5, dn), 0, -0.1); m.R.f.rotation.set(0, 0, 0); m.axe.rotation.set(lerp(2.9, 1.5, dn), 0, 0); m.L.s.rotation.set(lerp(-2.8, 0.6, dn), 0, 0.7); m.legs[0].rotation.x = 0.7; m.legs[1].rotation.x = 0.2; } // 3타: 두 바퀴 돌며 힘을 모아 앞으로 터뜨린다
  });
}, 0.8, true, m => [[m.axe, [0, 0.5, 0], [0, 1.0, 0]]]);

// ── 드워프: 떡 벌어진 몸, 땋은 수염, 망치 ──
H3.def('dwarf', () => {
  const B = 0xe08a34, B2 = 0xc87224, S1 = 0x6e7c92, m = frame({ sk: 0xe8a878, leg: 0x4e4652, boot: 0x4a3222, sl: S1, gl: 0x6b4326, lk: 1.15, lx: 0.26, sx: 0.66, ar: 1.12, sy: 0.6, hy: 1.08, hd: 0.46 }), { up, head, mane } = m;
  add(up, ball(0.56), S1, [0, 0.36, 0], { s: [1.1, 0.88, 0.92] }); add(up, ball(0.46), 0x8794aa, [0, 0.42, 0.13], { s: [1, 0.8, 0.86] }); add(up, cyl(0.57, 0.58, 0.18), LEA, [0, 0.12, 0], { s: [1.02, 1, 0.9] }); add(up, box(0.34, 0.26, 0.1), GOLD, [0, 0.12, 0.52]); add(up, box(0.17, 0.12, 0.05), 0x3a7ad0, [0, 0.12, 0.58], { noLine: true });
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; add(up, box(0.3, 0.32, 0.07), i % 2 ? 0x5c687c : S1, [sin(a) * 0.5, -0.1, cos(a) * 0.45], { r: [-0.2 * cos(a), a, 0] }); }
  for (const a of [m.L.s, m.R.s]) { add(a, dome(0.33), 0x8794aa, [0, 0.03, 0]); add(a, torus(0.32, 0.045), GOLD, [0, 0.04, 0], { r: [PI / 2, 0, 0] }); add(a, ball(0.07), GOLD, [0, 0.35, 0]); } cloak(m, 0.5, 0.66, 0.95, 0x2e5a8a);
  eyes(head, 0.155, 0.05, 0.415, 0x3a7ad0, 1.35); add(head, ball(0.12), 0xe0946a, [0, -0.09, 0.46]); for (const k of [-1, 1]) { add(head, ball(0.1), 0xe8a878, [k * 0.46, -0.04, 0]); add(head, box(0.22, 0.08, 0.08), B, [k * 0.17, 0.2, 0.42], { r: [0, 0, k * 0.16] }); }
  add(head, ball(0.42), B, [0, -0.3, 0.12], { s: [1.1, 0.72, 0.88] }); add(head, ball(0.36), B, [0, -0.52, 0.22], { s: [1, 0.85, 0.75] }); for (const k of [-1, 1]) { add(head, horn([[0, -0.17, 0.46], [k * 0.2, -0.19, 0.47], [k * 0.4, -0.12, 0.34]], 0.1, 9), 0xeca050); for (let i = 0; i < 4; i++) add(head, ball(0.12 - i * 0.012, 12, 9), i % 2 ? B : B2, [k * (0.2 + i * 0.015), -0.66 - i * 0.13, 0.36 + i * 0.01]); add(head, torus(0.075, 0.035), GOLD, [k * 0.25, -1.1, 0.38], { r: [PI / 2, 0, 0] }); }
  add(mane, ball(0.42), B, [0, -0.12, -0.06], { s: [1.05, 0.95, 0.85] }); add(head, dome(0.53), 0x8794aa, [0, 0.23, -0.01], { s: [1, 0.92, 1] }); add(head, torus(0.525, 0.06), GOLD, [0, 0.24, -0.01], { r: [PI / 2, 0, 0] }); add(head, torus(0.51, 0.055, PI), GOLD, [0, 0.22, -0.01], { r: [0, PI / 2, 0], noLine: true }); add(head, ball(0.09), 0x3a9ae0, [0, 0.37, 0.49]);
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) add(head, ball(0.12, 12, 9), i % 2 ? 0xdce6f0 : 0xffffff, [k * (0.54 + i * 0.05), 0.3 + i * 0.17, -0.04 - i * 0.07], { s: [0.4, 1.3, 0.9], r: [-0.4, 0, k * -0.35] });
  const w = m.axe = G(m.R.f, 0, -0.36, 0); add(w, cyl(0.055, 0.06, 1.55, 10), WOOD, [0, 0.35, 0]); for (const y of [-0.1, 0.02, 0.14]) add(w, torus(0.065, 0.024), 0xd8c49a, [0, y, 0], { r: [PI / 2, 0, 0], noLine: true }); add(w, ball(0.09), GOLD, [0, -0.45, 0]); add(w, box(0.92, 0.46, 0.46), 0x7c889c, [0, 1.12, 0]); for (const k of [-1, 1]) { add(w, box(0.12, 0.56, 0.56), GOLD, [k * 0.32, 1.12, 0]); add(w, box(0.14, 0.5, 0.5), m.edge, [k * 0.5, 1.12, 0]); } add(w, box(0.18, 0.18, 0.5), mat(0x5ac8ff, 1), [0, 1.12, 0], { r: [0, 0, PI / 4] }); add(w, cone(0.09, 0.2, 8), GOLD, [0, 1.44, 0]);
  return m;
}, poseHero, 0.86, true, m => [[m.axe, [0, 0.6, 0], [0, 1.4, 0]]]);

// ── 늑대인간: 잿빛 털, 긴 주둥이, 발톱 ──
H3.def('wolf', () => {
  const F = 0x6e7688, F2 = 0xc4cad6, F3 = 0x515869, m = frame({ sk: F, leg: 0x5a4434, boot: F, sl: F, gl: F3, lk: 1, lx: 0.23, sx: 0.58, ar: 1.05, sy: 0.72, hy: 1.2, hd: 0.44, cy: 0.8 }), { up, head, mane } = m;
  add(up, ball(0.36), F, [0, 0.18, 0], { s: [1, 1, 0.85] }); add(up, ball(0.48), F, [0, 0.55, 0], { s: [1.12, 0.82, 0.88] }); add(up, ball(0.36), F2, [0, 0.46, 0.17], { s: [0.95, 1.05, 0.74] }); for (let i = 0; i < 5; i++) add(up, cone(0.1, 0.26, 6), 0xdfe3ea, [(i - 2) * 0.13, 0.52 - Math.abs(i - 2) * -0.05, 0.4], { r: [PI - 0.35, 0, 0], noLine: true });
  add(up, cyl(0.37, 0.38, 0.13), LEA, [0, 0.03, 0], { s: [1, 1, 0.88] }); add(up, ball(0.09), BONE, [0, 0.03, 0.33]); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; add(up, cone(0.13, 0.36, 6), i % 2 ? 0x8a2f24 : 0x6e241c, [sin(a) * 0.31, -0.14, cos(a) * 0.27], { r: [PI, 0, 0] }); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; add(up, cone(0.15, 0.38, 7), i % 2 ? F3 : F, [sin(a) * 0.4, 0.8, cos(a) * 0.28 - 0.03], { r: [PI - 0.75 * cos(a), 0, 0.75 * sin(a)] }); }
  add(head, ball(0.26), F2, [0, -0.13, 0.4], { s: [0.9, 0.72, 1.35] }); add(head, ball(0.2), F, [0, -0.02, 0.42], { s: [0.8, 0.6, 1.35] }); add(head, ball(0.09), 0x1a1214, [0, 0.02, 0.72]); add(head, ball(0.16), 0x2a1214, [0, -0.25, 0.42], { s: [0.95, 0.4, 1.2], noLine: true }); for (const k of [-1, 1]) { add(head, cone(0.035, 0.13, 6), 0xffffff, [k * 0.11, -0.26, 0.62], { r: [PI, 0, 0] }); add(head, ball(0.22, 14, 10), F2, [k * 0.3, -0.12, 0.2], { s: [0.8, 0.8, 0.9] });
    add(head, ball(0.07), mat(0xffc020, 1), [k * 0.18, 0.08, 0.385], { s: [1.25, 0.8, 0.5], r: [0, 0, k * 0.35] }); add(head, ball(0.03), 0x140c08, [k * 0.17, 0.08, 0.425], { s: [0.7, 1.4, 0.5], noLine: true }); add(head, box(0.24, 0.07, 0.08), F3, [k * 0.19, 0.19, 0.37], { r: [0, 0, k * 0.38] });
    add(head, cone(0.17, 0.52, 9), F, [k * 0.28, 0.5, -0.03], { r: [-0.05, 0, k * -0.22], s: [1, 1, 0.6] }); add(head, cone(0.1, 0.36, 8), 0xd8a0a0, [k * 0.275, 0.47, 0.045], { r: [-0.05, 0, k * -0.22], s: [1, 1, 0.4], noLine: true }); for (let i = 0; i < 3; i++) add(head, cone(0.1, 0.34, 6), i % 2 ? F2 : F, [k * 0.44, -0.02 - i * 0.13, 0.04], { r: [0, 0, k * -(1.9 + i * 0.25)] }); }
  for (let i = 0; i < 9; i++) add(mane, cone(0.15, 0.46, 7), i % 2 ? F3 : F, [((i % 3) - 1) * 0.18, 0.36 - (i / 3 | 0) * 0.26, -0.2 - (i / 3 | 0) * 0.1], { r: [-1.2 - (i / 3 | 0) * 0.55, 0, 0] });
  for (const a of [m.L, m.R]) { for (let i = 0; i < 6; i++) { const b = i / 6 * PI * 2; add(a.f, cone(0.08, 0.26, 6), i % 2 ? F3 : F, [cos(b) * 0.14, -0.02, sin(b) * 0.14], { r: [PI, 0, 0] }); } for (let i = -1; i < 3; i++) add(a.f, horn([[i * 0.075 - 0.04, -0.42, 0.06], [i * 0.085 - 0.04, -0.6, 0.12], [i * 0.085 - 0.04, -0.76, 0.05]], 0.05, 8), m.edge); }
  m.tail = G(up, 0, 0.0, -0.3); add(m.tail, ball(0.18), F, [0, 0.04, -0.3], { s: [1, 1, 2.2], r: [0.5, 0, 0] }); add(m.tail, ball(0.14), F2, [0, 0.26, -0.66], { s: [1, 1, 1.5], r: [0.6, 0, 0] });
  m.axe = G(m.R.f, 0, 0, 0); return m;
}, (m, s) => {
  poseHero(m, Object.assign({}, s, { swing: 0 })); const mv = s.moving ? 1 : 0, t = s.time, w = s.walk, q = s.swing; m.tail.rotation.set(sin(t * 2.2) * 0.08, sin(t * 4) * 0.3, 0); if (s.spin || s.roll > 0) return;
  if (s.dash) { m.L.s.rotation.set(-2.2, 0, 0.2); m.R.s.rotation.set(-2.2, 0, -0.2); return; }
  m.up.rotation.x = 0.24 + 0.2 * mv; m.head.rotation.x = -0.42 - 0.15 * mv; m.L.s.rotation.set(sin(w) * 0.8 * mv - 0.45, 0, 0.42); m.R.s.rotation.set(-sin(w) * 0.8 * mv - 0.45, 0, -0.42); m.L.f.rotation.set(-0.55, 0, 0); m.R.f.rotation.set(-0.55, 0, 0);
  if (q > 0) strike(m, s, (m, h, p) => {
    if (h === 0) { const k = ease(part(p, 0, 0.3)); m.tilt.position.set(0, 0.95 - 0.2 * k, 0.75 * k); m.up.rotation.set(0.6, lerp(-1.2, 1.1, k), 0); m.head.rotation.set(-0.7, lerp(0.7, -0.6, k), 0); m.R.s.rotation.set(lerp(-2.5, -1.0, k), 0, lerp(-1.0, 0.5, k)); m.R.f.rotation.set(-0.1, 0, 0); m.L.s.rotation.set(0.9, 0, 0.7); m.L.f.rotation.set(-0.6, 0, 0); m.legs[0].rotation.x = 1.0; m.legs[1].rotation.x = -1.0; m.tail.rotation.set(0.6, 0, 0); } // 1타: 몸을 낮춰 덤벼들며 오른 발톱으로 할퀸다
    else if (h === 1) { const k = ease(part(p, 0, 0.38)); m.root.rotation.y = s.dir + ease(part(p, 0, 0.5)) * PI * 2; m.tilt.position.set(0, 0.8 + sin(part(p, 0.04, 0.66) * PI) * 0.95, 0.35 * k); m.up.rotation.set(lerp(0.6, -0.25, k), 0.2, 0); m.head.rotation.set(-0.3, 0, 0); m.L.s.rotation.set(lerp(-0.2, -2.8, k), 0, lerp(0.6, -0.1, k)); m.L.f.rotation.set(-0.05, 0, 0); m.R.s.rotation.set(lerp(-0.2, -1.5, k), 0, -1.2); m.R.f.rotation.set(-0.1, 0, 0); m.legs[0].rotation.x = 0.7; m.legs[1].rotation.x = -1.1; } // 2타: 돌면서 뛰어올라 왼 발톱으로 올려 할퀸다
    else { const dn = leap(m, p, 1.6); for (const [a, k] of [[m.R, -1], [m.L, 1]]) { a.s.rotation.set(lerp(-2.7, -0.75, dn), 0, k * lerp(0.75, -0.45, dn)); a.f.rotation.set(-0.05, 0, 0); } } // 3타: 뛰어들어 두 발톱을 엇갈려 내리찢는다
  });
}, 0.98, true, (m, s) => (s.hit === 0 ? [m.R] : s.hit === 1 ? [m.L] : [m.R, m.L]).map(a => [a.f, [0, -0.4, 0.05], [0, -0.95, 0.1]]));
// ── 드워프의 룬 포탑 ──
H3.def('turret', () => {
  const root = new TH.Group(), body = G(root, 0, 0, 0), m = { root };
  add(body, cyl(0.6, 0.72, 0.3, 8), 0x5c687c, [0, 0.15, 0]); add(body, torus(0.62, 0.06), GOLD, [0, 0.3, 0], { r: [PI / 2, 0, 0] }); add(body, cyl(0.4, 0.5, 0.5, 8), 0x7c889c, [0, 0.52, 0]);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; add(body, box(0.16, 0.22, 0.05), mat(0x5ac8ff, 1), [sin(a) * 0.47, 0.52, cos(a) * 0.47], { r: [0, a, 0] }); }
  const h = m.h = G(root, 0, 1.0, 0); add(h, ball(0.42), 0x8794aa); add(h, torus(0.42, 0.055), GOLD, null, { r: [PI / 2, 0, 0] }); add(h, cyl(0.2, 0.24, 0.8, 12), 0x6e7c92, [0, 0.03, 0.5], { r: [PI / 2, 0, 0] }); add(h, torus(0.22, 0.06), GOLD, [0, 0.03, 0.88]); add(h, ball(0.15), mat(0x9fe6ff, 1), [0, 0.03, 0.9]); add(h, cone(0.1, 0.3, 8), GOLD, [0, 0.52, 0]);
  return m;
}, (m, s) => { m.h.rotation.y = s.dir; m.h.position.set(-sin(s.dir) * 0.2 * (s.kick || 0), 1.0 + sin((s.time || 0) * 5) * 0.03 + (s.end ? sin(s.time * 40) * 0.03 : 0), -cos(s.dir) * 0.2 * (s.kick || 0)); }, 0.8, true);
})();
