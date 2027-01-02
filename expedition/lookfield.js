// 1층 들판의 새 칠(디자인1팀). look.js와 looklite.js 다음에 읽는다
// 끝없이 이어진 땅이라 조각(512×512)마다 한 번만 굽는다. 구운 것은 한 장에 돌려 가며 담는다(N×N칸, 걸어가면 지나온 칸을 새 조각이 차지한다)
// 땅의 길·물·고장은 BIGLAND의 자료에서 바로 읽으므로 그림에서 길을 가려낼 일이 없다
// LOOK.field(g, 구역, 화면 네모, k, t, {C: 바닥 조각들, S: 조각의 길이, crop: [오른쪽 끝, 위쪽 끝]})
(()=>{'use strict';const L=window.LOOK,H3=window.H3;if(!L||!L.x)return;const TH=THREE,{u,M,LIGHT,own,ground,blades,rocksG,geo,GN,sun,E_,C,use,swap,rig,flash,shadeBake,rnd}=L.x,{R,scene,cam,cv,fit,look,U}=H3._;
const src=M.gr.fragmentShader,ci=src.lastIndexOf('float s=getShadowMask();float ao='),FSH=L.x.FSH,V=(...a)=>new TH[a.length===2?'Vector2':a.length===3?'Vector3':'Vector4'](...a);
const sub=(s,a,b)=>{if(s.split(a).length!==2)throw Error('lookfield: '+a);return s.replace(a,()=>b)};
// ── 굽기: 땅의 빛깔과 결, 해의 빛 ──
const B={gm:{value:null},gc:{value:null},gf:{value:null},gs:{value:V(1,1,1,0)},hA:{value:V(1,0,0,0)},hB:{value:V(0,1,0,0)},hS:{value:V(0,0,0,0)},q4:{value:V(0,.44,1,0)},q5:{value:V(1,0,1,0)},tA:{value:V(0,0,0)},tB:{value:V(0,0,0)},bO:{value:V(0,0)},bC:{value:1},uE:{value:V(0,1,0)}};
{const q=Object.fromEntries(['q1','q2','gt','kD'].map(k=>[k,u[k].value.clone()])),z=L.zk,a=L.air_,all=Object.fromEntries(Object.keys(u).filter(k=>u[k].value&&u[k].value.clone&&!u[k].value.isTexture).map(k=>[k,u[k].value.clone()]));use(E_.field);for(const k in q)B[k]={value:u[k].value.clone()};for(const k in all)u[k].value.copy(all[k]);L.air_=a;L.zk=z}// 굽는 값은 평원의 것 하나로(조각마다 달라지지 않게)
for(const[k,c]of[['tA',L.x.TN.grass],['tB',L.x.TN.dirt]]){const t=B[k].value.copy(C(c)),l=t.x*.3+t.y*.59+t.z*.11;t.multiplyScalar(1/l)}
let st=src.slice(0,ci).replace(FSH,'#include <common>\nuniform vec3 uE;\n');
st=sub(st,'void main(){','vec2 mQ(vec2 v){return(v*32.+2.5)/37.;}\nvoid main(){');
st=sub(st,'texture2D(gm,vQ+wb*.014)','texture2D(gm,mQ(vQ+wb*.014))');st=sub(st,'texture2D(gc,vQ+wb*.009)','texture2D(gc,mQ(vQ+wb*.012))');
st=sub(st,'texture2D(gf,vQ);if(full.a<.35)discard;','texture2D(gf,vec2(vQ.x,1.-vQ.y));');
st=sub(st,'smoothstep(-.05,.03,max(full.r,full.b)-full.g)','max(smoothstep(.06,.11,max(full.r,full.b)-full.g),smoothstep(.78,.88,min(full.r,min(full.g,full.b))))');
// 다리, 징검돌, 마을 바닥, 길가의 그림: 바탕과 다른 곳만 원래 그림을 남긴다
st=sub(st,'dt=max(dt,smoothstep(.35,.7,cl.b));','{float mx=max(full.r,max(full.g,full.b)),mn=min(full.r,min(full.g,full.b));dt=full.a*max(smoothstep(.42,.58,cl.a),cl.b*mix(smoothstep(.07,.20,length(full.rgb-m)),smoothstep(.20,.11,mx-mn)*smoothstep(.34,.46,mx)*smoothstep(.86,.78,mx),smoothstep(.1,.5,water)));water*=1.-dt;cl.b=0.;}');
const QV='varying vec2 vU;varying vec3 vW;uniform vec2 bO;uniform float bC;void main(){vU=uv;vW=vec3(bO.x+uv.x*bC,0.,bO.y+uv.y*bC);gl_Position=vec4(uv*2.-1.,0.,1.);}';
const bm=[0,1].map(i=>new TH.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:Object.assign({},u,B),vertexShader:QV,fragmentShader:st+(i?'vec3 vv=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])),hh=normalize(kD+uE);float d_=dot(n,kD)+(N0.r-.5)*.5*q1.z,sm=smoothstep(-q1.x,.35+q1.x,d_);float gl=mix(.1,.3,max(w,hA.z+hS.x))*q2.x,sp=pow(max(dot(n,hh),0.),mix(14.,46.,gl))*gl*q2.x*.55;gl_FragColor=vec4(n.x*.5+.5,n.z*.5+.5,.15+.85*clamp(h0,0.,1.),sm*(1.+min(1.2,sp/max(.03,dot(a,vec3(.34)))))*.5);}':'{vec3 wc=pow(m,vec3(2.2));wc=mix(vec3(dot(wc,vec3(.3,.59,.11))),wc,.74);a=mix(a,wc*.50,smoothstep(.1,.6,water));}gl_FragColor=vec4(sqrt(clamp(a*.5,0.,1.)),clamp(water,0.,1.));}')}));
// ── 매 장면: 등불, 번쩍임, 그림자, 물결만 ──
const F_={fA:{value:null},fB:{value:null},fN:{value:1},fE:{value:V(0,0,1,1)}},gm=new TH.ShaderMaterial({lights:true,uniforms:Object.assign(own(),u,F_),vertexShader:M.gr.vertexShader,fragmentShader:(L.SH4||FSH)+LIGHT+`varying vec2 vU;varying vec3 vW;uniform sampler2D fA,fB;uniform float fN;uniform vec4 fE;void main(){vec2 p=vW.xz,q=fract(p/fN);vec4 A_=texture2D(fA,q),B_=texture2D(fB,q);float water=A_.a,h0=clamp((B_.b-.15)/.85,0.,1.);vec3 a=A_.rgb*A_.rgb*2.,n=vec3(B_.r*2.-1.,0.,B_.g*2.-1.);n.y=sqrt(max(.05,1.-n.x*n.x-n.z*n.z));
 float S=getShadowMask()*stG(vW),K=B_.a*2.,ao=mix(.55,1.,h0);
 if(water>.02){float w1=sin(dot(p,vec2(1.7,1.1))+uT*.7+2.2*sin(p.y*.95+uT*.35)),w2=sin(dot(p,vec2(-1.1,2.))-uT*.6+2.4*sin(p.x*.88-uT*.27)),mk=smoothstep(.40,.62,texture2D(ta,p*.016+uT*.003).b);n=normalize(mix(n,vec3(w1*.10,1.,w2*.10),smoothstep(.2,.6,water)));float cr=smoothstep(.16,.02,abs(w1+w2+.35))*mk*smoothstep(.44,.66,texture2D(tb,p*.045-uT*.006).g);a=a*mix(1.,.86+.10*w1*w2+.14*mk,water)+cr*vec3(.06,.09,.09)*smoothstep(.55,.95,water)*(.35+.65*S);a+=vec3(.15,.17,.15)*smoothstep(.20,.34,water)*smoothstep(.55,.38,water)*(.55+.45*sin(uT*1.1+w1*1.5+w2));K=mix(K,.95,water);ao=mix(ao,1.,water);}
 vec3 o=a*(kS*K*S+mix(kG,kA,n.y*.5+.5)*ao);
 vec3 t=lp.xyz-vW;float r=length(t),f=clamp(1.-r/lp.w,0.,1.);f*=mix(f,1.,.3);o+=a*kL*f*clamp(dot(n,t)/r*.75+.25,0.,1.)*(.5+.5*ao)*(.42+.58*S);
 for(int i=0;i<4;i++){if(fc[i].x+fc[i].y+fc[i].z<=0.)continue;vec3 e=fp[i].xyz-vW;float z=length(e),y=clamp(1.-z/fp[i].w,0.,1.);y*=mix(y,1.,.2);o+=fc[i]*a*y*1.1*clamp(dot(n,e)/z*.7+.3,0.,1.);}
 vec2 od=max(vec2(fE.x,fE.y)-p,max(p-vec2(fE.z,fE.w),0.));o*=mix(1.,.0,smoothstep(0.,13.,length(max(od,0.))));gl_FragColor=vec4(fin(o),1.);}`});
