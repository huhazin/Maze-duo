// 몬스터 새 생김새의 도구(디자인3팀). H3, K4, mobdetail 뒤에 읽는다. 이름과 크기, 움직임의 뜻(웅크림 wind, 때림 swing, 돌진 dash)은 그대로다
window.MK=(()=>{'use strict';const H3=window.H3,K=window.K4;if(!H3||!H3.ok||!K)return null;
const{TH,PI,G,S,mat,limb,horn,mix,lock}=K,
// 가볍게: 폰에서 한 점 안팎인 자리까지 잘게 나누지 않는다. C0는 몸에서 면 하나의 크기. 아주 작은 조각(.032 안쪽)에는 테두리를 두르지 않는다. window.MKFINE=1이면 예전처럼 곱게
C0=window.MKFINE?0:window.MKC||.11,LD=()=>C0?M.lod||1:1,nz=(n,r,lo)=>C0&&n?Math.max(lo,Math.min(n,Math.ceil(r*6.283/C0*LD()))):n,ball=(r,w,h)=>K.ball(r,nz(w,r,5),nz(h,r*.62,4)),cyl=(a,b,h,n,...z)=>K.cyl(a,b,h,nz(n,Math.max(a,b),4),...z),cone=(r,h,n,...z)=>K.cone(r,h,nz(n,r,4),...z),torus=(r,t,a)=>C0?new TH.TorusGeometry(r,t,nz(6,t*1.4,3),Math.max(5,Math.min(20,Math.ceil(r*(a||6.283)/C0*1.15*LD()))),a||PI*2):K.torus(r,t,a),
add=(to,g,c,p,o)=>{if(C0&&!(o&&o.noLine)&&g&&g.attributes&&g.attributes.position){if(!g.boundingSphere)g.computeBoundingSphere();const z=o&&o.s,k=z?(Array.isArray(z)?Math.max(...z.map(Math.abs)):z):1;if(g.boundingSphere.radius*k<.032)o=Object.assign({},o,{noLine:true})}return K.add(to,g,c,p,o)},sin=Math.sin,cos=Math.cos,M={old:{}};
const V=(x,y,z)=>new TH.Vector3(x,y,z),CL=c=>new TH.Color(c),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
let sd=7;const rn=M.rn=(a=1,b)=>{sd=sd*16807%2147483647;const q=sd/2147483647;return b===undefined?q*a:a+(b-a)*q};/* 무리로 나오는 몸은 M.lod를 낮춰 마디를 줄인다. 새 몸을 지을 때마다(seed) 1로 돌아간다 */M.seed=n=>{sd=n*7919+13;M.lod=1};
const geo=(P,C,I)=>{const g=new TH.BufferGeometry();g.setAttribute('position',new TH.Float32BufferAttribute(P,3));g.setAttribute('color',new TH.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g};
// 살 붙은 몸: 등뼈를 따라 단면을 잇는다. 점 [x,y,z, 반너비, 반높이]. 등(c)에서 배(b)로 빛깔이 넘어간다. o.lump 울퉁불퉁
M.hull=(pts,o)=>{let n=o.n||12,seg=o.seg||pts.length*3;if(LD()<1){n=Math.max(Math.min(n,4),Math.round(n*LD()));seg=Math.max(Math.min(seg,pts.length-1),Math.round(seg*LD()))}const cu=new TH.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])),false,'catmullrom',.5),w=new TH.CatmullRomCurve3(pts.map(p=>V(p[3],p[4],p[5]||0)),false,'catmullrom',.5),P=[],C=[],I=[],up0=V(...(o.up||[0,1,0])),R=[];
 const top=CL(o.c),bel=CL(o.b===undefined?o.c:o.b),q=new TH.Color();
 if(C0&&!o.fine){let r=0;for(const p of pts)r=Math.max(r,Math.abs(p[3]),Math.abs(p[4]));n=Math.max(Math.min(n,5),nz(n,r,5));const N=o.n||12,Z=seg;seg=Math.max(Math.min(seg,pts.length-1),Math.min(seg,Math.ceil(cu.getLength()/(C0*.9))));
  // 줄무늬처럼 빛깔이 자주 바뀌는 곳은 무늬가 뭉개지지 않을 만큼 남긴다
  if(o.f){const k=sd,q=new TH.Color(),cnt=(m,F)=>{let l=null,d=0,c=0;for(let i=0;i<=m;i++){q.copy(top).lerp(bel,.3);F(i/m);const v=q.r+q.g*1.6+q.b*.7;if(l!==null){const e=v-l;if(Math.abs(e)>.10){if(Math.sign(e)!==d)c++;d=Math.sign(e);l=v}}else l=v}return c};let ct=0,ca=0;for(const a of[0,.9,-2])ct=Math.max(ct,cnt(Z,t=>o.f(q,t,a,cos(a))));for(const t of[.3,.6])ca=Math.max(ca,cnt(N,u=>{const a=u*6.2831;o.f(q,t,a,cos(a))}));sd=k;if(ct>2)seg=Math.max(seg,Math.min(Z,ct*2+1));if(ca>3)n=Math.max(n,Math.min(N,ca*2+1))}}
 for(let i=0;i<=seg;i++){const t=i/seg,p=cu.getPoint(t),T=cu.getTangent(t),s=up0.clone().cross(T).normalize(),u=T.clone().cross(s).normalize(),r=w.getPoint(t);R.push({p,T,s,u,w:Math.max(.004,r.x),h:Math.max(.004,r.y)});
  for(let j=0;j<n;j++){const a=j/n*PI*2,k=1+(o.lump||0)*sin(i*2.3+j*3.1+j*j)*.5,x=sin(a),y=cos(a),e=o.e||1,X=Math.sign(x)*Math.abs(x)**e*r.x*k,Y=Math.sign(y)*Math.abs(y)**e*r.y*k;P.push(p.x+s.x*X+u.x*Y,p.y+s.y*X+u.y*Y,p.z+s.z*X+u.z*Y);
   q.copy(bel).lerp(top,cl((y+(o.bl||.35))*1.3,0,1));if(o.f)o.f(q,t,a,y);C.push(q.r,q.g,q.b)}}
 for(let i=0;i<seg;i++)for(let j=0;j<n;j++){const A=i*n+j,B=i*n+(j+1)%n;I.push(A,A+n,B,B,A+n,B+n)}
 for(const[i,f]of[[0,1],[seg,0]]){const z=P.length/3,r=R[i];P.push(r.p.x,r.p.y,r.p.z);C.push(C[i*n*3],C[i*n*3+1],C[i*n*3+2]);for(let j=0;j<n;j++){const A=i*n+j,B=i*n+(j+1)%n;f?I.push(z,A,B):I.push(z,B,A)}}
 const g=geo(P,C,I);g.at=(t,a,l)=>{const i=cl(t*seg,0,seg),r=R[Math.round(i)],x=sin(a),y=cos(a),L=1+(l||0);return{p:r.p.clone().addScaledVector(r.s,x*r.w*L).addScaledVector(r.u,y*r.h*L),n:r.s.clone().multiplyScalar(x/r.w).addScaledVector(r.u,y/r.h).normalize(),T:r.T.clone()}};return g};
