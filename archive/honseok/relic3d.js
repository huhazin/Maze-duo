// 깨어난 유물이 주인공 곁에서 보이는 모습. items3d.js와 heroes.js 다음에 불러온다. 이름은 'rel:층'
// 자세: turn 도는 각도, hot 0~1 힘을 낼 때의 부풀기
(() => {
'use strict';
const H3 = window.H3, K = window.K4, A = window.ItemArt; if (!H3 || !H3.ok || !K || !A || !A.build) return;
const { TH, G } = K;
for (const f of [1, 2, 3]) H3.def('rel:' + f, () => { const root = new TH.Group(), b = G(root, 0, 0, 0); A.build(b, 'S:' + f + '+'); return { root, b }; }, (m, s) => { const k = 0.44 * (s.u === undefined ? 1 : Math.max(0.02, s.u)) * (1 + 0.35 * (s.hot || 0)); m.b.scale.set(k, k, k); m.b.rotation.order = 'YXZ'; m.b.rotation.set(-0.5 + (s.rx || 0), s.turn || 0, s.rz || 0); }, 1, true);
})();
