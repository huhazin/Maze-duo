// 입체 그림의 핵심과 주인공·마렌 모형. 장면 전체를 비스듬히 찍어 게임 캔버스에 겹친다(2.5D).
// 몬스터는 mobs3d.js, 마을과 지형은 town3d.js에 있다.
// WebGL이나 three.js를 쓸 수 없으면 H3.ok가 false로 남고, 게임은 예전 2D 그림을 쓴다.
window.H3 = (() => {
'use strict';
const H3 = { ok: false };
if (!window.THREE) return H3;
const TH = THREE, PI = Math.PI;
const TILT = 0.66;          // 내려다보는 각도(라디안)
const U = 20;               // 모형 1단위 = 게임 거리 20
const DEPTH = Math.sin(TILT); // 땅의 세로 거리가 화면에서 줄어드는 비율
const VIEW = 5, MID = 1.05; // 인벤토리 인형용 화면 크기와 가운데 높이
let R, cv;/*NOAA*/const FINE = !(window.matchMedia && matchMedia('(pointer:coarse)').matches && (window.devicePixelRatio || 1) >= 2);
try {
  cv = document.createElement('canvas');
  R = new TH.WebGLRenderer({ canvas: cv, alpha: true, antialias: FINE, preserveDrawingBuffer: FINE });
} catch (e) { return H3; }
R.setClearColor(0, 0); R.setPixelRatio(1); R.setScissorTest(true);
const scene = new TH.Scene(), cam = new TH.OrthographicCamera(-1, 1, 1, -1, 0.1, 160);
/*FIELDLAG2*/{ const U0 = TH.Object3D.prototype.updateMatrixWorld, up = (o, f) => { if (!o.visible) { o.matrixWorldNeedsUpdate = true; return; } if (o.updateMatrixWorld !== U0) { o.updateMatrixWorld(f); return; } if (o.matrixAutoUpdate) o.updateMatrix(); if (o.matrixWorldNeedsUpdate || f) { if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); o.matrixWorldNeedsUpdate = false; f = true; } const c = o.children; for (let i = 0; i < c.length; i++) up(c[i], f); }; scene.updateMatrixWorld = f => { const c = scene.children; for (let i = 0; i < c.length; i++) up(c[i], f); }; }
const hemi = new TH.HemisphereLight(0xfff4e0, 0x4a3c5c, 0.5); scene.add(hemi); let bounce0 = c => { hemi.groundColor.set(0x4a3c5c); hemi.intensity = .5; if (c) { hemi.groundColor.lerp(new TH.Color(c[0] / 255, c[1] / 255, c[2] / 255), .8); hemi.intensity = .66; } };
const sun = new TH.DirectionalLight(0xffedd0, 0.56); sun.position.set(-4, 7, 5); scene.add(sun);
const rim = new TH.DirectionalLight(0x9fc4ff, 0.28); rim.position.set(5, 3, -5); scene.add(rim);

// ── 재질: 모든 모형이 색을 꼭짓점에 담아 몇 개의 재질만 함께 쓴다 ──
const ramp = new TH.DataTexture(new Uint8Array([120, 176, 226, 255]), 4, 1, TH.LuminanceFormat);
ramp.minFilter = ramp.magFilter = TH.NearestFilter; ramp.needsUpdate = true;
const bodyMat = new TH.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
const iceMat = new TH.MeshToonMaterial({ color: 0x86d0ff, gradientMap: ramp, emissive: 0x1c4a78 });const jcM={},jcMat=c=>jcM[c]||(jcM[c]=new TH.MeshToonMaterial({color:new TH.Color(c).multiplyScalar(.5),gradientMap:ramp,emissive:new TH.Color(c).multiplyScalar(.12)}));
const flashMat = new TH.MeshBasicMaterial({ color: 0xffffff });
const glowMat = new TH.MeshBasicMaterial({ vertexColors: true });
// 몬스터와 캐릭터만 쓰는 재질: 발밑은 어둡고 서늘하게, 위쪽은 밝게, 오른쪽 위 가장자리에는 그 층의 빛깔이 맺힌다. 집과 나무는 bodyMat 그대로
const mood = { value: new TH.Color(0xffe2b8) };
const charMat = new TH.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
charMat.onBeforeCompile = q => { q.uniforms.mood = mood;
  q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <project_vertex>', '#include <project_vertex>\nvHigh = (modelMatrix * vec4(transformed, 1.0)).y;');
  q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh; uniform vec3 mood;')
    .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `float hi = smoothstep(0.0, 1.5, vHigh); outgoingLight *= mix(vec3(0.66, 0.64, 0.80), vec3(1.07, 1.05, 1.0), hi);
      vec3 nv = normalize(normal); float side = smoothstep(0.05, 0.35, dot(nv.xy, vec2(0.80, 0.60))); float edge = smoothstep(0.50, 0.62, 1.0 - abs(nv.z)) * side;
      outgoingLight = mix(outgoingLight, outgoingLight * 0.55 + mood * 0.62, edge * 0.8);
      gl_FragColor = vec4( outgoingLight, diffuseColor.a );`); };
charMat.customProgramCacheKey = () => 'char';
H3.mood = c => mood.value.set(c || 0xffe2b8); // 층의 빛깔. 구역을 바꿀 때 한 번 부른다
const line = (c, w) => { const q = new TH.MeshBasicMaterial({ color: c, side: TH.BackSide }); q.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * ' + w + ';'); }; q.customProgramCacheKey = () => 'line' + w; return q; };
const lines = { '': line(0x1d120d, '0.03'), elite: line(0xffb52e, '0.055'), wind: line(0xff4a30, '0.034'), poi: line(0x8fe020, '0.05'), brn: line(0xff7a20, '0.05'), slow: line(0x9fe0ff, '0.05'), me: line(0xfff0cc, '0.045'), safe: line(0xffd68a, '0.046') };
H3.lines = lines; H3.mkLine = line;
const mat = (c, glow) => ({ c, glow });
const col = new TH.Color();

// ── 도형 담기: add는 부위(그룹)에 도형을 모아 두고, bake가 부위마다 하나로 합친다 ──
function add(to, geo, m, p, o) {
  o = o || {};
  if (o.s) geo.scale(o.s[0], o.s[1], o.s[2]);
  const t = new TH.Object3D(); if (p) t.position.set(p[0], p[1], p[2]); if (o.r) t.rotation.set(o.r[0], o.r[1], o.r[2]); t.updateMatrix();
  if (m && m.isMaterial) { const q = new TH.Mesh(geo, m); q.applyMatrix4(t.matrix); (to.userData.own = to.userData.own || []).push(q); return; }
  (to.userData.bag = to.userData.bag || []).push({ geo, mx: t.matrix, c: m.c === undefined ? m : m.c, glow: !!m.glow, line: !o.noLine && !m.glow, two: o.two });
}
const G = (to, x, y, z) => { const g = new TH.Group(); g.position.set(x || 0, y || 0, z || 0); if (to) to.add(g); return g; };
const S = (to, x, y, z, ry, k) => { const g = G(to, x, y, z); g.userData.still = true; if (ry) g.rotation.y = ry; if (k) g.scale.set(k, k, k); return g; }; // 움직이지 않는 부위
function gather(g, mx, out) {
  for (const b of g.userData.bag || []) out.push([b, mx.clone().multiply(b.mx)]);
  for (const q of g.userData.own || []) { q.applyMatrix4(mx); out.own.push(q); }
  for (const c of g.children) if (c.userData.still) { c.updateMatrix(); gather(c, mx.clone().multiply(c.matrix), out); }
}
function merge(list) {
  let nv = 0, ni = 0; for (const [b] of list) { const c = b.geo.attributes.position.count, i = b.geo.index ? b.geo.index.count : c; nv += b.two ? c * 2 : c; ni += b.two ? i * 2 : i; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni); let v = 0, i = 0, lined = 0;
  for (const [b, mx] of list) {
    const g = b.geo; g.applyMatrix4(mx); const p = g.attributes.position, n = g.attributes.normal, x = g.index, gc = g.attributes.color; col.set(b.c);
    for (const f of b.two ? [1, -1] : [1]) {
      if (f > 0 && gc && gc.itemSize === 3 && p.array.length === p.count * 3 && n.array.length === p.count * 3 && gc.array.length === p.count * 3 && !p.isInterleavedBufferAttribute) { P.set(p.array, v * 3); N.set(n.array, v * 3); C.set(gc.array, v * 3); } else for (let k = 0; k < p.count; k++) { const o = (v + k) * 3; P[o] = p.getX(k); P[o + 1] = p.getY(k); P[o + 2] = p.getZ(k); N[o] = n.getX(k) * f; N[o + 1] = n.getY(k) * f; N[o + 2] = n.getZ(k) * f; if (gc) { C[o] = gc.getX(k); C[o + 1] = gc.getY(k); C[o + 2] = gc.getZ(k); } else { C[o] = col.r; C[o + 1] = col.g; C[o + 2] = col.b; } }
      const m = x ? x.count : p.count, at = k => v + (x ? x.getX(k) : k);
      for (let k = 0; k < m; k += 3) { I[i++] = at(k); I[i++] = at(f > 0 ? k + 1 : k + 2); I[i++] = at(f > 0 ? k + 2 : k + 1); }
      v += p.count;
    }
    if (b.line) lined = i; g.dispose();
  }
  const g = new TH.BufferGeometry(); g.setAttribute('position', new TH.BufferAttribute(P, 3)); g.setAttribute('normal', new TH.BufferAttribute(N, 3)); g.setAttribute('color', new TH.BufferAttribute(C, 3)); g.setIndex(new TH.BufferAttribute(I, 1));
  return [g, lined];
}
function bake(root) {
  const joints = []; root.updateMatrixWorld(true); root.traverse(o => { if (o.isGroup && !o.userData.still) joints.push(o); });
  for (const j of joints) {
    const all = []; all.own = []; gather(j, new TH.Matrix4(), all);
    for (const c of j.children.slice()) if (c.userData.still) j.remove(c);
    const solid = all.filter(q => !q[0].glow).sort((p, q) => q[0].line - p[0].line), glow = all.filter(q => q[0].glow);
    if (solid.length) { const [g, n] = merge(solid), b = new TH.Mesh(g, bodyMat); b.userData.k = 'body'; j.add(b);
      if (n) { const h = new TH.BufferGeometry(); h.setAttribute('position', g.attributes.position); h.setAttribute('normal', g.attributes.normal); h.setIndex(new TH.BufferAttribute(g.index.array.slice(0, n), 1)); const l = new TH.Mesh(h, lines['']); l.userData.k = 'line'; j.add(l); } }
    if (glow.length) { const b = new TH.Mesh(merge(glow)[0], glowMat); b.userData.k = 'glow'; j.add(b); }
    for (const q of all.own) j.add(q);
    j.userData = {};
  }
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return root;
}
let Q = 1; // 도형의 매끄러움. 작게 보이는 모형은 낮춰서 가볍게 만든다
const seg = n => Math.max(6, Math.round(n * Q));
const ball = (r, w, h) => new TH.SphereGeometry(r, seg(w || 24), seg(h || 18));
const dome = r => new TH.SphereGeometry(r, seg(28), seg(14), 0, PI * 2, 0, PI / 2);
const cyl = (a, b, h, n) => new TH.CylinderGeometry(a, b, h, n || 20);
const cone = (r, h, n) => new TH.ConeGeometry(r, h, n || 12);
const torus = (r, t, a) => new TH.TorusGeometry(r, t, Q < 1 ? 5 : 10, seg(32), a || PI * 2);
const lathe = pts => new TH.LatheGeometry(pts.map(p => new TH.Vector2(p[0], p[1])), seg(28));
// 양끝이 둥근 팔다리: 위(a)에서 아래(b)로 내려간다
function limb(a, b, h) {
  const p = [], n = Q < 1 ? 4 : 7;
  for (let i = 0; i <= n; i++) { const t = i / n * PI / 2; p.push([Math.sin(t) * b + 0.0001, -h - Math.cos(t) * b]); }
  for (let i = 0; i <= n; i++) { const t = i / n * PI / 2; p.push([Math.cos(t) * a + 0.0001, Math.sin(t) * a]); }
  return lathe(p);
}
// 끝으로 갈수록 가늘어지는 휜 관(뿔, 머리카락)
function horn(pts, r, seg, end) {
  const n = seg || 16, rad = Q < 1 ? 6 : 10, g = new TH.TubeGeometry(new TH.CatmullRomCurve3(pts.map(p => new TH.Vector3(p[0], p[1], p[2]))), n, r, rad), a = g.attributes.position, c = g.parameters.path;
  for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = 1 - (1 - (end === undefined ? 0.04 : end)) * Math.pow(i / n, 1.25);
    for (let j = 0; j <= rad; j++) { const q = i * (rad + 1) + j; a.setXYZ(q, o.x + (a.getX(q) - o.x) * k, o.y + (a.getY(q) - o.y) * k, o.z + (a.getZ(q) - o.z) * k); } }
  return g;
}
// 얇은 망토: 아래로 갈수록 넓고 살짝 휜다
function cape(top, bot, len, curve, rag) {
  const nx = 12, ny = 8, g = new TH.PlaneGeometry(1, 1, nx, ny), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const u = a.getX(i) * 2, v = 0.5 - a.getY(i), w = top + (bot - top) * v, th = u * 1.25;
    const edge = rag && v > 0.95 ? (Math.round((u + 1) * nx / 2) % 2 ? 0.16 : 0) : 0;
    a.setXYZ(i, Math.sin(th) * w, -v * len + edge, -Math.cos(th) * w * curve - v * 0.18); }
  g.computeVertexNormals(); return g;
}
function eyes(head, x, y, z, c, h) {
  for (const k of [-1, 1]) { add(head, ball(0.075), 0x1a100c, [k * x, y, z], { s: [0.85, h || 1.35, 0.5], noLine: true });
    add(head, ball(0.028), mat(0xffffff, 0.8), [k * x - 0.025, y + 0.045, z + 0.035], { noLine: true });
    if (c) add(head, ball(0.05), c, [k * x, y - 0.03, z + 0.012], { s: [0.8, 0.9, 0.5], noLine: true }); }
}