// 털 한 묶음: 납작하고 끝이 뾰족한 잎 모양. 여러 묶음을 한 도형으로 모은다
M.coat=()=>{const P=[],C=[],I=[],N=[],o={n:0};const put=(p,d,nn,L,w,c1,c2,bend)=>{const s=nn.clone().cross(d).normalize(),b=P.length/3,a=CL(c1),e=CL(c2),th=w*.5,B=bend||0;[[0,.75],[.45,1]].forEach(([t,k])=>{const q=p.clone().addScaledVector(d,L*t).addScaledVector(nn,-B*L*t*t);for(const x of[-1,0,1]){const c=a.clone().lerp(e,t*.8);if(x)c.multiplyScalar(.80);P.push(q.x+s.x*x*w*k+nn.x*(x?-.2:1)*th*k,q.y+s.y*x*w*k+nn.y*(x?-.2:1)*th*k,q.z+s.z*x*w*k+nn.z*(x?-.2:1)*th*k);N.push(nn.x+s.x*x*.45,nn.y+s.y*x*.45,nn.z+s.z*x*.45);C.push(c.r,c.g,c.b)}});const q=p.clone().addScaledVector(d,L).addScaledVector(nn,-B*L);P.push(q.x,q.y,q.z);N.push(nn.x+d.x*.3,nn.y+d.y*.3,nn.z+d.z*.3);C.push(e.r,e.g,e.b);
  for(const[x,y,z]of[[0,1,3],[1,4,3],[1,2,4],[2,5,4],[3,4,6],[4,5,6]])I.push(b+x,b+z,b+y);o.n++};
 o.put=(p,d,n,L,w,c1,c2,b)=>put(V(...p),V(...d).normalize(),V(...n).normalize(),L,w,c1,c2,b);
 // 몸 겉을 따라 눕는 털. t0~t1 등뼈 자리, a0~a1 둘레 각도(0이 등)
 o.lay=(h,q)=>{const rows=q.rows||5,n=q.n||6,bk=q.fwd?1:-1;for(let i=0;i<rows;i++)for(let j=0;j<n;j++){const t=lerp(q.t0,q.t1,(i+rn(-.3,.3)*(q.j===undefined?1:q.j))/Math.max(1,rows-1)),a=lerp(q.a0,q.a1,(j+(i%2?.5:0)+rn(-.25,.25))/Math.max(1,n-1)),z=h.at(cl(t,0,1),a,-.06),lf=q.lift===undefined?.35:q.lift,d=z.T.clone().multiplyScalar(bk).addScaledVector(z.n,lf);if(q.down)d.y-=q.down;d.normalize();const nn=z.n.clone().addScaledVector(d,-z.n.dot(d)).normalize(),k=rn(.75,1.25)*(q.k?q.k(t,a):1),c=q.c[Math.floor(rn(q.c.length))];put(z.p,d,nn,q.len*k,q.w*rn(.85,1.15),c,q.e===undefined?mix(c,0xffffff,.12):q.e,q.bend===undefined?.25:q.bend)}return o};
 o.add=(to,x)=>{if(o.n){const g=geo(P,C,I);{const q=new Float32Array(N);for(let i=0;i<q.length;i+=3){const l=Math.hypot(q[i],q[i+1],q[i+2])||1;q[i]/=l;q[i+1]/=l;q[i+2]/=l}g.setAttribute('normal',new TH.BufferAttribute(q,3))}add(to,g,0,null,Object.assign({noLine:true,two:false},x))}};return o};
