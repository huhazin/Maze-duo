// 1층 들판의 재앙 둘이 나타나고 무너지는 순간(디자인3팀 2027-01-02)
// 성벽 골렘: 언덕인 줄 알았던 것이 세 걸음에 일어선다 / 무릎 꿇고 두 팔이 떨어진 뒤, 몸이 내려앉아 잠깐 작은 성처럼 보인다
// 어미 두꺼비: 내려서며 크게 운다 / 길게 울고 못으로 돌아가 눈을 껌벅이며 눕는다(죽는 것이 아니라 다시 잠든다)
// 그림만 바꾼다. 보상과 혼이 나오는 때, 수치, 공격의 때는 그대로. 새 그림일 때만 일한다. 끄기 CALACT.on=0
window.CALACT=(()=>{'use strict';const M=window.MK;if(!M)return null;const{PI,sin,cos,cl,lerp,ease}=M,TH=M.TH,V3=TH.Vector3,Q4=TH.Quaternion,M4=TH.Matrix4,E3=TH.Euler,u=(e,a,b)=>cl((e-a)/(b-a),0,1),now=()=>performance.now()/1000,F={on:1},G='calam:fist',TN='새끼를 품은 어미 두꺼비',TB='어미 두꺼비 맨살';
const keep=m=>{if(m.__ba)return;const L=m.__ba=[];m.root.traverse(o=>{if(o!==m.root)L.push([o,o.position.clone(),o.rotation.clone(),o.scale.clone(),o.visible])})},back=m=>{if(!m.__bd)return;m.__bd=0;for(const[o,p,q,s,v]of m.__ba){o.position.copy(p);o.rotation.copy(q);o.scale.copy(s);o.visible=v}};
const rel=(m,o)=>{const L=[];for(let a=o;a&&a!==m.root;a=a.parent)L.push(a);const r=new M4();while(L.length){const a=L.pop();a.updateMatrix();r.multiply(a.matrix)}return r};
const snap=(m,L)=>L.map(q=>rel(m,q.j)),fly=(m,L,e,B0)=>{const B=B0||snap(m,L);if(L.every(q=>e<=Math.min(q.t?q.t[0]:9,q.out===undefined?9:q.out)))return;L.forEach((q,i)=>{const a=q.t?u(e,q.t[0],q.t[1]):0,z=q.out===undefined?0:u(e,q.out,q.out+.30),p=new V3(),r=new Q4(),s=new V3();B[i].decompose(p,r,s);const c=new V3(...(q.c||[0,0,0])),w=c.clone().multiply(s).applyQuaternion(r).add(p),T=q.to?new V3(...q.to):w,b=q.t?u(e,q.t[1],q.t[1]+.16):0,x=1-(1-a)*(1-a);
 const y=lerp(w.y,T.y,a*a)+(q.h||0)*4*a*(1-a)+(b<1?sin(b*PI)*(q.b===undefined?.07:q.b):0),C=new V3(lerp(w.x,T.x,x),y-z*z*T.y*.9,lerp(w.z,T.z,x)),R=q.r?r.clone().slerp(new Q4().setFromEuler(new E3(...q.r)),x):r,k=Math.max(.002,1-z*z*(3-2*z));s.multiplyScalar(k);
 const pos=C.sub(c.multiply(s).applyQuaternion(R)),W=new M4().compose(pos,R,s),P=rel(m,q.j.parent).invert().multiply(W);P.decompose(q.j.position,q.j.quaternion,q.j.scale)})};
const has=n=>!!(F.on&&M.reg[n]&&window.H3._.defs[n].pose===M.reg[n].n.pose);F.has=has;
// s.ca가 있을 때만 몸짓을 더하고, 다음 그림 전에 관절을 되돌린다
const wrap=(n,f)=>{const r=M.reg[n];if(!r)return;const p0=r.n.pose;r.n.pose=(m,s)=>{back(m);if(!s.ca)return p0(m,s);keep(m);p0(m,s);m.__bd=1;f(m,s,s.ca)}};
// ── 성벽 골렘 ──
wrap(G,(m,s,a)=>{const t=s.time||0,A=m.arm,L=m.leg;
 if(a.b!==undefined){const b=a.b,k=1-ease(u(b,.20,1.14)),h=ease(u(b,2.10,2.34))*(1-ease(u(b,2.70,3.02))),q=u(b,2.16,2.30);
  // 언덕: 머리를 묻고 두 팔로 몸을 감싼 채 웅크려 있다. 첫 걸음에 들썩이고, 둘째에 반쯤, 셋째에 다 선다
  m.up.rotation.x+=.34*k;m.head.rotation.x+=.55*k;A.forEach(o=>{o.s.rotation.x-=.55*k;o.s.rotation.z-=o.k*.30*k;o.f.rotation.x-=.5*k});const j=u(b,.12,.2)*(1-u(b,.3,1.0));m.up.rotation.z+=sin(t*44)*.025*j;
  const w=sin(u(b,1.14,1.60)*PI);m.up.rotation.y+=.22*w;m.up.rotation.x+=.10*w;m.glow.visible=q>0;m.glow.scale.z=1+2.4*h;
  m.up.rotation.x-=.42*h;m.head.rotation.x-=.42*h;m.up.rotation.z+=sin(t*36)*.014*h;A.forEach(o=>{o.s.rotation.z+=o.k*.85*h;o.s.rotation.x-=.35*h;o.f.rotation.x-=.25*h});if(m.jaw)m.jaw.rotation.x+=.62*h;if(m.mw)m.mw.visible=h>.1;return}
 const e=a.d,f=u(e,1.05,1.5);m.glow.visible=e<1.5&&(e<.95||sin(t*40)>-.2);m.glow.scale.z*=1-f;m.grate.visible=true;m.grate.position.y=lerp(m.grate.position.y,0,u(e,.95,1.05));if(m.mw)m.mw.visible=false;
 m.head.rotation.x+=.25*ease(u(e,0,.4));
 fly(m,[{j:L[0].l,c:[0,-2,0],out:.66},{j:L[1].l,c:[0,-2,0],out:.66},{j:A[0].s,c:[-.6,-3.9,.2],to:[-5.3,1.9,2.0],r:[-.2,.3,-1.35],t:[.14,.42],h:.4,b:.35},{j:A[1].s,c:[.6,-4.1,.2],to:[5.7,2.15,1.5],r:[-.2,-.3,1.30],t:[.42,.74],h:.5,b:.35},{j:m.up,c:[0,0,0],to:[0,.35,-.6],r:[.03,0,-.05],t:[.58,.95],b:.45},{j:m.head,c:[0,0,0],to:[.9,1.15,5.0],r:[1.0,.5,.35],t:[1.0,1.36],h:1.1,b:.30}],e)});
// ── 어미 두꺼비 ── 껍질과 맨살이 같은 몸짓을 쓴다
const cry=(m,k,t)=>{m.jaw.rotation.x=Math.max(m.jaw.rotation.x,.75*k);m.top.rotation.x=Math.min(m.top.rotation.x,-.50*k);m.in.visible=k>.05||m.in.visible;if(k>.05)m.in.scale.set(1,.3+1.1*k,1);for(const c of m.ck)c.scale.multiplyScalar(1+.55*k+.07*sin(t*34)*k)},sq=(m,y)=>{m.a.scale.y*=y;const z=1/Math.sqrt(y);m.a.scale.x*=z;m.a.scale.z*=z},lid=(m,k)=>{for(const e of m.eye)e.lid.rotation.x=lerp(e.lid.rotation.x,1.35,k)};
const toad=(m,s,a)=>{const t=s.time||0,A=m.a;
 if(a.r!==undefined){const k=ease(u(a.r,.10,.35))*(1-ease(u(a.r,.78,1)));A.rotation.x-=.38*k;cry(m,k,t);return}
 if(a.j!==undefined){A.rotation.x+=lerp(-.38,.26,u(a.j,.1,.95));sq(m,1+.14*sin(a.j*PI));return}
 if(a.b!==undefined){const b=a.b,d=u(b,0,.07)*(1-ease(u(b,.14,.40)));sq(m,1-.40*d+.07*sin(u(b,.30,.60)*PI));const k=ease(u(b,.42,.66))*(1-ease(u(b,1.10,1.40)));A.rotation.x-=.36*k;A.position.x+=sin(t*46)*.014*k;cry(m,k,t);return}
 if(a.e!==undefined){const e=a.e,k=ease(u(e,.02,.18))*(1-ease(u(e,.48,.60))),c=ease(u(e,.50,.66))*(1-u(e,.70,.78)),j=u(e,.70,1.60);A.rotation.x+=-.44*k+(j>0?lerp(-.34,.22,j):0);sq(m,(1-.24*c)*(1+.12*sin(j*PI)));cry(m,k,t);A.rotation.z+=.05*sin(t*7)*k;return}
 // 못에 눕는다: 눈을 두 번 껌벅이고 물속으로
 const z=a.z,d=ease(u(z,.30,1.25)),q=u(z,0,.10)*(1-ease(u(z,.12,.34)));sq(m,1-.30*q);A.scale.y*=1-.90*d;A.scale.x*=1+.10*d;A.scale.z*=1+.10*d;A.rotation.x-=.22*ease(u(z,.1,.5))*(1-d);lid(m,Math.max(sin(u(z,.18,.34)*PI),sin(u(z,.46,.64)*PI),u(z,.78,.92)));const f=Math.max(.002,(1-.14*d)*(1-ease(u(z,1.15,1.40))));A.scale.multiplyScalar(f)};wrap(TN,toad);wrap(TB,toad);
// ── 게임에 얹기 ── 골렘: E에 막 넣은 것 하나를 고친다. D 싸움, y 골렘이 서는 자리, T 한 칸
let W=null,BB='';const B0=3.02,hit=(k,x,y,R,t)=>window.DOOMP&&window.DOOMP({k,x,y,t:t||now(),T:1.05,R});
F.golem=(E,i,D,Y,T)=>{if(!has(G))return;for(;i<E.length;i++){const o=E[i];if(o.kind!==G)continue;
 if(D.ph==='win'){if(!W||W.id!==D.id)W={id:D.id,t:now()};const e=now()-W.t;o.ca={d:e};o.act='down';o.p=.34*ease(u(e,0,.40));o.open=(o.open||0)*(1-u(e,.6,.95));o.y=6.1*T;o.hide=[0,0];return}
 if(D.ph==='on'&&D.t<0&&!D.late){const b=Math.max(0,D.t+B0),k=ease(u(b,.2,1.14)),z=ease(u(b,1.5,2.16));o.act='down';o.p=.62-.28*k-.34*z;o.moving=false;o.walk=0;o.open=0;o.y=Y-46*(1-.5*k-.5*z);o.ca={b};
  if(BB!==D.id){BB=D.id;F.st=b<.1?0:3}for(const[n,w,R]of[[0,.14,70],[1,1.14,96],[2,2.16,150]])if(F.st===n&&b>=w){F.st=n+1;F.boom(o.x,o.y+20,n,R);hit(n<2?'dust':'hit',o.x,o.y+26,R)}}return}};
F.boom=()=>{};F.pops=[[.42,-92,7.3,70],[.74,96,7.2,80],[.95,0,7.0,128],[1.36,20,8.7,54]];F.win=()=>has(G);
// 어미: q는 fmPose가 돌려준 것
F.mom=(q,FM,p)=>{if(!has(TN)||!FM)return q;if(FM.ph==='on'){if(FM.t<1.4&&!FM.late&&!FM.pose&&!FM.sk){q.ca={b:FM.t};const d0=q.dir||0,c=PI/4-d0;q.dir=d0+Math.atan2(sin(c),cos(c))*ease(u(FM.t,.28,.50))*(1-ease(u(FM.t,1.12,1.38)))}}else if(p){q.ca={e:FM.s};q.fk='';q.wind=0;q.mo=0;q.hurt=0;const a=Math.atan2(p[0]-FM.x,p[1]-FM.y),d0=q.dir||0,k=ease(u(FM.s,.44,.68));q.dir=d0+Math.atan2(sin(a-d0),cos(a-d0))*k;q.lift=(q.lift||0)*.5}return q};
F.pond=(E,i,p)=>{if(!has(TN))return;for(;i<E.length;i++){const o=E[i];if(o.kind!==TN)continue;if(p.ph==='rise')o.ca={r:u(p.t/1.7,.3,1)};else if(p.ph==='leap')o.ca={j:u(p.t/.85,0,1)}}
 if(Z){const e=now()-Z.t;if(e>1.42){Z=null;return}const c=Math.PI/4-Z.dir;E.push({kind:Z.k,x:Z.x,y:Z.y,dir:Z.dir+Math.atan2(sin(c),cos(c))*ease(u(e,.02,.40)),time:now(),walk:0,moving:false,wind:0,mo:0,lift:0,s:Z.s,big:520,ca:{z:e}})}};
let Z=null,Dp=[];F.down=(m,p,s,bare)=>{if(!has(TN))return;const t=now();Z={x:p[0],y:p[1],t,k:bare?TB:TN,dir:Math.atan2(p[0]-(m.x0||p[0]-1),p[1]-(m.y0||p[1]-1)),s};Dp=[];for(let i=0;i<20;i++)Dp.push({a:i*2.4,r:.85+.35*Math.abs(sin(i*5)),h:50+60*Math.abs(sin(i*3.1)),z:3+5*Math.abs(sin(i*2.7)),t:t+(i%3)*.05,T:.75});for(let i=0;i<7;i++)Dp.push({a:i*2.1,r:.12+.3*Math.abs(sin(i*4)),h:10,z:3+3*Math.abs(sin(i*2)),t:t+.85+i*.05,T:.45,b:1});Dp.x=p[0];Dp.y=p[1]};
// 물이 튀는 것과 마지막 거품
F.over=(g,up)=>{if(!Dp.length)return;const t=now();let n=0;for(const d of Dp){const e=(t-d.t)/d.T;if(e>=1)continue;n++;if(e<0)continue;const r=(d.b?60:52+150*e)*d.r,x=Dp.x+cos(d.a)*r,y=Dp.y+sin(d.a)*r,H=d.h*4*e*(1-e),z=d.z*(d.b?.5+e:1-.55*e);up(x,y,()=>{g.globalAlpha=Math.min(1,(1-e)*3);g.fillStyle='#1f3d20';g.beginPath();g.arc(x,y-H,z+1.5,0,6.2832);g.fill();g.fillStyle=d.b?'#8fca60':'#a8e07a';g.beginPath();g.arc(x,y-H,z,0,6.2832);g.fill();g.fillStyle='#f2ffd8';g.beginPath();g.arc(x-z*.3,y-H-z*.3,z*.3,0,6.2832);g.fill();g.globalAlpha=1})}if(!n)Dp=[]};
// 혼은 어미가 누운 못에서 떠오른다. 너무 멀면 전처럼 내 곁에서
F.soul=(x,y,p)=>has(TN)&&p&&Math.hypot(p[0]-x,p[1]-y)<300?[p[0],p[1]]:[x,y-70];
M.use(M.on);return F})();