// ── 주인공: 야만전사 ──
const SKIN = 0xd9935f, HAIR = 0xb23a18, FUR = 0x8a5f3c, FUR2 = 0xb98a58, STEEL = 0x9aa6b6, GOLD = 0xf0b03c, LEATHER = 0x5b3620, BONE = 0xf4ead2;
function buildHero() {
  const root = new TH.Group(), tilt = G(root, 0, 0.95, 0), body = G(tilt, 0, -0.95, 0), m = { root, tilt, body };
  // 다리
  m.legs = [-1, 1].map(k => { const l = G(body, k * 0.24, 0.78, 0);
    add(l, limb(0.21, 0.18, 0.3), 0x6b4a34);
    add(l, limb(0.2, 0.19, 0.2), LEATHER, [0, -0.38, 0]);
    add(l, ball(0.2), LEATHER, [0, -0.66, 0.09], { s: [0.95, 0.62, 1.35] });
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; add(l, ball(0.09, 10, 8), i % 2 ? FUR2 : FUR, [Math.cos(a) * 0.18, -0.36, Math.sin(a) * 0.18], { noLine: i % 2 }); }
    return l; });
  const up = m.up = G(body, 0, 0.82, 0);
  // 털가죽 허리치마
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; add(up, cone(0.17, 0.46, 7), i % 2 ? FUR : 0x74492c, [Math.sin(a) * 0.37, -0.1, Math.cos(a) * 0.32], { r: [PI - 0.16 * Math.cos(a), 0, 0.16 * Math.sin(a)] }); }
  // 몸통
  add(up, ball(0.42), SKIN, [0, 0.24, 0], { s: [1, 0.95, 0.82] });
  add(up, ball(0.5), SKIN, [0, 0.56, 0], { s: [1.12, 0.78, 0.86] });
  for (const k of [-1, 1]) add(up, ball(0.25), 0xe09d69, [k * 0.21, 0.58, 0.28], { s: [1.05, 0.8, 0.55], noLine: true });
  for (let i = 0; i < 2; i++) for (const k of [-1, 1]) add(up, ball(0.09), 0xe09d69, [k * 0.09, 0.3 - i * 0.14, 0.33 - i * 0.01], { s: [1, 0.75, 0.4], noLine: true });
  add(up, cyl(0.43, 0.45, 0.17), LEATHER, [0, 0.06, 0], { s: [1, 1, 0.86] });
  add(up, cyl(0.15, 0.15, 0.08), GOLD, [0, 0.06, 0.39], { r: [PI / 2, 0, 0] });
  add(up, ball(0.07), 0xc23a2a, [0, 0.06, 0.44], { noLine: true });
  add(up, torus(0.53, 0.055), LEATHER, [0, 0.42, 0], { s: [1.02, 0.86, 1], r: [PI / 2 - 0.05, 0.62, 0] });
  // 가슴의 붉은 전투 문양
  for (let i = 0; i < 2; i++) add(up, torus(0.16 + i * 0.09, 0.022, PI * 0.9), 0xb02a1c, [0.2, 0.55, 0.415], { r: [-0.12, 0.42, 2.4], noLine: true });
  // 망토와 털 목도리
  m.cape = G(up, 0, 0.82, -0.16);
  add(m.cape, cape(0.46, 0.68, 1.28, 0.62, true), 0x8f2a1e, [0, 0, 0], { noLine: true, two: true });
  add(m.cape, cape(0.5, 0.73, 1.33, 0.64, true), 0x1d120d, [0, 0, 0], { noLine: true });
  for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2, b = i % 2; add(up, ball(b ? 0.19 : 0.17, 12, 9), b ? FUR2 : FUR, [Math.sin(a) * 0.46, 0.84 + (b ? 0.03 : 0), Math.cos(a) * 0.3 - 0.06], { s: [1, 0.8, 1] }); }
  // 팔
  const arm = k => { const s = G(up, k * 0.6, 0.72, 0);
    add(s, ball(0.24), SKIN, [0, 0, 0]);
    add(s, limb(0.185, 0.155, 0.3), SKIN, [k * 0.03, -0.05, 0]);
    const f = G(s, k * 0.05, -0.42, 0);
    add(f, limb(0.165, 0.14, 0.22), SKIN);
    add(f, cyl(0.185, 0.165, 0.24), LEATHER, [0, -0.13, 0]);
    for (const y of [-0.04, -0.22]) add(f, torus(0.178, 0.028), GOLD, [0, y, 0], { r: [PI / 2, 0, 0], noLine: true });
    add(f, ball(0.17), SKIN, [0, -0.36, 0]);
    return { s, f }; };
  m.L = arm(1); m.R = arm(-1);
  // 왼 어깨 갑옷
  const pad = S(m.L.s, 0.05, 0.06, 0); pad.rotation.z = -0.5;
  add(pad, dome(0.34), STEEL, [0, 0, 0], { s: [1, 0.9, 1] });
  add(pad, torus(0.33, 0.04), GOLD, [0, 0, 0], { r: [PI / 2, 0, 0] });
  add(pad, cone(0.09, 0.34), BONE, [0, 0.42, 0]);
  for (const k of [-1, 1]) add(pad, cone(0.065, 0.22), BONE, [0, 0.27, k * 0.2], { r: [k * 0.7, 0, 0] });
  // 머리
  const head = m.head = G(up, 0, 1.24, 0.06);
  add(head, ball(0.47, 32, 24), SKIN, [0, 0, 0], { s: [1, 0.94, 0.94] });
  for (const k of [-1, 1]) add(head, ball(0.1), SKIN, [k * 0.46, -0.04, 0]);
  eyes(head, 0.165, 0.0, 0.42, 0, 1.45);
  add(head, ball(0.075), 0xcf8452, [0, -0.09, 0.46], { noLine: true });
  for (const k of [-1, 1]) add(head, cyl(0.035, 0.045, 0.2, 8), HAIR, [k * 0.17, 0.13, 0.43], { r: [0, 0, PI / 2 + k * 0.32], noLine: true });
  for (const k of [-1, 1]) add(head, ball(0.1), 0xc22a1c, [k * 0.31, -0.08, 0.335], { s: [0.42, 1.25, 0.4], r: [0, k * 0.6, k * -0.35], noLine: true });
  // 수염
  add(head, ball(0.36), HAIR, [0, -0.29, 0.17], { s: [1.04, 0.62, 0.85] });
  for (const [x, l, z] of [[-0.24, 0.32, 0.26], [0.24, 0.32, 0.26], [-0.1, 0.42, 0.36], [0.1, 0.42, 0.36]]) add(head, cone(0.13, l, 10), HAIR, [x, -0.42 - l * 0.22, z], { r: [PI - 0.25, 0, x * 0.5] });
  for (const k of [-1, 1]) add(head, horn([[0, 0, 0], [k * 0.13, -0.02, 0.02], [k * 0.25, -0.1, -0.03]], 0.075, 8), 0xc8481f, [0, -0.17, 0.44], { noLine: false });
  add(head, torus(0.06, 0.05), GOLD, [0, -0.6, 0.35], { r: [PI / 2 - 0.3, 0, 0], noLine: true });
  // 뒤로 흩날리는 갈기 머리
  m.mane = G(head, 0, 0, -0.1);
  add(m.mane, ball(0.46), HAIR, [0, -0.06, -0.12], { s: [1.08, 1, 0.85] });
  for (let i = 0; i < 9; i++) { const x = (i - 4) / 4; add(m.mane, horn([[x * 0.4, 0, -0.25], [x * 0.52, -0.28, -0.42], [x * 0.58, -0.58 + Math.abs(x) * 0.15, -0.44]], 0.15, 9, 0.08), i % 2 ? HAIR : 0xcc4a20); }
  // 투구
  add(head, dome(0.53), STEEL, [0, 0.13, -0.01], { s: [1, 0.86, 1] });
  add(head, torus(0.52, 0.055), GOLD, [0, 0.14, -0.01], { r: [PI / 2, 0, 0] });
  add(head, torus(0.5, 0.05, PI), GOLD, [0, 0.13, -0.01], { r: [0, PI / 2, 0], s: [1, 0.9, 1], noLine: true });
  add(head, cyl(0.055, 0.035, 0.24, 8), GOLD, [0, 0.05, 0.51], { s: [1.2, 1, 0.6] });
  add(head, ball(0.07), 0xd8402c, [0, 0.2, 0.53]);
  for (const k of [-1, 1]) {
    add(head, cyl(0.15, 0.17, 0.12), GOLD, [k * 0.47, 0.3, 0], { r: [0, 0, k * -1.15] });
    add(head, horn([[0, 0, 0], [k * 0.3, 0.06, 0], [k * 0.5, 0.32, 0.03], [k * 0.46, 0.68, 0.08]], 0.15, 18), BONE, [k * 0.48, 0.31, 0]); }
  // 양날 도끼
  const axe = m.axe = G(m.R.f, 0, -0.37, 0);
  add(axe, cyl(0.05, 0.055, 1.75, 10), 0x7a4c2a, [0, 0.42, 0]);
  for (const y of [-0.12, 0.0, 0.12]) add(axe, torus(0.058, 0.022), 0xd8c49a, [0, y, 0], { r: [PI / 2, 0, 0], noLine: true });
  add(axe, ball(0.09), GOLD, [0, -0.47, 0]); add(axe, cyl(0.11, 0.11, 0.3, 12), GOLD, [0, 1.12, 0]); add(axe, cone(0.09, 0.26, 10), STEEL, [0, 1.42, 0]);
  const blade = (inn, out, d) => { const s = new TH.Shape(); s.moveTo(0.05, 0.12); s.quadraticCurveTo(0.26, 0.16, out - 0.1, 0.48); s.quadraticCurveTo(out + 0.14, 0, out - 0.1, -0.48); s.quadraticCurveTo(0.26, -0.16, 0.05, -0.12);
    if (inn) { s.lineTo(0.05, 0.12); } return new TH.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 14 }); };
  const edge = () => { const s = new TH.Shape(); s.moveTo(0.49, 0.53); s.quadraticCurveTo(0.76, 0, 0.49, -0.53); s.quadraticCurveTo(0.6, 0, 0.49, 0.53); return new TH.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.055, bevelSegments: 1, curveSegments: 14 }); };
  m.edge = new TH.MeshToonMaterial({ color: 0xffffff, gradientMap: ramp, emissive: 0, emissiveIntensity: 0.3 });
  for (const k of [0, 1]) { const b = S(axe, 0, 1.12, 0, k * PI); add(b, blade(false, 0.62, 0.05), 0xaab6c6, [0, 0, -0.025]); add(b, edge(), m.edge, [0, 0, -0.045], { noLine: true }); }
  return m;
}