// ── 땅의 자료 ──
const G16=16,sat=v=>v<0?0:v>1?1:v,ss=(a,b,v)=>{v=sat((v-a)/(b-a));return v*v*(3-2*v)};let W_=0,tmp=[0,0,0,0,0,0,0];
const BL=()=>window.BIGLAND,gw=()=>BL().W*2+1,gh=()=>BL().H*2+1;
// 돌바닥(선착장과 섬의 다리): [왼쪽, 오른쪽, 반폭, 빈틈없는 곳의 왼쪽, 오른쪽]
const DK={pier:[-236,74,54,-186,70],arch:[30,178,42,34,128]};
// 땅 좌표 16마다의 한 점: [빛깔 셋, 길, 물, 원래 그림을 남길 곳]
/*FIELDLAG*/let aC=null,aK=null,aF=null;
function at(i,j,o){const F=BL().field(),w=gw(),h=gh(),n=w*h,k=(j<0?0:j>=h?h-1:j)*w+(i<0?0:i>=w?w-1:i);if(aF!==F||aK.length!==n){aF=F;aK=new Uint8Array(n);aC=new Float32Array(n*7)}const c=k*7;if(!aK[k]){at0(i,j,o);for(let e=0;e<7;e++)aC[c+e]=o[e];aK[k]=1}for(let e=0;e<7;e++)o[e]=aC[c+e];return o}
function at0(i,j,o){const B=BL(),F=B.field(),w=gw(),h=gh();i=i<0?0:i>=w?w-1:i;j=j<0?0:j>=h?h-1:j;const k=j*w+i,t=F.tone[k],m=.94+.12*ss(.34,.62,t),D=F.road[k],l=F.lake[k],mud=F.mud[k];
 let r=F.r[k]*m,g=F.g[k]*m,b=F.b[k]*m;const pa=ss(9,-9,D);r+=(F.pr[k]-r)*pa;g+=(F.pg[k]-g)*pa;b+=(F.pb[k]-b)*pa;
 const sh=ss(-30,-12,l);if(sh){r+=(206-96*mud-r)*sh;g+=(184-78*mud-g)*sh;b+=(132-62*mud-b)*sh}
 const wa=ss(-9,9,l);if(wa){const d=ss(4,70,l),R=(120-84*d)*(1-mud)+(104-40*d)*mud,G=(206-70*d)*(1-mud)+(142-44*d)*mud,B2=(204-32*d)*(1-mud)+(104-28*d)*mud;r+=(R-r)*wa;g+=(G-g)*wa;b+=(B2-b)*wa}
 o[0]=r;o[1]=g;o[2]=b;o[3]=Math.max(pa,sh*.85*(1-mud*.3));o[4]=wa;
 let q=0,hd=0;const X=i*G16,Y=j*G16;for(const c of B.cross){if(c.k==='bridge'){const a=Math.abs((X-c.x)*Math.cos(c.a)+(Y-c.y)*Math.sin(c.a)),e=Math.abs(-(X-c.x)*Math.sin(c.a)+(Y-c.y)*Math.cos(c.a));hd=Math.max(hd,Math.min(sat(.5+(c.L+5-a)/32),sat(.5+(c.w+7-e)/32)))}}const v=B.spot.village;if(v){const a=Math.hypot((X-v[0]*32-416)/400,(Y-v[1]*32-322)/306);q=Math.max(q,ss(1,.9,a))}
 for(const m of B.marks())if(m.n){const d=Math.hypot(X-m.x,Y-m.y);q=Math.max(q,ss(112,80,d));const k=DK[m.n];if(k){const x=X-m.x,y=Math.abs(Y-m.y);q=Math.max(q,sat(.5+(x-k[0]+10)/24)*sat(.5+(k[1]+10-x)/24)*sat(.5+(k[2]+8-y)/24));hd=Math.max(hd,Math.min(sat(.5+(x-k[3])/20),sat(.5+(k[4]-x)/20),sat(.5+(k[2]-3-y)/16)))}}q*=1-ss(14,7,Math.abs(D-1))*(1-wa)*(1-hd);o[5]=q;o[6]=hd;for(const c of B.cross)if(c.k==='stone'){const a=Math.abs((X-c.x)*Math.cos(c.a)+(Y-c.y)*Math.sin(c.a)),e=Math.abs(-(X-c.x)*Math.sin(c.a)+(Y-c.y)*Math.cos(c.a));if(a<c.L*2&&e<c.w+26)o[5]=0}return o}
