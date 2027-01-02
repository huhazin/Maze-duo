// 머리 쓰는 재앙의 몸짓(디자인3팀 2027-01-02). 개발2팀의 patch_calmind.py가 넣는 m.tk(읽은 것), m.tt(알리기 시작한 뒤의 초), m.wob(비틀거린 뒤의 초)만 읽는다
// 붉은 원을 보기 전에 몸만 보고도 무엇이 오는지 알게 한다. 몸짓마다 윤곽이 다르다
// 성벽 골렘: crowd 두 주먹을 머리 위에서 맞잡는다 / far 한 팔을 등 뒤로 당겨 겨눈다 / side 다른 쪽을 보는 척하다 길목으로 홱 돌아본다 / early 들다 말고 가만히 기다린다
// 어미 두꺼비: crowd 볼을 세 번에 나눠 부풀린다 / far 납작 엎드려 엉덩이를 흔든다 / near 발밑을 보며 배를 부풀린다
// 그림만 바꾼다. 끄기 CALACT.mind=0. calact.js 다음에 싣는다
(()=>{'use strict';const M=window.MK,F=window.CALACT;if(!M||!F)return;const{PI,sin,cos,cl,lerp,ease}=M,u=(e,a,b)=>cl((e-a)/(b-a),0,1),now=()=>performance.now()/1000,G='calam:fist',TN='새끼를 품은 어미 두꺼비',TB='어미 두꺼비 맨살';let on=1;Object.defineProperty(F,'mind',{get:()=>on&&F.has(G)?1:0,set:v=>{on=v}}); // 옛 그림이면 0이라 개발2팀의 임시 흔들림이 나온다

const keep=m=>{if(m.__mi)return;const L=m.__mi=[];m.root.traverse(o=>{if(o!==m.root)L.push([o,o.position.clone(),o.rotation.clone(),o.scale.clone(),o.visible])})},back=m=>{if(!m.__md)return;m.__md=0;for(const[o,p,q,s,v]of m.__mi){o.position.copy(p);o.rotation.copy(q);o.scale.copy(s);o.visible=v}};
const wrap=(n,f)=>{const r=M.reg[n];if(!r)return;const p0=r.n.pose;r.n.pose=(m,s)=>{back(m);if(!s.cm)return p0(m,s);keep(m);p0(m,s);m.__md=1;f(m,s,s.cm)}};
const END=.30,pulse=(t,a,b)=>sin(u(t,a,b)*PI);
// ── 성벽 골렘 ── c.y 겨눈 쪽의 각(0이 앞, +가 +x)
wrap(G,(m,s,c)=>{const t=s.time||0,A=m.arm,L=m.leg;
 if(c.w!==undefined){const w=c.w,k=ease(u(w,0,.16))*(1-ease(u(w,c.T-.55,c.T))),j=pulse(w,0,.34),q=sin(w*3.7+.6),r=sin(w*3.7-.5);
  // 뒤로 휘청, 이어 좌우로 크게 흔들리며 빈 팔로 중심을 잡는다. 가슴의 불이 꺼질 듯 깜박인다
  m.up.rotation.x+=-.25*j-.34*k;m.up.rotation.z+=.36*q*k;m.up.rotation.y+=.22*r*k;m.a.position.y+=(.45-.35*Math.abs(q))*k;m.a.position.x+=.55*q*k;m.head.rotation.z+=.50*r*k;m.head.rotation.x+=(.35+.2*sin(w*7.4))*k;
  A.forEach((o,i)=>{const z=o.k;o.s.rotation.x=lerp(o.s.rotation.x,-.75-.55*sin(w*3.7+i*2),k);o.s.rotation.z=lerp(o.s.rotation.z,z*(1.05+.35*q*z),k);o.f.rotation.x=lerp(o.f.rotation.x,-.75,k)});
  L.forEach((o,i)=>{const v=Math.max(0,i?q:-q);o.l.rotation.x-=.45*v*k;o.s.rotation.x+=.55*v*k;o.l.position.y+=.35*v*k});m.glow.visible=sin(t*31)+sin(t*19)>-.9+.5*(1-k);m.glow.scale.z*=1-.35*k;if(m.jaw)m.jaw.rotation.x+=.45*k;if(m.mw)m.mw.visible=k>.1;return}
 const e=c.t,T=c.T,in0=ease(u(e,0,.40)),W=in0*(1-ease(u(e,T-END,T-.02))),y=cl(c.y,-.8,.8),d=c.d,i1=d>0?1:0,near=u(e,T-1.1,T-END);
 let rx=.1,ry=0,rz=0,hx=0,hy=y*.9,hz=0,by=0,bx=0,gl=1,jaw=.1;const a=[[.12,0,-.12],[.12,0,.12]],f=[-.28,-.28],lg=[0,0],kn=[0,0],hot=[0,0];
 if(c.k==='crowd'){const r=ease(u(e,.25,1.15)),z=ease(u(e,1.15,1.42)),sh=near*sin(t*40)*.022;rx=.1+.22*pulse(e,.05,.5)-.46*r+sh;by=.38*r-.35*pulse(e,.05,.5);hx=.48*r;hy=y;for(const i of[0,1]){const q=i?1:-1;a[i]=[.12-2.95*r,0,q*lerp(.12+.75*r,-.20,z)];f[i]=-.28-.35*r+.25*z;hot[i]=u(e,1.15,T-.3)}gl=1+.9*near;jaw=.1+.5*r;lg[0]=-.12*r;lg[1]=.16*r}
 else if(c.k==='far'){const r=ease(u(e,.30,1.20)),p=ease(u(e,.15,.75)),o=1-i1;ry=y*.5-d*.95*r;rx=.1+.20*r;rz=-d*.10*r;hx=-.05;hy=y-ry*.95;by=-.62*r;a[i1]=[.12+1.15*r+near*.25+near*sin(t*42)*.02,0,d*(.12+.55*r)];f[i1]=-.28-1.25*r;a[o]=[.12-1.62*p,0,-d*(.12-.05*p)];f[o]=-.28+.20*p;hot[i1]=u(e,.9,T-.3);lg[i1]=.55*r;lg[o]=-.50*r;kn[o]=.55*r;kn[i1]=.15*r;gl=1+.5*near}
 else if(c.k==='side'){const q=T*.42,fk=ease(u(e,.1,.6))*(1-ease(u(e,q,q+.20))),r=ease(u(e,q,q+.22)),o=1-i1;rx=.1+.10*r-.06*fk;ry=-d*.42*fk+d*.50*r;hy=-d*.55*fk+d*.72*r;hz=d*.10*r;rz=d*.06*fk-d*.10*r;by=-.25*r;a[o]=[.12-1.05*fk-.1*r,0,-d*(.12+.30*fk+.25*r)];a[i1]=[.12-2.15*r,0,d*(.12+.95*r-.25*near)];f[i1]=-.28-.55*r+near*sin(t*40)*.02;hot[i1]=u(e,q+.1,T-.3);jaw=.1+.35*r;gl=1+.5*r;lg[i1]=-.30*r;lg[o]=.25*r;kn[i1]=.25*r}
 // early: 들다 말고 멈춘다. 모두가 구를 때(보통의 박자)에 어깨만 움찔하고 다시 기다린다
 else{const r=ease(u(e,.20,.85)),n=pulse(e,T-.98,T-.62),z=ease(u(e,T-.62,T-.32)),o=1-i1;rx=.1-.16*r+.24*n-.22*z;hz=d*.26*r*(1-z);hx=.12*r+.1*n;hy=y*.9;by=-.12*n+.2*z;a[i1]=[.12-1.75*r+.55*n-1.20*z,0,d*(.12+.35*r-.1*z)];f[i1]=-.28-.85*r+.5*z;a[o]=[.12+.25*r-.3*z,0,-d*(.12+.50*r)];f[o]=-.28-.6*r;hot[i1]=.35*r+.65*z;jaw=.1+.28*r+.3*z;gl=1+.12*sin(t*3)+.8*z}
 const mx=(o,q,v)=>{o[q]=lerp(o[q],v,W)};mx(m.up.rotation,'x',rx);mx(m.up.rotation,'y',ry);mx(m.up.rotation,'z',rz);mx(m.head.rotation,'x',hx);mx(m.head.rotation,'y',hy);m.head.rotation.z+=hz*W;mx(m.a.position,'y',by);m.a.position.x+=bx*W;
 A.forEach((o,i)=>{mx(o.s.rotation,'x',a[i][0]);mx(o.s.rotation,'y',0);mx(o.s.rotation,'z',a[i][2]);mx(o.f.rotation,'x',f[i])});L.forEach((o,i)=>{mx(o.l.rotation,'x',lg[i]);mx(o.s.rotation,'x',kn[i])});
 m.glow.scale.z*=lerp(1,gl,W);if(m.jaw)m.jaw.rotation.x=lerp(m.jaw.rotation.x,jaw,W);if(m.mw)m.mw.visible=m.mw.visible||jaw*W>.2;const sz=.82+.18*sin(t*26);m.hot.forEach((h,i)=>{const v=i<2?Math.max(hot[i],e>T-END?1:0):0;if(i<2){h.visible=v>.05;h.scale.setScalar(.985+.03*v*sz)}})});
// ── 어미 두꺼비 ──
const sq=(m,y)=>{m.a.scale.y*=y;const z=1/Math.sqrt(y);m.a.scale.x*=z;m.a.scale.z*=z},lid=(m,f)=>m.eye.forEach((e,i)=>{e.lid.rotation.x=lerp(e.lid.rotation.x,1.35,f(i))}),open=(m,k)=>{m.jaw.rotation.x=Math.max(m.jaw.rotation.x,.75*k);m.top.rotation.x=Math.min(m.top.rotation.x,-.45*k);if(k>.05){m.in.visible=true;m.in.scale.set(1,.3+1.1*k,1)}},tongue=(m,L)=>{const g=m.tg[0];g.o.visible=L>.06;g.t.scale.set(1,1,Math.max(.01,L));g.e.position.z=L};
const toad=(m,s,c)=>{const t=s.time||0,A=m.a;
 if(c.w!==undefined){const w=c.w,k=ease(u(w,0,.16))*(1-ease(u(w,c.T-.5,c.T))),q=sin(w*4.3),j=pulse(w,0,.36);A.rotation.x-=.34*j;A.rotation.z+=.30*q*k;A.position.x+=.16*q*k;sq(m,1-.16*k+.06*sin(w*8.6)*k);open(m,.55*k);tongue(m,.75*k+.12*q*k);lid(m,i=>k*(.45+.40*sin(w*6+i*PI)));for(const o of m.ck)o.scale.multiplyScalar(1-.25*k);return}
 const e=c.t,T=c.T,k=ease(u(e,0,.3))*(1-ease(u(e,T-.18,T)));
 if(c.k==='crowd'){// 꿀꺽, 꿀꺽, 꿀꺽. 삼킬 때마다 볼이 한 단계씩 커진다
  let g=0,p=0;for(const a of[.30,.90,1.50]){g+=ease(u(e,a,a+.22))/3;p+=pulse(e,a-.12,a+.16)}A.rotation.x+=.22*p*k-.22*g*k;sq(m,1-.15*p*k+.10*g*k);for(const o of m.ck)o.scale.multiplyScalar(1-.20*(1-g)*k+.18*g*k);A.position.x+=sin(t*44)*.018*u(e,1.7,T-.2)*k;lid(m,()=>.55*p*k)}
 else if(c.k==='far'){// 사냥하는 고양이처럼 엎드려 엉덩이를 흔든다
  const h=ease(u(e,.15,.60)),v=u(e,.7,1.5),w=sin(e*13)*v;sq(m,1-.24*h*k);A.rotation.x+=.13*h*k;A.rotation.y+=.17*w*k;A.position.x+=.09*w*k;A.position.z-=.16*h*k;lid(m,()=>.55*h*k);open(m,.16*h*k);tongue(m,(.34+.14*sin(e*13))*h*k);for(const o of m.ck)o.scale.multiplyScalar(1-.2*h*k)}
 else{// 발밑을 보며 온몸을 부풀린다. 오르기 전(.45)까지
  let g=0,p=0;for(const a of[.20,.58,.96]){g+=ease(u(e,a,a+.20))/3;p+=pulse(e,a-.08,a+.16)}const z=k*(1-ease(u(e,T-.35,T-.05)));A.scale.multiplyScalar(1+.24*g*z+.05*p*z);A.rotation.x+=.20*g*z*(1-u(e,1.25,1.6));A.position.y+=.10*g*z;A.position.x+=sin(t*44)*.02*u(e,1.0,1.5)*z;for(const o of m.ck)o.scale.multiplyScalar(1+.35*g*z);lid(m,()=>.35*g*z*(1-u(e,1.25,1.6)))}};
wrap(TN,toad);wrap(TB,toad);
// ── 게임에 얹기 ──
const kit=()=>window.VFE&&VFE.kit&&VFE.use&&VFE.use()?VFE.kit:null,BN={h:'#f4e8c8',l:'#8a7448',H:'#fffaf0',L:'#e8dcc0',s:['#a08c6c','#3a2e20'],b:[1,.9,.7,0],r:'#6a7490'},ST={h:'#98a4c0',l:'#3c4258',H:'#e0e8f8',L:'#98a4c0',s:['#9a8c78','#3a3228'],b:[1,.8,.5,0],r:'#6a7490'};let ID=null,step=0;
// 읽은 순간 눈에서 그 자리로 가는 뼈빛 눈길. 뼈빛은 「읽혔다」
const gaze=(x,y,h,X,Y)=>{const k=kit();if(!k)return;const d=Math.hypot(X-x,Y-y)||1,a=Math.atan2(Y-y,X-x),c=cos(a),s=sin(a);k.A({k:'streak',gd:1,lay:1,keep:1,x,y,h,w:4,l:46,rot:a,hi:BN.H,lo:BN.L,i:1.5,a:.5,T:.5,d:.12,out:.2,f:(q,v)=>{const z=ease(v);q.x=x+c*d*z;q.y=y+s*d*z;q.h=lerp(h,8,z)}});k.wave(X,Y,34,BN,.4,.22,{d:.52,i:.8});k.flare(x,y,40,BN,.35,.7,h)};
const fx=(id,w,c,x,y,R,h,g)=>{const key=id+(c.w===undefined?'t':'w');if(ID!==key){ID=key;step=0;if(c.w===undefined&&c.t<.5)gaze(x,y,h,c.X,c.Y)}const k=kit();if(!k)return;
 if(c.w!==undefined){while(step<5&&c.w>=.12+step*.46){const s=step++%2?1:-1;k.puff(x+s*R*.7,y+R*.25,R*.6,3,R*.32,g?ST:{...ST,s:['#8a9a5c','#2c3a18']},.6,{a:.5,lay:0});if(g)k.rocks(x+s*R*.5,y,3,90,ST.r,'#23242e',6,.8,{h,up:40});else k.spark(x+s*R*.4,y,4,{...BN,h:'#c8e860',l:'#4a7410'},110,.5,{h:h*.6,up:90,w:3,i:.9})}return}
 if(g&&c.k==='crowd')while(step<3&&c.t>=1.42+step*.5){if(step++===0)k.flare(x,y,90,ST,.16,.9,h*1.35);k.rocks(x,y,3,80,ST.r,'#23242e',5,.9,{h:h*1.1,up:30})}
 else if(g&&step<1&&c.t>=(c.k==='side'?c.T*.42:.8)){step=1;k.puff(x+c.d*R*.6,y+R*.3,R*.7,4,R*.3,ST,.6,{a:.5,lay:0})}};
const g0=F.golem;F.golem=(E,i,D,Y,T)=>{g0(E,i,D,Y,T);if(!F.mind||!F.has(G)||!D||D.ph!=='on')return;const m=D.parts&&D.parts.foot,wb=D.wob!==undefined;if(!m||!wb&&!(m.tk&&D.rd))return;for(let j=i;j<E.length;j++){const o=E[j];if(o.kind!==G||o.ca)continue;let c;
  if(wb)c={w:D.wob,T:m.wobT||2.6};else{const R=D.rd,dx=R.x-o.x,t=m.tt||0;c={k:m.tk,t,T:R.T,y:Math.atan2(dx,R.y-o.y),d:dx<0?-1:1,X:R.x,Y:R.y};const L=R.T-t;o.act='both';o.p=L<END?.45+.10*(1-L/END):0}o.cm=c;fx(D.id+(wb?D.mg:D.rd.c),0,c,o.x,o.y,64,96,1);return}};
const m0=F.mom;F.mom=(q,FM,p)=>{const r=m0(q,FM,p);if(!F.mind||!F.has(TN)||!FM||FM.ph!=='on'||r.ca)return r;const m=FM.m,wb=FM.wob!==undefined;if(!wb&&!(m.tk&&FM.rd))return r;
 if(wb){r.cm={w:FM.wob,T:m.wobT||2.6};r.dir=(r.dir||0)+.16*sin(FM.wob*4.3+1)*(1-u(FM.wob,2,2.6))}else{const R=FM.rd,a=Math.atan2(R.x-FM.x,R.y-FM.y),d0=r.dir||0;r.cm={k:m.tk,t:m.tt||0,T:R.T,X:R.x,Y:R.y,d:1};if(m.tk!=='near')r.dir=d0+Math.atan2(sin(a-d0),cos(a-d0))*ease(u(m.tt||0,0,.35))}
 fx('m'+(wb?FM.mg:FM.rd.c),1,r.cm,FM.x,FM.y,46,44,0);return r};
M.use(M.on)})();
