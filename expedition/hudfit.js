// 휴대폰 화면 배치(디자인팀, 마스터 2027-01-01 22:30 「가로로 돌리면 화면에 딱 적합하게」, 「세로도 별로 적합하지 않을것 같고」)
// 단추의 자리(UI.place), 위쪽 묶음의 자리, 전체 화면 단추. 짧은 쪽이 520 이하이거나 폭이 700 미만일 때만. PC는 그대로
(() => {
'use strict';
const PH = '(max-width:699px),(max-height:520px)', LD = '(orientation:landscape) and (max-height:520px)', mq = matchMedia(PH), $ = id => document.getElementById(id), L = 'env(safe-area-inset-left,0px)', R = 'env(safe-area-inset-right,0px)', B = 'env(safe-area-inset-bottom,0px)';
// 단추: 공격을 가운데로 두 겹의 부채. [각도, 거리, 지름]. 안쪽은 늘 쓰는 넷, 바깥은 물약과 나중에 열리는 셋
const FAN = { atk: [0, 0, 74], roll: [180, 97, 48], s0: [150, 97, 46], s1: [120, 97, 46], s2: [90, 97, 46], pot: [177, 151, 44], s5: [154, 150, 44], s3: [132, 150, 44], s4: [110, 150, 44] };
const UI = window.SkillUI, was = UI.place; UI.place = (w, h, s) => { if (!mq.matches) return was(w, h, s); s = s || {}; const k = Math.max(.8, Math.min(1.12, Math.min(w, h) / 345)), ax = w - 54 * k - (s.r || 0), ay = h - 52 * k - (s.b || 0), o = {}; for (const n in FAN) { const [a, r, d] = FAN[n], q = a * Math.PI / 180; o[n] = { x: ax + Math.cos(q) * r * k, y: ay - Math.sin(q) * r * k, d: d * k }; } return o; };
const ic = d => "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='" + d + "'/%3E%3C/svg%3E\")";
const st = document.createElement('style'); st.id = 'hudfit'; st.textContent = `#bFs{display:none}
@media ${PH}{
#app #top#top{padding-block:8px 0;padding-left:max(10px,${L});padding-right:max(10px,${R});gap:8px}
#app #stat#stat{width:min(44vw,168px);gap:4px}#app #stat .row{font-size:12px}#app #ess{transform:scale(.8);transform-origin:0 50%}
#app #right#right{gap:1px}#app #zname{font-size:13px;line-height:1.25}#app #zdan{font-size:10.5px;line-height:1.25}
#app #mini.qv{margin-top:0}#app #mini.qv svg{width:118px;height:auto}
#pad#pad [data-key]::before{display:none}#pad#pad button#bRoll,#pad#pad button#bPot{translate:none;min-width:0}#pad#pad button#bRoll{font-size:12.5px}#pad#pad button#bPot{font-size:11px!important;line-height:1.15}#pad#pad button#bAtk{font-size:15px}
#pad#pad #bS3.lock,#pad#pad #bS4.lock{display:none}#pad#pad .sk>svg,#pad#pad .sk>canvas,#pad#pad .sk>img{scale:1.18}
#app #menu#menu{top:var(--hm,128px);right:max(10px,${R});left:auto;bottom:auto;gap:4px}
#app #menu #bMenu#bMenu,#app #cot#cot,#app #bFs#bFs{box-sizing:border-box;width:44px;min-width:44px;height:44px;min-height:44px;padding:5px 0 4px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:0;font:700 10px/1 "IBM Plex Sans KR",sans-serif;color:#f0e6d2;border:1px solid #7a6a58;border-radius:10px;background:#1a1714c9;box-shadow:none;letter-spacing:0}
#app #menu #bMenu#bMenu svg{width:20px;height:20px}#app #menu #bMenu#bMenu.mdot::after{position:absolute;top:-3px;right:-3px;width:10px;height:10px;border:1.5px solid #1a1714}
#app #cot#cot,#app #bFs#bFs{position:absolute;left:auto;bottom:auto;top:var(--hm,128px);z-index:5}#app #cot#cot{right:calc(max(10px,${R}) + 50px)}#app #bFs#bFs{right:calc(max(10px,${R}) + 100px)}
#app #cot::before,#app #bFs::before{content:"";width:20px;height:20px;background:center/contain no-repeat ${ic('M3 4h14v9H9l-4 3.500V13H3z')}}#app #bFs::before{background-image:${ic('M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4')}}#app #bFs.on::before{background-image:${ic('M7 3v4H3M17 7h-4V3M13 17v-4h4M3 13h4v4')}}
#app.bf #bFs#bFs,#app #bFs[hidden]{display:none!important}
/* 보스나 숨은 방의 큰 이름이 뜨는 잠깐은 단추가 이름을 가리지 않게 물러난다 */
#app.gr #bFs,#app.gr .vwb,#app.gr #cot{opacity:.08;transition:opacity .2s}
@media (orientation:portrait){#app.bn #bFs,#app.bn .vwb{opacity:.08;transition:opacity .2s}}
#app #trk#trk#trk{left:max(10px,${L});top:calc(var(--sb,70px) + 6px);max-width:min(calc(100vw - 166px - max(10px,${L})),230px);font-size:11.5px;padding:4px 8px}
#app #trk#trk#trk.op{max-width:min(calc(100vw - 166px - max(10px,${L})),260px)}
#app:not(.bf) #log#log#log{left:max(10px,${L});top:calc(var(--tb,96px) + 6px);max-width:min(calc(100vw - 166px - max(10px,${L})),236px)}#app #log#log div{font-size:11.5px;line-height:1.45;padding:3px 8px}
#app #coc#coc{left:max(10px,${L});bottom:calc(6px + ${B});font-size:10.5px;padding:3px 9px;max-width:44vw}#app #coc.solo{display:none}#app #col#col{left:max(10px,${L});bottom:calc(30px + ${B});width:min(44vw,240px)}
#app #swap#swap{bottom:calc(250px + ${B});left:max(10px,${L});max-width:min(calc(100vw - 110px),250px)}
}
@media ${LD}{
#app #swap#swap{bottom:calc(34px + ${B});max-width:min(calc(100vw - 250px - max(10px,${L})),250px)}
#app #stat#stat{width:min(27vw,190px)}#app #mini.qv svg{width:106px}#app #right#right{position:relative}#app #right#right #zdan{position:absolute;right:120px;top:47px;white-space:nowrap}
#app #menu#menu{top:8px;right:calc(max(10px,${R}) + 120px)}#app #cot#cot,#app #bFs#bFs{top:8px}#app #cot#cot{right:calc(max(10px,${R}) + 170px)}#app #bFs#bFs{right:calc(max(10px,${R}) + 220px)}
#app #menu#menu.op{max-height:calc(100% - 16px)}
}`; document.head.append(st);
const app = $('app'), f = () => { if (!mq.matches || !$('right')) return; const r = $('right').getBoundingClientRect(), a = app.getBoundingClientRect(); app.style.setProperty('--hm', Math.round(r.bottom - a.top + 8) + 'px'); };
if (window.ResizeObserver) new ResizeObserver(f).observe($('right')); addEventListener('resize', f); f();
// 가로에서 긴 구역 이름이 「메뉴」와 겹치지 않게 글씨를 줄인다
const zn = $('zname'), zf = () => { if (!zn) return; zn.style.fontSize = ''; zn.style.whiteSpace = 'nowrap'; if (!matchMedia(LD).matches) return; const r = document.createRange(); r.selectNodeContents(zn); const w = r.getBoundingClientRect().width; if (w > 113) zn.style.setProperty('font-size', Math.max(9, 13 * 113 / w).toFixed(1) + 'px', 'important'); };
if (zn) { new MutationObserver(zf).observe(zn, { childList: true, characterData: true, subtree: true }); addEventListener('resize', zf); zf(); }
// 「나 혼자」는 적을 까닭이 없다. 친구가 있거나 끊겼을 때만 적는다
setInterval(() => { const e = $('coc'); if (e) e.classList.toggle('solo', /나 혼자|혼자 하는/.test(e.textContent)); }, 600);
// 전체 화면: 주소창이 차지하던 높이를 돌려받는다. 되는 기기에서만 보인다(아이폰은 안 됨)
const d = document, E = d.documentElement, ok = !!(d.fullscreenEnabled && E.requestFullscreen), b = d.createElement('button'); b.id = 'bFs'; b.textContent = '크게'; b.setAttribute('aria-label', '전체 화면으로 크게 보기'); const sh = () => { const on = !!d.fullscreenElement; b.hidden = !ok && !on; b.textContent = on ? '작게' : '크게'; b.classList.toggle('on', on); b.setAttribute('aria-label', on ? '전체 화면에서 나가기' : '전체 화면으로 크게 보기'); }; sh(); d.addEventListener('fullscreenchange', () => { sh(); setTimeout(() => dispatchEvent(new Event('resize')), 120); });
for (const ev of ['pointerdown', 'mousedown', 'touchstart']) b.addEventListener(ev, e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); b.blur(); if (d.fullscreenElement) { window.__fsBack = 1; setTimeout(() => { window.__fsBack = 0; }, 1500); return void d.exitFullscreen().catch(() => { window.__fsBack = 0; }); } E.requestFullscreen({ navigationUI: 'hide' }).catch(() => { b.hidden = true; }); }); app.append(b);
})();