const tex=(d,w,h)=>{const t=new TH.DataTexture(d,w,h,TH.RGBAFormat);t.minFilter=t.magFilter=TH.LinearFilter;t.needsUpdate=true;return t},MA=new Uint8Array(37*37*4),CA=new Uint8Array(37*37*4);let tm=null,tc=null,te=null,rt=null,N=0,PX=0,sl=[],bs=null,bc=null;
const EMPTY=()=>te||(te=tex(new Uint8Array(4),1,1));
// 한 조각은 네 번에 나눠 굽는다(급하면 한꺼번에). 아직 안 보이는 자리이거나 같은 그림 위라 반만 구운 모습이 드러나지 않는다
let job=null;const drop=()=>{if(job&&job.f)job.f.dispose();job=null};
function bake(i,j,c,S,slow){drop();for(let y=0;y<37;y++)for(let x=0;x<37;x++){at(i*(S/G16)+x-2,j*(S/G16)+y-2,tmp);const k=(y*37+x)*4;for(let e=0;e<3;e++)MA[k+e]=Math.min(255,tmp[e]);CA[k]=tmp[3]*255;CA[k+1]=tmp[4]*255;CA[k+2]=tmp[5]*255;MA[k+3]=255;CA[k+3]=tmp[6]*255}
 if(!tm){tm=tex(MA,37,37);tc=tex(CA,37,37)}tm.needsUpdate=tc.needsUpdate=true;let f=null;if(c){f=new TH.CanvasTexture(c.cv);f.minFilter=TH.LinearFilter;f.generateMipmaps=false}
 job={i,j,c:c?1:0,S,f,n:0};if(slow)step(1);else step(4)}