M.tube=(pts,o)=>M.hull(pts,o);
// 뼈, 발톱, 이빨, 엄니: 끝이 뾰족한 휜 관(가벼움)
M.fang=(to,pts,r,c,c2,n)=>add(to,M.hull(pts.map((p,i)=>{const k=1-i/(pts.length-1);return[...p,r*(.12+.88*k**.7),r*(.12+.88*k**.7)]}),{c:c2===undefined?c:c2,b:c,n:n||6,seg:pts.length*2,f:(q,t)=>{q.copy(CL(c)).lerp(CL(c2===undefined?c:c2),t)}}),0);
// 그늘진 눈구멍과 작은 빛눈
M.eye=(h,x,y,z,r,c,o)=>{o=o||{};for(const k of[-1,1]){add(h,ball(r*1.9,8,6),o.d||0x14100e,[k*x,y,z-r*.7],{s:[1.1,.8,.8],noLine:true});add(h,ball(r,8,6),mat(c,1),[k*(x+r*.12),y-r*.05,z+r*.55],{s:[1.15,.62,.7],r:[0,k*.35,k*(o.t===undefined?.35:o.t)]})}};
// 얼굴 겉에 붙인 눈: h 머리, g 머리뼈(hull), t 앞뒤 자리, a 옆 각도
M.eyeOn=(h,g,t,a,r,c,o)=>{o=o||{};for(const k of[-1,1]){const q=g.at(t,k*a,0),b=g.at(t-.05,k*a*.72,.02),f=g.at(t+(o.bf||.10),k*a*.42,.05),e=g.at(t-.13,k*a*1.12,.03);const put=(s,l,c,x)=>{const p=q.p.clone().addScaledVector(q.n,l);add(h,ball(s,8,6),c,[p.x,p.y,p.z],x)};put(r*1.75,-r*.95,0x100b0a,{noLine:true});put(r,-r*.05,mat(c,1),{s:[1,.8,1]});
  add(h,M.hull([f,b,e].map((z,i)=>[z.p.x,z.p.y,z.p.z,r*[.5,.85,.4][i],r*[.55,.8,.4][i]]),{c:o.b||0x1a1412,n:6,seg:6}),0,null,{noLine:true})}};
