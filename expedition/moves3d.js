// 종족마다 하나씩 있는 이동기의 동작. hero3d.js와 races3d.js 다음에 불러온다.
// 자세 값 s.move = { k: 동작 이름, p: 나아간 정도 0~1 }을 받으면 평소 자세 위에 덧씌운다. hero3d.js의 posed()가 부른다
(() => {
'use strict';
if (!window.H3 || !H3.ok) return;
const { lerp, ease, part, PI } = H3.kit, sin = Math.sin;
const both = (m, x, z) => { m.R.s.rotation.set(x, 0, -z); m.L.s.rotation.set(x, 0, z); };
const MOVE = {
  // 야만전사: 도끼를 머리 위로 젖히고 활처럼 휘어 뛰어오른다. 내려찍기는 이어지는 3타가 맡는다
  leap(m, p) {
    const up = ease(part(p, 0, 0.3)), dn = ease(part(p, 0.6, 1)); m.tilt.position.set(0, 0.95 + sin(lerp(0.06, 0.94, p) * PI) * 2.1, 0); m.tilt.rotation.x = lerp(-0.45 * up, 0.35, dn);
    m.up.rotation.set(lerp(-0.4 * up, 0.25, dn), 0, 0); m.head.rotation.set(lerp(-0.1, -0.5, dn), 0, 0); both(m, -2.9 * up, -0.26); m.R.f.rotation.set(-0.3, 0, 0); m.L.f.rotation.set(-0.3, 0, 0); m.axe.rotation.set(lerp(1.2, 3.1, up), 0, 0.12);
    m.legs[0].rotation.x = lerp(-1.5 * up, -0.9, dn); m.legs[1].rotation.x = lerp(1.0 * up, 0.5, dn); m.cape.rotation.x = 1.25; m.mane.rotation.x = 0.55; },
  // 엘프: 바람 위에 비스듬히 서서 적의 머리 위를 훌쩍 넘어간다
  glide(m, p, s) {
    const k = ease(part(p, 0, 0.18)); m.root.rotation.y = s.dir - 0.7 * k; m.tilt.position.set(0, 0.95 - 0.1 * k + sin(p * PI) * 1.75, 0); m.tilt.rotation.set(-0.12 * k, 0, 0.42 * k);
    m.up.rotation.set(0.12 * k, 0.3 * k, -0.15 * k); m.head.rotation.set(-0.3, 0.35 * k, -0.25 * k); m.legs[0].rotation.x = -0.95 * k; m.legs[1].rotation.x = 0.7 * k; m.L.s.rotation.set(-0.7 * k, 0, 1.25 * k + 0.3); m.L.f.rotation.set(-0.1, 0, 0); m.R.s.rotation.set(0.5 * k, 0, -1.25 * k - 0.3); m.R.f.rotation.set(-0.15, 0, 0); m.cape.rotation.x = 1.45 * k; m.mane.rotation.x = 0.7 * k; },
  // 요정: 지팡이를 앞으로 뻗고 엎드려 난 뒤, 날개를 펴며 바로 선다
  fly(m, p, s) {
    const k = ease(part(p, 0, 0.2)), f = sin(s.time * 60) * 0.75; m.tilt.position.set(0, 1.25 + sin(p * PI) * 1.5, 0); m.tilt.rotation.x = 1.1 * k; m.up.rotation.set(-0.1, 0, 0); m.head.rotation.set(-0.85 * k, 0, 0);
    m.R.s.rotation.set(-2.95 * k, 0, -0.05); m.R.f.rotation.set(0, 0, 0); m.axe.rotation.set(2.9 * k, 0, 0); m.L.s.rotation.set(0.7 * k, 0, 0.5); m.L.f.rotation.set(0, 0, 0); m.legs[0].rotation.x = 0.35; m.legs[1].rotation.x = 0.6; m.cape.rotation.x = 0.35;
    if (m.wl) { m.wl.rotation.set(0, 0.2 - f, 0.25); m.wr.rotation.set(0, -0.2 + f, -0.25); } },
  // 드워프: 망치를 치켜들고 뛰어넘으며, 내려서면서 앞으로 박는다
  charge(m, p) {
    const k = ease(part(p, 0, 0.15)), w = p * 26; m.tilt.position.set(0, 0.95 + sin(p * PI) * 1.7, 0); m.tilt.rotation.x = 0.42 * k; m.up.rotation.set(0.32 * k, sin(w) * 0.1, 0); m.head.rotation.set(-0.75 * k, 0, 0);
    both(m, lerp(-2.7 * k, -0.95, ease(part(p, 0.55, 0.95))), -0.3); m.R.f.rotation.set(-0.15, 0, 0); m.L.f.rotation.set(-0.15, 0, 0); m.axe.rotation.set(1.55 * k, 0, 0.1); m.legs[0].rotation.x = -1.2 * k; m.legs[1].rotation.x = -0.7 * k; m.cape.rotation.x = 1.0; m.mane.rotation.x = -0.35 * k; },
  // 늑대인간: 네 발로 박차고 올라 두 발톱을 앞으로 뻗는다. 발톱으로 내리찢기는 이어지는 3타가 맡는다
  pounce(m, p) {
    const k = ease(part(p, 0, 0.22)); m.tilt.position.set(0, 0.95 + sin(lerp(0.06, 0.94, p) * PI) * 1.8, 0); m.tilt.rotation.x = lerp(0.75, 1.0, p) * k; m.up.rotation.set(-0.15, 0, 0); m.head.rotation.set(-0.85 * k, 0, 0);
    m.R.s.rotation.set(-2.6 * k, 0, -0.35); m.L.s.rotation.set(-2.6 * k, 0, 0.35); m.R.f.rotation.set(-0.1, 0, 0); m.L.f.rotation.set(-0.1, 0, 0); m.legs[0].rotation.x = lerp(1.0, -0.4, ease(part(p, 0.6, 1))); m.legs[1].rotation.x = lerp(0.6, -0.8, ease(part(p, 0.6, 1))); if (m.tail) m.tail.rotation.set(0.75, 0, 0); m.mane.rotation.x = 0.4; }
};
const BACK = { glide: 0.78, fly: 0.7, charge: 0.86 }; // 이 뒤로는 선 자세로 부드럽게 돌아온다. 도약과 덮치기는 내려찍기로 바로 이어진다
H3.move = (m, s) => {
  const q = s.move, f = MOVE[q.k]; if (!f) return; const b = BACK[q.k], k = b ? ease(part(q.p, b, 1)) : 0;
  const J = [m.tilt, m.up, m.head, m.L.s, m.L.f, m.R.s, m.R.f, m.axe, m.legs[0], m.legs[1], m.cape, m.mane], A = k ? J.map(j => [j.rotation.x, j.rotation.y, j.rotation.z]) : 0, y = m.tilt.position.y, ry = m.root.rotation.y;
  f(m, q.p, s); if (!k) return; J.forEach((j, i) => j.rotation.set(lerp(j.rotation.x, A[i][0], k), lerp(j.rotation.y, A[i][1], k), lerp(j.rotation.z, A[i][2], k))); m.tilt.position.y = lerp(m.tilt.position.y, y, k); m.root.rotation.y = lerp(m.root.rotation.y, ry, k);
};
H3.moveOf = { barb: 'leap', gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',gunner:'glide',elf: 'glide', fairy: 'fly', dwarf: 'charge', wolf: 'pounce' };
})();