function step(cnt){const{i,j,S,f}=job;B.gm.value=tm;B.gc.value=tc;B.gf.value=f||EMPTY();const cu=H3.at(S,0)[0];B.bO.value.set(i*cu,j*cu);B.bC.value=cu;cam.updateMatrixWorld();B.uE.value.set(0,0,1).transformDirection(cam.matrixWorld);
 if(!bs){bs=new TH.Scene();bc=new TH.Camera();const m=new TH.Mesh(new TH.PlaneGeometry(1,1),bm[0]);m.frustumCulled=false;bs.add(m);bs.m_=m}
 const was=R.getRenderTarget(),e=R.shadowMap.enabled,ac=R.autoClear,a=((i%N)+N)%N,b=((j%N)+N)%N;R.shadowMap.enabled=false;R.autoClear=false;for(;cnt--&&job.n<4;job.n++){const q=job.n>>1,h=job.n&1,T=rt[q],H2=PX>>1;bs.m_.material=bm[q];T.viewport.set(a*PX,b*PX,PX,PX);T.scissor.set(a*PX,b*PX+h*H2,PX,H2);T.scissorTest=true;R.setRenderTarget(T);R.render(bs,bc)}R.setRenderTarget(was);R.shadowMap.enabled=e;R.autoClear=ac;if(job.n>3){sl[b*N+a]=[i,j,job.c];drop()}}
// ── 나를 둘러싼 창: 정지 그림자와 풀의 빛깔 ──
const WT=64;let win=null,wt=null,wc=0;const WA=new Uint8Array(128*128*4);
function window_(px,py,t,hot){const cx=Math.round(px/128)*4-WT/2,cy=Math.round(py/128)*4-WT/2;let n=0;for(const c of H3._.chunks.keys())n++;const far=!win||Math.abs(px/32-win.t[0]-WT/2)>11||Math.abs(py/32-win.t[1]-WT/2)>11,newer=win&&win.ids!==ids()&&t-wc>1.6&&!hot&&!(L.shading&&L.shading());if(!far&&!newer)return;
 if(far){const o=H3.at(cx*32,cy*32),s=H3.at(WT*32,0)[0];win={t:[cx,cy],o,sz:[s,s]};for(let y=0;y<128;y++)for(let x=0;x<128;x++){at(cx*2+x,cy*2+y,tmp);const k=((127-y)*128+x)*4;WA[k]=tmp[0];WA[k+1]=tmp[1];WA[k+2]=tmp[2];WA[k+3]=255}if(!wt)wt=tex(WA,128,128);wt.needsUpdate=true}
 wc=t;win.ids=ids();win.key={};win.slow=!far;const S=new Set(H3._.chunks.values());win.own=o=>S.has(o)}