M.cloth=(to,o)=>add(to,K.cloth(o),0,o.p||null,{two:true,r:o.r||[0,0,0]});
const base=M.base=y=>{const root=new TH.Group(),tilt=G(root,0,y||0,0),body=G(tilt,0,-(y||0),0);return{root,tilt,body,y0:y||0,o:{}}};
// 네 발 짐승의 움직임. m.g: h 몸통 높이, st 걸음 폭, hop 깡충
M.poseBeast=(m,s)=>{const w=s.walk,mv=s.moving?1:0,t=s.time,p=s.wind||0,q=s.swing||0,o=m.g,st=o.st||.62,L=m.legs;m.root.rotation.y=s.dir;m.tilt.rotation.set(0,0,0);m.tilt.position.set(0,m.y0,0);m.body.position.set(0,-m.y0,0);
 const br=sin(t*2.4);m.tr.position.set(0,o.h+br*.008,0);m.tr.rotation.set(0,0,0);m.head.rotation.set((o.hr||0)+br*.025,sin(t*.7)*.12*(1-mv),0);m.tail.rotation.set((o.tr||0)+sin(t*1.7)*.05,sin(t*2.3)*.22,0);if(m.jaw)m.jaw.rotation.x=(o.jw||0)+.05*br;
 for(const l of L)l.rotation.set(0,0,0);
 if(mv){if(o.hop){const a=Math.abs(sin(w)),c=cos(w)*Math.sign(sin(w));m.tilt.position.y+=a*.30;m.tr.rotation.x=c*.24;L[0].rotation.x=L[1].rotation.x=-.5*a+.2*c;L[2].rotation.x=L[3].rotation.x=.9*a-.35;m.head.rotation.x-=c*.18}
  else{for(const[i,f]of[[0,0],[1,PI],[2,PI*1.15],[3,.15*PI]]){const z=w+f;L[i].rotation.x=-sin(z)*st;L[i].position.y=o.ly+Math.max(0,cos(z))*.055}m.tr.position.y+=Math.abs(cos(w))*.04;m.tr.rotation.set(sin(w*2)*.03,sin(w)*.05,cos(w)*.045);m.head.rotation.x+=sin(w*2+.6)*.06;m.tail.rotation.x+=.18;m.tail.rotation.y+=sin(w)*.16}}
 else if(!o.hop)for(const l of L)l.position.y=o.ly;
 // 웅크려 노린다: 앞이 낮아지고 엉덩이가 올라간다
 if(p){const e=ease(p);m.tr.rotation.x=.3*e;m.tr.position.y-=.10*e;m.body.position.z=-.22*e+sin(t*46)*.01*p;m.head.rotation.x=-.42*e;m.tail.rotation.x=(o.tr||0)+.65*e;L[0].rotation.x=L[1].rotation.x=-.5*e;L[2].rotation.x=L[3].rotation.x=.22*e;if(m.jaw)m.jaw.rotation.x+=.35*e}
 // 덥석 문다
 if(q){const k=1-q,a=sin(Math.min(1,k*1.25)*PI);m.body.position.z=.34*a;m.tr.rotation.x=-.22*a;m.tr.position.y+=.05*a;m.head.rotation.x=(k<.35?-.55:.3)*a;if(m.jaw)m.jaw.rotation.x=(k<.4?.75:.05);L[0].rotation.x=L[1].rotation.x=-.75*a;L[2].rotation.x=L[3].rotation.x=.5*a}
 if(s.dash){const g=sin(t*24),c=cos(t*24);m.tilt.position.y=m.y0+.10+.09*g;m.tr.rotation.x=-.16*c;m.head.rotation.x=.16*c-.08+(o.dh||0);L[0].rotation.x=-.25-.95*c;L[1].rotation.x=-.05-.95*c;L[2].rotation.x=.15+.95*c;L[3].rotation.x=.35+.95*c;m.tail.rotation.x=(o.tr||0)+.5+.2*c;if(m.jaw)m.jaw.rotation.x=.45}
};
// 두 발 몸의 움직임. m.g: hip 엉덩이 높이, up 윗몸 높이, hu 굽은 등, st 걸음 폭, sn 살금거림
M.poseMan=(m,s)=>{const o=m.g,w=s.walk,mv=s.moving?1:0,t=s.time,br=sin(t*2.6),p=s.wind||0,q=s.swing||0,hu=o.hu||0,X=(j,a,b,c)=>j.rotation.set(a,b||0,c||0);m.root.rotation.y=s.dir;X(m.tilt,0);m.tilt.position.set(0,m.y0,0);m.body.position.set(0,-m.y0+Math.abs(cos(w))*.05*mv,0);
 const st=o.st||.7;m.legs.forEach((l,i)=>X(l,(i?-1:1)*sin(w)*st*mv,0,(i?1:-1)*(o.wd||.06)));
 m.up.position.y=o.up+br*.008;X(m.up,hu+.10*mv,sin(w)*.16*mv,cos(w)*.05*mv);X(m.head,-hu*1.1-.16+br*.02,-sin(w)*.12*mv+sin(t*.8)*.18*(1-mv),0);if(m.jaw)X(m.jaw,.06+.04*br);
 X(m.L.s,-hu*.8-.15+sin(w)*.55*mv,0,.30+.03*br);X(m.L.f,-.55);X(m.R.s,-hu*.8-.30-sin(w)*.35*mv,0,-.32-.03*br);X(m.R.f,-.75);X(m.wp,o.wr===undefined?1.15:o.wr,0,.2);if(m.lw)X(m.lw,.6);if(m.cape)X(m.cape,.08+.28*mv+sin(t*3)*.05,0,sin(t*1.9)*.04);if(m.ear)m.ear.forEach((e,i)=>X(e,0,0,(i?-1:1)*(.05*br+.14*mv*sin(w*2))));
 if(o.bow){X(m.L.s,-.95-hu-.5*p,0,.12);X(m.L.f,-.12);X(m.lw,1.05+.5*p+hu,0,0);if(p){const e=ease(p);X(m.up,hu*.5,-.75*e,0);X(m.head,-hu*.4,.7*e,0);X(m.L.s,-1.5-hu*.5,.75*e,.0);X(m.L.f,-.05);X(m.lw,1.5,0,0);X(m.R.s,-1.45,-.1,-.55*e);X(m.R.f,-1.9*e,0,.5)}}
 else if(p){const e=ease(p);X(m.R.s,lerp(-.45,-2.9,e),0,-.4);X(m.R.f,-.9+.3*e);X(m.up,hu-.38*e,-.45*e,sin(t*44)*.015*p);X(m.head,-hu*.6+.2*e,.4*e);X(m.wp,.35,0,.1);X(m.L.s,-.9*e-.2,0,.45);m.body.position.z=-.10*e;if(m.jaw)X(m.jaw,.4*e);if(o.both){X(m.L.s,lerp(-.2,-2.8,e),0,.4);X(m.L.f,-.5)}}
 if(q){const k=1-q,a=ease(Math.min(1,k*2.6)),b=1-ease(cl((k-.6)/.4,0,1));if(o.bow){X(m.up,hu*.5,-.6*b);X(m.L.s,-1.5,.5*b,.0);X(m.lw,1.5);X(m.R.s,-1.1,0,-.9*b);X(m.R.f,-.5)}else{X(m.R.s,lerp(-2.9,-.35,a),0,lerp(-.4,.25,a));X(m.R.f,-.15);X(m.wp,lerp(.6,1.7,a),0,0);X(m.up,hu+.55*a*b,lerp(-.45,.5,a)*b,0);X(m.head,-hu-.4*a*b,-.3*a*b);m.body.position.z=.26*a*b;X(m.legs[0],-.5*a*b);X(m.legs[1],.5*a*b);if(o.both){X(m.L.s,lerp(-2.8,-.35,a),0,.1);X(m.L.f,-.15)}}}
 if(s.dash){X(m.up,hu+.5);X(m.head,-hu-.5)}};
