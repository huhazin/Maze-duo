// 하쿤의 솥과 고든의 합성 화면. 게임의 창(.sheet) 안에 넣을 글을 만든다. 누르는 곳은 게임과 같은 data-a, data-v를 쓴다.
// CraftUI.css: 한 번만 넣는 모양. CraftUI.pot(상태), CraftUI.fuse(상태): 창 안의 글. CraftUI.judge(...): 솥에 넣은 결과
window.CraftUI = (() => {
'use strict';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const C = () => window.CRAFTING.secret, list = () => C().list;
const SLOT = { weapon: '무기', helm: '투구', armor: '갑옷', glove: '장갑', boots: '신발', neck: '목걸이', ring: '반지' };
const RAR = [['일반', '#b9b4a6'], ['고급', '#6fbf73'], ['희귀', '#5aa2e0'], ['영웅', '#c77dff']];
const css = `
.cu{display:flex;flex-direction:column;gap:12px;font-size:14px;word-break:keep-all}
.cu *{box-sizing:border-box;min-width:0}
.cu button{touch-action:manipulation}
.cu .top{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.cu .top h2{margin:0}.cu .top span{font-size:13px;color:var(--dim)}.cu .top b{color:var(--cu,#ff5fa2)}
.cu img{display:block;width:100%;height:100%;object-fit:contain}
.cu .book{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
.cu .book button{position:relative;padding:3px;aspect-ratio:1.12;min-height:0;background:#15120f;border:1px solid var(--line);color:var(--dim)}
.cu .book button[aria-pressed=true]{border-color:#ff5fa2;box-shadow:inset 0 0 0 1px #ff5fa2;background:#2b1a24}
.cu .book img{padding-bottom:9px}.cu .book .sh img{filter:brightness(0) drop-shadow(0 0 1px #ff8abb) drop-shadow(0 0 2px #ff5fa2)}.cu .book .no{display:grid;place-items:center;height:100%;font-size:19px;opacity:.6;padding-bottom:10px}
.cu .book small{position:absolute;left:0;right:0;bottom:1px;font-size:11px;line-height:1.3}
.cu .hint{background:linear-gradient(100deg,#e6d3a8,#d3b981);color:#3a2817;padding:11px 14px;min-height:66px;display:grid;align-content:center;text-align:center;font-family:var(--display);font-weight:700;font-size:15px;line-height:1.5;text-wrap:balance}
.cu .hint small{display:block;font-family:var(--ui);font-size:12px;font-weight:500;color:#6d5232}
.cu .hint.off{background:#241f1b;color:var(--dim);border:1px dashed var(--line);font-family:var(--ui);font-weight:500;font-size:13px}
.cu .stage{position:relative;height:204px;overflow:hidden;border:1px solid var(--line);background:radial-gradient(ellipse 58% 42% at 50% 72%,#7a2f6855,transparent),radial-gradient(circle at 50% 100%,#33223c,#141017 75%)}
.cu .kettle{position:absolute;left:50%;bottom:4px;width:126px;height:126px;margin-left:-63px}
.cu .in3{position:absolute;top:10px;left:0;right:0;display:flex;justify-content:center;gap:14px}
.cu .in3 button{position:relative;width:62px;height:62px;padding:4px;min-height:0;border-radius:50%;background:#1a151cdd;border:2px dashed #6d5a72;color:#8d7a92;font-size:22px}
.cu .in3 button:nth-child(2){margin-top:-2px}.cu .in3 button:not(:nth-child(2)){margin-top:14px}
.cu .in3 button.f{border:2px solid #ff5fa2;background:#2b1a28}
.cu .in3 small{position:absolute;right:-5px;bottom:-3px;background:#0f0d0c;border:1px solid #ff5fa2;color:var(--bone);font-size:11px;line-height:1;padding:3px 5px}
.cu .pips{position:absolute;right:10px;bottom:10px;display:flex;gap:5px}.cu .pips i{width:13px;height:13px;border-radius:50%;border:2px solid #ff5fa2;background:#1a151c}.cu .pips i.on{background:#ff5fa2;box-shadow:0 0 9px #ff5fa2}
.cu .boil .kettle{animation:cuShake .14s linear infinite}.cu .boil .in3 button{animation:cuDrop .55s ease-in forwards}.cu .boil .in3 button:nth-child(1){--x:62px}.cu .boil .in3 button:nth-child(3){--x:-62px}
@keyframes cuShake{25%{transform:translate(2px,-1px) rotate(1deg)}75%{transform:translate(-2px,1px) rotate(-1deg)}}
@keyframes cuDrop{to{transform:translate(var(--x,0),92px) scale(.3);opacity:0}}
.cu .prize{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(circle at 50% 46%,#ff5fa266,#1c1019f2 62%);animation:cuIn .45s cubic-bezier(.2,1.5,.5,1)}
.cu .prize div{width:164px;height:164px}@keyframes cuIn{from{transform:scale(.5);opacity:0}}
.cu .say{min-height:46px;line-height:1.65;color:#d6cdbc;text-wrap:balance;text-align:center}.cu .say b{color:#ff8abb}
.cu .bag{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;max-height:222px;overflow-y:auto;overscroll-behavior:contain}
.cu .bag button{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:4px 2px 6px;min-height:78px;font-size:11px;line-height:1.25;font-weight:500;background:var(--stone2);border:1px solid var(--line);color:var(--bone);white-space:normal;text-wrap:balance}
.cu .bag span{display:block;width:44px;height:44px;flex:none}.cu .bag i{position:absolute;top:0;right:0;font-style:normal;font-size:11px;line-height:1;font-weight:700;color:#ffc864;background:#120f0dd9;padding:3px 4px}
.cu .bag button[aria-pressed=true]{border-color:var(--cu,#ff5fa2);box-shadow:inset 0 0 0 1px var(--cu,#ff5fa2);background:#3a2230}.cu .bag button:disabled{opacity:.38}
.cu .big{min-height:48px;font-weight:700;font-size:15px}.cu .big.go:not(:disabled){background:var(--blood);border-color:var(--blood);color:#fff}
.cu .two{display:grid;grid-template-columns:1fr 1.35fr;gap:6px}
.cu .memo{font-size:12.5px;line-height:1.55;color:var(--dim);text-wrap:balance}
.cu .old{display:flex;flex-direction:column;gap:4px}.cu .old div{display:flex;align-items:center;gap:6px;background:#201b18;padding:4px 9px;font-size:12px}.cu .old span{width:26px;height:26px;flex:none}.cu .old em{flex:1;font-style:normal;color:var(--dim);line-height:1.35}.cu .old b{color:#ff8abb;white-space:nowrap}
.cu .step{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.cu .step button{min-height:46px;font-size:13px;padding:4px;color:var(--dim)}.cu .step button[aria-pressed=true]{color:var(--bone);border-color:var(--ember);background:#3a3028}
.cu .forge{display:grid;grid-template-columns:repeat(3,1fr) 26px 1.35fr;gap:6px;align-items:center;padding:16px 10px;border:1px solid var(--line);background:radial-gradient(ellipse at 80% 60%,color-mix(in srgb,var(--to) 32%,transparent),transparent 62%),radial-gradient(ellipse at 25% 100%,#5a2a14,#17120f 70%)}
.cu .forge button,.cu .forge .out{position:relative;aspect-ratio:1;padding:3px;min-height:0;background:#15120f;border:2px dashed #5a4f44;color:#6d6054;font-size:20px;display:grid;place-items:center}
.cu .forge button.f{border:2px solid var(--fr)}.cu .forge .out{border:2px solid var(--to);box-shadow:0 0 18px color-mix(in srgb,var(--to) 45%,transparent)}.cu .forge .out:not(.got) img{filter:brightness(0) drop-shadow(0 0 1px var(--to)) drop-shadow(0 0 3px var(--to))}
.cu .forge .out.got{animation:cuIn .45s cubic-bezier(.2,1.5,.5,1)}.cu .forge>svg{width:100%;color:var(--to)}
.cu .forge small{position:absolute;left:0;right:0;bottom:1px;text-align:center;font-size:11px;line-height:1.2;color:var(--bone);text-shadow:0 1px 2px #000,0 0 3px #000}
.cu .forge.hit button{animation:cuGo .5s ease-in forwards}@keyframes cuGo{to{transform:translateX(70px) scale(.4);opacity:0}}
.cu .tok{display:flex;align-items:center;gap:10px;background:var(--stone2);padding:7px 11px;font-size:13px;line-height:1.45}.cu .tok span{width:42px;height:42px;flex:none}.cu .tok div{flex:1;text-wrap:balance}.cu .tok b{color:#7ae8ff}.cu .tok.bad b{color:#ff8a7a}
@media(prefers-reduced-motion:reduce){.cu *{animation-duration:.01s!important;animation-iteration-count:1!important}}
`;
// 솥에 넣은 셋을 살핀다. 고른 단서(층)와 몇 가지가 맞는지, 어느 조합이든 셋이 모두 맞는지
function judge(mix, floor, found) {
  const n = r => r.mix.filter(m => mix.includes(m)).length, open = list().filter(r => !(found || []).includes(r.f));
  const win = open.find(r => n(r) === 3); if (win) return { win, hit: 3 };
  const r = open.find(q => q.f === floor); return { win: null, hit: r ? n(r) : 0 };
}
// s: {junk:{이름:개수}, mix:[이름], sel:층, hints:[단서를 찾은 층], found:[만든 층], log:[{f,mix,hit}], last:{hit}|null, busy, prize:층|0, pic(열쇠) → 그림 글}
function pot(s) {
  const r = list().find(q => q.f === s.sel), known = s.hints.includes(s.sel), got = s.found.includes(s.sel), pz = s.prize && list().find(q => q.f === s.prize), full = s.mix.length === 3;
  const say = pz ? '<b>' + esc(pz.n) + '</b> · 유물<br>' + esc(pz.fx)
    : s.busy ? '하쿤이 솥을 젓는다…'
    : s.line && !(full) ? s.line
    : s.last ? ['“하나도 맞지 않아. 단서를 다시 읽어 보게.”', '“이 단서에 <b>한 가지</b>는 맞았네.”', '“거의 다 왔어. <b>두 가지</b>가 맞았네.”'][s.last.hit]
    : full ? '“좋아, 끓여 보겠나?”' : got ? '이미 만든 장비다. 다른 단서를 골라 보자.' : '“단서를 읽고 세 가지를 골라 넣게.”';
  const old = s.log.filter(l => l.f === s.sel).slice(-3).reverse();
  return '<div class="cu"><div class="top"><h2>하쿤의 솥</h2><span>찾은 조합 <b>' + s.found.length + '</b> / ' + list().length + '</span></div>'
    + '<div class="book">' + list().map(q => { const f = s.found.includes(q.f), h = s.hints.includes(q.f); return '<button data-a="potsel" data-v="' + q.f + '" aria-pressed="' + (q.f === s.sel) + '" aria-label="' + q.f + '층 ' + (f ? esc(q.n) : h ? '아직 못 만든 조합' : '단서 없음') + '"' + (f || !h ? '' : ' class="sh"') + '>' + (f || h ? s.pic('S:' + q.f) : '<span class="no">?</span>') + '<small>' + q.f + '층</small></button>'; }).join('') + '</div>'
    + (known || got ? '<div class="hint"><div><small>' + s.sel + '층의 단서</small>' + esc(r.hint) + '</div></div>' : '<div class="hint off">' + s.sel + '층에 숨은 단서를 아직 찾지 못했다</div>')
    + '<div class="stage' + (s.busy ? ' boil' : '') + '"><div class="kettle">' + s.pic('U:솥') + '</div><div class="in3">' + [0, 1, 2].map(i => { const m = s.mix[i]; return m ? '<button class="f" data-a="potdel" data-v="' + i + '" aria-label="' + esc(m) + ' 빼기">' + s.pic('J:' + m) + '<small>×' + C().each + '</small></button>' : '<button data-a="none" disabled aria-label="빈 자리">+</button>'; }).join('') + '</div>'
    + (s.last && !s.busy ? '<div class="pips" role="img" aria-label="셋 가운데 ' + s.last.hit + '가지가 맞음">' + [0, 1, 2].map(i => '<i' + (i < s.last.hit ? ' class="on"' : '') + '></i>').join('') + '</div>' : '') + (pz ? '<div class="prize"><div>' + s.pic('S:' + pz.f) + '</div></div>' : '') + '</div>'
    + '<div class="say" aria-live="polite">' + say + '</div>'
    + (pz ? '<button class="big go" data-a="pottake">받아 두기</button>' : '<button class="big go" data-a="potgo"' + (full && !s.busy ? '' : ' disabled') + '>끓이기</button>')
    + '<div class="bag">' + Object.keys(s.junk).filter(n => s.junk[n] > 0).map(n => '<button data-a="potadd" data-v="' + esc(n) + '" aria-pressed="' + s.mix.includes(n) + '"' + (s.junk[n] < C().each || s.busy || pz ? ' disabled' : '') + '><span>' + s.pic('J:' + n) + '</span>' + esc(n) + '<i>' + s.junk[n] + '</i></button>').join('') + '</div>'
    + '<div class="memo">재료가 ' + C().each + '개씩 들어간다. 틀리면 ' + C().loseOnFail + '개씩만 사라진다.</div>'
    + (old.length ? '<div class="old"><div style="background:none;padding:0;color:var(--dim)">이 단서로 끓여 본 것</div>' + old.map(l => '<div>' + l.mix.map(m => '<span>' + s.pic('J:' + m) + '</span>').join('') + '<em>' + l.mix.map(m => esc(m).replace(/ /g, '&nbsp;')).join(', ') + '</em><b>' + l.hit + '가지</b></div>').join('') + '</div>' : '') + '</div>';
}
// s: {from:0~2, slot, bag:[{id,n,slot,tier,ri,floor,key,eq}], pick:[id], token:개수, busy, got:{key,n}|null, pic, ghost: 결과 그림자 열쇠}
function fuse(s) {
  const F = window.CRAFTING.fuse[s.from], a = RAR[F.from], b = RAR[F.to], P = s.pick.map(i => s.bag.find(q => q.id === i)), full = P.length === F.n, need = F.token || 0, ok = s.token >= need, low = P.length ? Math.min(...P.map(q => q.floor)) : 0;
  const B = s.bag.filter(q => q.ri === F.from), can = B.filter(q => !q.eq).length;
  const say = s.got ? '<b style="color:' + b[1] + '">' + esc(s.got.n) + '</b><br>' + s.got.floor + '층의 ' + b[0] + ' ' + SLOT[s.slot] : s.busy ? '고든이 망치를 내리친다…' : full ? low + '층의 <b style="color:' + b[1] + '">' + b[0] + ' ' + SLOT[s.slot] + '</b> 하나가 된다' + (P.some(q => q.floor > low) ? '<br>층은 셋 가운데 가장 낮은 것을 따른다' : '') : can < F.n ? a[0] + ' 장비가 ' + (F.n - can) + '개 더 있어야 한다' : a[0] + ' 장비를 ' + (F.n - P.length) + '개 더 골라 주세요';
  return '<div class="cu" style="--cu:' + a[1] + ';--fr:' + a[1] + ';--to:' + b[1] + '"><div class="top"><h2>장비 합성</h2><span>같은 등급 셋을 하나로</span></div>'
    + '<div class="step">' + window.CRAFTING.fuse.map((f, i) => '<button data-a="fustep" data-v="' + i + '" aria-pressed="' + (i === s.from) + '"><span style="color:' + RAR[f.from][1] + '">' + RAR[f.from][0] + '</span> → <span style="color:' + RAR[f.to][1] + '">' + RAR[f.to][0] + '</span></button>').join('') + '</div>'
    + '<div class="forge' + (s.busy ? ' hit' : '') + '">' + [0, 1, 2].map(i => { const q = P[i]; return q && !s.got ? '<button class="f" data-a="fudel" data-v="' + q.id + '" aria-label="' + esc(q.n) + ' 빼기">' + s.pic(q.key) + '<small>' + q.floor + '층</small></button>' : '<button disabled aria-label="빈 자리">+</button>'; }).join('')
    + '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9h10V4l9 8-9 8v-5H3z"/></svg><div class="out' + (s.got ? ' got' : '') + '">' + s.pic(s.got ? s.got.key : s.ghost) + (full && !s.got ? '<small>' + low + '층</small>' : '') + '</div></div>'
    + '<div class="step">' + Object.keys(SLOT).map(k => '<button data-a="fuslot" data-v="' + k + '" aria-pressed="' + (k === s.slot) + '">' + SLOT[k] + '</button>').join('') + '</div>'
    + (need ? '<div class="tok' + (ok ? '' : ' bad') + '"><span>' + s.pic('J:수호자의 증표') + '</span><div>수호자의 증표 <b>' + s.token + '개</b><br>' + (ok ? '합성하면 하나를 쓴다' : '수호자를 이기면 하나씩 얻는다') + '</div></div>' : '')
    + '<div class="say" aria-live="polite">' + say + '</div>'
    + (s.got ? '<button class="big go" data-a="futake">받아 두기</button>' : '<div class="two"><button class="big" data-a="fuauto"' + (can >= F.n && !s.busy && !full ? '' : ' disabled') + '>자동 선택</button><button class="big go" data-a="fugo"' + (full && ok && !s.busy ? '' : ' disabled') + '>합성하기</button></div>')
    + '<div class="bag">' + B.map(q => '<button data-a="fuadd" data-v="' + q.id + '" aria-pressed="' + s.pick.includes(q.id) + '"' + (q.eq || s.busy || s.got ? ' disabled' : '') + '><span>' + s.pic(q.key) + '</span>' + esc(q.n) + '<i>' + (q.eq ? '장착' : q.floor + '층') + '</i></button>').join('') + '</div>'
    + '<div class="memo">끼고 있는 장비는 넣을 수 없다. 전설 장비는 합성으로 만들 수 없다.</div></div>';
}
return { css, pot, fuse, judge };
})();
