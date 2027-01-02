// 들판의 깊이 셋을 땅으로 보이기(디자인1팀). bigland.js 바로 다음에 읽는다. 모습뿐이고 셈, 막힌 칸, 몬스터는 건드리지 않는다
// 문 앞 = 지금의 푸른 풀밭 / 안쪽 = 마른 금빛 풀 / 깊은 곳 = 보랏빛 히스와 잿빛 흙, 두고 간 칼과 투구. 빛깔은 작은 지도의 막대(초록, 호박, 보라)와 같다
// 깊이는 window.FDEEP={f:(x,y)=>0~1, cut:()=>[안쪽, 깊은 곳]}에서 읽는다. 없으면 아무것도 안 한다. DEEPLAND.off=1이면 옛 모습(들판에 다시 들어갈 때)
(()=>{'use strict';const B=window.BIGLAND,H3=window.H3;if(!B)return;const T=32,{sin,cos,max,min,abs,PI}=Math,sat=v=>v<0?0:v>1?1:v,ss=(a,b,v)=>{v=sat((v-a)/(b-a));return v*v*(3-2*v)};
const A=window.DEEPLAND={off:0,on:()=>!!(!A.off&&window.FDEEP&&B.crop&&B.spot&&B.spot.village),band:.022,tiers:null};
const hs=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296},ns=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),u=ss(0,1,x-i),v=ss(0,1,y-j),a=hs(i,j,s),b=hs(i+1,j,s),c=hs(i,j+1,s),d=hs(i+1,j+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
// 땅 좌표의 [안쪽인 정도, 깊은 곳인 정도]. 경계는 몇 칸을 흔들려 섞인다
A.at=(x,y)=>{const d=FDEEP.f(x,y)+(ns(x/150,y/150,5)-.5)*.045+(ns(x/46,y/46,6)-.5)*.022,c=FDEEP.cut(),w=A.band;return[ss(c[0]-w,c[0]+w,d),ss(c[1]-w,c[1]+w,d)]};
A.tier=(x,y)=>{const q=A.at(x,y);return q[1]>.5?2:q[0]>.5?1:0};
// ── 땅의 빛깔 ── 그림도 새 칠도 이 자료(field)에서 읽으므로 여기 한 곳만 물들인다
const V={g1:[196,170,78],g1b:[164,150,70],g2:[136,120,122],g2b:[164,110,172],r1:[186,152,104],r2:[150,132,134]};
const tint=(R,G,Bl,k,c,a,l0)=>{const l=(R[k]*.3+G[k]*.59+Bl[k]*.11)/l0;R[k]+=(c[0]*l-R[k])*a;G[k]+=(c[1]*l-G[k])*a;Bl[k]+=(c[2]*l-Bl[k])*a};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const mk0=B.make;B.make=function(w,h,s){const r=mk0.apply(this,arguments);A.mk=null;if(!A.on())return r;const F=B.field(),gw=w*2+1,c=B.crop,x1=min(gw,(c[0]+12)*2),y0=max(0,(c[1]-12)*2);
 for(let y=y0;y<h*2+1;y++)for(let x=0;x<x1;x++){const X=x*16,Y=y*16,q=A.at(X,Y);if(q[0]<.01)continue;const k=y*gw+x,n1=ns(X/190,Y/190,11),n2=ss(.40,.66,ns(X/120,Y/120,12)*.66+ns(X/44,Y/44,13)*.34),L=155;
  tint(F.r,F.g,F.b,k,mix(V.g1,V.g1b,n1),q[0]*.80,L);if(q[1]>.01)tint(F.r,F.g,F.b,k,mix(V.g2,V.g2b,n2),q[1]*.96,134);
  tint(F.pr,F.pg,F.pb,k,V.r1,q[0]*.5,168);if(q[1]>.01)tint(F.pr,F.pg,F.pb,k,V.r2,q[1]*.9,168)}
 return r};
// ── 꽃 ── 안쪽은 드문 노란 꽃, 깊은 곳은 낮은 보랏빛 꽃
const Y_=['#e8c860','#d8b048','#f0dc98'],P_=['#a888c8','#8c6cb0','#c4a8d4','#b494b8'],sp0=B.sprigs;
B.sprigs=(i,j)=>{const q=sp0(i,j);if(!A.on()||!q.length)return q;const t=A.tier((i+.5)*T,(j+.5)*T);if(!t)return q;const o=[];q.forEach((e,n)=>{if(e[4]){o.push(e);return}const r=hs(i*7+n,j,31);if(t===1&&r>.55)return;const c=t===1?Y_:P_;o.push([e[0],e[1],c[r*c.length*(t===1?1.8:1)|0]||c[0],e[3]*(t===2?.62:.85),0])});return o};
// ── 물건 ── 원래의 나무와 바위는 빛깔과 꼴만 바꾸고(막힌 칸은 그대로), 지나갈 수 있는 낮은 것을 더한다
const ok=(i,j)=>{const t=B.tile(),W=B.W,H=B.H;if(i<2||j<2||i>=W-2||j>=H-2)return 0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(t[(j+b)*W+i+a])return 0;return 1};
// 경계의 표지: 길이 경계를 지나는 곳마다 길 양쪽에 하나씩
const marks=()=>{if(A.mk)return A.mk;const F=B.field(),W=B.W,H=B.H,C=[[],[]],c=B.crop,cu=FDEEP.cut();for(let j=c[1]+4;j<H-4;j++)for(let i=4;i<c[0]-4;i++){if(!ok(i,j))continue;const X=(i+.5)*T,Y=(j+.5)*T,D=B.sam(F.road,X,Y);if(D<8||D>44)continue;const d=FDEEP.f(X,Y);for(const n of[0,1])if(abs(d-cu[n])<.007)C[n].push([X,Y,abs(d-cu[n])+abs(D-22)*.0004])}
 const o=[];C.forEach((L,n)=>{L.sort((a,b)=>a[2]-b[2]);const P=[];for(const p of L)if(P.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>92)&&B.marks().every(q=>Math.hypot(q.x-p[0],q.y-p[1])>170)){P.push(p);o.push({k:'deep',n:n?'end':'gate',x:p[0],y:p[1],q:hs(p[0]|0,p[1]|0,3)})}});return A.mk=o};