// 바꿔 끼운다. window.MOBOLD나 MK.use(0)이면 옛 모습
// 땅에서 갈라 보이게: 위에서 보이는 면(등, 머리, 어깨)에 몬스터마다 제 빛깔 하나를 얹는다. TUNE[이름]=[빛깔, 세기, 바탕 밝기, 크기]. 결은 그대로 남는다
M.TUNE={};const lum=c=>c.r*.3+c.g*.59+c.b*.11;const tune=(m,q)=>{if(!q||window.MOBFLAT)return m;const[tc,t,g0]=q,T=CL(tc),L=[],col=new TH.Color(),n3=new TH.Matrix3(),n=V(0,0,0),mx=new TH.Matrix4();m.root.updateMatrixWorld(true);let sl=0,sn=0;m.root.traverse(o=>{for(const b of o.userData.bag||[]){if(b.glow)continue;col.set(b.c);const a=b.geo.attributes.color;if(!a&&b.line===false&&lum(col)<.12)continue;if(b.geo.userData.tn)continue;L.push([b,o,a])}});
 for(const[b,o,a]of L){col.set(b.c);const k=b.geo.attributes.position.count;for(let i=0;i<k;i+=5){sl+=a?a.getX(i)*.3+a.getY(i)*.59+a.getZ(i)*.11:lum(col);sn++}}const mean=Math.max(.04,sl/Math.max(1,sn));
 for(const[b,o,a]of L){const N=b.geo.attributes.normal,k=b.geo.attributes.position.count,C=new Float32Array(k*3);col.set(b.c);n3.getNormalMatrix(mx.multiplyMatrices(o.matrixWorld,b.mx));for(let i=0;i<k;i++){let r=a?a.getX(i):col.r,g=a?a.getY(i):col.g,z=a?a.getZ(i):col.b;n.set(N.getX(i),N.getY(i),N.getZ(i)).applyMatrix3(n3).normalize();let u=cl((n.y*.8+n.z*.25+.25)/.95,0,1);u=u*u*(3-2*u)*t;const l=r*.3+g*.59+z*.11,d=cl(.35+.65*l/mean,.30,1.25),s=Math.max(r,g,z)-Math.min(r,g,z);u*=1-cl((s-.35)*1.6,0,.7);const f=(v,w)=>Math.min(1,v*g0*(1-u)+w*d*u);C[i*3]=f(r,T.r);C[i*3+1]=f(g,T.g);C[i*3+2]=f(z,T.b)}b.geo.setAttribute('color',new TH.BufferAttribute(C,3))}return m};