const ids=()=>[...H3._.chunks.keys()].join();
// ── 풀과 돌 ──
let pk='';const o3=new TH.Object3D();
function plant(v){const B=BL(),F=B.field(),A=H3.at(v.x+v.w/2,v.y+v.h/2),r=Math.hypot(v.w,v.h*1.6)/U*.66,key=(A[0]/2|0)+','+(A[1]/2|0)+','+(r|0)+(H3.ql||0)+L.on;if(key===pk)return;pk=key;const st=1.05,inv=1/H3.at(1,0)[0],W=B.W*32,H=B.H*32,T=B.tile(),at4=geo.attributes.at,gn=L.gn?L.gn():1,vl=B.spot.village;let n=0;
 const ok=(X,Y)=>{const x=X*inv,y=Y*inv;if(x<0||y<0||x>=W||y>=H)return 0;const t=T[(y/32|0)*B.W+(x/32|0)];if(t)return 0;const D=B.sam(F.road,x,y),l=B.sam(F.lake,x,y);if(D<10||l>-26)return 0;if(vl&&Math.hypot((x-vl[0]*32-416)/360,(y-vl[1]*32-322)/270)<1)return 0;return D<46||l>-60?2:1};
 for(let y=Math.floor((A[1]-r)/st);y<(A[1]+r)/st;y++)for(let x=Math.floor((A[0]-r)/st);x<(A[0]+r)/st&&n<GN;x++)for(let q=0;q<2;q++){const a=rnd(x+q*57,y),b=rnd(x,y+91+q*13),X=(x+a)*st,Y=(y+b)*st,big=Math.sin(X*.31+Math.sin(Y*.23)*2)+Math.sin(Y*.37+X*.11),thick=big*.5+.5;if(a*.9+b*.5>.95+thick*.35||n>=GN)continue;const k=ok(X,Y);if(!k||a*.9+b*.5>.35+thick*.65+(k-1)*.6)continue;if(gn<1&&rnd(x+31,y+q*7)>gn)continue;at4.setXYZW(n++,X,Y,(.42+rnd(x+3,y+7+q)*.55+(big>1?.3:0))*[1,1.38,.9][dpT_(X*inv,Y*inv)],a)}
 geo.instanceCount=n;at4.needsUpdate=true;let m=0;for(let y=Math.floor((A[1]-r)/3);y<(A[1]+r)/3;y++)for(let x=Math.floor((A[0]-r)/3);x<(A[0]+r)/3&&m<90;x++){const X=(x+rnd(x,y+5))*3,Y=(y+rnd(x+9,y))*3;if(rnd(x+2,y+2)>.30||!ok(X,Y))continue;const s=.18+rnd(x,y+77)**2*.75;o3.position.set(X,.02,Y);o3.rotation.y=rnd(x,y)*6;o3.scale.set(s,s,s);o3.updateMatrix();rocksG.setMatrixAt(m++,o3.matrix)}rocksG.count=m;rocksG.instanceMatrix.needsUpdate=true}
// ── 고장의 빛: 걸어가면 천천히 넘어간다 ──
const MOOD={13:'field',8:'hill',4:'hill',9:'marsh'};E_.hill=Object.assign({},E_.wood,{dir:E_.field.dir});E_.marsh=Object.assign({},E_.gloom,{sun:['#d8dcae',1.25],sky:['#6c9484',.5],dir:E_.field.dir,grass:.95});for(const k of['field','hill','marsh']){const e=E_[k];E_[k+1]=Object.assign({},e,{sun:['#ffd294',e.sun[1]*1.02],rim:['#ffe2a8',.85],hi:'#fff2dc',gsat:(e.gsat||.68)*1.05});E_[k+2]=Object.assign({},e,{sun:['#e4d2ec',1.5],sky:['#949ac8',.72],gnd:['#4c4658',.30],rim:['#d8d0ff',1.05],lamp:['#ffdcb0',.9,8],sh:'#e2dcff',hi:'#f6f0ff',gsat:.72,gmul:.47,grass:.95})}const dpT_=(x,y)=>window.DEEPLAND&&DEEPLAND.on()?DEEPLAND.tier(x,y):0;let mood=null,cur=null,ai=0,lt=0;const KV=['kS','kA','kG','kR','kL','sh','hi','q2','q3','cb','lp'];
function light(px,py,t){const k=(MOOD[BL().at(px,py)]||'field')+(dpT_(px,py)||'');if(L.zk!=='fld'){L.zk='fld';mood=null}const d=Math.min(.1,Math.max(0,t-lt));lt=t;if(k!==mood){const first=!mood;mood=k;const save=KV.map(n=>u[n].value.clone());use(E_[k]);cur=KV.map(n=>u[n].value.clone());ai=L.air_;if(first){L.ak=1;light.a=ai}else KV.forEach((n,i)=>u[n].value.copy(save[i]));const e=E_.field;u.q1.value.set(e.soft,e.hard,e.br,e.gr);u.kD.value.set(...e.dir).normalize()}
 const f=1-Math.exp(-d*1.6);KV.forEach((n,i)=>{if(n==='lp')u.lp.value.w+=(cur[i].w-u.lp.value.w)*f;else u[n].value.lerp(cur[i],f)});if(light.a!==ai){L.ak=Math.max(0,L.ak-d*1.4);if(!L.ak)light.a=ai}else L.ak=Math.min(1,L.ak+d*1.4);L.air_=light.a}