A.marks=marks;
const pr0=B.props;B.props=(x,y,w,h)=>{const L=pr0(x,y,w,h);if(!A.on())return L;const on=(a,b)=>a>=x&&a<x+w&&b>=y&&b<y+h;
 const O=L.map(o=>{if(o.k!=='tree'&&o.k!=='bush'&&o.k!=='rock')return o;const t=A.tier(o.x,o.y);if(!t)return o;const r=hs(o.x|0,o.y|0,41),e=Object.assign({},o,{t});if(o.k==='rock')e.z=t===2?/*DEEPROCK*/16:12;else if(t===2){e.z=10;if(o.k==='tree')e.n=r<.7?3:4}else if(o.k==='tree'&&r<.22)e.n=3;return e});
 const S=192,F=B.field();for(let j=Math.floor(y/S);j<=(y+h)/S;j++)for(let i=Math.floor(x/S);i<=(x+w)/S;i++)for(const u of[0,1]){const r=n=>hs(i,j,61+n+u*17),X=(i+r(0))*S,Y=(j+r(1))*S;if(!on(X,Y))continue;const t=A.tier(X,Y),z=r(2);if(!t||z>(t===2?.62:.24)||!ok(X/T|0,Y/T|0)||B.sam(F.road,X,Y)<16||B.sam(F.lake,X,Y)>-30||B.marks().some(m=>Math.hypot(m.x-X,m.y-Y)<150)||marks().some(m=>Math.hypot(m.x-X,m.y-Y)<70))continue;
  const K=t===2?['sword','sword','helm','shield','cairn','bones','scrub','spear']:['scrub','scrub','spear','pack'];O.push({k:'deep',n:K[r(3)*K.length|0],x:X,y:Y,q:r(4)})}
 for(const m of marks())if(on(m.x,m.y))O.push(m);return O};
const bd0=B.build;B.build=(to,L)=>{const D=L.filter(o=>o.k==='deep');bd0(to,D.length?L.filter(o=>o.k!=='deep'):L);if(!D.length||!H3||!H3.kit)return;const K=H3.kit.np1||H3.kit,np=window.NP&&NP.on,{add,S}=K;
 for(const o of D){const p=H3.at(o.x,o.y),s=S(to,p[0],0,p[1],0,o.n==='gate'?1.6:o.n==='end'?1.55:1.4);let w=1+(o.q*2147480000|0);const r=()=>(w=w*16807%2147483647)/2147483647;r();try{PC[o.n](s,r,K,np)}catch(e){console.error('깊은 들판의 물건',o.n,e)}}};