// ── 동료: 사제 마렌 ──
function buildMaren() {
  const W = 0xf6f0e2, TEAL = 0x3fae9f, DEEP = 0x26736c, BL = 0xf2c766, SK = 0xf9d6b8;
  const root = new TH.Group(), tilt = G(root, 0, 0.2, 0), body = G(tilt, 0, -0.2, 0), m = { root, tilt, body };
  m.legs = [-1, 1].map(k => { const l = G(body, k * 0.15, 0.4, 0); add(l, limb(0.1, 0.09, 0.18), SK); add(l, ball(0.13), 0x7a5236, [0, -0.3, 0.05], { s: [0.9, 0.75, 1.35] }); return l; });
  const up = m.up = G(body, 0, 0.25, 0);
  add(up, lathe([[0.5, 0], [0.54, 0.05], [0.47, 0.3], [0.33, 0.62], [0.27, 0.8], [0.31, 0.98], [0.26, 1.12], [0.001, 1.18]]), W);
  add(up, lathe([[0.5, -0.01], [0.565, 0.03], [0.55, 0.13], [0.52, 0.14]]), TEAL, null, { noLine: true });
  add(up, torus(0.54, 0.02), GOLD, [0, 0.16, 0], { r: [PI / 2, 0, 0], noLine: true });
  add(up, cyl(0.285, 0.3, 0.1), GOLD, [0, 0.76, 0]);
  const front = new TH.LatheGeometry([[0.545, 0.02], [0.49, 0.3], [0.35, 0.62], [0.3, 0.74]].map(p => new TH.Vector2(p[0], p[1])), 8, -0.32, 0.64);
  add(up, front, TEAL, [0, 0, 0.012], { noLine: true, two: true });
  add(up, cyl(0.03, 0.03, 0.2, 8), GOLD, [0, 0.42, 0.485], { r: [0.3, 0, 0], noLine: true }); add(up, cyl(0.028, 0.028, 0.13, 8), GOLD, [0, 0.45, 0.475], { r: [0, 0, PI / 2], noLine: true });
  // 어깨 망토
  add(up, lathe([[0.45, 0.8], [0.47, 0.83], [0.38, 1.02], [0.24, 1.16], [0.001, 1.2]]), TEAL);
  add(up, torus(0.455, 0.024), GOLD, [0, 0.82, 0], { r: [PI / 2, 0, 0], noLine: true });
  add(up, ball(0.075), 0xf2584a, [0, 1.03, 0.36]);
  m.cape = G(up, 0, 1.05, -0.1); add(m.cape, cape(0.34, 0.5, 0.98, 0.7), DEEP, null, { noLine: true, two: true });
  add(m.cape, cape(0.37, 0.54, 1.02, 0.73), 0x1d120d, null, { noLine: true });
  const arm = k => { const s = G(up, k * 0.31, 1.0, 0); add(s, limb(0.13, 0.12, 0.2), W); const f = G(s, 0, -0.24, 0);
    add(f, lathe([[0.001, 0.08], [0.11, 0.05], [0.13, -0.08], [0.2, -0.25], [0.17, -0.26], [0.001, -0.2]]), W, null, { noLine: true, two: true }); add(f, torus(0.19, 0.022), TEAL, [0, -0.245, 0], { r: [PI / 2, 0, 0], noLine: true }); add(f, ball(0.1), SK, [0, -0.32, 0]); return { s, f }; };
  m.L = arm(1); m.R = arm(-1);
  const head = m.head = G(up, 0, 1.56, 0.03);
  add(head, ball(0.44, 32, 24), SK, null, { s: [1, 0.94, 0.94] });
  eyes(head, 0.165, -0.04, 0.385, 0x2f9c8c, 1.6);
  for (const k of [-1, 1]) add(head, ball(0.07), 0xf59a8c, [k * 0.27, -0.16, 0.325], { s: [1.1, 0.6, 0.4], r: [0, k * 0.6, 0], noLine: true });
  add(head, ball(0.035), 0xc8604e, [0, -0.2, 0.405], { s: [1.3, 0.6, 0.5], noLine: true });
  // 머리카락
  add(head, dome(0.485), BL, [0, 0.03, -0.03], { s: [1.02, 0.98, 1] });
  add(head, ball(0.47), BL, [0, -0.05, -0.12], { s: [1.03, 1, 0.86] });
  for (const [x, l, t] of [[-0.33, 0.27, 0.5], [-0.17, 0.2, 0.25], [0.02, 0.17, -0.1], [0.19, 0.21, -0.3], [0.34, 0.27, -0.5]]) add(head, ball(0.14, 14, 10), BL, [x, 0.17 - Math.abs(x) * 0.12, 0.385 - Math.abs(x) * 0.33], { s: [0.95, l * 5.4, 0.55], r: [0.1, 0, t * -0.55], noLine: false });
  m.mane = G(head, 0, 0, -0.1);
  for (const k of [-1, 1]) add(m.mane, horn([[k * 0.38, 0, 0.12], [k * 0.47, -0.3, 0.16], [k * 0.4, -0.66, 0.2]], 0.13, 10, 0.12), BL);
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) / 2.5; add(m.mane, horn([[x * 0.32, 0, -0.26], [x * 0.42, -0.4, -0.36], [x * 0.4, -0.86, -0.32]], 0.17, 10, 0.12), i % 2 ? BL : 0xe3b04e); }
  // 사제 모자와 십자 장식
  add(head, lathe([[0.36, 0], [0.38, 0.06], [0.36, 0.28], [0.2, 0.46], [0.001, 0.52]]), W, [0, 0.33, -0.08], { r: [-0.18, 0, 0] });
  add(head, torus(0.375, 0.035), TEAL, [0, 0.36, -0.08], { r: [PI / 2 - 0.18, 0, 0] });
  add(head, cyl(0.03, 0.03, 0.2, 8), GOLD, [0, 0.56, 0.235], { r: [-0.3, 0, 0], noLine: true }); add(head, cyl(0.03, 0.03, 0.14, 8), GOLD, [0, 0.58, 0.235], { r: [0, 0, PI / 2], noLine: true });
  // 지팡이
  const w = m.axe = G(m.R.f, 0, -0.32, 0.02); add(w, cyl(0.035, 0.04, 1.7, 10), 0x8a5f38, [0, 0.25, 0]); add(w, torus(0.2, 0.035), GOLD, [0, 1.32, 0]); add(w, cone(0.06, 0.18, 8), GOLD, [0, 1.63, 0]);
  for (const k of [-1, 1]) add(w, cone(0.05, 0.16, 8), GOLD, [k * 0.28, 1.32, 0], { r: [0, 0, k * -PI / 2] });
  add(w, ball(0.115), mat(0xbffff2, 1), [0, 1.32, 0]);
  return m;
}

