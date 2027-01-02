// 들판 한가운데의 「떨어진 성문」(2팀). 벽도 지붕도 없이 문만 서 있다. 글은 시나리오팀 story-calamity.js의 ONE.gate
(()=>{'use strict';const H3=window.H3;if(!H3||!H3.ok||!H3.kit)return;const{TH,add,G,S,ball,cyl,torus}=H3.kit,PI=Math.PI,bx=(x,y,z)=>new TH.BoxGeometry(x,y,z),C=[0xa59a92,0xb8ada0,0x8d8490],INK=0x141a2a,WD=0x7a5236,WD2=0x5c3b28,IR=0x343848,MO=0x557a40;
 const rnd=n=>()=>(n=n*16807%2147483647)/2147483647;
 // 마을의 들판 문 옆 「발자국 돌」: 커다란 발이 눌린 납작한 바위. 분필 글씨
 H3.def('cg:stone',()=>{const root=new TH.Group,m={root},e=new TH.IcosahedronGeometry(1.5,1);add(root,e,0x8d8490,[0,.95,0],{s:[1.15,.8,.5],r:[-.28,0,.05]});add(root,ball(.5,12,9),0x5a5262,[-.1,1.0,.62],{s:[1.1,1.1,.3],r:[-.28,0,0]});for(let i=0;i<4;i++)add(root,ball(.17,8,6),0x5a5262,[-.55+i*.3,1.68-Math.abs(i-1.4)*.08,.48],{s:[1,1.1,.4]});for(const[x,y,w]of[[.75,1.25,.5],[.8,1.0,.62],[.72,.75,.4]])add(root,bx(w,.07,.05),0xf4efe2,[x,y,.66-.12*(y-.75)],{r:[-.28,.3,.04],noLine:true});for(const[x,z]of[[-1.5,.3],[1.5,.2],[-.8,.9]])add(root,ball(.3,8,6),0x557a40,[x,.1,z],{s:[1.3,.5,1]});return m},(m,s)=>{m.root.rotation.y=s.dir||0},.92,true);
 H3.def('cg:gate',()=>{const root=new TH.Group,m={root},b=m.b=G(root,0,0,0),r=rnd(77);
  // 기둥 둘: 벽이 뜯겨 나간 쪽은 들쭉날쭉하다
  for(const k of[-1,1])for(let j=0;j<7;j++){const w=1.25+(j<5-(k>0?1:0)?r()*.8:0);add(b,bx(w,.62,1.25+r()*.14),C[r()*3|0],[k*(1.75+w/2),.34+j*.66,0],{r:[0,(r()-.5)*.06,0]})}
  // 둥근 머리
  for(let i=0;i<11;i++){const q=PI*i/10;add(b,bx(.78,.95,1.3),C[i%3],[Math.cos(q)*2.15,4.55+Math.sin(q)*2.0,0],{r:[0,0,q-PI/2]})}add(b,bx(.9,1.2,1.45),C[1],[0,6.7,0]);
  for(const x of[-1.1,-.05,1.1])add(b,bx(.62,.6,1.1),C[2],[x,7.35-Math.abs(x)*.28,0],{r:[0,0,-x*.2]});
  // 문짝: 닫혀 있다. 재앙이 오면 덜컹거린다
  add(b,bx(3.5,4.5,.2),INK,[0,2.3,-.2]);const d=m.d=[-1,1].map(k=>{const o=G(b,k*1.72,0,.1);for(let i=0;i<4;i++)add(o,bx(.4,4.5+(1.2-Math.abs(i-.5)*.0)-(i*-.38),.22),i%2?WD:WD2,[-k*(.22+i*.42),2.35+i*.19,0]);for(const y of[1.1,3.5])add(o,bx(1.6,.22,.3),IR,[-k*.85,y,.06]);add(o,torus(.24,.06,8,14),IR,[-k*1.35,2.3,.28]);return o});
  // 닳은 문지방과 떨어질 때 패인 둘레의 돌
  add(b,bx(4.2,.28,2),C[2],[0,.1,.5]);add(b,cyl(1.25,1.4,.12,18),0x6f6872,[0,.24,.95],{s:[1.1,1,.62]});for(let i=0;i<9;i++){const q=i*.7+.3,R=3.9+r()*.9;add(b,bx(.5+r()*.5,.4+r()*.3,.5+r()*.4),C[i%3],[Math.cos(q)*R,.14,Math.sin(q)*R*.62],{r:[r()*.5,r()*3,r()*.4]})}
  for(const[x,y,z,s]of[[-2.9,3.75,.45,.5],[2.5,4.5,.4,.42],[.5,7.4,.45,.4]])add(b,ball(s,10,7),MO,[x,y,z],{s:[1.5,.45,1]});return m},
  (m,s)=>{const t=s.time||0,k=s.k||0;m.root.rotation.y=s.dir||0;m.b.rotation.z=.035+k*Math.sin(t*31)*.006;const j=k*Math.max(0,Math.sin(t*2.1))*Math.sin(t*26)*.05;m.d[0].rotation.y=-Math.abs(j);m.d[1].rotation.y=Math.abs(j)},.92,true)})();