const reg=M.reg={};M.def=(name,build0,pose,scale,sc0)=>{const D=H3._.defs,o=D[name];if(!o)return;const tq=M.TUNE[name],build=(...a)=>{M.lod=1;try{return tune(build0(...a),M.TUNE[name])}finally{M.lod=1}};if(tq&&tq[3]&&!window.MOBFLAT)scale=(scale||o.scale)*tq[3];reg[name]={o,n:{build,pose:(m,s)=>{pose(m,s);if(m.gel){const f=s.flash?'f':s.ice?'i':m.gmat[s.look]?s.look:'g';if(m.gel.userData.q!==f){m.gel.userData.q=f;m.gel.material=m.gmat[f]}}},scale:scale||o.scale}}};
const clear=n=>{const H=H3._,l=H.pool[n];if(l)for(const m of l)H.scene.remove(m.root);delete H.pool[n]};
M.use=v=>{M.on=v;for(const n in reg){const r=reg[n],D=H3._.defs;clear(n);D[n]=Object.assign({},v?r.n:r.o,{tpl:null,used:false});if(H3.defs0)H3.defs0[n]=[D[n].build,D[n].pose,D[n].scale,D[n].fine]}};
Object.assign(M,{TH,PI,add,G,S,mat,ball,cyl,cone,torus,limb,horn,mix,lock,sin,cos,V,CL,cl,lerp,ease,K});return M})();
// 몬스터마다 [위쪽 면의 빛깔, 세기, 바탕 밝기, 크기 곱]. 어두운 땅은 밝게, 밝은 땅(눈밭, 농장, 오크 야영지)은 짙은 몸 그대로 두고 크기만 키운다
if(window.MK)Object.assign(MK.TUNE,{
'슬라임':[0x8af0ff,.5,1.15,1.12],'뿔토끼':[0xf0e2c4,.8,1.15,1.20],'들개':[0xc8602a,.65,1.05,1.18],'늑대':[0xb8c8f0,.75,1.05,1.20],'늙은 곰':[0xa0562c,.6,1.1,1.12],'언덕 도적':[0xe06a40,.7,1.15,1.18],
'고블린':[0xa4e048,.85,1.2,1.20],'고블린 궁수':[0xe4cc48,.8,1.2,1.20],'숲 멧쥐':[0xeee6e8,.7,1.1,1.20],
'서리 늑대':[0xffffff,0,1,1.18],'얼음 정령':[0xffffff,0,1,1.16],'설인':[0xffffff,0,1,1.12],'마녀':[0xb070f0,.8,1.2,1.18],'나무 정령':[0xb0d050,.55,1.15,1.12],'까마귀 떼':[0x4a5aa8,.5,1,1.15],
'타락한 기사':[0xd4e0f4,.85,1.2,1.16],'망령 마법사':[0x50e8c8,.75,1.2,1.18],'갑옷 사냥개':[0xa8c0e8,.75,1.1,1.18],'오크 전사':[0x86b83c,.4,1.05,1.14],'오크 주술사':[0xd0a050,.3,1,1.16],'멧돼지':[0x905838,.3,1,1.16],
'구울':[0x8cd878,.8,1.2,1.18],'망령':[0xe8f4ff,.9,1.25,1.16],'뼈 사냥개':[0xfff4dc,.95,1.25,1.20],'화염 사냥개':[0xff8a28,.45,1,1.18],'용암 임프':[0xff8a20,.65,1.1,1.18],'재의 거인':[0x8a8490,.5,.95,1.10],
'늪 거머리':[0xff8ca0,.8,1.25,1.20],'독두꺼비':[0xd4f040,.85,1.2,1.16],'늪 도마뱀':[0x50f0c0,.8,1.25,1.20],'동굴 거미':[0xa02850,.7,1.15,1.15],'독거미':[0xa050ff,.75,1.25,1.15],'알주머니 지기':[0xf4e0b0,.8,1.2,1.12],
'코볼트 광부':[0xd8581c,.75,1.15,1.20],'동굴 박쥐':[0x7a3a9c,.65,1.15,1.20],'폭탄 코볼트':[0xe02c1c,.75,1.15,1.20],'허수아비':[0xe8c860,.2,1,1.14],'까마귀':[0xffffff,0,1,1.16],'농장 도적':[0xc04838,.4,1,1.16],
'해골 병사':[0xfff6e0,.95,1.25,1.18],'해골 궁수':[0xfff6e0,.9,1.25,1.18],'묘지 구울':[0x88c0c0,.75,1.15,1.12],
'새끼를 품은 어미 두꺼비':[0xa070ff,.65,1.15,1],'코 막힌 화약 두목':[0xf0a048,.55,1.15,1.10],'1층 수호자 강철 골렘':[0x8aa4dc,.55,1.05,1],
'수정 박쥐':[0x2c5ce0,.7,1,1.28],'수정 도마뱀':[0x18b890,.7,1.05,1.20],'수정 등딱지':[0x6a50d8,.7,1,1.16],'굴착 두더지':[0xa04c20,.6,1.05,1.15],'메아리 정령':[0x1898c8,.75,.95,1.28],'수정 어미거미':[0x6a58c0,.35,1,1],
'버섯 병사':[0xffe8c0,.25,1,1.16],'포자 요술사':[0xa050d8,.5,1.1,1.16],'가시 멧돼지':[0xc06028,.45,1,1.16],'덩굴 사냥꾼':[0xe84868,.35,1.05,1.18],'이끼 거인':[0x5a8a40,.35,.95,1.10],'썩은 뿌리 군주':[0x6a4838,.3,1,1],
'어인 전사':[0xe0502c,.45,1.0,1.16],'어인 작살꾼':[0xffc848,.4,1.1,1.18],'등껍질 집게':[0xffd8a0,.15,.95,1.14],'심해 사냥개':[0xe060b8,.45,1.1,1.20],'물거품 사제':[0xffe4ec,.1,1,1.16],'심해의 파수장':[0xf0a850,.25,1,1],
'잿불 병사':[0x2e3550,.45,.95,1.18],'잿불 궁수':[0xe8e4ec,.35,1.05,1.18],'지옥개':[0x4a4050,.35,1,1.18],'화염술사':[0x7a3088,.45,1.05,1.14],'쇳물 거인':[0x343a54,.45,.95,1.16],'잿불 거룡':[0x3a2c44,.3,1,1]});
Object.assign(MK.TUNE,{'모래 도적':[0x2c48b0,.45,1,1.18],'붕대 망자':[0x2e4c50,.30,.85,1.18],'모래 정령':[0x8a3420,.40,.95,1.18],'사막 전갈':[0x4440a0,.45,1,1.20],'붉은 독수리':[0xb02024,.45,1,1.20],'모래 무덤의 왕':[0x3a3c70,.2,1,1]});
Object.assign(MK.TUNE,{'바람 하피':[0x1c6a90,.40,1,1.20],'벼랑 산양':[0x6a2c1c,.35,1,1.18],'번개 정령':[0x3c3c90,.35,1,1.20],'서리 거인':[0x2060a0,.40,1,1.12],'봉우리 설인':[0x3c2c60,.40,1,1.15],'폭풍의 그리핀':[0x2c4080,.25,1,1]});
Object.assign(MK.TUNE,{'왕도 근위병':[0x40465e,.30,1,1.18],'왕도 석궁병':[0x1c6a50,.40,1,1.18],'저주술사':[0x4a2050,.40,1,1.16],'뼈 군마':[0x2c2440,.35,1,1.18],'누더기 거인':[0x3c6a48,.35,1,1.12],'목 없는 기사단장':[0x2c3054,.25,1,1]});
Object.assign(MK.TUNE,{'심연 병사':[0x4a2c9c,.30,.95,1.20],'떠도는 눈':[0xffffff,0,1,1.18],'타락한 성직자':[0x5a1a78,.25,1,1.18],'그림자 암살자':[0x2c3c70,.40,1.1,1.18],'심연 사냥개':[0xc02c5c,.40,1.1,1.18],'심연의 눈':[0x3c2464,.15,1,1]});
Object.assign(MK.TUNE,{'재앙의 용아병':[0x8a1c28,.30,1,1.18],'재앙의 기사':[0x342c44,.35,1,1.12],'재앙의 저격수':[0x3a1c34,.30,1,1.18],'새끼 비룡':[0x7a1850,.35,1,1.18],'재앙의 사도':[0x6a1020,.30,1,1.16],'종말의 군주':[0x2c2238,.20,1,1]});
Object.assign(MK.TUNE,{'달아나는 뿔사슴':[0x6a2438,.35,1,1.18],'짐 먹는 자루':[0x7a2c3c,.30,1,1.12],'네 번째 노크':[0x4a3068,.20,1,1.10],'빛바랜 파수병':[0x2c3c90,.20,1,1.18],'연기 까마귀':[0x342c50,.35,1,1.20],'열세 번째 양':[0xc8c0f0,.15,1,1.12],'천막촌의 목자 바르단':[0x3a3468,.15,1,1]});
Object.assign(MK.TUNE,{'fx:powderRun':[0x0c0a0c,.60,.45,1]});
Object.assign(MK.TUNE,{'가위게':[0x0e6a70,.25,1,1.12],'종이접기 학':[0xd83020,.20,1,1.15],'먹물 고양이':[0x2c2470,.25,1,1.15],'오려 낸 기사':[0x2c40a8,.10,1,1.15],'구겨진 사람':[0x6a2c78,.20,1,1.10],'마지막 필경사 세필':[0x24307c,.10,1,1]});
Object.assign(MK.TUNE,{'달 먹은 해파리':[0xe02848,.15,.74,1.20],'입 다문 조개':[0xe06810,.12,.72,1.02],'닻 끄는 선원':[0xe8a010,.15,.74,1.14],'물수제비 게':[0xe03010,.10,.74,1.18],'모래 뱀장어':[0xf0c800,.10,.76,1.20],'달을 업은 소라게':[0xd03010,.06,.76,1]});
Object.assign(MK.TUNE,{'도망친 목마':[0x2038a8,.12,1,1.14],'십만 번째 케이크':[0xb01448,.10,1,1.02],'풍선 광대':[0x1c1838,.08,1,1.06],'태엽 병정':[0x0c6a4c,.10,1,1.0],'춤추는 빈 옷':[0x6a18a0,.12,1,1.06],'내일을 잠근 여왕':[0x7a1038,.08,1,1]});
Object.assign(MK.TUNE,{'걸어 다니는 문짝':[0x9a3010,.14,.85,1.0],'사슬 사냥개':[0x20305c,.10,.66,1.14],'하얀 나방':[0xffffff,.05,1,1.0],'빛바랜 기사':[0x20305c,.12,.68,1.12],'노크하던 기사':[0x1c2c5c,.14,.60,1]});
Object.assign(MK.TUNE,{'어미 두꺼비 맨살':[0xff5878,.20,.95,1],'calam:fist':[0x3c5488,.14,.62,1],'calam:knuckle':[0x3c5488,.14,.66,1],'calam:seg':[0x3c5488,.14,.62,1]});
