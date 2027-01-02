// 뿔토끼가 빗나간 뒤 돌아서는 몸짓(개발2팀 2027-01-02). 앞발로 버티며 미끄러지고, 공중에서 몸을 홱 돌려 내린 뒤 뿔을 낮춘다
// 그림만 바꾼다. 돌아서는 시간 .38초와 맞는 때, 자리, 수치는 그대로. 새 그림일 때만, fieldact.js 바로 뒤에. 끄기 FIELDACT.rb=0
(()=>{'use strict';const M=window.MK,F=window.FIELDACT,N='뿔토끼',T=.38;if(!M||!F||!M.reg[N])return;const{PI,sin,ease}=M,c1=v=>v<0?0:v>1?1:v,u=(e,a,b)=>c1((e-a)/(b-a));F.rb=1;
const r=M.reg[N],p0=r.n.pose;r.n.pose=(m,s)=>{p0(m,s);const e=s.turn;if(e===undefined)return;const L=m.legs,k=ease(u(e,0,.10))*(1-u(e,.28,.40)),h=u(e,.28,.74),a=sin(h*PI),d=ease(u(e,.74,.86)),w=sin(s.time*70)*d*.10;
 m.tr.rotation.x=-.62*k-.30*a+.34*d;m.body.position.z=-.10*k;m.body.position.y=-.05*k-.09*d;m.head.rotation.x=.42*k-.25*a+.52*d;m.head.rotation.z=w;m.tr.rotation.z=.42*a*(s.turnS||1);
 L[0].rotation.x=-1.05*k+.95*a-.25*d;L[1].rotation.x=-.85*k+.75*a-.15*d;L[2].rotation.x=-.75*k+1.15*a+.35*d+w*3;L[3].rotation.x=-.60*k+1.30*a+.20*d-w*3;m.tail.rotation.x=.8*k+.5*a};
M.use(M.on);
const o0=F.pose;F.pose=(m,q)=>{q=o0(m,q);if(!q||!F.on||!F.rb||m.src!==N||m.boss)return q;const to=Math.atan2(m.ax||0,m.ay||1);
 const w=m.rbP;m.rbP=m.st;// 친구 화면의 m.ax는 달리는 쪽이 아니라 늘 노리는 사람 쪽이라, 움직인 쪽을 달리는 방향으로 삼는다(QA팀이 창 둘로 찾음)
 if(m.st==='dash'){const X=m.x-m.rbX,Y=m.y-m.rbY;if(w!=='dash')m.rbA=to;else if(X*X+Y*Y>4)m.rbA=Math.atan2(X,Y);m.rbX=m.x;m.rbY=m.y;q.dir=m.dir=m.rbA;return q}
 // 친구 화면의 몬스터에는 m.re와 남은 시간이 없으니, 돌진에서 곧바로 웅크리면 돌아서는 것으로 보고 시계로 잰다
 if(m.st==='wind'&&w==='dash')m.rbT=performance.now()/1000;if(m.st==='wind'&&m.rbT){const e=m.re&&m.t<=T+.01?c1(1-m.t/T):c1((performance.now()/1000-m.rbT)/T);let g=to-m.rbA;g=Math.atan2(sin(g),Math.cos(g));const S=m.rbS=m.rbS||(g<0?-1:1);if(Math.abs(g)<.6&&!m.rbW)return q;if(!m.rbW)m.rbN=1;m.rbW=1;if(g*S<0)g+=S*2*PI;const h=u(e,.28,.74);q.turn=e;q.turnS=S;q.wind=.0001;q.dir=m.dir=m.rbA+g*ease(h);q.lift=(q.lift||0)+1.15*4*h*(1-h);const k=8*(1-ease(u(e,0,.30)));q.x-=sin(m.rbA)*k;q.y-=Math.cos(m.rbA)*k}
 else if(m.st!=='wind')m.rbS=m.rbT=m.rbW=0;return q}})();
