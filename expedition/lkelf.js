// 그림자 사수의 새 몸짓과 기본 공격의 새 이펙트. LOOK.on일 때만 쓴다
(()=>{'use strict';const D=H3._.defs['elf:shadow'],P0=D.pose,{lerp,ease,part}=H3.kit,sin=Math.sin,PI=Math.PI;
const aim=(m,y,roll,pull,rel,lean,rec)=>{m.axe.scale.setScalar(1+.3*pull*(1-rel));m.up.rotation.set(lean,y,0);m.head.rotation.set(-.2-lean*.6,-y,0);m.L.s.rotation.set(-1.5-.28*rec,-y,0);m.L.f.rotation.set(0,0,0);m.axe.rotation.set(1.5,0,roll);m.R.s.rotation.set(-1.35,.3-.35*rec,-.5-rel*.9-.5*pull*(1-rel));m.R.f.rotation.set(lerp(-1.9,-.3,rel),0,.4)};
D.pose=(m,s)=>{if(!window.LOOK||!LOOK.on){m.sp=null;return P0(m,s)}
 const q=s.swing||0,p=1-q,h=s.hit||0,run=s.run!=null;P0(m,Object.assign({},s,{swing:0}));m.arrow.visible=q>0&&p<.16;
 if(!(s.spin||s.roll>0)){
 if(s.moving&&!q){m.up.rotation.x+=.16;m.head.rotation.x-=.1;m.tilt.position.y-=.03}
 else if(!q){const b=sin(s.time*1.9);m.up.rotation.y+=.16+.05*b;m.up.rotation.z+=.03*sin(s.time*.95);m.head.rotation.y-=.14;if(!s.moving){m.legs[0].rotation.x=.1;m.legs[1].rotation.x=-.16}}
 if(q>0){const pull=ease(part(p,0,.14)),rel=ease(part(p,.16,.22)),rec=sin(part(p,.16,.62)*PI)*(1-.3*part(p,.3,.6)),back=ease(part(p,.66,1));const A=[m.up,m.head,m.L.s,m.L.f,m.R.s,m.R.f,m.axe].map(j=>[j,j.rotation.x,j.rotation.y,j.rotation.z]);
  if(h===0)aim(m,-.75+.18*rec,-.2,pull,rel,-.16*pull*(1-rel)+.24*rec,rec);
  else if(h===1){aim(m,.55-.2*rec,1.25,pull,rel,.3*pull+.1*rec,rec);m.up.rotation.z=-.12*pull}
  else{aim(m,-.55,.0,pull,rel,-.3*pull*(1-rel)+.42*rec,rec*1.5);if(!run){const sl=ease(part(p,.14,.5));m.tilt.position.z=-.85*sl*(1-back);m.tilt.position.y=.95-.34*pull*(1-back);m.legs[0].rotation.x=-1.0*pull*(1-back);m.legs[1].rotation.x=.75*pull*(1-back)}}
  if(!run&&h<2){m.tilt.position.z=(.14*pull*(1-rel)-.3*rec);m.tilt.position.y-=.1*pull*(1-back);const f=h?1:-1;m.legs[0].rotation.x=f*.6*pull*(1-back);m.legs[1].rotation.x=-f*.6*pull*(1-back)}
  for(const[j,x,y,z]of A)j.rotation.set(lerp(j.rotation.x,x,back),lerp(j.rotation.y,y,back),lerp(j.rotation.z,z,back))}}
 // 망토와 머리카락은 한 박자 늦게 따라온다
 const S=m.sp||(m.sp={t:s.time,c:0,cv:0,z:0,zv:0,d:s.dir}),dt=Math.min(.05,Math.max(0,s.time-S.t));S.t=s.time;const rt=m.root.rotation.y;let dd=Math.atan2(sin(rt-S.d),Math.cos(rt-S.d));S.d=rt;
 const kick=q>0?.55*sin(part(p,.16,.7)*PI)*(h===2?1.5:1):0,tg=(s.moving?.72+.12*sin(s.walk*2):.12+.05*sin(s.time*1.7))+kick,z1=Math.max(-.6,Math.min(.6,-dd*6))+.07*sin(s.time*2.3+1)*(s.moving?1.6:1);
 for(let i=0;i<2;i++){const e=dt/2;S.cv+=((tg-S.c)*95-S.cv*11)*e;S.c+=S.cv*e;S.zv+=((z1-S.z)*80-S.zv*9)*e;S.z+=S.zv*e}
 m.cape.rotation.x=Math.max(0,S.c);m.cape.rotation.z=S.z;m.mane.rotation.x=Math.max(-.05,S.c*.5);m.mane.rotation.z=S.z*.7};
// ── 기본 화살 ── 어두운 깃이 찢기며 날고, 맞은 자리에서 터진다
const X=(window.LKFX={}),rn=(a,b)=>a+Math.random()*(b-a),hi='#d2b0ff',lo='#4d18b0';
const dir=(vx,vy)=>{const M=VFX.M;return M?Math.atan2(M.b*vx+M.d*vy,M.a*vx+M.c*vy):0};
X.arrow=b=>{const sp=Math.hypot(b.vx,b.vy)||1,ux=b.vx/sp,uy=b.vy/sp,r=dir(ux,uy),f=b.fin?1.7:1,n=performance.now()/1000;if(!b.lk){b.lk=1;b.lt=0;X.loose(b.x-ux*8,b.y-uy*8,ux,uy,f)}
 VFX.add({k:'streak',x:b.x-ux*16,y:b.y-uy*16,h:17,w:5.5*f,l:30*f,rot:r,hi:'#f0e4ff',lo:'#7a30e8',i:1.5,a:.8,T:.045,lay:1});
 if(n-b.lt>.016){b.lt=n;VFX.add({k:'smoke',x:b.x-ux*24+rn(-3,3),y:b.y-uy*24+rn(-3,3),h:17,r:9*f,rot:rn(0,6),hi:'#3a2c58',lo:'#0a0614',a:.6,b:[6,0,0,0],T:.34,out:0,lay:1});VFX.add({k:'glow',x:b.x-ux*18+rn(-4,4),y:b.y-uy*18+rn(-4,4),h:17+rn(-4,4),r:3.2*f,hi,lo,i:1.4,T:rn(.18,.4),lay:1})}
 L.push([b.x,b.y,16,'#9a5cff',1.6*f,95])};
X.loose=(x,y,ux,uy,f)=>{VFX.add({k:'flare',x:x+ux*14,y:y+uy*14,h:18,r:30*f,hi,lo,i:.9,T:.1,lay:1});for(const q of[-1,1])VST.h.spark(x+ux*12,y+uy*12,3,hi,lo,120*f,.28,{a0:Math.atan2(uy,ux)+q*.9,as:.35,h:16,up:20,g:150,w:1.5});VFX.add({k:'ring',gd:1,x,y,r:10,hi:'#8a7a9a',lo:'#2a2036',b:[.4,1],i:.25,a:.3,T:.25,f:(q,u)=>{q.r=8+24*f*(1-Math.pow(1-u,3))}});P.push([x,y,16,'#a870ff',2.2*f,110,.12,.12])};
X.hit=(x,y,f=1)=>{VFX.add({k:'flare',x,y,h:14,r:40*f,hi:'#eadcff',lo:'#6a24d8',i:1.1,T:.1,lay:1});VST.h.spark(x,y,8,hi,lo,190*f,.4,{h:14,w:1.8});VFX.add({k:'boom',x,y,h:16,r:24*f,rot:rn(0,6),hi:'#3c3050',lo:'#08050e',b:[.62,.3,1,0],a:.75,i:.9,T:.45,out:0,lay:1});for(let i=0;i<3;i++)VFX.add({k:'smoke',x:x+rn(-8,8),y:y+rn(-6,6),h:14,r:17*f,rot:rn(0,6),hi:'#383044',lo:'#0a070f',a:.55,b:[5,0,0,0],T:rn(.5,.8),out:0,lay:1});P.push([x,y,20,'#a468ff',4*f,130,.18,.18])};
const L=[],P=[];X.P=P;X.feed=dt=>{for(const q of P)q[6]-=dt;for(let i=P.length;i--;)if(P[i][6]<=0)P.splice(i,1);LOOK.fl=[...P.map(q=>[q[0],q[1],q[2],q[3],q[4]*q[6]/q[7],q[5]]),...L].sort((a,b)=>b[4]-a[4]).slice(0,4);L.length=0};
})();