/*GROUNDHALF*/const GB={on:window.matchMedia&&matchMedia('(pointer:coarse)').matches?1:0,S:[null,null],cut:.6,ft:18,fl:.6,i:1,lx:0,ly:0,dx:0,dy:0,n:0};L.gbSet=v=>{GB.on=v?1:0;GB.S[0]=GB.S[1]=null};L.gb=GB;
// 위 띠(주인공이 선 곳)는 몸의 그림자를 새로 지은 바로 다음 장면에 그려, 그림자가 전보다 늦지 않다
function bands(g,v,kg,X,Y,c){const m=H3.qvm,CW=g.canvas.width,CH=g.canvas.height,K=CW/v.w,hw=v.w/2,hh=v.h/2,cy=hh*2*GB.cut-hh,key=CW+','+CH+','+v.w+','+v.h+','+kg+','+(H3.yaw||0);
 const sx=(x,y)=>m[0]*(x-X)+m[2]*(y-Y),sy=(x,y)=>m[1]*(x-X)+m[3]*(y-Y),px=sx(GB.lx,GB.ly),py=sy(GB.lx,GB.ly),big=Math.hypot(px,py)>60;GB.dx=big?0:-px;GB.dy=big?0:-py;GB.lx=X;GB.ly=Y;
 // 스킬의 번쩍임이 크게 바뀐 장면은 두 띠를 함께 그려, 밝기가 띠마다 갈리지 않게 한다
 let fl=0;for(const c of u.fc.value)fl+=c.x+c.y+c.z;const lit=L.shLast;GB.i=lit===undefined?1-GB.i:lit?0:1;
 for(let b=0;b<2;b++){let q=GB.S[b];const need=[-hw,b?cy:-hh,hw,b?hh:cy+GB.ft];
  if(b!==GB.i&&q&&q.key===key&&Math.abs(q.f-fl)<GB.fl){const x=sx(q.X,q.Y),y=sy(q.X,q.Y);if(q.a[0]+x<=need[0]+.01&&q.a[1]+y<=need[1]+.01&&q.a[2]+x>=need[2]-.01&&q.a[3]+y>=need[3]-.01)continue}
  // 다음 장면에 밀어 쓸 여유: 움직이던 쪽으로만 넉넉히
  const e=(d)=>2+Math.max(0,d)*1.5,a=[need[0]-e(-GB.dx),need[1]-e(-GB.dy),need[2]+e(GB.dx),need[3]+e(GB.dy)],w=Math.max(16,Math.round((a[2]-a[0])*kg)),h=Math.max(16,Math.round((a[3]-a[1])*kg));
  if(!q){q=GB.S[b]={cv:GB['c'+b]||(GB['c'+b]=document.createElement('canvas'))};q.g=q.cv.getContext('2d')}if(q.cv.width<w||q.cv.height<h){q.cv.width=Math.max(q.cv.width,w+24);q.cv.height=Math.max(q.cv.height,h+24)}
  fit(w,h);look.yaw=H3.yaw||0;look(v.w/U,v.h/U,c[0],c[1]);look.yaw=0;cam.left=a[0]/U;cam.right=a[2]/U;cam.top=-a[1]/U;cam.bottom=-a[3]/U;cam.updateProjectionMatrix();R.render(scene,cam);GB.n++;
  const G=q.g;G.globalCompositeOperation='copy';G.drawImage(cv,0,H3._.H()-h,w,h,0,0,w,h);G.globalCompositeOperation='source-over';
  q.key=key;q.f=fl;q.X=X;q.Y=Y;q.a=a;q.w=w;q.h=h;
  // 위 띠의 맨 아랫자락을 옅게 지워 이음매를 감춘다. 밀어 쓸 여유의 끝에서 지우므로, 밀린 뒤에도 아래 띠가 없는 곳은 지워지지 않는다
  if(!b){const f=GB.ft*kg,y1=h,y0=h-f,t=G.createLinearGradient(0,y0,0,y0+f);t.addColorStop(0,'#0000');t.addColorStop(1,'#000');G.globalCompositeOperation='destination-out';G.fillStyle=t;G.fillRect(0,y0,w,y1-y0);G.globalCompositeOperation='source-over'}}
 g.save();g.setTransform(1,0,0,1,0,0);for(const b of[1,0]){const q=GB.S[b],x=sx(q.X,q.Y),y=sy(q.X,q.Y);g.drawImage(q.cv,0,0,q.w,q.h,(q.a[0]+x+hw)*K,(q.a[1]+y+hh)*K,(q.a[2]-q.a[0])*K,(q.a[3]-q.a[1])*K)}g.restore()}