const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

const part = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
// 기본 공격: 쉬는 자세를 기억해 두고 atk가 공격 자세를 잡은 뒤, 끝날 무렵 쉬는 자세로 부드럽게 돌아간다
// 3타가 땅에 닿는 순간은 전체의 42%(HITP). index.html의 SLAMP와 같아야 한다
const HITP = 0.42;
function strike(m, s, atk) {
  const J = [m.tilt, m.up, m.head, m.L.s, m.L.f, m.R.s, m.R.f, m.axe, m.legs[0], m.legs[1], m.cape, m.mane], A = J.map(j => [j.rotation.x, j.rotation.y, j.rotation.z]), y = m.tilt.position.y, p = 1 - s.swing;
  atk(m, s.hit || 0, p, s); const k = ease(part(p, 0.66, 1)); if (!k) return;
  J.forEach((j, i) => j.rotation.set(lerp(j.rotation.x, A[i][0], k), lerp(j.rotation.y, A[i][1], k), lerp(j.rotation.z, A[i][2], k)));
  m.tilt.position.y = lerp(m.tilt.position.y, y, k); m.tilt.position.z *= 1 - k;
}
// 날아올라 앞으로 한 바퀴 돈 뒤 떨어진다. 돌려주는 값은 내려찍은 정도(0~1)
function leap(m, p, high) {
  const fl = part(p, 0.02, HITP - 0.04), dn = ease(part(p, HITP - 0.13, HITP));
  m.tilt.rotation.x = fl < 1 ? ease(fl) * PI * 2 : 0; m.tilt.position.y = 0.95 + Math.sin(part(p, 0, HITP) * PI) * high - 0.24 * dn; m.tilt.position.z = 0.55 * part(p, 0, HITP);
  m.legs[0].rotation.x = lerp(-1.3, -1.0, dn); m.legs[1].rotation.x = lerp(-0.7, 0.85, dn); m.up.rotation.set(lerp(-0.2, 0.7, dn), 0, 0); m.head.rotation.x = lerp(0.1, -0.7, dn); m.cape.rotation.x = lerp(0.3, 1.15 - 0.5 * part(p, HITP, 0.7), dn); m.mane.rotation.x = 0.5 * dn; return dn;
}
function heroAtk(m, h, p, s) {
  if (h === 0) { // 1타: 크게 내딛으며 허리를 돌려 가로로 벤다
    const k = ease(part(p, 0, 0.32)), a = lerp(-1.7, 1.05, k); m.tilt.position.set(0, 0.95 - 0.16 * k, 0.5 * k); m.up.rotation.set(0.34, a, 0); m.head.rotation.set(-0.35, -a * 0.6, 0);
    m.R.s.rotation.set(-1.3, 0, 0); m.R.f.rotation.set(-0.05, 0, 0); m.axe.rotation.set(1.75, 0, 0); m.L.s.rotation.set(lerp(-1.2, 0.8, k), 0, 0.7); m.L.f.rotation.set(-0.5, 0, 0);
    m.legs[0].rotation.x = lerp(0, 0.85, k); m.legs[1].rotation.x = lerp(0, -0.9, k); m.cape.rotation.x = 0.75; m.cape.rotation.z = -a * 0.25; }
  else if (h === 1) { // 2타: 웅크렸다 한 바퀴 돌아 솟구치며 올려 벤다
    const k = ease(part(p, 0, 0.42)); m.root.rotation.y = s.dir - ease(part(p, 0, 0.5)) * PI * 2; m.tilt.position.set(0, 0.8 + Math.sin(part(p, 0.04, 0.66) * PI) * 0.95, 0.2 * k); m.up.rotation.set(lerp(0.55, -0.3, k), lerp(0.7, -0.25, k), 0); m.head.rotation.set(lerp(-0.5, -0.1, k), 0, 0);
    m.R.s.rotation.set(lerp(-0.45, -2.85, k), 0, lerp(-0.5, 0.1, k)); m.R.f.rotation.set(-0.05, 0, 0); m.axe.rotation.set(lerp(1.7, 2.75, k), 0, 0); m.L.s.rotation.set(0.7, 0, lerp(0.5, 1.2, k)); m.L.f.rotation.set(-0.4, 0, 0);
    m.legs[0].rotation.x = lerp(-0.6, 0.55, k); m.legs[1].rotation.x = lerp(-0.6, -1.15, k); m.cape.rotation.x = 0.95; m.mane.rotation.x = 0.5; }
  else { // 3타: 두 손으로 치켜들고 공중제비를 돌아 땅을 내려찍는다
    const dn = leap(m, p, 1.5), arm = lerp(-2.75, -0.72, dn); m.R.s.rotation.set(arm, 0, 0.24); m.R.f.rotation.set(-0.08, 0, 0); m.L.s.rotation.set(arm, 0, -0.32); m.L.f.rotation.set(-0.15, 0, 0); m.axe.rotation.set(lerp(2.9, 1.8, dn), 0, 0.12); }
}
function poseHero(m, s) {
  const w = s.walk, mv = s.moving ? 1 : 0, t = s.time, br = Math.sin(t * 2.4);
  m.root.rotation.y = s.dir; m.tilt.rotation.set(0, 0, 0); m.tilt.position.set(0, 0.95, 0); m.up.rotation.set(0, 0, 0); m.head.rotation.set(-0.26, 0, 0);
  m.legs[0].rotation.x = Math.sin(w) * 0.75 * mv; m.legs[1].rotation.x = -Math.sin(w) * 0.75 * mv;
  m.body.position.y = -0.95 + Math.abs(Math.cos(w)) * 0.09 * mv; m.up.position.y = 0.82 + br * 0.012; m.up.rotation.x = 0.12 * mv; m.up.rotation.y = Math.sin(w) * 0.14 * mv;
  // 쉬는 자세: 도끼를 어깨 옆으로 비껴 든다
  m.L.s.rotation.set(Math.sin(w) * 0.6 * mv - 0.1, 0, 0.42); m.L.f.rotation.set(-0.55, 0, 0);
  m.R.s.rotation.set(-0.5 - Math.sin(w) * 0.25 * mv, 0, -0.42); m.R.f.rotation.set(-0.75, 0, 0); m.axe.rotation.set(0.72 - 0.95 * Math.max(0, Math.sin(s.dir)) + br * 0.03, 0, 0.78); // 오른쪽을 볼 때는 뒤로 젖혀 얼굴을 가리지 않게
  m.cape.rotation.z = 0; m.cape.rotation.x = 0.1 + 0.3 * mv + Math.sin(t * 3) * 0.04 + Math.sin(w * 2) * 0.05 * mv; m.mane.rotation.x = 0.06 * mv + Math.sin(t * 2.6) * 0.025;
  if (s.swing > 0) strike(m, s, heroAtk);
  if (s.spin) { m.root.rotation.y = s.spin; m.up.rotation.x = 0.1; m.R.s.rotation.set(-0.1, 0, -1.5); m.R.f.rotation.set(0, 0, 0); m.axe.rotation.set(0, 0, PI); m.L.s.rotation.set(0, 0, 1.35); m.L.f.rotation.set(0, 0, 0); m.cape.rotation.x = 0.85; m.mane.rotation.x = 0.4; }
  if (s.roll > 0) { const p = 1 - s.roll; m.tilt.rotation.x = p * PI * 2; m.tilt.position.y = 1.0; m.up.rotation.x = 0.7; m.head.rotation.x = 0.5; m.legs[0].rotation.x = m.legs[1].rotation.x = -1.5; m.R.f.rotation.x = -1.6; m.cape.rotation.x = 0.1; }
  if (s.dash) { m.up.rotation.x = 0.6; m.head.rotation.x = -0.4; m.cape.rotation.x = 1.0; m.legs[0].rotation.x = 1; m.legs[1].rotation.x = -0.9; }
  m.axe.visible = s.armed !== false; m.edge.color.set(s.edge); m.edge.emissive.set(s.glow ? s.edge : 0);
}
function poseMaren(m, s) {
  const w = s.walk, mv = s.moving ? 1 : 0, t = s.time, br = Math.sin(t * 2.2);
  m.root.rotation.y = s.dir; m.tilt.rotation.set(0, 0, 0); m.tilt.position.set(0, 0.2, 0);
  m.legs[0].rotation.x = Math.sin(w) * 0.7 * mv; m.legs[1].rotation.x = -Math.sin(w) * 0.7 * mv; m.body.position.y = -0.2 + Math.abs(Math.cos(w)) * 0.07 * mv;
  m.up.position.y = 0.25 + br * 0.01; m.up.rotation.set(0.07 * mv, 0, Math.sin(w) * 0.04 * mv); m.head.rotation.set(-0.16, 0, br * 0.02);
  m.L.s.rotation.set(Math.sin(w) * 0.45 * mv - 0.35, 0, 0.35); m.L.f.rotation.set(-0.5, 0, 0);
  m.R.s.rotation.set(-0.75, 0, -0.5); m.R.f.rotation.set(-0.35, 0, 0); m.axe.rotation.set(1.05, 0, 0.42);
  m.cape.rotation.x = 0.06 + 0.24 * mv + Math.sin(t * 2.8) * 0.03; m.mane.rotation.x = 0.1 * mv + Math.sin(t * 2.4) * 0.02;
  if (s.cast) { m.R.s.rotation.set(-1.9, 0, -0.5); m.axe.rotation.set(1.95, 0, 0.45); m.L.s.rotation.set(-1.9, 0, 0.6); m.head.rotation.x = -0.2; }
  if (s.down) { m.tilt.rotation.set(-1.35, 0, 0); m.tilt.position.set(0, 0.35, 0.7); }
}
// ── 모형 등록부: 처음 쓸 때 만들고, 같은 모형이 여럿이면 도형은 나눠 쓴다 ──
const defs = {}, pool = {};
H3.def = (name, build, pose, scale, fine, trail) => { defs[name] = { build, pose, scale: scale || 1, fine, trail }; }; // trail: 잔상을 남길 [부위, 안쪽 점, 끝 점] 목록
H3.has = name => !!defs[name];
function cloneModel(m) {
  const from = [], to = []; m.root.traverse(o => from.push(o)); const root = m.root.clone(); root.rotation.set(0, 0, 0); root.traverse(o => to.push(o));
  const map = v => v && v.isObject3D ? to[from.indexOf(v)] || v :/*멈춤 방지*/  Array.isArray(v) ? v.map(map) : v && v.constructor === Object ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, map(q)])) : v;
  return map(Object.assign({}, m));
}
function make(name) {
  const d = defs[name];
  if (!d.tpl) { Q = d.fine ? 1 : 0.62; d.tpl = d.build(); Q = 1; bake(d.tpl.root); d.pose(d.tpl, { dir: 0, walk: 0, time: 0, swing: 0, edge: '#d8dce4' }); const b = new TH.Box3().setFromObject(d.tpl.root); d.top = b.max.y; }
  const m = d.used ? cloneModel(d.tpl) : d.tpl; d.used = true;
  if (H3.rig) H3.rig(d, m);
  m.skin = { body: [], line: [] }; m.root.traverse(o => { if (m.skin[o.userData.k]) m.skin[o.userData.k].push(o); }); for (const o of m.skin.body) o.material = charMat; m.look = null; scene.add(m.root); return m;
}
const take = (name, i) => { const l = pool[name] || (pool[name] = []); return l[i] || (l[i] = make(name)); };
H3.warm = names => names.forEach(n => { if (defs[n]) take(n, 0).root.visible = false; });
// 다른 층으로 가면 앞 층의 모형을 비워 기억 공간을 아낀다
H3.drop = names => names.forEach(n => { const d = defs[n]; if (!d || !pool[n]) return; for (const m of pool[n]) scene.remove(m.root); d.tpl.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); delete pool[n]; d.tpl = null; d.used = false; });
H3.top = (name, s) => defs[name] && defs[name].top ? defs[name].top * defs[name].scale * (s || 1) * Math.cos(TILT) * U : 40; // 발밑에서 머리끝까지 화면 거리