// ── 꼴 ── 모두 낮고, 걸어서 지나갈 수 있다
const IR=0xb4b8c4,RU=0x9a7058,WD=0x6a5444,NL={noLine:true};
const bx=(K,x,y,z)=>window.NP&&NP.on&&NP.box?NP.box(x,y,z):new K.TH.BoxGeometry(x,y,z);
const rock=(s,r,K,np,x,z,k,y)=>{const g=K.S(s,x,y||0,z,r()*6,k);if(np&&NP.boulder)NP.boulder(g,r,[r()<.5?0x6c6672:0x807a80],r()<.3?0x5a5268:0);else K.add(g,K.ball(.6,8,6),0x6c6672,[0,.3,0],{s:[1,.7,.9]})};
// 땅에 꽂힌 칼: 날, 피 홈, 코등이, 감은 자루, 자루 끝
const blade=(s,r,K,x,z,h,a,b)=>{const{add,S,cyl,ball,TH}=K,g=S(s,x,0,z,r()*6,1);const e=K.S(g,0,0,0);e.rotation.set(a,0,b);const d=new TH.CylinderGeometry(.115,.095,h,4,1);d.scale(1,1,.26);add(e,d,r()<.6?IR:RU,[0,h/2-.08,0]);add(e,bx(K,.035,h*.7,.066),0x565460,[0,h*.52,0],NL);add(e,bx(K,.56,.085,.13),0x5c5048,[0,h-.05,0]);for(const k of[-1,1])add(e,ball(.065,6,5),0x8a7450,[k*.29,h-.05,0],NL);add(e,cyl(.045,.05,.34,7),0x4a3830,[0,h+.15,0]);add(e,ball(.075,7,6),0x8a7450,[0,h+.35,0],NL);return[e,h]};
// 해진 천 조각: 아래가 들쭉날쭉한 띠
const rag=(K,t,c,c2,x,y,z,w,h,ry)=>{const n=5,P=[],I=[];for(let j=0;j<=n;j++)for(let i=0;i<=4;i++){const u=i/4,v=j/n;P.push((u-.5)*w*(1-.18*v)+sin(v*3)*.05,-v*h*(j===n?.78+.24*((i*7)%5)/4:1),sin(u*5+v*3.4)*.07*(.3+v))}for(let j=0;j<n;j++)for(let i=0;i<4;i++){const a=j*5+i;I.push(a,a+5,a+1,a+1,a+5,a+6)}const g=new K.TH.BufferGeometry();g.setAttribute('position',new K.TH.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();K.add(t,g,c,[x,y,z],{r:[0,ry||0,0],two:true,noLine:true})};
const PC=A.PC={
 sword(s,r,K,np){blade(s,r,K,0,0,1.15+r()*.3,(r()-.5)*.3,(r()-.5)*.5);if(r()<.4)blade(s,r,K,.6,.25,.95,.5,-.35);rock(s,r,K,np,.18,.12,.30);if(r()<.5)rock(s,r,K,np,-.25,.05,.22)},
 spear(s,r,K){const{add,cyl,cone}=K,e=K.S(s,0,0,0);e.rotation.set((r()-.5)*.4,r()*6,.28+r()*.3);add(e,cyl(.04,.045,1.9,7),WD,[0,.9,0]);const t=cone(.11,.42,4);t.scale(1,1,.35);add(e,t,IR,[0,2.02,0]);add(e,cyl(.062,.062,.12,7),0x8a7450,[0,1.8,0],NL);rag(K,e,0xa89070,0,0,1.72,.05,.34,.6,0)},
 helm(s,r,K,np){const{add,ball,torus,dome}=K,e=K.S(s,0,.10,0);e.rotation.set(-.35,r()*6,.5);add(e,dome?dome(.36,12,7):ball(.36,12,8),0x8e909c,[0,.05,0]);add(e,torus(.365,.04,5,16),0x5c5a62,[0,.06,0],{r:[PI/2,0,0]});add(e,bx(K,.06,.34,.05),0x5c5a62,[0,.0,.36]);add(e,bx(K,.05,.10,.60),RU,[0,.38,0]);rock(s,r,K,np,.5,-.2,.26)},
 shield(s,r,K,np){const{add,cyl,torus,ball}=K;rock(s,r,K,np,0,-.25,.5);const e=K.S(s,0,.42,.16);e.rotation.set(-1.0+PI/2,(r()-.5)*.8,.15);add(e,cyl(.56,.56,.07,18),0x6a4e40,[0,0,0]);add(e,torus(.55,.05,6,20),0x5c5a62,[0,.02,0],{r:[PI/2,0,0]});add(e,ball(.15,9,6),0x8a8890,[0,.05,0],{s:[1,.6,1]});for(const a of[.5,2.2,4])add(e,bx(K,.05,.03,.9),0x4c3830,[0,.04,0],{r:[0,a,0],noLine:true})},
 cairn(s,r,K,np){rock(s,r,K,np,-.34,.1,.48);rock(s,r,K,np,.34,.04,.44);rock(s,r,K,np,0,.34,.40);rock(s,r,K,np,.02,.08,.40,.38);rock(s,r,K,np,.0,.08,.27,.70)},
 bones(s,r,K){const{add,torus,ball,cyl}=K,c=0xb8ae98,e=K.S(s,0,0,0);e.rotation.y=r()*6;for(let i=0;i<5;i++)add(e,torus(.40-.045*i,.032,5,10,PI*.9),c,[0,-.02,i*.2-.4],{r:[0,0,.16],noLine:true});add(e,cyl(.04,.035,1.15,6),0xa89e88,[.02,.36,-.02],{r:[PI/2,0,0],noLine:true});add(e,ball(.19,9,7),c,[.05,.16,-.82],{s:[.9,.85,1.2]});for(const k of[-1,1])add(e,ball(.05,6,5),0x2a2430,[.05+k*.08,.19,-.99],NL)},
 scrub(s,r,K,np){if(np&&NP.dead){const g=K.S(s,0,0,0,r()*6,.34+r()*.16);NP.dead(g,r,0x6a5a50,0)}else K.add(s,K.cyl(.02,.06,.9,5),WD,[0,.4,0]);rock(s,r,K,np,.22,.16,.22)},
 pack(s,r,K){const{add,ball,cyl,torus}=K,e=K.S(s,0,0,0);e.rotation.y=r()*6;add(e,ball(.34,10,8),0x7c6248,[0,.24,0],{s:[1.1,.8,.8]});add(e,cyl(.13,.13,.86,10),0x8a7c60,[0,.52,-.04],{r:[0,0,PI/2]});for(const k of[-1,1])add(e,torus(.145,.025,5,10),0x4a3a2e,[k*.24,.52,-.04],{r:[0,PI/2,0],noLine:true});add(e,bx(K,.08,.34,.05),0x4a3a2e,[.12,.28,.28],{r:[-.3,0,0],noLine:true})},
 // 안쪽의 문턱: 기운 말뚝에 매인 마른 천
 gate(s,r,K,np){const{add,cyl}=K,e=K.S(s,0,0,0);e.rotation.set(.03,r()*.8-.4,(r()-.5)*.2);add(e,cyl(.085,.12,2.3,8),WD,[0,1.1,0]);add(e,cyl(.10,.10,.10,8),0x4c3c32,[0,1.92,0],NL);add(e,bx(K,.9,.13,.10),0x7a6250,[.28,1.72,.06],{r:[0,0,-.10]});rag(K,e,0xf0b848,0,.46,1.66,.12,.58,1.02,0);rag(K,e,0xd89c38,0,-.02,1.92,.13,.34,.74,.2);rock(s,r,K,np,-.22,.16,.36);rock(s,r,K,np,.26,.1,.30);rock(s,r,K,np,.02,-.26,.3)},
 // 깊은 곳의 문턱: 돌무더기에 꽂힌 칼 셋과 보랏빛 천
 end(s,r,K,np){rock(s,r,K,np,-.42,.1,.62);rock(s,r,K,np,.44,.06,.56);rock(s,r,K,np,.02,.42,.52);rock(s,r,K,np,0,0,.5,.3);const g=K.S(s,0,.34,0);blade(g,()=>.04,K,0,0,1.75,.05,.08);blade(g,()=>.9,K,-.42,.05,1.3,.1,.42);blade(g,()=>.1,K,.42,.0,1.25,-.05,-.45);rag(K,g,0x9c6cc8,0,.02,1.62,.16,.66,1.2,.1);const{add,ball,torus,dome}=K,e=K.S(s,.62,.12,.46);e.rotation.set(-.3,.6,.35);add(e,dome?dome(.33,12,7):ball(.33,12,8),0x8e909c,0);add(e,torus(.335,.04,5,16),0x5c5a62,[0,.01,0],{r:[PI/2,0,0]})}};
})();
