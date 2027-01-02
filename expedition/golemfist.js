// 1층 강철 골렘의 내려치기(디자인3팀 2027-01-02). 진짜와 속이는 것이 0.3초까지는 똑같고, 그 뒤 가슴의 불(진짜=확 켜짐, 속임=꺼짐)과 주먹의 높이로 갈린다
// 진짜: 두 주먹이 머리 위까지 올라가 0.9초에 땅을 친다. 속이는 것: 어깨 높이에서 멈췄다가 땅 바로 위에서 멎고, 나를 한 번 본다
// 규칙은 기획1팀. 속이는 동안 m.fe=시작한 뒤 지난 초(0보다 크고 1.10보다 작을 때)만 본다. 1.10부터는 m.st='wind', m.act='slam', m.t=남은 초이면 진짜 몸짓. 진짜도 m.fe로 0.3초를 뽑고 시작했다면 m.pre=1을 함께 넣으면 뽑은 자세에서 이어 올린다. 그림만 바꾼다. 끄기 GFIST.on=0
window.GFIST=(()=>{'use strict';const M=window.MK,G0='1층 수호자 강철 골렘';if(!M||!M.reg[G0]||!window.MOBZ)return null;const{sin,cos,cl,lerp,ease}=M,F={on:1,FT:1.10},u=(e,a,b)=>cl((e-a)/(b-a),0,1),E=(e,a,b)=>ease(u(e,a,b));
// 자세 하나: [몸 숙임, 몸 높이, 머리 숙임, 어깨 앞뒤, 어깨 벌림, 팔꿈치, 다리 벌림]
const K={n:[.04,0,0,0,.12,-.25,0],pull:[.24,-.08,-.14,-.72,.34,-.62,.16],high:[-.30,.05,.12,-2.72,.20,-.42,.10],low:[.10,-.16,-.24,-1.30,.52,-.55,.30],slam:[.66,-.22,-.30,-.92,.10,-.10,.34],stop:[.50,-.20,-.50,-.86,.22,-.28,.32],look:[-.16,.03,.06,.10,.52,-.50,.10]};
const mix=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
const put=(m,q,k,t)=>{const L=(o,x,v)=>{o[x]=lerp(o[x],v,k)};L(m.up.rotation,'x',q[0]);L(m.up.rotation,'z',0);L(m.b.position,'y',q[1]);L(m.head.rotation,'x',q[2]);L(m.head.rotation,'y',0);m.arm.forEach((o,i)=>{const d=i?1:-1;L(o.s.rotation,'x',q[3]);L(o.s.rotation,'y',0);L(o.s.rotation,'z',d*q[4]);L(o.f.rotation,'x',q[5])});m.leg.forEach((l,i)=>{const d=i?1:-1;L(l.rotation,'x',d*q[6]*.5);L(l.rotation,'z',d*q[6]*.5)})};
// 익스퍼트(s.gd===2)의 온몸의 금: 속일 때는 꺼지고 진짜일 때는 확 켜진다. g 1=평소, 0=꺼짐, 2.5=환함. 이 골렘의 몸에만 베낀 칠을 잠깐 입히고, 평소에는 원래 칠로 돌려놓는다
const mine=new WeakMap(),body=o=>{let q=mine.get(o);if(!q){q=o.clone();q.uniforms=Object.assign({},o.uniforms,{gdF:{value:1}});const a='gw=gm>.01?gdW(vO*2.7+3.):1.,',b='gh=gm*smoothstep(.40,.05,gw);',f=o.fragmentShader;
  if(!f.includes(a)||!f.includes(b))q=null;else q.fragmentShader=f.replace('uniform float gdT;','uniform float gdT;uniform float gdF;').replace(b,b+'gc*=min(gdF,1.);gh*=gdF<1.?gdF*gdF:gdF*.8+.2;').replace(a,'gw=gm>.01?gdW(vO*2.7+3.)/max(1.,.35+.65*gdF):1.,');mine.set(o,q)}return q};
const tint=(o,k)=>{let q=mine.get(o);if(!q){q=o.clone();q.onBeforeCompile=o.onBeforeCompile;q.customProgramCacheKey=o.customProgramCacheKey;mine.set(o,q)}q.color.copy(o.color).multiplyScalar(k);return q};
const fire=(m,s,g)=>{const C=m._gc||(m._gc={L:{}}),lk=s.look||'',key='g2|'+lk,cr=m.gdc&&m.gdc.children[0];if(!m._gf&&typeof m.look==='string'&&m.look.startsWith('g2|')){const o=m.skin.body.find(o=>o.material&&o.material.uniforms&&o.material.uniforms.gdT);C.b=o&&o.material;if(m.skin.line[0])C.L[m.look.slice(3)]=m.skin.line[0].material;if(cr)C.k=cr.material}
 if(s.gd!==2||Math.abs(g-1)<.01){if(m._gf){m._gf=0;m.look='';if(cr&&C.k)cr.material=C.k}return}
 const q=C.b&&body(C.b),l=C.L[lk];if(!q)return;if(cr&&C.k)cr.material=tint(C.k,Math.max(.14,Math.min(1,g)));m._gf=1;if(s.flash||s.ice||!l)return;
 q.uniforms.gdF.value=g;const e=lk?l:tint(l,Math.max(.10,Math.min(1,g)));for(const o of m.skin.body)o.material=q;for(const o of m.skin.line)o.material=e;m.look=key};
const r=M.reg[G0],p0=r.n.pose;// 쓰러지는 몸에는 등급의 칠이 빠져 있어 그 순간 보통 골렘으로 바뀌었다. 살아 있을 때의 등급을 이어 주고, 금빛은 무너지며 꺼져 간다. 관은 몸을 따라 무너지지 못하므로 쓰러질 때 사라진다
r.n.pose=(m,s)=>{if(F.on){if(s.die===undefined)m._gd=s.gd||0;else if(!s.gd&&m._gd)s.gd=m._gd}p0(m,s);if(m.gdc&&m.gdc.children[0])m.gdc.children[0].visible=!(s.die>.07);if(s.gd===2||m._gf)fire(m,s,s.die!==undefined?1-E(s.die,.35,1.1):!F.on||s.asleep||s.ca?1:s.fk>0&&s.fk<F.FT?1-E(s.fk,.30,.38)*(1-E(s.fk,1.04,1.10)):s.sw!==undefined?1+1.5*E(s.sw,s.sp,s.sp+.07):s.sl!==undefined?1+1.5*(1-E(s.sl,.05,.40)):1);if(!F.on||s.asleep||s.ca||s.op!==undefined||s.rd!==undefined)return;const t=s.time;
 if(s.fk>0&&s.fk<F.FT){const e=s.fk;let q=mix(K.n,K.pull,E(e,0,.30));q=mix(q,K.low,E(e,.30,.50));q=mix(q,K.stop,u(e,.80,.90)**2);const j=u(e,.90,.91)*(1-u(e,.91,1.0));q=mix(q,K.look,E(e,.94,1.04));q=mix(q,K.n,E(e,1.06,1.12));put(m,q,1,t);m.up.position.y+=0;m.up.rotation.x+=.05*sin(t*70)*j;
  const g=E(e,.94,1.0)*(1-E(e,1.06,1.10));m.head.rotation.z=.34*g;m.up.rotation.z+=.10*g;m.ew.scale.setScalar(Math.max(.001,.8*g));m.eye.scale.y=lerp(m.eye.scale.y,.30,Math.max(g,E(e,.3,.5)*(1-u(e,.9,.95))*.6));const c=E(e,.30,.37)*(1-E(e,1.04,1.10));m.ch.forEach((o,i)=>{o.rotation.y=(i?1:-1)*lerp(.42,0,c)});m.cr.scale.setScalar(Math.max(.001,1-c));return}
 m.head.rotation.z=0;
 if(s.sw!==undefined){const e=s.sw;let q=mix(K.n,K.pull,E(e,0,.30));q=mix(q,K.high,E(e,.30,.52));q=mix(q,K.slam,u(e,.82,.90)**2);put(m,q,1,t);const h=E(e,.45,.55)*(1-u(e,.82,.86));m.up.rotation.z+=.018*sin(t*52)*h;const c=E(e,s.sp,s.sp+.07)*(1-u(e,.84,.90));m.cr.scale.setScalar(1+.95*c);m.ch.forEach((o,i)=>{o.rotation.y=(i?1:-1)*(.42+.85*c)});return}
 if(s.sl!==undefined){const e=s.sl,k=1-E(e,.22,.55);put(m,K.slam,k,t);m.b.position.y+=.05*sin(e*60)*(1-u(e,0,.16))*k}
};
const z0=MOBZ.st;MOBZ.st=(m,q,t,pl)=>{q=z0(m,q,t,pl)||q;if(!F.on||!M.on||!m.boss||m.name!==G0)return q;const f=m.fe||0;if(f>0&&f<F.FT){q.fk=f;q.wind=0;q.swing=0;q.moving=false;return q}
 if(m.st==='wind'&&m.act==='slam'){const T=m.tw||.9;if(!(m._s0>=0))m._s0=Math.max(.9,m.t);q.sw=cl(.9-m.t*(.9/m._s0),0,.9);q.sp=m.pre?.30:0;if(m.pre)q.sw=.3+q.sw*(2/3);m._sl=-1;q.moving=false;return q}
 if(m._s0>=0){m._s0=undefined;m._sl=t}if(m._sl>=0){const e=t-m._sl;if(e<.55&&m.st==='chase'){q.sl=e;q.swing=0}else m._sl=-1}return q};
M.use(M.on);return F})();