const FGQ=window.matchMedia&&matchMedia('(pointer:coarse)').matches?.82:1;L.field=(g,z,v,k,t,o)=>{if(!L.on||!BL()||!BL().field())return false;if(L.okTex&&!L.okTex())return false;const S=o.S,cu=H3.at(S,0)[0];
 // 보이는 네모에 닿는 조각
 const a=(v.w/2+v.h*.5/(H3.depth||.613))*.7072+24,X=v.x+v.w/2,Y=v.y+v.h/2,i0=Math.floor((X-a)/S),i1=Math.floor((X+a)/S),j0=Math.floor((Y-a)/S),j1=Math.floor((Y+a)/S),n=Math.max(4,Math.ceil((a+150)*2/S)+1),pc=!(H3.ql>0)&&window.matchMedia&&!matchMedia('(pointer:coarse)').matches,px=Math.min(pc?768:H3.ql>2?384:512,Math.floor(R.capabilities.maxTextureSize/n));
 if(!rt||N!==n||PX!==px){if(rt)rt.forEach(q=>q.dispose());N=n;PX=px;rt=[0,1].map(()=>{const q=new TH.WebGLRenderTarget(N*PX,N*PX,{depthBuffer:false,stencilBuffer:false,generateMipmaps:false,minFilter:TH.LinearFilter,magFilter:TH.LinearFilter,wrapS:TH.RepeatWrapping,wrapT:TH.RepeatWrapping});return q});F_.fA.value=rt[0].texture;F_.fB.value=rt[1].texture;sl=[];drop()}F_.fN.value=N*cu;
 light(v.px,v.py,t);if(!L.sz||L.sz.f!==1){L.sz=H3.at(v.GW,v.GH);L.sz.f=1;ground.userData.g=null}
 const c=H3.at(X,Y);look.yaw=H3.yaw||0;look(v.w/U,v.h/U,c[0],c[1]);look.yaw=0;
 // 그림이 아직 없는 조각은 자료만으로 굽고, 그림이 생기면 한 장면에 하나씩 다시 굽는다
 const q=[];let hot=0;for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const s=sl[(((j%N)+N)%N)*N+((i%N)+N)%N],c=o.C.get(i+','+j)||null,here=s&&s[0]===i&&s[1]===j;if(here&&(s[2]||!c))continue;const d=Math.hypot((i+.5)*S-X,(j+.5)*S-Y);if(!here){bake(i,j,c,S);hot=1}else q.push([d,i,j,c])}
 // 급한 것이 없으면 곧 보일 둘레를 하나 미리 굽는다
 if(!hot&&job){step(1);hot=1}if(!hot&&!q.length){const m=a+150;for(let j=Math.floor((Y-m)/S);j<=Math.floor((Y+m)/S);j++)for(let i=Math.floor((X-m)/S);i<=Math.floor((X+m)/S);i++){const s=sl[(((j%N)+N)%N)*N+((i%N)+N)%N],c=o.C.get(i+','+j)||null,here=s&&s[0]===i&&s[1]===j;if(here&&(s[2]||!c))continue;q.push([Math.hypot((i+.5)*S-X,(j+.5)*S-Y)+(c?0:1e4),i,j,c])}}if(!hot&&q.length){q.sort((a,b)=>a[0]-b[0]);bake(q[0][1],q[0][2],q[0][3],S,1);hot=1}
 swap();window_(v.px,v.py,t,hot);shadeBake(win);u.gm.value=wt;u.gs.value.set(1/win.sz[0],1/win.sz[1],1,0);u.q4.value.copy(B.q4.value);u.tA.value.copy(B.tA.value);
 u.uLo.value=H3.ql>1?1:0;u.uT.value=t;if(L.sunFit)L.sunFit(v);rig(v.px,v.py);flash();plant(v);
 const E=o.crop?[H3.at(0,o.crop[1]*32),H3.at(o.crop[0]*32,v.GH)]:[H3.at(0,0),H3.at(v.GW,v.GH)];F_.fE.value.set(E[0][0],E[0][1],E[1][0],E[1][1]);
 const keep=[ground.material,ground.scale.clone(),ground.position.clone()],r=a*1.5/U*1.3;ground.material=gm;ground.scale.set(r*2,r*2,1);ground.position.set(c[0],0,c[1]);
 const vis=scene.children.map(o=>o.visible);for(const o of scene.children)if(!o.isLight)o.visible=false;ground.visible=blades.visible=rocksG.visible=sun.visible=true;if(window.FLIFE)FLIFE.plant(v);
 /*SHWARM*/const kg=FGQ*k*H3.q*(L.gq?L.gq():1),w=Math.max(16,Math.round(v.w*kg)),h=Math.max(16,Math.round(v.h*kg));if(GB.on&&H3.qvm)bands(g,v,kg,X,Y,c);else{GB.S[0]=GB.S[1]=null;fit(w,h);look.yaw=H3.yaw||0;look(v.w/U,v.h/U,c[0],c[1]);look.yaw=0;R.render(scene,cam);g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(cv,0,H3._.H()-h,w,h,0,0,g.canvas.width,g.canvas.height);g.restore()}
 scene.children.forEach((o,i)=>{o.visible=vis[i]});ground.visible=blades.visible=rocksG.visible=false;if(window.FLIFE)FLIFE.hide();ground.material=keep[0];ground.scale.copy(keep[1]);ground.position.copy(keep[2]);return true};
