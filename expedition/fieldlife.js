// 1층 들판의 꽃, 부들, 새(디자인1팀). lookfield.js 다음에 읽는다. 땅에 납작하게 칠하던 것을 세우고, 선으로 긋던 새를 몸이 있는 새로 바꾼다
// 자리는 BIGLAND가 땅에 칠하던 바로 그 자리다(BIGLAND.sprigs). 꽃과 부들은 종류마다 한 번에 그린다. FLIFE.off=1이면 옛 그림
(()=>{'use strict';const L=window.LOOK,H3=window.H3,K=window.K4;if(!L||!L.x||!H3||!H3._||!K)return;const TH=window.THREE,{u,LIGHT,own,rnd}=L.x,{scene}=H3._,BL=()=>window.BIGLAND,sin=Math.sin,cos=Math.cos,PI=Math.PI;
const F=window.FLIFE={off:0,on:()=>!F.off&&!!(L.on&&window.NP&&NP.on)};
// ── 모양 ── 꼭짓점마다 [자리, 부분(0 줄기 1 꽃잎 2 꽃술 3 부들 이삭), 밝기]
const shape=f=>{const P=[],Q=[],N=[],I=[];const v=(x,y,z,p,b,n)=>{P.push(x,y,z);Q.push(p,b);N.push(...(n||[0,1,0]));return P.length/3-1};f(v,(...a)=>I.push(...a));const g=new TH.InstancedBufferGeometry();g.setAttribute('position',new TH.Float32BufferAttribute(P,3));g.setAttribute('normal',new TH.Float32BufferAttribute(N,3));g.setAttribute('pt',new TH.Float32BufferAttribute(Q,2));g.setIndex(I);return g};
const leaf=(v,t,a,h,o,w)=>{const c=cos(a),s=sin(a),A=v(-s*w,.0,c*w,0,.35),B=v(s*w,0,-c*w,0,.35),C=v(c*o*.5-s*w*.9,h*.62,s*o*.5+c*w*.9,0,.8),D=v(c*o*.5+s*w*.9,h*.62,s*o*.5-c*w*.9,0,.7),E=v(c*o,h,s*o,0,1.1);t(A,B,C,B,D,C,C,D,E)};
// 꽃: 가는 줄기, 잎 둘, 오목하게 벌어진 꽃잎 여섯, 봉긋한 꽃술. 세모 서른하나
const flower=shape((v,t)=>{leaf(v,t,.6,.46,.20,.035);leaf(v,t,3.4,.34,.22,.035);const a=v(-.018,0,0,0,.4),b=v(.018,0,0,0,.4),c=v(.0,.80,.02,0,.9);t(a,b,c);const y=.80,k=.34;
 for(let i=0;i<6;i++){const q=i/6*PI*2,e=.47,X=(r,d,h)=>{const x=sin(q+d)*r,z=cos(q+d)*r;return[x,y+h+z*-k,z*.94+.02]},n=[sin(q)*.45,.82,cos(q)*.45+.3],A=v(...X(.03,0,0),1,.55,n),B=v(...X(.165,-e,.055),1,.92,n),C=v(...X(.235,-.17,.05+(i%2)*.02),1,1.06,n),C2=v(...X(.235,.17,.05+(i%2)*.02),1,1.0,n),D=v(...X(.165,e,.055),1,.84,n);t(A,B,C,A,C,C2,A,C2,D)}
 const m=v(0,y+.085,.02,2,1.2);const R=[];for(let i=0;i<5;i++){const q=i/5*PI*2;R.push(v(sin(q)*.07,y+.02+cos(q)*-.07*k,cos(q)*.07+.02,2,.7,[sin(q),.5,cos(q)]))}for(let i=0;i<5;i++)t(m,R[i],R[(i+1)%5])});
// 부들: 긴 잎 다섯과 갈색 이삭 셋
const reed=shape((v,t)=>{for(let i=0;i<6;i++)leaf(v,t,i*1.13+.3,.95+(i%3)*.24,.22+(i%2)*.16,.04);for(const[x,z,h,d]of[[0,0,1.42,.05],[.15,.06,1.14,.11],[-.12,.11,1.26,-.10]]){const a=v(x-.018,0,z,0,.4),b=v(x+.018,0,z,0,.4),c=v(x+d,h,z,0,.9);t(a,b,c);const y0=h*.74,R=[];for(let j=0;j<4;j++){const y=y0+[0,.04,.27,.32][j],w=[.02,.055,.055,.012][j],o=x+d*y/h;for(let i=0;i<6;i++){const q=i/6*PI*2;R.push(v(o+sin(q)*w,y,z+cos(q)*w,3,.75+.35*(j>1),[sin(q),.25,cos(q)]))}}for(let j=0;j<3;j++)for(let i=0;i<6;i++){const a=j*6+i,b=j*6+(i+1)%6;t(R[a],R[b],R[a+6],R[b],R[b+6],R[a+6])}}});
const MT=new TH.ShaderMaterial({lights:true,side:TH.DoubleSide,uniforms:Object.assign(own(),u),vertexShader:`attribute vec4 at;attribute vec3 co;attribute vec2 pt;varying vec3 vC;
#include <common>
#include <packing>
#include <shadowmap_pars_vertex>
#ifdef USE_SHADOWMAP
uniform sampler2D directionalShadowMap[1];
#endif
`+LIGHT+`
void main(){float a=at.w*6.283,c=cos(a),s=sin(a);vec3 p=position,n=normal;if(pt.x<.5||pt.x>2.5){p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;}else{float e=(at.w-.5)*.9;c=cos(e);s=sin(e);p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;p.y+=p.z*(.35*fract(at.w*9.7)-.1);}
 p*=at.z;float wd=texture2D(tb,at.xy*.03+vec2(uT*.05,uT*.02)).b-.45,k=position.y*position.y;p.x+=(wd*.55+.035*sin(uT*2.3+at.w*40.))*k*at.z;p.z+=wd*.2*k;
 vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);vec4 worldPosition=vec4(p.x+at.x,p.y,p.z+at.y,1.);gl_Position=projectionMatrix*viewMatrix*worldPosition;
#include <shadowmap_vertex>
 vec3 g=mix(vec3(.060,.115,.030),vec3(.13,.17,.045),fract(at.w*5.3)),b=pt.x<.5?g:pt.x<1.5?co:pt.x<2.5?vec3(.62,.32,.05):vec3(.115,.052,.024);b*=pt.y*(.85+.3*fract(at.w*3.7));
 float sd=1.;
#ifdef USE_SHADOWMAP
 {vec3 q=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)sd=step(q.z-.001,unpackRGBAToDepth(texture2D(directionalShadowMap[0],q.xy)));}
#endif
 sd*=stG(vec3(at.x,0.,at.y));vC=fin(lit(b,normalize(n),worldPosition.xyz,mix(.55,1.,min(1.,position.y)),.10,sd,.5,pt.x<.5?.15:.30));}`,fragmentShader:`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}`});
const MAX=[520,160],M=[flower,reed].map((g,i)=>{g.setAttribute('at',new TH.InstancedBufferAttribute(new Float32Array(MAX[i]*4),4));g.setAttribute('co',new TH.InstancedBufferAttribute(new Float32Array(MAX[i]*3),3));g.instanceCount=0;const m=new TH.Mesh(g,MT);m.frustumCulled=false;m.receiveShadow=true;m.visible=false;scene.add(m);return m});
// ── 심기 ── 칸마다 한 번 셈해 담아 두고, 보이는 둘레만 올린다
let CA=new Map(),fld=null,key='';const CC={},lin=c=>CC[c]||(CC[c]=(()=>{const q=new TH.Color(c).convertSRGBToLinear();return[q.r*.72,q.g*.72,q.b*.72]})());
F.plant=v=>{if(!F.on()||!BL()||!BL().sprigs){M[0].visible=M[1].visible=false;return}const f=BL().field();if(f!==fld){fld=f;CA=new Map();key=''}
 const S=H3.at(32,0)[0],X=v.x+v.w/2,Y=v.y+v.h/2,r=Math.ceil(Math.hypot(v.w,v.h*1.6)*.5/32)+2,i0=X/96|0,j0=Y/96|0,k=i0+','+j0+','+r+(H3.ql||0);if(k!==key){key=k;const gn=L.gn?L.gn():1,n=[0,0],ci=i0*3+1,cj=j0*3+1;
  for(let j=cj-r;j<=cj+r;j++)for(let i=ci-r;i<=ci+r;i++){if(i<0||j<0||i>=BL().W||j>=BL().H)continue;const d=j*BL().W+i;let q=CA.get(d);if(!q)CA.set(d,q=BL().sprigs(i,j));for(const[x,y,c,b,t]of q){const w=rnd(x*.37,y*.53);if(gn<1&&w>gn+.15||n[t]>=MAX[t])continue;const g=M[t].geometry,p=H3.at(x,y),e=n[t]++;g.attributes.at.setXYZW(e,p[0],p[1],t?.95+b*.35:.70+b*.36,w);if(c)g.attributes.co.setXYZ(e,...lin(c))}}
  if(CA.size>9000)CA=new Map();M.forEach((m,t)=>{const g=m.geometry;g.instanceCount=n[t];g.attributes.at.needsUpdate=g.attributes.co.needsUpdate=true});F.n=n}
 M.forEach(m=>m.visible=m.geometry.instanceCount>0)};F.hide=()=>{M[0].visible=M[1].visible=false};
// ── 새 ── 몸통, 부채 같은 꼬리, 두 마디로 접히는 날개
const{add,G,mix,tint}=K,NL={two:true,noLine:true};
const wing=(k,w0,w1,l,c,c2,n)=>{const P=[],I=[],C=[],a=new TH.Color(c),b=new TH.Color(c2);for(let i=0;i<=n;i++){const t=i/n,w=w0+(w1-w0)*t,z=-.10*t*t,q=a.clone().lerp(b,t);P.push(k*l*t,.015*sin(t*PI),z+w*.38, k*l*t,0,z-w*(.62+(i%2)*.14));for(const e of[1,.72])C.push(q.r*e,q.g*e,q.b*e);if(i<n){const e=i*2;I.push(e,e+1,e+2,e+1,e+3,e+2)}}const g=new TH.BufferGeometry();g.setAttribute('position',new TH.Float32BufferAttribute(P,3));g.setAttribute('color',new TH.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g};
const body=(R,c,c2)=>{const n=7,P=[],I=[],C=[],a=new TH.Color(c),b=new TH.Color(c2);R.forEach(([z,r,y])=>{for(let j=0;j<n;j++){const q=j/n*PI*2;P.push(sin(q)*r,y+cos(q)*r*.9,z);const e=a.clone().lerp(b,.5-cos(q)*.5);C.push(e.r,e.g,e.b)}});for(let i=0;i<R.length-1;i++)for(let j=0;j<n;j++){const A=i*n+j,B=i*n+(j+1)%n;I.push(A,A+n,B,B,A+n,B+n)}const g=new TH.BufferGeometry();g.setAttribute('position',new TH.Float32BufferAttribute(P,3));g.setAttribute('color',new TH.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g};
const BIRD=(id,c,c2,t,bk)=>H3.def(id,()=>{const root=new TH.Group(),m={root},b=m.b=G(root,0,0,0);add(b,body([[-.34,.03,.02],[-.22,.075,.01],[-.02,.115,0],[.14,.10,.01],[.24,.062,.045],[.31,.078,.065],[.38,.055,.06],[.42,.012,.05]],c,c2),0,null,{noLine:true});add(b,new TH.ConeGeometry(.026,.12,5),bk,[0,.05,.45],{r:[PI/2,0,0],noLine:true});
  const T=m.t=G(b,0,.02,-.30);for(const k of[-1,0,1]){const g=wing(1,.10,.15,.30,c2,t,2);g.rotateY(PI/2+k*.26);add(T,g,0,[0,k?0:.008,0],NL)}m.w=[-1,1].map(k=>{const s=G(b,k*.07,.045,.04);add(s,wing(k,.24,.27,.36,c,c2,3),0,null,NL);const f=G(s,k*.355,0,-.05);add(f,wing(k,.26,.07,.46,c2,t,4),0,null,NL);return[s,f,k]});return m},
 (m,s)=>{const q=s.time*7.5+(s.n||0)*2.1,g=Math.max(0,sin(s.time*.55+(s.n||0)*1.7)),a=(1-g*.92),f=sin(q)*a;m.root.rotation.y=s.dir||0;m.b.position.y=-f*.06;m.b.rotation.set(-.05,0,s.bank||0);for(const[S,E,k]of m.w){S.rotation.z=k*(.16+f*.72);E.rotation.z=k*(-.10+sin(q-1.0)*a*.62-g*.06);E.rotation.y=k*.10}m.t.rotation.x=.08+f*.06},1);
BIRD('bl:bird0',0xf4f6f4,0xc4ccd2,0x4a5058,0xe8a040);BIRD('bl:bird1',0x3a3f4c,0x23262f,0x14161c,0x6a6458);
// 도는 길은 옛 새와 같고, 높이만 세 단으로 나눈다
const FL={mill:[6,240,.32,0],oak:[8,290,.4,1],arch:[7,260,-.3,0],maren:[7,170,.6,1]};
F.ents=(E,m,t,st)=>{const q=FL[m.n];if(!q||m.n==='maren'&&st.maren)return;const[n,R,sp,c]=q;for(let i=0;i<n;i++){const a=t*sp+i*PI*2/n*.62+sin(i*7)*.5,r=R*(.8+.35*sin(i*3.7)),s=Math.sign(sp);E.push({kind:'bl:bird'+c,x:m.x+cos(a)*r,y:m.y+sin(a)*r,dir:Math.atan2(-sin(a)*s,cos(a)*s),bank:-s*.28,time:t+i*.37,n:i,lift:5.2+(i%3)*1.1+sin(t*.5+i*2)*.5,big:320})}};
})();