// ── 무기 잔상: 조금 전 자세를 되짚어 날이 지나간 자리를 띠로 잇는다 ──
const TN = 34, trailMat = new TH.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: TH.DoubleSide }), trails = [0, 1].map(() => {
  const g = new TH.BufferGeometry(), I = []; g.setAttribute('position', new TH.BufferAttribute(new Float32Array(TN * 9), 3)); g.setAttribute('color', new TH.BufferAttribute(new Float32Array(TN * 12), 4));
  for (let i = 0; i < TN - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } g.setIndex(I); const q = new TH.Mesh(g, trailMat); q.frustumCulled = false; q.visible = false; q.renderOrder = 5; scene.add(q); return q; });
const v3 = new TH.Vector3(), t3 = [0, 1, 2].map(() => new TH.Color()), tc = new TH.Color(), STEP = 0.0125;
// 전설을 입은 표: 부위마다 상징을 얹는다. 자리는 종족마다 다르다 [머리 높이, 앞뒤, 크기, 손 높이, 크기, 가슴 높이, 앞, 크기, 모자 크기, 모자 높이]
const WEARAT = { hero: [.18, .07, .46, -.42, .16, .5, .66, .15, 1.2, .06], elf: [.12, 0, .44, -.36, .12, .56, .3, .12, 1.22, .06], fairy: [.12, 0, .44, -.36, .1, .5, .26, .11, 1.2, .1], dwarf: [.14, 0, .48, -.36, .16, .42, .68, .15], wolf: [.13, .02, .41, -.4, .16, .56, .56, .16] };
function wear(m, id, kind) {
  for (const q of m.lw || []) { q.parent.remove(q); q.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } m.lw = []; m.skin.body = m.skin.body.filter(o => !o.userData.lw); m.skin.line = m.skin.line.filter(o => !o.userData.lw); m.look = null;
  const X = window.ItemArt && ItemArt.legwear, A = WEARAT[kind.split(':')[0]] || WEARAT[m.wat] || WEARAT.hero; if (!X || !id) return;
  const put = (to, x, y, z, r, f, sl) => { if (!to) return; const g = new TH.Group(); Q = .7; f(g); Q = 1; bake(g); g.position.set(x, y, z); g.scale.setScalar(r); to.add(g); g.userData.lws = [sl, r]; m.lw.push(g); g.traverse(o => { if (o.isMesh) { o.userData.lw = 1; if (o.userData.k === 'body') { o.material = charMat; m.skin.body.push(o); } else if (o.userData.k === 'line') m.skin.line.push(o); } }); };
  for (const u of id.split(',')) { const e = X[u]; if (!e || !e.w) continue;
    if (e.s === 'H') put(m.head, 0, A[0] + (e.hat && A[9] || 0), A[1], A[2] * (e.hat && A[8] || 1), e.w, 'helm');
    if (e.s === 'G') [[m.L, 1], [m.R, -1]].forEach(([a, k]) => a && put(a.f, 0, A[3], 0, A[4], g => e.w(g, k), 'glove'));
    const W = m.lgw || .15; if (e.s === 'B') (m.legs || []).forEach((l, i) => put(l, 0, W * .95 - .78 - (m.dh || 0), 0, W * 1.13, g => e.w(g, i ? 1 : -1), 'boots'));
    if (e.s === 'N') put(m.up, 0, A[5], A[6], A[7], e.w, 'neck'); }
}
function posed(m, d, s) {
  if (m.head && (s.lw || '') !== (m.lwk || '')) { m.lwk = s.lw || ''; wear(m, m.lwk, s.kind || 'hero'); }
  // 능력이 발동하는 순간: 그 장비만 커졌다 돌아오며 환하게 빛나고 금빛 테가 선다
  if (m.lw && m.lw.length) for (const g of m.lw) { const [n, r] = g.userData.lws, t = Math.max(0, Math.min(1, (s.lg4 && s.lg4[n] || 0) / .6)), on = t > 0; g.scale.setScalar(r * (1 + .28 * Math.sin(Math.min(1, (1 - t) * 1.6 + .2) * PI) * (on ? 1 : 0))); if (on !== !!g.userData.on) { g.userData.on = on; g.traverse(o => { if (o.userData.k === 'body') o.material = on ? glowMat : charMat; if (o.userData.k === 'line') o.material = on ? lines.safe : lines['']; }); } }
  if (m.bt) { const b = s.boot || 0, B = m.bt, on = (n, v) => { for (const q of B[n]) q.visible = v; }; if (B.now !== b) { B.now = b; const k = b && b[3]; on('tall', !!b && k !== 'straw'); on('low', !!b); on('fur', k === 'fur'); on('claw', k === 'claw' || k === 'bone'); if (b) for (let i = 0; i < 3; i++) B.m[i].color.set(b[i]); } }
  if (d.trail && s.swing > 0 && !s.spin && !(s.roll > 0) && !s.dash) { const L = d.trail(m, s), p = 1 - s.swing; tc.set(s.edge || '#ffffff'); if (s.tr) for (let i = 0; i < 3; i++) t3[i].set(s.tr[i]);
    for (let i = 0; i < TN; i++) { const q = Math.max(0.005, p - i * STEP); d.pose(m, Object.assign({}, s, { swing: 1 - q })); m.root.updateMatrixWorld(true); const f = (1 - i / (TN - 1)) * (1 - part(p, 0.72, 0.95));
      L.forEach((e, n) => { const P = trails[n].geometry.attributes.position, C = trails[n].geometry.attributes.color; e[0].localToWorld(v3.set(...e[1])); P.setXYZ(i * 3, v3.x, v3.y, v3.z); const x = v3.x, y = v3.y, z = v3.z, z0 = z; e[0].localToWorld(v3.set(...e[2])); P.setXYZ(i * 3 + 2, v3.x, v3.y, v3.z); P.setXYZ(i * 3 + 1, lerp(x, v3.x, 0.72), lerp(y, v3.y, 0.72), lerp(z, v3.z, 0.72));
        C.setXYZW(i * 3, tc.r, tc.g, tc.b, 0); C.setXYZW(i * 3 + 1, lerp(tc.r, 1, 0.15), lerp(tc.g, 1, 0.15), lerp(tc.b, 1, 0.15), f * 0.8); C.setXYZW(i * 3 + 2, 1, 1, 1, f);
        if (s.tr) { const [a, b, c] = t3, k = s.tr[3], w = s.tr[4] * (k === 1 ? 1 + (i % 2 ? .16 : -.12) * Math.sin(i * 2.3 + p * 40) : 1), z = k === 2 ? f * (.45 + .55 * Math.pow(Math.sin(i * .55 - p * 14), 2)) : f; P.setXYZ(i * 3 + 2, x + (P.getX(i * 3 + 2) - x) * w, y + (P.getY(i * 3 + 2) - y) * w, z0 + (P.getZ(i * 3 + 2) - z0) * w); C.setXYZW(i * 3, a.r, a.g, a.b, k === 3 ? f * .55 : 0); C.setXYZW(i * 3 + 1, b.r, b.g, b.b, z * .9); C.setXYZW(i * 3 + 2, c.r, c.g, c.b, z); } }); }
    L.forEach((e, n) => { trails[n].geometry.attributes.position.needsUpdate = trails[n].geometry.attributes.color.needsUpdate = true; trails[n].visible = true; }); }
  d.pose(m, s); if (s.move && H3.move) H3.move(m, s); if (H3.rf && (s.rfl || m.rfa)) H3.rf(m, s);
}
/*GR_3D*/
// 층의 등급마다 달라 보이는 몬스터(디자인팀). e.gd 1 하드: 불씨가 새는 갈라진 몸과 불씨 셋의 관. 2 익스퍼트: 검게 탄 몸, 흰 혼불이 새는 금, 일곱 조각의 관
const GDC = [null, { deep: [1.0, .36, .06], hot: [1.0, .86, .42], dim: .84, ink: 0x2a0f06, n: 3, r: .34, h: .62, lo: 0xffe08a, hi: 0xff5f12 }, { deep: [.44, .52, 1.0], hot: [.96, .98, 1.0], dim: .36, ink: 0xe6ecff, n: 7, r: .42, h: .86, lo: 0x1c1b3a, hi: 0xffffff }];
const gdT = { value: 0 }, gdMat = [null], gdLine = [null], gdGeo = [null];
for (const i of [1, 2]) { const C = GDC[i], M = new TH.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }), v = a => 'vec3(' + a.map(x => x.toFixed(3)).join(',') + ')';
  M.onBeforeCompile = (q, r) => { charMat.onBeforeCompile(q, r); q.uniforms.gdT = gdT;
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGd = position;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGd; uniform float gdT;
      vec3 gH(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
      // 돌이 갈라진 금: 가장 가까운 두 칸의 거리 차가 작은 곳
      float gW(vec3 x) { vec3 b = floor(x), f = fract(x); float a = 9., c = 9.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) { vec3 o = vec3(float(i), float(j), float(k)); vec3 d = o + gH(b + o + 17.) - f; float l = dot(d, d); if (l < a) { c = a; a = l; } else if (l < c) c = l; } return sqrt(c) - sqrt(a); }`)
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `float gm = sin(vGd.x * 3.1 + 1.3) * sin(vGd.y * 2.7 + .6) + sin(vGd.z * 3.3 + 2.1 + vGd.y) * .8; gm = smoothstep(${i === 1 ? '.05, .5' : '-.25, .3'}, gm);
        float gw = gm > .01 ? gW(vGd * ${i === 1 ? '2.3' : '2.7'} + 3.) : 1., gp = .5 + .5 * sin(gdT * ${i === 1 ? '3.2' : '2.1'} + vGd.y * 4. + vGd.x * 2.);
        float gl = dot(outgoingLight, vec3(.3, .59, .11)); outgoingLight = mix(outgoingLight, ${i === 1 ? 'outgoingLight * vec3(1.0, .74, .62)' : 'vec3(gl) * vec3(.78, .80, 1.12)'}, ${i === 1 ? '.75' : '.72'}) * ${C.dim.toFixed(2)};
        float gc = gm * smoothstep(${i === 1 ? '.12, .05' : '.11, .04'}, gw), gh = gm * smoothstep(.40, .05, gw);
        outgoingLight += ${v(C.deep)} * gh * (.14 + .16 * gp); outgoingLight = mix(outgoingLight, mix(${v(C.deep)}, ${v(C.hot)}, smoothstep(.10, .02, gw) * (.55 + .45 * gp)), gc);
        gl_FragColor = vec4( outgoingLight, diffuseColor.a );`); };
  M.customProgramCacheKey = () => 'gd' + i; gdMat[i] = M; gdLine[i] = line(C.ink, i === 1 ? '0.036' : '0.05');
  // 관: 길쭉한 조각들을 한 덩어리로. 조각마다 아래는 빛, 위는 몸의 빛깔
  const P = [], K = [], c0 = new TH.Color(C.lo), c1 = new TH.Color(C.hi); for (let n = 0; n < C.n; n++) { const a = n / C.n * Math.PI * 2, hh = C.h * (i === 1 ? 1 : n % 2 ? .62 : 1), w = i === 1 ? .14 : .115, x = Math.cos(a) * C.r, z = Math.sin(a) * C.r, out = .32, tip = [x + Math.cos(a) * hh * out, hh, z + Math.sin(a) * hh * out], bot = [x, -hh * .3, z], ring = [0, 1, 2, 3].map(q => { const b = a + q * Math.PI / 2; return [x + Math.cos(b) * w, hh * .16, z + Math.sin(b) * w]; });
    for (let q = 0; q < 4; q++) { const A = ring[q], B = ring[(q + 1) % 4], sh = .8 + .2 * (q % 2); P.push(...tip, ...B, ...A, ...bot, ...A, ...B); for (const [c, f] of [[c1, sh], [c0, 1], [c0, 1], [c0, .9], [c0, 1], [c0, 1]]) K.push(c.r * f, c.g * f, c.b * f); } }
  const g = new TH.BufferGeometry(); g.setAttribute('position', new TH.Float32BufferAttribute(P, 3)); g.setAttribute('color', new TH.Float32BufferAttribute(K, 3)); gdGeo[i] = g; }
// 새 그림(look.js)이 켜져 있으면 그 칠 위에 같은 금을 낸다. 새 칠의 재질을 그대로 베껴 마지막 줄에만 덧대므로 빛과 그림자는 새 그림 그대로다
const gdNew = [], gdBody = i => { const LM = H3._ && H3._.mats && H3._.mats(); if (!LM || !LM.ch || !LM.ch.isShaderMaterial) return gdMat[i]; let q = gdNew[i]; if (q && q.from === LM.ch) return q.m;
  const C = GDC[i], h = i === 1, v = a => 'vec3(' + a.map(x => x.toFixed(3)).join(',') + ')', E = 'gl_FragColor=vec4(z,1.);}', s = LM.ch.fragmentShader, n = s.lastIndexOf(E), b = s.lastIndexOf('void main(){'); if (n < 0 || b < 0) { oops('등급의 칠', 'look.js의 마지막 줄이 달라졌다'); return LM.ch; }
  const m = LM.ch.clone(); m.uniforms = Object.assign({}, LM.ch.uniforms, { gdT }); m.fragmentShader = s.slice(0, b) + `uniform float gdT;
vec3 gdH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float gdW(vec3 x){vec3 b=floor(x),f=fract(x);float a=9.,c=9.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec3 o=vec3(float(i),float(j),float(k));vec3 d=o+gdH(b+o+17.)-f;float l=dot(d,d);if(l<a){c=a;a=l;}else if(l<c)c=l;}return sqrt(c)-sqrt(a);}
` + s.slice(b, n) + `float gm=sin(vO.x*3.1+1.3)*sin(vO.y*2.7+.6)+sin(vO.z*3.3+2.1+vO.y)*.8;gm=smoothstep(${h ? '.05,.5' : '-.25,.3'},gm);
float gw=gm>.01?gdW(vO*${h ? '2.3' : '2.7'}+3.):1.,gp=.5+.5*sin(gdT*${h ? '3.2' : '2.1'}+vO.y*4.+vO.x*2.),gl=dot(z,vec3(.3,.59,.11));
z=mix(z,${h ? 'z*vec3(1.,.74,.62)' : 'vec3(gl)*vec3(.78,.80,1.12)'},${h ? '.75' : '.72'})*${C.dim.toFixed(2)};
float gc=gm*smoothstep(${h ? '.12,.05' : '.11,.04'},gw),gh=gm*smoothstep(.40,.05,gw);z+=${v(C.deep)}*gh*(.14+.16*gp);z=mix(z,mix(${v(C.deep)},${v(C.hot)},smoothstep(.10,.02,gw)*(.55+.45*gp)),gc);` + s.slice(n);
  gdNew[i] = { from: LM.ch, m }; return m; };
const gdThin = [null, line(GDC[1].ink, '0.014'), line(GDC[2].ink, '0.024')], gdEdge = i => gdBody(i) === gdMat[i] ? gdLine[i] : gdThin[i];
const gdCM = new TH.MeshBasicMaterial({ vertexColors: true, side: TH.DoubleSide }), gdV = new TH.Vector3();
H3.gdCol = ['', '#ffb04a', '#e4ecff'];
// 슬라임처럼 속이 비치는 몸(제 재질을 따로 쓰는 것)은 그 재질의 세 빛깔만 바꾼다
const gdGelC = [null, [0x7a1c06, 0xff8a2a, 0xffe08a], [0x0c0b1c, 0x3a3c66, 0xeef2ff]], gdGel = (m, g) => { if ((m.gdg || 0) === g && !(g && m.gdL && m.gdL.some(a => a[0].material === a[1]))) return; m.gdg = g; if (!m.gdL) { m.gdL = []; m.root.traverse(o => { const q = o.material, u = q && q.uniforms; if (u && u.A && u.B && u.R && u.al) m.gdL.push([o, q]); }); }
  for (const a of m.gdL) { let q = a[1]; if (g) { q = a[g + 1]; if (!q) { q = a[g + 1] = a[1].clone(); ['A', 'B', 'R'].forEach((k, i) => { const c = new TH.Color(gdGelC[g][i]), v = q.uniforms[k].value; if (v.isColor) v.copy(c); else v.set(c.r, c.g, c.b); }); q.uniforms.al.value = Math.min(1, q.uniforms.al.value * 1.12); } } a[0].material = q; } };
function grade3(m, d, e) { const g = e.gd | 0; gdGel(m, g); if (!g) { if (m.gdc) m.gdc.visible = false; return; } gdT.value = e.time || 0;
  let o = m.gdc; if (!o) { o = m.gdc = new TH.Group(); o.add(new TH.Mesh(gdGeo[g], gdCM)); m.root.add(o); o.userData.g = g; } if (o.userData.g !== g) { o.children[0].geometry = gdGeo[g]; o.userData.g = g; }
  o.visible = !e.flash; const t = e.time || 0, top = (d.top || 1.6), k = Math.max(.56, Math.min(1.3, top / 1.7 * .84)); let x = 0, z = 0; if (m.head && m.head.isObject3D) { m.root.updateMatrixWorld(true); m.head.getWorldPosition(gdV); m.root.worldToLocal(gdV); x = gdV.x; z = gdV.z; }
  o.scale.setScalar(k); o.position.set(x, top * .98 + (.26 + .05 * Math.sin(t * 2.4)) * k, z); o.rotation.set(0, t * (g === 1 ? .9 : -.5), 0); }
/*GR_3D_END*/
let W = 0, H = 0, still = null;
H3.q = 1; // 화질: 느린 기기에서 낮춘다
function fit(w, h) { if (w > W || h > H) { W = Math.max(W, w); H = Math.max(H, h); R.setSize(W, H, false); } R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); }
function look(v, h, x, z, y) { cam.left = -v / 2; cam.right = v / 2; cam.top = h / 2; cam.bottom = -h / 2; { const A = look.yaw || 0; cam.position.set(x + Math.sin(A) * Math.cos(TILT) * 70, (y || 0) + Math.sin(TILT) * 70, z + Math.cos(A) * Math.cos(TILT) * 70); } cam.lookAt(x, y || 0, z); cam.updateProjectionMatrix(); }
// 구역이 바뀔 때 한 번: fill이 나무·집·벽을 담으면 하나로 합쳐 둔다
const CUT = { uCut: { value: new TH.Vector4(0, 0, 0, 0) } }, cutM = new Map(), cutOf = m => { if (cutM.has(m)) return cutM.get(m); const c = m.clone(), f0 = m.onBeforeCompile; c.onBeforeCompile = (sh, r) => { if (f0) f0.call(m, sh, r); sh.uniforms.uCut = CUT.uCut; sh.fragmentShader = 'uniform vec4 uCut;\n' + sh.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `void main() { if (uCut.w > 0. && gl_FragCoord.z < uCut.z) { vec2 q = (gl_FragCoord.xy - uCut.xy) / uCut.w; float a = smoothstep(1., .62, length(q * vec2(1.3, .85))) * 1.05; vec2 b = mod(floor(gl_FragCoord.xy), 4.); float d = mod(b.x * 5. + b.y * 7. + b.x * b.y * 3., 16.) / 16.; if (d < a) discard; }`); }; c.customProgramCacheKey = () => 'cut' + (m.customProgramCacheKey ? m.customProgramCacheKey() : ''); cutM.set(m, c); return c; }, cutV = new TH.Vector3();
const CELL = 16; // 배경 한 칸(모형 단위, 게임 거리 320)
function cells(root) { if (H3.noLight) return; const M = new Map(), at = (x, z) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let g = M.get(k); if (!g) M.set(k, g = new TH.Group()); return g; };
  for (const c of root.children.slice()) if (c.userData.still) at(c.position.x, c.position.z).add(c);
  for (const b of root.userData.bag || []) { const e = b.mx.elements, g = at(e[12], e[14]); (g.userData.bag = g.userData.bag || []).push(b); } root.userData.bag = []; for (const g of M.values()) root.add(g); }
H3.setStill = fill => { if (still) { scene.remove(still); still.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } still = new TH.Group(); Q = 0.8; fill(still); Q = 1; cells(still); bake(still); still.traverse(o => { if (o.isMesh) { o.frustumCulled = true; o.material = Array.isArray(o.material) ? o.material.map(cutOf) : cutOf(o.material); } }); scene.add(still); };
// 큰 땅: 조각마다 묶어 세우고, 멀어지면 버린다
const chunks = new Map(); H3.unchunk = k => { const c = chunks.get(k); if (!c) return; scene.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); chunks.delete(k); };
H3.chunk = (k, fill) => { H3.unchunk(k); const c = new TH.Group(); Q = 0.8; try { fill(c); } catch (e) { console.error('큰 땅의 물건', e); } Q = 1; bake(c); c.traverse(o => { if (o.isMesh) o.frustumCulled = true; }); chunks.set(k, c); scene.add(c); };
/*FIELDLAG*/H3.chunkJob = k => { const c = new TH.Group(); return { add: f => { const P = window.NP; Q = 0.8; if (P) P.vc = 1; try { f(c); } catch (e) { console.error('큰 땅의 물건', e); } if (P) P.vc = 0; Q = 1; }, end: () => { H3.unchunk(k); bake(c); c.traverse(o => { if (o.isMesh) o.frustumCulled = true; }); chunks.set(k, c); scene.add(c); } }; };
H3.bounce = bounce0; const ISO = 1 / Math.sqrt(DEPTH); H3.iso = false; H3.at = (x, y) => H3.iso ? [x / U * ISO, y / U * ISO] : [x / U, y / U / DEPTH]; H3.depth = DEPTH; H3.ents = null;
// ents: {kind,x,y(발밑),s,look,...자세값}. v: 보이는 게임 영역 {x,y,w,h}, k: 게임 거리 1의 픽셀 수
const bad = {}, oops = (n, x) => { if (!bad[n]) { bad[n] = 1; console.error('모형 ' + n, x); } }; // 모형 하나의 오류로 화면 전체가 멈추지 않게 한다
// 가려진 사람의 윤곽: 보이는 곳에 표시를 해 두고, 표시가 없는 곳(집이나 나무 뒤)만 한 가지 색으로 옅게 덧그린다
const ghMs = [new Map(), new Map()], ghOf = (q, n) => { const ghM = ghMs[n - 1]; if (Array.isArray(q)) return q.map(x => ghOf(x, n)); if (!q || !q.clone) return q; let c = ghM.get(q); if (!c) { c = q.clone(); c.onBeforeCompile = q.onBeforeCompile; c.customProgramCacheKey = q.customProgramCacheKey; c.transparent = true; c.opacity = (q.opacity === undefined ? 1 : q.opacity) * (q.side === TH.BackSide ? .3 : .5) * (n > 1 ? .55 : 1); ghM.set(q, c); ghM.set(c, c); } return c; },
  ghPut = (m, on) => { on = +on || 0; if (on === (m.gho || 0)) return; m.gho = on; m.root.traverse(o => { if (!o.material) return; if (on) { o.userData.m0 = o.userData.m0 || o.material; o.material = ghOf(o.userData.m0, on); } else if (o.userData.m0) { o.material = o.userData.m0; o.userData.m0 = null; } }); }; // 친구가 쓴 기술은 비치게(3팀)
const SL = [], silMk = new TH.MeshBasicMaterial({ colorWrite: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -90000, stencilWrite: true, stencilRef: 1, stencilFunc: TH.AlwaysStencilFunc, stencilZPass: TH.ReplaceStencilOp }),
  silOf = c => new TH.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, depthWrite: false, depthFunc: TH.GreaterDepth, stencilWrite: true, stencilRef: 1, stencilFunc: TH.NotEqualStencilFunc, stencilZPass: TH.ReplaceStencilOp }), silC = { me: silOf(0xd8fff4), man: silOf(0xe8dcc4), mob: silOf(0xc49a86) };
function sil() { const keep = [], vis = scene.children.map(o => o.visible), ac = R.autoClear; for (const o of scene.children) if (!o.isLight) o.visible = false; for (const [m] of SL) { m.root.visible = true; m.root.traverse(o => { if (o.isMesh || o.isSprite || o.isLine) { keep.push([o, o.visible, o.material]); if (!m.skin.body.includes(o)) o.visible = false; } }); }
  R.autoClear = false; try { for (const [m] of SL) for (const o of m.skin.body) o.material = silMk; R.render(scene, cam); for (const [m, c] of SL) for (const o of m.skin.body) o.material = silC[c] || silC.man; R.render(scene, cam); } finally { R.autoClear = ac; for (const [o, v, mt] of keep) { o.visible = v; o.material = mt; } scene.children.forEach((o, i) => { o.visible = vis[i]; }); } }
const offQ = (e, v, d) => { const x = e.x - v.x - v.w / 2, y = e.y - v.y - v.h / 2, m = H3.qvm; if (!m || H3.noLight) return false;
  const b = Math.max(e.big || 0, (d.top || 6) * d.scale * (e.s || 1) * U * 1.3, 120), a = m[0] * x + m[2] * y, c = m[1] * x + m[3] * y; return Math.abs(a) > v.w / 2 + b || c < -v.h / 2 - b * .7 || c > v.h / 2 + b * 1.15 + (e.lift || 0) * U; };
/*FRONTFIRST*/// 한 조각의 세모를 카메라에 가까운 것부터 늘어놓는다(칸 512개에 나눠 담기). 모습은 같고, 가려질 점을 칠하지 않는다
const FSN = 512, fsSort = c => { const A = H3.yaw, d0 = Math.sin(A) * Math.cos(TILT), d1 = Math.sin(TILT), d2 = Math.cos(A) * Math.cos(TILT); c.traverse(o => { const g = o.isMesh && !o.isInstancedMesh && o.userData.k === 'body' && !Array.isArray(o.material) && o.geometry, P = g && g.attributes.position; if (!P || P.isInterleavedBufferAttribute || g.morphAttributes.position || g.groups.length) return;
  const p = P.array, ix = g.index && g.index.array, n = (ix ? ix.length : P.count) / 3 | 0; if (n < 64) return; const g0 = g.index; const K = new Float32Array(n), BK = new Uint8Array(n); let bn = 0; let a = 1e9, b = -1e9; for (let i = 0; i < n; i++) { let s = 0; { /*FIELDLITE*/const u = (ix ? ix[i * 3] : i * 3) * 3, v = (ix ? ix[i * 3 + 1] : i * 3 + 1) * 3, w = (ix ? ix[i * 3 + 2] : i * 3 + 2) * 3, ax = p[v] - p[u], ay = p[v + 1] - p[u + 1], az = p[v + 2] - p[u + 2], bx = p[w] - p[u], by = p[w + 1] - p[u + 1], bz = p[w + 2] - p[u + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; if (nx * d0 + ny * d1 + nz * d2 < -.04 * Math.sqrt(nx * nx + ny * ny + nz * nz)) { BK[i] = 1; bn++; } } for (let j = 0; j < 3; j++) { const q = (ix ? ix[i * 3 + j] : i * 3 + j) * 3; s += p[q] * d0 + p[q + 1] * d1 + p[q + 2] * d2; } K[i] = s; if (s < a) a = s; if (s > b) b = s; }
  const f = (FSN - 1) / Math.max(1e-6, b - a), N = new Uint32Array(FSN + 2), kb = i => BK[i] ? FSN : (b - K[i]) * f | 0; for (let i = 0; i < n; i++) N[kb(i) + 1]++; for (let i = 0; i <= FSN; i++) N[i + 1] += N[i]; const I = new (P.count > 65535 ? Uint32Array : Uint16Array)(n * 3); for (let i = 0; i < n; i++) { const w = N[kb(i)]++ * 3; for (let j = 0; j < 3; j++) I[w + j] = ix ? ix[i * 3 + j] : i * 3 + j; } g.setIndex(new TH.BufferAttribute(I, 1)); g.userData.fs = [g0, g.index]; if (o.matrixWorld.determinant() > 0) { g.userData.fv = (n - bn) * 3; g.userData.fy = A; g.setDrawRange(0, H3.flOff ? Infinity : g.userData.fv); } }); };
/*FIELDLITE*/// 등진 세모까지 모두(1) 또는 보이는 것만(0). 그림자를 굽는 동안과 견줄 때 쓴다
let flY = 0; const flAll = all => { for (const c of chunks.values()) c.traverse(o => { const g = o.geometry, n = g && g.userData.fv; if (n != null) g.setDrawRange(0, all || H3.flOff || H3.fsOff || g.userData.fy !== flY ? Infinity : n); }); }; H3.flAll = flAll; H3.flSet = on => { H3.flOff = !on; flAll(0); };
// 관리자가 이 기기에서 켜고 끄며 견줄 때만 쓴다
H3.fsSet = on => { H3.fsOff = !on; for (const c of chunks.values()) c.traverse(o => { const f = o.geometry && o.geometry.userData.fs; if (f) o.geometry.setIndex(f[on ? 1 : 0]); }); flAll(0); };
H3.frame = (g, v, k, ents) => { SL.length = 0;
  for (const q of trails) q.visible = false;
  const n = {}; for (const name in pool) for (const m of pool[name]) m.root.visible = false;
  for (const e of ents) { const d = defs[e.kind]; if (!d || !H3.yaw && (e.x < v.x - (e.big || 90) || e.x > v.x + v.w + (e.big || 90) || e.y < v.y - 20 || e.y > v.y + v.h + (e.big || 130)) || H3.yaw && Math.hypot(e.x - v.x - v.w / 2, e.y - v.y - v.h / 2) > (v.w + v.h) * 0.9 + 200) continue; // 화면 밖은 건너뛴다
    const i = n[e.kind] = (n[e.kind] || 0) + 1, m = take(e.kind, i - 1); if (H3.yaw && offQ(e, v, d)) continue; const q = d.scale * (e.s || 1); m.root.visible = true; if (e.sil) SL.push([m, e.sil]);
    const p = H3.at(e.x, e.y); { const fr = (e.front || 0) * Math.cos(TILT), A = H3.yaw || 0; m.root.position.set(p[0] + fr * Math.sin(A), (e.lift || 0) + (e.front || 0) * Math.sin(TILT), p[1] + fr * Math.cos(A)); } // 몬스터 앞으로 당겨 그리는 만큼은 돌아간 카메라 쪽으로
 m.root.scale.set(q, q, q); try { posed(m, d, e); if (e.gd || m.gdc) grade3(m, d, e); } catch (x) { oops(e.kind, x); }
    if (e.sq || e.lx || e.ly || m.reel) { const k = e.sq || 0; m.reel = !!(e.sq || e.lx || e.ly); m.root.rotation.order = 'ZXY'; m.root.rotation.x = e.ly || 0; m.root.rotation.z = -(e.lx || 0); m.root.scale.set(q * (1 + k * 0.6), q * (1 - k), q * (1 + k * 0.6)); } // 맞아서 휘청이는 몸
    const l = (e.flash ? 'f' : e.ice ? 'i' + (e.jc || '') : e.gd ? 'g' + e.gd : '') + '|' + (e.look || ''); if (l !== m.look) { m.look = l; const LM = H3._.mats && H3._.mats(); for (const o of m.skin.body) { o.material = e.flash ? (LM ? LM.fl : flashMat) : e.ice ? (e.jc ? jcMat(e.jc) : iceMat) : e.gd ? gdBody(e.gd) : LM ? LM.ch : charMat; o.castShadow = o.receiveShadow = !!LM; } for (const o of m.skin.line) o.material = e.gd && !e.look ? gdEdge(e.gd) : lines[e.look || ''] || lines['']; } ghPut(m, e.gho); }
  if (still) still.visible = !v.bare; for (const c of chunks.values()) c.visible = !v.bare; if (flY !== (H3.yaw || 0)) { flY = H3.yaw || 0; flAll(0); } if (H3.yaw && !H3.fsOff) for (const c of chunks.values()) if (!c.fs) { c.fs = 1; fsSort(c); break; } // 한 장면에 한 조각씩
  const w = Math.max(16, Math.round(v.w * k * H3.q)), h = Math.max(16, Math.round(v.h * k * H3.q)); fit(w, h);
  const c = H3.at(v.x + v.w / 2, v.y + v.h / 2); look.yaw = H3.yaw || 0; look(v.w / U, v.h / U, c[0], c[1]); look.yaw = 0; if (H3.cut && H3.yaw) { const q = H3.at(H3.cut[0], H3.cut[1]); cam.updateMatrixWorld(); cutV.set(q[0], 1.1, q[1]).project(cam); CUT.uCut.value.set((cutV.x + 1) / 2 * w, (cutV.y + 1) / 2 * h, (cutV.z + 1) / 2 - .002, 50 * k * H3.q); } else CUT.uCut.value.w = 0; R.render(scene, cam); if (H3.yaw && SL.length) sil();
  g.drawImage(cv, 0, H - h, w, h, v.x, v.y, v.w, v.h);
};
/*SHWARM*/const wmG = { drawImage() { }, save() { }, restore() { } }, frame0 = H3.frame;
// 모형을 작은 그림 한 장에 실제로 그려, 처음 보일 때 지을 것을 미리 짓는다. 화면에는 옮기지 않는다
H3.prime = (x, y, L) => { const E = L.filter(e => defs[e.kind]).map(e => Object.assign({ x, y, s: 1, dir: 0, walk: 0, time: 0, wind: 0, swing: 0, big: 60 }, e)); for (let i = 0; i < E.length; i += 12) H3._.R.shadowMap.needsUpdate = true, frame0(wmG, { x: x - 200, y: y - 200, w: 400, h: 400, bare: 1 }, .12, E.slice(i, i + 12)); };
// 인벤토리 인형처럼 모형 하나만 그린다. x·y: 발밑, h: 그릴 크기
H3.solo = (g, name, s, x, y, h) => {
  for (const q of trails) q.visible = false;
  for (const q in pool) for (const m of pool[q]) m.root.visible = false; if (still) still.visible = false; for (const c of chunks.values()) c.visible = false;
  const m = take(name, 0), n = Math.min(1000, Math.ceil(h * (FINE ? 1 : 1.6))); if (m.gdc) m.gdc.visible = false; m.root.visible = true; m.root.position.set(0, 0, 0); m.root.scale.set(1, 1, 1); m.root.rotation.x = m.root.rotation.z = 0; if (m.look && m.look !== '|') { m.look = null; for (const o of m.skin.body) o.material = charMat; for (const o of m.skin.line) o.material = lines['']; } posed(m, defs[name], s); if (s.gz) m.root.scale.setScalar(s.gz); if (s.gd) { grade3(m, defs[name], s); m.look = 'solo' + s.gd; for (const o of m.skin.body) o.material = gdBody(s.gd); for (const o of m.skin.line) o.material = gdEdge(s.gd); } const PL = s && s.lkp && H3.soloLook && H3.soloLook(); if (PL) { m.look = 'pt'; for (const q of trails) q.visible = false; for (const o of m.skin.body) o.material = PL.m; for (const o of m.skin.line) o.material = PL.l; }
  fit(n, n); look(VIEW, VIEW, 0, 0, MID); R.render(scene, cam); { const e = 2, r = h / n, X0 = x - h / 2, Y0 = y - h * (0.5 + MID * Math.cos(TILT) / VIEW); g.drawImage(cv, e, H - n + e, n - 2 * e, n - 2 * e, X0 + e * r, Y0 + e * r, h - 2 * e * r, h - 2 * e * r); } // 가장자리에 앞 그림의 줄이 묻지 않게
};
H3.def('hero', buildHero, poseHero, 1, true, m => [[m.axe, [0, 0.55, 0], [0, 1.5, 0]]]); H3.def('maren', buildMaren, poseMaren, 0.94, true);
H3.kit = { bake, charMat, TH, PI, add, G, S, mat, ball, dome, cyl, cone, torus, lathe, limb, horn, cape, eyes, lerp, ease, part, strike, leap, HITP, heroAtk, poseHero, buildHero, ramp };
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); H3.ok = false; });
cv.addEventListener('webglcontextrestored', () => { H3.ok = true; });
H3._ = { defs, R, scene, cam, cv, fit, look, lines, bodyMat, charMat, U, pool, CUT, chunks, still: () => still, H: () => H, cell: z => { const W = H3.sizeW || 26, k = 1 / (32 / U / Math.sqrt(DEPTH)); return (X, Y) => { const t = z.t[(Y * k | 0) * W + (X * k | 0)]; return t === 0 || t === 4; }; } };
H3.ok = true;
return H3;
})();