// 어미 두꺼비의 못: 솟는 물과 연잎을 새 칠의 밝기로 누른다. 켜고 끄면 index.html의 lkM이 옛것과 바꾼다
{const d=H3._.defs['fd:pond'],PW=new TH.ShaderMaterial({uniforms:Object.assign({},u),vertexShader:`varying vec3 vW,vN,vC;varying vec2 vO;void main(){mat4 mm=modelMatrix;vC=color;vO=position.xz;vN=normalize(mat3(mm)*normal);vec4 w=mm*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`precision highp float;
`+LIGHT+`varying vec3 vW,vN,vC;varying vec2 vO;void main(){vec2 p=vW.xz;vec3 n=normalize(vN),v=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));float r=length(vO),q=texture2D(ta,p*.055+vec2(uT*.012,-uT*.009)).b,q2_=texture2D(tb,p*.11-vec2(uT*.02,uT*.013)).g,w1=sin(r*26.-uT*2.1+q*7.),w2=sin(dot(p,vec2(1.3,2.1))+uT*.9+q2_*6.);
 n=normalize(n+vec3(w1*vO.x+w2*.35,0.,w1*vO.y-w2*.30)*.16+vec3(q-.5,0.,q2_-.5)*.5);n.y=max(n.y,.2);n=normalize(n);
 vec3 a=mix(vec3(.016,.058,.040),vec3(.062,.135,.042),clamp(vC.g*2.6-.25,0.,1.)*(.55+.9*q));a*=.8+.5*q2_;
 float d=clamp(dot(n,kD)*.7+.3,0.,1.),sp=pow(max(dot(n,normalize(kD+v)),0.),46.)+.35*pow(max(dot(n,normalize(lp.xyz-vW)*.5+v*.5),0.),30.);
 vec3 o=a*(kS*d*1.1+mix(kG,kA,n.y*.5+.5));o+=kS*sp*.55*(.3+q2_)+kS*vec3(.024,.034,.024)*smoothstep(.72,1.,w1*.6+q*.7);o+=mix(a,kA,.25)*pow(1.-clamp(dot(n,v),0.,1.),2.2)*.55;
 o=mix(o,vec3(.34,.38,.24),smoothstep(.95,1.,r+.05*(q-.5))*.55);
 for(int i=0;i<4;i++){vec3 e=fp[i].xyz-vW;float z=length(e),y=clamp(1.-z/fp[i].w,0.,1.);o+=fc[i]*a*y*y*1.6;}
 gl_FragColor=vec4(fin(o),1.);}`,vertexColors:true});if(d){const p0=d.pose,DN=new WeakSet();d.pose=(m,q)=>{if(m.w&&!DN.has(m.w[0].children[0].geometry)){const eye=new Set();m.eye.forEach(o=>o.g.traverse(q=>eye.add(q)));const done=new Set(),dim=(o,k,e)=>o.traverse(q=>{const c=q.geometry&&q.geometry.attributes.color;if(!c||eye.has(q)||done.has(q.geometry))return;done.add(q.geometry);for(let i=0;i<c.count;i++){let r=c.getX(i),g=c.getY(i),b=c.getZ(i);const l=r*.3+g*.59+b*.11;r=l+(r-l)*e;g=l+(g-l)*e;b=l+(b-l)*e;c.setXYZ(i,r*k*.86,g*k,b*k*.96)}c.needsUpdate=true});m.pad.forEach(o=>dim(o.g,.50,.85));m.bub.forEach(g=>dim(g,.55,.8));[m.hi,m.fo,...m.rim].forEach(g=>dim(g,.55,.8));m.w.forEach(g=>{DN.add(g.children[0].geometry);g.children.forEach(c=>{if(c.isMesh){c.userData.k='pond';c.material=PW}})})}return p0(m,q)}}}
// 들판에서 나오면 창을 치운다(다음 구역은 제 그림자를 굽는다)
const g0=L.ground;L.ground=(g,z,v,k,t)=>{if(L.zk==='fld'){L.zk=null;L.key='';L.ak=1;win=null;pk='';L.sz=null;ground.userData.g=null;u.sO.value.set(0,0)}return g0(g,z,v,k,t)};
cv.addEventListener('webglcontextrestored',()=>{sl=[];drop();win=null});
})();
