// 「백층 미궁」 소리: 배경음악, 효과음, 보이스를 모두 코드로 합성한다. 녹음이나 남의 음원은 하나도 쓰지 않는다.
// 쓰는 법: SND.p('이름') 효과음, SND.music('곡') 배경음악, SND.talk('인물', 글자 수) 대화 소리. 목록은 SND.list
// 소리는 처음 필요할 때 한 번 만들어 기억해 둔다(OfflineAudioContext). 그래서 전투 중에는 만들어 둔 소리를 틀기만 한다.
(()=>{'use strict';
const AC=window.AudioContext||window.webkitAudioContext,OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
const SR=44100,MR=32000,KEY='baekcheung-sound-v1';
const seed=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=s=>{let h=7;for(const c of s)h=Math.imul(h,31)+c.charCodeAt(0)|0;return h};
const hz=m=>440*Math.pow(2,(m-69)/12),ST={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const midi=n=>{const m=/^([a-g])(#|b)?(\d)$/.exec(n);if(!m)throw Error('음 이름: '+n);return 12*(+m[3]+1)+ST[m[1]]+(m[2]==='#'?1:m[2]?-1:0)};

const pool={},share=(k,f)=>pool[k]||(pool[k]=f());
// ── 작업실: 한 소리를 그리는 데 쓰는 도구 ──
function studio(len,rate,rev,sd,lp){
  const c=new OC(2,Math.ceil(len*rate),rate),r=seed(sd),K={c,r,rate,len};
  K.out=c.createGain();K.dry=c.createGain();K.dry.connect(K.out);K.out.connect(c.destination);
  if(rev){const b=share('ir'+rate+rev,()=>{const n=Math.ceil(rate*rev),b=c.createBuffer(2,n,rate),r=seed(5);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let y=0;for(let i=0;i<n;i++){const k=i/n,a=.75-.6*k;y+=a*((r()*2-1)-y);d[i]=y*Math.pow(1-k,2.6)*Math.min(1,i/(rate*.012))}}return b});
    const v=c.createConvolver();v.buffer=b;K.wet=c.createGain();const q=c.createBiquadFilter();q.type='highpass';q.frequency.value=180;K.wet.connect(q);q.connect(v);v.connect(K.out)}
  if(rate===MR){const f=c.createBiquadFilter();f.type='lowshelf';f.frequency.value=170;f.gain.value=-8;K.out.disconnect();K.out.connect(f);K.end=f;f.connect(c.destination)}
  if(lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;K.end.disconnect();K.end.connect(f);f.connect(c.destination)}
  K.nb=share('nz'+rate,()=>{const n=rate*4,b=c.createBuffer(1,n,rate),d=b.getChannelData(0),r=seed(9);for(let i=0;i<n;i++)d[i]=r()*2-1;return b});
  // 소리가 나가는 길: 좌우 위치와 울림의 양
  K.bus=(pan,wet)=>{const g=c.createGain();let o=g;if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);o=p}o.connect(K.dry);if(K.wet&&wet){const w=c.createGain();w.gain.value=wet;o.connect(w);w.connect(K.wet)}return g};
  // 세기 곡선: 올라가는 시간 a, 버티는 길이 h, 줄어드는 시간 d
  K.env=(t,v,a,h,d)=>{const g=c.createGain(),q=g.gain;q.setValueAtTime(0,Math.max(0,t));q.linearRampToValueAtTime(v,t+a);if(h)q.setValueAtTime(v,t+a+h);q.setTargetAtTime(0,t+a+h,d/4);return g};
  K.sweep=(p,f,t,d)=>{if(!Array.isArray(f)){p.setValueAtTime(f,t);return}p.setValueAtTime(f[0],t);for(let i=1;i<f.length;i++)p.exponentialRampToValueAtTime(f[i],t+d*i/(f.length-1))};
  // o 울림통이 있는 음, n 바람 같은 소음, m 쇠붙이
  K.o=q=>{const t=q.t||0,a=q.a??.003,d=q.d,h=q.h||0,o=c.createOscillator();o.type=q.w||'sine';K.sweep(o.frequency,q.f,t,a+h+d*.8);const e=K.env(t,q.g??.5,a,h,d);let x=o;
    if(q.fm){const m=c.createOscillator(),i=c.createGain();m.frequency.value=(Array.isArray(q.f)?q.f[0]:q.f)*q.fm[0];i.gain.setValueAtTime(q.fm[1]*m.frequency.value,t);i.gain.setTargetAtTime(0,t+a,(q.fm[2]||d)/3);m.connect(i);i.connect(o.frequency);m.start(t);m.stop(t+a+h+d*2)}
    if(q.vib){const m=c.createOscillator(),i=c.createGain();m.frequency.value=q.vib[0];i.gain.value=q.vib[1];m.connect(i);i.connect(o.frequency);m.start(t);m.stop(t+a+h+d*2)}
    if(q.lp){const l=c.createBiquadFilter();l.type='lowpass';l.Q.value=q.q||.7;K.sweep(l.frequency,q.lp,t,a+h+d*.8);x.connect(l);x=l}
    if(q.dr){const s=c.createWaveShaper();s.curve=curve(q.dr);x.connect(s);x=s}
    x.connect(e);e.connect(K.bus(q.p,q.r));o.start(t);o.stop(t+a+h+d*2)};
  K.n=q=>{const t=q.t||0,a=q.a??.002,d=q.d,h=q.h||0,s=c.createBufferSource(),l=c.createBiquadFilter();s.buffer=K.nb;s.loop=true;l.type=q.w||'bandpass';l.Q.value=q.q??1;K.sweep(l.frequency,q.f,t,a+h+d*.8);const e=K.env(t,q.g??.5,a,h,d);s.connect(l);l.connect(e);e.connect(K.bus(q.p,q.r));s.start(t,r()*3);s.stop(t+a+h+d*2)};
  K.m=q=>{(q.k||[1,1.51,2.36,2.93,4.17,5.43]).forEach((x,i)=>{if(q.f*x<rate*.45)K.o({t:q.t,f:q.f*x,d:q.d/(1+i*.35),g:(q.g??.3)/(1+i*.6),a:.001,p:q.p,r:q.r})})};
  return K}
const curve=k=>{const n=257,a=new Float32Array(n);for(let i=0;i<n;i++){const x=i/128-1;a[i]=Math.tanh(x*k)/Math.tanh(k)}return a};
// 목소리: 성대 소리를 입 모양(포먼트) 다섯으로 거른다. 크기 z가 클수록 몸집이 큰 목소리
const VOW={a:[750,1150,2500,3400,4200],e:[530,1800,2500,3400,4200],i:[290,2250,3000,3500,4300],o:[480,850,2450,3300,4100],u:[320,800,2300,3200,4000],y:[590,1000,2450,3300,4100],w:[360,1350,2350,3300,4100]};
function voice(K,q){const c=K.c,t=q.t||0,d=q.d,z=q.z||1,o=c.createOscillator(),sum=c.createGain(),e=c.createGain(),vs=q.v||'a',src=c.createGain();o.type='sawtooth';
  const f=q.f;f.forEach((x,i)=>i?o.frequency.exponentialRampToValueAtTime(x,t+d*i/(f.length-1)):o.frequency.setValueAtTime(x,t));
  // 떨림: 사람 목소리는 완전히 고르지 않다
  const j=c.createBufferSource(),jf=c.createBiquadFilter(),jg=c.createGain();j.buffer=K.nb;j.loop=true;jf.type='lowpass';jf.frequency.value=q.jr||22;jg.gain.value=f[0]*(q.j??.35);j.connect(jf);jf.connect(jg);jg.connect(o.frequency);j.start(t,K.r()*3);j.stop(t+d+.3);
  const tilt=c.createBiquadFilter();tilt.type='lowpass';tilt.frequency.value=q.br||4200;tilt.Q.value=.3;o.connect(tilt);
  let x=tilt;if(q.rough){const am=c.createGain(),m=c.createOscillator(),mg=c.createGain();m.type='triangle';m.frequency.setValueAtTime(q.rough[0],t);m.frequency.linearRampToValueAtTime(q.rough[0]*.7,t+d);mg.gain.value=q.rough[1];am.gain.value=1-q.rough[1]*.5;m.connect(mg);mg.connect(am.gain);x.connect(am);x=am;m.start(t);m.stop(t+d+.3)}
  x.connect(src);
  const b=c.createBufferSource(),bg=c.createGain();b.buffer=K.nb;b.loop=true;bg.gain.value=q.b??.12;b.connect(bg);bg.connect(src);b.start(t,K.r()*3);b.stop(t+d+.3);
  [1,.75,.62,.42,.25].forEach((g,k)=>{const l=c.createBiquadFilter(),a=c.createGain();l.type='bandpass';l.Q.value=[7,10,13,13,13][k]*(q.q||1);const w=vs.split('').map(v=>VOW[v][k]*(1/z));w.forEach((h,i)=>i?l.frequency.linearRampToValueAtTime(h,t+d*i/(w.length-1)*.85):l.frequency.setValueAtTime(h,t));a.gain.value=g*3;src.connect(l);l.connect(a);a.connect(sum)});
  const a=q.a??.025,s=q.s??.45;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(q.g??.6,t+a);e.gain.setValueAtTime(q.g??.6,t+Math.max(a,d*s));e.gain.linearRampToValueAtTime(0,t+d);
  if(q.dr){const w=c.createWaveShaper();w.curve=curve(q.dr);sum.connect(w);w.connect(e)}else sum.connect(e);e.connect(K.bus(q.p,q.r));o.start(t);o.stop(t+d+.3)}

// ── 악기 ── (K, 시각, 주파수, 길이, 세기, {p 좌우, r 울림})
const pluckBuf=(K,f,br,dk)=>{const key=Math.round(f*10)+'/'+br+'/'+dk;K.pk=K.pk||(K.rate===MR?share('pk',()=>({})):{});if(K.pk[key])return K.pk[key];const R=K.rate,N=Math.max(2,Math.round(R/f)),n=Math.ceil(R*Math.min(3.2,dk*(1+110/f))),b=K.c.createBuffer(1,n,R),d=b.getChannelData(0);let y=0;for(let i=0;i<N;i++){y+=br*((K.r()*2-1)-y);d[i]=y}
  let m=0;for(let i=0;i<N;i++)m+=d[i];m/=N;let pk=0;for(let i=0;i<N;i++){d[i]-=m;pk=Math.max(pk,Math.abs(d[i]))}for(let i=0;i<N;i++)d[i]/=pk;const loss=Math.pow(.001,N/R/(dk*(1+110/f)));for(let i=N;i<n;i++)d[i]=loss*.5*(d[i-N]+(i>N?d[i-N-1]:0));for(let i=0;i<400&&i<n;i++)d[n-1-i]*=i/400;
  return K.pk[key]={b,k:f*(N+.5)/R}};
const pluck=(br,dk,body)=>(K,t,f,d,v,o={})=>{const q=pluckBuf(K,f,br,dk),s=K.c.createBufferSource(),e=K.c.createGain();s.buffer=q.b;s.playbackRate.value=q.k;e.gain.setValueAtTime(v,t);e.gain.setTargetAtTime(0,t+d+(o.ring??.9),.22);s.connect(e);let x=e;if(body){const l=K.c.createBiquadFilter();l.type='peaking';l.frequency.value=body;l.gain.value=6;e.connect(l);x=l}x.connect(K.bus(o.p,o.r??.3));s.start(t)};
const saws=(cent,lpk,att,rel,vib)=>(K,t,f,d,v,o={})=>{const c=K.c,l=c.createBiquadFilter(),a=o.a??att,h=Math.max(.01,d-a),e=K.env(t,v/Math.sqrt(cent.length),a,h,rel);l.type='lowpass';l.Q.value=.6;l.frequency.setValueAtTime(Math.min(9000,f*lpk*.6),t);l.frequency.linearRampToValueAtTime(Math.min(9000,f*lpk),t+a+.05);let vg;if(vib){const m=c.createOscillator();vg=c.createGain();m.frequency.value=vib[0]+K.r()*.5;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(vib[1],t+Math.min(d,.6));m.connect(vg);m.start(t);m.stop(t+d+rel*2+.1)}
  for(const x of cent){const w=c.createOscillator();w.type='sawtooth';w.frequency.value=f;w.detune.value=x;if(vg)vg.connect(w.detune);w.connect(l);w.start(t);w.stop(t+d+rel*2+.1)}l.connect(e);e.connect(K.bus(o.p,o.r??.4))};
const tones=(parts,dec)=>(K,t,f,d,v,o={})=>{for(const[x,g,k]of parts)if(f*x<K.rate*.45)K.o({t,f:f*x,a:.002,d:dec*(k||1),g:v*g,p:o.p,r:o.r??.6})};
const I={
 lute:pluck(.55,1.5,220),harp:pluck(.32,2.4),oud:pluck(.8,1.1,300),wood:pluck(.2,.35,500),
 str:saws([-9,0,8],6,.09,.25,[5.2,9]),cello:saws([-5,5],5,.1,.3,[5,14]),pad:saws([-12,-4,5,13],2.6,1.1,1.4),stac:(K,t,f,d,v,o={})=>{K.o({t,w:'sawtooth',f,a:.006,h:.02,d:.16,g:v*1.9,lp:[f*9,f*2],p:o.p,r:o.r??.25});K.o({t,w:'sawtooth',f:f*1.006,a:.006,h:.02,d:.16,g:v*1.3,lp:[f*8,f*2],p:-(o.p||0),r:o.r??.25})},
 brass(K,t,f,d,v,o={}){for(const x of[.997,1.004])K.o({t,w:'sawtooth',f:f*x,a:.04,h:Math.max(.02,d-.1),d:.22,g:v*.6,lp:[f*2.2,f*7,f*4],vib:[5,f*.004],p:o.p,r:o.r??.4})},
 flute(K,t,f,d,v,o={}){K.o({t,w:'triangle',f,a:.06,h:Math.max(.02,d-.12),d:.2,g:v*.8,vib:[5.1,f*.006],p:o.p,r:o.r??.5});K.o({t,f:f*2,a:.08,h:Math.max(.02,d-.14),d:.15,g:v*.16,p:o.p,r:.4});K.n({t,f:f*2,q:5,a:.02,h:Math.max(.02,d-.1),d:.12,g:v*.22,p:o.p,r:.4})},
 choir(K,t,f,d,v,o={}){const c=K.c,e=K.env(t,v,o.a??.35,Math.max(.05,d-(o.a??.35)),.9),s=c.createGain();for(const x of[-14,-5,6,15]){const w=c.createOscillator(),m=c.createOscillator(),g=c.createGain();w.type='sawtooth';w.frequency.value=f;w.detune.value=x;m.frequency.value=4.6+K.r()*1.4;g.gain.value=13;m.connect(g);g.connect(w.detune);w.connect(s);w.start(t);m.start(t);w.stop(t+d+2.2);m.stop(t+d+2.2)}
   [[o.v||620,1,5],[1080,.55,8],[2500,.2,9]].forEach(([h,g,q])=>{const l=c.createBiquadFilter(),a=c.createGain();l.type='bandpass';l.frequency.value=h;l.Q.value=q;a.gain.value=g*1.3;s.connect(l);l.connect(a);a.connect(e)});const lo=c.createBiquadFilter(),lg=c.createGain();lo.type='lowpass';lo.frequency.value=f*1.5;lg.gain.value=.22;s.connect(lo);lo.connect(lg);lg.connect(e);e.connect(K.bus(o.p,o.r??.7))},
 organ(K,t,f,d,v,o={}){[[1,.5],[2,.4],[3,.16],[4,.2],[6,.07],[8,.06]].forEach(([x,g])=>K.o({t,f:f*x*(1+(K.r()-.5)*.002),a:.05,h:Math.max(.05,d-.08),d:.25,g:v*g,p:o.p,r:o.r??.6}))},
 glass:tones([[1,.6],[2.76,.22,.6],[5.4,.09,.35],[8.93,.03,.2]],1.7),mbox:tones([[1,.6],[3.98,.16,.4],[6.8,.05,.2]],1.1),
 toll:tones([[.5,.35,1.3],[1,.45],[1.19,.3,.8],[1.5,.18,.7],[2,.3,.7],[2.51,.12,.5],[3.02,.1,.4],[4.1,.05,.3]],3.2),
 bass(K,t,f,d,v,o={}){K.o({t,w:'triangle',f,a:.012,h:Math.max(.02,d-.06),d:.12,g:v*.6,r:0});K.o({t,w:'sawtooth',f:f*2,a:.012,h:Math.max(.02,d-.06),d:.12,g:v*.3,lp:[f*9,f*4]})},
 taiko(K,t,f,d,v,o={}){K.o({t,f:[f*2.1,f*1.05,f],a:.002,d:.75,g:v*.8,r:.35});K.o({t,f:[f*5.5,f*3.2],w:'triangle',a:.002,d:.2,g:v*.5,r:.3});K.n({t,w:'lowpass',f:[2600,300],d:.12,g:v,r:.3})},
 drum(K,t,f,d,v,o={}){K.o({t,f:[f*1.6,f],a:.002,d:.3,g:v*.8,p:o.p,r:.25});K.n({t,f:[1800,700],q:.8,d:.07,g:v*.35,p:o.p,r:.25})},
 tek(K,t,f,d,v,o={}){K.n({t,f:[3600,2600],q:2.2,d:.07,g:v,p:o.p,r:.3});K.o({t,f:[620,480],d:.06,g:v*.3,p:o.p})},
 shk(K,t,f,d,v,o={}){K.n({t,w:'highpass',f:6500,a:.012,d:.06,g:v,p:o.p,r:.1})},
 snare(K,t,f,d,v,o={}){K.n({t,w:'highpass',f:1500,d:.14,g:v*.55,p:o.p,r:.3});K.o({t,f:[260,170],d:.09,g:v*.6,p:o.p})},
 anvil(K,t,f,d,v,o={}){K.m({t,f:1150,d:.7,g:v*.5,p:o.p,r:.5});K.n({t,w:'highpass',f:4000,d:.03,g:v*.4,p:o.p})},
 cym(K,t,f,d,v,o={}){K.n({t,w:'highpass',f:4200,a:.004,d:1.6,g:v,p:o.p,r:.4})},
 rise(K,t,f,d,v,o={}){K.n({t,f:[600,5200],q:.8,a:d*.95,d:.08,g:v,r:.3})},
};

function knock(K,t,g,gap,n){for(let i=0;i<n;i++){const s=t+i*gap;K.o({t:s,f:[120,58],d:.3,g,r:.9});K.n({t:s,w:'lowpass',f:[900,160],d:.09,g:g*.9,r:.9});K.o({t:s,f:[430,330],w:'triangle',d:.14,g:g*.6,r:.9});K.n({t:s,f:[1300,600],q:1.4,d:.05,g:g*.9,r:.9})}}

// ── 효과음 ── 이름: [길이(초), 크기, 만드는 법, 울림(초)]
const S={},def=(n,len,lv,fn,rev)=>{S[n]={len,lv,fn,rev}};
const whoosh=(K,t,f,d,g,p)=>{K.n({t,f:[f*.5,f*1.6,f*.6],q:1.3,a:d*.35,d:d*.7,g,p});K.n({t,w:'highpass',f:f*3,a:d*.3,d:d*.4,g:g*.18})};
const thud=(K,t,f,g,d)=>{K.o({t,f:[f*2.4,f],a:.002,d:d||.22,g});K.n({t,w:'lowpass',f:[1800,240],d:.07,g:g*.8})};
// 휴대폰 스피커는 200Hz 아래를 거의 못 낸다. 그래서 낮은 소리마다 중간 높이의 짝을 붙인다
const boom=(K,t,f,g,d)=>{K.o({t,f:[f*3,f,f*.7],a:.002,d,g:g*.8,dr:2});K.o({t,f:[f*11,f*5],w:'triangle',a:.002,d:d*.45,g:g*.75,dr:2.5});K.n({t,w:'lowpass',f:[4600,240],a:.003,d:d*.9,g:g*1.7,r:.5})};
const chime=(K,t,ns,gap,g,d)=>ns.split(' ').forEach((n,i)=>{const f=hz(midi(n));K.o({t:t+i*gap,f,d:d||.5,g,r:.5});K.o({t:t+i*gap,f:f*2.76,d:(d||.5)*.4,g:g*.25,r:.5})});
const gritty=(K,t,d,g,f)=>{for(let k=0;k<d*40;k++)K.n({t:t+K.r()*d,f:f*(.5+K.r()),q:2.5,d:.012+K.r()*.03,g:g*(.3+K.r()*.7),p:K.r()-.5})};
// 기본 공격 3연타: 종족마다 다르다
def('sw.barb.0',.4,.5,K=>whoosh(K,0,750,.22,.7));def('sw.barb.1',.45,.52,K=>whoosh(K,0,1000,.27,.7));def('sw.barb.2',.6,.55,K=>{whoosh(K,0,460,.36,.8);whoosh(K,.08,900,.2,.3)});
// 활: 줄이 떠는 음을 빼고, 활대가 탁 멈추는 소리와 화살이 공기를 가르는 소리만 남긴다
const bow=(K,t,g,p,big)=>{K.n({t,f:big?380:470,q:1.8,a:.0008,d:.035,g:g*1.6,p});K.n({t,f:1250,q:1.6,a:.0005,d:.014,g:g*.9,p});K.n({t,w:'highpass',f:2800,a:.0005,d:.006,g:g*.5,p});K.n({t:t+.01,f:[3600,2300],q:.7,a:.008,d:big?.2:.12,g:g*(big?.75:.55),p});if(big)K.n({t:t+.01,f:900,q:.8,a:.012,d:.16,g:g*.5,p})};
for(let h=0;h<3;h++){def('sw.elf.'+h,.45,[.5,.5,.6][h],K=>bow(K,0,.6,0,h===2));
 def('sw.fairy.'+h,.8,.42,K=>{chime(K,0,['e6','g6','b5 e6 b6'][h],.045,.28,.3);K.n({f:[6000,9000],q:3,a:.02,d:.18,g:.16,r:.5})},1);
 def('sw.dwarf.'+h,.6,.55,K=>{whoosh(K,0,[430,520,330][h],[.28,.3,.4][h],.8);K.m({t:.02,f:310,d:.18,g:.06})});
 def('sw.wolf.'+h,.4,.5,K=>{for(let k=0;k<3;k++)K.n({t:k*.022,f:[2600+k*500,1100],q:2.2,a:.01,d:[.11,.11,.17][h],g:.42,p:(k-1)*.4});if(h===2)whoosh(K,0,700,.25,.5)})}
// 맞는 소리
def('hit',.3,.6,K=>{thud(K,0,95,.6,.14);K.n({f:[2600,900],q:.9,d:.05,g:.6})});def('hit.arrow',.3,.55,K=>{K.n({f:[1700,600],q:1,d:.05,g:.7});K.o({f:[260,120],d:.09,g:.4})});def('hit.dust',.5,.45,K=>{K.n({f:[4200,1400],q:1,d:.12,g:.4,r:.4});chime(K,0,'b6 e7',.03,.18,.18)},.7);def('hit.blunt',.4,.65,K=>{thud(K,0,68,.8,.2);K.m({f:420,d:.16,g:.12})});def('hit.claw',.3,.55,K=>{for(let k=0;k<3;k++)K.n({t:k*.018,f:[3400,1300],q:1.6,d:.045,g:.55});thud(K,.01,110,.3,.1)});
def('crit',.6,.75,K=>{thud(K,0,80,.8,.2);K.n({w:'highpass',f:2600,d:.09,g:.5});K.m({t:.004,f:1450,d:.32,g:.2,r:.4})},.6);def('slam',.9,.8,K=>{body(K,0,120,.18,1.6);low(K,0,46,.3,.7);gritty(K,.05,.35,.22,900)},.7);def('slam.dwarf',1.1,.85,K=>{body(K,0,105,.22,1.6);low(K,0,41,.36,.8);K.m({f:235,d:.7,g:.26,r:.5});gritty(K,.05,.4,.2,800)},1);
def('guard',.4,.5,K=>{K.m({f:900,d:.25,g:.28});K.n({w:'highpass',f:3500,d:.03,g:.4})});def('kill',.7,.6,K=>{K.n({f:[1600,250],q:.8,a:.004,d:.28,g:.6});K.o({f:[240,55],d:.26,g:.5,w:'triangle'});K.n({t:.06,f:[700,2600],q:3,a:.1,d:.25,g:.16,r:.5})},.7);
def('hurt',.4,.75,K=>{K.n({f:210,q:1.3,a:.001,d:.12,g:1.6});K.n({w:'lowpass',f:[1600,300],a:.001,d:.12,g:.9});K.o({f:[110,62,62,62],a:.001,d:.18,g:.7,dr:2})});def('block',.6,.6,K=>{K.o({f:[900,420],d:.3,g:.35,fm:[1.4,2,.1]});K.n({f:[2400,900],q:2,d:.16,g:.4})});def('die',2.4,.85,K=>{boom(K,0,45,.6,.7);K.o({f:[220,52],w:'triangle',a:.02,d:1.6,g:.4,r:.6});K.n({t:.2,f:[900,120],q:1,a:.3,d:1.2,g:.3,r:.6})},1.8);def('wake',2.2,.55,K=>{K.n({f:[200,1400],q:1.2,a:.9,d:.4,g:.3,r:.6});chime(K,.9,'c5 g5 f5 e5',.16,.22,.8)},1.8);
def('roll',.4,.45,K=>{K.n({f:[380,1100,420],q:.9,a:.07,d:.2,g:.7});K.n({t:.17,w:'lowpass',f:500,d:.06,g:.5})});def('step',.12,.16,K=>K.n({w:'lowpass',f:[700,250],d:.045,g:.6}));
// ── 맞는 소리(3차) ── 음이 미끄러지면 고무줄 튕기는 소리로 들린다. 그래서 150Hz 위에서는 음높이가 움직이는 소리를 쓰지 않고, 짧은 소음과 부딪힌 물건의 울림으로 만든다
// 방향 여섯: a 묵직하게(살과 가죽), b 단단하게(뼈와 쇠), c 크게 울리게(깊은 울림), d 시원하게 베기(날이 길게 가르는 소리), e 찰지게(짧게 꽉 찼다가 뚝 끊기는 소리), f 섞기(1·2타와 여럿 맞는 기술은 e, 나머지 큰 타격은 c). 게임에서 쓰는 것은 STY에 적힌 하나다
let STY='f';
const DIR={a:{bod:1.3,cut:.5,low:1.1,len:1.15,iron:.35,room:.12},b:{bod:.75,cut:1.35,low:.65,len:.8,iron:1.3,room:.1},c:{bod:1.05,cut:.9,low:1.45,len:1.4,iron:.6,room:.8},d:{bod:.55,cut:1.4,low:.3,len:.8,iron:.8,room:.4},e:{bod:.9,cut:.6,low:.8,len:.6,iron:.1,room:.08}};
const tick=(K,t,g)=>{K.n({t,w:'highpass',f:3000,a:.0004,d:.008,g:g*1.2});K.n({t,f:1500,q:.7,a:.0004,d:.01,g})};
// 몸통: 높이가 움직이지 않는 넓은 울림 셋과 빠르게 어두워지는 소음
const body=(K,t,f,d,g)=>{[[1,1,1],[1.73,.8,.7],[2.9,.6,.45],[4.6,.35,.3]].forEach(([m,v,k])=>K.n({t,f:f*m,q:1.5,a:.0008,d:d*k,g:g*v*2.2}));K.n({t,w:'lowpass',f:[f*14,f*3,f*1.5],a:.0006,d:d*.8,g:g*.9})};
// 무게: 25ms 안에 가라앉아 그대로 머무는 아주 낮은 소리
const low=(K,t,f,d,g)=>K.o({t,f:[f*1.8,f,f,f,f,f],a:.001,d,g:g*.5,dr:2});
// 갈라짐: 몇 ms짜리 조각이 고르지 않게 이어진다
const crack=(K,t,f,d,g,n)=>{for(let k=0;k<n;k++)K.n({t:t+Math.pow(k/n,1.3)*d+K.r()*.004,f:f*(.65+K.r()*.8),q:1.1,a:.0004,d:.007+K.r()*.012,g:g*(1-.6*k/n)*(.6+K.r()*.5)})};
const iron=(K,t,f,d,g)=>K.m({t,f,k:[1,1.47,2.09,2.56,3.71,4.93],d,g:g*.3});
const air=(K,t,f,d,g)=>K.n({t,w:'lowpass',f:[f*12,f*2,f],a:.002,d,g,r:.9});
// 종족의 무기: [몸통 높이, 몸통 길이, 무게 높이, 날이 닿는 소리]
const ARM={
 barb:[165,.085,62,(K,i,D)=>{K.n({f:3300+i*250,q:.7,a:.0006,d:.035,g:.9*D.cut});crack(K,.004,1900,.035,.8*D.cut,4);iron(K,.002,910+i*60,.06,.3*D.iron)}],
 gunner:[250,.05,82,(K,i,D)=>{K.n({f:3100+i*240,q:.8,a:.0004,d:.012,g:1.3*D.cut});K.n({t:.003,f:1150+i*70,q:1.3,a:.0006,d:.026,g:1.5});crack(K,.006,1900,.03,.8*D.cut,4)}],elf:[235,.055,78,(K,i,D)=>{K.n({f:2700+i*260,q:.9,a:.0004,d:.016,g:1*D.cut});K.n({t:.002,f:820+i*50,q:3,a:.0006,d:.03,g:1.6});crack(K,.008,1500,.02,.6*D.cut,3)}],
 fairy:[200,.08,70,(K,i,D)=>{K.n({w:'highpass',f:3600,a:.001,d:.07,g:.6*D.cut});crack(K,0,4200,.06,.9*D.cut,7);K.n({f:1100+i*90,q:.8,a:.001,d:.05,g:.8})}],
 dwarf:[118,.12,50,(K,i,D)=>{K.n({f:1700,q:.8,a:.0006,d:.022,g:.8*D.cut});iron(K,0,640+i*37,.07,.5*D.iron);iron(K,.001,873+i*29,.05,.4*D.iron);crack(K,.006,950,.05,.7,4)}],
 wolf:[185,.07,68,(K,i,D)=>{for(let k=0;k<3;k++)K.n({t:k*.012,f:3300-k*450+i*180,q:.9,a:.0006,d:.022,g:.9*D.cut});crack(K,.012,1300,.05,.8,6)}]};
// 방향마다 다른 한 겹
const LAY={a:(K,t,f,g)=>{K.n({t:t+.003,w:'lowpass',f:620,a:.002,d:.09,g:g*1.5});body(K,t+.028,f*.8,.06,g*.35)},b:(K,t,f,g)=>{crack(K,t,2600,.03,g*1.1,5);K.n({t,f:f*5.5,q:2,a:.0005,d:.028,g:g*1.3})},c:(K,t,f,g)=>{air(K,t+.004,f*1.1,.26,g*.9);body(K,t+.012,f*.7,.13,g*.6)}};
// 베기: 밝은 바람이 길게 갈라지고 젖은 살이 찢어진다. 힘이 실리면 두 번 겹쳐 벤다
const slash=(K,t,f,k,g)=>{K.n({t,f:[4300,2700],q:.8,a:.0008,d:.13*k,g:g*1.5,r:.25});K.n({t:t+.004,f:[2100,1300],q:.8,a:.004,d:.09*k,g:g*1.3});crack(K,t+.006,3100,.08*k,g*1.1,Math.round(9*k));K.n({t,f:f*2.6,q:.9,a:.0005,d:.045,g:g*2.2});K.m({t:t+.002,f:3350,k:[1,1.37,1.83],d:.16*k,g:g*.09,r:.3})};
// 찰지게: 손바닥처럼 여러 겹이 거의 함께 닿고, 꽉 찬 소리가 버티다가 뚝 끊긴다
const slap=(K,t,f,k,g)=>{[0,.006,.013].forEach((x,i)=>K.n({t:t+x,f:1500-i*180,q:.9,a:.0004,d:.009,g:g*(2-i*.4)}));K.n({t,f:f*4.2,q:.7,a:.0006,h:.034*k,d:.022,g:g*1.9});K.n({t,w:'lowpass',f:f*2.6,a:.0008,h:.04*k,d:.025,g:g*1.6});K.n({t,w:'highpass',f:2600,a:.0004,h:.012*k,d:.014,g:g*.55})};
const strike=(K,o)=>{const D=DIR[STY],k=o.k||1;
 if(STY==='d'){slash(K,0,o.f,.8+k*.35,1);if(k>1)slash(K,.05,o.f*.85,.6+k*.4,.85);low(K,.001,o.l*1.2,.08,.6*k);return}
 if(STY==='e'){slap(K,0,o.f,.55+k*.75,1);low(K,0,o.l*1.1,.05+.07*k,.75);return}
 tick(K,0,.8*D.cut);body(K,.001,o.f,o.d*D.len*k,D.bod);low(K,.001,o.l,(.1+.1*k)*D.len,D.low*(k>1?1:.75));LAY[STY](K,.001,o.f,k>1?1:.6);if(D.room>.5)K.n({t:.003,w:'lowpass',f:[2600,380],a:.001,d:.09*k,g:.8,r:D.room})};
for(const q in ARM){const[f,d,l,edge]=ARM[q];for(let i=0;i<3;i++)def('h.'+q+'.'+i,.6,.82,K=>{strike(K,{f:f*(1+i*.07),d,l});edge(K,i,DIR[STY])},.45);
 // 3타: 한 번 더 낮고 길게, 닿은 뒤 바닥까지 울린다
 def('h.'+q+'.fin',1.2,1,K=>{const D=DIR[STY];strike(K,{f:f*.72,d:d*1.6,l:l*.82,k:1.8});edge(K,0,D);crack(K,.03,900,.13*D.len,.7,8);K.n({t:.004,w:'lowpass',f:[3600,300],a:.001,d:.16*D.len,g:.9,r:D.room});if(q==='dwarf')iron(K,0,236,.3,.9*D.iron)},.7)}
// 치명타: 맞는 소리 위에 얹는 뼈가 부러지는 소리와 짧은 쇳소리
def('h.crit',1,.95,K=>{const D=DIR[STY];if(STY==='d'){slash(K,0,190,1.5,.9);slash(K,.035,150,1.8,.8)}if(STY==='e')slap(K,0,200,2.2,1.5);tick(K,0,1.3);crack(K,.001,2300,.07,1.5,9);K.n({t:.001,f:1250,q:.8,a:.0005,d:.03,g:2.2});K.n({w:'highpass',f:4800,a:.0006,d:.06,g:.7});iron(K,.002,2140,.11,.15+.45*D.iron);body(K,.002,130,.12*D.len,.9);low(K,.002,52,.24*D.len,D.low)},.6);
def('h.heavy',1.2,1,K=>{const D=DIR[STY];strike(K,{f:120,d:.15,l:47,k:2});crack(K,.004,1300,.14,1,9);K.n({t:.003,w:'lowpass',f:[4200,260],a:.001,d:.2*D.len,g:.9,r:D.room})},.7);
for(let i=0;i<3;i++)def('h.multi.'+i,.35,.8,K=>{const D=DIR[STY];if(STY==='d')slash(K,0,230+i*25,.45,1);if(STY==='e')slap(K,0,230+i*30,.6,1.2);tick(K,0,.8*D.cut);body(K,0,205+i*22,.05,D.bod);K.n({f:2300+i*300,q:.9,a:.0005,d:.02,g:.8*D.cut});crack(K,.003,1500,.025,.7,4);low(K,0,72,.08,.4*D.low)});
// 기술의 성질: 맞는 순간에 짧게 덧입힌다
def('n.fire',.5,.5,K=>{K.n({w:'lowpass',f:[3800,500],a:.004,d:.24,g:.9});gritty(K,.01,.2,.5,3000)});def('n.frost',.6,.42,K=>{for(let k=0;k<6;k++)K.o({t:k*.014,f:2600+K.r()*3200,a:.001,d:.13,g:.3,r:.3})},.5);def('n.poison',.4,.42,K=>{K.n({w:'highpass',f:2600,a:.004,d:.16,g:.4});for(let k=0;k<6;k++)K.n({t:k*.024+K.r()*.01,f:500+K.r()*900,q:2.5,a:.002,d:.022,g:.9})});def('n.blood',.4,.48,K=>{K.n({f:[1500,380],q:2,a:.002,d:.14,g:1});K.n({t:.03,f:[900,300],q:3,d:.1,g:.7})});def('n.might',.5,.45,K=>{K.m({f:520,k:[1,1.5,2.02],d:.24,g:.5})});
def('kill',1,.95,K=>{const D=DIR[STY];strike(K,{f:128,d:.13,l:50,k:1.6});crack(K,.006,1500,.16,1.1,11);K.n({t:.05,w:'lowpass',f:[1800,240],a:.01,d:.2*D.len,g:.8,r:.4});body(K,.13,95,.08,.45)},.6);
def('kill.big',1.7,1,K=>{const D=DIR[STY];strike(K,{f:98,d:.2,l:42,k:2.4});crack(K,.006,1200,.3,1.2,18);K.n({t:.01,w:'lowpass',f:[3800,200],a:.002,d:.45*D.len,g:1,r:.5});body(K,.2,80,.14,.6);gritty(K,.08,.5,.35,900)},.9);
// ── 시작 장면 ── 등불이 사그라들고, 바닥이 꺼지고, 열 층을 거꾸로 떨어진다. 떨어지는 동안 층마다 한 음씩 내는데, 마을 가락의 첫 열 음을 끝에서부터 거꾸로 짚은 것이다
def('op.0',3.4,.42,K=>{for(let k=0;k<11;k++)K.n({t:k*.24+K.r()*.06,w:'lowpass',f:[520-k*26,170],a:.02,d:.1+K.r()*.09,g:.75*(1-k/13),r:.2});[['c5',.15],['g5',.75],['f5',1.5],['d#5',2.45]].forEach(([n,t],i)=>I.mbox(K,t,hz(midi(n))*(1-i*.004),1,.3-i*.055,{r:.9}))},1.6);
for(let i=0;i<3;i++)def('op.pen.'+i,.22,.26,K=>{K.n({f:3100+i*500,q:1.4,a:.018,d:.05,g:.7});crack(K,.01,4200,.05,.5,4)});
def('op.1',2.4,.95,K=>{crack(K,.42,1700,.5,.8,14);K.n({t:.4,w:'lowpass',f:260,a:.25,d:.2,g:.6});body(K,.9,92,.22,1.2);low(K,.9,44,.4,1);crack(K,.9,1100,.35,1.1,14);gritty(K,.95,.8,.5,900);K.n({t:1,f:[340,900],q:.8,a:.7,d:.3,g:.55,r:.3})},.9);
def('op.fall',9,.5,K=>{K.n({f:[320,700,1150],q:.7,a:3,h:5,d:.6,g:.7,p:-.35});K.n({f:[620,1400,2300],q:.9,a:3.6,h:4.4,d:.6,g:.35,p:.4});K.n({w:'lowpass',f:170,a:1,h:7,d:.6,g:.9});for(let k=0;k<44;k++)K.n({t:k*.19+K.r()*.1,f:500+K.r()*500,q:1,a:.05,d:.07,g:.16+K.r()*.16,p:K.r()*1.4-.7})});
const PASS=[ // 10층부터 1층까지: 지나치는 층의 소리
 K=>{K.n({t:.1,w:'lowpass',f:[1800,300],a:.02,d:.3,g:.7,r:.4});I.toll(K,.1,65,1,.3,{r:.6})},K=>{K.n({f:[2600,900],q:3,a:.24,d:.05,g:.5,r:.5});I.glass(K,.12,hz(75),1,.1,{r:.8})},K=>{for(let k=0;k<4;k++)K.n({t:.04+k*.09,w:'lowpass',f:480,a:.002,d:.05,g:.8,p:k%2?.4:-.4,r:.5})},K=>I.harp(K,.1,hz(84),.4,.2,{r:.7}),K=>K.n({w:'highpass',f:3400,a:.14,d:.2,g:.5}),
 K=>{I.anvil(K,.12,200,.3,.35,{r:.5});gritty(K,.08,.25,.3,2600)},K=>{K.n({w:'lowpass',f:[500,1500,400],a:.12,d:.28,g:.9,r:.5})},K=>{I.wood(K,.08,hz(55),.2,.5,{r:.4});I.wood(K,.2,hz(61),.2,.4,{r:.4})},K=>{for(const[t,n]of[[.06,88],[.1,95],[.15,91]])I.glass(K,t,hz(n),.5,.12,{r:.8})},K=>{I.lute(K,.1,hz(60),.4,.3,{r:.3});K.n({t:.1,f:1400,q:.7,a:.1,d:.2,g:.3})}];
'f5 g#4 g4 g#4 c5 d5 d#5 f5 g5 c5'.split(' ').forEach((n,i)=>def('op.w'+i,1.5,.5,K=>{K.n({f:[700,1700,500],q:.8,a:.13,d:.22,g:.55,p:i%2?.5:-.5});PASS[i](K);const f=hz(midi(n));I.mbox(K,.12,f,.8,.42,{r:.6});I.cello(K,.08,f/4,.25,.12,{r:.4,a:.05})},1));
def('op.3',1.9,1,K=>{tick(K,0,1);body(K,0,88,.24,1.4);low(K,0,41,.5,1.1);crack(K,.004,1300,.2,1.1,16);K.n({w:'lowpass',f:[3600,200],a:.001,d:.4,g:1});crack(K,1.2,3000,.2,.06,4)});
def('op.4',3.4,.5,K=>{K.n({t:.1,w:'lowpass',f:[260,1300,420],a:.35,d:.5,g:.8,r:.2});K.n({t:.55,f:[900,1900],q:1.3,a:.4,d:.12,g:.28});for(let k=0;k<40;k++)K.n({t:.35+K.r()*2.7,f:1800+K.r()*3600,q:2.5,a:.0006,d:.008+K.r()*.02,g:.15+K.r()*.5,p:K.r()*1.2-.6});K.n({t:.5,w:'lowpass',f:240,a:.4,h:1.6,d:.5,g:.5})},.6);
def('op.5',1.6,.3,K=>{for(const t of[.35,.62,.86]){K.n({t,f:1500,q:1.6,a:.0008,d:.018,g:.9});K.n({t,w:'lowpass',f:500,a:.001,d:.03,g:.6})}});
// 종족 기본 기술 셋
def('sk.barb.0',.95,.65,K=>{for(let k=0;k<4;k++)whoosh(K,k*.15,620+k*70,.2,.6)});def('sk.barb.1',1.1,.85,K=>{whoosh(K,0,420,.14,.4);boom(K,.1,44,.9,.5);gritty(K,.14,.5,.26,700)},.9);def('sk.barb.2',1.5,.7,K=>{K.o({f:[60,120],w:'sawtooth',a:.4,d:.5,g:.3,lp:[200,900],dr:3});for(const t of[0,.28])K.o({t,f:[90,50],d:.2,g:.6});K.n({f:[300,2400],q:.8,a:.45,d:.4,g:.35,r:.4})},.8);
def('sk.elf.0',.8,.6,K=>{for(let k=0;k<5;k++)bow(K,k*.02,.45,(k-2)*.35,k===4)},.5);def('sk.elf.1',2.4,.5,K=>{bow(K,0,.7,0,true);for(let k=0;k<30;k++){const t=.2+K.r()*1.8,p=K.r()*1.4-.7;K.n({t,f:[6000,2200],q:2,a:.03,d:.07,g:.2,p});K.n({t:t+.07,f:1000,q:1,d:.025,g:.3,p})}},.5);def('sk.elf.2',1.6,.5,K=>{K.n({f:[400,1800,900],q:2,a:.4,d:.8,g:.6,r:.4,p:-.3});K.n({f:[700,2600,1200],q:3,a:.5,d:.7,g:.3,r:.4,p:.4});chime(K,.1,'d6 a6 d7',.09,.1,.5)},1.2);
def('sk.fairy.0',1.2,.45,K=>{for(let k=0;k<4;k++)chime(K,k*.07,['e6 b6','g6 d7','a6 e7','b6 g7'][k],.03,.18,.35)},1.2);def('sk.fairy.1',2,.45,K=>{chime(K,0,'c6 e6 g6 c7 e7',.11,.18,1);I.choir(K,0,262,1,.12,{});I.choir(K,0,392,1,.09,{})},1.6);def('sk.fairy.2',2.4,.8,K=>{K.o({f:[2600,500],a:.1,h:.5,d:.2,g:.14,vib:[13,60],r:.4});K.n({f:[5000,900],q:2,a:.7,d:.12,g:.3});boom(K,.85,46,.8,.6);chime(K,.86,'e6 b6 e7 g7 b7',.045,.2,.9)},1.6);
def('sk.dwarf.0',1.2,.6,K=>{for(let k=0;k<7;k++)whoosh(K,k*.12,560-Math.abs(k-3)*60,.13,.5);K.m({f:520,d:.2,g:.12})});def('sk.dwarf.1',1.4,.85,K=>{for(let k=0;k<5;k++){boom(K,.08+k*.075,60-k*3,.35,.25);gritty(K,.1+k*.075,.2,.2,900)}},.8);def('sk.dwarf.2',1.4,.6,K=>{for(const[t,f]of[[0,620],[.16,760],[.32,930]]){K.m({t,f,d:.18,g:.2});K.n({t,w:'highpass',f:3000,d:.02,g:.4})}K.o({t:.45,f:[220,880],a:.25,d:.4,g:.25,fm:[2,1.5,.6],r:.4})},.9);
def('sk.wolf.0',.8,.7,K=>{whoosh(K,0,900,.28,.6);thud(K,.33,75,.7,.2);for(let k=0;k<3;k++)K.n({t:.33+k*.02,f:[3200,1200],q:2,d:.06,g:.45})});def('sk.wolf.1',.8,.6,K=>{for(let k=0;k<6;k++)for(let j=0;j<2;j++)K.n({t:k*.09+j*.02,f:[3300+K.r()*900,1200],q:2.2,a:.006,d:.075,g:.42,p:k%2?.4:-.4})});def('sk.wolf.2',2.4,.75,K=>{voice(K,{f:[190,430,460,440,300],d:1.6,v:'uoou',z:.95,g:.5,b:.08,j:.1,a:.12,s:.6,r:.7});voice(K,{t:.05,f:[150,340,365,350,230],d:1.6,v:'uoou',z:.9,g:.25,b:.08,a:.2,s:.6,r:.7,p:.4})},2);
def('shot',.3,.55,K=>{K.n({f:2100,q:1.2,a:.0006,d:.035,g:.8});K.n({f:620,q:1.5,a:.001,d:.05,g:.9});K.m({f:1480,d:.05,g:.1})});
// 혼석 기술: 성질이 같은 것끼리 한 소리를 나눠 쓴다
def('e.fire',1.2,.7,K=>{K.n({w:'lowpass',f:[500,2600,500],a:.08,d:.7,g:.8,r:.3});gritty(K,.05,.6,.3,2600);boom(K,0,60,.35,.3)},.7);def('e.ice',1.2,.55,K=>{K.n({f:[7000,2600],q:1.2,a:.01,d:.35,g:.4});for(let k=0;k<9;k++)K.o({t:k*.028+K.r()*.02,f:1900+K.r()*3600,d:.18,g:.13,p:K.r()-.5,r:.6})},1.2);def('e.poison',1,.6,K=>{for(let k=0;k<8;k++){const f=150+K.r()*260;K.o({t:k*.07,f:[f,f*2],a:.01,d:.08,g:.35})}K.n({f:[900,350],q:2,a:.05,d:.5,g:.35})});def('e.thunder',1.6,.8,K=>{K.n({w:'highpass',f:1800,d:.05,g:.9});for(let k=0;k<5;k++)K.n({t:.02+k*.045+K.r()*.02,f:2500+K.r()*2500,q:.7,d:.03,g:.55});boom(K,.05,40,.6,.8)},1.2);
def('e.stone',1.2,.8,K=>{boom(K,0,42,.8,.5);gritty(K,.03,.6,.34,650)},.8);def('e.blood',1.1,.6,K=>{K.o({f:[180,70],a:.05,d:.5,g:.5,w:'triangle',vib:[9,12]});K.n({f:[1400,260],q:2.4,a:.18,d:.35,g:.5});K.o({t:.25,f:[330,520],a:.1,d:.3,g:.16,r:.4})},.7);def('e.holy',1.6,.5,K=>{I.choir(K,0,392,.7,.16,{a:.08});I.choir(K,0,587,.7,.12,{a:.08});chime(K,0,'g5 d6 g6',.06,.16,.8)},1.6);def('e.dark',1.5,.65,K=>{K.o({f:[160,48],w:'sawtooth',a:.08,d:.8,g:.3,lp:[1200,160],r:.4});K.n({f:[300,1800],q:4,a:.5,d:.12,g:.4,r:.6})},1.2);def('e.wind',1,.55,K=>{K.n({f:[500,2400,700],q:1.6,a:.12,d:.5,g:.8})},.5);def('e.water',1.3,.65,K=>{K.n({w:'lowpass',f:[400,2800,500],a:.14,d:.6,g:.8,r:.4});for(let k=0;k<6;k++){const f=350+K.r()*500;K.o({t:.2+k*.06,f:[f,f*1.7],d:.07,g:.14,r:.5})}},.9);
def('e.blade',.7,.5,K=>{for(let k=0;k<5;k++)K.n({t:k*.02,f:[6500,2800],q:3,a:.01,d:.12,g:.3,p:(k-2)*.3});K.m({f:2100,d:.2,g:.08})});def('e.bomb',1.3,.85,K=>{boom(K,0,46,.95,.6);gritty(K,.05,.5,.24,1500)},.9);def('e.web',.9,.5,K=>{for(let k=0;k<6;k++)K.n({t:k*.03,f:[900+k*300,2400],q:5,a:.02,d:.08,g:.4});K.n({t:.2,f:500,q:1,d:.12,g:.4})});def('e.war',1.4,.75,K=>{I.brass(K,0,147,.55,.35,{});I.brass(K,0,220,.55,.28,{});I.taiko(K,0,62,1,.6)},1);def('e.crystal',1.5,.6,K=>{chime(K,0,'e6 b6 d#7 g#7',.03,.24,1);K.n({w:'highpass',f:5000,d:.1,g:.35});for(let k=0;k<10;k++)K.o({t:.05+K.r()*.4,f:2500+K.r()*4000,d:.09,g:.09,p:K.r()-.5,r:.6})},1.4);def('e.sand',1.8,.55,K=>{K.n({f:[700,3200,900],q:1,a:.5,d:.9,g:.7});K.n({w:'highpass',f:5200,a:.4,d:.8,g:.25})});
def('combo',1.1,.6,K=>{chime(K,0,'d5 a5 d6 f#6 a6',.05,.22,.7);K.n({w:'highpass',f:4500,a:.02,d:.4,g:.14,r:.5})},1.2);
// 적과 수호자의 공격: 예고는 높고 짧게, 실제 피해는 낮고 크게 만들어 귀로도 피할 때를 안다
def('eshot',.35,.5,K=>{K.n({f:680,q:1,a:.002,d:.06,g:.9});K.n({f:[2400,1500],q:.8,a:.006,d:.12,g:.5})});def('warn',.5,.42,K=>{K.o({f:[620,930],a:.02,d:.24,g:.3,w:'triangle'});K.n({f:[1000,2600],q:4,a:.15,d:.1,g:.2})});def('boom',.9,.62,K=>{boom(K,0,58,.7,.35)},.5);def('boomL',1.5,.88,K=>{boom(K,0,38,.95,.8);gritty(K,.05,.6,.24,800)},1.2);
def('beamup',.8,.45,K=>{K.o({f:[300,1500],a:.5,d:.12,g:.26,w:'sawtooth',lp:[600,4000]});K.n({f:[1200,5000],q:5,a:.5,d:.1,g:.24})});def('beam',.8,.65,K=>{K.o({f:[1500,140],w:'sawtooth',d:.32,g:.4,lp:[6000,500],dr:2});K.n({f:[5000,900],q:.7,d:.22,g:.6,r:.4})},.6);def('wave',1.2,.65,K=>{K.o({f:[70,42],a:.02,d:.5,g:.6});K.n({w:'lowpass',f:[300,1500,260],a:.18,d:.6,g:.7,r:.3})},.6);def('breath',2.6,.75,K=>{K.n({w:'lowpass',f:[500,2400,1800,500],a:.25,h:1.1,d:.7,g:.75,r:.2});K.n({f:[900,700],q:1,a:.2,h:1.1,d:.6,g:.35});gritty(K,.2,1.6,.25,2400);K.o({f:[70,58],w:'sawtooth',a:.2,h:1.1,d:.5,g:.22,lp:300})});
def('charge',.7,.6,K=>{whoosh(K,0,380,.4,.9);K.o({f:[60,110],w:'sawtooth',a:.12,d:.3,g:.24,lp:[200,700]})});def('leap',.6,.5,K=>whoosh(K,0,520,.42,.8));def('summon',1.3,.6,K=>{K.o({f:[90,280],w:'sawtooth',a:.35,d:.4,g:.24,lp:[300,1600],r:.5});K.n({f:[400,2200],q:3,a:.4,d:.3,g:.35,r:.6})},1.2);def('pool',.9,.5,K=>{for(let k=0;k<7;k++){const f=110+K.r()*190;K.o({t:k*.08,f:[f,f*1.8],a:.012,d:.09,g:.38})}});def('pull',1.7,.6,K=>{K.n({f:[2600,260],q:2.4,a:.9,d:.5,g:.7,r:.4});K.o({f:[190,48],a:.7,d:.6,g:.34})},.8);
def('doomwarn',3,.8,K=>{for(let k=0;k<6;k++){I.toll(K,k*.5,k%2?233:220,.4,.14+k*.02,{r:.3})}K.o({f:[55,220],w:'sawtooth',a:2.6,d:.15,g:.3,lp:[200,2600],dr:2});K.n({f:[300,4000],q:.9,a:2.7,d:.1,g:.4})},1);def('doomboom',3.2,1,K=>{boom(K,0,30,1,1.6);boom(K,.06,52,.6,.7);gritty(K,.1,1.4,.3,900);K.n({w:'highpass',f:3000,a:.01,d:1.1,g:.25,r:.7})},2.6);def('seal',1.4,.7,K=>{K.m({f:640,d:.9,g:.3,r:.5});K.n({w:'highpass',f:3200,d:.08,g:.5});gritty(K,.02,.5,.3,3600)},1.2);
def('bosskill',4.2,.95,K=>{boom(K,0,32,.95,1.5);gritty(K,.1,1.6,.3,700);I.taiko(K,.9,55,1,.6);[[1,'d4 a4 d5 f#5'],[1.45,'g4 b4 d5 g5'],[1.9,'d4 a4 d5 f#5 a5']].forEach(([t,s],i)=>s.split(' ').forEach(n=>I.brass(K,t,hz(midi(n)),i===2?1.3:.36,.13,{r:.6})))},2.2);
// 얻는 것
def('gold',.4,.35,K=>{K.m({f:2300,k:[1,1.5,2.1],d:.13,g:.26});K.m({t:.055,f:3050,k:[1,1.5,2.1],d:.2,g:.26})});def('junk',.25,.3,K=>{K.n({f:[1400,700],q:1.4,d:.05,g:.6});K.o({f:[300,420],d:.06,g:.25})});
['b5 e6','c6 g6','d6 a6 d7','e6 b6 e7 g#7'].forEach((s,i)=>def('item.'+i,.7+i*.25,.36+i*.05,K=>{K.n({f:[1500,800],q:1.4,d:.05,g:.4});chime(K,.02,s,.075,.2,.35+i*.15)},.7+i*.2));
def('legend',3.6,.8,K=>{K.n({f:[400,6000],q:.8,a:.35,d:.12,g:.35});boom(K,.36,50,.55,.7);I.choir(K,.38,294,1.6,.17,{a:.06});I.choir(K,.38,440,1.6,.15,{a:.06});I.choir(K,.38,740,1.6,.11,{a:.06});chime(K,.4,'d6 f#6 a6 d7 f#7 a7 d8',.085,.18,1.1)},2.6);def('stone',2.2,.65,K=>{K.o({f:[110,165],a:.3,d:1,g:.3,fm:[1.5,2,1],r:.5});chime(K,.15,'a5 e6 c7',.14,.18,1);K.n({f:[300,2400],q:4,a:.5,d:.5,g:.3,r:.6})},1.8);def('absorb',1.9,.75,K=>{K.n({f:[3500,300],q:1.6,a:.6,d:.1,g:.5});boom(K,.62,55,.55,.5);I.choir(K,.62,220,.5,.2,{a:.05});chime(K,.64,'a5 c6 e6 a6',.05,.18,.8)},1.6);
def('levelup',2,.65,K=>{['c5 e5 g5','d5 f5 a5','g5 c6 e6'].forEach((s,i)=>s.split(' ').forEach(n=>I.brass(K,i*.15,hz(midi(n)),i===2?.6:.11,.15,{r:.5})));chime(K,.32,'c7 e7 g7 c8',.06,.12,.8)},1.4);def('potion',.8,.5,K=>{for(let k=0;k<3;k++)K.o({t:k*.11,f:[260+k*50,480+k*60],a:.015,d:.07,g:.45});chime(K,.34,'g6 c7',.06,.13,.3)},.5);def('heal',1.5,.45,K=>{chime(K,0,'e6 g6 c7',.09,.17,.8);I.choir(K,0,330,.5,.1,{a:.15})},1.4);
// 창과 마을
def('tick',.12,.28,K=>{K.n({f:2200,q:2,d:.02,g:.5});K.o({f:[900,700],d:.035,g:.3})});def('open',.3,.32,K=>{K.n({f:[700,2200],q:1.2,a:.05,d:.1,g:.5});K.o({f:[420,560],d:.08,g:.22})});def('close',.3,.3,K=>{K.n({f:[1900,600],q:1.2,a:.03,d:.1,g:.5});K.o({f:[520,380],d:.08,g:.22})});def('equip',.5,.45,K=>{K.m({f:1250,d:.2,g:.2});K.n({t:.05,f:[900,1700],q:1.6,d:.09,g:.5})});def('coin',.6,.42,K=>{for(let k=0;k<4;k++)K.m({t:k*.05+K.r()*.02,f:2100+K.r()*1300,k:[1,1.5,2.1],d:.15,g:.2})});
def('forge',1.6,.65,K=>{for(const t of[0,.3,.6]){K.m({t,f:980,d:.5,g:.26,r:.4});K.n({t,w:'highpass',f:3500,d:.03,g:.5})}K.n({t:.85,w:'highpass',f:3000,a:.02,d:.4,g:.3})},.9);def('quest',1.2,.5,K=>{I.harp(K,0,hz(74),.4,.4);I.harp(K,.12,hz(78),.4,.4);I.harp(K,.24,hz(81),.6,.45)},1);def('questdone',2.4,.62,K=>{['d5','f#5','a5','d6'].forEach((n,i)=>{I.harp(K,i*.1,hz(midi(n)),.6,.35);if(i>1)I.brass(K,.42,hz(midi(n)-12),.7,.12,{r:.5})});I.brass(K,.42,hz(62),.7,.14,{});chime(K,.42,'d7 a7',.08,.12,.9)},1.5);def('chest',1.7,.6,K=>{for(let k=0;k<9;k++)K.o({t:k*.035,f:[240+k*18,300+k*18],w:'sawtooth',d:.03,g:.13,lp:1400});thud(K,.38,90,.5,.15);chime(K,.45,'g6 b6 d7 g7 b7',.07,.16,.7)},1.2);
def('warp',2.2,.6,K=>{K.n({f:[300,3600,500],q:2,a:.8,d:.8,g:.5,r:.5});K.o({f:[180,720,260],a:.7,d:.8,g:.22,vib:[8,20],r:.5});chime(K,.7,'c6 g6 c7',.07,.12,.9)},1.8);def('zone',.7,.28,K=>K.n({f:[350,1100,400],q:1,a:.18,d:.35,g:.7}));def('floor',3.4,.75,K=>{I.taiko(K,0,52,1,.7);I.toll(K,.02,98,2,.3,{r:.7});I.choir(K,.05,147,1.6,.16,{a:.4});I.choir(K,.05,220,1.6,.12,{a:.4})},2.8);def('clear',3.2,.7,K=>{'d5 a5 g5 f#5 e5 f#5 d5'.split(' ').forEach((n,i)=>{const t=[0,.24,.6,.72,.96,1.2,1.44][i];I.brass(K,t,hz(midi(n)-12),i===6?1:.22,.17,{r:.5});I.flute(K,t,hz(midi(n)),i===6?1:.22,.12)});I.taiko(K,0,60,1,.45);I.taiko(K,1.44,55,1,.6);for(const n of[50,57,62,66])I.str(K,1.44,hz(n),1,.07,{})},1.8);def('secret',2,.5,K=>chime(K,0,'e5 g#5 c6 e6 g#6 c7',.13,.18,.9),1.8);
def('knock1',2.6,.38,K=>knock(K,.02,.6,.4,1),2.4);def('knock3',3,.95,K=>knock(K,.02,.8,.38,3),2);

// ── 수호자의 혼석 기술 ── 열 개가 저마다 다른 재료로 소리 난다. c 시전, h0~2 이어지는 타격(돌려 쓴다), e 마지막 가장 센 한 방. x는 그 기술에만 있는 순간
// 5번째 칸의 두 기술(dragon, doom)은 가장 크고 길다. 타격음처럼 현악기 음과, 150Hz 위에서 미끄러지는 음은 쓰지 않는다
const U3=(id,len,lv,fn,rev)=>{for(let i=0;i<3;i++)def('u.'+id+'.h'+i,len,lv,K=>fn(K,i),rev)};
// 물체가 부딪혀 울리는 소리(높이 고정), 낮은 떨림, 떨어지는 부스러기
const ringy=(K,t,fs,q,d,g)=>fs.forEach((f,i)=>K.n({t,f,q,a:.0006,d:d*(1-i*.14),g:g*(1-i*.16)}));
const rumble=(K,t,f,d,g)=>{K.n({t,w:'lowpass',f:[f*2.4,f],a:.02,h:d*.35,d:d*.65,g});K.n({t,f:f*2.6,q:1,a:.03,h:d*.2,d:d*.5,g:g*.55})};
const debris=(K,t,d,n,f,g)=>{for(let k=0;k<n;k++){const u=Math.pow(K.r(),1.5),m=f*(.5+K.r()*1.3);K.n({t:t+u*d,f:m,q:3,a:.0006,d:.02+K.r()*.035,g:g*(1-u*.7)*(.4+K.r()*.7),p:K.r()*1.2-.6,r:.2})}};
const swell=(K,t,f0,f1,d,g,q)=>K.n({t,f:[f0,f1],q:q||.8,a:d*.92,d:d*.1,g});
// 수호자의 짧은 포효: 거칠게 끊기는 숨. rate 끊기는 빠르기, f1·f2 목의 울림
const warden=(K,t,d,f1,f2,rate,g)=>{const n=Math.round(d*rate);for(let k=0;k<n;k++){const x=t+k/rate+K.r()*.006,v=Math.sin(Math.PI*Math.min(1,(k/n)*.9+.12))*(.75+K.r()*.4);K.n({t:x,f:f1,q:4,a:.003,d:1.1/rate,g:g*2*v,r:.3});K.n({t:x,f:f2,q:5,a:.003,d:.9/rate,g:g*1.2*v,r:.3});K.n({t:x,f:f2*2.3,q:3,a:.002,d:.5/rate,g:g*.4*v})}};
// 1층 무너지는 주먹: 바위 주먹이 갈리며 들리고, 왼쪽 오른쪽을 찍은 뒤 두 주먹이 땅을 무너뜨린다
def('u.golem.c',.6,.5,K=>{warden(K,0,.4,230,480,21,.8);gritty(K,0,.2,.7,420);for(let k=0;k<4;k++)ringy(K,k*.045,[310+k*20,540],5,.04,.8)});
U3('golem',1.2,.9,(K,i)=>{tick(K,0,1);body(K,0,104+i*7,.17,1.5);body(K,.02,190,.07,.8);low(K,0,46,.28,1);crack(K,.003,1250,.11,1.3,10);rumble(K,.05,88,.4,.4);debris(K,.1,.5,11,1000,.5)},.4);
def('u.golem.e',2.6,1,K=>{tick(K,0,1.2);body(K,0,82,.28,1.6);body(K,.028,120,.2,1);low(K,0,38,.65,1.3);crack(K,.003,1100,.3,1.5,22);K.n({w:'lowpass',f:[4200,240],a:.001,d:.6,g:1.2,r:.5});rumble(K,.1,74,1.4,.8);debris(K,.2,1.7,34,850,.7)},1);
// 2층 수정 호위: 수정 여섯이 돋아 맴돌고, 날아온 것을 쨍 막고, 차례로 꽂힌 뒤 마지막이 산산이 깨진다
const GL=[1870,2410,3130,3890,4720,5630],glassy=(K,t,m,d,g)=>GL.forEach((f,j)=>K.m({t:t+j*.003,f:f*m,k:[1,1.34,1.79],d:d*(1-j*.09),g:g*.16,r:.4}));
def('u.crys.c',2.5,.5,K=>{warden(K,0,.35,1150,2600,48,.35);GL.forEach((f,i)=>{K.m({t:i*.05,f,k:[1,1.34],d:.3,g:.3,r:.4,p:i%2?.4:-.4});K.n({t:i*.05,f:f*.6,q:1.2,a:.0006,d:.025,g:.9})});for(let k=0;k<9;k++)K.n({t:.2+k*.22,f:[2300,3600,2300],q:2.2,a:.1,d:.14,g:.55,p:k%2?.6:-.6});for(let k=0;k<14;k++)K.o({t:.3+k*.13,f:GL[k*5%6]*1.02,a:.02,d:.14,g:.06,p:k%2?-.6:.6,r:.5})},.5);
def('u.crys.x',.8,.8,K=>{tick(K,0,1.3);glassy(K,0,.82,.34,1.6);body(K,0,240,.06,1.4);low(K,0,70,.1,.6);crack(K,0,3000,.05,1.2,6)},.5);
U3('crys',.8,.82,(K,i)=>{K.n({f:[5200,2600],q:.8,a:.0008,d:.05,g:1.2});tick(K,.03,1.2);crack(K,.03,3000,.06,1.6,8);body(K,.03,205+i*18,.07,1.5);low(K,.03,64,.12,.8);glassy(K,.032,.9+i*.09,.2,.8)},.4);
def('u.crys.e',1.9,.96,K=>{K.n({f:[5200,2600],q:.8,a:.0008,d:.05,g:1});tick(K,.03,1.6);crack(K,.03,3000,.16,2,24);K.n({t:.03,w:'highpass',f:2600,a:.0006,d:.22,g:1.1});body(K,.03,142,.19,1.6);low(K,.03,50,.34,1.1);glassy(K,.032,1,.5,1.1);for(let k=0;k<30;k++){const u=K.r();K.o({t:.12+u*1.15,f:2300+K.r()*4600,a:.0008,d:.05+K.r()*.1,g:.26*(1-u*.75),p:K.r()*1.6-.8,r:.4})}},.9);
// 3층 뿌리 감옥: 나무가 삐걱이며 흙을 밀고 올라와, 세 번 끌어당긴 뒤 통째로 조인다
const woody=(K,t,d,f,g)=>{const n=Math.round(d*58);for(let k=0;k<n;k++)ringy(K,t+d*k/n+K.r()*.005,[f+k*5,f*1.86+k*7,f*3.1],8,.022,g*(.5+.6*k/n))};
def('u.root.c',.9,.62,K=>{warden(K,0,.45,290,640,17,.6);woody(K,.02,.3,370,.8);gritty(K,0,.45,.6,700);rumble(K,0,90,.5,.7)},.3);
U3('root',1,.84,(K,i)=>{tick(K,0,.7);ringy(K,0,[270+i*24,455+i*31,790,1290],5,.11,2.2);body(K,0,122-i*7,.14,1.3);low(K,0,52,.22,.9);crack(K,.003,1050,.08,1.2,8);woody(K,.05,.22,330+i*40,.55);gritty(K,.04,.24,.45,600)},.35);
def('u.root.e',1.9,.98,K=>{woody(K,0,.09,520,1);tick(K,.09,1);ringy(K,.09,[215,365,640,1080],5,.2,2.4);body(K,.09,90,.25,1.6);low(K,.09,42,.45,1.2);crack(K,.092,1000,.3,1.7,26);K.n({t:.09,w:'lowpass',f:[3000,260],a:.001,d:.35,g:1});rumble(K,.14,82,.8,.6);debris(K,.2,1,22,750,.6)},.6);
// 4층 해일 타기: 물이 솟구쳐 달려 나가고, 끝에서 벽처럼 무너진다
def('u.tide.c',1.1,.84,K=>{warden(K,0,.4,340,760,30,.5);body(K,0,125,.12,1);K.n({w:'lowpass',f:[400,2600,1700],a:.1,h:.26,d:.3,g:1.4,p:-.2});K.n({f:[800,2900,1700],q:.6,a:.16,h:.2,d:.3,g:.9,p:.25});K.n({w:'lowpass',f:180,a:.08,h:.3,d:.3,g:1.3});debris(K,.08,.55,24,1700,.4)},.3);
U3('tide',.7,.8,(K,i)=>{K.n({f:[1500+i*160,650],q:.6,a:.001,d:.13,g:1.5});K.n({w:'highpass',f:2400,a:.002,d:.15,g:.6});body(K,0,150+i*9,.11,1.4);low(K,0,55,.18,.9);debris(K,.04,.3,9,1900,.5)},.3);
def('u.tide.e',2.4,.9,K=>{tick(K,0,.6);body(K,0,86,.28,1.5);body(K,.03,160,.14,1);low(K,0,41,.5,1.2);K.n({w:'lowpass',f:[5600,650],a:.004,h:.07,d:.9,g:1.6,r:.4});K.n({w:'highpass',f:2600,a:.02,h:.1,d:1,g:.5});rumble(K,.05,95,1,.6);debris(K,.2,1.5,36,2100,.4)},.8);
// 5층 용의 숨결(필살): 목 안쪽이 으르렁거리고, 불이 펑 붙어 쏟아지고, 땅에 남은 불이 탄다
const growl=(K,t,d,g)=>{for(let k=0;k<d*27;k++){const x=t+k/27+K.r()*.006,u=k/(d*27),v=Math.sin(Math.PI*Math.min(1,u*1.15+.08));K.n({t:x,f:205+K.r()*30,q:3,a:.003,d:.034,g:g*2*v});K.n({t:x,f:560+K.r()*70,q:3.5,a:.003,d:.028,g:g*1.3*v});K.n({t:x,f:1350,q:2,a:.002,d:.018,g:g*.6*v})}K.o({t,w:'sawtooth',f:[74,66,54],a:.05,h:d*.5,d:d*.45,g:g*.5,lp:[500,300]})};
def('u.dragon.c',2,1,K=>{tick(K,0,.8);body(K,0,98,.24,1.3);low(K,0,40,.6,1.1);growl(K,0,.95,2.6);K.n({f:[420,820,360],q:.7,a:.03,h:.3,d:.6,g:1.5,r:.5});K.n({w:'highpass',f:2200,a:.04,h:.2,d:.4,g:.35});rumble(K,0,78,1,.8)},1);
def('u.dragon.x',2.6,.7,K=>{body(K,0,110,.14,1.2);low(K,0,46,.3,.9);for(let k=0;k<10;k++){const t=k*.155,p=-.75+k*.165;K.n({t,w:'lowpass',f:[1300,4600,1100],a:.07,h:.06,d:.26,g:1.5,p});K.n({t,f:[420,700],q:.7,a:.06,h:.06,d:.22,g:1.2,p})}gritty(K,.05,1.4,.5,2600);growl(K,.05,1.45,.6);rumble(K,0,80,1.7,.7)},.5);
U3('dragon',.6,.66,(K,i)=>{K.n({w:'lowpass',f:[1500,3400-i*300,700],a:.004,d:.22,g:1.3});body(K,0,135+i*12,.1,1.2);crack(K,.003,2400,.1,1,7)});
def('u.dragon.e',4,1,K=>{tick(K,0,1.3);body(K,0,66,.42,1.8);body(K,.03,104,.26,1.2);low(K,0,33,1.1,1.5);crack(K,.002,1100,.35,1.5,26);K.n({w:'lowpass',f:[6000,2600,420],a:.002,h:.12,d:1.5,g:1.6,r:.6});rumble(K,.08,66,2.2,1);for(let k=0;k<64;k++){const u=K.r();K.n({t:.25+u*2.9,f:1300+K.r()*2900,q:2,a:.0006,d:.006+K.r()*.016,g:1.2*(1-u*.7)*(.5+K.r()*.8),p:K.r()*1.4-.7})}},1.6);
// 6층 모래 폭풍: 마른 바람이 몸을 돌고, 모래가 갈아 낸다
def('u.sand.c',1.4,.7,K=>{warden(K,0,.5,480,1250,34,.6);K.n({f:[420,1500,800],q:.7,a:.45,d:.75,g:1.4});gritty(K,.1,.95,.55,3600);K.n({w:'lowpass',f:210,a:.3,d:.8,g:1.1});body(K,0,120,.12,.6)},.3);
U3('sand',.85,.56,(K,i)=>{const s=[-1,1,0][i]*.6;K.n({f:[620,1500+i*150,700],q:.8,a:.14,d:.38,g:1.2,p:s});K.n({w:'highpass',f:3600,a:.12,d:.24,g:.45,p:-s});for(let k=0;k<20;k++)K.n({t:.08+K.r()*.34,f:2600+K.r()*3000,q:2,a:.0005,d:.007,g:.8*K.r(),p:s});body(K,.12,140,.08,.8)});
def('u.sand.e',2.2,.88,K=>{tick(K,0,.7);body(K,0,96,.24,1.4);low(K,0,43,.42,1.1);K.n({f:[2600,700],q:.6,a:.003,h:.05,d:.7,g:1.7,r:.3});K.n({w:'highpass',f:3200,a:.004,h:.05,d:.5,g:.8});crack(K,.004,2600,.2,1.1,14);rumble(K,.04,100,.7,.5);for(let k=0;k<50;k++){const u=Math.sqrt(K.r());K.n({t:.1+u*1.7,f:3000+K.r()*3000,q:2,a:.0005,d:.006,g:.7*(1-u*.8),p:K.r()*1.4-.7})}},.3);
// 7층 낙뢰: 정전기가 지직거리고, 하늘이 찢어지듯 갈라진 뒤 천둥이 구른다
def('u.storm.c',.7,.75,K=>{warden(K,0,.35,410,1500,40,.8);for(let k=0;k<44;k++)K.n({t:K.r()*.42,w:'highpass',f:3200+K.r()*2500,a:.0004,d:.004+K.r()*.008,g:.4+K.r()*.8,p:K.r()*1.4-.7});rumble(K,0,95,.5,.7);K.o({f:100,w:'square',a:.1,h:.18,d:.08,g:.12,lp:[1600,1600]})});
const bolt=(K,i,z)=>{K.n({w:'highpass',f:2200,a:.0003,d:.012,g:2.2});crack(K,0,3600-i*250,.09*z,2,Math.round(16*z));K.n({f:1500,q:.6,a:.0004,d:.05,g:2});K.n({t:.02,w:'lowpass',f:[4200,330],a:.001,d:.24*z,g:1.4,r:.5});body(K,.012,108-i*7,.17*z,1.2);low(K,.012,44,.32*z,1);for(let k=0;k<4*z;k++)K.n({t:.12+k*.14+K.r()*.06,w:'lowpass',f:320-k*30,a:.03,d:.22,g:1.1*(1-k/(5*z)),p:K.r()-.5,r:.4})};
U3('storm',.9,.8,(K,i)=>bolt(K,i,.55),.4);def('u.storm.e',2.8,1,K=>{bolt(K,2,1.9);body(K,.03,74,.3,1.2);rumble(K,.2,70,1.6,.8)},1.4);
// 8층 망자의 손: 무덤 흙이 열리고 뼈가 달그락거리다가, 한꺼번에 움켜쥔다
const bones=(K,t,d,n,g)=>{for(let k=0;k<n;k++){const f=820+K.r()*780;ringy(K,t+d*k/n+K.r()*.012,[f,f*1.62,f*2.4],11,.026,g*(.5+K.r()*.7))}};
const ghost=(K,t,d,g)=>[[430,5],[780,6],[2350,7]].forEach(([f,q],i)=>K.n({t,f,q,a:d*.35,h:d*.15,d:d*.5,g:g*[1.6,1,.5][i],p:(i-1)*.4,r:.7}));
def('u.dull.c',1.1,.6,K=>{warden(K,0,.6,360,900,14,.8);gritty(K,0,.5,.6,520);rumble(K,0,85,.6,.7);bones(K,.05,.45,13,1.1);ghost(K,0,.7,.7)},.6);
U3('dull',1.1,.86,(K,i)=>{tick(K,0,.8);body(K,0,132-i*7,.13,1.4);low(K,0,50,.24,.9);K.n({w:'lowpass',f:750,a:.001,h:.03,d:.08,g:1.5});crack(K,.002,1500,.07,1.3,8);bones(K,.03,.16,8,1.4);ghost(K,.04,.5,.7)},.5);
def('u.dull.e',2.4,.97,K=>{tick(K,0,.9);body(K,0,84,.26,1.6);low(K,0,39,.6,1.2);bones(K,0,.12,8,1.8);crack(K,.002,1200,.22,1.4,16);K.n({w:'lowpass',f:[2400,240],a:.001,d:.5,g:1.2});gritty(K,.06,.9,.5,480);rumble(K,.08,72,1.1,.7);ghost(K,.1,1.5,1.3)},1.4);
// 9층 심연의 구멍: 소리가 안으로 빨려 들어가다 뚝 끊기고, 텅 빈 곳이 터진다
def('u.abyss.c',1.9,.7,K=>{warden(K,0,.55,250,560,12,1);body(K,0,72,.2,1);K.o({f:46,a:.2,h:1.05,d:.08,g:.6,dr:2.5});K.o({f:92.7,w:'triangle',a:.3,h:.95,d:.08,g:.4});K.n({f:[300,2100],q:.8,a:1.34,d:.05,g:2.4});ghost(K,.05,1.1,.9);for(let k=0;k<8;k++)K.n({t:k*.16,f:[380,1500],q:1,a:.13,d:.03,g:.5+k*.09,p:k%2?.6:-.6})});
U3('abyss',.6,.5,(K,i)=>{K.n({f:[380,1500+i*180],q:1,a:.27,d:.04,g:1.3,p:[-.5,.5,0][i]});K.n({w:'highpass',f:3000,a:.25,d:.03,g:.35});body(K,.27,105,.07,.9)});
// 날아오던 공격을 삼키는 소리
def('u.abyss.x',.5,.6,K=>{K.n({f:[600,2200],q:1,a:.09,d:.02,g:1.2});body(K,.1,92,.1,1.4);low(K,.1,52,.14,1);K.n({t:.1,w:'lowpass',f:420,a:.001,d:.09,g:1.2})});
def('u.abyss.e',2.9,1,K=>{tick(K,0,.7);body(K,0,62,.34,1.6);body(K,.05,98,.2,.9);low(K,0,35,.9,1.4);K.n({w:'lowpass',f:[4600,170],a:.002,d:.75,g:1.3,r:.7});crack(K,.005,1000,.3,1.2,18);rumble(K,.1,62,2,.9);ghost(K,.25,1.7,.5)},1.8);
// 10층 종말의 별(필살): 종이 울리며 하늘이 어두워지고, 작은 별 넷이 꽂히고, 한순간 조용해진 뒤 큰 별이 모든 것을 덮는다
def('u.doom.c',2.4,.86,K=>{I.toll(K,.01,196,1.1,.6,{r:.8});I.toll(K,.03,207.7,1.1,.45,{r:.8});K.n({f:[900,420],q:.8,a:.01,d:.7,g:1.3,r:.5});warden(K,.02,.8,215,520,19,1.1);I.toll(K,0,98,1.2,.75,{r:.8});I.toll(K,.02,103.8,1.2,.55,{r:.8});low(K,0,36,.8,1.1);body(K,0,76,.25,1.3);K.n({f:[1500,300],q:.7,a:.02,d:.5,g:.9});rumble(K,0,64,1.2,.8);},1.4);
// 큰 별이 다가오는 소리. 닿기 직전에 뚝 끊긴다
def('u.doom.x',1.4,.7,K=>{K.n({w:'lowpass',f:[260,900,3200],a:1.02,d:.05,g:1.7});K.n({f:[500,900,2600],q:.7,a:1.02,d:.05,g:1.2,p:.3});K.n({w:'highpass',f:3600,a:1.02,d:.04,g:.35,p:-.3})},.3);
U3('doom',1.3,.88,(K,i)=>{tick(K,0,1.2);body(K,0,112-i*8,.19,1.5);low(K,0,46-i*3,.32,1.1);crack(K,.002,1500-i*160,.15,1.4,12);K.n({w:'lowpass',f:[5200,300],a:.001,d:.3,g:1.2,r:.4});debris(K,.1,.6,11,1100,.5)},.6);
def('u.doom.e',5,1,K=>{tick(K,0,1.4);body(K,0,58,.5,1.8);body(K,.02,98,.34,1.4);body(K,.13,47,.45,1);low(K,0,30,1.7,1.5);crack(K,.002,1100,.55,1.7,38);K.n({w:'lowpass',f:[6800,1800,200],a:.001,h:.12,d:1.9,g:1.7,r:.8});K.n({w:'highpass',f:2600,a:.004,h:.08,d:.9,g:.45});rumble(K,.1,58,3.3,1.2);debris(K,.3,2.8,48,900,.7);I.toll(K,.03,65.4,2,.5,{r:.9})},2.6);
// ── 동료 ── 도울 때 a, 합동 공격의 신호 c와 닿는 순간 j, 회복 자리의 물결 t(마렌), 방패로 받아 낸 순간 b(카이라)
// 두 사람 모두 같은 두 음(도와 솔, 마을 가락의 첫머리)으로 시작한다. 소리만 듣고도 「동료가 도왔다」를 알게 하려는 것이다
// 혼석 기술은 넓은 소음이라, 동료의 소리는 높이가 또렷한 종과 쇠로 만들어 그 위로 들리게 한다
const peal=(K,t,n,d,g,p)=>{const f=hz(midi(n));[[1,1,1],[2.76,.5,.5],[5.4,.28,.28]].forEach(([m,v,k])=>K.o({t,f:f*m,a:.0015,d:d*k,g:g*v,p,r:.6}));K.n({t,f:f*5.4,q:2,a:.0005,d:.012,g:g*.9,p})};
const targe=(K,t,g,d,m=1)=>{K.m({t,f:512*m,k:[1,1.52,2.31,3.42,4.87],d,g:g*.5,r:.4});K.n({t,f:1700*m,q:.8,a:.0005,d:.02,g:g*1.6});body(K,t,185*m,.09,g*1.3)};
const call=(K,t,n,d,g)=>I.brass(K,t,hz(midi(n)),d,g,{r:.5});
def('c.maren.a',2.6,.8,K=>{peal(K,0,'c6',.7,.5,-.2);peal(K,.13,'g6',1.1,.6,.2);I.choir(K,.12,hz(midi('c4')),1.2,.3,{a:.15});I.choir(K,.12,hz(midi('g4')),1.2,.26,{a:.15});K.n({t:.13,w:'highpass',f:3800,a:.25,d:.9,g:.16,r:.6});body(K,.13,150,.12,.5)},1.4);
def('c.maren.t',.9,.3,K=>{peal(K,0,'e6',.5,.4,-.2);peal(K,.07,'g6',.5,.3,.2)},.8);
def('c.maren.c',1.2,.72,K=>{peal(K,0,'c6',.3,.7,-.2);peal(K,.1,'g6',.4,.8,.2);},.9);
def('c.maren.j',2.6,.98,K=>{const t=0;tick(K,t,1);for(const[n,g]of[['c6',.8],['e6',.6],['g6',.7],['c7',.6]])peal(K,t,n,1.3,g,0);K.n({t,f:[5200,2600],q:.7,a:.001,h:.06,d:.4,g:1.1,r:.5});body(K,t,210,.16,1.4);low(K,t,55,.3,.8);I.choir(K,t,hz(midi('c5')),.7,.36,{a:.02});I.choir(K,t,hz(midi('g4')),.7,.3,{a:.02})},1.6);
def('c.kaira.a',1.5,.68,K=>{K.n({f:[500,1500,700],q:.9,a:.05,d:.1,g:.9});call(K,0,'c4',.1,.5);call(K,.12,'g4',.34,.6);targe(K,.12,1.1,.6);low(K,.12,58,.2,.8);crack(K,.122,1300,.08,.8,6)},.6);
def('c.kaira.b',1.2,.8,K=>{tick(K,0,1.2);targe(K,0,1.5,.7,.9);targe(K,.012,.6,.4,1.27);body(K,0,130,.16,1.4);low(K,0,48,.3,1);crack(K,.003,2100,.1,1,8)},.6);
def('c.kaira.c',1.2,.66,K=>{call(K,0,'c4',.09,.6);call(K,.1,'g4',.3,.7);K.n({f:[420,1400,2200],q:.8,a:.17,d:.05,g:1.1});},.5);
def('c.kaira.j',2,1,K=>{const t=0;tick(K,t,1.3);targe(K,t,1.9,1);targe(K,t+.01,.8,.6,1.33);body(K,t,112,.2,1.5);low(K,t,45,.4,1.1);crack(K,t+.003,1400,.16,1.3,12);debris(K,t+.1,.6,10,1300,.4)},.7);
// 두 사람의 외침(지어낸 이계의 말). bgm/vox-w-ally.mp3 한 파일에 0.9초씩 여덟 칸: 마렌 넷, 카이라 넷. 앞 둘은 도울 때, 뒤 둘은 합동 공격
for(const r of['maren','kaira'])for(let i=0;i<4;i++)def('y.'+r+'.'+i,.9,.62,()=>{});
// ── 보이스 ── 말이 아닌 소리(기합, 비명, 울음)만 합성한다
// ── 주인공의 음성(2차) ── 방향 여덟: h 사람 목소리 기합, w 지어낸 이계의 말(둘은 bgm/vox-*.mp3), g 종족의 악기, e 종족마다 다른 재료에 숨을 섞은 존재의 소리, a 숨소리만, b 짧고 낮은 기합, c 몸짓 소리(가죽·사슬·날개), d 음성 없음. 게임에서 쓰는 것은 VST에 적힌 하나다
// 같은 소리가 되풀이되면 기계처럼 들린다. 그래서 상황마다 서너 벌을 돌려 쓰고, 1·2타에는 아무 소리도 내지 않는다
let VST='w';
const RV={barb:[1.04,104,'a'],gunner:[1.02,122,'e'],elf:[.88,188,'e'],fairy:[.72,285,'i'],dwarf:[1.1,92,'o'],wolf:[1.08,84,'a']};
// 숨: 목청을 울리지 않고 입과 목을 지나는 바람만. v는 입 모양, a가 짧을수록 세게 내뱉는다
const puff=(K,q)=>{const w=VOW[q.v||'a'],z=q.z||1,t=q.t||0,a=q.a??.006,d=q.d;[[0,2.2,1],[1,2.6,.85],[2,3,.6],[3,3,.4]].forEach(([i,Q,g])=>K.n({t,f:q.up?[w[i]/z*.8,w[i]/z*1.12]:[w[i]/z*1.06,w[i]/z*.9],q:Q,a,d,g:q.g*g*1.7,r:.1}));K.n({t,w:'highpass',f:4200/z,a,d:d*.7,g:q.g*(q.hiss??.16)});if(q.pop)K.n({t,w:'lowpass',f:420/z,a:.001,d:.03,g:q.g*q.pop})};
// 목청: 고르지 않은 울림에 숨을 많이 섞는다. 음은 거의 움직이지 않고 끝에서 살짝 떨어진다
const grunt=(K,q)=>{const f=q.f;voice(K,{t:q.t,f:[f,f*1.04,f*.86],d:q.d,v:q.v,z:q.z,g:q.g*.8,a:q.a??.007,s:.25,b:.5,j:2.6,jr:75,br:q.br||1500,q:.75,rough:[f*.5,.75],dr:1.5,r:.08});puff(K,{t:q.t,v:q.v[q.v.length-1],z:q.z,d:q.d*.8,g:q.g*.7,pop:.4})};
const creak=(K,t,f,n,g)=>{for(let k=0;k<n;k++)K.n({t:t+k*.013+K.r()*.006,f:f*(1+k*.03+K.r()*.1),q:4,a:.001,d:.012,g:g*(.5+K.r()*.5)})},cloth=(K,t,d,g)=>{K.n({t,f:[900,1700],q:.7,a:d*.3,d:d*.6,g});K.n({t:t+d*.2,w:'highpass',f:3800,a:d*.2,d:d*.4,g:g*.3})},rings=(K,t,n,g)=>{for(let k=0;k<n;k++)K.m({t:t+k*.017+K.r()*.02,f:2300+K.r()*1900,k:[1,1.43,2.1],d:.035,g:g*(.4+K.r()*.6)})};
const GEAR={ // 몸짓 소리: 세기 g(1 공격, 1.4 기술)
 barb(K,t,g){creak(K,t,520,7,.6*g);cloth(K,t,.12,.4*g);rings(K,t+.05,2,.14*g)},elf(K,t,g){cloth(K,t,.14,.6*g);for(let k=0;k<3;k++)K.n({t:t+.04+k*.024+K.r()*.01,f:1500+K.r()*600,q:4,a:.0006,d:.014,g:.5*g})},
 fairy(K,t,g){for(let k=0;k<7;k++)K.n({t:t+k*.021,f:1500+k*90,q:1,a:.006,d:.011,g:.65*g*(1-k*.08)});K.n({t,w:'highpass',f:5200,a:.03,d:.1,g:.16*g})},dwarf(K,t,g){rings(K,t,8,.34*g);creak(K,t+.02,380,4,.5*g);K.n({t,w:'lowpass',f:300,a:.002,d:.05,g:.7*g})},
 wolf(K,t,g){for(let k=0;k<4;k++)K.n({t:t+k*.014,f:2300-k*260,q:2,a:.002,d:.045,g:.7*g});K.n({t:t+.02,f:420,q:1.2,a:.003,d:.05,g:.4*g});cloth(K,t,.1,.3*g)}};
const heart=(K,t,g)=>{for(const x of[0,.17]){K.n({t:t+x,w:'lowpass',f:230,a:.004,d:.07,g:g*(x?.7:1)*.7});low(K,t+x,54,.09,g*(x?.2:.3))}};
// 존재의 소리: 사람 목소리를 흉내 내지 않고, 종족마다 다른 재료가 숨과 함께 난다. e는 상황, i는 몇 번째 벌
const snarl=(K,t,d,g,f)=>{for(let x=0;x<d;x+=.021+K.r()*.012){const k=Math.sin(Math.PI*Math.min(1,(x+.03)/d));K.n({t:t+x,f:f*(1+K.r()*.12),q:1.6,a:.002,d:.016,g:g*k*1.6});K.n({t:t+x,f:f*2.7,q:1.8,a:.002,d:.011,g:g*k*.7})}};
const horn=(K,t,f,d,g)=>{for(const x of[1,1.007])K.o({t,w:'sawtooth',f:f*x,a:.035,h:d,d:.14,g:g*.5,lp:[f*2,f*5,f*2.5],r:.35});K.n({t,f:f*6,q:1,a:.03,h:d,d:.1,g:g*.25,r:.2})};
const KIND={
 barb(K,e,i){const m=(t,d,g,up)=>{puff(K,{t,v:'o',z:1.15,d,g,a:up?.06:.008,up});K.n({t,f:410+i*25,q:3.5,a:up?.05:.006,d:d*.9,g:g*1.5})};if(e==='atk'){m(0,.13,.9);creak(K,.01,700,4,.25)}if(e==='skill'){m(0,.09,.35,1);m(.17,.16,.8);horn(K,.17,[98,87.3,110,98][i],.16,.55)}if(e==='hurt'){m(0,.11,1);crack(K,0,1400,.04,.5,4);m(.17,.12,.3,1)}if(e==='die'){m(0,.16,1);m(.35,.6,.45);horn(K,.3,73.4,.5,.3);for(let k=0;k<4;k++)K.n({t:.75+k*k*.045,f:1150-k*90,q:4,a:.0006,d:.02,g:.8})}},
 elf(K,e,i){const b=(t,d,g,up)=>puff(K,{t,v:up?'u':'i',z:.92,d,g,a:up?.05:.003,up,hiss:.3}),leaf=(t,d,n,g)=>{for(let k=0;k<n;k++)K.n({t:t+K.r()*d,f:3200+K.r()*3600,q:1.4,a:.0008,d:.006+K.r()*.012,g:g*(.3+K.r()*.7),p:K.r()-.5})};if(e==='atk'){b(0,.07,.8);leaf(.02,.09,8,.6)}if(e==='skill'){b(0,.06,.35,1);b(.13,.1,.8);leaf(.12,.28,24,.7)}if(e==='hurt'){b(0,.07,1);leaf(0,.07,10,.8);b(.14,.09,.25,1)}if(e==='die'){b(0,.09,.9);b(.3,.5,.3);leaf(.2,1,46,.5)}},
 fairy(K,e,i){const g1=(t,n,g)=>{for(let k=0;k<n;k++){const f=2100+((k*7+i*3)%6)*410+K.r()*120;K.m({t:t+k*.03+K.r()*.012,f,k:[1,1.62,2.41],d:.09,g:g*(1-k*.08),r:.35})}},fl=(t,n,g)=>{for(let k=0;k<n;k++)K.n({t:t+k*.021,f:1400+k*60,q:1,a:.006,d:.011,g:g*(1-k/n*.5)})};if(e==='atk'){fl(0,5,.6);g1(.03,2,.35)}if(e==='skill'){fl(0,11,.6);g1(.12,5,.4)}if(e==='hurt'){g1(0,4,.6);crack(K,0,4200,.05,.7,6);fl(.09,5,.4)}if(e==='die'){g1(0,5,.55);crack(K,0,3800,.09,.8,9);fl(.15,16,.4);g1(.6,3,.22)}},
 dwarf(K,e,i){const st=(t,g)=>{body(K,t,150+i*12,.05,g*.6);crack(K,t,820,.06,g,6)},gr=(t,d,g)=>{for(let x=0;x<d;x+=.012+K.r()*.01)K.n({t:t+x,f:620+K.r()*260,q:2,a:.002,d:.012,g:g*(.4+K.r()*.6)})};if(e==='atk'){puff(K,{v:'o',z:1.15,d:.09,g:.5});st(0,.7);iron(K,.01,720+i*40,.05,.35)}if(e==='skill'){gr(0,.14,.6);puff(K,{t:.14,v:'o',z:1.15,d:.13,g:.6});st(.15,1);iron(K,.15,560+i*30,.12,.6)}if(e==='hurt'){st(0,1);iron(K,0,860+i*50,.07,.5);puff(K,{t:.02,v:'u',z:1.15,d:.1,g:.6})}if(e==='die'){st(0,1);puff(K,{t:.05,v:'o',z:1.15,d:.5,a:.05,g:.4});gr(.3,.35,.6);st(.62,1);iron(K,.63,430,.2,.4)}},
 wolf(K,e,i){if(e==='atk'){snarl(K,0,.13,.8,330+i*25);puff(K,{v:'e',z:1.1,d:.09,g:.45})}if(e==='skill'){snarl(K,0,.34,.9,300+i*25);puff(K,{t:.24,v:'a',z:1.1,d:.13,g:.6})}if(e==='hurt'){K.n({f:1500+i*120,q:1.3,a:.002,d:.05,g:.9});snarl(K,.01,.17,.9,390+i*25)}if(e==='die'){snarl(K,0,.42,.9,320);puff(K,{t:.4,v:'u',z:1.1,d:.6,a:.1,g:.45})}}};
// 악기가 대신: 종족마다 악기 하나가 짧게 끊어 외친다. 마을 가락의 앞 네 음(도·솔·파·미)을 돌려 쓴다
const CRY=[0,7,5,3],TOOL={
 barb(K,t,s,d,g){horn(K,t,hz(48+s),d,g*1.1);K.n({t,f:260,q:1.2,a:.01,h:d*.6,d:.08,g:g*.5})},
 elf(K,t,s,d,g){K.n({t,f:hz(67+s)*2,q:2.4,a:.004,d:.05,g:g*.7});K.o({t:t+.008,w:'triangle',f:hz(67+s),a:.018,h:d*.7,d:.1,g:g*.7,r:.3});K.n({t:t+.01,f:hz(67+s),q:6,a:.02,h:d*.7,d:.08,g:g*.6})},
 fairy(K,t,s,d,g){I.mbox(K,t,hz(84+s),d,g*.8,{r:.5});K.m({t,f:hz(96+s),k:[1,2.76],d:.09,g:g*.18})},
 dwarf(K,t,s,d,g){I.anvil(K,t,200,.2,g*.35,{r:.3});I.taiko(K,t,hz(33+s),1,g*.35,{r:.2});K.m({t,f:hz(60+s),k:[1,1.5,2.98],d:d*1.6,g:g*.8})},
 wolf(K,t,s,d,g){for(const x of[1,1.5])K.o({t,w:'sawtooth',f:hz(38+s)*x,a:.012,h:d,d:.09,g:g*.45,lp:[500,1500,700],dr:2,fm:[.25,.5,d]});K.n({t,f:700,q:1,a:.004,h:d*.5,d:.06,g:g*.35})}};
const TUNE=(K,r,e,i)=>{const T=TOOL[r],n=CRY[i];if(e==='atk')T(K,0,n,.05,.8);if(e==='skill'){T(K,0,n,.05,.7);T(K,.12,n===7?12:7,.18,1)}if(e==='hurt'){T(K,0,n+1,.04,.9);T(K,.012,n,.05,.6)}if(e==='die'){T(K,0,3,.1,.8);T(K,.2,1,.1,.7);T(K,.42,-5,.45,.8)}};
const VDO={
 atk(K,r,i){const[z,f,v]=RV[r],e=1+i*.05;if(VST==='a')puff(K,{v:[v,'a','y',v][i],z,d:.12+i*.016,g:.9,a:.007,pop:.28});if(VST==='b')grunt(K,{f:f*e,v:['w'+v,'y'+v,'u'+v,'wa'][i],z,d:.1+i*.014,g:.8});if(VST==='c')GEAR[r](K,0,1)},
 skill(K,r,i){const[z,f,v]=RV[r];if(VST==='a'){puff(K,{v:'u',z,d:.13,a:.1,g:.35,up:1,hiss:.3});puff(K,{t:.2,v,z,d:.15+i*.02,a:.007,g:.95,pop:.3})}if(VST==='b'){puff(K,{v:'u',z,d:.05,a:.05,g:.3,up:1});grunt(K,{t:.09,f:f*(1.08+i*.05),v:['y'+v,'wa','u'+v,v+'a'][i],z,d:.19+i*.02,g:.95,br:1900})}if(VST==='c'){GEAR[r](K,0,1.2);GEAR[r](K,.11,.8)}},
 hurt(K,r,i){const[z,f,v]=RV[r];if(VST==='a'){puff(K,{v:['u','w','o','u'][i],z,d:.1,a:.003,g:1.1,pop:.45});puff(K,{t:.11+i*.01,v:'e',z,d:.1,a:.05,g:.28,up:1,hiss:.35})}if(VST==='b')grunt(K,{f:f*(1.14-i*.05),v:['uw','ow','yu','wo'][i],z,d:.12+i*.012,a:.004,g:.9,br:1200});if(VST==='c'){GEAR[r](K,0,.8);heart(K,.07,.9)}},
 die(K,r){const[z,f,v]=RV[r];if(VST==='a'){puff(K,{v:'o',z,d:.14,a:.003,g:1,pop:.45});puff(K,{t:.28,v:'u',z,d:.6,a:.12,g:.42,hiss:.28})}if(VST==='b'){grunt(K,{f:f*1.05,v:'ow',z,d:.17,a:.004,g:.9,br:1200});puff(K,{t:.3,v:'u',z,d:.55,a:.1,g:.36})}if(VST==='c'){GEAR[r](K,0,1.2);K.n({t:.34,w:'lowpass',f:420,a:.002,d:.12,g:1.8});body(K,.34,110,.1,.6);GEAR[r](K,.37,1);heart(K,.75,.7)}}};
const VN={atk:4,skill:4,hurt:4,die:1},VLV={h:{atk:.26,skill:.31,hurt:.36,die:.46},w:{atk:.26,skill:.32,hurt:.36,die:.46},g:{atk:.28,skill:.34,hurt:.38,die:.45},a:{atk:.3,skill:.34,hurt:.42,die:.5},b:{atk:.24,skill:.3,hurt:.36,die:.42},c:{atk:.36,skill:.38,hurt:.48,die:.55},e:{atk:.32,skill:.36,hurt:.42,die:.5},d:{atk:0,skill:0,hurt:0,die:0}};
for(const r in RV)for(const e in VN)for(let i=0;i<VN[e];i++)def('v.'+r+'.'+e+'.'+i,e==='die'?1.6:.7,1,K=>VST==='e'?KIND[r](K,e,i):VST==='g'?TUNE(K,r,e,i):VDO[e](K,r,i),.35);
const vlast={},VGAP={atk:1.5,skill:1.2,hurt:1.5,die:0};let fins=2; // 3타의 소리는 세 번에 한 번만
function vox(r,e,o){if(VST==='d'||e==='atk0'||e==='atk1')return;if(e==='atk2'){e='atk';if(++fins%3)return}const t=ctx?ctx.currentTime:0,l=vlast[e]||(vlast[e]={t:-9,i:0,any:0});if(t-l.t<VGAP[e])return;l.t=t;l.i=(l.i+1+(Math.random()*(VN[e]-1)|0))%VN[e];p('v.'+r+'.'+e+'.'+l.i,Object.assign({},o,{v:1}))}
const vnames=r=>VST==='d'?[]:Object.keys(VN).flatMap(e=>Array.from({length:VN[e]},(_,i)=>'v.'+r+'.'+e+'.'+i));
// 사람 목소리는 한 종족의 열세 마디가 이어진 파일 하나를 받아 잘라 쓴다. 받지 못하면 조용히 넘어간다
const vfile={},VSLOT={atk:[0,.45],skill:[1.8,.9],hurt:[5.4,.5],die:[7.4,1.3]};
const vclip=async n=>{const st=VST,[,r,e,i]=n.split('.'),k=st+'-'+r,dc=ctx||new OC(1,1,SR);if(!vfile[k]){vfile[k]=fetch(SND.base+'vox-'+k+'.mp3').then(q=>{if(!q.ok)throw Error(k);return q.arrayBuffer()}).then(a=>new Promise((ok,no)=>{const p=dc.decodeAudioData(a,ok,no);if(p&&p.catch)p.catch(no)}));vfile[k].catch(()=>{setTimeout(()=>delete vfile[k],8000)})}
  const b=await vfile[k],R=b.sampleRate,d=b.getChannelData(0),[t0,L]=VSLOT[e],a=Math.round((t0+i*L)*R),z=Math.min(d.length,Math.round(a+L*R)+Math.round(.03*R));let s=a,pk=0;for(let j=a;j<z;j++)pk=Math.max(pk,Math.abs(d[j]));while(s<z&&Math.abs(d[s])<pk*.03)s++;s=Math.max(a,s-60);let end=Math.min(z,s+Math.round((L-.03)*R));const o=dc.createBuffer(2,Math.max(1,end-s),R),g=VLV[st][e]*.9/(pk||1);for(let c=0;c<2;c++){const w=o.getChannelData(c);for(let j=0;j<w.length;j++)w[j]=d[s+j]*g*Math.min(1,j/50,(w.length-j)/600)}return o};
const yclip=async n=>{const[,r,i]=n.split('.'),dc=ctx||new OC(1,1,SR);if(!vfile.ally){vfile.ally=fetch(SND.base+'vox-w-ally.mp3').then(q=>{if(!q.ok)throw Error('ally');return q.arrayBuffer()}).then(a=>new Promise((ok,no)=>{const p=dc.decodeAudioData(a,ok,no);if(p&&p.catch)p.catch(no)}));vfile.ally.catch(()=>{setTimeout(()=>delete vfile.ally,8000)})}
  const b=await vfile.ally,R=b.sampleRate,d=b.getChannelData(0),a=Math.round(((r==='kaira'?4:0)+ +i)*.9*R),z=Math.min(d.length,a+Math.round(.92*R));let s=a,pk=0;for(let j=a;j<z;j++)pk=Math.max(pk,Math.abs(d[j]));while(s<z&&Math.abs(d[s])<pk*.03)s++;s=Math.max(a,s-60);const o=dc.createBuffer(2,Math.max(1,Math.min(z,s+Math.round(.87*R))-s),R),g=S[n].lv*.9/(pk||1);for(let c=0;c<2;c++){const w=o.getChannelData(c);for(let j=0;j<w.length;j++)w[j]=d[s+j]*g*Math.min(1,j/50,(w.length-j)/600)}return o};
// ── 맞는 반응 ── push 밀려남(세 벌), fly 날아감, land.종족 바닥에 떨어짐, up 일어남, stun 기절, free 풀림, break 구르기로 깸
// 주인공이 맞는 소리는 적을 때리는 소리보다 둔하고 어둡게 만든다. 때린 것인지 맞은 것인지 귀로 갈리게 하려는 것이다
const skid=(K,t,d,g)=>{K.n({t,f:[1500,620],q:.9,a:.012,h:d*.3,d:d*.7,g:g*1.1});K.n({t,w:'lowpass',f:[520,240],a:.01,h:d*.3,d:d*.6,g});for(let k=0;k<d*90;k++){const u=k/(d*90);K.n({t:t+u*d+K.r()*.006,f:900+K.r()*2100,q:2,a:.0006,d:.007+K.r()*.012,g:g*1.3*(1-u*.8)*K.r(),p:K.r()*.6-.3})}};
const thump=(K,t,f,g,k=1)=>{K.n({t,f:f*2.1,q:1.2,a:.0008,d:.07*k,g:g*2.2});K.n({t,w:'lowpass',f:[1500,260],a:.0008,d:.1*k,g:g*1.3});body(K,t,f,.1*k,g*.8);low(K,t,f*.45,.18*k,g)};
for(let i=0;i<3;i++)def('d.push'+i,.7,.84,K=>{thump(K,0,128-i*7,1.2);crack(K,.002,1000+i*120,.03,.5,4);skid(K,.035,.2+i*.02,.75)},.2);
// 약하게 맞을 때. 예전의 'hurt'는 소리의 93%가 200Hz 아래라 휴대폰에서 거의 들리지 않았다. 가운데 높이의 둔한 울림을 더해 바꾼다
const flinch=(K,i)=>{thump(K,0,136-i*8,1,.75);K.n({f:460-i*35,q:1.6,a:.0008,d:.055,g:2});crack(K,.002,950,.02,.4,3)};
for(let i=0;i<3;i++)def('d.flinch'+i,.4,.7,K=>flinch(K,i));def('hurt',.4,.7,K=>flinch(K,1));
def('d.fly',1.1,.95,K=>{thump(K,0,102,1.5,1.5);thump(K,.012,205,1,1.1);K.n({f:520,q:1.3,a:.0008,d:.1,g:2.2});tick(K,0,.8);crack(K,.003,1050,.09,1,9);K.n({t:.05,f:[420,1050,520],q:.8,a:.09,d:.26,g:1.1});K.n({t:.06,w:'highpass',f:2300,a:.08,d:.16,g:.18})},.4);
// 떨어질 때 종족마다 몸에 걸친 것이 다르게 울린다: 가죽과 뼈, 가벼운 가죽, 날개, 쇠사슬, 털가죽
const WEAR={barb:K=>{for(let k=0;k<4;k++)ringy(K,.02+k*.045,[540+k*60,980+k*90],7,.03,.7-k*.13);cloth(K,.03,.2,.4)},gunner:K=>{gnCoat(K,.02,.26,1);gnBelt(K,.03,6,.9);iron(K,.05,1046,.04,.35)},elf:K=>{cloth(K,.01,.22,.6);for(let k=0;k<3;k++)ringy(K,.04+k*.05,[820+k*110,1500],8,.022,.6)},fairy:K=>{cloth(K,.0,.18,.45);for(let k=0;k<6;k++)K.o({t:.02+k*.035,f:[2349,2794,3136,2637,2093,2349][k],a:.001,d:.12,g:.13-k*.012,r:.4})},dwarf:K=>{rings(K,.005,14,.5);K.m({t:.004,f:430,k:[1,1.52,2.31],d:.2,g:.35});rings(K,.14,7,.25)},wolf:K=>{cloth(K,.01,.26,.5);for(let k=0;k<4;k++)K.n({t:.05+k*.03,f:2600-k*250,q:2,a:.001,d:.03,g:.4})}},WGT={barb:92,gunner:122,elf:122,fairy:150,dwarf:78,wolf:98};
for(const r in WEAR)def('d.land.'+r,1.1,r==='fairy'?.72:.88,K=>{thump(K,0,WGT[r],1.4,1.25);WEAR[r](K);thump(K,.13,WGT[r]*1.15,.4);skid(K,.05,.22,.35);debris(K,.06,.4,8,800,.35)},.35);
def('d.up',.6,.34,K=>{cloth(K,0,.26,.8);K.n({t:.16,w:'lowpass',f:480,a:.004,d:.05,g:1.2});K.n({t:.27,w:'lowpass',f:560,a:.004,d:.05,g:.9})});
// 기절: 머리를 둔하게 얻어맞고, 세상이 멀어지며 귀가 먹먹하게 울린다. 울림은 풀리거나 깨면 그 자리에서 끊긴다
def('d.stun',1.6,.9,K=>{thump(K,0,112,1.5,1.3);ringy(K,0,[390,610,905],7,.12,1.7);low(K,0,46,.3,1);[[2217,.16],[2231,.14],[3322,.05]].forEach(([f,g])=>K.o({t:.03,f,a:.06,h:.35,d:.8,g}));K.n({t:.05,w:'lowpass',f:300,a:.1,h:.35,d:.6,g:.8});for(const t of[.3,.62])low(K,t,58,.13,1)},.7);
def('d.free',.6,.5,K=>{K.n({f:[700,1900],q:.8,a:.11,d:.03,g:1});K.n({t:.12,f:1500,q:.8,a:.0008,d:.03,g:.9});cloth(K,.1,.16,.5)});
def('d.break',.8,.8,K=>{tick(K,0,1);crack(K,.001,2300,.07,1.2,9);ringy(K,0,[720,1180,1890],5,.05,1.2);K.n({t:.01,f:[700,2100,900],q:.8,a:.06,d:.2,g:1.2});thump(K,.2,140,.5)},.3);
// ── 직업 스킬 ── 이름은 j.<직업><순서>. c 시작, h0~2 맞을 때마다(돌려 쓴다), e 가장 센 순간, x 그 기술에만 있는 순간
// 기본 스킬의 70% 세기라 수호자의 혼석 기술보다 작고 짧다. 같은 종족의 두 직업은 재료를 갈라 놓는다: 광전사 목과 심장, 파괴자 땅, 바람 궁수 바람, 그림자 사수 고요
const J3=(id,len,lv,fn,rev)=>{for(let i=0;i<3;i++)def('j.'+id+'.h'+i,len,lv,K=>fn(K,i),rev)};
const pulse=(K,t,g)=>{for(const[u,f,v]of[[0,92,1],[.13,78,.75]]){body(K,t+u,f,.09,g*v);K.n({t:t+u,f:310,q:1.6,a:.002,d:.06,g:g*v*1.6});low(K,t+u,48,.15,g*v)}};
const gust=(K,t,d,f,g,p)=>{K.n({t,f:[f*.5,f*1.5,f*.7],q:.8,a:d*.35,h:d*.15,d:d*.5,g,p:p||0});K.n({t,w:'highpass',f:2800,a:d*.4,d:d*.5,g:g*.25,p:-(p||0)})};
// 광전사 「핏빛 포효」: 심장이 크게 뛰고 피가 끓은 뒤, 목이 찢어지도록 포효하며 둘레를 밀쳐 낸다. x는 거세진 힘이 가라앉을 때
def('j.berserk1.c',.8,.6,K=>{pulse(K,0,1.5);for(let k=0;k<16;k++)K.n({t:.08+k*.02+K.r()*.008,f:520+K.r()*700,q:4,a:.002,d:.022,g:.35+k*.05});K.n({t:.1,f:[380,1250],q:1,a:.24,d:.04,g:1.1})},.2);
def('j.berserk1.e',1.7,.8,K=>{tick(K,0,.8);body(K,0,96,.2,1.4);low(K,0,44,.35,1);crack(K,.003,1050,.08,.9,8);warden(K,.01,.75,520,1180,43,1.7);growl(K,0,.7,1.3);K.n({t:.01,f:[700,1500,600],q:.6,a:.02,h:.2,d:.5,g:1.1,r:.4});rumble(K,.05,92,.6,.5)},.5);
J3('berserk1',.55,.66,(K,i)=>{body(K,0,140+i*10,.1,1.3);low(K,0,58,.15,.7);K.n({f:[1500,520],q:.7,a:.0008,d:.09,g:1.3});crack(K,.003,1300,.03,.7,4)},.2);
def('j.berserk1.x',.9,.36,K=>{pulse(K,0,1);K.n({t:.12,f:[900,420],q:.9,a:.09,d:.35,g:.7})},.2);
// 파괴자 「하늘 부수기」: 땅을 박차고 솟구쳐 잠깐 고요하다가 내리꽂고, 그 자리에서 땅이 길게 갈라져 나간다. h는 갈라지는 마디마다
def('j.crusher1.c',1,.52,K=>{body(K,0,112,.14,1.3);low(K,0,50,.2,.8);crack(K,.003,900,.09,.9,8);debris(K,.04,.35,12,900,.5);K.n({t:.03,f:[420,1400,2100],q:.8,a:.08,h:.06,d:.3,g:1.2});K.n({t:.04,w:'highpass',f:2600,a:.1,d:.25,g:.25})},.2);
def('j.crusher1.e',2.1,.76,K=>{tick(K,0,1.3);K.m({t:0,f:312,k:[1,1.47,2.09,2.83],d:.28,g:.6});body(K,0,80,.27,1.7);body(K,.022,148,.14,1.2);low(K,0,38,.55,1.2);crack(K,.002,1200,.12,1.5,14);K.n({w:'lowpass',f:[3800,260],a:.001,d:.45,g:1.1,r:.4});for(let k=0;k<11;k++)ringy(K,.09+k*.045,[300+k*14,620+k*20,1180],5,.035,1.1*(1-k/14));rumble(K,.08,80,.9,.6);debris(K,.15,1.2,24,850,.6)},.7);
J3('crusher1',.8,.72,(K,i)=>{tick(K,0,.7);ringy(K,0,[262+i*22,540+i*35,1050],4,.07,3);body(K,0,116-i*6,.12,1.2);low(K,0,50,.18,.8);crack(K,.002,1150,.07,1.1,8);debris(K,.05,.35,8,950,.45)},.3);
// 바람 궁수 「질풍 난사」: 바람을 타고 미끄러지며 짧은 바람 화살을 쏟는다. h는 쏠 때마다(시위 음은 쓰지 않고 바람과 마른 나무 소리로), e는 마지막 돌풍
def('j.wind1.c',1.3,.42,K=>{K.n({f:900,q:.8,a:.001,d:.05,g:1.2});gust(K,0,.42,1500,1.6,-.4);gust(K,.16,.6,1050,1.1,.4);cloth(K,.02,.35,.5);body(K,0,150,.08,.7)},.2);
J3('wind1',.4,.44,(K,i)=>{tick(K,0,.25);ringy(K,0,[640+i*70,1180+i*90],5,.022,1.1);K.n({t:.003,f:[2300-i*200,900],q:.8,a:.003,d:.1,g:1.6});K.n({f:330+i*25,q:1.3,a:.0008,d:.06,g:2.6});body(K,0,172+i*12,.05,.8)},.12);
def('j.wind1.e',1.4,.72,K=>{tick(K,0,.9);body(K,0,134,.14,1.3);low(K,0,54,.22,.8);K.n({f:[3000,800],q:.6,a:.001,d:.2,g:1.7});for(let k=0;k<3;k++)gust(K,.03+k*.09,.34,1700-k*330,1.1-k*.25,k%2?.5:-.5);crack(K,.003,2100,.06,.9,6)},.4);
// 그림자 사수 「숨죽인 한 발」: 숨을 들이켜고 세상이 조용해지며 심장만 뛴다. x는 다 모였을 때, e는 쏘는 순간(모으던 소리는 그 자리에서 끊긴다), h는 꿰뚫을 때마다
def('j.shadow1.c',2.6,.5,K=>{K.n({f:[600,1500],q:1.2,a:.26,d:.05,g:1.3});K.n({t:.05,w:'lowpass',f:[700,260],a:.3,h:1.1,d:.9,g:.55});[.16,.52,1.05,1.6,2.1].forEach((t,k)=>pulse(K,t,.8+k*.1));woody(K,.12,.34,300,.3)},.2);
def('j.shadow1.x',.6,.42,K=>{K.n({f:1700,q:7,a:.0008,d:.05,g:2});ringy(K,0,[1240,1970,2950],14,.07,1.1);K.n({t:.01,f:480,q:2,a:.002,d:.06,g:1.2})},.4);
def('j.shadow1.e',1.8,.8,K=>{tick(K,0,1.6);K.n({f:1350,q:.7,a:.0004,d:.035,g:2.6});body(K,0,118,.16,1.6);body(K,.008,232,.08,1.2);low(K,0,46,.36,1.1);crack(K,.001,2200,.03,1.4,6);K.n({t:.012,f:[4200,900],q:.7,a:.002,d:.26,g:1.3});K.n({t:.05,w:'lowpass',f:[900,240],a:.03,d:.9,g:.6,r:.7})},1.1);
J3('shadow1',.5,.74,(K,i)=>{tick(K,0,1);K.n({f:820-i*80,q:1.5,a:.0006,d:.045,g:1.8});body(K,0,152-i*10,.09,1.3);low(K,0,60,.13,.7);K.n({t:.012,f:[2400,1000],q:1,a:.002,d:.08,g:.8})},.25);
// ── 몬스터의 등급 ── r.s.<특성> 변종의 문장, r.c.<갈래><번호> 정예의 외침, r.w.<전설> 깨어남, r.d.<전설> 쓰러짐, r.u.mush 버섯 병사가 다시 일어남
// 문장은 늘 같은 「돌 두드림 두 번」으로 시작한다. 그 뒤 0.1초부터 무엇이 올지 재료로 알린다. 공격이 닿기 전에 알아들어야 하므로 낮은 소리에 기대지 않는다
const sign=(K,g=1)=>{for(const[t,f,v]of[[0,1180,1],[.065,1580,1.15]]){ringy(K,t,[f,f*1.5,f*2.24],16,.07,2.1*v*g);K.n({t,f:620,q:1.6,a:.0006,d:.035,g:1.5*v*g});tick(K,t,.2*g)}};
const SG={
 chill:K=>{for(let k=0;k<7;k++)K.m({t:.13+k*.045,f:[2410,3130,3890,4720,3520,5270,5630][k],k:[1,1.34],d:.22,g:.22,p:k%2?.4:-.4,r:.4});crack(K,.13,2700,.4,1.2,16);K.n({t:.13,f:[1500,3600],q:1.4,a:.3,d:.12,g:.6})},
 blast:K=>{K.n({t:.12,w:'highpass',f:3000,a:.05,h:.35,d:.12,g:.8});for(let k=0;k<26;k++)K.n({t:.12+.55*Math.pow(k/26,.8),f:1400+k*70+K.r()*900,q:2.5,a:.0005,d:.012,g:1+k*.05,p:K.r()-.5})},
 bind:K=>{woody(K,.13,.4,420,1.1);for(let k=0;k<3;k++)K.n({t:.14+k*.13,f:[900,1500],q:2,a:.07,d:.02,g:1.4});body(K,.54,190,.08,1.2);crack(K,.54,1500,.04,1,4)},
 pierce:K=>{for(let k=0;k<22;k++)K.n({t:.12+k*.014,f:1700+k*110,q:5,a:.001,d:.016,g:.8+k*.05});K.m({t:.44,f:2650,k:[1,1.41,1.93],d:.3,g:.55,r:.3});tick(K,.44,1)},
 ambush:K=>{for(let k=0;k<12;k++)K.n({t:.11+k*.013,f:2200+K.r()*2600,q:1.5,a:.001,d:.016,g:.9*K.r()+.3,p:K.r()-.5});snarl(K,.15,.34,3,430)},
 curse:K=>{ghost(K,.1,.7,1.5);for(let k=0;k<3;k++)ringy(K,.14+k*.17,[740-k*70,1110-k*105,1790-k*160],14,.12,1.4)},
 frenzy:K=>{for(let k=0;k<4;k++)snarl(K,.11+k*.11,.085,1.2+k*.2,560+k*60);K.n({t:.12,f:[700,1500],q:1,a:.35,d:.06,g:.8})},
 barrier:K=>{K.m({t:.12,f:560,k:[1,1.5,2.02,2.97],d:.55,g:.6,r:.4});K.n({t:.1,f:[800,2400],q:1.2,a:.14,d:.25,g:.9});body(K,.13,210,.08,1)},
 quake:K=>{for(const t of[.13,.34]){body(K,t,150,.12,1.5);low(K,t,56,.16,.7);crack(K,t+.003,1200,.07,1.1,7)}rumble(K,.15,170,.55,.7);debris(K,.18,.45,14,1500,.6)},
 pull:K=>{K.n({t:.11,f:[2600,520],q:1.3,a:.48,d:.05,g:1.9});K.n({t:.11,w:'highpass',f:2400,a:.44,d:.05,g:.4});for(let k=0;k<14;k++)K.n({t:.13+.46*Math.pow(k/14,.6),f:1900-k*70,q:4,a:.004,d:.012,g:.9,p:(k%2?1:-1)*(1-k/14)*.7})},
 twice:K=>{for(const[t,v]of[[.15,.75],[.3,.5]]){ringy(K,t,[1180,1770,2640],16,.06,2.1*v);ringy(K,t+.065,[1580,2370,3540],16,.06,2.3*v)}},
 vanish:K=>{K.n({t:.11,f:[2900,700],q:.8,a:.012,d:.26,g:1.8,p:-.3});K.n({t:.15,w:'highpass',f:4200,a:.02,d:.28,g:.7,p:.4});for(let k=0;k<6;k++)K.n({t:.17+k*.045,f:3200+k*500,q:6,a:.002,d:.03,g:.7-k*.08,p:k%2?.6:-.6})}};
const SLV={chill:0.44,blast:0.45,bind:0.59,pierce:0.52,ambush:0.79,curse:0.41,frenzy:0.52,barrier:0.38,quake:0.74,pull:0.44,twice:0.65,vanish:0.42};
for(const k in SG)def('r.s.'+k,1.1,SLV[k],K=>{sign(K);SG[k](K)},.3);
// 정예의 외침 세 갈래: 성난 것(rage), 무리를 부르는 것(call), 꾀를 부리는 것(trick)
for(let i=0;i<2;i++){def('r.c.rage'+i,.6,.52,K=>{warden(K,0,.3,560+i*70,1320+i*120,38,1.4);snarl(K,.02,.24,1.1,500+i*60);body(K,0,170,.07,.7)},.2);
 def('r.c.call'+i,.75,.5,K=>{warden(K,0,.13,480+i*50,1080+i*90,34,1.3);warden(K,.17,.32,640+i*50,1500+i*110,44,1.5);K.n({t:.18,f:[900,1500],q:1.4,a:.1,d:.2,g:.6,r:.5})},.4);
 def('r.c.trick'+i,.5,.46,K=>{K.n({f:[2400+i*300,3300],q:1.5,a:.03,h:.05,d:.13,g:1.2});for(let k=0;k<5;k++)K.n({t:.03+k*.04,f:880+i*120+k*90,q:6,a:.002,d:.026,g:1.6})},.2)}
// 전설. 곰: 잠에서 깬 큰 숨과 흙, 낮은 으르렁. 메아리: 같은 소리가 세 번 되돌아온다. 버섯: 갓이 부풀어 톡톡 터지는 젖은 소리
const boing=(K,t,f,g)=>{K.n({t,f,q:5,a:.002,d:.05,g:g*2});K.n({t:t+.004,f:f*2.2,q:3,a:.001,d:.02,g})};
def('r.w.bear',2.4,.92,K=>{K.n({f:[380,900,420],q:1,a:.32,d:.2,g:1.6});debris(K,.05,.6,16,1000,.6);tick(K,.5,.6);body(K,.5,86,.24,1.4);low(K,.5,42,.45,1);warden(K,.52,.95,330,760,23,1.7);growl(K,.5,1,1.8);rumble(K,.55,84,1,.6)},.8);
def('r.d.bear',2.2,.9,K=>{warden(K,0,.5,300,660,17,1.4);thump(K,.52,88,1.7,1.7);crack(K,.523,1000,.12,1.2,10);rumble(K,.56,76,.8,.7);debris(K,.6,.9,20,900,.6);K.n({t:1.05,f:[620,300],q:.9,a:.12,d:.6,g:.8})},.6);
const ECH=(K,t,g,m)=>{glassy(K,t,m,.32,g);K.n({t,f:1100*m,q:4,a:.001,d:.09,g:1.5*g,r:.5});body(K,t,260*m,.06,.8*g)};
def('r.w.echo',2.6,.84,K=>{[[0,1.2],[.42,.8],[.84,.55],[1.26,.35]].forEach(([t,g],i)=>ECH(K,t,g,.62));swell(K,0,500,1800,.4,.8,1.5);ghost(K,.3,1.3,.8);low(K,0,60,.3,.8)},1.4);
def('r.d.echo',2.4,.88,K=>{ECH(K,0,1.2,.62);ECH(K,.2,1,.62);ECH(K,.34,.8,.62);tick(K,.46,1.3);crack(K,.46,2700,.3,1.8,24);glassy(K,.462,.8,.5,1.3);body(K,.46,150,.16,1.3);low(K,.46,52,.3,.9);for(let k=0;k<20;k++)K.o({t:.6+K.r()*1,f:2300+K.r()*3600,a:.001,d:.09,g:.2,p:K.r()*1.4-.7,r:.5})},1.2);
def('r.w.mush',2,.84,K=>{for(let k=0;k<9;k++)boing(K,.02+k*.06-k*k*.0012,320+k*55,.8+k*.06);body(K,.5,118,.17,1.4);low(K,.5,50,.3,.9);K.n({t:.5,f:[1800,600],q:.7,a:.004,d:.3,g:1.3});for(let k=0;k<5;k++)warden(K,.68+k*.13,.09,520+(k%2)*130,1250+(k%2)*260,40,1.2)},.5);
def('r.u.mush',1.2,.52,K=>{for(let k=0;k<6;k++)boing(K,k*.045,360+k*75,.9);K.n({t:.27,f:[1700,700],q:.7,a:.003,d:.18,g:1.3});body(K,.27,140,.11,1.2);for(let k=0;k<3;k++)warden(K,.38+k*.11,.08,600+(k%2)*130,1400,42,1.1)},.4);
def('r.d.mush',2,.88,K=>{warden(K,0,.3,560,1240,26,1.1);for(let k=0;k<8;k++)boing(K,.1+k*.07,760-k*58,1);thump(K,.68,112,1.3,1.3);K.n({t:.68,w:'lowpass',f:[2600,400],a:.003,d:.5,g:1.3});for(let k=0;k<18;k++)K.n({t:.75+K.r()*.8,f:1300+K.r()*1800,q:3,a:.001,d:.02,g:.5*K.r(),p:K.r()-.5})},.5);
// 능력치 창의 「추천대로 찍기」: 구슬 넷이 자리에 톡톡 들어간다
def('path',.7,.34,K=>{for(let k=0;k<4;k++){K.n({t:k*.055,f:1500+k*160,q:3,a:.0006,d:.02,g:1});K.m({t:k*.055,f:[1175,1319,1568,2349][k],k:[1,2.01],d:k===3?.3:.1,g:k===3?.4:.24,r:.2})}},.3);
// ── 큰 기술(혼석 문장) ── b.r0~2 몇째 단추가 빛나는지, b.out 못 쓰고 꺼짐, b.go 누른 순간, b.e.<종족><번호> 큰 기술이 터짐, b.k.<재료> 문장에 따른 재료, b.pair 이름 있는 짝
// 빛나는 소리는 적의 예고(두드림, 미끄러지는 경고음)와 반대로 만든다: 부드럽게 부풀어 오르는 따뜻한 울림 두 음이 위로. 셋째 단추일수록 높다
const warmBell=(K,t,f,d,g)=>{[[1,1,1],[2.01,.55,.7],[3.02,.22,.45],[4.1,.1,.3]].forEach(([m,v,k])=>K.o({t,f:f*m,a:.006,d:d*k,g:g*v,r:.5}));K.n({t,f:f*3,q:4,a:.002,d:.03,g:g*1.2})};
[0,3,7].forEach((q,i)=>def('b.r'+i,1.3,.5,K=>{const f=hz(midi('a4')+q);K.n({f:[500,2600],q:1,a:.16,d:.06,g:1.1});K.n({t:.02,w:'highpass',f:3800,a:.14,d:.1,g:.25});warmBell(K,.05,f,.28,.5);warmBell(K,.17,f*1.5,.75,.75);for(let k=0;k<5;k++)K.n({t:.2+k*.07+K.r()*.02,f:1700+K.r()*1500,q:4,a:.0006,d:.014,g:.7*(1-k*.14),p:K.r()-.5})},.6));
def('b.out',.6,.32,K=>{K.n({f:[1500,420],q:1,a:.02,d:.3,g:1});warmBell(K,0,330,.2,.3)});
def('b.go',.5,.62,K=>{K.n({f:[700,3600],q:.9,a:.1,d:.03,g:1.7});K.n({t:.1,w:'highpass',f:2600,a:.0006,d:.05,g:1});crack(K,.1,2000,.05,1.4,6);body(K,.1,180,.07,1.2);warmBell(K,.1,880,.2,.35)},.3);
// 야만전사 0 회전 베기: 제 몸보다 큰 도끼가 한 바퀴. 1 대지 강타: 땅이 통째로 뒤집힌다. 2 광폭화: 온몸이 터지듯 포효한다
const axe=(K,t,g)=>{K.m({t,f:380,k:[1,1.47,2.09,2.83,3.9],d:.2,g:.4*g,r:.4});tick(K,t,1.1*g);K.n({t,f:[3600,1400],q:1.4,a:.001,d:.14,g:1.2*g})};
def('b.e.barb0',1.5,.66,K=>{K.n({f:[500,1500,460],q:.7,a:.03,h:.05,d:.24,g:1.7,p:-.4});axe(K,0,.6);body(K,0,120,.15,1.4);low(K,0,50,.24,.9);crack(K,.003,1300,.06,1.1,6);rumble(K,.04,95,.3,.35)},.5);
def('b.s.barb0',.8,.56,K=>{K.n({f:[1500,560],q:.7,a:.002,h:.03,d:.2,g:1.6});axe(K,0,.45);body(K,0,134,.12,1.3);low(K,0,54,.18,.8);crack(K,.003,1400,.04,1,4)},.4);
def('b.l.barb0',2.2,.8,K=>{axe(K,0,1.1);body(K,0,94,.26,1.7);body(K,.02,185,.14,1.2);low(K,0,41,.5,1.2);crack(K,.003,1250,.14,1.4,13);K.n({t:.01,f:[2400,600],q:.6,a:.002,h:.03,d:.35,g:.9,r:.5});rumble(K,.06,88,.7,.5);debris(K,.12,.7,14,1100,.5)},.9);
def('b.e.barb1',2.6,.82,K=>{tick(K,0,1.3);body(K,0,76,.3,1.8);body(K,.025,140,.17,1.3);low(K,0,36,.65,1.3);crack(K,.002,1050,.24,1.6,20);K.n({w:'lowpass',f:[4400,260],a:.001,d:.6,g:1.2,r:.5});rumble(K,.1,76,1.3,.8);debris(K,.25,1.6,34,900,.75)},.9);
def('b.e.barb2',2.4,.8,K=>{tick(K,0,.9);body(K,0,92,.24,1.5);low(K,0,41,.5,1.1);warden(K,.01,.5,470,1080,46,1.8);growl(K,0,.45,1.5);K.n({f:[600,1700,500],q:.6,a:.03,h:.25,d:.3,g:1.2,r:.5});K.n({t:.02,w:'lowpass',f:[3200,900],a:.02,h:.2,d:.3,g:.8});pulse(K,.62,1.3);pulse(K,1.02,1);rumble(K,.05,88,.9,.5)},.8);
def('b.s.barb1',.9,.62,K=>{ringy(K,0,[300,630,1150],5,.07,2);body(K,0,122,.13,1.3);low(K,0,50,.2,.9);crack(K,.002,1200,.07,1.1,7);debris(K,.04,.4,9,1000,.5)},.4);
def('b.s.barb2',.7,.6,K=>{K.n({f:[2200,700],q:.8,a:.001,d:.07,g:1.4});tick(K,0,.7);body(K,0,138,.12,1.4);low(K,0,54,.17,.8);ringy(K,0,[440,860,1500],7,.05,1.4);crack(K,.002,1400,.04,1,4)},.3);
// 문장의 재료. 터지는 순간 위에 얹힌다
const BK={
 fire:K=>{K.n({w:'lowpass',f:[1200,5200,800],a:.03,h:.1,d:.6,g:1.6});K.n({f:[700,1500,500],q:.7,a:.02,h:.1,d:.5,g:1.1});for(let k=0;k<30;k++)K.n({t:.08+K.r()*.9,f:1500+K.r()*2600,q:2,a:.0006,d:.014,g:1.1*K.r(),p:K.r()*1.4-.7})},
 ice:K=>{for(let k=0;k<9;k++)K.m({t:k*.028,f:[2410,3130,3890,4720,3520,5270,5630,4300,6100][k],k:[1,1.34],d:.2,g:.3,p:k%2?.5:-.5,r:.4});crack(K,0,2600,.25,1.3,14);K.n({f:[1300,3400],q:1.3,a:.28,d:.1,g:.8});tick(K,.7,1.3);crack(K,.7,2800,.2,2,24);glassy(K,.704,.95,.45,1.2);body(K,.7,210,.08,1.3);for(let k=0;k<14;k++)K.o({t:.78+K.r()*.6,f:2400+K.r()*3800,a:.001,d:.08,g:.2,p:K.r()*1.4-.7,r:.4})},
 thunder:K=>{bolt(K,0,1);K.n({t:.13,w:'highpass',f:2400,a:.0004,d:.02,g:1.8});crack(K,.13,3200,.1,1.5,12);for(let k=0;k<20;k++)K.n({t:.2+K.r()*.5,w:'highpass',f:3400,a:.0004,d:.006,g:K.r(),p:K.r()-.5})},
 blood:K=>{for(let k=0;k<3;k++){const t=k*.07;K.n({t,f:[4200-k*500,1500],q:1.2,a:.001,d:.07,g:1.8,p:(k-1)*.6});K.n({t:t+.01,f:680-k*60,q:1.6,a:.002,d:.08,g:1.7})}K.n({t:.2,f:[900,380],q:1.1,a:.03,d:.35,g:1});pulse(K,.34,1)},
 stone:K=>{for(const t of[0,.1,.22]){ringy(K,t,[420,790,1390],5,.09,2);body(K,t,160,.1,1.3);crack(K,t,1500,.05,1.1,6)}debris(K,.1,.9,26,1500,.9)},
 wind:K=>{K.n({f:[2900,600,1700],q:.8,a:.04,h:.12,d:.5,g:1.9,p:-.4});K.n({t:.06,f:[900,2500,700],q:.9,a:.14,d:.5,g:1.4,p:.4});K.n({w:'highpass',f:3400,a:.08,d:.45,g:.45})},
 dark:K=>{ghost(K,0,1.1,2);for(let k=0;k<3;k++)ringy(K,k*.09,[620-k*60,930-k*90,1500-k*140],14,.2,1.5);K.n({f:[1800,300],q:1,a:.004,d:.4,g:1.3})},
 leaf:K=>{woody(K,0,.35,360,1.2);for(let k=0;k<18;k++)K.n({t:.05+k*.03,f:2200+K.r()*2400,q:1.6,a:.002,d:.03,g:.9*(1-k*.04),p:K.r()-.5});warmBell(K,.1,660,.6,.45);warmBell(K,.2,990,.6,.35)}};
// 기획팀의 뒷말에 맞춘 넷: 중력(끌어모은 뒤 0.2초에 내려침), 그림자(같은 타격이 흐려지며 0.28초마다 두 번 더), 서리는 얼었다가 0.7초에 깨진다, 맹독(끓고 터지는 거품), 거인(몸이 불어나며 뼈와 살이 우두둑)
Object.assign(BK,{
 grav:K=>{K.n({f:[3000,480],q:1.2,a:.17,d:.03,g:2});for(let k=0;k<10;k++)K.n({t:.18*Math.pow(k/10,.6),f:1900-k*90,q:4,a:.003,d:.012,g:1,p:(k%2?1:-1)*(1-k/10)*.8});body(K,.2,150,.17,1.6);ringy(K,.2,[250,515,980],4,.16,2.4);low(K,.2,40,.35,1);K.n({t:.2,f:[1300,300],q:.8,a:.001,d:.4,g:1.4,r:.5})},
 twin:K=>{for(let k=0;k<3;k++){const t=k*.28,g=[1,.75,.52][k],p=[0,-.6,.6][k];K.n({t,f:[2600-k*500,900-k*150],q:1.3,a:.002,d:.1,g:2*g,p,r:.3+k*.3});ringy(K,t,[720-k*90,1290-k*160],10,.08,1.6*g);K.n({t,f:480-k*50,q:1.8,a:.001,d:.07,g:1.6*g})}ghost(K,.05,1,.8)},
 venom:K=>{K.n({w:'highpass',f:2600,a:.03,h:.15,d:.6,g:.1});for(let k=0;k<13;k++){const t=.01+k*.055+K.r()*.02,f=420+K.r()*620;K.n({t,f,q:7,a:.004,d:.05,g:3.4*(1-k*.045),p:K.r()-.5});K.n({t:t+.012,f:f*1.7,q:7,a:.003,d:.025,g:1.3*(1-k*.045)})}K.n({f:[900,500],q:1,a:.004,d:.14,g:1.5})},
 giant:K=>{for(let k=0;k<7;k++)K.n({t:k*.045,f:1300-k*110,q:3,a:.0006,d:.03,g:1.5});K.n({f:[1100,320],q:1.5,a:.25,h:.1,d:.35,g:2});body(K,.33,140,.2,1.5);ringy(K,.33,[205,395,770],4,.22,2.2);low(K,.33,38,.4,1);warden(K,.36,.4,300,640,20,1.2)}});
const BLV={grav:.72,twin:.66,venom:.6,giant:.72,fire:.6,ice:.72,thunder:.82,blood:.85,stone:.8,wind:.6,dark:.62,leaf:.5};
for(const k in BK)def('b.k.'+k,1.8,BLV[k],BK[k],.5);
// 이름 있는 짝: 가장 큰 기술이라는 표시로, 큰 북과 넓은 두 음이 뒤를 받친다
def('b.pair',2.8,.62,K=>{I.taiko(K,0,58,1,.9);I.taiko(K,.18,58,.7,.7);for(const[f,g]of[[220,.9],[330,.8],[440,.6]])warmBell(K,.02,f,1.6,g*.5);I.choir(K,.05,220,.9,.2,{a:.12});I.choir(K,.05,330,.9,.16,{a:.12});K.n({t:.02,w:'highpass',f:3000,a:.01,d:.9,g:.3,r:.6})},1.4);
// ── 등불의 맹세 ── swear 맹세할 때, break 깨질 때, done 이뤘을 때. 셋 모두 같은 등불(쇠고리, 불꽃)과 같은 두 음(레, 라)으로 이어진다
// 맹세는 두 음이 열린 채 끝나고, 깨지면 그 두 음이 눌려 아래로 꺼지고, 이루면 위로 이어져 닫힌다. 승리 음악과 같은 라장조라 이어 붙여도 어긋나지 않는다
const lampRing=(K,t,g)=>{K.m({t,f:1480,k:[1,1.52,2.31],d:.12,g:.3*g});K.m({t:t+.07,f:1240,k:[1,1.52,2.31],d:.16,g:.24*g});K.n({t,f:2600,q:3,a:.0006,d:.012,g:.8*g})};
const flameUp=(K,t,d,g)=>{K.n({t,w:'lowpass',f:[500,2600,900],a:d*.25,h:d*.15,d:d*.6,g:1.5*g});K.n({t,f:[420,1100,600],q:.8,a:d*.2,h:d*.1,d:d*.6,g:1.1*g});for(let k=0;k<d*16;k++)K.n({t:t+.05+K.r()*d,f:1500+K.r()*2200,q:2.5,a:.0006,d:.01,g:.8*g*K.r(),p:K.r()-.5})};
def('vow.swear',2.4,.6,K=>{lampRing(K,0,1);K.n({t:.18,f:2100,q:1.5,a:.001,d:.02,g:1});flameUp(K,.2,.7,.8);body(K,.24,120,.1,.7);warmBell(K,.3,hz(midi('d4')),1.1,.75);warmBell(K,.62,hz(midi('a4')),1.4,.8);I.choir(K,.34,hz(midi('d4')),.9,.2,{a:.25});I.choir(K,.62,hz(midi('a4')),.8,.16,{a:.25})},1.2);
def('vow.break',1.1,.7,K=>{crack(K,0,2100,.05,1.2,8);ringy(K,0,[930,1460,2380],9,.06,1.5);K.n({t:.03,f:[1700,380],q:.9,a:.004,d:.28,g:1.7});K.n({t:.03,w:'lowpass',f:[1600,300],a:.004,d:.3,g:1});for(const[t,n,g]of[[.05,'a4',.5],[.2,'d4',.45]])K.o({t,f:hz(midi(n)),w:'triangle',a:.004,d:.13,g,lp:[1200,350]});K.n({t:.36,w:'highpass',f:2600,a:.05,d:.4,g:.1})},.3);
def('vow.done',3.4,.72,K=>{lampRing(K,0,.7);flameUp(K,.02,1.2,1.2);body(K,.05,110,.16,1);low(K,.05,55,.3,.7);['d4','a4','d5','f#5'].forEach((n,i)=>warmBell(K,.08+i*.16,hz(midi(n)),i===3?1.8:1.1,[.7,.7,.7,.8][i]));for(const[n,g]of[['d4',.2],['a4',.18],['d5',.14],['f#5',.1]])I.choir(K,.5,hz(midi(n)),1.4,g,{a:.3});for(let k=0;k<8;k++)K.o({t:.75+k*.09+K.r()*.03,f:hz(midi(['d6','a6','f#6','d7'][k%4])),a:.002,d:.25,g:.07*(1-k*.08),p:K.r()-.5,r:.6})},1.6);
// ── 마을을 지키는 밤 ── 마을의 종은 도와 솔. 싸움 음악의 으뜸음과 같아서 종을 치면 곧바로 음악이 이어받는다
// 길목은 재료로 구별한다: n 북문은 나무, e 동문은 쇠, s 남쪽 담장은 돌. 알림, 맞음, 무너짐이 모두 같은 재료를 쓴다
const townBell=(K,t,g,d)=>{const f=261.6;[[.5,.5,1.3],[1,.8,1],[1.2,.5,.75],[1.5,.4,.65],[2,.6,.6],[2.52,.26,.4],[3.01,.22,.32],[4.1,.14,.2],[5.35,.08,.12]].forEach(([m,v,k])=>{K.o({t,f:f*m*.9988,a:.002,d:d*k,g:g*v*.42,r:.5});K.o({t,f:f*m*1.0012,a:.002,d:d*k*.95,g:g*v*.36,r:.5})});K.n({t,f:1450,q:1.3,a:.0006,d:.022,g:g*2});K.n({t,f:540,q:1.4,a:.0006,d:.05,g:g*1.6});body(K,t,130,.09,.6*g)};
const handBell=(K,t,n,g)=>{const f=hz(midi(n));[[1,1,.2],[2.4,.5,.1],[4.5,.3,.05]].forEach(([m,v,d])=>K.o({t,f:f*m,a:.001,d,g:g*v*.6,r:.25}));K.n({t,f:f*3.1,q:2,a:.0005,d:.01,g:g*1.5})};
const GATE={
 n:{bell:'g5',rap:(K,t,g)=>{ringy(K,t,[410,690,1130],7,.05,1.9*g);K.n({t,f:1500,q:1,a:.0005,d:.012,g:.9*g});body(K,t,150,.05,.6*g)},fall:(K,t,g)=>{crack(K,t,950,.3,1.5*g,16);woody(K,t+.05,.5,300,.6*g);for(let k=0;k<6;k++)ringy(K,t+.25+k*.09+K.r()*.05,[360+K.r()*200,640+K.r()*200],8,.05,1.1*g*(1-k*.11))}},
 e:{bell:'c6',rap:(K,t,g)=>{iron(K,t,520,.16,1.2*g);K.n({t,f:2700,q:1.4,a:.0005,d:.014,g:1.1*g});body(K,t,190,.04,.5*g)},fall:(K,t,g)=>{for(let k=0;k<6;k++)iron(K,t+[0,.09,.2,.36,.5,.72][k],430+K.r()*260,.28,1.1*g*(1-k*.12));gritty(K,t,.6,.7*g,3000)}},
 s:{bell:'d#5',rap:(K,t,g)=>{K.n({t,f:760,q:1.8,a:.0006,d:.035,g:2.2*g});K.n({t,f:2100,q:1.6,a:.0005,d:.012,g:.8*g});debris(K,t+.02,.16,7,1500,.8*g);body(K,t,120,.06,.7*g)},fall:(K,t,g)=>{rumble(K,t,120,.8,1.1*g);crack(K,t,620,.4,1.7*g,20);debris(K,t+.12,1,30,1100,1.1*g)}}};
def('nw.watch',1.9,.6,K=>{for(const t of[0,.16,.32,.8,.96,1.12]){ringy(K,t,[830,1270,2050],15,.05,2);K.n({t,f:1700,q:1.4,a:.0004,d:.01,g:1.2,r:.3})}},.9);
def('nw.bell',6.2,.9,K=>{townBell(K,0,1,1.5);townBell(K,1.05,1,1.5);townBell(K,2.1,1.25,3)},2.2);
def('nw.wave',2.2,.72,K=>{rumble(K,0,240,1.5,1);for(let k=0;k<22;k++)body(K,.05+k*.062+K.r()*.03,230+K.r()*150,.05,.5+.35*Math.sin(Math.PI*k/22));growl(K,.15,.8,1);growl(K,.5,.9,.8);I.taiko(K,0,60,1,.3)},.9);
def('nw.last',3.2,.86,K=>{rumble(K,0,220,2.3,1.1);for(let k=0;k<34;k++)body(K,.05+k*.06+K.r()*.03,210+K.r()*140,.06,.55+.5*Math.sin(Math.PI*k/34));growl(K,.1,1.5,1.5);growl(K,.7,1.2,1);for(const t of[0,.45,.9])I.taiko(K,t,52,1,.4);I.brass(K,.9,hz(midi('c3')),1.1,.22);I.brass(K,.9,hz(midi('g3')),1.1,.2);I.brass(K,.9,hz(midi('c#4')),1.1,.12)},1.4);
for(const g in GATE){const G=GATE[g];
 def('nw.w.'+g,1.9,.7,K=>{for(const t of[0,.17])handBell(K,t,G.bell,.8);for(const[t,v]of[[.42,.7],[.78,.85],[1.1,1]])G.rap(K,t,v);rumble(K,.3,150,1.1,.45)},.5);
 def('nw.urge.'+g,.75,.74,K=>{for(const t of[0,.11,.22])handBell(K,t,G.bell,1);G.rap(K,.02,.9);G.rap(K,.24,1.1)},.25);
 def('nw.gate.'+g,.35,.3,K=>{G.rap(K,0,1);K.n({t:0,f:480,q:1.2,a:.0008,d:.05,g:1.1})});
 def('nw.brk.'+g,2,.88,K=>{tick(K,0,1);body(K,0,170,.2,1.2);low(K,0,55,.2,.35);G.fall(K,.01,1.5);rumble(K,.1,190,.9,.6)},.7)}
def('nw.mend',.9,.38,K=>{for(const t of[0,.26]){iron(K,t,880,.1,.8);K.n({t,f:620,q:1.4,a:.0006,d:.03,g:1.6});ringy(K,t,[430,720],7,.04,1)}},.3);
def('nw.pour',2.2,.78,K=>{K.n({f:[500,1500,700],q:.8,a:.12,h:.2,d:.4,g:1.1});for(let k=0;k<16;k++){const f=240+K.r()*300;K.o({t:.05+k*.045+K.r()*.02,f:[f,f*1.5],a:.004,d:.035,g:.3})}K.n({t:.42,w:'highpass',f:[2400,4200],a:.02,h:.35,d:1,g:1});K.n({t:.42,w:'lowpass',f:[1900,500],a:.004,d:.3,g:1.6});body(K,.42,120,.12,.9);gritty(K,.45,1.1,.9,3600)},.5);
def('nw.fire',.7,.6,K=>{K.n({w:'lowpass',f:[1900,380],a:.004,d:.22,g:1.6});crack(K,0,1500,.16,1.3,9);body(K,0,120,.09,.9);K.n({t:.05,f:[900,350],q:.8,a:.02,d:.35,g:.8})},.2);
def('nw.lose',3.6,.74,K=>{K.n({f:[1700,240],q:.7,a:.01,h:.12,d:.8,g:1.5});K.n({t:.35,w:'highpass',f:[4200,2600],a:.03,h:.2,d:1.2,g:.55});body(K,0,95,.2,1);crack(K,.1,1300,.9,.9,16);townBell(K,1,.42,1.5);I.choir(K,.95,hz(midi('c4')),1.2,.16,{a:.4});I.choir(K,.95,hz(midi('g3')),1.2,.16,{a:.4})},1.8);
// 새벽: 마을 노래의 첫 마디가 장조로 돌아오고, 종이 마지막으로 한 번 울린다
def('nw.win',5.6,.8,K=>{townBell(K,0,.8,2);flameUp(K,.05,1,.8);[['c5',.25,.3],['g5',.57,.3],['f5',.89,.3],['e5',1.21,.62],['d5',1.85,.3],['c5',2.17,1.6]].forEach(([n,t,d])=>{const f=hz(midi(n));I.brass(K,t,f/2,d,.2);I.brass(K,t,f,d,.13);I.flute(K,t,f*2,d,.1)});[['c3',.25,.9],['a2',1.21,.6],['g2',1.85,.3],['c3',2.17,1.6]].forEach(([n,t,d])=>I.bass(K,t,hz(midi(n)),d,.35));for(const n of['c4','e4','g4'])I.choir(K,2.17,hz(midi(n)),1.6,.16,{a:.15});I.taiko(K,2.17,60,1,.6);I.cym(K,2.17,1,1,.2);townBell(K,2.17,.9,2.4)},2);
def('nw.swing',.8,.62,K=>{whoosh(K,0,420,.16,.5);tick(K,.12,1);body(K,.12,150,.13,1.4);iron(K,.12,470,.16,1);crack(K,.13,1300,.1,1,8);low(K,.12,62,.18,.5)},.3);
S['nw.gate']=S['nw.gate.n'];S['nw.brk']=S['nw.brk.n'];
// ── 직업 스킬, 나머지 여섯 길 ── 요정·드워프·늑대인간. 새로 u는 고유 능력이 터지는 순간이다. 자주 나므로 짧고 작게, 방패로 막아 냄만 크게
// 한 종족의 두 길은 재료로 갈린다: 별의 마도사 유리와 별빛, 숲의 인도자 잎과 나무 / 룬 기술자 달군 쇠와 김, 산의 방패 두꺼운 철판과 바위 / 달의 포식자 목과 이빨, 서리 송곳니 얼음
const starBit=(K,t,n,g,d=.22)=>{const f=hz(midi(n));[[1,1,1],[2.76,.35,.5],[5.4,.12,.3]].forEach(([m,v,k])=>K.o({t,f:f*m,a:.001,d:d*k,g:g*v*.5,r:.5}));K.n({t,f:Math.min(9000,f*3),q:2,a:.0005,d:.01,g:g*1.1})};
const leafy=(K,t,d,g)=>{for(let k=0;k<d*110;k++){const u=k/(d*110);K.n({t:t+u*d+K.r()*.008,f:1500+K.r()*2600,q:1.8,a:.001,d:.01+K.r()*.016,g:g*Math.sin(Math.PI*Math.min(1,u+.12))*(.4+K.r()*.8),p:K.r()-.5})}};
const icy=(K,t,d,n,g)=>{for(let k=0;k<n;k++){const u=Math.pow(k/n,1.4),f=1500+K.r()*2300;ringy(K,t+u*d+K.r()*.006,[f,f*1.71,f*2.6],16,.03,g*(1-.6*u)*(.6+K.r()*.6))}};
const plateHit=(K,t,f,d,g)=>{K.m({t,f,k:[1,1.36,1.93,2.71,3.52,4.8],d,g:.42*g,r:.35});K.n({t,f:f*3.4,q:1.1,a:.0005,d:.03,g:1.6*g});body(K,t,f*.42,.09,1.1*g)};
const steamy=(K,t,d,g)=>{K.n({t,w:'highpass',f:[2200,4200],a:.012,h:d*.25,d:d*.7,g:.8*g});K.n({t,f:[1700,1100],q:.8,a:.01,h:d*.2,d:d*.6,g:.8*g})};
const clawRip=(K,t,g,p)=>{for(let k=0;k<3;k++)K.n({t:t+k*.016,f:[2700-k*350,900],q:1.2,a:.002,d:.06,g:1.5*g,p});crack(K,t+.004,1500,.05,1*g,7);body(K,t,165,.06,.8*g)};
const biteDown=(K,t,g)=>{ringy(K,t,[680,1150,1790],7,.035,2*g);tick(K,t,.7*g);crack(K,t+.004,850,.04,1.2*g,6);body(K,t,135,.09,1.1*g)};
// 별의 마도사 「유성우」: 모은 별 조각이 머리 위로 흩어져 오르고, 별이 하나씩 떨어진다. h는 별이 땅에 닿을 때마다, e는 마지막 큰 별
def('j.astral1.c',1.3,.46,K=>{['e6','b6','e7','g#6','b6','e7'].forEach((n,i)=>starBit(K,.02+i*.055,n,.8-i*.05,.28));K.n({t:.03,f:[900,3200],q:1,a:.3,d:.1,g:.9});K.n({t:.4,f:[4200,1500],q:1.3,a:.17,d:.05,g:1.1});K.n({f:620,q:1.2,a:.001,d:.05,g:1});body(K,0,170,.07,.6)},.7);
J3('astral1',.8,.48,(K,i)=>{tick(K,0,.6);starBit(K,0,['b5','e6','g#5'][i],1.1,.2);body(K,0,150+i*12,.09,1.2);K.n({f:700,q:1.2,a:.0006,d:.06,g:1.9});crack(K,.005,2300,.07,.8,6)},.4);
def('j.astral1.e',2,.68,K=>{tick(K,0,1.1);body(K,0,105,.2,1.5);body(K,.01,210,.12,1.2);low(K,0,48,.32,.9);K.n({f:[2600,500],q:.7,a:.001,d:.22,g:1.5});['e5','b5','e6','g#6'].forEach((n,i)=>starBit(K,.005+i*.018,n,.9,.6));for(let k=0;k<9;k++)starBit(K,.18+k*.07+K.r()*.03,['e7','b6','g#6'][k%3],.22*(1-k*.07),.2);crack(K,.005,2600,.14,1.1,12)},1);
def('j.astral1.x',.9,.28,K=>['b6','g#6','e6'].forEach((n,i)=>starBit(K,i*.09,n,.6-i*.12,.3)),.7);
def('j.astral1.u',.8,.3,K=>['e6','g#6','b6'].forEach((n,i)=>starBit(K,i*.055,n,.7+i*.15,i===2?.35:.12)),.5);
// 숲의 인도자 「걷는 숲」: 날개로 날아올라, 내려앉은 자리에서 뿌리와 꽃이 솟는다. h는 꽃밭이 감쌀 때마다, x는 잎이 가라앉을 때
def('j.grove1.c',1.1,.46,K=>{for(let k=0;k<7;k++){K.n({t:k*.052,f:640+k*50,q:1.2,a:.008,d:.03,g:1.7-k*.12,p:k%2?.3:-.3})}leafy(K,.04,.5,1.1);gust(K,.02,.4,900,.9,0)},.25);
def('j.grove1.e',1.9,.7,K=>{body(K,0,128,.15,1.3);low(K,0,56,.22,.6);K.n({f:520,q:1.3,a:.001,d:.08,g:1.9});woody(K,.02,.42,250,.85);for(let k=0;k<7;k++)ringy(K,.04+k*.05+K.r()*.015,[420+k*46,760+k*70,1290],8,.04,1.3*(1-k*.08));leafy(K,.08,.8,1.3);warmBell(K,.1,hz(midi('g4')),.6,.13);warmBell(K,.22,hz(midi('d5')),.7,.12)},.7);
J3('grove1',.55,.44,(K,i)=>{ringy(K,0,[390+i*55,710+i*70,1240],8,.05,1.7);K.n({f:560+i*40,q:1.5,a:.0008,d:.05,g:1.5});leafy(K,.01,.16,1.1)},.25);
def('j.grove1.x',1,.3,K=>{leafy(K,0,.6,1);ringy(K,.02,[330,600],8,.05,.8)},.4);
def('j.grove1.u',.8,.32,K=>{leafy(K,0,.18,1.6);ringy(K,.02,[520,940],9,.045,1.9);warmBell(K,.04,hz(midi('g5')),.3,.22)},.4);
// 룬 기술자 「룬 과열」: c는 망치를 던질 때(0.18초), e는 망치가 꽂혀 룬이 달아오를 때, h는 이어서 포탑이 몰아 쏠 때마다, x는 식으며 김을 뿜을 때
def('j.runist1.c',.6,.5,K=>{body(K,0,150,.06,.8);iron(K,0,520,.08,.8);for(const t of[.02,.09,.16])K.n({t,f:[700,1700,800],q:1,a:.025,d:.05,g:1.4});K.n({f:560,q:1.4,a:.001,d:.05,g:1.2})},.15);
J3('runist1',.4,.5,(K,i)=>{tick(K,0,.8);iron(K,0,640+i*75,.07,1.1);K.n({f:[1900,700],q:.9,a:.0006,d:.06,g:2});body(K,0,178+i*10,.06,1)},.15);
def('j.runist1.e',1.5,.76,K=>{tick(K,0,1.2);iron(K,0,300,.34,1.4);ringy(K,0,[600,980,1620],8,.045,1.6);body(K,0,96,.2,1.6);body(K,.005,190,.12,1.1);low(K,0,46,.3,.8);K.n({w:'lowpass',f:[4600,500],a:.001,d:.24,g:1.3});crack(K,.004,1500,.12,1.2,12);for(let k=0;k<34;k++)K.n({t:.08+k*.022+K.r()*.006,f:1000+k*50+K.r()*500,q:4,a:.001,d:.02,g:.75*(1-k/40)});steamy(K,.06,.5,.35)},.4);
def('j.runist1.x',1.1,.34,K=>{steamy(K,0,.8,1);iron(K,.02,760,.06,.5);iron(K,.2,690,.05,.35)},.3);
def('j.runist1.u',.6,.34,K=>{iron(K,0,560,.09,1.1);ringy(K,0,[700,1180],8,.03,1.2);steamy(K,.03,.22,.6)},.2);
// 산의 방패 「방패 돌격」: 철판을 세우고 땅을 밀며 나아간다. h는 밀쳐 낼 때마다, e는 마지막에 들이받을 때, x는 방패를 내려놓을 때. u 막아 냄은 여섯 가운데 가장 크고 또렷하다
def('j.bulwark1.c',1.3,.56,K=>{plateHit(K,0,262,.16,1);thump(K,.09,120,.8);for(let k=0;k<4;k++)thump(K,.2+k*.13,132+k*6,.6);skid(K,.12,.55,.75)},.25);
J3('bulwark1',.6,.68,(K,i)=>{plateHit(K,0,300+i*32,.1,1);K.n({f:520,q:1.3,a:.0008,d:.06,g:1.8});body(K,0,112+i*8,.1,1)},.25);
def('j.bulwark1.e',2,.82,K=>{tick(K,0,1.2);plateHit(K,0,196,.42,1.3);body(K,0,84,.24,1.6);body(K,.012,172,.14,1.2);low(K,0,42,.4,1);crack(K,.002,1050,.13,1.4,14);rumble(K,.05,130,.6,.6);debris(K,.1,.8,18,1000,.7)},.6);
def('j.bulwark1.x',.8,.34,K=>{plateHit(K,0,236,.1,.8);thump(K,.05,118,.6)},.25);
def('j.bulwark1.u',1.5,1,K=>{tick(K,0,1.6);K.m({t:0,f:523,k:[1,1.5,2.01,2.76,3.76,5.1],d:.6,g:.5,r:.5});K.m({t:.004,f:784,k:[1,2.01,3.02],d:.4,g:.3,r:.5});plateHit(K,0,262,.2,1.1);K.n({f:1500,q:.8,a:.0004,d:.05,g:2.6});K.n({t:.01,f:[2800,900],q:.7,a:.003,d:.2,g:1});body(K,0,118,.13,1.2);low(K,0,52,.2,.7)},.7);
// 달의 포식자 「굶주린 달」: 목이 끓고 이빨이 드러난 뒤 쉬지 않고 할퀸다. h는 할퀼 때마다, e는 마지막 한 입, x는 숨을 고를 때
def('j.feral1.c',.9,.56,K=>{snarl(K,0,.5,1.5,430);growl(K,0,.5,.45);biteDown(K,0,.5);K.n({f:[420,1300],q:1,a:.3,d:.05,g:.8})},.25);
J3('feral1',.4,.48,(K,i)=>{clawRip(K,0,1,i===1?.25:-.25);K.n({f:480+i*50,q:1.5,a:.0008,d:.045,g:1.6})},.12);
def('j.feral1.e',1.5,.78,K=>{clawRip(K,0,1.1,-.3);clawRip(K,.05,1.1,.3);biteDown(K,.11,1.5);body(K,.11,180,.14,1.4);low(K,.11,50,.2,.3);snarl(K,.13,.5,1.5,470);growl(K,.12,.6,.45);warden(K,.12,.4,560,1240,41,1.3)},.45);
def('j.feral1.x',.9,.32,K=>{for(const[t,g]of[[0,1],[.26,.7]]){K.n({t,f:[700,1300],q:1,a:.08,d:.05,g});K.n({t:t+.1,f:[900,500],q:1,a:.03,d:.09,g:.9*g})}},.15);
def('j.feral1.u',.6,.52,K=>{biteDown(K,0,1.2);snarl(K,.03,.22,1.4,520)},.15);
// 서리 송곳니 「얼음 사냥」: 찬바람을 끌고 뛰어들어 자리를 얼린다. h는 언 적이 깨질 때마다, x는 얼음이 녹아 부서질 때, u는 적이 얼어붙을 때
def('j.rime1.c',.9,.46,K=>{thump(K,0,140,.7);gust(K,.01,.42,1300,1.5,0);icy(K,.06,.4,10,.6);K.n({t:.02,w:'highpass',f:4200,a:.14,d:.2,g:.35})},.3);
def('j.rime1.e',1.8,.76,K=>{tick(K,0,1.1);body(K,0,112,.16,1.4);low(K,0,50,.25,.8);K.n({f:760,q:1.1,a:.0008,d:.08,g:1.9});crack(K,.002,2100,.2,1.4,18);icy(K,.01,.6,22,1.3);K.n({t:.02,f:[3600,1500],q:.7,a:.004,d:.3,g:1})},.7);
J3('rime1',.7,.66,(K,i)=>{tick(K,0,1);ringy(K,0,[980+i*120,1660+i*160,2700],10,.05,2);body(K,0,150+i*10,.08,1.1);K.n({f:620,q:1.4,a:.0006,d:.05,g:1.6});icy(K,.015,.28,9,1.1)},.35);
def('j.rime1.x',1.2,.3,K=>{icy(K,0,.8,14,1);debris(K,.05,.6,8,2400,.4)},.5);
def('j.rime1.u',.6,.34,K=>{icy(K,0,.14,8,1.2);ringy(K,.1,[860,1430,2290],14,.07,1.6);K.n({t:.1,f:560,q:1.5,a:.0008,d:.04,g:1})},.3);
// ── 처치 소리 ── 때리는 소리는 낮고 단단한 「쿵」, 쓰러지는 소리는 가볍게 터지고 흩어지는 「팍, 사르르」. 몇 마리가 함께 쓰러졌는지 귀로 알 수 있게 한다
// k.pop: 한 마리에 한 번, 조금씩 어긋나게 이어진다. k.three: 셋째에서 한 덩이로 터지고 우수수 흩어진다. k.six: 여섯째에서 땅이 울리고 길게 쏟아진다
for(let i=0;i<4;i++)def('k.pop'+i,.6,.66,K=>{const f=[1050,1300,1160,1450][i];K.n({t:.004,f:[f*1.5,f*.75],q:.8,a:.004,d:.06,g:2});K.n({t:.004,f:f*2.6,q:.8,a:.002,d:.03,g:.7});K.n({t:.03,f:[f*1.9,f*1.1],q:1.1,a:.02,d:.12,g:1.1,r:.2});debris(K,.035,.2,16,f*1.35,1.5)},.3);
def('k.three',1.2,.68,K=>{K.n({f:[2300,650],q:.6,a:.004,d:.12,g:2.1});K.n({w:'highpass',f:3400,a:.003,d:.05,g:.35});body(K,0,185,.13,1);K.n({t:.02,f:[1500,600],q:.7,a:.02,d:.24,g:1.6,r:.3});crack(K,.01,1500,.2,1,16);debris(K,.06,.5,40,1500,1.9)},.6);
def('k.six',2.2,.86,K=>{K.n({f:[2500,500],q:.5,a:.005,d:.2,g:2.3});K.n({w:'highpass',f:3200,a:.004,d:.08,g:.4});body(K,0,125,.2,1.4);low(K,.002,54,.42,.9);K.n({t:.02,f:[1300,380],q:.6,a:.02,d:.45,g:1.9,r:.5});crack(K,.01,1500,.36,1.1,28);debris(K,.08,1,80,1400,2);debris(K,.3,1.2,30,2300,1.1);K.n({t:.12,f:[700,1900],q:.8,a:.12,d:.5,g:.9,r:.6})},1.1);
// 수호자: 몸집과 재질이 다른 포효 열한 가지
const roar=(n,g,fn,rev)=>def('roar.'+n,rev?3.4:3,g,fn,rev||1.8),beast=(K,t,f,z,d,g,o)=>{voice(K,Object.assign({t,f:[f*.8,f*1.35,f*1.2,f*.6],d,v:'yaaw',z,g,b:.5,j:1.2,jr:40,rough:[31,.8],br:2600,a:.09,s:.55,dr:3,r:.5,q:.7},o));K.o({t,f:[f*.5,f*.72,f*.34],w:'sawtooth',a:.1,h:d*.4,d:d*.5,g:g*.4,lp:[180,700,150],dr:2,r:.3})};
roar('golem',.95,K=>{K.m({f:92,k:[1,1.41,2.2,3.1,4.6],a:.1,d:1.8,g:.36,r:.5});for(let k=0;k<26;k++)K.o({t:k*.05,f:[130+K.r()*60,90],w:'square',d:.06,g:.14,lp:900});beast(K,.15,46,1.7,1.5,.5,{b:.7});gritty(K,.1,1.4,.25,500)});
roar('crys',.75,K=>{voice(K,{f:[900,1700,1500,800],d:1.1,v:'iei',z:.7,g:.4,b:.5,j:1.5,jr:60,rough:[47,.8],br:6000,r:.7,q:.8});for(let k=0;k<20;k++)K.o({t:.1+K.r(),f:2200+K.r()*3800,d:.12,g:.1,p:K.r()-.5,r:.8});for(let k=0;k<14;k++)K.n({t:k*.05,f:3000,q:4,d:.02,g:.4,p:(k%2-.5)})},2.6);
roar('root',.9,K=>{for(let k=0;k<22;k++)K.o({t:k*.06+K.r()*.03,f:[95+K.r()*70,70],w:'sawtooth',d:.05,g:.22,lp:700,q:4});beast(K,.1,52,1.6,1.7,.5,{b:1.1,v:'ooau'});K.n({f:[300,900,200],q:1,a:.7,d:1,g:.4,r:.4})});
roar('tide',.88,K=>{voice(K,{f:[70,120,105,55],d:1.9,v:'uoau',z:1.6,g:.6,b:.2,j:.8,rough:[9,.6],r:.8});K.o({f:[160,320,240,110],a:.4,d:1.4,g:.2,vib:[4,14],r:.8});for(let k=0;k<16;k++){const f=130+K.r()*300;K.o({t:k*.1,f:[f,f*1.8],d:.09,g:.2,p:K.r()-.5,r:.5})}},2.8);
roar('dragon',1,K=>{beast(K,0,58,1.65,2.2,.6);beast(K,.08,83,1.4,1.9,.35,{p:.4});beast(K,.05,43,1.9,2.1,.4,{p:-.4});K.n({w:'lowpass',f:[400,3000,500],a:.5,d:1.4,g:.4,r:.3})},2.4);
roar('sand',.8,K=>{for(let k=0;k<3;k++)voice(K,{t:k*.12,f:[84,95,70],d:1.6,v:'aoa',z:1.2,g:.24,b:1.6,p:(k-1)*.6,r:.8,rough:[21,.6]});K.n({f:[900,3400,700],q:.9,a:.7,d:1.1,g:.5});K.n({w:'highpass',f:5500,a:.6,d:1,g:.16})},2.6);
roar('storm',.8,K=>{voice(K,{f:[620,1500,1350,900],d:1,v:'eia',z:.85,g:.5,b:.6,j:1.6,jr:70,rough:[38,.7],br:7000,r:.6,q:.7,s:.5});beast(K,.5,90,1.3,1.2,.4);K.n({t:.9,w:'highpass',f:1800,d:.05,g:.6});boom(K,.93,40,.4,.9)},2.2);
roar('dull',.85,K=>{for(const[x,p]of[[1,0],[1.5,.5],[1.02,-.5]])voice(K,{f:[88*x,98*x,74*x],d:1.7,v:'oau',z:1.15,g:.26,b:.7,p,r:1,a:.2});K.m({f:180,d:1.6,g:.2,r:.6});for(let k=0;k<4;k++)K.m({t:.1+k*.14,f:700+K.r()*500,d:.14,g:.14})},2.8);
roar('abyss',.85,K=>{for(let k=0;k<7;k++)voice(K,{t:k*.09,f:[110+k*37,150+k*31,95+k*20],d:1.3,v:'uiw',z:.9+k*.08,g:.12,b:1.2,p:(k-3)*.3,r:1,a:.6,s:.85});K.o({f:[42,66,30],w:'sawtooth',a:.8,d:1,g:.4,lp:[150,600,100],dr:3})},3);
roar('doom',1,K=>{voice(K,{f:[92,150,140,74],d:1.8,v:'yaaw',z:1.08,g:.45,b:.3,dr:2.5,r:.7,a:.05,s:.6});voice(K,{t:.01,f:[46,75,70,37],d:1.9,v:'yaaw',z:1.35,g:.42,b:.4,dr:3,r:.7,rough:[24,.6],p:-.3});voice(K,{t:.03,f:[118,190,176,95],d:1.7,v:'yaaw',z:1.02,g:.2,b:.3,r:.9,p:.4});I.toll(K,0,55,2,.3,{});boom(K,0,34,.5,1)},3);
// 몬스터 울음: 몸집 셋
def('m.small',.35,.3,K=>voice(K,{f:[420,620,330],d:.2,v:'iw',z:.6,g:.6,b:.4,rough:[52,.6],r:.1}),.3);def('m.mid',.5,.34,K=>voice(K,{f:[150,215,120],d:.32,v:'ya',z:1.15,g:.6,b:.6,rough:[36,.75],dr:2,r:.15}),.3);def('m.big',.8,.42,K=>beast(K,0,64,1.6,.55,.6),.4);
// 대화할 때 나는 옹알이: 사람마다 목소리가 다르다. [몸집, 높이, 거칠기, 빠르기(초)]
// ── 11층의 소리: 보스 「천막촌의 목자 바르단」 ── 목소리와 지팡이의 종은 한 몸이다. 종이 먼저 울리고 사람이 양을 부른다
// 체력이 절반 아래가 되면 하얀 것이 목까지 번진다. 그때는 종이 울리지 않고(막힌 쇳소리뿐) 목소리의 가운데가 비어 바람만 남는다
const staffBell=(K,t,g,d)=>{const f=349.2;[[.5,.55,1.2],[1,1,1],[1.19,.4,.7],[2.01,.6,.55],[2.74,.4,.35],[4.07,.22,.2]].forEach(([m,v,k])=>K.o({t,f:f*m,a:.0015,d:d*k,g:g*v*.4,r:.4}));K.n({t,f:1900,q:1.4,a:.0006,d:.02,g:g*1.8});K.n({t,f:760,q:1.3,a:.0006,d:.045,g:g*1.4})},
 bleat=(K,t,f,d,g,p)=>voice(K,{t,f:[f*1.06,f,f*.9],d,v:'ee',z:.7,g,b:.25,j:.4,jr:12,rough:[15,.75],a:.03,s:.8,r:.5,p});
def('sh.bell',1.9,.8,K=>{staffBell(K,0,1,1.2);staffBell(K,.17,.55,.8);body(K,0,150,.07,.6)},1);
roar('shepherd',.64,K=>{body(K,0,96,.2,1.3);low(K,0,50,.3,.6);staffBell(K,.02,.8,1.3);
 voice(K,{t:.28,f:[96,128,121,84],d:1.45,v:'oeo',z:1.42,g:.62,b:.28,j:.7,jr:18,a:.07,s:.7,dr:1.6,r:.6});voice(K,{t:.29,f:[48,64,60,42],d:1.5,v:'oeo',z:1.6,g:.34,b:.3,dr:2.5,r:.6,rough:[22,.4],a:.07,s:.7});
 bleat(K,1.25,330,.34,.2,-.6);bleat(K,1.5,390,.3,.17,.55);bleat(K,1.78,300,.4,.17,.15);K.n({t:.3,f:[500,900,420],q:.8,a:.4,d:1.1,g:.35,r:.4})},2.2);
roar('shepherd2',.72,K=>{body(K,0,96,.2,1.3);low(K,0,46,.35,.8);iron(K,.02,349,.05,.9);K.n({t:.02,f:760,q:1.3,a:.0006,d:.05,g:1.4});
 voice(K,{t:.25,f:[104,122,96,70],d:.8,v:'oea',z:1.42,g:.6,b:.7,j:1.4,jr:34,rough:[27,.7],a:.05,s:.6,dr:3,r:.5});
 K.n({t:.7,f:[420,1500,2600],q:1.6,a:.8,d:.25,g:1.1,r:.5});K.n({t:.7,f:[900,2600,4600],q:2,a:.85,d:.2,g:.6,p:.4});
 voice(K,{t:1.05,f:[88,94,80],d:1,v:'uou',z:1.42,g:.3,b:1.8,j:1.6,jr:40,a:.3,s:.8,r:.8});for(let k=0;k<20;k++)K.n({t:.9+K.r()*1,f:2600+K.r()*3000,q:4,a:.002,d:.02,g:.35,p:K.r()*1.4-.7})},2.2);
// 게임이 이미 부르고 있었지만 소리가 없던 이름들
// m.knock: 가까운 나무를 마디로 두드리는 「똑」. 몬스터 「네 번째 노크」의 예고와 천막 두드리기. miss: 등불이 훅 꺼지고 숨을 참는다. bell: 작은 종 한 번(장례 행렬, 확인)
def('m.knock',.6,.9,K=>{tick(K,0,.35);body(K,0,300,.085,1.5);body(K,.001,560,.05,1.1);body(K,.001,980,.03,.5);K.n({f:760,q:1.6,a:.001,d:.05,g:1.1,r:.35})},.5);
def('miss',.9,.4,K=>{K.n({f:[1500,420],q:.9,a:.012,d:.17,g:1.5});K.n({t:.02,w:'highpass',f:3200,a:.01,d:.09,g:.4});puff(K,{t:.24,v:'a',z:.8,d:.16,a:.09,g:.4,up:1,hiss:.4})},.5);
def('bell',2,.42,K=>{staffBell(K,0,.8,1.4)},1.2);
// zap: 맵의 벼락 돌과 기절 돌이 터질 때
def('zap',1.1,.95,K=>{tick(K,0,.5);crack(K,0,2100,.14,2,18);K.n({f:[2600,900],q:.8,a:.001,d:.16,g:2});for(let k=0;k<26;k++)K.n({t:.01+k*.012+K.r()*.006,f:1100+K.r()*2600,q:1.8,a:.001,d:.016,g:2.6*(1-k/30),p:(K.r()-.5)*.6});K.o({f:98,w:'square',a:.004,h:.14,d:.1,g:.3,lp:[2600,900]});body(K,0,190,.07,.7);low(K,0,62,.12,.15)},.4);
// ── 이어진 1층: 고장의 바람과 소리 ── a.<고장><번호>는 드문드문 들리는 한 번의 소리
const chirp=(K,t,f,n,g,p)=>{for(let k=0;k<n;k++)K.o({t:t+k*.085+K.r()*.02,f:[f*(1+K.r()*.1),f*1.28,f*(.95+K.r()*.1)],a:.006,d:.05,g:g*(.7+K.r()*.5),p,r:.5})},
 frog=(K,t,f,n,g,p)=>{for(let k=0;k<n;k++)K.n({t:t+k*.034,f:f*(1+.12*Math.sin(k/n*3.1)),q:9,a:.003,d:.018,g:g*2.4*Math.sin(Math.PI*(k+.6)/(n+.2)),p,r:.4})};
def('a.town0',1.4,.26,K=>{for(const t of[0,.42,.62])ringy(K,t,[1850,2960,4400],9,.03,.5);K.n({t:0,f:900,q:1,a:.001,d:.03,g:.4,r:.7})},1.2);
def('a.town1',1.4,.2,K=>{chirp(K,0,2500,4,.3,.2);chirp(K,.6,2350,3,.22,.3)},.8);
def('a.plain0',1.6,.24,K=>{chirp(K,0,2150,5,.35,0);chirp(K,.75,2380,4,.28,.1)},.7);
def('a.plain1',1.6,.22,K=>{for(let k=0;k<3;k++)chirp(K,k*.42,2100+k*160,2,.35,0)},.7);
def('a.plain2',1.8,.2,K=>{for(let k=0;k<26;k++)K.n({t:k*.055+(k%9>5?.05:0),f:3500,q:12,a:.004,d:.02,g:.8*Math.sin(Math.PI*k/26),r:.2})},.4);
def('a.forest0',1.6,.26,K=>{for(const[t,d]of[[0,.16],[.34,.5]])K.o({t,f:[390,410,385],a:.05,h:d*.5,d:d*.5,g:.5,r:.9});K.n({t:.34,f:400,q:4,a:.08,d:.4,g:.3,r:.9})},1.4);
def('a.forest1',1.3,.26,K=>{for(let k=0;k<7;k++)voice(K,{t:k*.11+K.r()*.04,f:[260+K.r()*160,300+K.r()*150],d:.08,v:'ie',z:.72,g:.35,b:.3,rough:[40,.6],a:.01,p:K.r()*.3,r:.9})},1.1);
def('a.forest2',.9,.28,K=>{crack(K,0,1500,.07,1,8);body(K,.01,300,.05,.6);debris(K,.08,.4,12,2400,.5)},.9);
def('a.swamp0',1.3,.28,K=>{frog(K,0,520,13,1,0);frog(K,.62,490,11,.8,.05)},.8);
def('a.swamp1',1.5,.26,K=>{frog(K,0,300,20,1.1,0);frog(K,.85,710,8,.5,.5)},.9);
def('a.swamp2',1,.28,K=>{for(let k=0;k<4;k++)K.o({t:k*.09,f:[150+k*60,320+k*90],a:.012,d:.09,g:.5,r:.6});K.n({t:.36,f:[900,400],q:1,a:.004,d:.12,g:.6,r:.5})},.9);
// ── 몰아서 터뜨리는 싸움 ── pull 모으기, hold 묶기, ripe 고리가 금빛(지금 터뜨릴 때), pop 터짐, fuse 터지는 적의 심지, boom 그 폭발
// 터짐은 낮고 넓게, 바로 뒤의 쓰러지는 소리(k.*)는 밝고 흩어지게. 두 소리가 한 덩이로 「펑, 와르르」가 된다
def('ct.pull',.9,.62,K=>{K.n({f:[420,900,2300],q:.9,a:.3,d:.05,g:2});K.n({w:'highpass',f:2600,a:.3,d:.04,g:.35});for(let k=0;k<12;k++)K.n({t:.32*Math.pow(k/12,.6),f:900+k*90,q:3,a:.002,d:.014,g:.7+k*.05,p:(k%2?1:-1)*(1-k/12)*.8});body(K,.335,150,.1,1.2);K.n({t:.335,f:[1500,600],q:.8,a:.001,d:.07,g:1.1})},.35);
def('ct.hold',.8,.62,K=>{K.n({f:[2200,800],q:1,a:.05,d:.08,g:1.1});for(const[t,p]of[[.1,-.5],[.15,.5],[.2,0]]){iron(K,t,520+t*900,.06,.6);K.n({t,f:900,q:1.6,a:.001,d:.03,g:1.4,p})}body(K,.2,170,.09,1.3)},.35);
[['b5'],['b5','e6'],['b5','e6','g#6']].forEach((L,i)=>def('ct.ripe'+i,.8,.3+i*.05,K=>L.forEach((n,k)=>{starBit(K,k*.06,n,.9,.26);K.n({t:k*.06,f:2600,q:1.4,a:.001,d:.02,g:.3})}),.6));
def('ct.pop0',.7,.62,K=>{K.n({f:[1700,600],q:.7,a:.001,d:.07,g:2});body(K,0,190,.09,1.3);crack(K,.002,1500,.05,.8,6)},.3);
def('ct.pop1',1,.8,K=>{K.n({f:[2100,420],q:.6,a:.001,d:.13,g:2.2});body(K,0,150,.15,1.5);low(K,0,62,.18,.45);K.n({t:.01,f:[800,300],q:.7,a:.01,d:.2,g:1.2,r:.3});crack(K,.003,1300,.09,.9,9)},.5);
def('ct.pop2',1.7,.95,K=>{K.n({f:[2600,300],q:.5,a:.001,d:.2,g:2.4});body(K,0,118,.24,1.6);low(K,0,48,.4,.85);K.n({t:.012,f:[700,220],q:.6,a:.015,d:.42,g:1.8,r:.4});crack(K,.003,1100,.16,1.1,14);rumble(K,.04,84,.5,.6)},.8);
def('ct.fuse',.75,.4,K=>{for(let k=0;k<44;k++)K.n({t:k*.0102+K.r()*.004,f:2100+k*46+K.r()*700,q:2.2,a:.0008,d:.012,g:.5+k*.018,p:K.r()*.3-.15});K.n({f:[900,2000],q:1.6,a:.42,d:.03,g:.5})},.2);
def('ct.boom',1.9,.95,K=>{tick(K,0,.8);K.n({f:[2400,260],q:.5,a:.002,d:.26,g:2.4});body(K,0,104,.26,1.6);low(K,0,44,.46,1);K.n({w:'lowpass',f:[3600,300],a:.004,d:.5,g:1.3,r:.4});crack(K,.004,1000,.2,1.2,16);debris(K,.1,.8,30,1200,1);for(let k=0;k<22;k++)K.n({t:.12+K.r()*.8,f:1700+K.r()*2600,q:3,a:.001,d:.014,g:.5*(1-k/24),p:K.r()-.5})},.9);
// 혼석이 둘레로 터지는 순간. 게임이 부르던 이름인데 소리가 없었다
def('nat.might.x',1.1,.8,K=>{K.n({f:[2300,500],q:.7,a:.001,d:.12,g:2});body(K,0,165,.13,1.3);icy(K,.02,.3,6,.3);debris(K,.05,.35,12,2600,.5)},.6);
// ── 모은 몬스터가 무기 ── el.* 는 터지는 소리(ct.pop) 위에 얹히는 여섯 재료. 재료만이 아니라 시간의 모양으로 구별한다
// 독: 젖게 퍽, 뒤에 안개가 오래 끓는다 / 불: 확 부풀고 장작처럼 튄다 / 짐승: 짧은 울부짖음 뒤 발소리가 양옆으로 달아난다
// 독+불: 안개를 들이마시고 불이 붙어 이어 터진다(ct.boom이 잇달아) / 독+짐승: 젖은 터짐, 병든 짐승이 문다(bite.psn) / 불+짐승: 짖으며 불붙어 달려가 하나에게 잇달아 터진다(bite.fire)
const wet=(K,t,g,p=0)=>{K.n({t,f:[1500,420],q:1.1,a:.002,d:.075,g:g*1.9,p});for(let k=0;k<5;k++)K.n({t:t+.012+k*.016+K.r()*.008,f:700+K.r()*900,q:3.2,a:.002,d:.022,g:g*(1-k*.13),p:p+K.r()*.4-.2});body(K,t,170,.07,g*.55)},
 boil=(K,t,d,n,g)=>{for(let k=0;k<n;k++){const u=k/n,f=300+K.r()*520;K.o({t:t+u*d+K.r()*.03,f:[f,f*1.65],a:.007,d:.04,g:g*(1-u*.75)*(.5+K.r()*.6),p:K.r()*1.4-.7,r:.3})}},
 flame=(K,t,d,g)=>{K.n({t,f:[500,1500,700],q:.7,a:d*.12,d:d*.85,g:g*1.3});K.n({t,w:'lowpass',f:[900,300],a:d*.1,d:d*.8,g:g*.9});for(let k=0;k<d*26;k++)K.n({t:t+.05+K.r()*d,f:1300+K.r()*2600,q:2.4,a:.0006,d:.007+K.r()*.012,g:g*(.4+K.r()*.9),p:K.r()*1.2-.6})},
 paws=(K,t,p,g,n)=>{for(let k=0;k<n;k++){const u=k/n;for(const x of[0,.045])K.n({t:t+k*.125+x+K.r()*.008,f:260-x*900,q:1.5,a:.001,d:.03,g:g*(1-u*.8)*2,p:p*(.25+.75*u),r:u*.3});K.n({t:t+k*.125,f:1500,q:1.4,a:.001,d:.012,g:g*(1-u*.8)*.7,p:p*(.25+.75*u)})}},
 yelp=(K,t,f,p,g)=>voice(K,{t,f:[f,f*1.12,f*.8],d:.13,v:'ao',z:.95,g,b:.35,rough:[f*.5,.7],a:.008,br:1500,p,r:.2}),
 bang=(K,t,f,g,p=0)=>{K.n({t,f:[2200,340],q:.6,a:.001,d:.11,g:g*2,p});K.n({t,f,q:1.3,a:.001,d:.1,g:g*2.2,p});crack(K,t,1500,.05,g*.7,5)};
def('el.psn',2.1,.62,K=>{wet(K,0,1.3);wet(K,.07,.7,.4);K.n({t:.08,f:[3400,2300,2900],q:1.1,a:.12,h:.5,d:1.1,g:.42});boil(K,.16,1.5,24,.55)},.4);
def('el.fire',1.6,.72,K=>{bang(K,0,150,1.1);low(K,0,52,.34,.9);K.n({t:.02,w:'lowpass',f:[1100,1500,350],a:.14,h:.25,d:.75,g:1.3});flame(K,.03,1.15,.6)},.4);
def('el.beast',1.6,.85,K=>{body(K,0,180,.08,.9);snarl(K,0,.2,1.2,520);yelp(K,.05,310,-.4,.5);yelp(K,.13,370,.45,.42);for(const[t,f,p,g]of[[.36,420,-.75,.5],[.52,330,.8,.42],[.74,390,-.95,.3]])yelp(K,t,f,p,g);paws(K,.2,-.9,1.2,8);paws(K,.25,.9,1.2,8)},.35);
def('el.psnfire',2.2,.8,K=>{wet(K,0,.7);K.n({t:.02,f:[1100,3600],q:1.2,a:.17,d:.02,g:1.3});tick(K,.2,.5);low(K,.22,42,.6,1);rumble(K,.23,80,1.2,1.3);K.n({t:.25,w:'lowpass',f:[1700,900,300],a:.08,h:.5,d:.8,g:1.5});flame(K,.24,.9,.6)},.7);
def('el.psnbeast',1.9,.72,K=>{wet(K,0,1.2);wet(K,.09,.8,-.5);yelp(K,.06,300,-.4,.55);yelp(K,.2,340,.5,.45);boil(K,.1,1.5,22,.5);for(let k=0;k<4;k++)snarl(K,.3+k*.3,.13,.5-k*.08,430)},.45);
def('el.firebeast',1.6,.85,K=>{snarl(K,0,.18,1.1,560);bang(K,0,165,1);low(K,0,56,.16,.6);for(const[t,p]of[[.1,-.6],[.24,.6]])yelp(K,t,390,p,.55);K.n({t:.08,f:[700,2600],q:.9,a:.3,d:.12,g:1});flame(K,.12,.8,.6)},.5);
// 짐승이 가서 부딪히는 소리. 여덟에서 열까지 잇달아 나서 짧다
def('bite.beast',.4,.6,K=>{body(K,0,210,.06,1);crack(K,0,1100,.04,.8,4);yelp(K,.01,400,0,.3)},.2);
def('bite.psn',.45,.6,K=>{wet(K,0,1);snarl(K,0,.07,.8,600)},.2);
def('bite.fire',.6,.66,K=>{bang(K,0,190,.9);flame(K,.01,.28,.6)},.25);
// 남은 안개가 끓는 동안
def('el.fog',4.6,.26,K=>{K.n({f:[2600,2200,2500],q:.9,a:.3,h:3,d:1.2,g:.8});K.n({f:520,q:1.2,a:.3,h:3,d:1.2,g:.5});boil(K,.1,4.2,46,.8)},.6);
// 고리의 색이 바뀔 때: 무엇이 나올지 재료만 작게. 섞이면 두 재료가 잇달아 난다
const EM={psn:(K,t)=>boil(K,t,.16,5,.9),fire:(K,t)=>{K.n({t,f:[800,2400],q:1.3,a:.06,d:.08,g:.9});crack(K,t+.03,2300,.1,.8,7)},beast:(K,t)=>snarl(K,t,.16,1,480)};
for(const[n,L]of Object.entries({psn:['psn'],fire:['fire'],beast:['beast'],psnfire:['psn','fire'],psnbeast:['psn','beast'],firebeast:['fire','beast']}))def('mix.'+n,.75,.34,K=>{L.forEach((e,i)=>EM[e](K,i*.17));if(L[1])starBit(K,.3,'b5',.6,.12)},.4);
// ── 거대화 ── 골렘의 혼. 따라오는 적이 많을수록 세 번 커진다. 돌이 살에 돋아 물리고, 심장이 한 번 크게 뛰고, 발이 땅을 누른다. 커질수록 느리고 낮고 길다
const slab=(K,t,f,g,p=0)=>{K.n({t,f:f*3.1,q:1.5,a:.0006,d:.03,g:g*1.5,p});K.n({t,f,q:1.4,a:.0008,d:.06,g:g*2,p});ringy(K,t,[f*2.2,f*3.7],7,.03*g,.6)};
[1,2,3].forEach(i=>def('gi.up'+i,1.2+i*.3,.6+i*.08,K=>{const T=.26+i*.1,n=5+i*4;K.n({f:[320,900],q:.8,a:T*.9,d:.06,g:1.1});snarl(K,.04,T,.5+i*.15,[0,470,400,340][i]);for(let k=0;k<n;k++){const u=Math.pow(k/n,.7);slab(K,.04+u*T,([0,330,270,215][i])*(1+u*.5+K.r()*.4),.35+.5*u,(k%2?1:-1)*(1-u)*.8)}const f=[0,170,140,116][i];body(K,T+.05,f,.1+i*.04,1.4);slab(K,T+.05,f*1.9,1.1);low(K,T+.05,[0,66,56,47][i],.14+i*.08,.3+i*.1);if(i>1)body(K,T+.24,f*.92,.12+i*.03,.8);debris(K,T+.1,.15+i*.15,4+i*4,1500-i*150,.5)},.35+i*.1));
// 발소리: 뒤꿈치가 누르고 앞이 따라 닿는다. 왼발 오른발이 조금 다르다
[1,2,3].forEach(i=>[0,1].forEach(j=>def('gi.step'+i+j,.5+i*.15,.34+i*.09,K=>{const f=[0,190,155,126][i]*(j?1.07:1);body(K,0,f,.05+i*.03,1.2);slab(K,.004,f*1.8,.5+i*.2,j?.12:-.12);K.n({t:.03+i*.012,f:f*3,q:1.2,a:.002,d:.035,g:.8});if(i>1)low(K,0,[0,0,58,48][i],.1+i*.03,.3);debris(K,.03,.08+i*.06,2+i*2,1500,.5)},.1+i*.1)));
// 내려찍기: 짧게 들이켜고(0.1초) 닿는다. 끝에서 돌이 떨어지며 몸이 줄어든다
[1,2,3].forEach(i=>def('gi.slam'+i,[0,1.5,2.2,3.1][i],[0,.78,.9,1][i],K=>{const f=[0,150,122,98][i],T=[0,.35,.8,1.5][i];tick(K,0,.7+i*.15);body(K,0,f,.12+i*.06,1.6);body(K,.02+i*.006,f*1.5,.09+i*.03,.9);slab(K,.006,f*2.2,1.1+i*.25);low(K,0,[0,58,46,37][i],[0,.2,.4,.7][i],.5+i*.12);crack(K,.003,1500-i*170,.06+i*.08,1.3,6+i*6);K.n({w:'lowpass',f:[4200,300-i*20],a:.001,d:.16+i*.16,g:1.2,r:.3+i*.1});if(i>1)rumble(K,.06,96-i*8,.4*i,.45+i*.1);for(let k=0;k<i*4;k++)slab(K,.12+Math.pow(k/(i*4),1.2)*T,210+K.r()*170,.6*(1-k/(i*5)),K.r()*1.5-.75);debris(K,.06,T+.2,10+i*9,1150,.7)},.3+i*.25));
// 떼를 잃어 줄어들 때: 돌이 하나씩 떨어지고 숨이 빠진다
def('gi.down',1.1,.4,K=>{K.n({f:[1000,350],q:.9,a:.05,d:.4,g:.8});for(let k=0;k<8;k++)slab(K,.04+k*.06,300+k*22,.8*(1-k/10),(k%2?1:-1)*.1*k);debris(K,.1,.4,8,1500,.4)},.3);
// ── 1층 준보스 둘 ── 어미 두꺼비: 새끼의 울음은 볼 안에서 나므로 높은 소리를 모두 걷어 낸다(입을 벌릴 때만 조금 열린다). 화약 두목: 훌쩍임은 짧게 두 번, 재채기는 들이켜고 멈췄다 터진다
const kid=(K,t,f,n,g,p=0,open=0)=>{for(let k=0;k<n;k++){const e=Math.sin(Math.PI*(k+.7)/(n+.4));K.n({t:t+k*.03+K.r()*.003,f:f*(1+.18*e),q:7,a:.003,d:.019,g:g*2.6*e,p});K.o({t:t+k*.03,f:f*(1+.18*e),a:.003,d:.018,g:g*.5*e,p});if(open)K.n({t:t+k*.03,f:f*2.9,q:5,a:.002,d:.012,g:g*open*e,p})}},
 glug=(K,t,f,g,p=0)=>{K.n({t,f:[f*3.4,f*1.5],q:1.6,a:.01,d:.07,g:g*1.3,p});K.o({t:t+.03,f:[f,f*1.8],a:.012,d:.075,g:g*.7,p});K.n({t:t+.1,f:f*4,q:2.4,a:.001,d:.018,g:g*.7,p})},
 snot=(K,t,d,f,g,p=0)=>{K.n({t,f:[f,f*1.7],q:1.7,a:d*.75,d:d*.2,g:g*1.4,p});K.n({t,w:'highpass',f:3600,a:d*.7,d:d*.2,g:g*.3,p});for(let k=0;k<d*46;k++)K.n({t:t+k/46+K.r()*.008,f:f*(1.1+.7*k/(d*46)),q:5,a:.001,d:.009,g:g*1.5*K.r(),p})};
[[[0,560,8],[.36,640,6]],[[0,690,6],[.24,600,7],[.5,730,5]],[[0,620,11]]].forEach((L,i)=>def('md.toad.kid'+i,1.1,.24,K=>{K.n({f:360,q:1.4,a:.03,h:.3,d:.2,g:.12});L.forEach(([t,f,n],k)=>kid(K,t,f,n,.9,k*.1-.05,i===2?.8:0))},.25));
def('md.toad.croak',1.7,.72,K=>{for(let k=0;k<20;k++){const e=Math.sin(Math.PI*(k+1)/21);K.n({t:k*.046,f:150+60*e,q:3,a:.004,d:.036,g:2.6*e});K.n({t:k*.046,f:430+120*e,q:4,a:.003,d:.028,g:1.8*e});K.n({t:k*.046,f:1100,q:2,a:.002,d:.014,g:.5*e})}K.n({t:.95,f:[600,300],q:1,a:.05,d:.3,g:.5});},.6);
def('md.toad.hide',1.9,.62,K=>{K.n({f:[260,900,380],q:.9,a:.35,d:.5,g:1.2});for(let k=0;k<11;k++)glug(K,.08+k*.085,190+k*24,.75,(k%2?1:-1)*(.1+k*.07));wet(K,1.02,.7);kid(K,1.3,560,6,.5)},.5);
def('md.toad.sink',3.6,.66,K=>{K.n({w:'lowpass',f:[700,420,180],a:.3,h:1,d:1.2,g:1.3});K.n({f:[520,300],q:1.2,a:.3,h:.8,d:1,g:.9});for(let k=0;k<12;k++){const u=k/12;glug(K,.1+u*2+K.r()*.05,(260-120*u)*(1+K.r()*.2),.9*(1-u*.4),K.r()-.5)}kid(K,2.35,520,5,.28)},.6);
def('md.toad.bub',1.7,.42,K=>{[[0,230],[.45,270],[.98,320]].forEach(([t,f],k)=>glug(K,t,f,1,k*.25-.25))},.5);
def('md.stone',1,.42,K=>{K.n({f:[900,500],q:1.2,a:.002,d:.05,g:1.2});for(const[t,g]of[[.16,1],[.29,.6],[.38,.35]]){K.n({t,f:1900,q:2,a:.0006,d:.014,g:g*1.6});ringy(K,t,[1244,2489,3730],8,.05*g,.9)}},.7);
[0,1].forEach(i=>def('md.powder.sniff'+i,.8,.36,K=>{snot(K,0,.15,950+i*120,1);snot(K,.23+i*.04,.24+i*.08,1050+i*120,1.2)},.12));
const choo=(K,t,g,p=0,z=.78)=>{K.n({t,f:[2600,1500],q:.8,a:.002,d:.15,g:g*2,p});K.n({t,w:'highpass',f:3400,a:.002,d:.12,g:g*.8,p});voice(K,{t,f:[430,340,210],d:.24,v:'iu',z,g:g*.6,b:.9,a:.004,rough:[70,.5],br:5000,p,r:.15});body(K,t,210,.05,g*.8);for(let k=0;k<7;k++)K.n({t:t+.05+K.r()*.16,f:2200+K.r()*2200,q:4,a:.001,d:.008,g:g*.6*K.r(),p:p+K.r()*.6-.3})};
def('md.powder.sneeze',1.9,.68,K=>{[[0,.13,300],[.24,.15,350],[.5,.24,420]].forEach(([t,d,f],k)=>{K.n({t,f:[f*3,f*4.6],q:1.5,a:d*.8,d:.02,g:.55+k*.2});voice(K,{t,f:[f*.85,f*1.15],d,v:'a',z:.78,g:.16+k*.06,b:1.1,a:.03})});choo(K,.92,1.2);snot(K,1.4,.16,980,.6)},.3);
def('md.powder.flee',2.9,.6,K=>{choo(K,0,1,0);[.5,1.05,1.75].forEach((t,k)=>choo(K,t,.88-.14*k,.3+k*.25,.74));for(let k=0;k<20;k++)K.n({t:.24+k*.115,f:k%2?900:700,q:1.6,a:.001,d:.022,g:.9*(1-k/23),p:.1+k*.04,r:.1+k*.02});for(let k=0;k<6;k++)woody(K,.3+k*.36,.05,420,.35*(1-k/8))},.35);
def('md.powder.fuse',1.6,.26,K=>{for(let k=0;k<70;k++)K.n({t:K.r()*1.45,f:2400+K.r()*2600,q:2.4,a:.0006,d:.008+K.r()*.01,g:.25+K.r()*.7,p:.15});K.n({f:3000,q:1,a:.2,h:.9,d:.3,g:.18})},.15);
// ── 혼을 빼앗는 순간 ── 찢겨 나온다(0초), 좌우로 돌며 점점 빠르게 내게 빨려 든다, 아주 짧은 고요, 가슴에 박힌다(1.5초), 심장이 두 번 뛰고 그 혼의 재료가 내 몸에서 대답한다(2초)
const ROB={golem:{f:[120,150,96],v:'oau',z:1.5,a:(K,t)=>{for(let k=0;k<7;k++)slab(K,t+k*.055,320-k*22,.5+k*.09,(k%2?1:-1)*(.6-k*.08));body(K,t+.42,120,.14,1.2)}},
 toad:{f:[150,190,120],v:'oua',z:1.35,a:(K,t)=>{for(let k=0;k<5;k++)glug(K,t+k*.09,300-k*26,.7,(k%2?1:-1)*.4);wet(K,t+.46,.8);kid(K,t+.62,560,5,.3)}},
 powder:{f:[330,420,240],v:'iae',z:.85,a:(K,t)=>{flame(K,t,.75,.75);crack(K,t+.02,2100,.3,.7,9);body(K,t+.4,150,.12,1)}},
 any:{f:[170,230,120],v:'aou',z:1.2,a:(K,t)=>{K.n({t,f:[500,1500,600],q:1.2,a:.2,d:.35,g:.9});body(K,t+.4,135,.13,1.1)}}};
for(const[n,q]of Object.entries(ROB))def('rob.'+n,3.9,.9,K=>{
  K.n({f:[700,2600],q:.9,a:.05,d:.16,g:1.5});crack(K,.02,1700,.16,1.1,12);voice(K,{t:.03,f:q.f,d:.75,v:q.v,z:q.z,g:.4,b:.7,rough:[34,.6],a:.02,r:.5});
  for(let k=0;k<17;k++){const u=k/17,t=.28+1.08*(1-Math.pow(1-u,1.7)),s=1-u;K.n({t,f:[500+u*900,900+u*1500],q:1.6,a:.03+.05*s,d:.03+.06*s,g:.8+2.1*u,p:(k%2?1:-1)*.95*s,r:.35*s});if(k%3===0)puff(K,{t,v:q.v[0],z:q.z,d:.09,g:.35+.6*u})}
  tick(K,1.5,.8);body(K,1.5,128,.2,1.7);body(K,1.52,196,.12,.9);low(K,1.5,48,.45,.7);K.n({t:1.5,w:'lowpass',f:[2800,260],a:.001,d:.32,g:1.2,r:.4});
  for(const[t,g]of[[1.98,1],[2.2,.65],[2.86,.7],[3.07,.45]]){body(K,t,112,.09,g);K.n({t,f:330,q:1.2,a:.002,d:.05,g:g*1.1})}
  q.a(K,2.02);starBit(K,2.62,'b5',.8,.2);starBit(K,2.76,'e6',.9,.24)},.9);
// ── 레벨이 올라 둘레가 모두 금빛이 될 때 ── 금빛 고리와 같은 소리가 안에서 밖으로 번지고, 북이 둥 둥 치고 셋째 박을 비워 둔다. 그 자리를 내 터짐이 채운다
// 레벨업 팡파르(다장조)와 겹치므로 음은 e와 b만 쓴다
[[4,.24],[8,.3],[14,.36]].forEach(([n,g],i)=>def('ct.lv'+i,1.5,.82-i*.04,K=>{K.n({f:[600,2600],q:.9,a:.12,d:.2,g:.9+i*.2});K.n({w:'highpass',f:4200,a:.1,d:.22,g:.2});
  for(let k=0;k<n;k++){const u=k/n,p=(k%2?1:-1)*(.15+.8*u);starBit(K,.05+u*.32,['e6','b6','e7'][k%3],.5,g*(1-.35*u));K.n({t:.05+u*.32,f:2600+K.r()*900,q:2,a:.001,d:.016,g:.7,p})}
  for(const[t,v]of[[.46,.85],[.64,1.15]]){body(K,t,150-i*10,.1+i*.02,1.3*v);low(K,t,60,.14+i*.04,.35*v);crack(K,t,1700,.03,.7*v,4);K.n({t,f:520,q:1.2,a:.001,d:.05,g:1.1*v})}K.n({t:.66,f:[900,2800],q:1.1,a:.16,d:.02,g:.5+i*.12})},.5));
// ── 전리품 ── 떨어질 때의 소리. 재료로 무엇인지, 울림의 길이로 얼마나 좋은지 알린다. 일반은 툭, 고급은 한 음, 희귀는 두 음이 열리고, 영웅은 땅이 울린 뒤 세 음
// 희귀와 영웅의 음은 주울 때 나는 소리(item.2, item.3)의 앞머리다. 떨어질 때 묻고, 주울 때 끝맺는다
const coin=(K,t,f,g,p=0)=>{K.n({t,f:f*1.7,q:3,a:.0005,d:.006,g:g*.9,p});for(const[m,v,d]of[[1,1,.07],[1.52,.6,.05],[2.31,.45,.035]])K.o({t,f:f*m,a:.0008,d,g:g*.26*v,p,r:.12})},
 thud1=(K,t,g,w=1)=>{K.n({t,f:[620,300],q:1.1,a:.001,d:.045*w,g:g*1.5});K.n({t:t+.004,f:1500,q:1.4,a:.0008,d:.018,g:g*.9});iron(K,t+.012,760/w,.035*w,g*.35)};
[0,1,2].forEach(i=>def('lt.gold'+i,.5,.26,K=>{[[0,1],[.075,.6],[.13,.4],[.165,.25]].forEach(([t,g],k)=>coin(K,t+K.r()*.01,2250+i*190+K.r()*160,g,(k%2?1:-1)*.12))},.1));
def('lt.mat',.25,.26,K=>{K.n({f:[900,480],q:1.6,a:.001,d:.035,g:1.5});K.n({t:.055,f:700,q:2,a:.001,d:.02,g:.7})},.08);
def('lt.pot',.5,.26,K=>{ringy(K,0,[1480,2620,4100],8,.09,.7);K.n({f:1500,q:1.4,a:.0008,d:.012,g:.9});ringy(K,.07,[1480,2620],6,.05,.6)},.15);
def('lt.item0',.4,.4,K=>{thud1(K,0,1);thud1(K,.08,.4)},.12);
def('lt.item1',.9,.42,K=>{thud1(K,0,1,1.15);starBit(K,.05,'g6',.6,.2)},.4);
def('lt.item2',2.2,.72,K=>{thud1(K,0,1.2,1.4);body(K,0,170,.09,.8);K.n({t:.02,f:[1200,3400],q:1.2,a:.12,d:.25,g:.55});starBit(K,.07,'d6',1.1,.3);starBit(K,.2,'a6',1.5,.34);for(const[f,v]of[['d5',.07],['a5',.06]])I.choir(K,.12,hz(midi(f)),1.3,v,{a:.12})},.9);
def('lt.item3',3.2,.85,K=>{K.n({f:[500,2600],q:.9,a:.14,d:.03,g:1});const t=.15;body(K,t,128,.18,1.5);low(K,t,52,.4,.6);thud1(K,t,1.2,1.7);crack(K,t,1500,.1,.8,8);K.n({t,w:'lowpass',f:[3400,500],a:.002,d:.35,g:.8,r:.4});[['e6',.1,.32],['b6',.26,.34],['e7',.42,.36]].forEach(([n,d,g])=>starBit(K,t+d,n,1.7,g));for(const[f,v]of[['e4',.09],['b4',.09],['e5',.08],['g#5',.06]])I.choir(K,t+.08,hz(midi(f)),2.1,v,{a:.18})},1.3);
// 줍지 않고 멀어지면 놓인 쪽에서 가끔 부른다
def('lt.call2',1.4,.3,K=>{starBit(K,0,'d6',1,.3);starBit(K,.16,'a6',1.1,.3)},1);
def('lt.call3',2,.38,K=>{starBit(K,0,'e6',1.2,.3);starBit(K,.15,'b6',1.2,.3);starBit(K,.3,'e7',1.4,.3);I.choir(K,.05,hz(midi('e5')),1.1,.07,{a:.2})},1.2);
// 한꺼번에 쏟아질 때: 자루가 터지고 쇠와 동전이 구르다 잦아든다
[[16,.55,.55],[30,.85,.66],[48,1.25,.78]].forEach(([n,T,g],i)=>def('lt.spill'+i,T+.6,g,K=>{K.n({f:[900,2200,1200],q:.8,a:.04,d:.16+i*.05,g:1.1});if(i)body(K,.02,190-i*25,.1,.8);for(let k=0;k<n;k++){const u=Math.pow(K.r(),1.35),p=(K.r()*2-1)*(.25+u*.7),v=(1-u*.75)*(.45+K.r()*.55);if(K.r()<.72)coin(K,.03+u*T,1900+K.r()*1500,v*.85,p);else{K.n({t:.03+u*T,f:600+K.r()*700,q:1.5,a:.001,d:.03,g:v*1.1,p})}}for(let k=0;k<4+i*3;k++)coin(K,T*.8+k*k*.006+k*.03,2900,.3*(1-k/12),.3)},.25+i*.1));
// ── 사냥 ── 재채기. 멀리서는 숲에 부딪혀 되돌아오는 메아리로, 가까이서는 숨을 들이켜는 때와 터지는 때를 따로 낸다(그 사이에 비킨다)
const ahh=(K,t,d,f,z,g,p=0)=>{K.n({t,f:[f*3,f*4.6],q:1.5,a:d*.8,d:.02,g:g*3.4,p});voice(K,{t,f:[f*.85,f*1.15],d,v:'a',z,g,b:1.1,a:.03,p})},
 farA=(K,t,f,d,g,p,c)=>{for(const[m,q]of[[1,1],[2.05,.5]])K.n({t,f:[f*m*.9,f*m*1.1],q:4,a:d*.6,d:d*.4,g:g*q*c,p,r:.6})},
 farC=(K,t,g,p,c)=>{K.n({t,f:[1500*c,760*c],q:1,a:.008,d:.17,g:g*2.1,p,r:.7});K.n({t,f:[620,430],q:2.4,a:.006,d:.2,g:g*1.5,p,r:.6});K.n({t,w:'lowpass',f:[340,160],a:.006,d:.2,g:g*1.2,p,r:.6})};
[0,1].forEach(i=>def('hs.far'+i,3.6,.78,K=>{const f=i?640:560;farA(K,0,f*.86,.16,.6,0,1);farA(K,.28,f,.18,.75,0,1);farA(K,.58,f*1.2,.26,.95,0,1);[[.98,1,0,1],[1.3,.42,.55,.8],[1.66,.24,-.6,.65],[2.12,.13,.3,.55]].forEach(([t,g,p,c])=>farC(K,t+i*.03,g,p,c));for(let k=0;k<7;k++)K.n({t:1.35+k*.075+K.r()*.02,f:1500+K.r()*500,q:3,a:.004,d:.02,g:.22*(1-k/8),p:.2+k*.08,r:.4})},1.1));
def('hs.wind',1.05,.5,K=>{[[0,.13,300],[.24,.17,350],[.54,.4,430]].forEach(([t,d,f],k)=>ahh(K,t,d,f,.78,.17+k*.07));K.n({t:.54,f:[500,2100],q:.9,a:.38,d:.03,g:1});for(let k=0;k<16;k++)K.n({t:.5+k*.027,f:2400+K.r()*2200,q:2.4,a:.0006,d:.01,g:.25+k*.04})},.2);
def('hs.near',2.2,.95,K=>{choo(K,0,1.25);tick(K,0,.8);body(K,.004,132,.2,1.5);low(K,0,54,.4,.7);crack(K,.004,1300,.16,1,12);flameUp(K,.02,.75,.75);K.n({t:.03,f:[1500,340],q:.8,a:.01,d:.6,g:1});snot(K,.95,.18,960,.5)},.6);
// 불덩이가 나무를 뚫고 지나간다 / 바위에 박힌다
def('hs.wood',1.3,.8,K=>{body(K,0,165,.12,1.4);crack(K,0,1500,.12,1.1,12);for(let k=0;k<6;k++)woody(K,.01+k*.045+K.r()*.02,.06,300+K.r()*320,.95*(1-k/9));debris(K,.06,.5,14,1300,.6);K.n({t:.05,f:[2600,1700],q:.8,a:.04,d:.3,g:.4})},.4);
def('hs.stuck',2.4,.98,K=>{tick(K,0,1);body(K,0,150,.18,1.5);low(K,0,46,.4,.4);slab(K,.004,250,2.2);slab(K,.03,420,1.6,.15);iron(K,.02,310,.5,.8);crack(K,.003,1300,.26,2,20);debris(K,.06,.9,20,1100,.7);for(let k=0;k<3;k++)ringy(K,.62+k*.3,[880+k*70,1490+k*90],7,.09*(1-k*.25),.7);kid(K,.7,430,6,.35)},.7);
// 울타리는 가볍게 톡 부러지고, 망루는 밑동이 꺾여 기울다가(0.32초) 통째로 쓰러진다
def('hs.wood0',.6,.58,K=>{crack(K,0,2100,.04,1.1,6);body(K,0,260,.05,1);for(let k=0;k<3;k++)woody(K,.004+k*.05+K.r()*.015,.045,560+K.r()*300,.8*(1-k/4));debris(K,.03,.22,6,1900,.4)},.2);
def('hs.wood2',1.1,.84,K=>{tick(K,0,1);crack(K,0,1100,.12,1.6,12);body(K,0,140,.14,1.3);woody(K,.004,.09,240,1.2);for(let k=0;k<9;k++)woody(K,.08+k*.027,.03,330+k*26,.35+k*.05);K.n({t:.06,f:[500,900],q:3,a:.2,d:.08,g:.7})},.3);
def('hs.wood3',2.2,.95,K=>{tick(K,0,.8);body(K,0,135,.2,1.5);low(K,0,50,.35,.35);crack(K,0,1000,.2,1.5,14);K.n({t:0,w:'lowpass',f:[2600,300],a:.002,d:.4,g:1,r:.3});[0,.03,.09,.17,.3,.42].forEach((t,k)=>woody(K,t,.08,220+K.r()*260,1.3*(1-k*.13)));debris(K,.05,1,22,1100,.7)},.5);
// 물에 빠진다: 표면이 찰싹 갈라지고, 물기둥이 섰다가 쏟아지고, 방울이 올라온다
const splash=(K,t,f,g,T,n)=>{K.n({t,f:[f*3.2,f*1.7],q:.8,a:.0015,d:.05,g:g*2.2});body(K,t,f*.3,.06,g*.9);K.n({t:t+.02,f:[f*1.1,f*3.4],q:.8,a:T*.25,d:T*.45,g:g*1.1});K.n({t:t+T*.45,f:[f*4,f*2.4],q:.7,a:T*.2,d:T*.6,g:g*.75});for(let k=0;k<n;k++)glug(K,t+.08+k*T*.13+K.r()*.03,f*(.42+k*.05)*(1+K.r()*.2),g*.8*(1-k/(n+2)),K.r()*.8-.4)};
[0,1,2].forEach(i=>def('hs.splash'+i,1.1,.6,K=>splash(K,0,[820,950,720][i],1,.42,4),.3));
def('hs.splashb',2.8,.95,K=>{tick(K,0,.8);splash(K,0,520,1.2,1,8);body(K,0,120,.2,1.4);low(K,0,50,.3,.35);for(let k=0;k<16;k++)K.n({t:.6+K.r()*1,f:1400+K.r()*1800,q:4,a:.001,d:.018,g:.6*K.r(),p:K.r()*1.4-.7});for(let k=0;k<4;k++)glug(K,1.25+k*.19,230+k*22,.7*(1-k*.17),.1)},.6);
// 내 재채기: 뒤로 튕겨 나가니 터진 뒤에 바람이 뒤로 빠진다. 종족마다 콧소리의 높이와 몸집만 다르다
Object.entries({barb:[1.16,118,.35,1],gunner:[1.1,128,.2,1],elf:[.92,205,0,1.15],fairy:[.6,370,0,1.35],dwarf:[1.08,102,.5,.95],wolf:[1.24,92,.6,.9]}).forEach(([r,[z,f,ro,b]])=>{def('hs.mew.'+r,.62,.5,K=>{[[0,.12,.9],[.2,.36,1.12]].forEach(([t,d,m],k)=>ahh(K,t,d,f*1.7*m,z,.24+k*.1));K.n({t:.2,f:[600*b,2300*b],q:.9,a:.33,d:.03,g:1.1})},.12);
 def('hs.me.'+r,2.6,.93,K=>{K.n({f:[2700*b,1400*b],q:.8,a:.002,d:.15,g:2.2});voice(K,{t:0,f:[f*2.5,f*1.9,f*1.1],d:.27,v:'iu',z,g:.75,b:.9,a:.004,rough:[60,Math.max(.3,ro)],br:5000});tick(K,.012,1);body(K,.012,122,.26,1.6);low(K,.012,48,.5,.85);crack(K,.014,1200,.2,1.2,16);flameUp(K,.02,.85,1);K.n({t:.02,w:'lowpass',f:[4200,300],a:.002,d:.7,g:1.3,r:.4});K.n({t:.1,f:[900,2300,700],q:1.1,a:.12,d:.55,g:.85,r:.3});debris(K,.12,.7,14,1500,.5);snot(K,1.35,.14,1050*b,.4)},.8)});
// ── 골렘의 돌 ── 굴러오는 동안은 덜컹거림이 빨라지고, 붙을 때는 여운 없이 꽉 물린다. 떨어질 때는 반대로 헐겁게 튀며 멀어진다
[[420,1.25],[290,1],[185,.8]].forEach(([f,r],i)=>{def('gs.roll'+i,1.5,[.34,.44,.56][i],K=>{K.n({f:[f*1.6,f*2.4],q:.8,a:1.3,d:.08,g:.9});let t=0,g=.2*r**-1;while(t<1.36){const u=t/1.4;slab(K,t,f*(1+K.r()*.35),.25+.85*u,(K.r()-.5)*.3);debris(K,t+.01,.06,2,2000-i*400,.3*u);t+=g*(1-.62*u)*(.9+K.r()*.2)}},.2);
 def('gs.stick'+i,[.6,.8,1.1][i],[.74,.86,.97][i],K=>{K.n({f:[500,1500],q:1,a:.03,d:.008,g:.6});const t=.035;tick(K,t,.7);slab(K,t,f*1.3,1.8+i*.4);slab(K,t+.03,f*1.05,1.3+i*.3);crack(K,t,1500-i*250,.03+i*.03,.8+i*.4,5+i*3);body(K,t,[200,165,138][i],[.07,.1,.14][i],1.3);if(i)low(K,t,[0,62,48][i],.1+i*.1,[0,.2,.32][i]);for(let k=0;k<3+i;k++)K.n({t:t+.07+k*.03,f:f*2.2+k*60,q:5,a:.002,d:.02,g:.9*(1-k*.18)})},.15+i*.08);
 def('gs.fall'+i,[1.1,1.4,1.8][i],[.72,.84,.95][i],K=>{crack(K,0,1900-i*400,.05+i*.04,1.3,7+i*3);body(K,0,f*.75,.07+i*.03,1.3);[.2,.38,.51,.6,.67].forEach((t,k)=>{slab(K,t*(1+i*.18),f*(1.1+k*.06),1.05*Math.pow(.66,k),.15+k*.14)});debris(K,.02,.5+i*.2,8+i*5,1900-i*400,.55)},.3);
 def('gs.break'+i,[.9,1.2,1.7][i],[.8,.9,.98][i],K=>{tick(K,0,1);crack(K,0,1700-i*350,.1+i*.07,1.6,12+i*6);body(K,0,[200,150,112][i],.1+i*.05,1.5);slab(K,.003,f*1.4,1.2);debris(K,.03,.35+i*.3,16+i*8,2100-i*400,1)},.35)});
def('gs.burst',3,1,K=>{tick(K,0,1);crack(K,0,1200,.3,1.5,22);body(K,0,92,.3,1.6);low(K,0,40,.6,.85);K.n({w:'lowpass',f:[4200,260],a:.001,d:.6,g:1.1,r:.4});for(let k=0;k<16;k++){const u=Math.pow(k/16,1.35);slab(K,.06+u*1.7,190+K.r()*260,1*(1-u*.72),(k%2?1:-1)*(.2+u*.75))}debris(K,.08,1.8,30,1300,.75)},.8);
def('gs.groan',2.3,.72,K=>{warden(K,0,1.5,190,420,17,1.1);rumble(K,.1,84,1.2,.7);for(let k=0;k<6;k++)slab(K,.15+k*.2+K.r()*.06,300-k*22,.45,K.r()-.5)},.7);
[0,1,2].forEach(i=>def('gs.peb'+i,1.3,.2,K=>{for(let k=0;k<9;k++){const t=k*.12*(.8+K.r()*.4);K.n({t,f:1700+K.r()*1300,q:3.4,a:.0006,d:.016,g:.5+K.r()*.6,p:k*.1-.45});if(K.r()<.4)K.n({t:t+.03,f:2600,q:4,a:.0005,d:.009,g:.4,p:k*.1-.45})}K.n({f:950,q:1,a:.3,h:.4,d:.4,g:.1})},.15));
// 짧게 굴러 붙는 돌, 골렘이 내리치는 주먹(붙은 돌이 많을수록 넓고 길게)
[[420,1.25],[290,1],[185,.8]].forEach(([f],i)=>def('gs.rq'+i,.8,[.34,.44,.56][i],K=>{K.n({f:[f*1.6,f*2.4],q:.8,a:.62,d:.06,g:.9});let t=0;while(t<.66){const u=t/.7;slab(K,t,f*(1+K.r()*.35),.35+.75*u,(K.r()-.5)*.3);t+=.12*(1-.5*u)*(.9+K.r()*.2)}},.2));
[0,1,2].forEach(i=>def('gs.slam'+i,[1.2,1.8,2.6][i],[.82,.9,.96][i],K=>{const f=[165,138,116][i];K.n({f:[700,260],q:.9,a:.05,d:.02,g:.6});const t=.045;tick(K,t,1);body(K,t,f,[.12,.17,.24][i],1.6);body(K,t+.01,f*1.7,.08,1);if(i)low(K,t,[0,56,46][i],[0,.25,.4][i],[0,.3,.4][i]);slab(K,t+.004,f*2.1,2);slab(K,t+.03,f*3,1.2,.2);crack(K,t,1500-i*200,.09+i*.06,1.6,10+i*6);K.n({t,w:'lowpass',f:[3000,280],a:.001,d:.25+i*.2,g:1,r:.3});debris(K,t+.05,.35+i*.45,12+i*9,1500-i*150,.8);for(let k=0;k<i*3;k++)slab(K,t+.18+k*.12,f*(2.2+K.r()),.55*(1-k/8),K.r()*1.2-.6)},.35+i*.15));
// ── 12층 종이 도시 ── 마른 종이는 바삭하고 높게 부서지고, 젖은 종이는 낮게 늘어지다 뜯긴다. 접힘은 빨라지다 「딱」 하고 멈추고, 찢김은 갈수록 높아지며 벌어진다
const pcrisp=(K,t,d,n,f0,f1,g,p0=0,p1=0)=>{for(let k=0;k<n;k++){const u=k/n;K.n({t:t+d*u+K.r()*d/n*.8,f:f0+(f1-f0)*u+K.r()*900,q:2,a:.0008,d:.008+K.r()*.014,g:g*(.4+K.r()*.9),p:p0+(p1-p0)*u})}},
 crease=(K,t,g,f=1500,p=0)=>{K.n({t,f,q:1.5,a:.0006,d:.02,g:g*1.8,p});K.n({t,f:f*.42,q:1.5,a:.0008,d:.03,g:g*1.2,p})},
 ptear=(K,t,d,f0,f1,g,p0=0,p1=0)=>{const n=Math.round(d*105);for(let k=0;k<n;k++){const u=k/n;K.n({t:t+d*Math.pow(u,.82)+K.r()*.004,f:f0+(f1-f0)*u+K.r()*f0*.5,q:1.4,a:.0008,d:.014,g:g*(.55+.6*u)*(.6+K.r()*.7),p:p0+(p1-p0)*u,r:.15})}K.n({t,f:[f0*.6,f1*.6],q:1,a:d*.5,d:d*.5,g:g*.9,p:p0})};
// 접힘: 작은 것(종이 새, 발밑), 가운데(벽, 다리), 큰 것(집 한 채)
[0,1,2].forEach(i=>def('f12.fold'+i,[.5,.9,1.6][i],[.5,.6,.72][i],K=>{const c=[2,3,5][i],T=[.09,.13,.19][i];for(let k=0;k<c;k++){const t=k*(T+.05-k*.006),p=(k%2?.25:-.25)*i;pcrisp(K,t,T*.8,10+i*5,1700-i*350,3300-i*600,.55+i*.1,p,-p);crease(K,t+T,.8+.2*k,1600-i*330,p)}if(i>1){const t=c*(T+.03);whoosh(K,t-.12,420,.25,.7);body(K,t+.05,165,.09,1);crease(K,t+.05,1.6,760)}},.2+i*.15));
// 찢어짐: 짧게 북, 길게 주욱, 길이 통째로 갈라짐
[0,1,2].forEach(i=>def('f12.tear'+i,[.5,1,1.9][i],[.46,.58,.8][i],K=>{const d=[.16,.46,.85][i];ptear(K,0,d,[1500,1150,800][i],[3300,3000,2500][i],.8,-.3*i,.3*i);if(i){ptear(K,d*.55,d*.4,700,1500,.5,.2,.45);pcrisp(K,d,.3+i*.15,10+i*6,1800,2600,.35,.2,-.4)}if(i>1){body(K,0,150,.1,1);body(K,d,118,.16,1.2);K.n({t:d,f:[700,260],q:.9,a:.02,d:.5,g:.9,r:.3})}},.2+i*.15));
// 젖음: 찢어지기 전의 낌새. 물을 먹어 늘어지는 소리와 실밥이 하나씩 터지는 소리
[0,1].forEach(i=>def('f12.soak'+i,1.4,.42,K=>{K.n({f:[520,360,300],q:1.5,a:.25,h:.4,d:.5,g:.9});for(let k=0;k<9;k++){const t=.1+1*Math.pow(k/9,.7);K.n({t,f:620+k*70+K.r()*200,q:2.6,a:.002,d:.028,g:.9*(.4+k*.08),p:K.r()*.5-.25})}for(let k=0;k<3;k++)glug(K,.15+k*.33+i*.1,250+k*30+i*40,.45,k*.2-.2)},.2));
// 젖은 것이 무너진다
def('f12.fall',2.2,.84,K=>{ptear(K,0,.5,620,1500,.9,-.3,.3);body(K,.42,140,.16,1.4);low(K,.42,54,.25,.35);K.n({t:.42,w:'lowpass',f:[1700,260],a:.004,d:.4,g:1.5,r:.3});for(let k=0;k<5;k++){const t=.45+k*.13;wet(K,t,.75*(1-k*.16),k%2?.4:-.4)}pcrisp(K,.6,.9,16,900,700,.35,-.5,.5)},.45);
// 비가 시작된다: 종이 지붕에 한 방울, 두 방울, 그리고 쏴. 끝은 비 오는 음악의 빗소리로 이어진다
def('f12.rain',5.2,.74,K=>{const hit=(t,g,p)=>{K.n({t,f:900+K.r()*500,q:1.8,a:.0006,d:.022,g:g*1.8,p});K.n({t,f:2600,q:2,a:.0005,d:.007,g:g*.8,p});body(K,t,240+K.r()*60,.03,g*.5)};[[0,1,-.5],[.52,.85,.4],[.86,.7,-.1],[1.1,.8,.6],[1.28,.6,-.7]].forEach(q=>hit(...q));for(let k=0;k<110;k++){const u=Math.pow(k/110,.55);hit(1.35+u*2.9,(.18+K.r()*.4)*(1-.35*u),K.r()*1.7-.85)}K.n({t:1.2,f:[1500,1100],q:.6,a:1.1,h:1.2,d:1.6,g:.85,p:.2});K.n({t:1.3,w:'highpass',f:3000,a:1.2,h:1,d:1.5,g:.3,p:-.3});K.n({t:1.3,w:'lowpass',f:420,a:1,h:1,d:1.6,g:.7});rumble(K,1.5,92,1.6,.5)},.7);
// 비가 그친다: 쏴가 걷히고 처마에서 세 방울
def('f12.dry',3.6,.44,K=>{K.n({f:[1300,2100],q:.7,a:.05,h:.2,d:1.3,g:1});for(let k=0;k<34;k++)K.n({t:1.5*Math.pow(K.r(),1.4),f:900+K.r()*1500,q:2.4,a:.0008,d:.014,g:.55*K.r(),p:K.r()*1.6-.8});[[1.6,760],[2.1,660],[2.75,880]].forEach(([t,f],k)=>{K.o({t,f,a:.0015,d:.09,g:.3,p:k*.3-.3,r:.8});K.n({t,f:f*2.4,q:3,a:.0006,d:.01,g:.5,p:k*.3-.3})})},.9);
// 우산: 펴지면 막이 팽팽해지고, 그 위로 빗방울이 튄다
def('f12.umb',1.3,.6,K=>{pcrisp(K,0,.13,12,900,2400,.6);K.n({t:.1,f:[380,1100,620],q:.9,a:.05,d:.13,g:1.7});body(K,.16,215,.07,1.2);crease(K,.16,1,1200);for(let k=0;k<14;k++){const t=.3+k*.06+K.r()*.03;K.n({t,f:1250+K.r()*400,q:3,a:.0006,d:.016,g:.5*(1-k/17),p:K.r()-.5})}},.25);
// 먹구름이 지며 종이가 눅눅해진다: 비가 오기 몇 초 전에 알린다
def('f12.gloom',3.4,.56,K=>{rumble(K,0,88,2.3,1);K.n({f:[1700,620,420],q:.8,a:.5,h:.6,d:1.5,g:.7,r:.4});for(let k=0;k<22;k++){const t=.25+2.5*Math.pow(k/22,.85);K.n({t,f:1500-k*42+K.r()*300,q:2.2,a:.002,d:.02+k*.0012,g:.7*(1-k*.02),p:K.r()*1.4-.7,r:.2})}for(const[t,p]of[[.9,-.4],[1.6,.45],[2.2,0]])K.n({t,f:[560,330],q:2.4,a:.06,d:.2,g:.9,p})},.5);
// 가위게: 싹둑 한 번(달려오기 직전) / 옆으로 달리는 쇠발
def('f12.snip',.7,.78,K=>{K.n({f:[2400,3800],q:2.6,a:.09,d:.02,g:1.1,p:-.1});for(let k=0;k<9;k++)K.n({t:.01+k*.011,f:2600+k*130,q:3,a:.0008,d:.009,g:.5+k*.05});ringy(K,.115,[1870,2990,4310],9,.05,.9);crease(K,.112,1.5,1900);iron(K,.112,930,.05,.6);body(K,.112,260,.04,.7)},.2);
def('f12.crab',.8,.44,K=>{for(let k=0;k<11;k++){const t=k*.062+K.r()*.012;K.n({t,f:k%2?2100:1700,q:2.4,a:.0006,d:.014,g:1.1,p:k%2?.15:-.15});iron(K,t,1250+k%3*130,.014,.25)}},.1);
// 종이접기 학: 파닥임 / 깃을 날림 / 젖어서 바닥에서 파닥임
const pflap=(K,t,g,wetn=0)=>{K.n({t,f:wetn?[620,380]:[1300,2300,1500],q:1.2,a:.018,d:.05,g:g*1.3});for(let k=0;k<4;k++)K.n({t:t+k*.011,f:(wetn?700:2100)+K.r()*700,q:2.2,a:.0008,d:.011,g:g*.6})};
[0,1].forEach(i=>def('f12.flap'+i,.7,.34,K=>{for(let k=0;k<4;k++)pflap(K,k*(.105+i*.015),1-k*.16)},.12));
def('f12.quill',.5,.42,K=>{pcrisp(K,0,.05,6,1800,2800,.7);K.n({t:.03,f:[3600,1900],q:1.6,a:.02,d:.13,g:1.1});crease(K,.03,.6,2100)},.1);
def('f12.flop',.9,.4,K=>{[0,.17,.3,.52].forEach((t,k)=>{pflap(K,t,1-k*.15,1);wet(K,t+.03,.4*(1-k*.15),k%2?.15:-.15)})},.1);
// 먹물 고양이: 젖은 발자국 / 짧은 울음 / 얼룩에서 튀어 오름
[0,1].forEach(i=>def('f12.paw'+i,.3,.26,K=>{K.n({f:[760,420],q:1.6,a:.002,d:.035,g:1.2});glug(K,.02,380+i*60,.5);K.n({t:.045,f:1500+i*200,q:3,a:.001,d:.012,g:.35})},.06));
[0,1].forEach(i=>def('f12.mew'+i,.7,.4,K=>{const f=i?520:590;voice(K,{f:[f*.9,f*1.14,f*(i?.78:.92)],d:i?.3:.2,v:'iau',z:.58,g:.8,b:.35,a:.02,j:.3,jr:10});glug(K,.03,300,.3)},.25));
def('f12.leap',.7,.5,K=>{wet(K,0,.9);K.n({t:.03,f:[420,1500],q:1.1,a:.08,d:.07,g:1});for(let k=0;k<5;k++)glug(K,.05+k*.04,300+k*60,.5*(1-k*.15),K.r()*.6-.3)},.12);
// 오려 낸 기사: 두꺼운 종이 갑옷이 부딪힘 / 젖은 창이 축 처짐
[0,1,2].forEach(i=>def('f12.card'+i,.4,.6,K=>{K.n({f:820-i*90,q:2,a:.0008,d:.03,g:1.6});body(K,0,290-i*25,.03,.8);K.n({t:.028+i*.008,f:1300-i*120,q:2,a:.0008,d:.018,g:1});pcrisp(K,.04,.08,5,1500,2200,.35)},.08));
def('f12.droop',1,.36,K=>{K.n({f:[900,420,300],q:1.5,a:.1,h:.1,d:.35,g:1.1});for(let k=0;k<4;k++)K.n({t:.1+k*.09,f:760-k*80,q:2.4,a:.002,d:.03,g:.8});wet(K,.5,.6)},.1);
// 구겨진 사람: 바스락 / 쓰러지면 주름이 펴지고 바람에 날아간다
[0,1].forEach(i=>def('f12.rustle'+i,.9,.36,K=>{pcrisp(K,0,.28,16,1100,2300,.7,-.2,.2);pcrisp(K,.4+i*.08,.2,11,2100,1200,.55,.2,-.1)},.1));
def('f12.unfold',2.4,.6,K=>{for(let k=0;k<5;k++){const t=k*.105;pcrisp(K,t,.07,6,1000+k*260,1700+k*360,.7);crease(K,t+.07,.7,900+k*190)}K.n({t:.5,f:[500,1500,2100],q:1,a:.4,h:.1,d:.7,g:1.1,p:.2,r:.4});for(let k=0;k<12;k++)K.n({t:.62+k*.1,f:1700+k*70,q:2,a:.01,d:.035,g:.7*(1-k/13),p:k*.07-.1,r:.3})},.5);
// ── 보스 「마지막 필경사 세필」 ── 붓이 지나가는 긴 소리, 한 박자의 고요, 베이는 소리. 혼석 「한 획」도 같은 순서다
// brush는 1.2초를 기준으로 그리고 게임이 준 길이에 맞춰 빠르기를 바꾼다. 마지막 0.1초에 붓이 떨어지며 뚝 끊겨 고요가 들린다
[0,1].forEach(i=>def('f12.brush'+i,1.4,[.52,.64][i],K=>{const w=i?.72:1;K.n({f:[520*w,900*w,1250*w],q:1.1,a:.12,h:.85,d:.05,g:1.5,p:-.2});K.n({t:.02,f:[1900*w,2700*w],q:1.8,a:.25,h:.7,d:.04,g:.5,p:.2});for(let k=0;k<70;k++){const u=k/70;K.n({t:.03+u*1.1,f:(1100+900*u)*w+K.r()*900,q:2.4,a:.001,d:.012,g:(.3+.35*Math.sin(u*9+K.r()))*(.6+.6*u),p:-.3+u*.6})}wet(K,0,.5+i*.5);if(i)for(let k=0;k<6;k++)glug(K,.1+k*.17,240+k*20,.45)},0));
[0,1].forEach(i=>def('f12.cut'+i,[1.3,2][i],[.92,.98][i],K=>{tick(K,0,1);K.n({f:[4200,1300],q:.9,a:.001,d:.09,g:1.7});K.n({t:.004,f:[2600,800],q:.9,a:.001,d:.2+i*.1,g:2});crack(K,.002,1900-i*500,.06+i*.04,1.3,8+i*5);body(K,.006,[178,140][i],.12+i*.06,2);crack(K,.006,900-i*200,.08+i*.05,1.6,8);if(i)low(K,.006,50,.3,.35);ringy(K,.004,[1760,2637],8,.12,.35);ptear(K,.05,.28+i*.3,[1500,1000][i],[3000,2400][i],.75,-.5,.5);pcrisp(K,.3,.35+i*.4,10+i*8,2000,1300,.35,.5,-.5)},.35+i*.2));
// 하얀 먹: 무겁게 한 방울 떨어지고, 소리가 빨려 들어 비어 버린다
def('f12.erase',1.9,.66,K=>{body(K,0,190,.08,1.1);wet(K,0,1.1);glug(K,.07,300,.8);K.n({t:.1,f:[700,2900],q:1.3,a:.62,d:.02,g:1.3,r:.2});K.n({t:.12,f:[1400,5200],q:2,a:.6,d:.015,g:.5});starBit(K,.78,'b6',.5,.12)},.3);
// 학으로 접어 오름 / 내리꽂힘
def('f12.bfold',1.9,.7,K=>{for(let k=0;k<6;k++){const t=k*(.15-.008*k);pcrisp(K,t,.1,9,1100+k*120,2300+k*160,.75,(k%2?.4:-.4),0);crease(K,t+.105,1+k*.12,820+k*130)}K.n({t:.84,f:[380,1500,900],q:.9,a:.2,d:.5,g:1.6});[1,1.22].forEach(t=>pflap(K,t,1.3))},.35);
def('f12.dive',1.9,.95,K=>{K.n({f:[900,3000],q:1.2,a:.26,d:.02,g:1.4});const t=.28;tick(K,t,1);body(K,t,146,.18,1.6);low(K,t,48,.35,.4);crease(K,t,2,900);crack(K,t,1200,.16,1.4,12);pcrisp(K,t+.03,.8,26,2400,1100,.7,-.7,.7);K.n({t,w:'lowpass',f:[2600,260],a:.002,d:.35,g:1,r:.3})},.45);
// 깨어남: 수백 쪽이 일어서고, 오래 말하지 않은 목소리. 절반: 비가 들이치고 먹이 번져 목소리가 젖는다
roar('scribe',.66,K=>{for(let k=0;k<34;k++)K.n({t:1.15*Math.pow(k/34,.75),f:1300+k*26+K.r()*500,q:1.5,a:.004,d:.02,g:.5+k*.022,p:Math.sin(k)*.6});body(K,0,150,.1,1);crease(K,1.18,1.9,700);body(K,1.18,140,.14,1.2);low(K,1.18,52,.25,.35);voice(K,{t:1.28,f:[132,150,118],d:1.05,v:'oea',z:1.12,g:.5,b:1,j:.8,jr:20,rough:[24,.35],a:.08,s:.7,dr:1.6,r:.6});for(let k=0;k<3;k++)voice(K,{t:1.34+k*.05,f:[264+k*6,300,236],d:.8,v:'oea',z:.9,g:.1,b:2.4,a:.1,s:.6,p:k*.5-.5,r:.8})},1.8);
roar('scribe2',.74,K=>{rumble(K,0,90,1.6,.9);body(K,0,140,.18,1.3);ptear(K,0,.6,800,2400,.9,-.5,.5);voice(K,{t:.4,f:[150,172,108],d:1.2,v:'aeo',z:1.12,g:.55,b:1.4,j:1.3,jr:30,rough:[27,.6],a:.06,s:.7,dr:2.2,r:.6});for(let k=0;k<10;k++)glug(K,.5+k*.12,210+K.r()*120,.5,K.r()-.5);K.n({t:.5,f:[1200,1500],q:.6,a:.8,h:.6,d:1.2,g:.6,p:.2});for(let k=0;k<50;k++)K.n({t:.6+K.r()*2,f:900+K.r()*1400,q:2.4,a:.0008,d:.013,g:.35+K.r()*.4,p:K.r()*1.6-.8})},1.6);
// ── 13층 달이 떨어진 바닷가 ── 물은 숨처럼 들고 나고, 달은 유리와 돌 사이의 소리를 낸다. 조개의 노래는 음악의 첫 네 음(도 라 솔 파)이다
const f13Sing=(K,t,ns,g,p,z=.72)=>{let x=t;for(const[n,d]of ns){const f=hz(midi(n));voice(K,{t:x,f:[f*.985,f,f],d:d*1.05,v:'uo',z,g:g*.8,b:.5,a:.05,s:.8,r:.7,p});K.o({t:x,f,a:.05,h:d*.5,d:d*.5,g:g*.16,p,r:.9});x+=d}},
 f13Swell=(K,t,a,d,g,p=0)=>{K.n({t,f:[260,760,420],q:.6,a,h:d*.2,d,g:g*1.5,p});K.n({t:t+a*.3,f:[900,1700,1000],q:.7,a:a*.8,d:d*.9,g:g*.7,p:-p});K.n({t:t+a*.6,w:'highpass',f:3000,a:a*.5,d:d*.7,g:g*.14})};
def('f13.song',4.4,.6,K=>{const S=[['c5',.72],['a5',1.05],['g5',.36],['f5',1.2]];f13Sing(K,0,S,.8,-.5);f13Sing(K,.36,S,.45,.55,.62);f13Sing(K,.72,S,.26,0,.8);for(let k=0;k<3;k++)woody(K,.02+k*.11,.03,760+k*90,.3)},1.4);
def('f13.tide',5,.78,K=>{f13Swell(K,0,1.7,2.6,1,-.3);rumble(K,.3,84,2.6,1);for(let k=0;k<26;k++)glug(K,.5+Math.pow(k/26,.8)*2.8,190+K.r()*260,.35+.3*Math.sin(k/26*3.1),K.r()*1.6-.8);K.n({t:1.5,f:[700,1500,900],q:.6,a:.25,d:1.2,g:1,p:.4})},.7);
def('f13.ebb',3.6,.56,K=>{K.n({f:[1100,520,300],q:.7,a:.3,h:.5,d:1.9,g:1.3});for(let k=0;k<30;k++)K.n({t:.5+2.3*Math.pow(k/30,.8),f:1500+K.r()*1800,q:3,a:.001,d:.016,g:.55*(1-k/36),p:K.r()*1.4-.7});for(let k=0;k<5;k++)glug(K,1+k*.34,240-k*16,.4*(1-k*.14),k*.2-.4)},.5);
[0,1].forEach(i=>def('f13.gasp'+i,.8,.42,K=>{for(let k=0;k<6;k++)glug(K,k*.055,260+k*46+i*40,.8*(1-k*.11),k*.1-.25);K.n({f:[420,900],q:1.1,a:.05,d:.2,g:.7})},.1));
// 해파리: 부풀었다가 빛 방울을 뱉는다
def('f13.puff',.9,.36,K=>{K.n({f:[300,720],q:1.6,a:.5,d:.08,g:1.2});for(let k=0;k<5;k++)starBit(K,.08+k*.1,['f5','g5','a5','c6','d6'][k],.1+k*.04,.14)},.3);
def('f13.spit',.7,.46,K=>{wet(K,0,.9);K.n({t:.01,f:[700,1900],q:1.2,a:.02,d:.1,g:1});starBit(K,.03,'f6',.4,.2);starBit(K,.07,'c6',.25,.18)},.3);
// 조개: 삐걱 벌어지고, 딱 닫힌다
def('f13.open',.9,.42,K=>{woody(K,0,.34,330,.8);for(let k=0;k<4;k++)glug(K,.14+k*.09,220+k*30,.45);K.n({t:.1,f:[500,900],q:1.4,a:.2,d:.15,g:.6})},.15);
def('f13.snap',.9,.84,K=>{tick(K,0,1);slab(K,0,390,1.7);slab(K,.012,560,1);body(K,0,195,.09,1.3);debris(K,.03,.2,6,1900,.4);wet(K,.04,.4)},.2);
// 선원: 닻을 끈다 / 휘두른다 / 박힌다
[0,1].forEach(i=>def('f13.drag'+i,1,.44,K=>{K.n({f:[500,760,520],q:1,a:.1,h:.3,d:.3,g:.9});for(let k=0;k<7;k++)iron(K,.04+k*.1+K.r()*.03,520+(k*53+i*80)%190,.05,.5);wet(K,.5,.4)},.15));
def('f13.swing',.9,.6,K=>{whoosh(K,0,330,.42,1);for(let k=0;k<5;k++)iron(K,.05+k*.06,640+k*60,.04,.4)},.1);
def('f13.stuck',1.3,.9,K=>{tick(K,0,.9);body(K,0,150,.13,1.5);low(K,0,52,.25,.35);iron(K,0,392,.3,1.1);wet(K,.02,.8);debris(K,.04,.35,9,1100,.6)},.4);
// 물수제비 게: 통, 통, 통. 갈수록 높고 세다
[0,1,2].forEach(i=>def('f13.skip'+i,.5,[.42,.5,.6][i],K=>{const f=[420,520,640][i];K.n({f:[f*3,f*1.6],q:1.1,a:.001,d:.03,g:1.6});body(K,0,f*.5,.035,1);for(let k=0;k<4+i*2;k++)K.n({t:.03+k*.02,f:1800+K.r()*1800,q:3,a:.0008,d:.014,g:.6*(1-k*.1),p:K.r()-.5})},.12));
// 모래 뱀장어: 모래가 꺼진다 / 솟는다
def('f13.sink',1.1,.44,K=>{K.n({f:[1500,500],q:1,a:.15,h:.15,d:.5,g:1.1});for(let k=0;k<24;k++)K.n({t:K.r()*.75,f:1300+K.r()*1500,q:3,a:.001,d:.012,g:.5});K.n({t:.2,w:'lowpass',f:[500,200],a:.2,d:.4,g:1})},.1);
def('f13.eel',.9,.74,K=>{body(K,0,175,.08,1.2);K.n({f:[600,2200,1100],q:.9,a:.03,d:.22,g:1.7});snarl(K,.04,.2,.6,520);debris(K,.02,.35,14,1700,.6)},.2);
// ── 보스 달을 업은 소라게 ── 구르는 달은 혼석 「달 굴리기」에도 쓴다. 안에서 달이 유리처럼 울린다
const f13Moon=(K,t,g,d)=>{for(const[n,v,k]of[['f4',.5,1],['c5',.6,.9],['a5',.4,.7],['f6',.22,.5]]){const f=hz(midi(n));K.o({t,f,a:.004,d:d*k,g:g*v*.5,r:.8});K.o({t,f:f*1.004,a:.004,d:d*k,g:g*v*.25,r:.8})}};
def('f13.curl',1.5,.72,K=>{for(let k=0;k<6;k++)slab(K,k*.07,300-k*14,.6+k*.08,(k%2?.5:-.5)*(1-k/7));slab(K,.46,210,1.8);body(K,.46,135,.13,1.4);f13Moon(K,.48,.5,.9)},.5);
[0,1].forEach(i=>def('f13.roll'+i,2.1,[.62,.78][i],K=>{const f=i?165:225;K.n({f:[f*2.2,f*3],q:.8,a:.2,h:1.3,d:.4,g:1});let t=0,g=.27;while(t<1.75){slab(K,t,f*(1+K.r()*.2),.8+t*.3,Math.sin(t*6)*.35);body(K,t,f*.62,.05,.7);t+=g;g=Math.max(.14,g*.91)}for(let k=0;k<5;k++)f13Moon(K,.1+k*.34,.16,.4);if(i)rumble(K,0,78,1.9,.8)},.3));
[0,1,2].forEach(i=>def('f13.bump'+i,.6,.6,K=>{body(K,0,240-i*26,.05,1.1);wet(K,0,.5);starBit(K,.01,['f5','a5','c6'][i],.5,.2)},.25));
def('f13.claw',1.8,.92,K=>{tick(K,0,1);slab(K,0,260,1.7);body(K,0,138,.17,1.5);low(K,0,50,.3,.35);crack(K,.003,1300,.1,1.2,9);K.n({t:.14,f:[520,2100,900],q:.8,a:.16,d:.5,g:1.7});K.n({t:.5,f:[2200,1100],q:.7,a:.15,d:.5,g:.8});for(let k=0;k<5;k++)glug(K,.3+k*.1,260+k*40,.5,k*.3-.6)},.45);
def('f13.heave',1.9,.62,K=>{warden(K,0,1.1,210,440,15,1);for(let k=0;k<7;k++)slab(K,.1+k*.14,330-k*16,.5,K.r()-.5);f13Moon(K,.9,.35,.9);rumble(K,.2,86,1.2,.8)},.6);
def('f13.burst',2.6,1,K=>{tick(K,0,1);crack(K,0,1500,.2,1.6,18);body(K,0,128,.22,1.6);low(K,0,46,.4,.5);f13Moon(K,.01,1.1,1.6);K.n({w:'lowpass',f:[4200,300],a:.002,d:.5,g:1.1,r:.4});for(let k=0;k<12;k++)starBit(K,.06+k*.05,['f6','c6','a5','f5','d6','g5'][k%6],.4*(1-k/15),.25);debris(K,.08,.9,18,1700,.6)},.9);
roar('mooncrab',.95,K=>{rumble(K,0,80,1.8,1);for(let k=0;k<12;k++)slab(K,.05+k*.1,240+K.r()*160,.5+k*.05,K.r()*1.2-.6);warden(K,.5,1.4,190,390,14,1.1);body(K,1.25,125,.18,1.4);slab(K,1.25,230,1.6);f13Moon(K,1.3,.45,1.4)},1.8);
roar('mooncrab2',.82,K=>{crack(K,0,1300,.5,1.5,24);for(let k=0;k<12;k++)slab(K,.05+k*.07,280+K.r()*220,.9*(1-k/16),K.r()*1.6-.8);f13Moon(K,.35,1.3,2.2);K.n({t:.35,f:[900,2600,3200],q:.8,a:.5,d:1.3,g:.7,r:.5});f13Sing(K,.7,[['c5',.3],['a5',.5],['g5',.2],['f5',.7]],.5,0,1.1);warden(K,.5,1,230,470,20,.7)},2);
// ── 14층 하루만 사는 나라 ── 태엽과 풍선과 종. 즐거운 소리가 늘 같은 데서 끊긴다
const f14Gear=(K,t,n,g,st=.045,f=2100)=>{for(let k=0;k<n;k++){K.n({t:t+k*st,f:f+(k%2)*420,q:3.2,a:.0005,d:.009,g:g*1.3});K.n({t:t+k*st,f:760,q:2.4,a:.0006,d:.012,g:g*.7})}},
 f14Bell=(K,t,f,g,d)=>{for(const[m,v,k]of[[.5,.5,1.3],[1,1,1],[1.2,.35,.7],[2,.5,.6],[2.76,.32,.35],[4.1,.18,.2]])K.o({t,f:f*m,a:.0015,d:d*k,g:g*v*.4,r:.5});K.n({t,f:f*3.4,q:1.4,a:.0006,d:.016,g:g*1.4});K.n({t,f:f*1.5,q:1.3,a:.0006,d:.04,g})};
// 저녁 종: 세 번 울리고, 시곗바늘이 거꾸로 감겨 하루의 처음에 딱 선다. 2.6초에 음악이 첫 마디부터 시작한다
def('f14.bell',4.2,.84,K=>{[0,.72,1.44].forEach((t,k)=>f14Bell(K,t,293.66,1-k*.08,1.7));for(let k=0;k<26;k++){const t=1.5+1.0*(1-Math.pow(1-k/26,1.7));K.n({t,f:2500-k*30,q:3,a:.0006,d:.009,g:.35+k*.02,p:Math.sin(k*.8)*.5})}K.n({t:1.5,f:[700,2600],q:1.1,a:1,d:.03,g:.9});K.n({t:2.55,f:1500,q:1.5,a:.0006,d:.025,g:2.2});body(K,2.55,230,.05,1)},.9);
// 도망친 목마: 나무 발굽 / 태엽 감기는 울음
[0,1].forEach(i=>def('f14.hoof'+i,.5,.62,K=>{[0,.085,.2].forEach((t,k)=>{K.n({t,f:900-k*90+i*80,q:3,a:.0006,d:.026,g:1.5});body(K,t,330+i*30,.03,.7)})},.1));
def('f14.neigh',1.1,.46,K=>{voice(K,{f:[620,780,540,420],d:.62,v:'iea',z:.9,g:.6,b:.6,j:1.6,jr:22,rough:[17,.7],a:.02});f14Gear(K,.5,9,.5,.04,1700)},.2);
// 십만 번째 케이크: 철퍽 걸음 / 크림 튀김
[0,1].forEach(i=>def('f14.cake'+i,.6,.6,K=>{wet(K,0,1);body(K,0,170-i*14,.08,1);K.n({t:.03,f:[500,260],q:1.1,a:.01,d:.12,g:1})},.1));
def('f14.cream',.7,.62,K=>{wet(K,0,1.1);for(let k=0;k<7;k++)K.n({t:.03+k*.032,f:650+K.r()*700,q:2.4,a:.0015,d:.026,g:.9*(1-k*.1),p:K.r()-.5});[0,.09,.17].forEach((t,k)=>starBit(K,.05+t,['d6','f#6','a6'][k],.14,.1))},.15);
// 풍선 광대: 웃다가 늘 같은 데서 끊긴다 / 풍선을 비벼 던진다 / 펑
def('f14.laugh',1.3,.48,K=>{[520,600,560,640,590].forEach((f,k)=>voice(K,{t:k*.13,f:[f,f*.84],d:.09,v:'ia',z:.7,g:.6,b:.5,a:.008,rough:[30,.3]}));voice(K,{t:.66,f:[650,655],d:.05,v:'i',z:.7,g:.7,b:.4,a:.005});K.n({t:.725,f:2100,q:2.4,a:.0005,d:.012,g:1.6});f14Gear(K,.78,5,.4,.05)},.15);
def('f14.toss',.5,.36,K=>{for(let k=0;k<9;k++)K.n({t:k*.012,f:1300+k*70,q:5,a:.001,d:.012,g:1});K.n({t:.1,f:[600,1500],q:1.1,a:.05,d:.12,g:1})},.1);
def('f14.pop',.6,.8,K=>{tick(K,0,1);K.n({f:[3200,900],q:.7,a:.0005,d:.035,g:2.6});body(K,0,240,.05,1.3);pcrisp(K,.03,.12,5,1600,1100,.5)},.25);
// 태엽 병정: 언제나 세 걸음, 그리고 찌른다
[0,1,2].forEach(i=>def('f14.step'+i,.35,.4,K=>{K.n({f:[1000,1000,1250][i],q:2.4,a:.0006,d:.022,g:1.5});body(K,0,[250,250,290][i],.03,.9);iron(K,.004,1480,.025,.25);f14Gear(K,.06,2,.25)},.08));
def('f14.stab',.6,.66,K=>{K.n({f:[900,3000],q:1.3,a:.04,d:.04,g:1.5});iron(K,.05,1180,.08,.8);body(K,.05,230,.04,1.1);K.n({t:.05,f:2100,q:1.5,a:.0006,d:.02,g:1.8})},.15);
// 춤추는 빈 옷: 빙글 / 덮침
def('f14.twirl',1,.48,K=>{[0,.24,.46].forEach((t,k)=>K.n({t,f:[500+k*80,1200+k*150,600],q:1,a:.1,d:.14,g:1.2,p:k%2?.4:-.4}));f14Gear(K,.06,8,.2,.09,2600)},.15);
def('f14.drape',.7,.58,K=>{K.n({f:[420,1300,500],q:.8,a:.06,d:.2,g:1.9});K.n({t:.12,f:700,q:1,a:.004,d:.06,g:1.6});body(K,.12,190,.06,.9)},.15);
// ── 보스 내일을 잠근 여왕 ── 내려찍는 자리마다 종의 높이가 다르다(레 파# 라 레). 「한 번 더」에서 같은 높이가 같은 차례로 돌아오니 귀로도 외울 수 있다
const F14N=[293.66,369.99,440,587.33];
F14N.forEach((f,i)=>{def('f14.strike'+i,1.6,.9,K=>{K.n({f:[2200,900],q:1.1,a:.05,d:.015,g:1});const t=.05;tick(K,t,1);body(K,t,158,.12,1.5);low(K,t,52,.2,.3);crack(K,t,1400,.06,1,7);iron(K,t,f*1.5,.12,.7);f14Bell(K,t,f,1.3,1);f14Gear(K,t+.1,4,.35)},.5);
 def('f14.again'+i,1.7,.94,K=>{K.n({f:[500,2400],q:1,a:.07,d:.01,g:1.2});const t=.07;f14Bell(K,t,f,1.7,1.2);f14Bell(K,t+.05,f*2,.5,.5);K.n({t,f:[3400,700],q:.8,a:.001,d:.16,g:2});body(K,t,168,.13,1.4);crack(K,t,1800,.12,1.1,10);for(let k=0;k<5;k++)K.n({t:t+.06+k*.05,f:2300+k*200,q:2.6,a:.0006,d:.012,g:.6,p:K.r()-.5})},.6)});
// 「한 번 더.」: 바늘이 방금을 거꾸로 감는다
def('f14.onemore',1.5,.62,K=>{for(let k=0;k<20;k++){const t=.9*(1-Math.pow(1-k/20,1.8));K.n({t,f:2600-k*50,q:3,a:.0006,d:.01,g:.5+k*.03,p:Math.cos(k)*.5});}K.n({f:[500,2400],q:1,a:.85,d:.03,g:1});K.n({t:.93,f:1500,q:1.5,a:.0006,d:.024,g:2});f14Bell(K,.94,587.33,.6,.5)},.4);
def('f14.spin',2.2,.66,K=>{for(let k=0;k<11;k++)K.n({t:k*.17,f:[500,1300,520],q:.9,a:.07,d:.1,g:1.3,p:k%2?.55:-.55});f14Gear(K,0,44,.4,.042,1900);for(let k=0;k<11;k++)iron(K,k*.17+.05,1650,.03,.35)},.2);
roar('clockqueen',.64,K=>{f14Gear(K,0,18,.7,.06,1700);f14Bell(K,0,293.66,.9,1.8);f14Bell(K,.9,293.66,1.1,2);body(K,.9,140,.14,1.1);voice(K,{t:1.15,f:[262,300,277,240],d:1.3,v:'aeo',z:.94,g:.5,b:.5,j:.9,jr:8,a:.08,s:.7,dr:1.6,r:.6});K.n({t:1,f:[500,1100,500],q:.9,a:.4,d:.9,g:.7})},1.8);
roar('clockqueen2',.76,K=>{for(const[t,f]of[[0,587.33],[.16,440],[.32,369.99],[.48,293.66]])f14Bell(K,t,f,1.1,1.1);crack(K,.48,1500,.25,1.2,14);body(K,.48,138,.17,1.4);f14Gear(K,.5,26,.7,.03,2300);voice(K,{t:.7,f:[300,370,330,230],d:1.1,v:'aea',z:.94,g:.6,b:.9,j:1.6,jr:16,rough:[22,.4],a:.05,s:.7,dr:1.8,r:.6})},1.8);
// ── 15층 부서진 관문 ── 노크 세 번과 그 뒤의 고요가 전부다. 세 번은 같은 크기로 멀고 무겁게, 네 번째는 문이 부서지는 크기로 낸다. 고요에는 아무 소리도 넣지 않는다
const f15Kn=(K,t,g,f=118)=>{K.n({t,f:f*2.9,q:1.6,a:.0015,d:.11,g:g*1.9,r:.7});K.n({t,f:f*5.1,q:1.7,a:.001,d:.05,g:g*1.1,r:.7});body(K,t,f,.17,g*1.2);low(K,t,52,.3,g*.35);K.n({t:t+.19,f:f*2.6,q:1.3,a:.03,d:.26,g:g*.35,r:1})};
[0,1,2].forEach(i=>def('f15.knock'+i,2.2,.72,K=>f15Kn(K,0,1,[118,116,113][i]),1.5));
def('f15.four',4.2,1,K=>{tick(K,0,1);f15Kn(K,0,1.5,104);crack(K,0,1100,.4,1.9,30);body(K,.01,140,.3,1.8);low(K,0,40,.7,.7);for(let k=0;k<9;k++)woody(K,.02+k*.055+K.r()*.02,.09,210+K.r()*330,1.3*(1-k/11));iron(K,.03,233,.7,.9);iron(K,.05,349,.5,.6);K.n({w:'lowpass',f:[3600,240],a:.002,d:.9,g:1.3,r:.5});debris(K,.1,1.7,34,1200,.9);K.n({t:.35,f:[700,1700,1200],q:.9,a:.5,h:.4,d:1.6,g:.7,r:.5})},1.2);
// 걸어 다니는 문짝: 삐걱 걸음 / 손잡이를 맞고 쾅 닫힘
[0,1].forEach(i=>def('f15.creak'+i,.9,.58,K=>{for(let k=0;k<13;k++){const t=.5*Math.pow(k/13,.8);ringy(K,t,[300+k*9+i*40,560+k*16,1040+k*24],8,.03,.55+.4*Math.sin(k*.5))}body(K,.55,165,.08,1.1)},.2));
def('f15.shut',1.4,.94,K=>{tick(K,0,1);body(K,0,150,.15,1.7);low(K,0,50,.25,.35);woody(K,0,.07,260,1.5);crack(K,0,1200,.05,1.2,6);iron(K,.01,520,.22,.9);iron(K,.13,690,.12,.5);K.n({f:[500,1100],q:.8,a:.02,d:.25,g:.8})},.5);
// 사슬 사냥개: 쩔그렁 짖음 / 팽팽하게 당겨짐
[0,1].forEach(i=>def('f15.clank'+i,.6,.52,K=>{for(let k=0;k<7;k++)iron(K,k*.03+K.r()*.012,720+((k*131+i*77)%360),.05,.8*(1-k*.06));K.n({f:[1500,800],q:1.1,a:.002,d:.07,g:1.3});body(K,0,230,.05,.8)},.15));
def('f15.yank',1,.74,K=>{for(let k=0;k<6;k++)iron(K,k*.022,800+k*75,.03,.6);iron(K,.14,430,.28,1.2);iron(K,.145,655,.2,.8);body(K,.14,185,.07,1.2);K.n({t:.14,f:1700,q:1.4,a:.0006,d:.03,g:2})},.25);
// 하얀 나방: 가루 날갯짓 / 가루. 색이 빠지며 소리도 옅어진다
[0,1].forEach(i=>def('f15.moth'+i,.9,.34,K=>{for(let k=0;k<9;k++)K.n({t:k*.07,f:[700,1300,800],q:1.1,a:.018,d:.03,g:1.1*(1-k*.06),p:(k%2?.15:-.15)+i*.2-.1})},.15));
def('f15.dust',1.1,.4,K=>{K.n({f:[2400,1100],q:.8,a:.05,d:.5,g:1.1});for(let k=0;k<16;k++)K.n({t:.05+.7*Math.pow(k/16,.8),f:2600+K.r()*1800,q:4,a:.001,d:.012,g:.6*(1-k/18),p:K.r()-.5})},.5);
// 빛바랜 기사: 발맞춘 쇠걸음 / 칼
[0,1].forEach(i=>def('f15.march'+i,.5,.42,K=>{body(K,0,195-i*16,.06,1.1);iron(K,.006,560+i*60,.05,.55);iron(K,.05,930,.03,.3);debris(K,.02,.08,4,1500,.35)},.15));
def('f15.blade',.7,.62,K=>{K.n({f:[1000,3100,1700],q:1.2,a:.06,d:.1,g:1.7});iron(K,.09,1240,.16,.7);body(K,.09,215,.04,.9)},.2);
def('f15.gape',1.1,.78,K=>{woody(K,0,.16,360,1.2);K.n({t:.08,f:[420,1700,900],q:.9,a:.09,d:.3,g:1.8});snarl(K,.1,.3,.7,420);body(K,.1,160,.09,1.1)},.3);
// ── 보스 노크하던 기사 ── 주먹 세 번은 가볍고 마르게, 네 번째는 온 힘으로. 혼석 「네 번째 노크」는 mark 셋과 mfour
[0,1,2].forEach(i=>def('f15.fist'+i,1.2,.78,K=>{tick(K,0,.8);f15Kn(K,0,1.1,138-i*5);iron(K,.004,466,.06,.5);debris(K,.03,.16,5,1400,.4)},.6));
def('f15.last',3.2,1,K=>{K.n({f:[700,260],q:.9,a:.07,d:.02,g:1});const t=.06;tick(K,t,1);body(K,t,128,.26,2);body(K,t+.01,215,.14,1.3);low(K,t,42,.55,.6);slab(K,t,240,2);crack(K,t,1200,.26,1.9,24);iron(K,t+.01,311,.5,1);woody(K,t+.02,.16,250,1.2);K.n({t,w:'lowpass',f:[3600,260],a:.001,d:.6,g:1.2,r:.4});debris(K,t+.05,1.2,24,1200,.8)},.9);
def('f15.tremble',.9,.5,K=>{for(let k=0;k<16;k++)iron(K,k*.045+K.r()*.008,980+(k%3)*90,.02,.5*(.5+k/20))},.05);
def('f15.hold',1.6,.4,K=>{puff(K,{v:'o',z:1.25,d:.75,a:.16,g:1});iron(K,.1,620,.06,.3);iron(K,.24,540,.06,.25)},.5);
def('f15.frame',1.5,.94,K=>{woody(K,0,.12,300,.9);whoosh(K,.05,280,.45,1.5);const t=.4;tick(K,t,.9);body(K,t,145,.15,1.6);woody(K,t,.1,230,1.4);crack(K,t,1200,.12,1.3,10);debris(K,t+.03,.5,12,1200,.6)},.4);
def('f15.white',3.4,.46,K=>{K.n({f:[500,1500,900],q:1.4,a:1,h:.4,d:1.4,g:1.4,p:-.3});K.n({t:.2,f:[1200,2900,1900],q:2.2,a:1.1,h:.2,d:1.2,g:.6,p:.4});for(let k=0;k<10;k++)K.n({t:.5+k*.2,f:2600,q:5,a:.02,d:.06,g:.25,p:K.r()*1.4-.7})},1);
[0,1,2].forEach(i=>def('f15.mark'+i,.7,[.44,.5,.58][i],K=>{K.n({f:[420,420,420][i],q:1.7,a:.001,d:.06,g:1.6});body(K,0,172,.07,.9);iron(K,.004,466,.03+i*.015,.3+i*.12)},.35));
def('f15.mfour',2.3,1,K=>{tick(K,0,1);body(K,0,138,.2,1.9);low(K,0,46,.4,.5);woody(K,0,.15,270,1.5);crack(K,0,1300,.2,1.8,20);iron(K,.005,349,.3,.8);K.n({w:'lowpass',f:[3800,280],a:.001,d:.45,g:1.1,r:.3});debris(K,.05,.8,20,1400,.8)},.6);
// 깨어남: 문틀을 세 번 두드리고, 대답이 없다. 말 대신 빈 투구에서 숨이 샌다 / 절반: 하얀 바람이 새어 든다
roar('knocker',.8,K=>{[0,.5,1].forEach(t=>f15Kn(K,t,1,118));voice(K,{t:1.75,f:[92,104,84],d:1,v:'oao',z:1.36,g:.45,b:1.9,j:.9,jr:20,a:.18,s:.7,dr:1.8,r:.9});iron(K,1.8,311,.3,.3)},2);
roar('knocker2',.84,K=>{body(K,0,130,.2,1.6);woody(K,0,.2,240,1.5);crack(K,0,1200,.3,1.4,18);iron(K,.02,311,.5,.8);voice(K,{t:.3,f:[110,128,96,74],d:1.3,v:'aoa',z:1.36,g:.6,b:1.5,j:1.5,jr:30,rough:[24,.6],a:.06,s:.7,dr:2.4,r:.7});K.n({t:.5,f:[600,1700,1100],q:1.3,a:.9,h:.2,d:1.3,g:1,p:.3,r:.5})},2);
// ── 원정대 야만전사의 새 스킬 ── 들소는 발굽과 콧김, 갈고리는 사슬, 바위는 돌과 흙, 북은 가죽과 나무. 달리고 구르는 소리는 부딪히는 순간 끊긴다
def('s10.bull',1.6,.66,K=>{const snort=(t,g)=>{K.n({t,f:[900,480],q:1.1,a:.02,d:.15,g});K.n({t,w:'highpass',f:2400,a:.015,d:.08,g:g*.22});K.n({t,f:330,q:2,a:.02,d:.12,g:g*.9})};snort(0,1.7);snort(.62,1);
  let t=.05;for(let k=0;k<6;k++){[0,.07,.15].forEach((x,j)=>{const g=.8+.25*(j===2)+k*.05;body(K,t+x,200-j*18,.045,g);K.n({t:t+x,f:820-j*110,q:1.5,a:.0008,d:.028,g:g*1.3,p:j%2?.15:-.15})});debris(K,t+.1,.1,3,1200,.28);t+=.255-k*.008}K.n({w:'lowpass',f:[420,900,700],a:.15,h:.9,d:.4,g:.45})},.1);
def('s10.ram',1.2,.96,K=>{tick(K,0,1);body(K,0,148,.15,1.8);body(K,.003,255,.08,1.3);low(K,0,50,.3,.4);crack(K,0,1250,.08,1.2,8);slab(K,0,300,1.3);K.n({t:.02,f:[800,400],q:1,a:.02,d:.16,g:.9});debris(K,.05,.35,10,1300,.5)},.25);
def('s10.hook',.8,.62,K=>{K.n({f:[500,1700,1000],q:.9,a:.07,d:.15,g:1.4});for(let k=0;k<13;k++)iron(K,.02+k*.018+K.r()*.006,760+(k*97)%420,.035,.55+k*.02)},.1);
def('s10.yank',1,.94,K=>{for(let k=0;k<4;k++)iron(K,k*.012,900-k*110,.05,.7);const t=.02;tick(K,t,.9);[0,.035,.075].forEach((x,k)=>{body(K,t+x,180-k*18,.085,1.4-k*.3);K.n({t:t+x,f:[1100,480],q:.9,a:.0008,d:.07,g:1.7-k*.4,p:[0,-.3,.3][k]})});low(K,t,54,.2,.3);iron(K,t,410,.14,.7);debris(K,t+.05,.2,6,1200,.4)},.2);
def('s10.pull',1,.84,K=>{K.n({f:[300,760],q:.9,a:.12,d:.1,g:1.2});for(let k=0;k<12;k++)K.n({t:.01+k*.014,f:600+K.r()*900,q:2,a:.001,d:.02,g:.8});slab(K,.16,270,1.6);body(K,.16,155,.11,1.3);crack(K,.15,1000,.08,1,8);debris(K,.2,.4,14,1000,.6)},.15);
def('s10.roll',2.2,.6,K=>{K.n({f:[330,520,420],q:.8,a:.1,h:1.6,d:.3,g:1});K.n({w:'lowpass',f:220,a:.1,h:1.6,d:.3,g:.6});let t=.04;while(t<1.9){const j=K.r();slab(K,t,210+j*70,.7+j*.3,(j-.5)*.5);body(K,t,150+j*25,.05,.6);K.n({t:t+.03,f:900+j*700,q:1.8,a:.001,d:.025,g:.5,p:.5-j});t+=.125+K.r()*.05}},.08);
def('s10.break',1.5,.97,K=>{tick(K,0,1);slab(K,0,240,2);slab(K,.02,370,1.3);body(K,0,142,.17,1.7);low(K,0,48,.3,.4);crack(K,0,1300,.22,1.7,20);for(let k=0;k<7;k++)slab(K,.09+k*.07+K.r()*.03,360+K.r()*260,.7*(1-k/9),K.r()*1.6-.8);debris(K,.06,.8,20,1300,.7)},.3);
// 조상의 북: 여덟 번 이어져도 귀가 아프지 않게 채의 딱 소리를 빼고, 가죽의 둥근 울림과 나무통만 남긴다. 두 벌을 번갈아 친다
[0,1].forEach(i=>def('s10.drum'+i,1,.56,K=>{const f=i?112:119;K.o({f:[f*1.12,f],a:.004,d:.34,g:1});K.o({f:f*1.59,a:.004,d:.2,g:.6});K.o({f:f*2.14,a:.004,d:.15,g:.55});K.o({f:f*2.92,a:.004,d:.1,g:.34});K.n({f:[680,340],q:.9,a:.003,d:.1,g:3.2});K.n({f:470,q:3,a:.002,d:.07,g:2});low(K,0,58,.3,.22)},.35));
// 이어 덮치기: 사냥 내내 1초에 한 번쯤. 아주 짧은 바람 하나
[0,1,2].forEach(i=>def('s10.lunge'+i,.22,.2,K=>{const f=[900,1040,800][i];K.n({f:[f*.6,f*1.5,f*.8],q:1,a:.035,d:.08,g:1});K.n({w:'lowpass',f:380,a:.03,d:.05,g:.25})}));
// ── 원정대 드워프의 새 스킬 ── 술통은 속이 빈 나무, 단지는 질그릇과 심지, 자석은 쇠의 낮은 울림, 병정은 태엽과 작은 북. 오래 나는 소리 넷은 끝나는 순간 끊긴다
const s10Gear=(K,t,n,st,g)=>{for(let k=0;k<n;k++){K.n({t:t+k*st,f:2100+(k%2)*420,q:3.2,a:.0005,d:.009,g:g*1.3});K.n({t:t+k*st,f:760,q:2.4,a:.0006,d:.012,g:g*.7})}},
 s10Blast=(K,t,g,f=132)=>{tick(K,t,g);body(K,t,f,.19,1.7*g);body(K,t+.004,f*1.75,.09,1.1*g);low(K,t,46,.35,.45*g);crack(K,t,1200,.12,1.3*g,12);K.n({t,w:'lowpass',f:[3600,260],a:.001,d:.4,g:1.2*g,r:.3});K.n({t:t+.03,f:[900,420],q:.8,a:.02,d:.35,g:.9*g})};
def('s10.keg',1.7,.62,K=>{let t=0,j=0;while(t<1.45){const w=j%2;woody(K,t,.06,[250,205][w],1.1);K.n({t,f:[620,480][w],q:3,a:.001,d:.05,g:1.1,p:w?.2:-.2});body(K,t,165-w*15,.05,.6);if(j%3===0)K.n({t:t+.03,f:1500,q:2,a:.001,d:.02,g:.5});t+=Math.max(.085,.17-j*.012);j++}K.n({f:[420,640,560],q:.9,a:.12,h:1,d:.35,g:.7});for(let k=0;k<4;k++)glug(K,.15+k*.33,230+k*25,.35)},.1);
def('s10.kegpop',1.5,.97,K=>{s10Blast(K,0,1);for(let k=0;k<8;k++)woody(K,.02+k*.045+K.r()*.02,.05,260+K.r()*340,1.1*(1-k/11));iron(K,.06,520,.12,.45);debris(K,.08,.6,16,1400,.6);wet(K,.03,.6)},.35);
def('s10.potset',.5,.5,K=>{body(K,0,210,.05,1);K.n({f:780,q:5,a:.001,d:.07,g:1.5});K.n({f:1240,q:6,a:.001,d:.05,g:.7});debris(K,.01,.08,4,1400,.4);K.n({t:.12,f:[1400,3200],q:1.2,a:.02,d:.16,g:1})});
def('s10.fuse',7.4,.17,K=>{for(let k=0;k<37;k++){const t=k*.2,g=.55+k/80;K.n({t,f:2500+K.r()*600,q:.9,a:.05,h:.1,d:.08,g})}for(let k=0;k<110;k++)K.n({t:K.r()*7.2,f:1700+K.r()*2600,q:3,a:.0006,d:.011,g:1+K.r(),p:K.r()-.5})});
// 단지를 치는 순간: 먼저 딱, 바로 쇠와 질그릇이 함께 맑게 운다. 그 뒤에 날아가는 바람
def('s10.pothit',.9,.96,K=>{K.n({f:3300,q:.9,a:.0004,d:.012,g:3});tick(K,0,1);body(K,0,235,.06,1.5);K.n({f:[1500,900],q:1,a:.0006,d:.035,g:2.4});iron(K,.002,784,.16,1);K.n({f:1180,q:7,a:.0008,d:.09,g:1.6});K.n({t:.04,f:[700,2200,1400],q:1.1,a:.06,d:.24,g:1.1,p:.2})},.3);
def('s10.potboom',1.9,1,K=>{s10Blast(K,0,1.25,122);rumble(K,.05,82,.7,.6);for(let k=0;k<9;k++)K.n({t:.03+k*.05+K.r()*.03,f:1100+K.r()*900,q:6,a:.0008,d:.03,g:.9*(1-k/12),p:K.r()-.5});debris(K,.1,.9,20,1300,.7)},.5);
def('s10.magset',.9,.92,K=>{tick(K,0,1);iron(K,0,466,.16,1.1);body(K,0,155,.12,1.6);low(K,0,52,.25,.3);crack(K,.004,1100,.07,1,7);debris(K,.04,.25,8,1200,.5)},.2);
def('s10.mag',2.8,.55,K=>{for(const[f,g]of[[92.5,.7],[138.6,.9],[185,.9],[277,.75],[370,.5]]){K.o({f,a:.35,h:1.75,d:.45,g:g*.5});K.o({f:f*1.012,a:.35,h:1.75,d:.45,g:g*.5})}for(let k=0;k<6;k++)K.n({t:k*.4,f:[900,420],q:1.6,a:.26,d:.13,g:1+k*.15});for(let k=0;k<26;k++){const u=Math.pow(k/26,.75);iron(K,.1+u*2.25+K.r()*.03,620+K.r()*520,.03,.1+.22*u)}});
def('s10.magend',1.4,.98,K=>{for(let k=0;k<4;k++)iron(K,k*.01,980-k*130,.05,.7);const t=.02;s10Blast(K,t,1,140);iron(K,t,392,.3,1.1);iron(K,t+.004,587,.2,.7);slab(K,t,290,1.2);debris(K,t+.05,.4,10,1300,.5)},.3);
// 태엽 병정: 북은 다섯 초 동안 같은 행진, 태엽은 풀릴수록 느려진다
def('s10.toy',5.3,.6,K=>{let t=0;while(t<4.95){s10Gear(K,t,1,.03,.5);t+=.05+.06*Math.pow(t/5,2)}const sn=(t,g)=>{K.n({t,f:1900,q:.9,a:.0008,d:.045,g:g*1.3});K.n({t,f:620,q:1.6,a:.0008,d:.04,g:g*1.2});body(K,t,265,.03,g*.6)};for(let b=0;b<8;b++){const T=.08+b*.6;sn(T,1);sn(T+.3,.75);if(b%2){sn(T+.4,.4);sn(T+.5,.55)}}for(let b=0;b<3;b++)body(K,.08+b*1.8,190,.06,.9)});
def('s10.toypop',1.1,.92,K=>{s10Blast(K,0,.9,150);s10Gear(K,.06,9,.035,.9);for(let k=0;k<7;k++)iron(K,.05+k*.05+K.r()*.02,1100+K.r()*900,.03,.5*(1-k/9));debris(K,.06,.4,10,1700,.5)},.25);
// ── 거너 「검은 코트의 총잡이」 ── 여섯 발 권총 두 자루. 보통 총알은 사냥 내내 나니 짧고 마르게, 왼손과 오른손의 높이를 다르게. 여섯째만 크게 터지고 쇠가 길게 운다
// 채워지는 소리는 한 발마다 조금씩 높아져, 화면을 보지 않아도 얼마나 찼는지 들린다
const gunMech=(K,t,f,g)=>{K.n({t,f,q:2.6,a:.0005,d:.012,g:g*1.6});iron(K,t,f*.55,.025,g*.5)};
[0,1].forEach(h=>[0,1,2].forEach(i=>def('gn.shot'+h+i,.5,.58,K=>{const q=(h?1.13:1)*(1+(i-1)*.035);K.n({f:2900*q,q:.8,a:.0004,d:.011,g:2.4});body(K,0,205*q,.045,1.4);K.n({f:[1700*q,520*q],q:.8,a:.0006,d:.05,g:2});K.n({t:.012,f:[900*q,420*q],q:.8,a:.008,d:.11,g:.6,r:.2});gunMech(K,.07,1900*q,.35)},.15)));
def('gn.six',1.7,1,K=>{tick(K,0,1);body(K,0,138,.18,1.8);body(K,.003,250,.09,1.3);low(K,0,48,.3,.45);crack(K,0,1400,.09,1.5,10);K.n({f:[3400,420],q:.6,a:.0006,d:.16,g:2.4});iron(K,.005,659,.3,.55);K.n({t:.05,f:[1100,420],q:.7,a:.05,d:.6,g:.8,r:.6});gunMech(K,.2,1500,.5)},.55);
def('gn.empty',.25,.34,K=>{gunMech(K,0,2100,1);gunMech(K,.045,1500,.7)});
const gunShell=(K,t,f,g,p)=>{[0,.09,.15].forEach((x,k)=>{K.o({t:t+x,f:f*(1+k*.02),a:.0008,d:.045-k*.01,g:g*(1-k*.3)*.5,p});K.n({t:t+x,f:f*.8,q:5,a:.0006,d:.014,g:g*(1-k*.3),p})})};
def('gn.open',.8,.46,K=>{gunMech(K,0,1400,1.1);iron(K,.01,520,.06,.5);for(let k=0;k<6;k++)gunShell(K,.1+k*.035+K.r()*.02,2300+K.r()*900,.55,K.r()*1.2-.6)},.2);
[0,1,2,3,4,5].forEach(i=>def('gn.load'+i,.22,.62,K=>{const f=920*Math.pow(2,i/12);K.n({f:f*1.9,q:2.4,a:.0006,d:.014,g:1.5});K.n({f,q:4,a:.0008,d:.04,g:1.4});body(K,0,f*.28,.02,.5)}));
def('gn.close',.6,.62,K=>{for(let k=0;k<7;k++)K.n({t:k*.022,f:1900+(k%2)*260,q:3,a:.0005,d:.009,g:.6+k*.06});gunMech(K,.17,1250,1.6);body(K,.17,230,.045,1.2);iron(K,.172,740,.09,.6)},.15);
// 구르며 바로 장전: 탄피가 쏟아지고 여섯 발이 한 번에 드르륵, 일어서며 철컥
def('gn.roll',.9,.66,K=>{K.n({f:[420,1100,460],q:.9,a:.07,d:.2,g:.9});for(let k=0;k<5;k++)gunShell(K,.02+k*.03,2400+K.r()*800,.4,K.r()*1.4-.7);for(let k=0;k<6;k++){const f=920*Math.pow(2,k/12);K.n({t:.12+k*.028,f:f*1.7,q:2.6,a:.0006,d:.014,g:1.5});K.n({t:.12+k*.028,f,q:4,a:.0008,d:.02,g:1})}gunMech(K,.32,1250,1.8);body(K,.32,230,.05,1.4);iron(K,.322,784,.14,.8)},.2);
// ── 원정대 늑대인간, 엘프, 요정의 새 스킬과 거너의 총알 폭풍 ── 늑대는 이빨과 목울림과 발, 엘프는 나무와 잎과 바람, 요정은 별(유리 종), 거너는 화약. 활시위 소리는 쓰지 않는다
// 늑대 1 그림자 이빨: 스며드는 바람, 그다음 0.1초마다 한 번씩 무는 이빨 여섯(물수록 높아진다)
const s10Jaw=(K,t,q,g)=>{K.n({t,f:2700*q,q:1,a:.0004,d:.011,g:2.6*g});K.n({t:t+.009,f:1900*q,q:1.4,a:.0004,d:.022,g:1.6*g});body(K,t+.002,200*q,.07,2.1*g);crack(K,t+.008,980*q,.035,.9*g,4)},
 s10Paw=(K,t,p,g)=>{K.n({t,f:240,q:1.1,a:.001,d:.045,g:g*1.6,p});K.n({t:t+.004,f:1300,q:.9,a:.001,d:.022,g:g*.6,p})};
def('s10.fang',.55,.55,K=>{K.n({f:[500,1700],q:1,a:.05,d:.06,g:1});K.n({w:'highpass',f:3600,a:.05,d:.05,g:.25});snarl(K,0,.1,1,360)});
for(let i=0;i<6;i++)def('s10.bite'+i,.45,.74,K=>{const q=1+i*.055;s10Jaw(K,.004,q,1);K.n({f:[1900*q,700*q],q:1.3,a:.002,d:.05,g:.9,p:i%2?.3:-.3});if(i%2===0)snarl(K,.02,.07,.55,420+i*25)},.12);
// 늑대 2 물어 던지기: 물고(쿡) 으르렁대며 휘둘러, 0.3초 뒤 무리 한가운데 떨어진다
def('s10.toss',.7,.8,K=>{s10Jaw(K,0,.88,1.1);snarl(K,.03,.2,1.3,300);K.n({t:.1,f:[380,1500,620],q:1,a:.1,d:.16,g:1.5});cloth(K,.08,.16,.5)},.12);
def('s10.tossed',1.3,.95,K=>{tick(K,0,.9);body(K,0,128,.17,1.8);body(K,.003,232,.1,1.3);low(K,0,50,.28,.4);crack(K,.003,950,.09,1.4,9);K.n({t:.012,w:'lowpass',f:[2400,300],a:.002,d:.28,g:1.1,r:.3});for(let k=0;k<5;k++)body(K,.06+k*.055+K.r()*.02,190+K.r()*90,.045,.75*(1-k/7));debris(K,.07,.45,10,1200,.5)},.3);
// 늑대 3 늑대 떼: 다섯 마리가 달려 나가는 0.8초. 왼쪽부터 오른쪽까지 발소리와 목울림이 벌어진다
def('s10.pack',1.5,.86,K=>{snarl(K,0,.22,1.3,310);snarl(K,.03,.2,1,390);K.n({f:[300,900,500],q:.9,a:.12,h:.35,d:.4,g:.9});for(let w=0;w<5;w++){const p=(w-2)*.42,o=w*.017;for(let k=0;k<6;k++){const t=.05+o+k*.135,g=.95*Math.sin(Math.PI*(k+1.2)/7.5);s10Paw(K,t,p,g);s10Paw(K,t+.045,p,g*.7)}if(w%2===0)snarl(K,.28+w*.09,.12,.8,350+w*30)}},.25);
def('s10.packend',.9,.5,K=>{for(let w=0;w<5;w++)K.n({t:w*.025,f:[900+w*120,2600+w*200],q:1.3,a:.02,d:.2,g:.8,p:(w-2)*.4});K.n({f:[420,260],q:1,a:.01,d:.2,g:.8})},.35);
// 늑대 4 보름달: 숨을 모아 길게 우는 목, 둘레의 공기가 식는다. 초승달 발톱은 세 줄이 한꺼번에 긋고 뻗어 나간다
def('s10.moon',2.6,.84,K=>{body(K,0,120,.16,1.3);low(K,0,50,.35,.4);warden(K,.06,1.25,230,760,17,.55);voice(K,{t:.1,f:[196,392,415,392,330],d:1.5,v:'uoou',z:1.02,g:.55,b:.14,j:.1,a:.16,s:.6,r:.8});K.n({t:.1,f:[1500,3200,2200],q:1.1,a:.5,h:.5,d:.9,g:.42,r:.7});for(let k=0;k<3;k++)starBit(K,.32+k*.19,['d5','a5','d6'][k],.4,.6)},.6);
for(let i=0;i<2;i++)def('s10.claw'+i,.75,.84,K=>{const q=i?1.09:1;for(let k=0;k<3;k++)K.n({t:k*.014,f:[3400*q+k*350,1100*q],q:1.6,a:.001,d:.07,g:1.3,p:(k-1)*.35});body(K,0,225*q,.05,1);crack(K,.01,1300*q,.05,1,5);K.n({t:.03,f:[700*q,1900*q,800*q],q:1,a:.05,d:.26,g:1.1,p:i?.2:-.2});iron(K,.004,988*q,.07,.3)},.25);
// 엘프 1 덩굴 화살: 나무 화살이 0.12초에 꽂히고 덩굴이 1.5초 동안 조여 든다. 끝에 가시가 한꺼번에
const s10Arr=(K,t,q,g)=>{K.n({t,f:3100*q,q:1.1,a:.0005,d:.012,g:2*g});K.n({t,f:[2600*q,1100*q],q:1,a:.004,d:.075,g:1.7*g});body(K,t,310*q,.03,.9*g)},
 s10Leaf=(K,t,d,n,g)=>{for(let k=0;k<n;k++)K.n({t:t+d*k/n+K.r()*.02,f:2300+K.r()*2300,q:1.8,a:.003,d:.022,g:g*(.5+K.r()*.7),p:K.r()*1.4-.7})};
def('s10.vine',2.1,.7,K=>{s10Arr(K,0,1,1);body(K,.12,200,.07,1.5);woody(K,.12,.05,420,1.2);K.n({t:.12,f:900,q:1.1,a:.0008,d:.05,g:1.8});for(let k=0;k<4;k++)woody(K,.24+k*.34,.26,150+k*26,1+k*.22);s10Leaf(K,.18,1.45,44,.85);K.n({t:.2,f:[360,520,760],q:1.1,a:.7,h:.45,d:.12,g:.9})},.2);
def('s10.vinepop',1.2,.94,K=>{for(let k=0;k<9;k++){const t=k*.011;K.n({t,f:2200+K.r()*1700,q:1.5,a:.0004,d:.014,g:1.5,p:K.r()*1.4-.7})}body(K,0,160,.13,1.7);body(K,.004,300,.07,1.1);low(K,0,54,.2,.35);woody(K,.004,.09,520,1.4);crack(K,.006,1250,.07,1.1,8);s10Leaf(K,.06,.5,22,.9);debris(K,.05,.35,8,1900,.4)},.3);
// 엘프 2 매 부르기: 높고 거친 매의 울음과 날개 네 번. 내리꽂힘은 부르는 바람 없이 바로 닿고, 그 앞 0.22초는 바람만
def('s10.hawk',1.7,.66,K=>{const cry=(t,d,g,p)=>{for(let x=0;x<d;x+=.0085){const u=x/d,f=2750-u*720,e=Math.min(1,u*9)*Math.pow(1-u,.55);K.n({t:t+x,f:f*(1+K.r()*.03),q:9,a:.001,d:.011,g:g*e*3,p,r:.5});K.n({t:t+x,f:f*1.52,q:8,a:.001,d:.009,g:g*e*1.2,p,r:.4})}};cry(.06,.62,1,.25);cry(.78,.4,.45,.5);for(let k=0;k<4;k++)K.n({t:k*.15,f:[260,620,330],q:1,a:.04,d:.08,g:1.5*(1-k*.14),p:k*.15})},.5);
def('s10.dive',.45,.42,K=>{K.n({f:[700,2600],q:1.2,a:.17,d:.05,g:1.4});K.n({f:[300,900],q:1,a:.17,d:.05,g:.9})});
def('s10.peck',.7,.82,K=>{K.n({f:3000,q:1,a:.0004,d:.012,g:2.4});body(K,0,205,.07,1.5);crack(K,.002,1150,.05,1.1,6);for(let k=0;k<3;k++)K.n({t:.006+k*.012,f:[2900-k*300,1200],q:1.7,a:.001,d:.045,g:.8});for(let k=0;k<2;k++)K.n({t:.1+k*.12,f:[300,720,380],q:1,a:.03,d:.07,g:1.1-k*.3});s10Leaf(K,.04,.2,5,.35)},.15);
// 엘프 3 꿰뚫는 화살: 활 나무가 0.45초 동안 휘며 조이고, 놓는 순간 굵은 바람이 한 줄을 끝까지 꿰뚫는다
def('s10.pierce',.6,.56,K=>{for(let k=0;k<26;k++){const u=k/26,t=.43*Math.pow(u,.8);K.n({t,f:520+u*700+K.r()*80,q:5,a:.0006,d:.016,g:.7+u*1.2});K.n({t,f:190+u*90,q:3,a:.001,d:.02,g:.8+u*.6})}K.n({f:[500,1500],q:1.3,a:.38,d:.05,g:1.1})});
def('s10.piercego',1.5,1,K=>{tick(K,0,1);body(K,0,150,.15,1.8);body(K,.002,290,.07,1.3);low(K,0,52,.22,.4);K.n({f:[4200,900],q:.7,a:.0005,d:.1,g:2.6});woody(K,.002,.05,360,1.1);K.n({t:.02,f:[2600,1000,480],q:.9,a:.02,d:.5,g:1.4,r:.5});for(let k=0;k<5;k++)crack(K,.035+k*.032,1500-k*110,.03,.8*(1-k*.13),4);s10Leaf(K,.12,.6,16,.5)},.4);
// 엘프 4 숲의 분신: 숲이 숨을 쉬고 나무 종 둘이 좌우에서 답한다. 분신의 화살은 늘 나므로 얇고 짧게
def('s10.twin',1.7,.66,K=>{K.n({f:[420,1300,700],q:.9,a:.18,d:.5,g:1.3});s10Leaf(K,0,.8,30,.9);[[.06,'d4',0],[.24,'a4',-.7],[.33,'d5',.7]].forEach(([t,n,p])=>{const f=hz(midi(n));K.n({t,f:f*3.9,q:5,a:.0006,d:.02,g:1,p});K.o({t,f,a:.002,d:.34,g:.62,p,r:.5});K.o({t,f:f*3.93,a:.001,d:.07,g:.24,p,r:.4});body(K,t,f*.5,.05,.5)})},.45);
for(let i=0;i<3;i++)def('s10.twinshot'+i,.3,.34,K=>{const q=1+(i-1)*.07;s10Arr(K,0,1.12*q,.8);s10Arr(K,.02,1.24*q,.6);K.n({t:.06,f:1300*q,q:1.6,a:.0006,d:.022,g:1})},.15);
// 요정 1 별 징검다리: 사라지는 반짝임, 0.06초 뒤 도착한 자리에서 별이 크게 터진다
def('s10.blink',.5,.5,K=>{['a6','e6','a5'].forEach((n,k)=>starBit(K,k*.018,n,.7,.07));K.n({f:[3600,900],q:1.1,a:.004,d:.08,g:1.2})},.25);
const s10Star=(K,t,ns,g)=>{tick(K,t,.9*g);body(K,t,165,.16,2.3*g);body(K,t+.003,320,.09,1.6*g);low(K,t,54,.25,.5*g);crack(K,t+.002,1300,.07,1*g,8);K.n({t,f:[3800,900],q:.8,a:.0005,d:.1,g:1.8*g});ns.forEach((n,k)=>starBit(K,t+.004+k*.012,n,.48*g,.34));for(let k=0;k<10;k++)K.n({t:t+.03+k*.032+K.r()*.02,f:3600+K.r()*3400,q:6,a:.0006,d:.03,g:g*.75*(1-k/12),p:K.r()*1.6-.8,r:.3})};
def('s10.blinkpop',1.4,.94,K=>s10Star(K,0,['d5','a5','d6'],1),.45);
def('s10.again',.7,.46,K=>{['d6','f#6','a6'].forEach((n,k)=>starBit(K,k*.055,n,1,.2))},.4);
// 요정 2 은하수: 1.7초 동안 쏟아지는 별빛 줄기. 흐르는 물 같은 바람 위로 작은 별이 쉴 새 없이
def('s10.river',2.1,.62,K=>{K.n({f:[1100,1900,1500],q:.8,a:.09,h:1.5,d:.25,g:1.1});K.n({f:[420,620,500],q:.9,a:.09,h:1.5,d:.25,g:1.1});K.n({w:'highpass',f:5200,a:.1,h:1.45,d:.25,g:.16});const N=['d5','f#5','a5','b5','d6','e6','f#6','a6'];for(let k=0;k<34;k++)starBit(K,.03+k*.05+K.r()*.012,N[(k*3+(K.r()*3|0))%8],.34+K.r()*.2,.09);for(let k=0;k<10;k++){body(K,k*.17,260,.035,.55);K.n({t:k*.17,f:1500,q:1.4,a:.001,d:.03,g:.8})}},.3);
// 요정 3 별자리: 이어진 수만큼 별이 하나씩 켜진다. 나눠 아픔은 유리줄 없이 작은 종, 끝은 별이 한꺼번에
['d5','a5','f#5','d6','b5','f#6','e6','a6'].forEach((n,i)=>def('s10.star'+i,.9,.52,K=>{starBit(K,0,n,1.1,.3);K.n({f:1900,q:1.6,a:.0005,d:.02,g:.9});if(i===0)K.n({f:[600,1700],q:1,a:.06,d:.2,g:.9})},.45));
for(let i=0;i<3;i++)def('s10.share'+i,.35,.3,K=>{starBit(K,0,['a5','b5','d6'][i],1,.07);starBit(K,.022,['d6','f#6','a6'][i],.6,.06);K.n({f:1400,q:1.6,a:.0006,d:.022,g:1.1})},.25);
def('s10.linkpop',1.9,.95,K=>{s10Star(K,0,['d5','f#5','a5'],1);['d6','a6','f#6','b6','d7'].forEach((n,k)=>starBit(K,.07+k*.042,n,.55*(1-k*.1),.3));for(let k=0;k<4;k++)body(K,.06+k*.045,240+k*30,.04,.7)},.55);
// 요정 4 나비 떼: 3.4초 동안 쏟아지는 날갯짓. 닿는 소리는 작은 별 셋이 돌아가며
def('s10.moth',4.1,.46,K=>{K.n({f:[700,1700],q:1,a:.06,d:.2,g:1.2});starBit(K,0,'d5',.7,.4);starBit(K,.06,'a5',.6,.4);for(let k=0;k<26;k++){const t=.03+k*.13,p=K.r()*1.6-.8;for(let j=0;j<4;j++)pflap(K,t+j*.041+K.r()*.008,.62*(1-j*.16))}for(let k=0;k<13;k++)starBit(K,.1+k*.26,['f#6','a6','d6','b6'][k%4],.24,.16);K.n({f:[520,760,600],q:.9,a:.25,h:2.9,d:.5,g:.55})},.3);
for(let i=0;i<4;i++)def('s10.mothpop'+i,.35,.46,K=>{const q=[1,1.12,1.26,1.06][i];K.n({f:2500*q,q:1,a:.0005,d:.014,g:1.8});body(K,0,285*q,.035,1.1);starBit(K,.002,['d6','e6','f#6','a6'][i],.7,.09);pflap(K,.01,.4)},.2);
// 거너 총알 폭풍: 1.3초에 스물여섯 발. 두 총이 좌우로 번갈아 돌고, 끝의 터짐 0.1초 앞에서 숨을 비운다
def('s10.storm',1.7,.95,K=>{for(let k=0;k<25;k++){const t=k*.05,h=k%2,a=t*12.4,q=(h?1.12:1)*(.97+k*.004),p=Math.sin(a)*.6,g=k%4===0?1.15:.85;K.n({t,f:2800*q,q:.8,a:.0004,d:.01,g:2.1*g,p});body(K,t,200*q,.045,1.9*g);K.n({t,f:[1600*q,620*q],q:.9,a:.0006,d:.032,g:1.5*g,p})}K.n({f:[500,900],q:.9,a:.1,h:1.05,d:.05,g:.9});for(let k=0;k<12;k++)gunShell(K,.15+k*.095,2400+K.r()*900,.28,K.r()*1.4-.7)},.15);
def('s10.stormpop',1.6,1,K=>{s10Blast(K,0,1.15,136);iron(K,.005,622,.2,.6);for(let k=0;k<7;k++)gunShell(K,.16+k*.05+K.r()*.02,2300+K.r()*1000,.5*(1-k/10),K.r()*1.6-.8);debris(K,.09,.5,9,1400,.45)},.4);
// 거너가 아직 빌려 쓰던 것: 산탄과 반동 뛰기, 화약 주머니, 결투 신청
def('s10.buck',1,.95,K=>{tick(K,0,1);body(K,0,148,.13,1.8);body(K,.003,275,.08,1.3);low(K,0,50,.22,.4);K.n({f:[3600,520],q:.6,a:.0005,d:.13,g:2.6});for(let k=0;k<9;k++)K.n({t:.006+k*.006,f:1700+K.r()*1800,q:1.6,a:.0004,d:.014,g:1.1,p:K.r()*1.2-.6});K.n({t:.03,f:[900,380],q:.8,a:.03,d:.3,g:.7,r:.4})},.35);
def('s10.pouch',.7,.5,K=>{cloth(K,0,.1,.9);K.n({f:[500,1400,700],q:1.1,a:.08,d:.12,g:1.1});body(K,.25,205,.05,1.5);K.n({t:.25,f:950,q:1,a:.001,d:.04,g:1.4});debris(K,.27,.14,7,2000,.5)});
def('s10.pouchpop',1.7,1,K=>{s10Blast(K,0,1.2,126);cloth(K,.02,.2,.8);for(let k=0;k<12;k++)K.n({t:.05+k*.03+K.r()*.02,f:1900+K.r()*2400,q:3,a:.0006,d:.014,g:1.1*(1-k/14),p:K.r()*1.6-.8});debris(K,.1,.6,12,1300,.5)},.45);
def('s10.duel',1.8,.84,K=>{gunMech(K,0,1500,1.6);iron(K,.02,440,.05,.6);gunMech(K,.11,1900,1.3);body(K,.32,130,.16,1.6);body(K,.324,262,.08,1);low(K,.32,49,.3,.4);[[392,1],[587,.6]].forEach(([f,g])=>iron(K,.32,f,.45,g));K.n({t:.32,f:[900,420],q:.9,a:.01,d:.4,g:.8,r:.5})},.5);
// ── 거너의 몸 ── 검은 코트의 총잡이. 두꺼운 코트 자락, 허리의 탄띠, 권총의 쇠. 활 소리와 잎 소리는 더 빌리지 않는다
const gnCoat=(K,t,d,g)=>{K.n({t,f:[420,1000,480],q:.9,a:d*.35,d:d*.65,g:g*1.2});K.n({t:t+d*.15,f:[1500,2600],q:.9,a:d*.2,d:d*.3,g:g*.45});for(let k=0;k<4;k++)K.n({t:t+d*(.3+k*.13),f:700+K.r()*500,q:1.6,a:.002,d:.018,g:g*.6})},
 gnBelt=(K,t,n,g)=>{for(let k=0;k<n;k++)ringy(K,t+k*.022+K.r()*.008,[1350+K.r()*300,2500+K.r()*400],7,.018,g*(1-k/n*.5))};
[0,1,2].forEach(h=>def('sw.gunner.'+h,.25,.2,K=>{gnCoat(K,0,.1+h*.02,.9);if(h===2)gnBelt(K,.03,2,.5)}));
def('sk.gunner.0',.5,.42,K=>{gnCoat(K,0,.16,1);gunMech(K,.16,1350,1.3);gunMech(K,.24,1750,1)});
def('sk.gunner.1',.9,.5,K=>{K.n({f:[500,1700,600],q:.9,a:.07,d:.28,g:1.6});for(let k=0;k<5;k++)gnCoat(K,.05+k*.055,.09,.8*(1-k*.13));gnBelt(K,.02,4,.6)},.1);
// 신들린 손: 두 총의 탄창이 함께 돌다가 철컥, 그리고 심장이 빨라진다
def('sk.gunner.2',1.7,.66,K=>{for(let k=0;k<20;k++){const t=.5*Math.pow(k/20,.72);K.n({t,f:1900+(k%2)*420+k*22,q:3.2,a:.0005,d:.011,g:1+k*.03,p:k%2?.45:-.45});K.n({t,f:760+k*12,q:2.4,a:.0006,d:.012,g:.7})}gunMech(K,.55,1200,1.9);body(K,.55,215,.06,1.5);iron(K,.552,587,.18,.9);iron(K,.556,880,.13,.5);[.72,.98,1.2,1.38].forEach((t,k)=>{body(K,t,118,.09,1.2);K.n({t,f:300,q:1.3,a:.003,d:.07,g:1.1});K.n({t,f:[500,1200],q:1,a:.06,d:.06,g:.5})})},.2);
// ── 직업의 둘째, 셋째 스킬 스물넷과 거너의 두 길 ── 맞는 소리는 직업마다 이미 있는 j.<직업>1.h를 함께 써서 한 직업의 소리로 들리게 한다. c 시작(오래가는 것은 끝나는 소리가 끊는다), e 끝
// 광전사: 사슬과 심장
def('jx.berserk2.c',1.2,.8,K=>{whoosh(K,0,760,.13,1.5);for(let k=0;k<9;k++)iron(K,.01+k*.016,980+K.r()*500,.03,.5+k*.04);const t=.125;tick(K,t,1);iron(K,t,392,.14,1);body(K,t,150,.12,1.8);K.n({t:t+.02,f:[1500,420],q:1,a:.03,d:.16,g:1.4});for(let k=0;k<12;k++)iron(K,t+.02+k*.02,760+K.r()*380,.025,.5-k*.03);body(K,t+.17,104,.13,1.3);growl(K,t,.35,.8)},.25);
def('jx.berserk3.c',5.3,.82,K=>{tick(K,0,1);body(K,0,92,.2,1.7);low(K,0,44,.3,.7);warden(K,.01,.7,500,1150,43,1.5);growl(K,0,.8,1.2);for(let t=.55,g=.9,s=.62;t<5;t+=s,s=Math.max(.27,s*.9),g+=.06){pulse(K,t,g);body(K,t,78,.07,1*g)}K.n({t:.4,f:[420,760,1500],q:1,a:4,d:.5,g:.8})},.2);
def('jx.berserk3.e',2.6,1,K=>{tick(K,0,1.4);body(K,0,78,.32,2.1);body(K,.004,186,.16,1.5);low(K,0,40,.55,1);crack(K,.002,1100,.24,1.6,20);K.n({f:[3600,360],q:.6,a:.001,d:.42,g:1.9});warden(K,.02,1,470,1100,39,2);growl(K,.02,1,1.3);rumble(K,.05,80,1,.9)},.7);
// 파괴자: 떨어지는 바위와 발 구르기
def('jx.crusher2.c',1,.6,K=>{K.n({f:[2600,1500,520],q:1.3,a:.5,d:.3,g:1.5});K.n({w:'lowpass',f:[260,620],a:.62,d:.14,g:1.4});for(let k=0;k<7;k++)K.n({t:.1+k*.1,f:900+K.r()*900,q:3,a:.002,d:.03,g:.4+k*.06,p:K.r()-.5})},.2);
def('jx.crusher2.e',3,1,K=>{tick(K,0,1.5);body(K,0,70,.38,2.4);body(K,.003,164,.2,1.8);body(K,.006,310,.1,1.1);low(K,0,36,.65,1.2);crack(K,.002,900,.3,1.9,26);K.n({w:'lowpass',f:[5200,260],a:.001,d:.5,g:1.7});rumble(K,.05,76,1.3,1.1);for(let k=0;k<8;k++)slab(K,.07+k*.035+K.r()*.02,300+K.r()*380,.9,(k%2?1:-1)*(.2+k*.07));debris(K,.15,1.3,34,1100,.95)},.8);
def('jx.crusher3.c',.7,.42,K=>{cloth(K,0,.2,.6);K.n({f:[360,900],q:1,a:.3,d:.05,g:1.2});debris(K,.05,.3,8,900,.3)},.15);
[0,1,2,3].forEach(i=>def('jx.crusher3.e'+i,1.1+i*.3,[.62,.72,.84,1][i],K=>{const q=1-i*.07;tick(K,0,1+i*.12);body(K,0,108*q,.17+i*.05,1.9);body(K,.003,232*q,.1,1.3);low(K,0,48*q,.24+i*.1,.8);crack(K,.002,1050,.1+i*.05,1.2+i*.15,9+i*5);K.n({w:'lowpass',f:[3000,320],a:.001,d:.16+i*.06,g:1.3});debris(K,.05,.25+i*.18,8+i*6,1000,.6)},.3+i*.12));
// 바람 궁수: 회오리와 깃
def('jx.wind2.c',2.8,.66,K=>{K.n({f:900,q:.8,a:.001,d:.05,g:1.2});for(let k=0;k<9;k++)gust(K,k*.28,.44,820+(k%3)*330+k*25,1.25,k%2?.55:-.55);K.n({f:[420,620,520],q:1.1,a:.4,h:1.5,d:.5,g:.8});for(let k=0;k<16;k++)K.n({t:.2+k*.15+K.r()*.05,f:2300+K.r()*1500,q:3,a:.004,d:.03,g:.5,p:K.r()*1.4-.7})},.3);
def('jx.wind2.e',1.6,.86,K=>{tick(K,0,1);body(K,0,128,.17,1.7);body(K,.003,260,.09,1.1);low(K,0,52,.25,.7);K.n({f:[3400,700],q:.6,a:.001,d:.26,g:2});for(let k=0;k<4;k++)gust(K,.02+k*.07,.42,1900-k*340,1.3-k*.22,k%2?.6:-.6);crack(K,.002,2000,.08,1,8)},.5);
def('jx.wind3.c',1.6,.56,K=>{for(let k=0;k<12;k++){pflap(K,.02+k*.036,.55+k*.02);}for(let k=0;k<3;k++)gust(K,k*.3,.5,1500+k*260,1,k%2?.6:-.6);['a5','c#6','e6'].forEach((n,k)=>starBit(K,.12+k*.12,n,.4,.3))},.5);
// 그림자 사수: 덫과 장막
def('jx.shadow2.c',.9,.56,K=>{[0,.1,.2].forEach((t,k)=>{gunMech(K,t,1700-k*160,1.1);body(K,t,210-k*18,.05,1);woody(K,t+.02,.05,420,.7)});K.n({t:.05,f:[900,420],q:1,a:.05,d:.3,g:.8})},.2);
def('jx.shadow2.e',1.6,.86,K=>{gunMech(K,0,2300,1.8);iron(K,.004,620,.08,.9);const t=.045;tick(K,t,1.1);body(K,t,120,.18,1.9);body(K,t+.003,246,.1,1.2);low(K,t,48,.3,.8);K.n({t,f:[500,2200,700],q:.7,a:.03,d:.3,g:1.7});crack(K,t,1500,.1,1.1,9);warden(K,t+.03,.5,420,900,37,1)},.5);
def('jx.shadow3.c',2.2,.5,K=>{K.n({f:[1800,420],q:1,a:.02,d:.26,g:1.5});cloth(K,0,.3,.9);K.n({t:.15,w:'lowpass',f:[520,260],a:.3,h:1.1,d:.5,g:1});[.35,.95,1.45,1.8].forEach((t,k)=>pulse(K,t,.8+k*.2));woody(K,1.4,.5,290,.6)},.25);
def('jx.shadow3.e',1.8,.96,K=>{tick(K,0,1.4);for(let k=0;k<8;k++){const t=k*.014;K.n({t,f:2900-k*120,q:1,a:.0004,d:.014,g:1.6});body(K,t+.05,300-k*12,.04,.9)}body(K,.05,112,.2,2);low(K,.05,46,.34,.8);crack(K,.052,1900,.12,1.3,13);K.n({t:.05,f:[3600,700],q:.7,a:.001,d:.22,g:1.6})},.55);
// 별의 마도사: 검은 별과 별의 문
def('jx.astral2.c',1.7,.68,K=>{tick(K,0,.7);K.n({f:[3400,1500,380],q:1.1,a:1.25,d:.2,g:1.5});K.n({w:'lowpass',f:[180,420],a:1.3,d:.15,g:1.5});for(let k=0;k<15;k++){const u=k/15;starBit(K,.05+1.38*Math.pow(u,.62),['e7','b6','g#6','e6','b5'][Math.min(4,u*5|0)],.34+u*.25,.1)}[.3,.8,1.15,1.36].forEach((t,k)=>body(K,t,84,.08,1+k*.2))},.3);
def('jx.astral2.e',2.6,1,K=>{tick(K,0,1.4);body(K,0,84,.3,2.2);body(K,.003,196,.15,1.6);low(K,0,42,.5,1);K.n({f:[5200,420],q:.6,a:.001,d:.38,g:2});crack(K,.002,2400,.16,1.5,18);['e5','b5','e6','g#6','b6'].forEach((n,k)=>starBit(K,.006+k*.02,n,1.1,.6));for(let k=0;k<16;k++)starBit(K,.12+k*.05+K.r()*.03,['e7','b6','g#7','e6'][K.r()*4|0],.3*(1-k/20),.25);rumble(K,.05,82,.9,.8)},.9);
def('jx.astral3.c',3,.64,K=>{K.n({f:[500,2600],q:1,a:.34,d:.08,g:1.3});body(K,.36,140,.14,1.3);['e5','g#5','b5','e6','g#6','b6'].forEach((n,k)=>starBit(K,.36+k*.055,n,.8,.9));for(const[f,v]of[['e4',.09],['b4',.08],['e5',.06]])I.choir(K,.38,hz(midi(f)),1.5,v,{a:.2});K.n({t:.36,w:'highpass',f:3200,a:.01,d:.7,g:.5})},1.1);
// 숲의 인도자: 가시와 나무
def('jx.grove2.c',1.5,.84,K=>{[.05,.21,.37].forEach((t,k)=>{const q=1+k*.1;tick(K,t,.8+k*.1);body(K,t,150*q,.11,1.5+k*.2);woody(K,t,.1,300*q,1.2);crack(K,t,1500*q,.08,1.1,8+k*2);K.n({t,f:[700,2100],q:1,a:.02,d:.09,g:1.3});leafy(K,t+.02,.16,.9)})},.3);
def('jx.grove3.c',1.8,.66,K=>{body(K,0,140,.12,1.5);K.n({f:520,q:1.2,a:.001,d:.07,g:1.7});woody(K,.06,.62,210,1);leafy(K,.25,.75,1.3);for(let k=0;k<6;k++)ringy(K,.12+k*.085,[330+k*60,610+k*100],8,.05,1.1);warmBell(K,.5,hz(midi('g4')),.9,.4);warmBell(K,.62,hz(midi('d5')),.9,.35)},.5);
// 룬 기술자: 울타리와 망치 인형
def('jx.runist2.c',1.7,.72,K=>{[0,.08,.16,.24].forEach((t,k)=>{iron(K,t,340+k*46,.12,1.1);body(K,t,136+k*8,.08,1.3);K.n({t,f:620,q:1.3,a:.001,d:.04,g:1.3})});tick(K,.34,1.2);crack(K,.34,3600,.34,1.5,30);K.n({t:.34,f:[2600,4200],q:1.2,a:.01,d:.3,g:1});for(let k=0;k<14;k++)K.n({t:.4+k*.07+K.r()*.04,f:3000+K.r()*2200,q:2,a:.0005,d:.012,g:.9*(1-k/17)})},.35);
def('jx.runist3.c',1.8,.76,K=>{for(let k=0;k<9;k++)gunMech(K,k*.045,1300+(k%2)*220,.8);steamy(K,.3,.5,1.2);iron(K,.42,262,.3,1.2);body(K,.42,98,.2,1.8);body(K,.72,110,.14,1.4);iron(K,.72,300,.12,.8);K.n({t:.42,w:'lowpass',f:[1800,300],a:.001,d:.2,g:1.2})},.35);
[0,1].forEach(i=>def('jx.runist3.e'+i,1.3,.78,K=>{const q=i?1.07:1;tick(K,0,1.3);iron(K,0,286*q,.22,1.5);ringy(K,0,[590*q,960*q,1600*q],8,.04,1.5);body(K,0,92*q,.2,1.9);body(K,.004,196*q,.11,1.3);low(K,0,46,.28,.7);crack(K,.002,1150,.09,1.1,9);steamy(K,.12,.28,.6)},.3));
// 산의 방패: 벽과 성채
def('jx.bulwark2.c',1,.8,K=>{tick(K,0,1);slab(K,0,230,1.5);body(K,0,108,.16,1.7);rumble(K,.03,110,.6,1.4);for(let k=0;k<12;k++)slab(K,.05+k*.045,260+K.r()*200,.55,K.r()-.5);skid(K,.06,.5,1)},.2);
def('jx.bulwark2.e',2.1,.96,K=>{tick(K,0,1.4);body(K,0,82,.28,2.1);body(K,.003,188,.15,1.5);low(K,0,42,.42,.9);crack(K,.002,1000,.2,1.7,20);for(let k=0;k<6;k++)slab(K,.03+k*.045,280+K.r()*300,1,(k%2?.4:-.4));K.n({w:'lowpass',f:[4200,300],a:.001,d:.3,g:1.4});debris(K,.1,.9,24,1050,.9)},.6);
def('jx.bulwark3.c',1.8,.74,K=>{[0,.11,.22,.33].forEach((t,k)=>{plateHit(K,t,210+k*22,.14,1.1);body(K,t,122-k*6,.1,1.3)});plateHit(K,.46,174,.5,1.4);body(K,.46,84,.24,1.9);low(K,.46,44,.3,.7);K.m({t:.46,f:349,k:[1,1.5,2.01,2.76],d:.8,g:.35,r:.5})},.5);
def('jx.bulwark3.e',2.5,1,K=>{tick(K,0,1.5);plateHit(K,0,174,.6,1.5);K.m({t:0,f:349,k:[1,1.5,2.01,2.76,3.76],d:.9,g:.5,r:.5});body(K,0,80,.32,2.2);body(K,.003,178,.16,1.5);low(K,0,40,.5,1);K.n({f:[4200,420],q:.6,a:.001,d:.36,g:1.8});crack(K,.002,1100,.18,1.4,16);rumble(K,.04,78,.9,.8)},.7);
// 달의 포식자: 열 번의 발톱과 붉은 달
def('jx.feral2.c',1.25,.82,K=>{K.n({f:[500,1700,800],q:1,a:.1,d:.09,g:1.3});snarl(K,0,.2,1.3,460);for(let k=0;k<10;k++){const t=.18+k*.07;clawRip(K,t,.72+k*.05,k%2?.4:-.4);body(K,t,200+k*9,.045,.9+k*.06)}growl(K,.2,.7,.9)},.15);
def('jx.feral2.e',1.6,.98,K=>{tick(K,0,1.4);clawRip(K,0,1.5,-.35);clawRip(K,.03,1.5,.35);biteDown(K,.045,1.7);body(K,.045,104,.2,2);low(K,.045,46,.3,.8);crack(K,.047,1300,.12,1.4,12);snarl(K,.06,.5,1.4,440);warden(K,.06,.5,540,1200,40,1.3)},.4);
def('jx.feral3.c',3,.68,K=>{body(K,0,96,.18,1.4);[[0,.5],[.34,.9]].forEach(([t,d],k)=>{warden(K,t,d,430+k*70,920+k*130,52,1.5)});growl(K,0,1,.6);K.n({f:[420,1500,700],q:1.2,a:.5,d:1,g:.9,r:.6});for(const[f,v]of[['a3',.09],['e4',.07],['a#3',.05]])I.choir(K,.3,hz(midi(f)),1.6,v,{a:.5})},1);
// 서리 송곳니: 숨결과 눈보라
def('jx.rime2.c',1.7,.76,K=>{snarl(K,0,.14,1,400);K.n({f:[1100,2600,2100],q:.8,a:.09,h:.95,d:.3,g:1.5});K.n({w:'highpass',f:4200,a:.12,h:.95,d:.25,g:.5});for(let k=0;k<5;k++)icy(K,.1+k*.24,.24,7,.9+k*.12);K.n({w:'lowpass',f:[420,300],a:.05,h:1,d:.25,g:.9})},.35);
def('jx.rime3.c',6.3,.58,K=>{thump(K,0,130,1);for(let k=0;k<15;k++)gust(K,k*.4,.66,720+(k*397%5)*170,1.15,Math.sin(k*1.4)*.7);for(let k=0;k<10;k++)icy(K,.2+k*.58,.4,5,.55);K.n({f:[500,760,560],q:1,a:.5,h:4.6,d:.9,g:.55})},.35);
def('jx.rime3.e',2.2,.94,K=>{tick(K,0,1.4);body(K,0,106,.22,1.9);body(K,.003,238,.11,1.3);low(K,0,46,.34,.7);K.n({f:780,q:1.1,a:.0008,d:.09,g:2});crack(K,.002,2400,.3,1.8,30);icy(K,.01,.8,34,1.6);K.n({t:.01,f:[4200,1400],q:.7,a:.003,d:.36,g:1.4})},.8);
// 난전의 무법자: 화약통, 연막, 등 뒤의 총성, 또 구르기
def('jx.outlaw2.c',1.2,.7,K=>{body(K,0,150,.07,1.3);for(let k=0;k<12;k++){const t=k*.075;woody(K,t,.035,250+(k%3)*40,1);body(K,t,140+(k%2)*26,.045,1.1)}K.n({f:[3200,4600],q:1.6,a:.05,h:.7,d:.1,g:.65});for(let k=0;k<20;k++)K.n({t:k*.046,f:4200+K.r()*2000,q:2,a:.0005,d:.01,g:.5})},.15);
def('jx.outlaw2.e',2.4,1,K=>{tick(K,0,1.5);body(K,0,76,.32,2.3);body(K,.003,178,.17,1.7);low(K,0,40,.5,1.1);K.n({f:[4600,360],q:.6,a:.001,d:.42,g:2.1});crack(K,.002,1400,.18,1.6,18);for(let k=0;k<7;k++)woody(K,.05+k*.05,.03,420+K.r()*300,.9);rumble(K,.05,84,.9,.9);debris(K,.12,.9,18,1700,.6)},.7);
def('jx.outlaw3.c',1.8,.7,K=>{gunMech(K,0,1500,1.2);const t=.06;K.n({t,f:520,q:.9,a:.001,d:.09,g:2.1});body(K,t,118,.15,1.5);K.n({t,f:[3200,1200],q:.7,a:.02,d:.7,g:1.6,r:.3});K.n({t:t+.05,w:'lowpass',f:[900,380],a:.15,d:.9,g:1.2});gnCoat(K,.12,.4,1)},.35);
def('jx.outlaw1.u',.6,.5,K=>{gunMech(K,0,1500,1);gunMech(K,.05,1900,1.2);gunMech(K,.1,2400,1.4);K.n({t:.02,f:[600,1700],q:1,a:.1,d:.05,g:1.2});body(K,.1,230,.04,1)},.15);
def('jx.outlaw1.c',.9,.74,K=>{gnCoat(K,0,.26,1.4);K.n({f:[500,1900,700],q:.9,a:.1,d:.18,g:1.9});skid(K,.02,.26,.9);gunMech(K,.26,1500,1.2);gunMech(K,.31,1900,1)},.15);
[0,1,2].forEach(i=>def('jx.outlaw1.h'+i,.9,.8,K=>{const q=1+(i-1)*.06;tick(K,0,1.2);K.n({f:2700*q,q:.8,a:.0004,d:.012,g:2.2});body(K,0,142*q,.13,1.8);body(K,.003,290*q,.06,1.1);low(K,0,56,.14,.5);K.n({f:[2600,520],q:.7,a:.0008,d:.14,g:1.7});crack(K,.002,1700*q,.06,1,7)},.25));
// 정오의 사수: 과녁이 함께 터짐, 숨 멈춘 여섯 발, 꿰뚫는 세 발, 열두 번의 종. 음은 모두 솔과 레
const noonBell=(K,t,f,g,d)=>{[[.5,.5,1.3],[1,1,1],[1.19,.34,.7],[1.5,.3,.6],[2.01,.5,.5],[2.74,.3,.3],[4.1,.16,.18]].forEach(([m,v,k])=>K.o({t,f:f*m,a:.0015,d:d*k,g:g*v*.34,r:.4}));K.n({t,f:1700,q:1.3,a:.0006,d:.022,g:g*1.9});K.n({t,f:640,q:1.3,a:.0006,d:.05,g:g*1.5})};
def('jx.noon1.u',1.3,.86,K=>{K.n({f:3300,q:.9,a:.0004,d:.014,g:2.4});noonBell(K,0,392,.8,.6);const t=.035;tick(K,t,1);body(K,t,126,.16,1.9);body(K,t+.003,268,.08,1.2);low(K,t,52,.22,.6);K.n({t,f:[3000,600],q:.7,a:.001,d:.17,g:1.7});crack(K,t,2100,.1,1.2,10)},.45);
[0,1,2,3].forEach(i=>def('jx.noon1.h'+i,.5,.56,K=>{const q=1+i*.09;K.n({f:3000*q,q:1,a:.0004,d:.012,g:2});body(K,0,210*q,.06,1.3);K.n({f:[2200*q,700*q],q:.8,a:.0006,d:.06,g:1.5});starBit(K,.002,['g5','d6','g6','b6'][i],.5,.14)},.15));
def('jx.noon1.c',1,.52,K=>{K.n({f:[700,2200],q:1,a:.2,d:.05,g:1.3});gunMech(K,.01,1300,1.2);noonBell(K,0,196,.4,.5);pulse(K,.3,.7);pulse(K,.56,.85);[.3,.56].forEach(t=>K.n({t,f:900,q:1.4,a:.002,d:.05,g:1.1}))},.25);
def('jx.noon1.t',.2,.42,K=>{gunMech(K,0,2000,1.4);K.n({f:1250,q:4,a:.0006,d:.03,g:1.3})});
def('jx.noon1.e',1.4,.6,K=>{noonBell(K,0,392,1,.9);noonBell(K,.004,587.3,.5,.7)},.6);
def('jx.noon2.c',.5,.5,K=>{gunMech(K,0,1100,1.5);iron(K,.01,480,.05,.6);gunMech(K,.07,1600,1.2);K.n({t:.02,f:[500,1500],q:1.1,a:.1,d:.03,g:1})},.1);
[0,1,2].forEach(i=>def('jx.noon2.s'+i,1.3,.92,K=>{const q=1+i*.05;tick(K,0,1.4);K.n({f:3100*q,q:.7,a:.0004,d:.016,g:2.8});body(K,0,122*q,.15,2);body(K,.003,262*q,.08,1.4);low(K,0,52,.22,.6);K.n({f:[4200,560],q:.6,a:.0006,d:.2,g:2});K.n({t:.02,f:[2600,1700],q:1.4,a:.02,d:.3,g:.7,r:.5});noonBell(K,.002,[392,440,587.3][i],.3,.35);gunMech(K,.13,1200,.9)},.4));
def('jx.noon3.c',.8,.4,K=>{K.n({f:[420,1200],q:1,a:.25,d:.06,g:1.2});gunMech(K,.02,1000,1)},.2);
def('jx.noon3.t',2,.66,K=>{noonBell(K,0,293.7,1,1.1);body(K,0,130,.08,1)},.8);
def('jx.noon3.e',3,1,K=>{noonBell(K,0,196,1.1,2);noonBell(K,0,293.7,.9,1.6);tick(K,0,1.4);body(K,0,84,.28,2.1);body(K,.003,192,.15,1.5);low(K,0,44,.45,.9);K.n({f:[4400,420],q:.6,a:.001,d:.34,g:1.9});for(let k=0;k<9;k++){const t=.03+k*.032;K.n({t,f:2400+K.r()*1000,q:1,a:.0004,d:.013,g:1.5,p:K.r()*1.4-.7});body(K,t,190+K.r()*80,.05,.7)}},1);
// ── 혼석을 끼우면 바뀌는 스킬 ── 슬라임은 젖은 방울, 거미는 마른 실과 껍질, 늑대는 발과 이빨, 지옥개는 불
const szBlob=(K,t,f,g,p=0)=>{K.n({t,f:[f*4.2,f*1.7],q:1.3,a:.004,d:.045,g:g*1.7,p});K.n({t:t+.026,f:[f*1.3,f*2],q:1.5,a:.008,d:.05,g:g*1.8,p});K.n({t:t+.07,f:f*4.5,q:2.2,a:.001,d:.014,g:g*.8,p})}, // 젖은 덩어리. 음이 미끄러지면 고무줄처럼 들려 소음으로만
 szFire=(K,t,d,g)=>{K.n({t,f:[500,2300,800],q:.7,a:.02,h:d*.25,d:d*.7,g});for(let k=0;k<d*34;k++)K.n({t:t+K.r()*d,f:1700+K.r()*2600,q:2.4,a:.0006,d:.014,g:g*.8*K.r()})},
 szSilk=(K,t,d,g)=>{for(let k=0;k<d*120;k++)K.n({t:t+k/120+K.r()*.005,f:3200+K.r()*2600,q:3,a:.0005,d:.007,g:g*(.3+K.r()*.7)});K.n({t,f:[2200,3400],q:1.4,a:d*.3,d:d*.6,g:g*.5})},
 szLegs=(K,t,n,g)=>{for(let k=0;k<n;k++){const x=t+k*.021+K.r()*.008;K.n({t:x,f:1900+(k%4)*330,q:5,a:.0005,d:.009,g:g*1.4,p:K.r()*.8-.4})}};
def('sz.slA',.6,.5,K=>{wet(K,0,1.1);szBlob(K,.05,300,.7,-.35);szBlob(K,.085,350,.7,.35);for(let k=0;k<4;k++)K.n({t:.1+k*.03,f:900+K.r()*800,q:4,a:.002,d:.02,g:.7,p:K.r()-.5})},.1);
[0,1].forEach(j=>def('sz.slN'+j,.35,.42,K=>{szBlob(K,0,j?390:330,.9);body(K,0,210,.04,.9);K.n({f:[1700,700],q:1.2,a:.001,d:.04,g:1.1})},.08));
def('sz.slK',.7,.48,K=>{szBlob(K,0,230,.8);szBlob(K,.11,290,.8);K.n({t:.2,f:[500,1500],q:1.1,a:.03,d:.07,g:1.2});wet(K,.27,.9);body(K,.27,160,.07,1)},.1);
[0,1,2].forEach(j=>def('sz.slB'+j,.3,.4,K=>{K.n({f:[1300-j*130,480],q:1,a:.001,d:.05,g:1.7});body(K,0,190+j*18,.045,.9);K.n({t:.03,f:1000+j*200,q:4,a:.002,d:.018,g:.9})},.06));
def('sz.slD',.8,.5,K=>{wet(K,0,1.2);body(K,0,135,.1,1.4);szBlob(K,.14,210,.7);szBlob(K,.3,250,.45)},.12);
[0,1].forEach(j=>def('sz.slH'+j,.5,.5,K=>{wet(K,0,1);body(K,.0,165-j*12,.06,1.2);szBlob(K,.07,j?330:280,.8,j?.3:-.3)},.1));
def('sz.slP',1.1,.66,K=>{K.n({f:[300,900],q:1,a:.05,d:.05,g:1.1});thump(K,.07,118,1.2);wet(K,.07,1.5);crack(K,.07,1300,.07,1,8);for(let k=0;k<12;k++){const t=.14+K.r()*.5;K.n({t,f:700+K.r()*1300,q:4,a:.002,d:.024,g:1.1*(1-t),p:K.r()*1.4-.7})}},.25);
def('sz.slG',1.3,.34,K=>{K.n({f:[900,420],q:.9,a:.06,h:.2,d:.7,g:1});for(let k=0;k<7;k++)szBlob(K,.05+k*.14+K.r()*.05,200+K.r()*160,.34,K.r()-.5)},.15);
def('sz.wbA',.8,.5,K=>{szLegs(K,0,9,.9);szSilk(K,.02,.2,1);crack(K,.2,2500,.05,1.1,7);body(K,.2,230,.04,.9);K.n({t:.2,f:1500,q:1.3,a:.0006,d:.03,g:1.5})},.15);
def('sz.wbP',.95,.56,K=>{creak(K,0,900,16,1);szSilk(K,0,.28,.8);K.n({f:[600,1900],q:1.1,a:.24,d:.07,g:1.3});thump(K,.34,140,1);for(let k=0;k<6;k++)body(K,.34+k*.018,200+K.r()*70,.04,.8);crack(K,.34,1700,.06,1,7)},.15);
def('sz.wbT',.8,.46,K=>{whoosh(K,0,1500,.16,.9);cloth(K,.08,.16,.9);body(K,.17,175,.06,1.1);szSilk(K,.17,.24,.9)},.15);
[0,1].forEach(j=>def('sz.wbC'+j,.4,.42,K=>{K.n({f:[2900-j*400,1400],q:1.6,a:.0008,d:.035,g:1.5});body(K,0,215-j*20,.04,1);szSilk(K,.02,.09,.9)},.1));
def('sz.wbZ',.7,.52,K=>{for(let k=0;k<13;k++)K.n({t:k*.019,f:1500+k*130,q:5,a:.0005,d:.009,g:1.3});whoosh(K,0,1100,.3,1.3);thump(K,.27,150,.9);cloth(K,.27,.12,.8)},.15);
def('sz.wfA',.8,.52,K=>{snarl(K,0,.26,1.2,350);[0,.07,.15,.21].forEach((t,k)=>s10Paw(K,t,k%2?.2:-.2,.9));whoosh(K,.05,800,.2,.8)},.12);
def('sz.wfA2',.9,.54,K=>{snarl(K,0,.24,1.1,380);snarl(K,.06,.24,1.1,320);for(let k=0;k<8;k++)s10Paw(K,k*.034,k%2?.5:-.5,.75);whoosh(K,.05,800,.22,.8)},.12);
[0,1,2].forEach(j=>def('sz.wfB'+j,.4,.46,K=>{clawRip(K,0,.8,j-1);biteDown(K,.03+j*.006,.75);if(j===1)snarl(K,.05,.12,.6,360)},.08));
def('sz.wfL',1.3,.58,K=>{growl(K,0,.55,1);snarl(K,.5,.34,1.5,280);biteDown(K,.62,1.1);body(K,.62,110,.12,1.3)},.25);
def('sz.wfR',.8,.4,K=>{for(let k=0;k<7;k++)s10Paw(K,k*.062,k%2?.25:-.25,1-k*.06);gust(K,.02,.55,900,.9)},.12);
def('sz.wfN',.5,.5,K=>{snarl(K,0,.11,1,400);K.n({f:[700,2400],q:1.1,a:.05,d:.05,g:1.2});stGlass(K,.08,'e5',.8,.22);stGlass(K,.12,'a5',.9,.28)},.15);
def('sz.hdA',1.5,.72,K=>{thump(K,0,112,1.4);szFire(K,0,.75,1.5);debris(K,.03,.5,9,1100,.9);snarl(K,.1,.34,1.6,300);snarl(K,.2,.36,1.5,250);for(let k=0;k<8;k++)s10Paw(K,.28+k*.05,k%2?.5:-.5,.9)},.3);
[0,1].forEach(j=>def('sz.hdB'+j,.55,.52,K=>{biteDown(K,0,1);szFire(K,.01,.24,1);body(K,0,125-j*10,.09,1)},.1));
def('sz.wbN',.3,.36,K=>{szSilk(K,0,.07,.9);K.n({t:.06,f:2300,q:2,a:.0006,d:.016,g:1.3});body(K,.06,220,.03,.8)},.06); // 한 줄 더 이어짐
def('sz.on.sl',.8,.46,K=>{wet(K,0,1);for(let k=0;k<5;k++)szBlob(K,.05+k*.06,250+k*26,.6,k%2?.3:-.3);body(K,.36,170,.06,1.2);K.n({t:.36,f:[1500,600],q:1,a:.001,d:.05,g:1.3})},.1);
def('sz.on.wb',.8,.46,K=>{szLegs(K,0,12,.9);szSilk(K,.04,.3,1);cloth(K,.24,.1,.8);crack(K,.36,2300,.05,1,7);body(K,.36,210,.04,1)},.1);
def('sz.on.wf',.95,.52,K=>{growl(K,0,.34,.9);[0,.08,.16].forEach((t,k)=>s10Paw(K,.1+t,k%2?.25:-.25,.9));snarl(K,.34,.2,1.3,340);biteDown(K,.42,.8)},.12);
// ── 함께 하기 ── 재료는 나무 문고리와 작은 놋종. 들어오면 위로(레 솔), 나가면 아래로(솔 레), 글은 종이를 톡 두드리는 소리. 싸우는 중에도 묻히지 않되 놀라지 않게 작다
const coBell=(K,t,n,g,d=.5)=>{const f=hz(midi(n));K.n({t,f:f*3,q:2.4,a:.0006,d:.016,g:g*1.3});K.n({t,f:620,q:1.6,a:.0008,d:.04,g:g*.9});[[1,1,1],[2.01,.34,.5],[2.95,.16,.3]].forEach(([m,v,k])=>K.o({t,f:f*m,a:.002,d:d*k,g:g*v*.5,r:.45}))};
def('co.join',1.5,.42,K=>{K.n({f:340,q:1.8,a:.001,d:.05,g:1.1});coBell(K,.06,'d5',.9);coBell(K,.2,'g5',1.1,.8)},.5);
def('co.leave',1.4,.34,K=>{coBell(K,0,'g5',.8);coBell(K,.16,'d5',.9,.7);K.n({t:.34,f:280,q:1.6,a:.002,d:.07,g:.9})},.5);
def('co.near',1.3,.46,K=>{coBell(K,0,'g5',1,.3);coBell(K,.09,'g5',.7,.3);coBell(K,.2,'b5',1,.6);for(let k=0;k<2;k++)body(K,.02+k*.12,190,.05,.7)},.35);
def('co.chat',.5,.4,K=>{[0,.075].forEach((t,k)=>{K.n({t,f:1150+k*260,q:3,a:.0006,d:.022,g:1.8});K.n({t,f:430,q:1.6,a:.0008,d:.03,g:1});});K.o({t:.075,f:hz(midi('d6')),a:.002,d:.12,g:.3,r:.3})},.2);
def('co.send',.4,.26,K=>{K.n({f:[900,2300],q:1.2,a:.04,d:.06,g:1.3});K.n({t:.05,f:1300,q:3,a:.0006,d:.02,g:1.2})});
// ── 드문 혼석이 떨어지는 순간 ── 장비의 종소리와 헷갈리지 않게 「돌이 놓이는 딱 소리 + 유리 같은 혼의 울림」으로만 만든다. 등급이 오를수록 음이 하나씩 는다(라 미 / 라 미 라 / 라 미 라 도# 미)
// st.drop0 일반, 1 영웅(두 가지가 번갈아), 2 전설(숨을 들이켠 뒤), 3 보스(보스가 쓰러지는 음악의 마지막 화음에 얹힌다). call 아직 줍지 않았을 때, get 주울 때
const stGlass=(K,t,n,g,d)=>{const f=hz(midi(n));[[1,1,1],[1.004,.5,1],[2.32,.28,.6],[4.25,.1,.3]].forEach(([m,v,k])=>K.o({t,f:f*m,a:.003,d:d*k,g:g*v*.36,r:.6}));K.n({t,f:f*2,q:7,a:.001,d:.05,g:g*.9,r:.4})},
 stRock=(K,t,f,g)=>{K.n({t,f:2400,q:1,a:.0004,d:.01,g:1.7*g});slab(K,t,f,.8*g);K.n({t:t+.055,f:f*2.6,q:2,a:.0006,d:.018,g:.9*g});K.n({t:t+.09,f:f*3.1,q:2.4,a:.0006,d:.013,g:.5*g})},
 stWisp=(K,t,d,g)=>K.n({t,f:[700,2600,1500],q:3.2,a:d*.5,d:d*.6,g,r:.6});
def('st.drop0',.7,.4,K=>{stRock(K,0,420,.8);stGlass(K,.05,'a5',.35,.3)},.3);
[['a5','e6'],['e5','a5']].forEach((q,i)=>def('st.drop1'+i,1.9,[.8,.58][i],K=>{stRock(K,0,340,1.2);body(K,0,190,.07,1);stWisp(K,.04,.35,.7);stGlass(K,.07,q[0],.9,.7);stGlass(K,.21,q[1],1,1)},.8));
def('st.drop2',3.4,.85,K=>{K.n({f:[500,2400],q:1.1,a:.24,d:.03,g:1.1});const t=.28;stRock(K,t,270,1.8);body(K,t,140,.16,1.9);body(K,t,280,.08,1.1);low(K,t,55,.32,.5);crack(K,t+.01,1700,.09,1,8);stWisp(K,t+.05,.9,1);[['a5',.09,1],['e6',.25,1.05],['a6',.43,1.15]].forEach(([n,d,g])=>stGlass(K,t+d,n,g,1.5));for(const[f,v]of[['a4',.08],['e5',.08],['a5',.05]])I.choir(K,t+.12,hz(midi(f)),1.7,v,{a:.16})},1.3);
def('st.drop3',5.2,1,K=>{K.n({f:[260,2800],q:.9,a:.44,d:.03,g:1.3});K.n({w:'highpass',f:3200,a:.42,d:.03,g:.25});const t=.5;stRock(K,t,210,2.4);body(K,t,110,.24,2.4);body(K,t+.003,230,.12,1.6);low(K,t,46,.45,.6);crack(K,t+.01,1300,.16,1.4,14);debris(K,t+.05,.9,18,1500,.6);rumble(K,t,70,.9,.9);stWisp(K,t+.1,1.6,1.1);[['a4',.14,.9],['e5',.3,1],['a5',.46,1],['c#6',.62,.95],['e6',.82,1.15]].forEach(([n,d,g])=>stGlass(K,t+d,n,g,2));for(const[f,v]of[['a3',.1],['e4',.1],['a4',.1],['c#5',.07],['e5',.07]])I.choir(K,t+.2,hz(midi(f)),2.8,v,{a:.25});[1.6,1.86].forEach((x,k)=>body(K,t+x,72,.12,1.1-k*.3))},2);
def('st.call1',1.3,.26,K=>{stGlass(K,0,'a5',.8,.6);stGlass(K,.15,'e6',.8,.7)},.9);
def('st.call2',1.9,.36,K=>{stWisp(K,0,.6,.6);['a5','e6','a6'].forEach((n,k)=>stGlass(K,k*.15,n,.9,.9))},1.1);
def('st.call3',2.6,.44,K=>{stWisp(K,0,.9,.8);['a5','c#6','e6'].forEach((n,k)=>stGlass(K,.05+k*.16,n,1,1.2));body(K,0,90,.12,1.1);body(K,.24,90,.1,.8);I.choir(K,.1,440,1.3,.08,{a:.25})},1.3);
[0,1,2].forEach(i=>def('st.get'+i,[.7,1.1,1.7][i],[.42,.56,.68][i],K=>{K.n({f:[900,3200],q:1.3,a:.09,d:.04,g:1});const t=.1;body(K,t,210-i*30,.06,1+i*.3);K.n({t,f:1500,q:1.2,a:.0006,d:.03,g:1.4});[['e6'],['e6','a6'],['a5','e6','a6']][i].forEach((n,k)=>stGlass(K,t+.01+k*.07,n,.9,.5+i*.25))},.5));
// ── 보스의 혼석이 나오는 순간 ── 기획팀 pm/soul-moment/순서.md의 시각에 맞춘다. 결과가 갈리기 전까지의 소리(fall, wait)는 나올 때와 안 나올 때가 똑같다
const smBeat=(K,t,g)=>[[0,1],[.13,.62]].forEach(([x,v])=>{body(K,t+x,76,.085,1.9*g*v);K.n({t:t+x,f:205,q:1.5,a:.003,d:.05,g:1.9*g*v})});
def('sm.fall',1.2,1,K=>{tick(K,0,1.2);body(K,0,92,.2,2.3);body(K,.004,210,.1,1.5);low(K,0,46,.3,.8);crack(K,.004,1200,.16,1.5,14);K.n({f:[2600,400],q:.7,a:.001,d:.16,g:1.6});body(K,.4,116,.1,1.2);crack(K,.405,1400,.06,.8,5);body(K,.6,88,.16,1.6);K.n({t:.6,w:'lowpass',f:[900,300],a:.004,d:.2,g:1.2});debris(K,.42,.38,12,1100,.5)});
def('sm.fall2',.5,.95,K=>{tick(K,0,1.2);body(K,0,98,.13,2.3);body(K,.004,220,.08,1.5);low(K,0,50,.16,.7);crack(K,.004,1300,.1,1.5,10);K.n({f:[2600,500],q:.7,a:.001,d:.09,g:1.6})});
// 빛이 뜨는 순간부터. rise 1.2초(심장 0.1, 1.0), rise2 0.7초(심장 0.1, 0.46). 스스로 여려지며 끝나므로 잘린 것처럼 들리지 않는다. sure는 이번에 반드시 나오는 차례
[['sm.rise',1.2,[[.1,.85],[1,1.25]]],['sm.rise2',.7,[[.1,.95],[.46,1.25]]]].forEach(([n,T,B])=>[0,1].forEach(w=>def(n+(w?'sure':''),T+.1,.62,K=>{B.forEach(([t,g])=>smBeat(K,t,g));K.n({f:[600,1500,2800],q:1.6,a:T*.72,d:T*.14,g:.6});if(w)['a4','e5','a5'].forEach((n,k)=>stGlass(K,.02+T*.26*k,n,.5,.45-k*.06))})));
// 나왔을 때: 0 터짐, 0.7~1.0 카드가 뒤집힘. 0.12부터 올라가 1.0초에 이름과 함께 크게 울리는 가락은 보스마다 다르다(sm.tune)
def('sm.win',4,1,K=>{crack(K,0,3400,.12,1.9,18);K.n({w:'highpass',f:3000,a:.0006,d:.28,g:1});tick(K,0,1.4);body(K,0,98,.28,2.8);body(K,.003,220,.14,2);low(K,0,46,.5,1);K.n({f:[3600,500],q:.7,a:.0008,d:.3,g:1.9});rumble(K,0,90,.6,1);debris(K,.05,.7,16,2400,.5);for(const[n,v]of[['a3',.09],['e4',.08],['a4',.08]])I.choir(K,.06,hz(midi(n)),2.2,v,{a:.35});K.n({t:.7,f:[900,3000],q:1.4,a:.2,d:.05,g:1});K.n({t:.985,f:3000,q:1.1,a:.0005,d:.014,g:2});slab(K,.985,520,1);body(K,1,140,.16,1.9);body(K,1.003,290,.08,1.1)},1.6);
// 보스마다: 네 음에서 여섯 음의 가락과 그 몸의 재료. 모두 라에서 시작해 라로 닫혀 터짐의 화음과 어울린다
const smTune={any:['a4 e5 a5 c#6 e6',()=>{}],golem:['a4 a4 e5 a5',(K,t)=>{iron(K,t,220,.5,.9);body(K,t,120,.09,1.2)}],crys:['a5 c#6 e6 g#6 a6',(K,t,k)=>starBit(K,t,['e7','a7'][k%2],.5,.3)],root:['a4 c5 e5 d5 a5',(K,t)=>woody(K,t,.07,300,.9)],tide:['a4 b4 e5 g5 a5',(K,t,k)=>glug(K,t,260+k*40,.9)],dragon:['a4 e5 f5 e5 a5',(K,t)=>{body(K,t,96,.16,1.6);K.n({t,f:[500,2200,500],q:.8,a:.05,d:.2,g:1.1})}],sand:['a4 a#4 c#5 e5 a5',(K,t)=>K.n({t,f:[3800,2200],q:1.4,a:.06,d:.14,g:.9})],storm:['a4 e5 b5 e6 a6',(K,t)=>crack(K,t,3600,.07,1.3,9)],dull:['a4 c5 b4 e5 a4',(K,t)=>{for(let k=0;k<3;k++)ringy(K,t+k*.035,[900+k*160,1700+k*220],9,.03,.6)}],abyss:['a4 d#5 e5 a5',(K,t)=>{I.choir(K,t,110,.5,.1,{a:.05});body(K,t,70,.16,1.2)}],doom:['a4 e5 a5 g5 c6 a5',(K,t)=>{I.toll(K,t,110,.9,.16,{r:.6});body(K,t,82,.16,1.5)}]};
// 12~15층 보스의 혼석 가락: 세필은 붓과 종이, 소라게는 자장가의 첫 네 음, 여왕은 한 박이 비는 행진곡, 하론은 세 번 두드리고 네 번째에 열린다
smTune.scribe=['a4 b4 c5 e5 a5',(K,t,k)=>{K.n({t:t-.05,f:[1500,2600],q:1,a:.03,d:.09,g:1});K.n({t:t+.02,f:3400,q:2,a:.001,d:.014,g:.9});if(k===4){for(let i=0;i<4;i++)K.n({t:t+.02+i*.02,f:3000+K.r()*1600,q:2,a:.001,d:.012,g:.8});K.n({t,f:[3000,900],q:1,a:.01,d:.22,g:1.2})}}];
smTune.mooncrab=['c6 a5 g5 f5 a5',(K,t,k)=>{K.n({t:t-.04,f:[500,1100,500],q:.8,a:.1,d:.28,g:.8});if(k===4)for(let i=0;i<3;i++)starBit(K,t+.1+i*.11,['e6','a6','c7'][i],.35,.4)}];
smTune.clockqueen=['a4 c#5 e5 c#5 e5 a5',(K,t,k)=>{tick(K,t,k%2?1.1:.8);tick(K,t+.088,.5);body(K,t,k%2?170:140,.05,.8)}];
smTune.knocker=['a4 a4 a4 a5',(K,t,k)=>{const b=k===3?1.9:1;body(K,t,k===3?118:150,k===3?.16:.07,1.2*b);woody(K,t,.05,260,.9*b);if(k===3){crack(K,t,2400,.09,1.3,10);debris(K,t+.05,.5,9,900,.9)}}];
for(const id in smTune)def('sm.tune.'+id,4.4,.62,K=>{const[q,f]=smTune[id],N=q.split(' '),g=.88/(N.length-1);N.forEach((n,k)=>{const t=.12+k*g,z=k===N.length-1;stGlass(K,t,n,z?1.35:1,z?2.4:1.1);f(K,t,k);if(z){stGlass(K,t,n.replace(/\d/,d=>d-1),.9,2);for(const[c,v]of[['a3',.07],['e4',.07],['a4',.07]])I.choir(K,t,hz(midi(c)),1.5,v,{a:.1})}})},1.8);
// 안 나왔을 때: 낮은 숨이 나가며 빛이 흩어지고(0~0.3), 이기면 들리던 가락의 앞머리가 이어지다가 마지막 음에 눈금이 찬다(0.5). 거듭될수록 음이 늘고, 3은 다음번에 반드시 나오는 차례라 마지막 「라」 바로 앞에서 멈춘다
[['a5'],['a5','c#6'],['a5','c#6','e6'],['a5','c#6','e6','g#6']].forEach((N,i)=>def('sm.lose'+i,1.6,.5,K=>{K.n({f:[520,300],q:.9,a:.06,d:.3,g:2});for(let k=0;k<13;k++)K.n({t:.01+K.r()*.3,f:2400+K.r()*2800,q:6,a:.001,d:.025,g:.6*K.r(),p:K.r()*1.4-.7,r:.4});N.forEach((n,k)=>stGlass(K,.5-(N.length-1-k)*.12,n,k===N.length-1?.85:.45,k===N.length-1?.8:.35));K.n({t:.5,f:2200,q:1.3,a:.0005,d:.012,g:1.2});body(K,.5,230,.04,.9)},.7));
// 카드가 가슴에 들어옴(부르고 0.34초에 닿는다), 칸이 열림, 같은 것이 겹쳐 단계가 오름, 친구가 얻음
def('sm.take',2,.9,K=>{K.n({f:[700,3600],q:1.1,a:.3,d:.03,g:1.4});const t=.34;tick(K,t,1);body(K,t,118,.2,2.2);body(K,t,250,.09,1.4);low(K,t,50,.3,.7);K.n({t,f:[2400,600],q:.8,a:.0008,d:.14,g:1.4});stGlass(K,t+.01,'a5',.6,.7);stGlass(K,t+.01,'e6',.5,.7)},.7);
def('sm.slot',2.2,.72,K=>{gunMech(K,0,1300,1.2);body(K,0,170,.07,1.3);K.n({t:.03,f:[600,2200],q:1,a:.1,d:.3,g:1.1});['a5','c#6','e6','a6'].forEach((n,k)=>stGlass(K,.12+k*.09,n,.85,1))},1);
def('sm.up',2,.74,K=>{[0,.12,.24].forEach((t,k)=>{K.n({t,f:2000+k*300,q:1.4,a:.0005,d:.012,g:1.2});stGlass(K,t,['a5','e6','a6'][k],.9+k*.15,k>1?1.2:.4)});body(K,.24,160,.1,1.5)},.9);
// ── 보물상자(47차) ── 나타남: 땅이 갈라지고, .37초에 튀어 오르며 동전이 쏟아지고, .88초에 내려앉는다(그림을 1.33초 동안 돌릴 때와 맞음)
const ch47Coin=(K,t,n,g,st=.034)=>{for(let k=0;k<n;k++)K.m({t:t+k*st+K.r()*.012,f:[2640,3050,2350][k%3],k:[1,1.43,2.1],d:.05,g:.28*g*(1-k*.5/n),p:K.r()*1.2-.6})},
 ch47Lid=(K,t,g)=>{woody(K,t,.05,350,1.5*g);body(K,t,175,.08,1.5*g);iron(K,t+.01,1180,.06,.7*g);K.n({t,f:900,q:1.1,a:.0008,d:.04,g:1.6*g})},
 ch47Chain=(K,t,g,f=1500)=>{tick(K,t,g);for(let k=0;k<7;k++)K.m({t:t+.01+k*.026+K.r()*.01,f:f*(.8+K.r()*.7),k:[1,1.47,2.56],d:.05,g:.34*g*(1-k*.1),p:K.r()-.5})};
def('chest.in',1.9,.66,K=>{rumble(K,0,120,.34,.9);crack(K,0,1300,.3,1,14);debris(K,.05,.36,12,900,.7);K.n({t:.31,f:[500,1900],q:1,a:.05,d:.05,g:1.5});body(K,.37,210,.06,1.3);crack(K,.37,1700,.05,1,7);woody(K,.37,.05,360,.9);ch47Coin(K,.41,10,.75,.045);
  for(const[t,g]of[[.88,1],[1.05,.42]]){K.n({t,f:520,q:.8,a:.0008,d:.06,g:2*g});body(K,t,155,.1,1.9*g);woody(K,t,.06,330,1.5*g);iron(K,t+.02,1150,.06,.7*g)}debris(K,.9,.25,7,1500,.5);['c5','e5','g5'].forEach((m,k)=>K.o({t:.94+k*.06,f:SND._.hz(SND._.midi(m)),a:.004,d:.24,g:.2+k*.04,r:.6}))},.35);
// 기다리는 동안 뚜껑이 들썩임 / 나무 상자 .6초 / 들썩이는 상자의 세 대. 둘째에서 파랑(h2)과 보라(h2e)가 갈린다 / 층의 큰 상자 3초
def('chest.lid',.6,.28,K=>{[[0,.7],[.13,1],[.25,.75],[.36,.5]].forEach(([t,g],k)=>{woody(K,t,.03,400+k*25,1.1*g);K.n({t,f:1100,q:1.6,a:.0008,d:.016,g:1.3*g});iron(K,t+.008,1250+k*60,.035,.5*g)})},.1);
def('chest.w',1.1,.58,K=>{creak(K,0,420,7,1.1);ch47Lid(K,.1,1);K.n({t:.11,f:[700,2400],q:1,a:.05,d:.12,g:1.1});ch47Coin(K,.14,12,1);body(K,.55,230,.04,.9)},.2);
def('chest.h1',.9,.82,K=>{ch47Chain(K,0,1);body(K,0,175,.08,1.6);woody(K,0,.05,330,1.4);crack(K,0,1600,.05,1,7);ch47Coin(K,.05,4,.8);starBit(K,.06,'a5',.7,.3)},.25);
const ch47H2=(K,e)=>{ch47Chain(K,0,1.1,1350);body(K,0,155,.1,1.8);woody(K,0,.06,300,1.6);crack(K,0,1500,.07,1.2,9);ch47Coin(K,.05,6,.9);for(const t of[.3,.4])woody(K,t,.03,390,.8);
  if(!e){starBit(K,.07,'a5',.7,.35);starBit(K,.14,'e6',.9,.4)}else{low(K,.02,58,.3,.4);['a5','c#6','e6','a6'].forEach((n,k)=>stGlass(K,.07+k*.075,n,.85+k*.1,.9));for(const c of['a3','e4','c#5'])I.choir(K,.08,hz(midi(c)),1,.1,{a:.08})}}; // 보라: 유리 넷과 낮은 화음
def('chest.h2',1.1,.88,K=>ch47H2(K,0),.3);def('chest.h2e',2,.92,K=>ch47H2(K,1),.9);
def('chest.h3',2.4,1,K=>{tick(K,0,1);ch47Chain(K,0,1.3,1200);thump(K,0,128,1.6,1.2);woody(K,0,.09,270,1.8);crack(K,0,1300,.12,1.5,16);debris(K,.04,.6,14,1300,.9);K.n({t:.03,f:[600,2600],q:.9,a:.12,d:.3,g:1.3});ch47Coin(K,.08,18,1,.04);['a5','c#6','e6'].forEach((n,k)=>stGlass(K,.12+k*.07,n,.9,1));body(K,1.05,190,.06,1.1);iron(K,1.05,900,.14,.6)},.6);
def('chest.big',5,.95,K=>{[0,.42].forEach((t,k)=>{thump(K,t,90,1.3+k*.2,1.3);rumble(K,t,66,.5,1)});for(let k=0;k<9;k++){const t=.8+k*.15;K.n({t:t-.05,f:[1200,2600],q:1.5,a:.05,d:.03,g:.7,p:(k%2?1:-1)*(1-k/12)});starBit(K,t,['a4','c#5','e5','a5','c#6','e6','a6','c#7','e7'][k],.7+k*.04,.3);K.n({t,f:1700,q:3,a:.0006,d:.016,g:1.2})}
  const t=2.25;tick(K,t,1);ch47Lid(K,t,1.7);thump(K,t,112,1.7,1.5);crack(K,t,1200,.14,1.3,16);creak(K,t-.2,240,16,1);K.n({t,f:[500,2600,1500],q:.8,a:.15,d:1,g:1.3});ch47Coin(K,t+.1,40,1.1,.045);for(const c of['a3','e4','a4','c#5'])I.choir(K,t,hz(midi(c)),1.9,.1,{a:.1});['a5','c#6','e6','a6'].forEach((n,k)=>stGlass(K,t+.1+k*.09,n,.9,1.6))},1);
// ── 52차 ── 제련 rf. 뼈대는 「모루의 마른 쇳소리 세 번, 숨죽임, 결과」. 결과가 나오기 전까지는 이길 때와 질 때가 똑같아 귀로 미리 알 수 없다
// 성공의 음은 단계마다 정해져 있다: 다섯마다 한 묶음(라 시 도# 미 파#), 다음 묶음은 한 옥타브 위의 라에서. 내려가면 지금 음이 깨지고 아래 음이 남는다
const rfNote=n=>[57,59,61,64,66][(n-1)%5]+12*Math.ceil(n/5),
 rfGlass=(K,t,m,g,d)=>{const f=hz(m);[[1,1,1],[2.01,.5,.6],[3.03,.2,.35],[4.2,.1,.2]].forEach(([x,v,k])=>K.o({t,f:f*x,a:.0015,d:d*k,g:g*v*.5,r:.5}));K.n({t,f:f*3,q:2,a:.0006,d:.014,g:g*1.1})},
 rfAnvil=(K,t,f,g,d)=>{tick(K,t,g*.8);body(K,t,f,.05,1.5*g);iron(K,t,f*5.3,d,.9*g);iron(K,t+.004,f*7.9,d*.5,.45*g);low(K,t,f*.42,.08,.5*g);K.n({t,f:[4200,1900],q:.9,a:.0005,d:.03,g:1.6*g})},
 rfSpark=(K,t,d,n,g)=>{for(let k=0;k<n;k++){const u=Math.pow(K.r(),1.4);K.n({t:t+u*d,w:'highpass',f:3200+K.r()*2600,a:.0005,d:.006+K.r()*.01,g:g*(1-u*.7)*(.4+K.r()*.6),p:K.r()*1.4-.7})}};
// 돌이 날아들어 쇠에 스며든다(0.24초에 닿음). 불씨는 더 뜨겁고 낮게 탄다
[0,1].forEach(i=>def('rf.melt'+i,.9,.5,K=>{K.n({f:[700,2300],q:1.2,a:.17,d:.05,g:1.2});slab(K,.225,i?620:880,.7);K.n({t:.23,w:'highpass',f:[5200,2600],a:.004,d:i?.34:.2,g:.9});if(i){K.n({t:.23,f:[420,900,380],q:.8,a:.05,d:.26,g:1.5});rfSpark(K,.24,.3,14,.9)}else rfSpark(K,.24,.14,6,.6)},.25));
// 망치. 세 번이 갈수록 무겁고 밝다. tap은 +5까지의 한 번
def('rf.tap',.6,.7,K=>{rfAnvil(K,0,205,1,.11);rfSpark(K,.01,.16,7,.8)},.3);
[0,1,2].forEach(i=>def('rf.blow'+i,.9,[.68,.78,.92][i],K=>{rfAnvil(K,0,[212,196,178][i],1+i*.15,.13+i*.05);if(i)thump(K,0,112-i*8,.5+i*.35,.8+i*.2);rfSpark(K,.008,.2+i*.07,8+i*6,.8+i*.15)},.35));
// 숨죽임: 불이 안으로 빨려 들고 쇠가 가늘게 떨며 심장이 뛴다(그림의 고리는 0.476초마다). 끝의 0.05초는 아무 소리도 없다
[.4,.93].forEach((T,i)=>def('rf.hush'+i,T+.1,.28,K=>{K.n({f:[1500,420],q:.9,a:T*.8,d:.03,g:1.3});K.n({w:'highpass',f:[2600,5200],a:T*.85,d:.025,g:.28});for(let t=.03;t<T-.12;t+=.238*(i?2:1)){body(K,t,92,.045,1.5);low(K,t,58,.1,.8);body(K,t+.11,80,.035,.9)}for(let k=0;k<T*26;k++)K.n({t:k/26+K.r()*.01,f:2900+K.r()*300,q:7,a:.001,d:.012,g:.25+.5*k/(T*26)})},.02));
// 성공. 1~5는 짧게, 6~9와 11~14는 두 음, 10은 합창, 15는 가장 크게
for(let n=1;n<=15;n++){const m=rfNote(n),big=n===10||n===15,hi=n>10;
  def('rf.up'+n,n<6?.9:big?n>10?4.2:3.2:hi?1.9:1.6,n<6?.5:big?.95:hi?.86:.78,K=>{
    if(n<6){rfGlass(K,0,m,.9,.24);rfGlass(K,.06,m+12,.45,.2);return}
    tick(K,0,.9);thump(K,0,big?96:118,big?1.9:1.2,big?1.6:1);iron(K,0,hi?1180:1040,.3,.6);K.n({f:[5200,900],q:.7,a:.001,d:big?.4:.2,g:big?1.8:1.4});rfSpark(K,.02,big?.9:.4,big?40:18,1);
    if(!big){rfGlass(K,.02,m-5,.8,.3);rfGlass(K,.11,m,1.2,.62);if(hi){I.choir(K,.1,hz(m-12),.5,.1,{a:.03});K.n({t:.05,f:[500,1500,600],q:.8,a:.06,d:.32,g:1.1})}return}
    const r=n>10?69:57,L=n>10?[0,4,7,12,16,19]:[0,7,12,16];L.forEach((q,k)=>rfGlass(K,.05+k*.075,r+q,1.1-k*.06,.6+k*.16));const c=.05+L.length*.075;
    [0,7,12].concat(n>10?[16,-12]:[]).forEach(q=>I.choir(K,c,hz(57+q),n>10?1.9:1.1,q>7?.1:.14,{a:.05}));thump(K,c,84,n>10?1.8:1.2,1.6);rfGlass(K,c,r+(n>10?24:19),.9,1.1);if(n>10){rumble(K,0,60,1.1,.8);K.n({t:c,w:'highpass',f:3600,a:.02,d:1.1,g:.35,r:.6})}
  },n<6?.35:big?2:.9)}
// 실패: 달군 쇠가 식는 치익 소리와 둔한 쇠. 벌주는 소리가 아니라 김이 빠지는 소리
[0,1].forEach(i=>def('rf.fail'+i,1.5,.6,K=>{body(K,0,150-i*12,.07,1.5);iron(K,0,410-i*35,.045,.8);K.n({t:.03,w:'highpass',f:[4600,1500],a:.03,d:.55,g:1});K.n({t:.03,f:[2400,700],q:.7,a:.05,d:.6,g:1});for(let k=0;k<9;k++)K.n({t:.15+K.r()*.7,f:500+K.r()*500,q:3,a:.002,d:.02,g:.35})},.3));
// 내려감(12~15에서 실패): 지금 단계의 음이 금 가고 조각이 세 번 튀며 떨어진 뒤, 아래 단계의 음이 낮게 남는다
for(let n=12;n<=15;n++)def('rf.down'+n,1.9,.74,K=>{crack(K,0,2300,.06,1.5,9);rfGlass(K,.01,rfNote(n),1,.16);rfGlass(K,.014,rfNote(n)+.6,.7,.13);body(K,0,140,.08,1.6);K.n({t:.02,w:'highpass',f:[4200,1700],a:.03,d:.45,g:.7});[.3,.47,.59].forEach((t,k)=>{K.n({t,f:3400-k*350,q:5,a:.0005,d:.03,g:1.1-k*.25,p:.15*k});body(K,t,520-k*40,.02,.55-k*.12)});rfGlass(K,.8,rfNote(n-1)-12,.7,.5)},.5);
// 돌을 줍는 순간 get0·get1(불씨), 돌 바꾸기 swap
[0,1].forEach(i=>def('rf.get'+i,i?1.9:.9,i?.8:.56,K=>{slab(K,0,i?560:760,.9);if(i){K.n({f:[420,1300,520],q:.8,a:.05,d:.4,g:1.5});body(K,0,150,.09,1.5);rfSpark(K,.03,.5,16,.8);[69,76,81].forEach((m,k)=>rfGlass(K,.06+k*.08,m,1,.5+k*.15))}else{rfGlass(K,.03,69,.9,.26);rfGlass(K,.1,76,.9,.4)}},i?.9:.5));
def('rf.swap',.7,.62,K=>{slab(K,0,820,.8);slab(K,.085,760,.7);slab(K,.24,640,.9);rfGlass(K,.25,69,.5,.24)},.3);

// ── 네 배 맵 ── rn 달리는 발소리(땅 여섯 가지, 왼발 오른발), fp 가 볼 곳이 멀리서 부르는 소리(여덟 가지)와 다다랐을 때의 한마디
const rnFoot={grass:(K,q,j)=>{body(K,0,190*q,.03,1);K.n({f:[1500,2700],q:.9,a:.006,d:.045,g:1.3});for(let k=0;k<4;k++)K.n({t:.008+k*.011,f:2400+K.r()*1400,q:2.4,a:.0008,d:.01,g:.55})},
 stone:(K,q)=>{K.n({f:2100*q,q:1.3,a:.0005,d:.011,g:1.5});body(K,0,255*q,.028,1.2);K.n({t:.028,f:1500*q,q:1.6,a:.0008,d:.014,g:.7})},
 sand:(K,q)=>{body(K,0,165*q,.032,.9);K.n({f:[900,2000],q:.8,a:.01,d:.07,g:1.7});K.n({t:.03,w:'highpass',f:3200,a:.01,d:.05,g:.35})},
 snow:(K,q)=>{body(K,0,175*q,.03,.8);for(let k=0;k<7;k++)K.n({t:k*.008+K.r()*.003,f:1500+K.r()*1300,q:2.2,a:.0008,d:.013,g:1*(1-k*.08)})},
 wet:(K,q,j)=>{body(K,0,185*q,.03,.9);K.n({f:[1500,520],q:1.1,a:.002,d:.05,g:1.6});for(let k=0;k<3;k++)K.n({t:.02+k*.018+K.r()*.008,f:1000+K.r()*1300,q:4,a:.002,d:.018,g:.9})},
 paper:(K,q)=>{K.n({f:1300*q,q:1.2,a:.0008,d:.02,g:1.4});body(K,0,230*q,.022,.7);for(let k=0;k<3;k++)K.n({t:.012+k*.013,f:3000+K.r()*1500,q:2,a:.001,d:.012,g:.8})},
 air:(K,q)=>{pflap(K,0,.9);K.n({t:.02,f:3000*q,q:3,a:.004,d:.03,g:.4})}};
for(const g in rnFoot)[0,1].forEach(j=>def('rn.'+g+j,.3,.3,K=>rnFoot[g](K,j?1.09:1,j),.08));
def('rn.go',.9,.34,K=>{cloth(K,0,.28,1);K.n({f:[420,1250,700],q:.8,a:.22,d:.4,g:1.2})},.15);
def('rn.wind',2.2,.26,K=>{gust(K,0,1.5,760,1.2,-.3);gust(K,.5,1.5,980,.9,.35)},.3);
// 멀리서 부른다: 무엇이 있는지 가기 전에 짐작하게 한다
def('fp.horde',1.8,.5,K=>{for(let k=0;k<12;k++)body(K,K.r()*.9,200+K.r()*130,.05,.7+K.r()*.4);growl(K,.05,.7,.8);snarl(K,.55,.35,.7,360)},.7);
def('fp.elite',2,.52,K=>{warden(K,0,.95,430,900,39,1.7);growl(K,.05,.9,1);body(K,1.05,110,.13,1.3);body(K,1.38,104,.13,1.1)},.8);
def('fp.blow',1.6,.42,K=>{K.n({f:[3400,4600,3800],q:1.4,a:.05,h:.7,d:.3,g:.8});for(let k=0;k<24;k++)K.n({t:k*.042+K.r()*.02,f:3600+K.r()*2400,q:2.2,a:.0005,d:.011,g:1*K.r()+.2});woody(K,.3,.06,300,.9)},.5);
def('fp.quest',2.2,.4,K=>{warmBell(K,0,hz(midi('e5')),.9,.5);warmBell(K,.2,hz(midi('a5')),1.2,.55);K.n({f:1900,q:2.4,a:.001,d:.03,g:.8})},.9);
def('fp.hidden',2.4,.36,K=>{K.n({f:[500,900,600],q:2,a:.5,h:.2,d:.7,g:1.1});[.35,.6,1.15].forEach((t,k)=>{K.n({t,f:[820,760,690][k],q:5,a:.001,d:.05,g:1.9});body(K,t,240-k*16,.04,.9)})},1);
def('fp.story',2.6,.36,K=>{K.n({f:[420,760,480],q:1,a:.5,h:.3,d:.9,g:.8});warmBell(K,.3,hz(midi('d5')),1.5,.4);warmBell(K,.85,hz(midi('c5')),1.5,.34)},1.1);
def('fp.rest',2.4,.38,K=>{for(let k=0;k<26;k++)K.n({t:K.r()*1.5,f:900+K.r()*1900,q:2.5,a:.0006,d:.015,g:.9*K.r()});['a4','c#5','e5'].forEach((n,k)=>warmBell(K,.2+k*.2,hz(midi(n)),1,.38))},.7);
def('fp.edge',2.6,.44,K=>{gust(K,0,1.7,520,1.7,-.4);gust(K,.5,1.7,380,1.7,.4);debris(K,.5,.9,9,1300,.6)},1);
// 다다랐을 때: 지도에 한 곳이 적히는 느낌. 낮은 북 하나와 세 음
def('fp.in',2.8,.52,K=>{body(K,0,130,.14,1.4);K.n({f:[600,2000],q:1,a:.12,d:.25,g:1});[['a4',.04],['e5',.17],['a5',.33]].forEach(([n,t],k)=>warmBell(K,t,hz(midi(n)),1.3,.42+k*.05));I.choir(K,.1,220,1.1,.08,{a:.25});I.choir(K,.1,330,1.1,.06,{a:.25})},1.2);
// ── 51차 ── 스킬 연계 cn, 시점 단추 ui.view. 연계의 뼈대는 「닿는 몸 + 남긴 것의 수만큼의 낱소리 + 이은 수를 알리는 음」. 둘은 라 미, 셋은 라 미 라로 늘 같아 귀로 센다
const cnArrow=(K,t,g,f=520)=>{woody(K,t,.02,f,1.1*g);K.n({t,f:[2600,1300],q:1.6,a:.0006,d:.022,g:1.5*g})};
// 짧은 유리알. 38차가 없는 판에서도 나도록 따로 둔다
const cnGlass=(K,t,n,g,d)=>{const f=hz(midi(n));[[1,1,1],[2.01,.5,.6],[3.03,.2,.35],[4.2,.1,.2]].forEach(([m,v,k])=>K.o({t,f:f*m,a:.0015,d:d*k,g:g*v*.55,r:.5}));K.n({t,f:f*3,q:2,a:.0006,d:.014,g:g*1.2})};
// 남김: 화살이 땅에 꽂힘 / 쓸 수 있을 때 단추가 빛남
[0,1,2].forEach(i=>def('cn.stick'+i,.35,.4,K=>{cnArrow(K,0,1,500+i*55);body(K,0,215-i*14,.03,1.1);for(let k=0;k<4;k++)K.n({t:.012+k*.018,f:1500+K.r()*1200,q:2.4,a:.0006,d:.012,g:.55})},.06));
def('cn.ready',.6,.2,K=>{K.n({f:[1500,2600],q:1.3,a:.05,d:.05,g:.7});cnGlass(K,.03,'e6',.5,.22)},.3);
// 낱소리: 이어지는 것 하나마다. 남긴 것의 수만큼 촘촘히 이어진다
[0,1,2].forEach(i=>def('cn.bit'+i,.3,.4,K=>{cnArrow(K,0,.9,560+i*70);body(K,0,240+i*22,.02,.8)},.05));
// 쓰는 법 넷. 데려간다: 뽑혀 떠올라 둘레를 돈다 / 쏘아 보낸다: 한꺼번에 나간다 / 터뜨린다: 땅속에서 터진다 / 끌어모은다: 안으로 말려 철컥
def('cn.carry',1,.66,K=>{body(K,0,165,.06,1.3);for(let k=0;k<5;k++)woody(K,k*.022,.015,430+k*60,.7);K.n({f:[420,1700],q:1,a:.1,d:.16,g:1.8,p:-.3});for(let k=0;k<3;k++)K.n({t:.2+k*.17,f:[900,1700,900],q:1.2,a:.06,d:.08,g:1*(1-k*.25),p:k%2?-.5:.5})},.15);
def('cn.throw',.9,.84,K=>{tick(K,0,.7);body(K,0,150,.08,1.7);woody(K,0,.03,330,1.1);K.n({f:[3600,900],q:.8,a:.0008,d:.1,g:2.4});for(let k=0;k<4;k++)K.n({t:.02+k*.018,f:[2800-k*200,1000],q:1.3,a:.004,d:.12,g:.9,p:k*.35-.5})},.18);
def('cn.burst',1.2,.95,K=>{tick(K,0,.9);thump(K,0,104,1.5,1.5);body(K,0,182,.1,1.6);K.n({w:'lowpass',f:[3400,260],a:.0008,d:.24,g:2.2});crack(K,0,1500,.07,1.4,12);debris(K,.05,.6,12,1100,.8)},.25);
def('cn.gather',1,.78,K=>{K.n({f:[400,1500],q:.9,a:.24,d:.03,g:1.8});for(let k=0;k<7;k++)woody(K,.05+k*.031-k*k*.0006,.012,420+k*45,.35+k*.07);const t=.26;body(K,t,158,.08,1.7);woody(K,t,.035,360,1.2);K.n({t,f:[2400,700],q:.8,a:.0006,d:.06,g:2})},.18);
// 이은 수를 알리는 음
def('cn.tie2',.9,.5,K=>{[['a4',0],['e5',.075]].forEach(([n,t])=>{cnGlass(K,t,n,1,.34);body(K,t,hz(midi('a3')),.05,.8)})},.4);
def('cn.tie3',1.7,.84,K=>{[['a4',0],['e5',.075],['a5',.15]].forEach(([n,t],k)=>{cnGlass(K,t,n,1,.4+k*.25);body(K,t,140+k*16,.06,1)});thump(K,.15,92,1.3,1.4);K.n({t:.15,f:[2800,500],q:.8,a:.0008,d:.16,g:1.8});I.choir(K,.15,hz(midi('a3')),.6,.12,{a:.03});I.choir(K,.15,hz(midi('e4')),.6,.09,{a:.03})},.7);
// 시점 단추: 렌즈 고리를 한 칸씩 돌리는 마른 딸깍. 멀어질수록 뒤에 바람이 넓게 남고, 보통으로 돌아오면 가깝게 닫힌다
[0,1,2].forEach(i=>def('ui.view'+i,.6,.34,K=>{[0,.04].forEach((t,k)=>{iron(K,t,[1250,1050,900][i]+k*130,.022,.55);K.n({t,f:900,q:1.6,a:.0006,d:.018,g:1.1})});body(K,.04,[275,230,195][i],.035,.9);if(i)K.n({t:.05,f:[500,900+i*250],q:.8,a:.06+i*.03,d:.14+i*.07,g:.6+i*.15,r:.3});else K.n({t:.03,f:[1000,450],q:.9,a:.02,d:.07,g:.7})},.12));
// ── 53차 ── 전설이 떨어지는 순간 lt.leg, 보스 상자 chest.b, 층 등급 gr. 전설은 이 게임에서 하나뿐인 「땅에 꽂힌 칼날의 울림」. 혼석의 유리도 상자의 동전도 쓰지 않는다
// 칼날: 어긋난 쇠 배음이 천천히 떨다 잦아든다. 높이는 움직이지 않는다
const lgBlade=(K,t,f,d,g)=>{[[1,1,1],[1.007,.7,1],[2.76,.5,.6],[5.4,.3,.35],[8.93,.16,.2]].forEach(([m,v,k])=>K.o({t,f:f*m,a:.001,d:d*k,g:g*v*.34,r:.5}));K.n({t,f:f*5.4,q:3,a:.0004,d:.02,g:g*1.6})},
 lgHorn=(K,t,L,d,g)=>L.forEach(([n,v])=>I.choir(K,t,hz(midi(n)),d,g*v,{a:.05}));
// 솟음 0.3초: 둘레의 소리가 안으로 빨려 들고 끝의 0.03초는 비어 있다
def('lt.legup',.4,.5,K=>{iron(K,0,1500,.05,.9);K.n({f:[500,3200],q:1,a:.24,d:.02,g:1.5});K.n({w:'highpass',f:[2600,6000],a:.24,d:.015,g:.4})},.04);
// 꽂힘: 땅이 먼저, 칼날이 그 위에서 운다. 음은 레 라 레 미(밝지도 어둡지도 않은 열린 화음)
def('lt.legin',5,1,K=>{tick(K,0,1.5);thump(K,0,96,1.5,1.9);body(K,.002,205,.12,1.3);low(K,0,48,.4,.5);crack(K,0,2100,.1,1,14);K.n({f:[5200,700],q:.7,a:.0006,d:.16,g:1.1});lgBlade(K,.004,hz(midi('d5')),2.6,2.6);lgBlade(K,.16,hz(midi('a5')),2,1.9);lgBlade(K,.34,hz(midi('d6')),1.8,1.7);lgBlade(K,.58,hz(midi('e6')),2.2,1.8);lgHorn(K,.05,[['d3',1],['a3',1],['d4',1],['a4',.7]],1.9,.24);debris(K,.05,.6,14,1500,.8);thump(K,.58,82,1.1,1.5)},1.8);
// 아직 줍지 않은 전설이 멀리서 부름 / 주움: 칼날을 땅에서 뽑아 든다
def('lt.call4',2.4,.42,K=>{lgBlade(K,0,hz(midi('d5')),1.1,1);lgBlade(K,.34,hz(midi('a5')),1,.9);lgHorn(K,.05,[['d4',1]],1,.07)},1.1);
def('item.4',3,.82,K=>{K.n({f:[1100,4200],q:2.2,a:.13,d:.03,g:1.6});iron(K,.02,1900,.12,.5);const t=.16;body(K,t,190,.07,1.5);tick(K,t,1);[['d5',0],['a5',.09],['d6',.18],['f#6',.3]].forEach(([n,d],k)=>lgBlade(K,t+d,hz(midi(n)),1+k*.3,1.1));lgHorn(K,t+.3,[['d4',1],['a4',.8],['f#5',.5]],1.1,.11)},1);
// 보스 상자. in: 땅이 두 번 솟다 0.37초에 갈라지고 0.88초에 떨어져 앉음 / key: 빛 아홉이 자물쇠에 꽂힘(2.25초) / open: 뚜껑이 젖혀짐
const bcCoin=(K,t,n,g,st)=>{for(let k=0;k<n;k++)K.m({t:t+k*st+K.r()*.012,f:[2640,3050,2350][k%3],k:[1,1.43,2.1],d:.05,g:.28*g*(1-k*.5/n),p:K.r()*1.2-.6})},
 bcLid=(K,t,g)=>{woody(K,t,.05,350,1.5*g);body(K,t,175,.08,1.5*g);iron(K,t+.01,1180,.06,.7*g);K.n({t,f:900,q:1.1,a:.0008,d:.04,g:1.6*g})};
def('chest.bin',2.6,.95,K=>{rumble(K,0,74,.5,1.4);crack(K,0,1000,.34,1.5,18);debris(K,.05,.5,18,900,.9);K.n({t:.28,f:[300,1700],q:.9,a:.08,d:.06,g:1.7});thump(K,.37,120,1.2,1.1);crack(K,.37,1500,.06,1.3,9);for(const[t,g]of[[.88,1],[1.1,.4]]){thump(K,t,88,2*g,1.6);woody(K,t,.09,240,1.8*g);iron(K,t+.015,620,.16,1.1*g);iron(K,t+.05,1150,.08,.7*g);K.n({t,w:'lowpass',f:[2200,240],a:.001,d:.16,g:1.6*g})}debris(K,.92,.5,12,1200,.7);lgHorn(K,.9,[['a2',1],['e3',1],['a3',.8]],1,.12);iron(K,1.3,900,.1,.35);iron(K,1.42,980,.08,.25)},.8);
def('chest.bkey',2.4,.8,K=>{[0,.42].forEach((t,k)=>{thump(K,t,90,1.3+k*.2,1.3);rumble(K,t,66,.5,1)});for(let k=0;k<9;k++){const t=.8+k*.15;K.n({t:t-.05,f:[1200,2600],q:1.5,a:.05,d:.03,g:.7,p:(k%2?1:-1)*(1-k/12)});starBit(K,t,['a4','c#5','e5','a5','c#6','e6','a6','c#7','e7'][k],.7+k*.04,.3);iron(K,t,1500+k*40,.03,.7)}},.3);
def('chest.bopen',3.6,1,K=>{tick(K,0,1.1);bcLid(K,0,1.8);thump(K,0,104,2,1.6);crack(K,0,1200,.14,1.4,16);creak(K,.05,240,10,.8);K.n({f:[500,2600,1500],q:.8,a:.15,d:1,g:1.3});bcCoin(K,.1,36,1.1,.045);for(const c of['a3','e4','a4','c#5'])I.choir(K,.02,hz(midi(c)),1.9,.11,{a:.08});['a5','c#6','e6','a6'].forEach((n,k)=>starBit(K,.12+k*.09,n,1.3,.5))},1);
// 층 등급. 하드는 타는 불씨와 낮은 북, 익스퍼트는 얼어붙은 고요와 흰 금. set 귀환석에서 고름 / in 그 층에 들어섬 / open 새 등급이 열림(0.35초부터 떨림, 1.15초에 터짐)
const grEmber=(K,t,d,n,g)=>{for(let k=0;k<n;k++)K.n({t:t+K.r()*d,f:1500+K.r()*2400,q:2.4,a:.0005,d:.014,g:g*(.3+K.r()*.7),p:K.r()-.5})},
 grIce=(K,t,g)=>{crack(K,t,3600,.22,1.3*g,16);[['d#6',0],['e6',.03],['a#6',.07]].forEach(([n,d])=>lgBlade(K,t+d,hz(midi(n)),.9,.5*g))};
def('gr.set0',.5,.4,K=>{slab(K,0,520,1);woody(K,.03,.04,360,.8)},.15);
def('gr.set1',1,.62,K=>{slab(K,0,400,1.3);body(K,0,130,.1,1.4);K.n({t:.03,f:[400,1500,600],q:.8,a:.06,d:.3,g:1.2});grEmber(K,.03,.5,16,1)},.3);
def('gr.set2',1.5,.68,K=>{slab(K,0,300,1.5);thump(K,0,92,1.2,1.2);grIce(K,.05,.8)},.6);
def('gr.in1',2.6,.8,K=>{[0,.34].forEach((t,k)=>{thump(K,t,88,1.5+k*.5,1.6);rumble(K,t,62,.4,.7)});K.n({t:.34,f:[350,1500,450],q:.7,a:.12,d:.7,g:1.3});grEmber(K,.3,1.2,34,1);I.choir(K,.36,hz(midi('d3')),1.2,.13,{a:.08});I.choir(K,.36,hz(midi('f3')),1.2,.1,{a:.08})},.9);
def('gr.in2',3.6,.9,K=>{[0,.3,.6].forEach((t,k)=>thump(K,t,82-k*4,1.3+k*.5,1.7));rumble(K,.6,54,.9,1.1);grIce(K,.62,1.1);K.n({t:.6,w:'highpass',f:[5200,2400],a:.02,d:1,g:.5,r:.6});I.choir(K,.64,hz(midi('d3')),1.8,.13,{a:.05,v:420});I.choir(K,.64,hz(midi('g#3')),1.8,.11,{a:.05,v:420});I.choir(K,.64,hz(midi('d4')),1.8,.07,{a:.3})},1.5);
[1,2].forEach(i=>def('gr.open'+i,4.4,.95,K=>{for(let k=0;k<22;k++){const u=k/22;body(K,.35+u*.78,140+k*4,.03,.5+u*1.3);if(k%3===0)iron(K,.35+u*.78,700+k*30,.03,.5+u)}K.n({t:.35,f:[300,2200],q:.9,a:.74,d:.02,g:1.5});const t=1.15;tick(K,t,1.3);thump(K,t,92,2.3,1.8);crack(K,t,1900,.16,1.7,18);debris(K,t+.03,.7,16,1400,.8);if(i<2){K.n({t,f:[500,2200,600],q:.7,a:.03,d:.7,g:1.7});grEmber(K,t,1.3,36,1);lgHorn(K,t+.03,[['d3',1],['a3',1],['d4',.9],['f4',.8]],1.8,.13)}else{grIce(K,t+.02,1.3);K.n({t,w:'highpass',f:[6000,2600],a:.004,d:.8,g:.6});lgHorn(K,t+.03,[['d3',1],['g#3',.8],['d4',.9],['a4',.6]],2.1,.13)}},1.3));
// 버릇: 이를 딱 부딪치고 숨을 뱉음. 이어 씀: 같은 딱 소리가 둘, 뒤의 것이 더 높고 단단하다. 잦으므로 작고 짧다
[0,1].forEach(i=>{def('gr.habit'+i,.4,.4,K=>{woody(K,0,.022,430+i*50,1.3);iron(K,.004,980+i*90,.03,.5);K.n({t:.03,f:[700,1500],q:1.3,a:.03,d:.07,g:1})},.08);def('gr.link'+i,.45,.46,K=>{woody(K,0,.02,430+i*50,1);woody(K,.085,.022,610+i*60,1.4);iron(K,.088,1420+i*90,.045,.7);K.n({t:.09,f:[900,2100],q:1.3,a:.025,d:.07,g:1})},.1)});
// ── 56차 ── 새 스킬 이펙트의 소리. 세 박자: 모임 0에서 0.1초, 터짐 0.1초, 삭음 0.4초. fx.<무엇>.<결>
// 무엇: mt 바위와 땅 · st 어둠과 별 · ar 화살 / 결: 1 맑은 빛 · 2 그림책 · 3 거대한 번개 · 4 찢기는 불길 · 5 날카로운 파편
const fxEmber=(K,t,d,n,g)=>{for(let k=0;k<n;k++)K.n({t:t+K.r()*d,f:1500+K.r()*2400,q:2.4,a:.0005,d:.014,g:g*(.3+K.r()*.7),p:K.r()-.5})};
const fxIn=(K,f,g)=>{K.n({f:[f*.5,f*1.2,f*2.6],q:1,a:.088,d:.006,g:g*1.5});K.n({w:'lowpass',f:[160,620],a:.088,d:.006,g:g*1.2});for(let k=0;k<5;k++)K.n({t:.01+k*.016,f:f*(1+k*.22),q:4,a:.002,d:.01,g:g*(.3+k*.14),p:(k%2?1:-1)*(.6-k*.12)})},
 FXC={mt:(K,t,g,s)=>{tick(K,t,1.4*g);body(K,t,76,.3*s,2.3*g);body(K,t+.003,168,.16*s,1.8*g);body(K,t+.006,320,.08*s,1.1*g);low(K,t,38,.5*s,1.1*g);crack(K,t+.002,950,.13*s,1.6*g,14);for(let k=0;k<4;k++)slab(K,t+.05+k*.05*s,310+K.r()*260,.8*g*(1-k*.18),(k%2?1:-1)*.3)},
  st:(K,t,g,s)=>{tick(K,t,1.1*g);body(K,t,90,.26*s,2.1*g);body(K,t+.003,205,.13*s,1.6*g);low(K,t,45,.42*s,1.1*g);K.n({t,w:'lowpass',f:[3600,420,170],a:.001,d:.3*s,g:1.7*g});starBit(K,t+.01,'e5',.7*g,.35*s);starBit(K,t+.03,'a#5',.5*g,.3*s)},
  ar:(K,t,g,s)=>{tick(K,t,1.3*g);body(K,t,152,.12*s,1.8*g);body(K,t+.002,300,.06*s,1.4*g);low(K,t,54,.2*s,.6*g);K.n({t,f:[4400,950],q:.7,a:.0005,d:.09*s,g:2.5*g});K.n({t:t+.015,f:[2600,1000,460],q:.9,a:.012,d:.34*s,g:1.4*g,r:.4})}},
 fxN={mt:['d5','a5','d6'],st:['e5','b5','f6'],ar:['g5','d6','a6']},
 FXG={1:(K,t,w)=>{FXC[w](K,t,.72,.8);fxN[w].forEach((n,k)=>stGlass(K,t+k*.016,n,1.5-.2*k,.55));K.n({t,w:'highpass',f:[7000,3800],a:.002,d:.26,g:.7,r:.4});for(let k=0;k<6;k++)starBit(K,t+.07+k*.05,fxN[w][2],.3*(1-k*.13),.1)},
  2:(K,t,w)=>{FXC[w](K,t,.62,.55);woody(K,t,.07,w==='mt'?210:w==='st'?300:420,1.9);body(K,t,w==='mt'?120:170,.12,2);for(let k=0;k<5;k++){slab(K,t+.06+k*.062,360+k*70,.9*(1-k*.15),(k%2?1:-1)*.35);body(K,t+.06+k*.062,210+k*20,.03,.7*(1-k*.15))}},
  3:(K,t,w)=>{crack(K,t-.03,5200,.03,1.2,7);FXC[w](K,t,1.12,1.25);K.n({t,w:'lowpass',f:[6500,900,260],a:.0006,d:.42,g:1.5,r:.5});for(let k=0;k<12;k++)crack(K,t+.03+k*.034,4600-k*220,.018,1.1*(1-k*.07),4);for(const[n,v]of[['d3',.5],['a3',.42],['d4',.3]])I.brass(K,t+.005,hz(midi(n)),.38,v*.7,{r:.5});rumble(K,t+.05,72,.5,.9)},
  4:(K,t,w)=>{FXC[w](K,t,.95,1);for(let k=0;k<17;k++){const u=k/17,x=t+.012+u*.42+K.r()*.012;K.n({t:x,f:(w==='ar'?1500:900)*(1.5-u*.9)*(.75+K.r()*.5),q:.9,a:.004,d:.022+K.r()*.03,g:1.9*(1-u*.8)*(.55+K.r()*.6),p:K.r()*.8-.4})}K.n({t,f:[1700,620,300],q:.7,a:.006,d:.4,g:1.5,r:.25});fxEmber(K,t+.06,.5,16,.9)},
  5:(K,t,w)=>{FXC[w](K,t,.85,.5);for(let k=0;k<8;k++){const x=t+k*.011,q=(k%2?1:-1)*(.25+k*.08);K.n({t:x,f:[5200-k*260,1900],q:1.5,a:.0004,d:.03,g:1.7*(1-k*.06),p:q});K.m({t:x,f:(w==='mt'?820:w==='st'?1180:1560)+k*130,k:[1,1.47,2.56],d:.07,g:.5*(1-k*.08),p:q})}crack(K,t+.09,3400,.2,1,11)}};
for(const w of['mt','st','ar'])for(const s of[1,2,3,4,5])def('fx.'+w+'.'+s,s===3?1.9:1.4,s===3?1:.94,K=>{fxIn(K,{mt:520,st:380,ar:900}[w],s===5?.7:1);FXG[s](K,.1,w)},s===3?.5:s===1?.4:.2);
// ── 56차 ── 솟구치는 전리품(lo.)과 들판의 성문(cg.)
// 솟음: 자루가 터지며 위로 뿜는다. 0 한두 개, 1 여러 개, 2 영웅과 보스 더미
[0,1,2].forEach(i=>def('lo.up'+i,.8,[.42,.55,.7][i],K=>{const n=[1,2,3][i];cloth(K,0,.07+.03*i,1.3);body(K,0,190-i*24,.06+.03*i,1.1+.3*i);K.n({t:.008,f:[700,2300-i*250,1300],q:1,a:.05,d:.13+.05*i,g:1.2+.2*i});for(let k=0;k<4*n;k++)K.n({t:.03+k*.018,f:1900+K.r()*1900,q:4,a:.0006,d:.01,g:.6*(1-k*.05),p:(k%2?1:-1)*.4});if(i>1){low(K,0,58,.2,.7);slab(K,.02,330,.9)}},.1));
// 빨려 옴: 금화가 실에 꿰이듯 쓸려 오는 바람
def('lo.draw',.7,.4,K=>{K.n({f:[600,1500,3400],q:1.1,a:.22,d:.1,g:1.3});for(let k=0;k<7;k++)coin(K,.05+k*.032+K.r()*.01,1900+k*130,.28+k*.05,(k%2?1:-1)*.35)},.05);
// 몸에 닿는 금화와 재료: 잇달아 닿을수록 음이 한 칸씩 오른다(5음계 여덟 칸)
['d6','e6','g6','a6','b6','d7','e7','g7'].forEach((n,i)=>def('lo.coin'+i,.5,.36,K=>{const f=hz(midi(n));K.n({f:f*1.9,q:3,a:.0004,d:.007,g:1.1});for(const[m,v,d]of[[1,1,.1],[1.52,.45,.06],[2.31,.3,.04]])K.o({f:f*m,a:.0008,d,g:.3*v,r:.2});body(K,0,420,.02,.5)},.1));
[0,1,2].forEach(i=>def('lo.mat'+i,.35,.4,K=>{K.n({f:[1000,520+i*60],q:1.3,a:.001,d:.045,g:1.6});body(K,0,230+i*30,.04,.8);K.n({t:.03,f:1500+i*200,q:2,a:.001,d:.02,g:.6})},.05));
// 영웅의 보랏빛 기둥이 서는 소리. 전설의 꽂힘(lt.legin)보다 낮추고 짧다
def('lo.beam3',2.4,.6,K=>{K.n({f:[400,1700],q:1,a:.16,d:.3,g:1});lgBlade(K,.1,hz(midi('a4')),1,.7);lgBlade(K,.16,hz(midi('e5')),1.1,.6);for(const[n,v]of[['a3',.09],['e4',.08]])I.choir(K,.1,hz(midi(n)),1.3,v,{a:.2})},.9);
const cgGrind=(K,t,d,f0,f1,g)=>{const n=Math.round(d*30);for(let k=0;k<n;k++){const u=k/n,x=t+d*u+K.r()*.01,f=f0+(f1-f0)*u,v=g*(.45+.75*u)*(.7+K.r()*.6);K.n({t:x,f:f*(.9+K.r()*.25),q:2.6,a:.002,d:.03,g:1.7*v});K.n({t:x,f:f*2.9*(.9+K.r()*.3),q:2,a:.001,d:.014,g:.8*v})}};
// 성문: 먼 걸음, 문 앞에 선 숨, 문짝의 덜컹
[0,1].forEach(i=>def('cg.step'+i,1.7,.8,K=>{body(K,0,92-i*6,.18,1.8);body(K,.004,188,.11,1.6);low(K,0,42,.4,.7);K.n({f:420,q:1,a:.001,d:.1,g:1.4});K.n({t:.01,w:'lowpass',f:[1400,260],a:.003,d:.35,g:.9,r:.5});debris(K,.05,.4,8,900,.6)},.5));
[0,1].forEach(i=>def('cg.door'+i,1.3,.62,K=>{(i?[0,.11,.3]:[0,.14,.25,.44]).forEach((t,k)=>{woody(K,t,.05,150+k*18,1.3);iron(K,t+.008,520+k*90,.12,.8);body(K,t,130,.07,1.1)});creak(K,.5,310,5,.7);debris(K,.1,.5,6,1300,.4)},.3));
[0,1].forEach(i=>def('cg.breath'+i,3.2,.6,K=>{cgGrind(K,.1,1.2,190+i*20,330,1);K.n({f:[180,520,240],q:.8,a:.9,h:.2,d:1.1,g:1.4,r:.4});rumble(K,.2,70,1.8,.6);slab(K,2.1,250,.7)},.4));
// ── 들판 ── born 다시 나오는 몬스터(흙이 들썩이고 몸을 턴다), rare 사냥에서 나온 혼석(둘레가 잠깐 물러나고 높은 유리 한 점이 꽂힌다), mate 친구가 얻음(같은 음을 멀리서 따뜻하게)
[0,1,2].forEach(j=>def('fd.born'+j,1.1,.3,K=>{debris(K,0,.34,9,800+j*160,.9);K.n({f:[300,620,360],q:1,a:.14,d:.28,g:1.1});body(K,.3,150-j*14,.07,1);for(let k=0;k<5;k++)K.n({t:.42+k*.045,f:900+(k%2)*420,q:1.8,a:.004,d:.024,g:.7*(1-k*.13)})},.35));
def('fd.bornx',1.5,.4,K=>{debris(K,0,.5,18,820,1);rumble(K,0,85,.5,.7);for(let m=0;m<4;m++){const t=.26+m*.09;body(K,t,165-m*12,.07,1);K.n({t:t+.06,f:1000+m*130,q:1.7,a:.005,d:.05,g:.7,p:m*.3-.45})}},.45);
[[['e6','a6'],.62,1.5],[['e6','a6','c#7'],.74,2.1],[['a5','e6','a6','e7'],.86,2.9]].forEach(([N,v,L],i)=>def('fd.rare'+i,L,v,K=>{K.n({f:7200,q:2.5,a:.0004,d:.016,g:2.2});K.n({f:3100,q:1.6,a:.0004,d:.024,g:2});crack(K,.002,3600,.04,1,7);stRock(K,.005,340-i*50,1+i*.5);body(K,.005,200-i*30,.08,1+i*.4);
  N.forEach((n,k)=>stGlass(K,.05+k*.1,n,1.15,.7+i*.35+(k===N.length-1?.4:0)));stWisp(K,.12,.5+i*.35,.7);if(i)I.choir(K,.1,hz(midi('a4')),.9+i*.6,.07+i*.02,{a:.12});if(i>1){low(K,.01,52,.35,.7);debris(K,.05,.6,12,1700,.5);I.choir(K,.1,hz(midi('e5')),1.9,.07,{a:.15})}},.8+i*.35));
[0,1,2].forEach(i=>def('fd.mate'+i,1.6+i*.5,.34+i*.07,K=>{['a4','e5','a5'].slice(0,2+(i>0)).forEach((n,k)=>warmBell(K,k*.13,hz(midi(n)),1+i*.3,.6));['e6','a6'].forEach((n,k)=>stGlass(K,.3+k*.12,n,.4,.9));for(let k=0;k<3+i*2;k++)K.n({t:.5+k*.11+K.r()*.02,f:1300+(k%2)*500,q:1.5,a:.002,d:.022,g:.5})},1));
// 44차: 1층 들판의 못, 어미 두꺼비, 모닥불, 들판 문
// 못에 떨어지는 방울: 차오를수록 마을 노래와 같은 음계를 한 칸씩 오른다
['c5','d5','e5','g5','a5','c6'].forEach((m,i)=>def('pd.drop'+i,.75,.34,K=>{const f=SND._.hz(SND._.midi(m));K.n({f:1500+i*190,q:1.3,a:.001,d:.022,g:1.5});K.n({w:'lowpass',f:520,a:.002,d:.05,g:.9});K.o({t:.012,f,a:.003,d:.15,g:.5,r:.5});K.o({t:.012,f:f*2.01,a:.002,d:.05,g:.14,r:.5});for(let k=0;k<4;k++)K.n({t:.06+k*.035,f:2300+K.r()*1400,q:4,a:.001,d:.012,g:.5*(1-k*.2),p:K.r()-.5})},.5));
// 못이 한 뼘 부푼다. 셋째는 물 밑에서 무언가 숨을 쉰다
[0,1,2].forEach(i=>def('pd.full'+i,[1.5,1.9,2.9][i],[.5,.6,.7][i],K=>{const T=.5+i*.2;K.n({w:'lowpass',f:[260,620+i*120,300],a:T*.6,h:T*.3,d:T,g:1.5});K.n({f:[500,1100+i*200,600],q:.8,a:T*.7,d:T*.9,g:1.1,p:-.2});for(let k=0;k<5+i*4;k++)K.n({t:T*.5+k*.09+K.r()*.04,f:700+K.r()*1500,q:3,a:.002,d:.025,g:.9*(1-k*.05),p:K.r()*1.2-.6});['c4','g4','c5'].slice(0,i+1).forEach((m,k)=>K.o({t:T*.6+k*.07,f:SND._.hz(SND._.midi(m)),a:.12,d:.6,g:.16,r:.8}));
  if(i>1)for(let k=0;k<9;k++){const e=Math.sin(Math.PI*(k+1)/10);K.n({t:1.35+k*.075,f:150+30*e,q:2.6,a:.008,d:.05,g:1.9*e});K.n({t:1.35+k*.075,f:420+60*e,q:3,a:.006,d:.035,g:1.1*e})}},.7));
// 못가의 개구리 여섯. 한 마리씩 목청이 다르고, 못이 찰수록 한 마리씩 더 운다
[[520,13,.034,.9],[300,18,.04,1.1],[710,8,.03,.6],[410,6,.085,1],[880,5,.055,.5],[235,11,.06,1.3]].forEach(([f,n,T,g],i)=>[0,1].forEach(j=>def('pd.frog'+i+j,n*T*(1+j)+.45,.3,K=>{for(let c=0;c<=j;c++)for(let k=0;k<n;k++){const e=Math.sin(Math.PI*(k+.6)/(n+.2)),t=c*(n*T+.16)+k*T;K.n({t,f:f*(1+.1*e)*(c?.96:1),q:9,a:.003,d:T*.55,g:g*2.3*e,r:.4});K.n({t,f:f*2.4,q:5,a:.002,d:T*.3,g:g*.6*e,r:.4})}},.6)));
// 모두 멎은 뒤, 고요 속에 한 방울
def('pd.drip',1.9,.5,K=>{K.n({f:1700,q:1.5,a:.001,d:.018,g:1.3});K.o({t:.01,f:784,a:.003,d:.3,g:.55,r:1.4});K.o({t:.01,f:1572,a:.002,d:.09,g:.14,r:1.4})},1.9);
// 고요 속에서 물 밑의 눈이 번쩍 뜨인다
def('pd.eye',1,.5,K=>{wet(K,0,1.3);K.n({f:2100,q:1.6,a:.001,d:.03,g:1.4});body(K,.02,125,.16,1.1);K.n({t:.05,f:[300,520,360],q:1.6,a:.12,d:.4,g:1.1})},.9);
// 못이 솟고 어미가 올라온다. 0초 물이 불룩, .7초 터져 나옴, 1.7초 물가로 뛰어, 2.55초 쿵, 2.8초 울음
def('pd.rise',4.7,.95,K=>{K.n({w:'lowpass',f:[180,520],a:.55,d:.2,g:2});rumble(K,0,62,.8,.8);body(K,.7,118,.24,1.7);crack(K,.7,900,.09,1.2,7);K.n({t:.7,f:[1500,900,600],q:.5,a:.012,h:.12,d:.7,g:2.1});K.n({t:.72,f:3000,q:.6,a:.02,d:.4,g:.7});for(let k=0;k<34;k++){const u=Math.pow(k/34,.8);K.n({t:.95+u*1.5+K.r()*.05,f:700+K.r()*2200,q:2.4,a:.001,d:.03,g:1.3*(1-u*.75),p:K.r()*1.6-.8})}
  momCry(K,.8,.82,1.1,1.08);momCry(K,2.97,1,2.8);K.n({t:1.68,f:[700,1300,520],q:.9,a:.3,h:.25,d:.25,g:1.3});body(K,2.55,104,.24,2.2);crack(K,2.55,760,.07,1.3,6);K.n({t:2.55,f:620,q:.5,a:.001,d:.2,g:2.4});wet(K,2.56,1.6);debris(K,2.6,.45,12,900,.9)},.8);
// 물이 아물고, 마지막에 새끼 하나가 운다
def('pd.calm',4,.55,K=>{K.n({w:'lowpass',f:[700,300],a:.15,h:.5,d:1.3,g:1.5});K.n({f:[1300,700,500],q:.7,a:.1,h:.3,d:1.2,g:.9});for(let k=0;k<16;k++)K.n({t:.2+k*.13+K.r()*.06,f:600+K.r()*1300,q:3.2,a:.002,d:.03,g:1*(1-k/20),p:K.r()*1.2-.6});['c4','e4','g4','c5'].forEach((m,k)=>K.o({t:.7+k*.28,f:SND._.hz(SND._.midi(m)),a:.05,d:.8,g:.17,r:1}));kid(K,2.9,620,7,.5,.2)},.9);
// 하늘에서 떨어진다: 바람이 내려오다 .58초에 쿵
[0,1,2].forEach(j=>def('pd.land'+j,1.15,.42,K=>{K.n({f:[2300-j*200,760],q:1.5,a:.34,h:.16,d:.08,g:.9});body(K,.58,150-j*16,.09,1.5);crack(K,.58,1150+j*170,.045,1,5);K.n({t:.585,f:700,q:.9,a:.001,d:.09,g:1.2});debris(K,.63,.3,9,1000+j*200,.7)},.35));
def('pd.landx',1.75,.56,K=>{K.n({f:[2100,640],q:1.2,a:.36,h:.14,d:.1,g:1.1});for(let m=0;m<6;m++){const t=.58+m*.085+K.r()*.02,p=(m%2?1:-1)*(.15+m*.1);K.n({t,f:600+m*70,q:.9,a:.001,d:.07,g:1.2,p});body(K,t,160-m*9,.08,1.1);crack(K,t,1000+m*130,.035,.7,4)}debris(K,.66,.7,20,950,.9)},.45);
// 모닥불: 짧은 불씨 소리 넷을 흩어 잇는다
[0,1,2,3].forEach(i=>def('pd.fire'+i,1,.24,K=>{K.n({w:'lowpass',f:420,a:.25,h:.25,d:.4,g:.8});for(let k=0;k<5+i*2;k++){const t=K.r()*.75;K.n({t,f:1500+K.r()*2800,q:1.6,a:.0006,d:.006+K.r()*.012,g:.5+K.r()*1.2,p:K.r()*.8-.4})}if(i>2)woody(K,.3,.06,520,.8)},.15));
def('pd.sit',2.2,.42,K=>{cloth(K,0,.25,.9);body(K,.16,170,.07,.7);['c4','e4','g4','c5'].forEach((m,k)=>warmBell(K,.3+k*.16,SND._.hz(SND._.midi(m)),.9,.34));K.n({t:.35,f:[700,1500,900],q:.8,a:.4,d:.8,g:.3})},.8);
// 마을의 들판 문: 빗장, 무거운 나무, 쏟아져 드는 바람과 먼 새
def('pd.gate',3.4,.62,K=>{iron(K,0,620,.09,.9);woody(K,.03,.07,300,1.2);creak(K,.3,190,13,.8);body(K,1.15,120,.14,1.2);woody(K,1.15,.1,260,1);K.n({f:[420,1100,760],q:.5,t:.75,a:.7,h:.5,d:1.1,g:1.5});chirp(K,1.9,2300,4,.09,.35);chirp(K,2.4,2120,3,.07,-.3)},.9);
def('pd.gateback',1.8,.55,K=>{K.n({f:[1000,420],q:.6,a:.08,d:.5,g:1.1});creak(K,.1,210,8,.6);body(K,.72,110,.15,1.5);woody(K,.72,.1,250,1.2);iron(K,.86,560,.08,.8)},.6);
// 어미 두꺼비의 몸짓
def('td.rustle',1,.38,K=>{for(let k=0;k<11;k++)K.n({t:k*.06+K.r()*.03,f:1600+K.r()*2200,q:1.2,a:.006,d:.035,g:1.1*Math.sin(Math.PI*(k+1)/12),p:K.r()*.8-.4});[0,.13,.3].forEach((t,k)=>body(K,.1+t,170-k*14,.045,.7))},.3);
def('td.croak',1.5,.74,K=>{for(let k=0;k<17;k++){const e=Math.sin(Math.PI*(k+1)/18),t=k*.055;K.n({t,f:140+52*e,q:2.6,a:.004,d:.04,g:2.5*e});K.n({t,f:410+120*e,q:3.6,a:.003,d:.032,g:2.1*e});K.n({t,f:1060,q:2,a:.002,d:.016,g:.8*e})}wet(K,.98,.5)},.5);
// 독이 몬스터에 옮아 녹는다. 살갗의 독이 줄수록 거품이 거칠어진다
[0,1,2,3].forEach(i=>def('td.melt'+i,.95,.52+i*.03,K=>{wet(K,0,.9);body(K,0,175+i*12,.06,1.1);K.n({f:[2300+i*300,1400],q:.8,a:.008,h:.08+i*.03,d:.3,g:1.2});for(let k=0;k<8+i*3;k++)K.n({t:.06+k*.045+K.r()*.02,f:800+i*130+K.r()*900,q:5,a:.001,d:.016,g:1.3*(1-k/(12+i*3)),p:K.r()*.8-.4})},.3));
// 맨살: 거품이 뚝 그치고, 마른 껍질이 갈라지며 환해진다. 때리라는 신호
def('td.bare',1.7,.8,K=>{crack(K,0,1300,.1,1.6,9);body(K,0,155,.1,1.5);pcrisp(K,.02,.3,16,1500,3400,1);debris(K,.06,.4,12,1900,.7);['g4','c5','e5','g5'].forEach((m,k)=>K.o({t:.16+k*.055,f:SND._.hz(SND._.midi(m)),a:.004,d:.45,g:.3,r:.7}));for(let k=0;k<6;k++){const e=Math.sin(Math.PI*(k+1)/7);K.n({t:.5+k*.05,f:520+70*e,q:3.5,a:.003,d:.03,g:1*e})}},.5);
def('td.fill',1.5,.66,K=>{K.n({f:[420,1500],q:.9,a:.6,d:.14,g:1.6});for(let k=0;k<16;k++)K.n({t:.04+k*.04,f:500+k*85+K.r()*200,q:4,a:.002,d:.022,g:.6+k*.06,p:K.r()-.5});body(K,.74,130,.15,1.6);K.n({t:.74,f:900,q:.6,a:.002,d:.24,g:1.9});wet(K,.76,1)},.45);
// 혀: .85초 조여 오다가, 채찍처럼 척
def('td.lick',1,.5,K=>{for(let k=0;k<9;k++){const u=k/9;K.n({t:.8*(1-Math.pow(1-u,1.7)),f:600+u*900,q:3.5,a:.002,d:.02,g:.5+u*.9})}K.n({f:[300,900],q:1.2,a:.72,d:.07,g:1.3});K.n({t:.08,f:[2200,3600],q:2,a:.66,d:.05,g:.35})},.2);
def('td.lash',.8,.86,K=>{K.n({f:3100,q:.6,a:.001,d:.035,g:2});crack(K,.03,1500,.06,1.8,6);body(K,.03,165,.08,1.8);wet(K,.035,1.4);K.n({t:.05,f:[1300,600],q:.9,a:.002,d:.13,g:1.2})},.25);
// 들이켜기: .7초 예고의 들숨, 이어 1.9초 빨아들임
def('td.suck',2.7,.66,K=>{K.n({f:[300,700],q:1,a:.55,d:.15,g:1});K.n({t:.66,f:[520,980,1250],q:.55,a:.22,h:1.35,d:.35,g:2});K.n({t:.7,w:'lowpass',f:[200,330],a:.25,h:1.3,d:.3,g:1.5});for(let k=0;k<26;k++)K.n({t:.72+k*.07+K.r()*.02,f:900+K.r()*1900,q:2.2,a:.018,d:.02,g:.35+k*.025,p:(K.r()*2-1)*(1-k/30)});for(let k=0;k<20;k++)K.n({t:.75+k*.09,f:240,q:3,a:.01,d:.05,g:.9})},.25);
def('td.gulp',.95,.8,K=>{body(K,0,140,.1,1.7);wet(K,0,1.5);K.n({f:[900,380],q:1.2,a:.006,d:.1,g:1.6});[.24,.37,.48,.57,.64].forEach((t,k)=>{K.n({t,f:230+k*45,q:2.2,a:.005,d:.05,g:1.2+k*.2});K.n({t,f:900+k*160,q:2.4,a:.003,d:.03,g:.7})})},.2);
def('td.burst',2.1,1,K=>{body(K,0,105,.28,2.1);crack(K,0,820,.12,2,9);K.n({f:1100,q:.4,a:.001,d:.24,g:2.7});K.n({t:.01,w:'lowpass',f:[1500,300],a:.003,d:.5,g:1.5});wet(K,.05,1.6);wet(K,.15,1.1);for(let k=0;k<20;k++)K.n({t:.2+K.r()*.9,f:650+K.r()*1900,q:2.4,a:.001,d:.03,g:1.2*K.r()+.3,p:K.r()*1.6-.8});kid(K,1.25,600,5,.5)},.5);
[0,1,2].forEach(i=>def('td.peep'+i,.8,.34,K=>{kid(K,0,[640,720,580][i],[6,4,8][i],1,0,.9);K.n({t:.24,f:1400,q:2,a:.002,d:.03,g:.7});wet(K,.25,.35)},.25));
// 내가 얻은 독 가죽: 두르고, 달라붙은 것이 녹고(많을수록 높게 끓는다), 한꺼번에 터진다
def('td.hide',1.1,.66,K=>{wet(K,0,1);K.n({f:[500,1700,900],q:.9,a:.16,d:.3,g:1.5});body(K,.2,135,.12,1.4);for(let k=0;k<12;k++)K.n({t:.1+k*.05,f:620+K.r()*900,q:4,a:.002,d:.022,g:.9,p:(k%2?1:-1)*k*.06})},.3);
[0,1,2,3,4].forEach(i=>def('td.hiss'+i,.5,.4+i*.03,K=>{wet(K,0,.6);K.n({f:2300+i*420,q:.8,a:.004,d:.12,g:1.3});body(K,0,190+i*10,.04,.9);for(let k=0;k<5;k++)K.n({t:.03+k*.032,f:900+i*210+K.r()*260,q:6,a:.001,d:.014,g:1.4*(1-k*.16)})},.2));
[0,1,2].forEach(i=>def('td.pop'+i,1.1+i*.45,[.74,.88,1][i],K=>{body(K,0,140-i*18,.13+i*.06,1.7+i*.2);crack(K,0,1150-i*130,.07+i*.02,1.6,6+i*2);K.n({f:1500-i*250,q:.45,a:.001,d:.11+i*.07,g:2.2});wet(K,.03,1.2);for(let k=0;k<6+i*8;k++)K.n({t:.08+K.r()*(.25+i*.3),f:800+K.r()*2100,q:3,a:.001,d:.022,g:.4+K.r()*.9,p:K.r()*1.6-.8});if(i)debris(K,.1,.4+i*.2,8+i*6,1500,.7)},.25+i*.1));
// ── 57차 ── 마스터가 고른 결(2027-01-02 01:07): 찢기는 불길과 검은 연기가 바탕, 큰 기술에만 번개와 빛기둥
// 이미 있는 스킬 소리의 터지는 순간(초)에 결을 입힌다. 스킬마다의 재질은 그대로 두고, 터진 뒤 0.4초 동안 그 재질이 찢기며 삭게 한다
const TNM={fire:[1000,1,'em'],rock:[640,.95,'de'],wind:[1900,.85,'le'],dark:[520,1,'wh'],star:[1500,.8,'st'],leaf:[1400,.85,'le'],ice:[2400,.8,'ic'],iron:[1700,.85,'sp'],gun:[1150,1,'em'],blood:[560,.95,'we'],beast:[760,1,'cl']};
const tnTear=(K,t,m,g)=>{const[f0,w,k]=TNM[m],G=g*w;for(let i=0;i<15;i++){const u=i/15,x=t+.014+u*.4+K.r()*.012;K.n({t:x,f:f0*(1.45-u*.85)*(.75+K.r()*.5),q:.9,a:.004,d:.024+K.r()*.03,g:1.7*G*(1-u*.78)*(.5+K.r()*.65),p:K.r()*.9-.45})}
  K.n({t:t+.004,f:[f0*1.6,f0*.62,f0*.36],q:.7,a:.008,d:.38,g:1.25*G,r:.25});K.n({t:t+.06,w:'lowpass',f:[700,230],a:.09,d:.4,g:.95*G,r:.3});
  for(let i=0;i<8;i++){const x=t+.08+i*.05+K.r()*.02,v=G*(1-i*.09);if(k==='em')K.n({t:x,f:1500+K.r()*2300,q:2.4,a:.0005,d:.013,g:.75*v,p:K.r()-.5});else if(k==='de')K.n({t:x,f:500+K.r()*800,q:3,a:.0006,d:.028,g:1.05*v,p:K.r()-.5});else if(k==='le')K.n({t:x,f:2300+K.r()*2000,q:1.8,a:.002,d:.022,g:.7*v,p:K.r()-.5});else if(k==='wh')K.n({t:x,f:900+K.r()*500,q:5,a:.012,d:.04,g:.9*v,p:K.r()-.5});
   else if(k==='st')starBit(K,x,['e7','b6','g#6','e6'][i%4],.17*v,.09);else if(k==='ic')ringy(K,x,[2100+K.r()*1600,4300],7,.03,.45*v);else if(k==='sp')K.m({t:x,f:1700+K.r()*1500,k:[1,1.47,2.56],d:.04,g:.2*v,p:K.r()-.5});else if(k==='we')K.n({t:x,f:380+K.r()*380,q:4,a:.002,d:.022,g:1.1*v});else K.n({t:x,f:[1900+K.r()*600,900],q:2,a:.002,d:.03,g:.75*v,p:K.r()-.5})}},
 // 큰 기술: 번개가 먼저 금을 긋고, 빛기둥이 서며(낮은 금관 셋), 땅이 더 오래 운다
 tnBig=(K,t,g)=>{if(t>.03)crack(K,t-.03,5200,.03,1.1*g,7);else crack(K,t,5200,.02,1*g,5);K.n({t,w:'lowpass',f:[6200,900,260],a:.0006,d:.45,g:1.15*g,r:.5});low(K,t+.002,37,.6,.7*g);for(let i=0;i<11;i++)crack(K,t+.04+i*.04,4500-i*220,.018,.95*g*(1-i*.07),4);for(const[n,v]of[['d3',.34],['a3',.28],['d4',.2]])I.brass(K,t+.006,hz(midi(n)),.42,v*g,{r:.5});rumble(K,t+.06,72,.7,.8*g)};
// 이름 [때, 재질, 세기, 큰 기술이면 1]. 걷거나 치유하거나 버티는 소리는 건드리지 않는다
const TNX=(()=>{const o={},a=(l,...v)=>l.split(' ').forEach(n=>o[n]=v);
 a('sk.barb.0',.48,'wind',.4);a('sk.barb.1',.1,'rock',1);a('sk.barb.2',.28,'fire',.5);a('sk.elf.0',.01,'wind',.6);a('sk.elf.2',.1,'wind',.55);a('sk.fairy.0',.01,'star',.5);a('sk.dwarf.1',.1,'rock',.9);a('sk.dwarf.2',.32,'fire',.6);a('sk.wolf.0',.33,'beast',.9);a('sk.wolf.1',.02,'beast',.55);a('sk.gunner.2',.55,'gun',.5);
 a('j.berserk1.e',0,'blood',1);a('j.crusher1.e',0,'rock',1);a('j.wind1.e',0,'wind',1);a('j.shadow1.e',0,'dark',1);a('j.astral1.e',0,'star',1);a('j.grove1.e',0,'leaf',1);a('j.runist1.e',0,'fire',1);a('j.bulwark1.e',0,'rock',1);a('j.feral1.e',.11,'beast',1);a('j.rime1.e',0,'ice',1);
 a('s10.ram s10.break s10.pull s10.yank',.0,'rock',.9);o['s10.pull'][0]=.16;a('s10.kegpop s10.pothit',0,'fire',.9);a('s10.potboom',0,'fire',1.1,1);a('s10.magend',.02,'iron',.9);a('s10.toypop',0,'iron',.9);a('s10.tossed',0,'beast',.9);a('s10.claw0 s10.claw1',0,'beast',.7);a('s10.vinepop',0,'leaf',1);a('s10.peck',0,'wind',.7);a('s10.piercego',0,'wind',1);a('s10.blinkpop s10.linkpop',0,'star',.9);a('s10.stormpop s10.pouchpop',0,'gun',1);a('s10.buck',0,'gun',.8);
 a('jx.berserk2.c',.12,'blood',.9);a('jx.berserk3.e',0,'blood',1.1,1);a('jx.crusher2.e',0,'rock',1.1,1);a('jx.crusher3.e0 jx.crusher3.e1 jx.crusher3.e2',0,'rock',.8);a('jx.crusher3.e3',0,'rock',1.1,1);a('jx.wind2.e',0,'wind',1);a('jx.wind3.c',.36,'wind',.8);a('jx.shadow2.e',0,'dark',1);a('jx.shadow3.e',0,'dark',1.1,1);a('jx.astral2.e',0,'star',1.1,1);a('jx.astral3.c',.36,'star',.55);a('jx.grove2.c',.37,'leaf',.9);a('jx.grove3.c',.5,'leaf',.6);a('jx.runist2.c',.08,'fire',.7);a('jx.runist3.e0 jx.runist3.e1',0,'iron',.9);a('jx.bulwark2.e',0,'rock',1);a('jx.bulwark3.e',0,'rock',1.1,1);a('jx.feral2.e',0,'beast',1);a('jx.feral3.c',.01,'blood',.4);a('jx.rime2.c',.3,'ice',.7);a('jx.rime3.e',0,'ice',1.1,1);a('jx.outlaw2.e',0,'gun',1.1);a('jx.outlaw3.c',.06,'gun',.8);a('jx.outlaw1.h0 jx.outlaw1.h1 jx.outlaw1.h2',0,'gun',.3);a('jx.noon1.u jx.noon1.e',.02,'gun',.8);a('jx.noon2.s0 jx.noon2.s1 jx.noon2.s2',0,'gun',.8);a('jx.noon3.e',0,'gun',1.1,1);
 for(const[n,m]of[['golem','rock'],['crys','ice'],['root','leaf'],['tide','wind'],['dragon','fire'],['sand','rock'],['storm','wind'],['dull','iron'],['abyss','dark'],['doom','blood']]){a('u.'+n+'.e',.01,m,1,1);if(!/tide|dragon|sand|abyss/.test(n))a(`u.${n}.h0 u.${n}.h1 u.${n}.h2`,.01,m,.42)}o['u.root.e'][0]=.1;
return o})();
for(const n in TNX)if(S[n]&&!S[n].tn){const q=S[n],[t,m,g,B]=TNX[n],f=q.fn;q.tn=f;q.fn=K=>{f(K);tnTear(K,t,m,g);if(B)tnBig(K,t,g)};q.len=Math.max(q.len,t+(B?1.3:.75))}
// ── 59차 ── 전직 필살기(그림자 사수 「밤의 장막」)와 근거리의 늘어나는 무기 셋. 때는 planning/ult/ult.js, planning/reach/reach.js의 것
// 게이지가 가득: 심장이 두 번 뛰고 활시위가 팽팽히 당겨진 뒤 쇠 종이 한 번 선다. 싸움 소리 위로 들리되 길지 않게
const ulHeart=(K,t,g)=>{[[0,1],[.15,.75]].forEach(([x,v])=>{body(K,t+x,150,.09,1.6*g*v);K.n({t:t+x,f:330,q:1.3,a:.002,d:.07,g:1.4*g*v})})};
def('ul.full',1.9,.9,K=>{ulHeart(K,0,1);K.n({t:.08,f:[420,1900],q:2.2,a:.26,d:.03,g:1.3});tick(K,.36,1);iron(K,.36,392,.5,.9);I.toll(K,.36,hz(midi('g4')),1.1,.7,{r:.5});I.toll(K,.37,hz(midi('d5')),1,.55,{r:.5});I.brass(K,.37,hz(midi('g3')),.35,.3,{r:.4});K.n({t:.36,w:'highpass',f:3200,a:.002,d:.16,g:.4})},.9);
// 덜 찼을 때 누르면: 빈 시위
def('ul.no',.35,.5,K=>{body(K,0,210,.05,1.1);K.n({f:[900,480],q:1.4,a:.001,d:.05,g:1.3});woody(K,.05,.05,300,.5)});
// 밤이 내린다: 쾅 하고 덮이고, 1.5초 동안 숨을 들이마시듯 조여 오다가 1.52초에 모두 멎는다(그 빈 곳에 lift가 온다)
def('ul.cast',1.75,1,K=>{tick(K,0,.9);body(K,0,118,.26,1.8);low(K,0,46,.5,1.1);crack(K,.002,1300,.1,1.1,10);K.n({t:.01,f:[2600,300],q:.7,a:.004,d:.34,g:1.8,r:.4});ghost(K,.08,1.1,.8);[.42,.82,1.12,1.34].forEach((t,k)=>ulHeart(K,t,.55+k*.16));K.n({t:.35,f:[260,2300],q:.9,a:1.14,d:.025,g:1.5});K.n({t:.7,w:'highpass',f:[1800,5200],a:.8,d:.02,g:.4});K.o({t:.3,f:[98,147],w:'sawtooth',a:1.18,d:.025,g:.3,lp:[260,1500]})},.5);
// 화살이 꽂힐 때마다 한 음씩 오른다
['d4','e4','f4','g4','a4','a#4','c5','d5'].forEach((n,i)=>def('ul.pin'+i,.4,.62,K=>{const f=hz(midi(n));K.n({f:[3000,1100],q:.9,a:.0008,d:.04,g:1.7});body(K,.004,190+i*9,.06,1.3);crack(K,.004,2100,.02,.8,3);ringy(K,.004,[f*2,f*3.02,f*4.4],9,.05,1)},.2));
// 밤이 걷힌다: 번개가 금을 긋고, 묵직한 불이 터지고, 낮은 금관이 선다
def('ul.lift',3.2,1,K=>{tick(K,0,1.5);crack(K,0,3000,.05,1.7,9);body(K,.012,96,.34,2);body(K,.018,186,.2,1.6);low(K,.012,40,.8,1.3);K.n({t:.01,w:'lowpass',f:[6200,1900,320],a:.002,h:.08,d:.8,g:1.8,r:.5});tnTear(K,.02,'fire',1.1);tnTear(K,.05,'dark',.9);tnBig(K,.01,1);I.choir(K,.05,hz(midi('d4')),.9,.28,{a:.05});I.choir(K,.05,hz(midi('a4')),.9,.2,{a:.05});rumble(K,.1,70,1.6,.9);debris(K,.3,1.4,30,1100,.6)},1.6);
// 빛기둥: 가까운 것부터 차례로 서므로 음도 차례로 오른다
['d3','f3','a3','c4','d4','f4'].forEach((n,i)=>def('ul.pil'+i,1.1,.8,K=>{const f=hz(midi(n));tick(K,0,1);body(K,0,132+i*12,.14,1.6);crack(K,.002,1900+i*140,.07,1.2,7);K.n({t:.004,f:[900+i*80,2600+i*160,700],q:.8,a:.012,d:.26,g:1.7,r:.3});I.brass(K,.004,f,.16,.34,{r:.35});flameUp(K,.01,.45,.7)},.6));
// 보스: 꽂힌 화살 모두가 한 기둥으로
def('ul.boss',3.4,1,K=>{for(let k=0;k<6;k++){crack(K,k*.028,2600-k*180,.02,1.2,4);body(K,k*.028,210-k*12,.05,.9)}const t=.17;tick(K,t,1.6);body(K,t,88,.4,2.1);body(K,t+.006,170,.24,1.7);low(K,t,38,.9,1.3);K.n({t,w:'lowpass',f:[6800,2200,300],a:.002,h:.12,d:1,g:1.9,r:.5});tnBig(K,t,1.1);tnTear(K,t,'fire',1.2);['d3','a3','d4','f4'].forEach((n,k)=>I.brass(K,t+.01,hz(midi(n)),.6,.34-k*.04,{r:.5}));flameUp(K,t,1.3,1);debris(K,t+.2,1.6,34,1000,.7)},1.7);
// ── 늘어나는 무기 ── 뻗는 시간이 0.2초라 그 안에 나가는 소리와 닿는 소리가 모두 들어간다
const rcLink=(K,t,f,g,p=0)=>{K.m({t,f,k:[1,1.47,2.31,3.6],d:.045,g:.34*g,p});K.n({t,f:f*2.4,q:2,a:.0005,d:.012,g:1.1*g,p})};
// 야만전사의 사슬 도끼: 쩔그렁 풀려 나가 철컥 걸리고, 감기며 돌아온다
for(let i=0;i<2;i++)def('rc.barb'+i,.62,.66,K=>{K.n({f:[500,1500,700],q:.8,a:.05,d:.1,g:1.2});for(let k=0;k<7;k++)rcLink(K,.004+k*.012,1050+(k%3)*190+i*80+K.r()*60,.7+k*.05,(k%2?1:-1)*.3);iron(K,.085,330-i*30,.12,1);body(K,.085,150-i*8,.1,1.5);crack(K,.087,1700,.03,.8,4);for(let k=0;k<8;k++)rcLink(K,.17+k*.028-k*k*.0009,900+(k%3)*150+K.r()*80,.5-k*.03,(k%2?1:-1)*.2)},.25);
def('rc.barb2',1,.78,K=>{K.n({f:[380,1300,480],q:.7,a:.1,d:.2,g:1.7,p:-.3});for(let k=0;k<18;k++)rcLink(K,k*.0165,950+(k%4)*170+K.r()*70,.75,Math.sin(k*.36)*.7);for(const[t,p]of[[.06,-.5],[.14,.2],[.21,.6]]){iron(K,t,294,.1,.6);body(K,t,140,.09,1.1)}tick(K,.25,.9);iron(K,.25,247,.26,1.2);body(K,.25,112,.18,1.7);crack(K,.252,1400,.07,1.1,8)},.4);
// 드워프의 마디 망치: 딸깍딸깍딸깍 튀어나가 쾅
const rcJoint=(K,t,f,g)=>{tick(K,t,.7*g);K.m({t,f,k:[1,1.62,2.7],d:.03,g:.45*g});body(K,t,f*.3,.025,.9*g)};
for(let i=0;i<2;i++)def('rc.dwarf'+i,.7,.74,K=>{[0,.016,.031,.045].forEach((t,k)=>rcJoint(K,t,620+k*130+i*50,.8+k*.1));tick(K,.06,1);body(K,.06,126-i*8,.15,1.8);body(K,.064,240,.08,1.2);iron(K,.06,262-i*20,.14,.9);crack(K,.062,1300,.05,1.1,6);[.17,.2,.226].forEach((t,k)=>rcJoint(K,t,900-k*140,.4))},.3);
def('rc.dwarf2',1.3,.86,K=>{[0,.015,.029,.042,.054].forEach((t,k)=>rcJoint(K,t,560+k*120,.9+k*.1));tick(K,.072,1.3);body(K,.072,92,.28,2);body(K,.078,178,.16,1.5);low(K,.072,44,.4,1);iron(K,.072,196,.3,1.2);crack(K,.074,1150,.14,1.4,13);K.n({t:.072,w:'lowpass',f:[4200,380],a:.001,d:.3,g:1.4});debris(K,.14,.6,16,1100,.7);[.3,.33,.355].forEach((t,k)=>rcJoint(K,t,820-k*130,.4))},.5);
// 늑대인간의 발톱 자국: 사각 땅을 할퀴며 달려 나간다. 세 번째는 두 손이 엇갈려 쫙
const rcRake=(K,t,d,f,g,p)=>{for(let k=0;k<3;k++)K.n({t:t+k*.007,f:[f*(1+k*.22),f*(1.7+k*.2),f*.8],q:2.2,a:d*.3,d:d*.6,g:1.5*g,p:p+(k-1)*.25});for(let k=0;k<d*120;k++)K.n({t:t+K.r()*d,f:1400+K.r()*2600,q:3,a:.0005,d:.006+K.r()*.006,g:.9*g*K.r(),p:p+(K.r()-.5)*.6})};
for(let i=0;i<2;i++)def('rc.wolf'+i,.4,.56,K=>{const p=i?.3:-.3;rcRake(K,0,.085,1300+i*220,1.1,p);body(K,.05,205+i*16,.05,1.3);crack(K,.05,2200,.02,.8,4);debris(K,.07,.14,6,1900,.5)},.15);
def('rc.wolf2',.8,.74,K=>{rcRake(K,0,.09,1150,1.2,-.5);rcRake(K,.055,.1,1500,1.3,.5);tick(K,.1,.9);body(K,.1,148,.12,1.7);K.n({t:.1,f:[3600,900],q:.7,a:.001,d:.14,g:2});crack(K,.1,1900,.06,1.3,8);tnTear(K,.1,'beast',.5)},.3);
// ── 60차 ── 파괴자의 필살기 「무너지는 산」. 때는 planning/ult/ult.js의 crusher(up .5, fall .6, stay 3)
// 뛰어오름 0초에 땅이 터지고, 몸이 바람을 가르며 오르고, 0.5초부터 산이 굴러 내려온다. 1.04초에 모두 멎고 1.1초에 hit이 온다
def('mt.up',1.5,1,K=>{tick(K,0,1.1);body(K,0,128,.18,1.9);low(K,0,48,.3,1);slab(K,.003,260,1.4);crack(K,.002,1300,.1,1.3,11);debris(K,.05,.5,18,1200,.8);
  K.n({t:.04,f:[380,1700],q:.9,a:.4,d:.06,g:1.5});K.n({t:.06,w:'highpass',f:[1600,4200],a:.38,d:.05,g:.35});
  K.n({t:.5,f:[1500,260],q:.8,a:.5,d:.03,g:2});K.n({t:.5,w:'lowpass',f:[420,1100],a:.52,d:.025,g:1.6});for(let k=0;k<26;k++){const t=.5+.53*Math.pow(k/26,.7);slab(K,t,300+K.r()*220,.25+.55*k/26);K.n({t,f:700+K.r()*900,q:2,a:.0008,d:.02,g:1.1*k/26,p:K.r()-.5})}
  K.o({t:.5,f:[196,98],w:'sawtooth',a:.5,d:.03,g:.3,lp:[500,1400]})},.3);
// 부딪힘: 산 하나가 통째로 땅에 박힌다. 쇠나 번개보다 돌의 무게가 앞선다
def('mt.hit',3.8,1,K=>{tick(K,0,1.7);body(K,0,92,.42,2.2);body(K,.006,178,.26,1.9);body(K,.012,330,.12,1.3);low(K,0,36,1,1.4);slab(K,.002,210,2);slab(K,.03,300,1.4);crack(K,.002,1150,.3,1.8,26);K.n({w:'lowpass',f:[5600,1700,260],a:.001,h:.1,d:1,g:1.9,r:.5});tnTear(K,.01,'rock',1.2);tnBig(K,.01,.9);['d2','a2','d3'].forEach((n,k)=>I.brass(K,.02,hz(midi(n)),.7,.36-k*.05,{r:.5}));rumble(K,.1,72,2.2,1.2);debris(K,.15,2.1,54,1000,1)},1.7);
// 저절로 깨지기 0.5초 앞: 남은 바위가 덜덜 떨린다
def('mt.shake',.7,.55,K=>{for(let k=0;k<13;k++){const t=k*.037;slab(K,t,330+(k%2)*60,.3+.04*k);K.n({t,f:1100+K.r()*900,q:2,a:.0006,d:.014,g:.5+.05*k})}rumble(K,0,130,.45,.5)},.2);
def('mt.small',1.5,.8,K=>{tick(K,0,.9);body(K,0,140,.15,1.6);slab(K,.002,280,1.3);crack(K,.002,1500,.12,1.3,12);tnTear(K,.01,'rock',.7);debris(K,.05,.9,26,1300,.9)},.6);
// 세 번째 공격으로 깨면: 쩍 갈라지고, 속의 불이 솟구치며 바위가 사방으로 날아간다
def('mt.big',3.2,1,K=>{for(let k=0;k<4;k++)crack(K,k*.022,2500-k*260,.02,1.5,4);const t=.085;tick(K,t,1.6);body(K,t,104,.34,2.1);body(K,t+.006,205,.2,1.7);low(K,t,42,.7,1.2);slab(K,t,240,1.7);K.n({t,w:'lowpass',f:[6400,2100,320],a:.002,h:.08,d:.8,g:1.8,r:.5});tnTear(K,t,'rock',1.1);tnTear(K,t+.02,'fire',1);tnBig(K,t,1);flameUp(K,t,1,1);['d3','a3','d4','f#4'].forEach((n,k)=>I.brass(K,t+.01,hz(midi(n)),.45,.36-k*.04,{r:.45}));debris(K,t+.1,1.7,46,1200,1)},1.5);
// ── 55차 ── 약 올리는 고블린(tz.)과 나를 읽는 보스(bm.)
// 킥킥: 숨이 막히는 「ㅋ」과 짧은 콧소리를 번갈아. tzK(시작, 높이, 몇 번, 간격, 크기)
const tzK=(K,t,f,n,w,g)=>{for(let k=0;k<n;k++){const x=t+k*w+K.r()*.008,u=1-k/n*.45,F=f*(1-.05*k+K.r()*.05);K.n({t:x,f:2500+K.r()*500,q:1.6,a:.0008,d:.016,g:g*1.3*u});kid(K,x+.022,F,2,g*u,0,.9);K.n({t:x+.03,f:F*3.4,q:3,a:.004,d:.03,g:g*.6*u})}},
 tzSlap=(K,t,g,p)=>{K.n({t,f:1500,q:.8,a:.0006,d:.022,g:g*1.9,p});K.n({t,f:520,q:1.3,a:.0008,d:.045,g:g*1.6,p});body(K,t,210,.04,g*.8)};
// 놀리기(1초): 엉덩이를 두 번 두드리고 「메롱」
[0,1,2].forEach(i=>def('tz.tell'+i,1.1,.72,K=>{tzSlap(K,.03,1,-.15);tzSlap(K,.19,1.15,.15);const f=[620,700,560][i];if(i===2)tzSlap(K,.3,.9,0);kid(K,.4,f,4,1,0,1);kid(K,.56,f*1.42,i===1?4:7,1.15,0,1.1);if(i===1)kid(K,.72,f*1.2,5,1,0,1);K.n({t:.58,f:[1500,2600],q:1.5,a:.05,d:.1,g:.5})},.1));
// 달아나기(2.5초): 맨발이 잰걸음으로 멀어지며 킥킥거린다. 넘어지거나 친구에게 닿으면 끊긴다
def('tz.run',2.6,.5,K=>{for(let k=0;k<21;k++){const t=k*.115+K.r()*.008,g=1.15-.7*k/21;tzSlap(K,t,g*.55,k%2?.2:-.2);debris(K,t+.01,.05,2,1900,g*.45)}tzK(K,.2,640,4,.1,.75);tzK(K,1.1,600,4,.1,.5)},.15);
// 친구 셋을 데려옴: 「저놈이야!」 한 번, 셋이 차례로 대답
def('tz.back',1.5,.66,K=>{kid(K,0,560,3,1.1,0,1);kid(K,.14,820,7,1.3,0,1.1);[[.5,430,-.6],[.66,520,.55],[.8,380,0]].forEach(([t,f,p])=>{kid(K,t,f,5,1.1,p,.9);K.n({t,f:900,q:1.4,a:.004,d:.07,g:.7,p});body(K,t+.1,150,.06,.8)})},.25);
// 궁수의 웃음(1초)
[0,1,2].forEach(i=>def('tz.laugh'+i,1.1,.58,K=>{const f=[760,690,830][i];tzK(K,0,f,[5,6,4][i],[.115,.1,.13][i],1);if(i!==1)tzK(K,.68,f*1.1,2,.11,.7)},.12));
// 폴짝(0.24초)
[0,1].forEach(i=>def('tz.hop'+i,.5,.5,K=>{thump(K,0,170,.55,.5);K.n({f:[700,1900+i*200,1100],q:1.1,a:.05,d:.13,g:1.1});tzSlap(K,.24,.8,0);debris(K,.25,.08,4,1700,.6)},.06));
// 등을 맞아 앞으로 넘어짐: 발이 꼬이고, 배로 미끄러지고, 「아이쿠」
[0,1].forEach(i=>def('tz.down'+i,1.1,.8,K=>{thump(K,0,158-i*14,1.1);K.n({f:2300,q:.8,a:.0006,d:.022,g:1.5});kid(K,.05,760+i*60,5,1.2,0,1.1);skid(K,.09,.34,1);body(K,.1,118,.1,1.3);kid(K,.42,540,3,1.5,0,1);kid(K,.53,410,5,1.5,0,.9);debris(K,.12,.4,9,1500,.7)},.12));
// 엉덩방아: 엉덩이가 먼저 철퍼덕, 활이 떨어져 구르고, 작은 끙
[0,1].forEach(i=>def('tz.butt'+i,1.1,.8,K=>{K.n({f:[420,260],q:1,a:.001,d:.11,g:2.1});body(K,0,104+i*10,.13,1.7);low(K,0,64,.16,1);tzSlap(K,.004,1.3,0);debris(K,.03,.2,7,1100,.7);kid(K,.1,880-i*70,4,1.1,0,1.1);[.3,.4,.47].forEach((t,k)=>slab(K,t,430+k*60,.55-.14*k,.35));kid(K,.56,430,7,.75,0,.6)},.12));
// 갚음: 주머니가 터져 금화가 두 배로 쏟아지고 밝은 두 음
def('tz.paid',1.3,.62,K=>{K.n({f:[600,1500],q:1,a:.002,d:.06,g:1.4});body(K,0,160,.06,1);for(let k=0;k<11;k++)coin(K,.03+k*.036+K.r()*.012,2100+K.r()*1100,1.15-.07*k,(k%2?1:-1)*.3);stGlass(K,.1,'d6',.9,.5);stGlass(K,.22,'a6',1,.8)},.25);
const bmGrind=(K,t,d,f0,f1,g)=>{const n=Math.round(d*30);for(let k=0;k<n;k++){const u=k/n,x=t+d*u+K.r()*.01,f=f0+(f1-f0)*u,v=g*(.45+.75*u)*(.7+K.r()*.6);K.n({t:x,f:f*(.9+K.r()*.25),q:2.6,a:.002,d:.03,g:1.7*v});K.n({t:x,f:f*2.9*(.9+K.r()*.3),q:2,a:.001,d:.014,g:.8*v})}};
const bmHeart=(K,t,g)=>{[[0,1],[.17,.72]].forEach(([x,v])=>{body(K,t+x,104,.11,1.5*g*v);K.n({t:t+x,f:270,q:1.3,a:.003,d:.08,g:1.3*g*v})})};
const bmEmber=(K,t,d,n,g)=>{for(let k=0;k<n;k++)K.n({t:t+K.r()*d,f:1500+K.r()*2400,q:2.4,a:.0005,d:.014,g:g*(.3+K.r()*.7),p:K.r()-.5})};
// 읽힘: 어느 보스든 눈이 켜지는 같은 두 음(반음이 부딪힘)이 먼저 나고, 몸의 소리가 1.2초 동안 차오르다 멎는다
const bmEye=(K)=>{K.n({f:[5200,2600],q:2,a:.001,d:.05,g:1.3});stGlass(K,0,'e5',1.7,.9);stGlass(K,.11,'f5',1.9,1.1);stGlass(K,.115,'e5',1,1);K.m({t:.11,f:hz(midi('f4')),k:[1,2.01,3.02],d:.9,g:.16})},
 bmUp=(K,f)=>{for(let k=0;k<9;k++){const u=k/9;K.n({t:.2+u*.86,w:'lowpass',f:f*(1+u),a:.03,d:.08,g:.5+u*1.1})}};
def('bm.read.gol',1.7,.84,K=>{bmEye(K);bmGrind(K,.18,.92,240,620,2.1);bmUp(K,260);body(K,.16,96,.16,1)},.35);
def('bm.read.drake',1.7,.84,K=>{bmEye(K);growl(K,.14,.95,1.05);K.n({t:.16,f:[380,1500],q:.9,a:.75,d:.16,g:1.2});bmUp(K,230);bmEmber(K,.3,.8,9,.8)},.35);
def('bm.read.king',1.8,.84,K=>{bmEye(K);warden(K,.16,.9,300,820,24,.9);I.choir(K,.12,hz(midi('e3')),1,.5,{a:.5});I.choir(K,.12,hz(midi('f3')),1,.4,{a:.6});bmUp(K,210)},.45);
// ── 76차 ── 골렘의 속이기(기획1팀 mindgrade, 디자인3팀 golemfist). 불이 켜지는 낮은 울림이 차오르면 진짜, 꺼지고 돌만 긁히면 거짓
// real: 가슴의 불이 확 켜지고, 울림이 0.9초 뒤의 내려치기까지 차오르다 닿기 직전에 끊긴다
def('bm.real.gol',1.2,.8,K=>{flameUp(K,0,.3,1.1);body(K,0,112,.16,1.6);for(let k=0;k<22;k++){const u=k/22,t=.05+u*.8,g=.5+u*1.5,f=98*(1+.5*u);K.n({t,w:'bandpass',f,q:3,a:.016,d:.05,g:2.2*g});K.n({t,f:f*2,q:4,a:.014,d:.045,g:1.9*g});K.n({t,f:f*4.02,q:5,a:.012,d:.035,g:1.1*g})}K.n({t:.1,f:[420,1500],q:1.2,a:.7,d:.05,g:.8})},.15);
// fake: 불이 푸시시 꺼지고 돌판이 탁 닫힌다. 그 뒤로는 울림 없이 마른 돌만 긁힌다
def('bm.fake.gol',.9,.56,K=>{K.n({f:[3200,700],q:.8,a:.003,d:.24,g:1.5});K.n({f:[1500,350],q:1,a:.003,d:.16,g:1.1});slab(K,.06,420,1.2);iron(K,.06,520,.06,.5);bmGrind(K,.14,.4,420,300,.5)},.1);
// fakeStop: 내려오던 주먹이 땅 바로 위에서 턱 멎고, 잔돌 몇 개가 떨어지고, 고개를 갸웃한다
def('bm.fakeStop.gol',.7,.6,K=>{K.n({f:[500,1300],q:1,a:.02,d:.04,g:1});slab(K,.01,300,1.6);body(K,.01,190,.05,1.2);debris(K,.06,.16,5,1900,.7);creak(K,.06,330,3,.6)},.1);
// 읽고도 놓침: 몸이 무너지고, 부딪히던 음이 풀려 맑게 올라간다. 지금 때리라는 신호
const bmFree=(K,t)=>{[['e5',0],['a5',.09],['e6',.18]].forEach(([n,d])=>stGlass(K,t+d,n,1.7,.9));iron(K,t,1320,.25,.5)};
def('bm.open.gol',2,.9,K=>{thump(K,0,112,1.4,1.4);crack(K,0,1300,.12,1.4,9);debris(K,.05,.7,16,700,1.2);bmFree(K,.16);body(K,.5,84,.16,1);slab(K,.78,240,.9);body(K,1.0,92,.12,.7)},.3);
def('bm.open.drake',2,.9,K=>{thump(K,0,124,1.3,1.3);K.n({f:[1900,700],q:.9,a:.001,d:.1,g:1.5});skid(K,.05,.5,1);bmFree(K,.16);growl(K,.34,.4,.7);body(K,.62,90,.14,1);bmEmber(K,.2,.8,8,.8)},.3);
def('bm.open.king',2,.9,K=>{thump(K,0,118,1.25,1.3);iron(K,0,560,.35,1.6);iron(K,.34,690,.25,1);bmFree(K,.16);cloth(K,.3,.35,1.2);warden(K,.4,.35,280,760,22,.6);iron(K,.72,610,.2,.7)},.35);
// 마지막: 가장 많이 한 버릇을 말할 때. 심장 두 번, 낮은 종, 그리고 눈이 켜지던 음 하나
def('bm.last',3,.8,K=>{bmHeart(K,0,1.2);bmHeart(K,.72,1.3);I.toll(K,1.1,hz(midi('e2')),1.8,1,{r:.6});stGlass(K,1.15,'e5',1.3,1.5);stGlass(K,1.5,'f5',.8,1.3)},.5);
// ── 재앙의 밤, 성벽 골렘 ── 재료는 셋뿐이다: 성벽만 한 돌, 그 사이에 낀 쇠, 가슴에서 뛰는 심장. 낮은 소리에는 늘 200~900Hz의 짝을 두어 작은 스피커에서도 크기가 남는다
// 예고는 갈리는 돌(끊기는 소리)이고 맞는 순간은 한 번의 큰 충돌이라, 귀만으로 언제 구를지 안다
const dmGrind=(K,t,d,f0,f1,g)=>{const n=Math.round(d*30);for(let k=0;k<n;k++){const u=k/n,x=t+d*u+K.r()*.01,f=f0+(f1-f0)*u,v=g*(.45+.75*u)*(.7+K.r()*.6);K.n({t:x,f:f*(.9+K.r()*.25),q:2.6,a:.002,d:.03,g:1.7*v});K.n({t:x,f:f*2.9*(.9+K.r()*.3),q:2,a:.001,d:.014,g:.8*v})}},
 dmHit=(K,t,g,f=92)=>{tick(K,t,1.2*g);body(K,t,f,.3,1.9*g);body(K,t+.004,f*1.9,.18,1.6*g);body(K,t+.01,f*3.3,.1,1.1*g);low(K,t,40,.6,.55*g);crack(K,t+.003,1050,.2,1.5*g,18);K.n({t,w:'lowpass',f:[4200,900,240],a:.001,d:.6,g:1.3*g,r:.5});slab(K,t+.012,310,1.2*g)},
 dmStep=(K,t,g,p=0)=>{body(K,t,88,.17,1.7*g);body(K,t+.004,182,.1,1.5*g);K.n({t,f:420,q:1,a:.001,d:.09,g:1.3*g,p});K.n({t:t+.01,w:'lowpass',f:[1300,260],a:.003,d:.3,g:.8*g,r:.5,p});debris(K,t+.05,.3,6,900,.5*g)},
 dmHeart=(K,t,g)=>{[[0,1],[.17,.72]].forEach(([x,v])=>{body(K,t+x,104,.11,1.5*g*v);K.n({t:t+x,f:270,q:1.3,a:.003,d:.08,g:1.3*g*v})})};
// 종: 9시의 큰 종 세 번. 그 사이로 땅이 먼저 운다
def('dm.bell',5,.8,K=>{[0,1.05,2.1].forEach((t,k)=>{const g=1-k*.12;staffBell(K,t,.55*g,2);I.toll(K,t,174.6,2.1,.5*g,{r:.7});I.toll(K,t+.004,87.3,2.2,.34*g,{r:.6});body(K,t,210,.06,.9*g)});rumble(K,.4,78,2.6,.4)},2.2);
// 걸어오는 3초: 세 걸음, 점점 가깝게. 셋째에 쇠가 운다
def('dm.walk',4,.84,K=>{[.12,1.14,2.16].forEach((t,k)=>{dmStep(K,t,.45+k*.28,k%2?.25:-.25);if(k)dmGrind(K,t-.42,.36,240,330,.28+k*.12)});iron(K,2.19,196,.5,.6);debris(K,2.3,.8,14,800,.5)},1);
// 9시 전의 먼 예고: 벽 너머의 종 한 번과 발걸음 넷
def('dm.far',6,.5,K=>{I.toll(K,0,174.6,2.4,.42,{r:1});K.n({f:700,q:1.2,a:.002,d:.05,g:.6,r:.8});[1.1,2.15,3.2,4.25].forEach((t,k)=>{const g=.75+k*.12;body(K,t,96,.16,1.1*g);K.n({t,f:[330,210],q:1,a:.006,d:.2,g:1.5*g,r:.9,p:k%2?.3:-.3});K.n({t:t+.03,w:'lowpass',f:[620,200],a:.02,d:.45,g:.9*g,r:.9})})},2.4);
// 주먹을 듦: 1.3초 동안 돌이 점점 빠르고 높게 갈려 올라가고, 꼭대기에서 모두 멎는다. 그 빈 곳 뒤에 slam이 온다
def('dm.raise',1.9,.8,K=>{body(K,0,118,.14,1.4);slab(K,0,270,1);dmGrind(K,.03,1.17,210,560,1.15);for(let k=0;k<9;k++){const t=1.2*Math.pow(k/9,.8);iron(K,t+.03,233+k*17,.07,.28+k*.045)}K.n({t:.05,f:[260,820],q:.9,a:1.05,d:.1,g:1});debris(K,.25,.9,16,1100,.5);crack(K,1.2,1500,.04,1,5);body(K,1.2,230,.05,1)},.3);
// 내리침: 땅이 꺼지는 충돌 뒤 0.15초에 벽돌이 한 번 더 무너지고, 박힌 돌이 식으며 튄다
def('dm.slam',3.2,1,K=>{dmHit(K,0,1.25,84);body(K,.15,68,.3,1.1);body(K,.15,150,.16,1);crack(K,.15,800,.25,1,14);rumble(K,.05,70,1.5,1);iron(K,.01,175,.5,.6);debris(K,.12,1.5,32,950,.85)},1.1);
// 많이 맞아 비틀거림: 금이 세 번 번지고 마지막에 쇠가 꺾인다
def('dm.crack',2.4,.94,K=>{[0,.17,.3].forEach((t,k)=>{body(K,t,[165,142,120][k],.13,1.3+k*.15);crack(K,t,1500-k*220,.13,1.4,13);tick(K,t,.8)});iron(K,.31,294,.55,1);iron(K,.315,415,.35,.55);dmGrind(K,.5,.85,400,210,.75);debris(K,.35,1.3,24,1150,.8)},.7);
// 무릎 꿇기: 두 무릎이 차례로 꺼지고, 고요를 가르며 심장이 드러나 세 번 뛴다. 달려들라는 신호라 심장은 밝은 쇠울림과 함께 난다
def('dm.kneel',4.2,1,K=>{dmHit(K,0,.95,100);dmHit(K,.26,1.25,80);rumble(K,.3,66,1,.9);debris(K,.35,.9,24,950,.8);K.n({t:.7,f:[600,2600],q:1,a:.24,d:.1,g:.9});[1,1.72,2.44].forEach((t,k)=>{dmHeart(K,t,1.15-k*.1);if(!k){I.toll(K,t,293.7,1.5,.5,{r:.6});I.toll(K,t+.004,440,1.2,.34,{r:.6});I.toll(K,t+.008,587.3,.9,.2,{r:.6})}})},1.2);
// 팔 쓸기: 팔이 땅을 끌며 물러났다가(예고), 성벽이 지나가는 바람(sweepgo)
def('dm.sweep',1.7,.66,K=>{slab(K,0,230,1);dmGrind(K,.02,1.15,300,190,.9);K.n({f:[300,520],q:.9,a:.9,d:.3,g:.9,p:-.3});iron(K,.05,208,.25,.4)},.3);
def('dm.sweepgo',1.5,.94,K=>{K.n({f:[260,900,320],q:.8,a:.05,d:.4,g:2.1,r:.3});K.n({f:[900,2600,1000],q:.9,a:.05,d:.3,g:1.2});for(let k=0;k<7;k++){const p=-.8+k*.27;body(K,.01+k*.045,130+k*9,.07,1.1,p);slab(K,.01+k*.045,280+k*25,.7,p);}debris(K,.1,.7,18,1000,.8);low(K,0,46,.4,.35)},.5);
// 충격파: 발을 드는 소리(예고)와 디디는 순간(wave). 물결이 밖으로 번지듯 세 번 여려진다
def('dm.step',1.5,.62,K=>{slab(K,0,255,.9);dmGrind(K,.02,.85,230,440,.85);K.n({f:[280,700],q:.9,a:.8,d:.08,g:.9});crack(K,.88,1300,.04,.7,4)},.25);
def('dm.wave',2.2,.96,K=>{dmHit(K,0,1,98);[.16,.32,.48].forEach((t,k)=>{K.n({t,f:[460-k*60,230],q:1,a:.03,d:.16,g:1.5*(1-k*.25),r:.3});body(K,t,150-k*12,.1,.9*(1-k*.25))});debris(K,.1,.9,16,900,.6)},.7);
// 떨어지는 돌: 성벽 위가 바스러지는 예고와, 돌 하나가 닿는 소리 셋
def('dm.rock',2.1,.58,K=>{for(let k=0;k<3;k++){const t=.03+k*.55;crack(K,t,1700-k*150,.1,1.1,8);slab(K,t,420-k*30,.8,(k-1)*.4);debris(K,t+.03,.4,9,1900,.9);K.n({t:t+.05,f:[520,900],q:1,a:.25,d:.12,g:.6})}});
for(let i=0;i<3;i++)def('dm.rockhit'+i,1,.78,K=>{const q=[1,1.12,.9][i];tick(K,0,.8);body(K,0,140*q,.13,1.7);body(K,.003,262*q,.08,1.3);slab(K,.003,360*q,1.1);crack(K,.003,1250*q,.08,1.2,9);debris(K,.05,.4,12,1300,.8)},.25);
// 마당이 바뀜: 목이 없는 돌의 포효. 갈리는 낮은 울림이 부풀고 쇠와 심장이 빨라진다
def('dm.roar',2.6,.94,K=>{warden(K,0,1.55,175,430,23,1.15);warden(K,.02,1.5,262,690,31,.7);body(K,0,105,.25,1.6);crack(K,0,1000,.2,1.1,14);iron(K,.01,147,.9,.9);K.n({f:[420,1100,380],q:.9,a:.35,h:.4,d:.7,g:1.2,r:.6});for(let k=0;k<4;k++)dmHeart(K,.75+k*.36-k*k*.02,.55+k*.08);debris(K,.3,1.2,20,1000,.5)},1);
// 이김: 위에서부터 세 번 무너지고, 먼지 뒤에 종이 밝게 답한다
def('dm.win',6,1,K=>{dmHit(K,0,.85,112);dmHit(K,.42,1,94);dmHit(K,.95,1.3,76);rumble(K,.2,70,2.4,1);debris(K,.1,2.6,60,1000,.9);iron(K,.96,156,.9,.6);[[2.1,174.6,.5],[2.1,261.6,.34],[2.55,349.2,.42],[2.55,440,.34],[3,523.3,.34],[3,698.5,.24]].forEach(([t,f,g])=>I.toll(K,t,f,2,g,{r:.7}));[2.1,2.55,3].forEach(t=>body(K,t,210,.07,.8))},2.2);
// 물러감: 낮은 한숨과 멀어지는 네 걸음
def('dm.leave',5,.74,K=>{warden(K,0,.8,165,390,14,.7);dmGrind(K,.3,.7,300,200,.6);[.95,1.85,2.75,3.65].forEach((t,k)=>{const g=1-k*.22;dmStep(K,t,.85*g,k%2?.3:-.3);K.n({t,w:'lowpass',f:[700,220],a:.02,d:.5,g:.8*g,r:.9})});I.toll(K,1.4,174.6,2.4,.24,{r:1})},1.8);
// 성벽의 팔: 싸움마다 8초에 한 번 나는 내 힘이라 골렘보다 짧고 마르게
def('dm.arm',1.3,.96,K=>{dmHit(K,0,.9,118);iron(K,.004,247,.16,.6);debris(K,.07,.5,12,1200,.6)},.3);
// ── 54차 ── 일반 혼석을 끼운 연계: 두꺼비(cn.tg), 늑대(cn.wf), 슬라임(cn.sl)
// 두꺼비: 혀가 튀어 나가 0.1초에 붙고(tg), 0.34초에 제 곁에 떨어진다(tgp). tgs는 날아가며 끌고 감
[0,1,2].forEach(i=>def('cn.tg'+i,.5,.6,K=>{szBlob(K,0,340-i*25,.8);K.n({f:[1500+i*120,3000],q:1.3,a:.06,d:.03,g:1.2});const t=.1;K.n({t,f:2900-i*250,q:.7,a:.0008,d:.026,g:2});crack(K,t,1500,.03,1.2,4);body(K,t,178+i*12,.05,1.5);wet(K,t+.005,.9)},.1));
[0,1].forEach(i=>def('cn.tgp'+i,.6,.62,K=>{K.n({f:[1700,700],q:1.1,a:.07,d:.06,g:1.1});for(let k=0;k<5;k++)K.n({t:.01+k*.022,f:620+k*90,q:4,a:.002,d:.014,g:.9});const t=.14;body(K,t,142-i*12,.1,1.8);K.n({t,f:520,q:.9,a:.001,d:.07,g:1.5});wet(K,t+.01,.8);debris(K,t+.02,.14,4,1000,.5)},.12));
def('cn.tgs',.9,.62,K=>{K.n({f:2700,q:.7,a:.0008,d:.03,g:2});body(K,0,165,.07,1.6);wet(K,.005,1.1);skid(K,.05,.36,1);for(let k=0;k<5;k++)K.n({t:.06+k*.05,f:700+K.r()*400,q:4,a:.002,d:.02,g:.8})},.15);
// 늑대: 땅을 박차고(wfl) 물고(wfb). wfc는 둘레를 돌던 화살 하나가 달려 나감
[0,1,2].forEach(i=>def('cn.wfl'+i,.5,.5,K=>{s10Paw(K,0,-.2,1);s10Paw(K,.035,.2,1.1);K.n({t:.03,f:[700,1700-i*120,900],q:1,a:.05,d:.14,g:1.3});snarl(K,.05,.14,.8,350+i*35)},.1));
[0,1,2].forEach(i=>def('cn.wfb'+i,.5,.66,K=>{biteDown(K,0,1.1);body(K,0,172-i*14,.07,1.3);K.n({t:.004,f:[2400-i*200,900],q:1,a:.001,d:.05,g:1.3});if(i===1)snarl(K,.05,.1,.6,340)},.1));
// 슬라임: 화살이 말캉하게 둘이 된다
[0,1].forEach(i=>def('cn.sl'+i,.5,.5,K=>{wet(K,0,.9);szBlob(K,.02,300+i*40,.9,-.4);szBlob(K,.065,360+i*40,.9,.4);body(K,0,190,.045,1)},.1));
// ── 54차 ── 들판의 재앙. 성벽 골렘의 소리(dm)를 이어 쓴다
// 나타남: 숨이 멎고, 먼 땅이 한 번 크게 울리고, 골렘이 운다. 세 번의 종은 풀리지 않는 음에서 멈춘다
def('cal.come',6,.86,K=>{K.n({f:[260,1100],q:.8,a:.36,d:.04,g:1.2});const t=.42;dmHit(K,t,1.1,84);rumble(K,t,70,2.2,1);debris(K,t+.1,1,18,900,.5);lgHorn(K,t+.02,[['d3',1],['a3',1],['d4',.8]],1.5,.2);warden(K,t+.5,1.3,180,440,20,.8);
  [[1.75,'d4',.55],[2.2,'a4',.5],[2.65,'bb4',.62]].forEach(([x,n,g],k)=>{I.toll(K,x,hz(midi(n)),k>1?2.6:1.6,g,{r:.8});body(K,x,190,.06,.8);if(k>1)lgHorn(K,x,[['d4',1],['bb4',.5]],1.5,.09)});[1.75,2.65,3.55].forEach((x,k)=>dmStep(K,x,.75-k*.14,k%2?.3:-.3))},2);
// 쓰러짐: 세 번에 나누어 무너지고(down), 잠깐 고요했다가 마을의 가락이 사람들의 합창으로 돌아온다(song, 마지막 화음은 시작하고 1.2초). 아무것도 안 나와도 이긴 것이 들려야 한다
def('cal.down',3.6,1,K=>{crack(K,0,1300,.16,1.5,12);body(K,0,150,.12,1.2);dmGrind(K,.06,.34,300,200,.8);dmHit(K,.42,.72,112);dmHit(K,.74,.8,100);dmHit(K,.95,1.5,76);slab(K,1.36,250,1.5);body(K,1.36,135,.16,1.7);crack(K,1.36,1250,.1,1.3,9);body(K,1.56,160,.08,.8);rumble(K,.5,70,1.4,.8);debris(K,.42,1.7,44,1000,.8);iron(K,.96,156,.9,.6)},1.2);
def('cal.song',6,1,K=>{K.n({t:0,f:[700,3200],q:1,a:.1,d:.04,g:.9});
  [[.1,'c4','f4',.5],[.45,'f4','a4',.55],[.8,'a4','c5',.6]].forEach(([t,a,b,g])=>{I.toll(K,t,hz(midi(a)),1.3,g*1.25,{r:.6});I.toll(K,t,hz(midi(b)),1.3,g*1.1,{r:.6});body(K,t,205,.08,1.2);I.brass(K,t,hz(midi(a)),.3,.3,{r:.4})});
  const t=1.2;tick(K,t,.9);thump(K,t,98,1.8,1.6);body(K,t,196,.12,1.3);crack(K,t,2600,.1,1,14);staffBell(K,t,.6,1.8);I.toll(K,t,hz(midi('f5')),2.6,.5,{r:.7});lgHorn(K,t+.01,[['f3',1],['c4',1],['f4',1],['a4',.9],['c5',.7]],2.2,.22);for(const[n,g]of[['f3',.3],['c4',.24],['f4',.28],['a4',.22]])I.brass(K,t,hz(midi(n)),1.5,g,{r:.5});
  [.5,1].forEach((x,k)=>{thump(K,t+x,98,.8,1);I.toll(K,t+x,hz(midi(k?'a5':'c5')),1.6,.26,{r:.8})});grEmber(K,t,1.6,26,.8)},1.9);
// 스킬이 나올 때의 앞: 돌 더미 속에서 무엇이 두 번, 더 빨리 한 번 뛴다. 1.3초 뒤에 혼을 얻는 장면이 이어받는다
def('cal.beat',2.4,1,K=>{slab(K,0,250,1);debris(K,.02,.3,8,1100,.7);dmHeart(K,.06,1);dmHeart(K,.58,1.35);dmHeart(K,.96,1.6);K.n({t:.6,f:[300,2400],q:.9,a:.66,d:.03,g:1.5});for(let k=0;k<9;k++)crack(K,.66+k*.07,1400+k*90,.03,.35+k*.09,3)},.5);
// 재앙의 불씨: 이길 때마다 두 개. 타닥이며 손에 들어온다
[0,1].forEach(j=>def('cal.coal'+j,1.2,.56,K=>{K.n({f:[500,1900],q:1,a:.07,d:.05,g:1.3});body(K,.1,172+j*22,.07,1.4);woody(K,.1,.03,520,.8);grEmber(K,.1,.35,16,1.3);K.n({t:.1,f:[1500,500],q:.8,a:.002,d:.14,g:1.2});cnGlass(K,.11,j?'a5':'f5',.6,.5)},.5));
// 열두 번 가운데 몇 번째인가. 돌에 금을 하나 새긴다. 뒤로 갈수록 높고 안이 빛난다
for(let j=0;j<11;j++)def('cal.mark'+j,.9,.42,K=>{slab(K,0,330+j*26,1);crack(K,.01,1500+j*120,.04,1.1,6);tick(K,.01,.6);if(j>5)cnGlass(K,.05,['c5','d5','f5','g5','a5'][j-6],.25+(j-5)*.1,.45);if(j>9)dmHeart(K,.3,.8)},.3);
// 혼을 얻는 장면이 없는 판에서 스킬이 나옴: 무너진 돌 더미 속에서 무엇이 뛴다. 두 번, 더 빨리 두 번. 1.5초에 돌이 갈라지며 빛이 선다
def('cal.drop',4.4,1,K=>{slab(K,0,250,1);debris(K,.02,.3,8,1100,.7);dmHeart(K,.2,1);dmHeart(K,.78,1.35);dmHeart(K,1.14,1.6);K.n({t:.8,f:[300,2400],q:.9,a:.66,d:.03,g:1.5});for(let k=0;k<9;k++)crack(K,.85+k*.07,1400+k*90,.03,.35+k*.09,3);
  const t=1.5;tick(K,t,1.4);thump(K,t,92,2,1.8);body(K,t,205,.12,1.6);low(K,t,46,.4,.7);crack(K,t,1900,.14,1.8,18);debris(K,t+.03,.7,20,1500,.8);K.n({t,f:[4600,700],q:.7,a:.0008,d:.2,g:1.5});
  ['a4','e5','a5','e6'].forEach((n,k)=>stGlass(K,t+.02+k*.1,n,1.1+k*.12,k>2?2:1));lgHorn(K,t+.02,[['a3',1],['e4',1],['a4',.9]],1.7,.17);K.n({t:t+.1,w:'highpass',f:3800,a:.15,d:1,g:.3})},1.5);
// 곁의 친구에게 나옴
def('cal.friend',2.2,.36,K=>{crack(K,0,1900,.06,1,7);body(K,0,190,.06,1);['a4','e5','a5'].forEach((n,k)=>stGlass(K,.05+k*.09,n,.9,k>1?1.1:.5));lgHorn(K,.06,[['a4',1]],.9,.05)},1.3);
// ── 63차 ── 요정의 떨어지는 별. 마스터 「운석에 충돌할 때 꽝 하는 느낌이 없어」
// 떨어질 때와 부딪힐 때를 나눈다. 부딪힘은 그림이 그려지는 순간에 따로 부르므로 화면이 멈칫해도 어긋나지 않는다
def('sk.fairy.2',.8,.42,K=>{starBit(K,0,'e6',.8,.16);starBit(K,.05,'b6',.6,.16);K.n({f:[600,2200],q:1.1,a:.09,d:.12,g:.9})},.3);
// 내려오는 별: 높은 데서 낮게 내리꽂히며 점점 커진다. 닿기 0.12초 앞에서 끊긴다
[['st.fall',.8],['st.fallS',.5]].forEach(([n,T])=>def(n,T,.62,K=>{const a=T-.04;K.n({f:[3200,1500,520],q:1.2,a,d:.03,g:1.7});K.n({w:'lowpass',f:[260,1100],a,d:.03,g:1.9});K.o({f:[1500,310],w:'sawtooth',a,d:.03,g:.13,lp:[2600,900]});for(let k=0;k<T*24;k++){const u=k/(T*24);K.n({t:u*a+K.r()*.01,f:900+K.r()*1500,q:2.4,a:.0008,d:.014,g:1.1*u})}rumble(K,T*.35,95,T*.55,.7)}));
// 부딪힘: 터지는 순간은 하나로 모으고(종소리 없이 땅과 돌), 0.1초 뒤부터 돌이 구르고 땅이 운다. 별가루는 0.3초 뒤
def('st.hit',4,1,K=>{tick(K,0,.35);body(K,0,72,.5,2.4);body(K,.003,146,.46,3.8);body(K,.006,280,.36,3.4);body(K,.01,460,.18,2);low(K,0,46,.9,4.5);K.o({f:[210,92,70],a:.001,d:.32,g:1.5,dr:2});K.n({w:'lowpass',f:[1900,900,200],a:.001,h:.17,d:.8,g:2.6,r:.45});K.n({f:[620,300],q:.7,a:.001,h:.12,d:.4,g:2.2});slab(K,.002,190,.8);slab(K,.028,260,1);crack(K,.002,800,.26,.8,20);rumble(K,.1,64,1.9,1.6);debris(K,.12,1.6,46,820,1.1);['e6','b5','e7','g#6'].forEach((n,k)=>starBit(K,.32+k*.085,n,.34-k*.04,.3))},1.5);
[0,1].forEach(i=>def('st.mid'+i,1.9,.86,K=>{const q=1+i*.08;tick(K,0,.5);body(K,0,86*q,.26,2.1);body(K,.004,172*q,.18,1.8);body(K,.009,330*q,.09,1.2);low(K,0,50,.45,2.8);K.n({w:'lowpass',f:[2400,900,220],a:.001,h:.04,d:.42,g:1.8,r:.35});slab(K,.002,230*q,1.5);crack(K,.002,950,.16,.9,12);rumble(K,.07,76,.7,.9);debris(K,.07,.7,18,1000,.9);starBit(K,.22,['b5','e6'][i],.3,.25)},.7));
// ── 64차 ── 1층 들판: 혼석을 스킬에 끼우는 창, 독두꺼비의 독, 어미 두꺼비의 거품
// 새 혼석의 창이 저절로 열릴 때: 천이 걷히고 돌이 상에 놓인다
def('sgf.open',1.5,.5,K=>{K.n({f:[500,1700],q:1,a:.12,d:.1,g:1});body(K,.2,190,.08,1.3);K.n({t:.2,f:1700,q:1.3,a:.0006,d:.025,g:1.3});['b5','e6'].forEach((n,k)=>stGlass(K,.24+k*.13,n,.8,.7))},.6);
def('sgf.pick',.35,.34,K=>{K.n({f:1600,q:1.6,a:.0006,d:.02,g:1.3});body(K,0,260,.035,1);stGlass(K,.008,'e6',.35,.14)},.2);
// 끼움: 돌이 홈에 물리는 소리는 넷이 같고, 뒤따르는 짐승의 소리가 다르다
const sgSeat=K=>{K.n({f:[900,2400],q:1.3,a:.07,d:.02,g:.9});body(K,.09,170,.08,1.8);K.n({t:.09,f:1500,q:1.2,a:.0006,d:.03,g:1.7});iron(K,.1,520,.14,.5);K.n({t:.17,f:2300,q:2,a:.0006,d:.014,g:1.2})};
def('sgf.set0',1.2,.56,K=>{sgSeat(K);szBlob(K,.24,300,.9,-.25);szBlob(K,.36,380,.9,.25);wet(K,.5,.8);stGlass(K,.2,'e6',.7,.5)},.45);
def('sgf.set1',1.5,.58,K=>{sgSeat(K);growl(K,.24,.6,1);snarl(K,.72,.26,1.1,300);stGlass(K,.2,'a5',.7,.5)},.45);
def('sgf.set2',1.4,.56,K=>{sgSeat(K);for(let k=0;k<4;k++)glug(K,.24+k*.11,220+k*45,.9,k%2?.25:-.25);K.n({t:.5,f:[3200,1500],q:1,a:.05,h:.15,d:.35,g:.8});stGlass(K,.2,'f#5',.7,.5)},.45);
def('sgf.set3',1.8,.62,K=>{sgSeat(K);for(let k=0;k<12;k++){const e=Math.sin(Math.PI*(k+1)/13);K.n({t:.24+k*.048,f:150+60*e,q:3,a:.004,d:.036,g:2.3*e});K.n({t:.24+k*.048,f:430+120*e,q:4,a:.003,d:.028,g:1.5*e})}glug(K,.92,250,1);stGlass(K,.2,'e5',.7,.7)},.5);
def('sgf.out',.7,.42,K=>{K.n({f:2300,q:2,a:.0006,d:.014,g:1.2});iron(K,.01,430,.1,.45);K.n({t:.03,f:[2200,700],q:1.2,a:.03,d:.1,g:1.1});body(K,.14,150,.07,1.1)},.25);
// 독: 묻음, 웅덩이, 기어가는 큰 웅덩이, 쓰러진 적에게서 번짐
[0,1].forEach(i=>def('sgf.ven'+i,.6,.42,K=>{wet(K,0,1);K.n({t:.03,f:[3400,1700],q:1,a:.01,h:.08,d:.22,g:1});glug(K,.1,[230,280][i],.5)},.12));
def('sgf.pud',1.5,.46,K=>{wet(K,0,1.3);body(K,0,125,.09,1.3);K.n({t:.04,f:[2600,1300],q:.8,a:.03,h:.3,d:.7,g:.9});for(let k=0;k<7;k++)glug(K,.16+k*.14+K.r()*.06,190+K.r()*150,.6*(1-k*.09),K.r()-.5)},.2);
def('sgf.crawl',1.6,.5,K=>{body(K,0,100,.14,1.6);wet(K,0,1.3);K.n({w:'lowpass',f:[420,800,300],a:.15,h:.4,d:.6,g:1.2});for(let k=0;k<6;k++){wet(K,.2+k*.19,.45,k%2?.3:-.3);glug(K,.26+k*.19,150+K.r()*60,.7,k%2?.3:-.3)}},.25);
def('sgf.spread',1.1,.56,K=>{thump(K,0,120,1);wet(K,0,1.5);K.n({f:[3600,1400],q:.8,a:.002,h:.08,d:.45,g:1.5});for(let k=0;k<9;k++)K.n({t:.06+K.r()*.4,f:800+K.r()*1400,q:4,a:.002,d:.022,g:1,p:K.r()*1.4-.7})},.25);
// 거품: 붙음, 맞을 때마다 부풀며 가죽이 팽팽해짐(여덟 단계로 높아진다), 터짐 작게·크게
def('sgf.bub',.7,.46,K=>{wet(K,0,.9);glug(K,.05,210,1,-.15);glug(K,.16,260,.8,.15)},.15);
for(let i=0;i<8;i++)def('sgf.gr'+i,.3,.36+i*.022,K=>{const f=200*Math.pow(1.115,i);body(K,0,f,.05,1.4);K.n({t:.012,f:[f*2.2,f*3.1],q:2.2,a:.018,d:.05,g:1.1});K.n({t:.02,f:900+i*190,q:5,a:.01,d:.035+i*.004,g:.4+i*.12})},.08);
def('sgf.bp0',.7,.5,K=>{K.n({f:[1900,600],q:.9,a:.0006,d:.06,g:2});thump(K,0,140,.8);wet(K,.01,1);for(let k=0;k<4;k++)K.n({t:.08+K.r()*.2,f:900+K.r()*900,q:4,a:.002,d:.02,g:.8,p:K.r()-.5})},.15);
def('sgf.bp1',1.6,.86,K=>{tick(K,0,.4);K.n({f:[2600,700],q:.8,a:.0006,d:.07,g:2.6});body(K,0,92,.24,2.3);body(K,.004,184,.16,1.8);low(K,0,48,.4,2.6);K.n({w:'lowpass',f:[2200,700,200],a:.001,h:.03,d:.36,g:1.7});wet(K,.02,1.9);for(let k=0;k<14;k++)K.n({t:.12+K.r()*.6,f:700+K.r()*1400,q:4,a:.002,d:.024,g:1.1*(1-k/20),p:K.r()*1.6-.8})},.4);
// ── 65차 ── 스킬이 「맞는 순간」의 소리. 마스터 「스킬들이 터지는 임팩트가 부족하다, 모든 캐릭터에 적용」
// 여섯 종족이 같은 뼈대를 쓴다: 한 점에 모인 타격(0~8ms) → 낮은 충격 → 0.09초 비우고 → 종족마다 다른 부스러기
// L 첫 타격·여럿을 때림, M 이어지는 묵직한 타격, S 잔타
const imCore=(K,q,g)=>{tick(K,0,.5*g);body(K,0,76*q,.3,2.3*g);body(K,.003,150*q,.24,3*g);body(K,.006,290*q,.15,2.6*g);low(K,0,47*q,.5,3.4*g);K.o({f:[190*q,86,64],a:.001,d:.24,g:1.2*g,dr:2});K.n({w:'lowpass',f:[2100,900,220],a:.001,h:.05,d:.42,g:2*g,r:.3})};
const imMid=(K,q,g)=>{tick(K,0,.45*g);body(K,0,104*q,.13,2*g);body(K,.004,215*q,.09,2*g);low(K,0,56,.2,2*g);K.n({w:'lowpass',f:[2300,700],a:.001,h:.015,d:.14,g:1.5*g})};
const imSm=(K,q,g)=>{tick(K,0,.4*g);body(K,0,175*q,.06,1.9*g);low(K,0,70,.07,.9*g);K.n({f:[1900,800],q:.9,a:.0008,d:.035,g:1.2*g})};
const IMX={ // c 닿을 때의 결, t 뒤에 남는 것
  barb:{q:.94,c:(K,g)=>{slab(K,.002,200,1.3*g);crack(K,.002,900,.16,1*g,12)},t:(K,t)=>{rumble(K,t,66,1,1.1);debris(K,t+.02,1,26,780,1.1)}},
  elf:{q:1.04,c:(K,g)=>{woody(K,.001,.09,330,1.5*g);crack(K,.002,1500,.09,1.1*g,10);K.n({f:[4200,1200],q:.8,a:.0006,d:.06,g:1.5*g})},t:(K,t)=>{K.n({t,f:[500,1500,420],q:.8,a:.06,h:.1,d:.5,g:1});for(let k=0;k<14;k++)woody(K,t+.02+K.r()*.55,.03,500+K.r()*700,.5*(1-k/18))}},
  fairy:{q:1,c:(K,g)=>{crack(K,.002,2400,.1,1*g,12);K.n({w:'highpass',f:[5200,2600],a:.0006,d:.07,g:.9*g})},t:(K,t)=>{rumble(K,t,72,.6,.8);['e6','b5','g#6','e7'].forEach((n,k)=>starBit(K,t+.05+k*.07,n,.34-k*.05,.3))}},
  dwarf:{q:.9,c:(K,g)=>{iron(K,.001,310,.2,1.1*g);iron(K,.002,196,.26,.9*g);slab(K,.003,240,.9*g)},t:(K,t)=>{rumble(K,t,62,.8,1);debris(K,t,.9,18,1900,.8);K.n({t,w:'lowpass',f:[1300,300],a:.05,d:.6,g:1})}},
  wolf:{q:1.02,c:(K,g)=>{tnTear(K,.001,'beast',.9*g);crack(K,.003,1100,.07,1.4*g,7)},t:(K,t)=>{growl(K,t+.02,.42,.7);debris(K,t,.45,10,620,.8)}},
  gunner:{q:1.06,c:(K,g)=>{K.n({w:'highpass',f:1800,a:.0004,d:.03,g:1.7*g});K.n({f:[3300,900],q:.7,a:.0005,d:.09,g:2*g});crack(K,.001,1900,.05,1.1*g,6)},t:(K,t)=>{K.n({t,f:[1400,500],q:.7,a:.03,d:.5,g:1.1,r:.5});[.14,.2,.29].forEach((x,k)=>iron(K,t+x,2100+k*260,.05,.34-k*.08))}}};
for(const[r,X]of Object.entries(IMX)){const H=(K,g)=>X.c({...K,r:K.r},g);
  def('im.'+r+'.L',1.9,1,K=>{imCore(K,X.q,1);H(K,1);X.t({...K,n:o=>K.n({...o,g:(o.g||1)*.9}),o:o=>K.o({...o,g:(o.g||1)*.9})},.1)},.7);
  [0,1].forEach(i=>def('im.'+r+'.M'+i,.8,.84,K=>{imMid(K,X.q*(1+i*.09),1);H(K,.7)},.4));
  [0,1,2].forEach(i=>def('im.'+r+'.S'+i,.3,.6,K=>{imSm(K,X.q*(1+(i-1)*.1),1);H(K,.28)},.15))}
// ── 67차 ── 직업다움(검토팀 review/직업다움.md): 눈을 감고도 누구인지 알 수 있게, 있던 소리 위에 그 직업의 것을 얹는다
const jfAdd=(l,len,f)=>l.split(' ').forEach((n,i)=>{const q=S[n];if(!q||q.jf)return;const a=q.fn;q.jf=1;q.fn=K=>{a(K);f(K,i)};q.len=Math.max(q.len,len)});
// 요정: 꽃이 톡톡 벌어지고 맑은 종이 셋 내려앉는다(꽃은 맞은 뒤 0.1초)
const jfBloom=(K,t,g,n=5)=>{for(let k=0;k<n;k++){const x=t+k*.055+K.r()*.012;K.n({t:x,f:[520+k*70,1500+k*120],q:1.5,a:.014,d:.03,g:1.5*g,p:K.r()*1.2-.6});K.n({t:x+.022,f:1900+k*160,q:2.4,a:.0006,d:.014,g:1.2*g})}};
const jfBell=(K,t,L,g)=>L.forEach((n,k)=>stGlass(K,t+k*.1,n,g*(1-k*.12),1));
jfAdd('st.hit',4,K=>{jfBloom(K,.1,1.3,7);jfBell(K,.34,['b5','g#5','e6'],1);jfBell(K,.62,['e7'],.5)});
jfAdd('st.mid0 st.mid1',1.9,(K,i)=>{jfBloom(K,.08,.9,4);jfBell(K,.2,i?['g#5','b5']:['b5','e6'],.7)});
jfAdd('sk.fairy.0 s10.blinkpop s10.linkpop im.fairy.L',2,K=>{jfBloom(K,.1,.8,4);jfBell(K,.18,['e6','b5'],.6)});
// 바람 궁수: 큰 새의 날갯짓(낮게 부푸는 바람 덩어리)과 휘파람 바람
const jfWing=(K,t,g,p=0)=>{K.n({t,w:'lowpass',f:[180,620,240],a:.05,h:.02,d:.1,g:2.6*g,p});K.n({t:t+.03,f:[260,900,380],q:.9,a:.035,d:.1,g:2*g,p});K.n({t:t+.06,f:2100,q:.8,a:.01,d:.05,g:.6*g,p})};
const jfWhis=(K,t,d,g,a=1750,b=2600)=>{K.n({t,f:[a,b,a*1.12],q:16,a:d*.35,h:d*.2,d:d*.45,g:3.4*g,r:.4});K.n({t:t+.02,f:[a*1.5,b*1.5,a*1.7],q:14,a:d*.4,d:d*.45,g:1.2*g,r:.4})};
jfAdd('j.wind1.c jx.wind3.c',1.6,K=>{[0,.17,.34].forEach((t,k)=>jfWing(K,t,.9+k*.1,k%2?.4:-.4));jfWhis(K,.1,.7,.7)});
jfAdd('j.wind1.e jx.wind2.e',1.7,K=>{jfWing(K,.13,.5);jfWing(K,.34,.36,.4);jfWhis(K,.16,.8,.26,2100,2900)});
jfAdd('jx.wind2.c',2.8,K=>{for(let k=0;k<7;k++)jfWing(K,.05+k*.36,.8,k%2?.5:-.5);jfWhis(K,.2,1.1,.7);jfWhis(K,1.35,1.1,.8,2000,3000)});
// 광전사: 두 번씩 뛰는 큰 심장과 짐승 같은 포효
const jfHeart=(K,t,g)=>[[0,1],[.17,.72]].forEach(([x,v])=>{body(K,t+x,62,.16,2.6*g*v);body(K,t+x+.004,128,.1,2*g*v);low(K,t+x,48,.16,1.6*g*v);K.n({t:t+x,f:300,q:1.2,a:.003,d:.06,g:1.3*g*v})});
const jfRoar=(K,t,d,g)=>{warden(K,t,d,430,980,36,2.2*g);warden(K,t+.03,d*.9,610,1320,48,1.4*g);growl(K,t,d,1.7*g);K.n({t,f:[500,1250,520],q:.7,a:d*.2,h:d*.3,d:d*.5,g:1.3*g,r:.5})};
jfAdd('j.berserk1.c',.9,K=>{jfHeart(K,.02,1);jfHeart(K,.4,1.2)});
jfAdd('j.berserk1.e',2,K=>{jfRoar(K,.08,1,.42);jfHeart(K,1.1,.24);jfHeart(K,1.55,.18)});
jfAdd('jx.berserk2.c',1.4,K=>{jfHeart(K,.5,.3);jfHeart(K,.95,.22)});
jfAdd('jx.berserk3.e',2.8,K=>{jfRoar(K,.1,1.3,.45);jfHeart(K,1.5,.24);jfHeart(K,2,.18)});
// ── 61차 ── 3타에 뛰어들기, 대장간과 상점 창의 결과, 전직 알림
// 3타에 뛰어들기: 가는 데 0.1초쯤이라 땅을 차는 발 하나와 몸이 가르는 바람이 전부다. 부딪히는 소리는 바로 뒤의 3타가 맡는다. 종족마다 발이 다르다
const lpWind=(K,f,g,a=.085)=>{K.n({f:[f*.5,f*1.7,f],q:1,a,d:.07,g});K.n({w:'lowpass',f:[300,620],a:a*.9,d:.05,g:g*.5})};
[0,1].forEach(i=>{const u=1+i*.09;
  def('lp.barb'+i,.34,.42,K=>{thump(K,0,118*u,.8,.7);K.n({t:.004,f:640*u,q:1.1,a:.001,d:.05,g:1.3});lpWind(K,820*u,1.5);K.n({t:.05,w:'highpass',f:[2400,4600],a:.05,d:.04,g:.28})},.05);
  def('lp.dwarf'+i,.36,.44,K=>{thump(K,0,98*u,1,.8);iron(K,.004,620*u,.09,.5);iron(K,.05,840*u,.06,.3);lpWind(K,560*u,1.4)},.06);
  def('lp.wolf'+i,.3,.4,K=>{for(let k=0;k<3;k++)K.n({t:k*.011,f:[1900*u,900],q:2.2,a:.001,d:.03,g:1.1-k*.2});body(K,0,150*u,.05,.8);K.n({f:[230,420,300],q:3,a:.05,d:.07,g:1.5});lpWind(K,1150*u,1.3,.07)},.04)});
// 반 걸음 파고들기: 세 번 칠 때마다 나므로 아주 작게
[0,1].forEach(i=>def('lp.step'+i,.16,.2,K=>{body(K,0,[140,158][i],.045,1);K.n({f:[500,1300+i*150],q:1,a:.03,d:.04,g:.8})}));
// 창의 작은 소리: 가죽 장갑 낀 손으로 모루 위의 것을 고르는 느낌
def('tap',.1,.36,K=>{K.n({f:1300,q:1.6,a:.0006,d:.018,g:.9});body(K,0,260,.02,.5)});
def('wn.tab',.2,.3,K=>{K.n({f:[900,1900],q:1.1,a:.03,d:.05,g:.8});iron(K,.035,1180,.06,.35)},.05);
def('wn.pick',.22,.32,K=>{body(K,0,230,.04,1);iron(K,.004,980,.08,.5)},.05);
// 제작: 모루에 두 번 치고, 물에 담가 식힌 뒤, 등급이 높을수록 맑고 길게 운다(0 고급 이하, 1 희귀, 2 영웅, 3 전설)
const wnRing=(K,t,i,g)=>{const n=[['d5','a5'],['d5','a5','d6'],['d5','a5','d6','f#6'],['d5','a5','d6','f#6','a6']][i];n.forEach((q,k)=>{stGlass(K,t+k*.05,q,g*(1-k*.08),.5+i*.22)});iron(K,t,587,.35+i*.15,g*.9)};
[0,1,2,3].forEach(i=>{def('wn.make'+i,1.9+i*.3,.66+i*.05,K=>{rfAnvil(K,0,210,.9,.11);rfSpark(K,.01,.14,6,.7);rfAnvil(K,.2,196,1.2,.15);rfSpark(K,.21,.2,10,.9);K.n({t:.36,w:'highpass',f:[3000,5600],a:.02,d:.24,g:.42});K.n({t:.36,f:[700,1500,600],q:.9,a:.03,d:.2,g:.9});wnRing(K,.5,i,.8);if(i>1)flameUp(K,.48,.5,.7);if(i>2)['d3','a3','d4'].forEach((n,k)=>I.brass(K,.5,hz(midi(n)),.5,.3-k*.04,{r:.4}))},.7+i*.25);
// 합성: 화면이 0.6초 기다리므로 앞은 셋이 한데 녹는 소리(wn.fuse), 뒤는 나온 등급(wn.got)
  def('wn.got'+i,1.6+i*.35,.7+i*.05,K=>{rfAnvil(K,0,190,1.3,.16);thump(K,0,112,.7,1);rfSpark(K,.01,.24,12+i*4,1);wnRing(K,.05,i,.9);if(i>1)flameUp(K,.02,.5,.8);if(i>2){['d3','a3','d4','f#4'].forEach((n,k)=>I.brass(K,.05,hz(midi(n)),.7,.32-k*.04,{r:.45}));low(K,0,52,.5,.8)}},.8+i*.3)});
def('wn.fuse',.7,.55,K=>{[0,.13,.24].forEach((t,k)=>{iron(K,t,700+k*130,.1,.6);body(K,t,170+k*30,.05,.9)});K.n({t:.1,f:[420,2100],q:1,a:.42,d:.05,g:1.3});K.n({t:.1,w:'lowpass',f:[300,1200],a:.42,d:.05,g:1.2});for(let k=0;k<12;k++)K.n({t:.15+k*.036,f:2200+K.r()*1400,q:3,a:.0006,d:.01,g:.25+k*.05})});
// 승급: 전설 하나를 녹여 다른 하나를 깨운다. 꺼지듯 모였다가 0.55초에 깨어난다
def('wn.up',4.2,.95,K=>{K.n({f:[300,3200],q:.9,a:.5,d:.04,g:1.1});K.n({w:'lowpass',f:[200,900],a:.5,d:.04,g:1.2});body(K,.1,88,.06,1.1);body(K,.32,92,.06,1.3);const t=.55;tick(K,t,.6);rfAnvil(K,t,176,.9,.3);body(K,t,104,.34,1.5);low(K,t,46,1,1.5);rfSpark(K,t,.5,28,1.1);flameUp(K,t,1,1);['d3','a3','d4','f#4','a4'].forEach((n,k)=>I.brass(K,t+.02,hz(midi(n)),1.1,.62-k*.05,{r:.5}));['d5','f#5','a5','d6'].forEach((n,k)=>{I.choir(K,t+.1,hz(midi(n))/2,1.8,.22,{a:.08});stGlass(K,t+.12+k*.09,n,.7,1)})},2.4);
// 재련: 정으로 세 번 새기고 마지막 음이 새 능력 가운데 가장 좋은 등급을 말한다(0 일반, 1 매직, 2 유니크, 3 레전더리)
[0,1,2,3].forEach(i=>def('wn.roll'+i,[.7,1,1.5,3][i],[.5,.54,.62,.82][i],K=>{[0,.075,.15].forEach((t,k)=>{K.n({t,f:2600+k*300,q:3,a:.0005,d:.012,g:1.2});iron(K,t,900+k*120,.05,.6);body(K,t,240,.025,.7)});const t=.26;if(!i){body(K,t,196,.06,1.1);iron(K,t,523,.12,.5);return}
  const n=[,['a5','d6'],['a5','d6','f#6'],['a5','d6','f#6','a6','d7']][i];n.forEach((q,k)=>stGlass(K,t+k*.06,q,.75,.35+i*.2));iron(K,t,880,.2,.5);if(i>1)rfSpark(K,t,.3,12,.9);if(i>2){thump(K,t,108,.9,1.1);flameUp(K,t,.7,.9);['d3','a3','d4','f#4'].forEach((q,k)=>I.brass(K,t+.02,hz(midi(q)),.6,.34-k*.04,{r:.45}));[294,440,740].forEach(f=>I.choir(K,t+.1,f,1.2,.13,{a:.06}))}},.3+i*.5));
def('wn.take',.7,.52,K=>{rfAnvil(K,0,230,.8,.1);stGlass(K,.07,'d6',.7,.35);stGlass(K,.14,'a6',.55,.4)},.35);
def('wn.lock',.32,.42,K=>{K.n({f:1700,q:3,a:.0006,d:.014,g:1.1});iron(K,.07,720,.07,.9);body(K,.07,210,.04,1.3)},.06);
def('wn.free',.32,.38,K=>{iron(K,0,760,.05,.7);body(K,0,230,.03,1);K.n({t:.05,f:[900,2100],q:1.3,a:.03,d:.05,g:.8})},.06);
// 「한 번 더 누르면」: 아직 안 했다는 물음. 끝을 올리고 여운을 막는다
def('wn.ask',.5,.42,K=>{body(K,0,200,.05,1);stGlass(K,.01,'e5',.7,.16);stGlass(K,.14,'a5',.8,.24)},.15);
// 상점: 금화를 나무 판매대에 내려놓고, 산 것을 천에 싸 건넨다
def('wn.buy',.75,.5,K=>{for(let k=0;k<5;k++)K.m({t:k*.045+K.r()*.015,f:2000+K.r()*1100,k:[1,1.5,2.1],d:.11,g:.2});[0,.1,.19].forEach(t=>body(K,t,210,.035,.8));K.n({t:.3,f:[700,1500,800],q:.9,a:.06,d:.1,g:.9});body(K,.43,165,.06,1.2)},.15);
def('wn.shelf',.7,.45,K=>{woody(K,0,.2,300,.5);for(let k=0;k<4;k++){const t=.24+k*.075;body(K,t,190+k*22,.035,.9);if(k%2)iron(K,t,1050+k*90,.05,.35)}},.1);
def('wn.pack',.6,.46,K=>{K.n({f:[1200,500],q:.9,a:.02,d:.12,g:.9});for(let k=0;k<7;k++){const t=.1+k*.04;ringy(K,t,[420+K.r()*260,1100+K.r()*500],6,.018,.7)}body(K,.4,150,.07,1.3)},.1);
// 전직 알림: 마을 쪽에서 들려오는 하쿤의 북 둘과 먼 뿔피리. 6초 떠 있는 글의 첫머리에 한 번
def('wn.tell',3,.6,K=>{[0,.3].forEach((t,k)=>{body(K,t,100,.16,1.5);body(K,t+.004,205,.1,1.1);low(K,t,62,.3,.6)});[['a3',.55,.32],['d4',.85,.5],['a4',1.3,.9]].forEach(([n,t,d])=>{I.brass(K,t,hz(midi(n)),d,.32,{r:.7});I.brass(K,t,hz(midi(n))/2,d,.16,{r:.7})});['d6','a6'].forEach((n,k)=>stGlass(K,1.34+k*.1,n,.5,.9))},1.6);
// 전직한 순간: 북이 네 번 달려와 한 번 크게 치고, 새 이름이 열린다
def('wn.job',5,.95,K=>{[0,.13,.25,.36].forEach((t,k)=>{body(K,t,112+k*6,.09,1+k*.2);body(K,t,230,.05,.8)});K.n({f:[300,2600],q:.9,a:.47,d:.03,g:1});const t=.5;tick(K,t,1.2);body(K,t,94,.34,2);body(K,t+.005,190,.2,1.5);low(K,t,44,.9,1.2);K.n({t,w:'lowpass',f:[5200,1500,260],a:.001,h:.06,d:.7,g:1.5,r:.5});flameUp(K,t,1.1,.9);[['d3',0],['a3',0],['d4',0],['f#4',.28],['a4',.56]].forEach(([n,u])=>I.brass(K,t+.03+u,hz(midi(n)),1.35-u,.36,{r:.5}));[294,370,440].forEach(f=>I.choir(K,t+.56,f,1.9,.16,{a:.1}));['d5','f#5','a5','d6','f#6'].forEach((n,k)=>stGlass(K,t+.6+k*.08,n,.7,1.1))},2.6);
// ── 62차 ── 필살기 둘째 묶음. 정오의 사수 「열두 번째 종」, 광전사 「마지막 숨」(planning/ult/ult2.js)
// 종 열둘: 같은 종이 점점 크고 무겁게. 세 번마다 위에 한 음이 더 얹히고, 종이 겹칠 만큼 빨라지므로 뒤로 갈수록 여운을 짧게
for(let i=0;i<12;i++){const u=i/11,top=[440,587.3,740,880][i/3|0];def('ub.bell'+(i+1),1.5-.7*u,.5+.24*u,K=>{noonBell(K,0,293.7,.8+.25*u,1-.55*u);K.m({f:top,k:[1,2.01,2.76],d:.3-.12*u,g:.1+.14*u});tick(K,0,.5+.5*u);body(K,0,130-20*u,.07+.03*u,.8+.8*u);if(i>5)low(K,0,58,.12,.5*u)},.5-.3*u)}
// 마지막 종 뒤 0.28초: 모든 것이 빨려 들어가며 숨을 멈춘다
def('ub.hush',.34,.5,K=>{K.n({f:[500,3400],q:1.1,a:.25,d:.018,g:1.5});K.n({w:'lowpass',f:[240,900],a:.25,d:.018,g:1.3});for(let k=0;k<6;k++)K.n({t:.03+k*.038,f:2600+k*260,q:5,a:.0006,d:.01,g:.5+.1*k})});
// 모두 터짐: 큰 종 둘과 총알 열두 발이 한꺼번에 박힌다
def('ub.toll',4.2,1,K=>{tick(K,0,1.5);noonBell(K,0,146.8,1.2,2.6);noonBell(K,0,220,.9,2);noonBell(K,.004,293.7,.7,1.5);body(K,0,88,.32,2.1);body(K,.004,196,.18,1.6);low(K,0,42,.8,1.2);K.n({f:[4600,420],q:.6,a:.001,d:.36,g:1.7});for(let k=0;k<11;k++){const t=.012+k*.023;K.n({t,f:1900+K.r()*1500,q:.9,a:.0005,d:.022,g:1.2*(1-k*.05),p:(k%2?.6:-.6)*K.r()});body(K,t,210+K.r()*90,.04,.7,0)}flameUp(K,.02,.8,.6);tnBig(K,.01,.7);['d3','a3','d4'].forEach((n,k)=>I.brass(K,.03,hz(midi(n)),.8,.34-k*.05,{r:.5}))},2);
// 숨을 들이켜고 몸에 금이 간다
def('ub.in',1.3,.85,K=>{K.n({f:[420,1700,900],q:.9,a:.22,d:.06,g:1.7});const t=.24;tick(K,t,1);body(K,t,92,.22,1.9);body(K,t+.004,190,.12,1.3);low(K,t,46,.4,1);crack(K,t,1200,.16,1.4,12);growl(K,t,.7,1.2);flameUp(K,t,.5,.9)},.4);
// 이어지는 동안의 심장. 쌓인 만큼 무겁고 뜨거워진다(0~3)
[0,1,2,3].forEach(i=>def('ub.beat'+i,.5,.5+i*.12,K=>{const u=i/3;pulse(K,0,1+.6*u);body(K,0,96,.06,1.2+.5*u);body(K,.1,84,.05,.7+.4*u);if(i)for(let k=0;k<3+i*3;k++)K.n({t:.01+K.r()*.2,f:1400+K.r()*1800,q:2.5,a:.0006,d:.012,g:.5*u+.25});if(i>1)K.n({f:[420,980,500],q:.8,a:.05,d:.1,g:.8*u})},.08));
// 가득 찼다: 더 누르고 있을 까닭이 없다는 신호. 밝은 쇠 울림 하나로 심장과 가른다
def('ub.full',1.3,.8,K=>{tick(K,0,1);flameUp(K,0,.5,1);iron(K,0,587,.5,1);['d5','a5','d6'].forEach((n,k)=>stGlass(K,k*.05,n,.8,.5));body(K,0,118,.12,1.4);growl(K,.02,.5,.8)},.6);
// 끝나기 0.5초 앞: 치솟는 숨. 일찍 터뜨리면 끊긴다
def('ub.rise',.56,.6,K=>{K.n({f:[380,2800],q:.9,a:.5,d:.02,g:1.7});K.n({w:'lowpass',f:[200,1000],a:.5,d:.02,g:1.4});for(let k=0;k<7;k++)body(K,k*k*.011,90+k*9,.03,.5+.12*k)});
// 터짐: 쌓인 만큼 셋으로 나뉜다
[0,1,2].forEach(i=>def('ub.pop'+i,1.8+i*1,[.8,.9,1][i],K=>{const u=i/2;tick(K,0,1.1+.5*u);body(K,0,104-14*u,.2+.16*u,1.8+.4*u);body(K,.004,205-20*u,.13+.06*u,1.5);low(K,0,46-6*u,.4+.5*u,.9+.4*u);crack(K,.002,1150,.12+.14*u,1.4,10+i*7);K.n({f:[3800,380],q:.6,a:.001,d:.24+.24*u,g:1.5+.4*u});tnTear(K,.01,'fire',.7+.4*u);growl(K,.02,.6+.5*u,1+.3*u);flameUp(K,.01,.6+.5*u,.9);if(i){warden(K,.02,.6+.4*u,470,1100,39,1+.8*u);debris(K,.06,.6+.8*u,16*i,1200,.8)}if(i>1){tnBig(K,.01,1);rumble(K,.06,80,1.2,1);['d3','a3','d4'].forEach((n,k)=>I.brass(K,.02,hz(midi(n)),.7,.38-k*.05,{r:.5}))}},.6+i*.5));
// ── 66차 ── 새 시작 화면 「백층의 문」
// 문 앞의 고요: 높은 데를 지나는 바람과 등불. 앞뒤가 스며들어 6초마다 이어 부른다
def('dr.wind',9,.2,K=>{K.n({f:[260,420,230],q:.9,a:3,h:2.5,d:3,g:1.5,r:.4});K.n({t:1,f:[620,980,560],q:2.6,a:2.5,h:1.5,d:3,g:.5,p:-.3,r:.5});for(let k=0;k<16;k++)K.n({t:.5+K.r()*7.5,f:1500+K.r()*2200,q:2.2,a:.0008,d:.012+K.r()*.014,g:.22+K.r()*.25,p:k%2?.5:-.5})},1.2);
// 문이 열린다(1.75초): 빗장이 풀리고, 돌바닥을 끌며 벌어지고, 틈으로 빛이 쏟아진 뒤 울림만 남는다
def('dr.open',4.4,.85,K=>{body(K,0,150,.1,1.5);iron(K,.005,196,.3,.7);K.n({f:1700,q:1.2,a:.0006,d:.03,g:1.3});body(K,.17,88,.3,2.2);low(K,.17,46,.5,1.6);iron(K,.175,131,.45,.6);slab(K,.18,170,1);
 K.n({t:.22,w:'lowpass',f:[240,420,300],a:.15,h:.75,d:.5,g:2});for(let k=0;k<34;k++){const u=k/34,t=.24+u*1.15+K.r()*.02;K.n({t,f:170+K.r()*260,q:2,a:.004,d:.04,g:1.2*Math.sin(Math.PI*Math.min(1,u*1.1+.1)),p:k%2?.45:-.45});if(k%6===2)K.n({t,f:900+K.r()*500,q:3,a:.003,d:.03,g:.5})}debris(K,.3,1.1,14,700,.5);
 K.n({t:.4,f:[380,2600,5200],q:.8,a:1.25,h:.1,d:1.3,g:1.5,r:.6});I.choir(K,.45,hz(midi('d4')),2.4,.6,{r:.7});I.choir(K,.7,hz(midi('a4')),2.2,.5,{r:.7});I.choir(K,.95,hz(midi('f#5')),1.9,.36,{r:.7});I.brass(K,1.1,hz(midi('d3')),1.2,.4,{r:.5});
 ['d6','a6','f#6','d7','a6'].forEach((n,k)=>starBit(K,1.25+k*.13,n,.3-k*.03,.5));body(K,1.62,70,.4,1.3);low(K,1.62,40,.8,1)},2);
// ── 69차 ── 디자인2팀의 새 그림(design/round16/직업다움-때.md)에 맞춤. 피해의 순간은 65차(im.*)가 맡고, 여기서는 그 직업의 물건 소리만
const jgAdd=(l,len,f)=>l.split(' ').forEach((n,i)=>{const q=S[n];if(!q||q.jg)return;const a=q.fn;q.jg=1;q.fn=K=>{a(K);f(K,i)};q.len=Math.max(q.len,len)});
// 드워프 술통: 불이 아니라 맥주 거품. 펑 하고 마개가 튀고, 나무 쪽이 흩어지고, 쏴 하고 넘친다
def('s10.kegpop',2,.95,K=>{tick(K,0,.5);body(K,0,128,.16,2);body(K,.003,250,.09,1.9);low(K,0,54,.24,1.6);K.n({f:[900,380],q:1.2,a:.0008,d:.07,g:2});for(let k=0;k<9;k++)woody(K,.015+k*.035+K.r()*.02,.05,260+K.r()*340,1.3*(1-k/12));
 K.n({t:.05,f:[1500,3400,2600],q:.6,a:.06,h:.25,d:1.1,g:.75});K.n({t:.04,w:'highpass',f:4200,a:.05,h:.2,d:.9,g:.28});for(let k=0;k<26;k++)K.n({t:.1+Math.pow(k/26,1.3)*1.3+K.r()*.03,f:700+K.r()*1700,q:5,a:.003,d:.022,g:.5*(1-k/34),p:K.r()*1.4-.7});for(let k=0;k<4;k++)glug(K,.22+k*.17,240+k*40,.7,k%2?.4:-.4)},.3);
// 드워프 땅 가르기: 바위가 차례로 갈라지고, 끝에서 큰 망치가 모루를 친다(그림에서 0.08초)
def('sk.dwarf.1',1.2,.7,K=>{for(let k=0;k<6;k++){const t=.03+k*.07,p=k%2?.3:-.3;body(K,t,118-k*5,.09,1.3);slab(K,t+.004,230+k*22,.9,p);crack(K,t+.006,1000,.06,.8,5)}rumble(K,.04,76,.6,1);debris(K,.15,.7,16,900,.7)},.35);
def('dw.anvil',2.6,1,K=>{K.n({f:[500,1500],q:1,a:.055,d:.02,g:1.1});const t=.08;tick(K,t,.9);body(K,t,92,.26,2.2);body(K,t+.003,190,.16,2);low(K,t,48,.4,2);[[392,.9,1.5],[587,.7,1],[1046,.5,.8],[1660,.32,.5]].forEach(([f,d,g])=>iron(K,t,f,d,g));ringy(K,t,[2350,3520],12,.3,.6);K.n({t,w:'highpass',f:3200,a:.0005,d:.05,g:1.3});K.n({t:t+.06,f:[5200,3600,2400],q:.7,a:.08,h:.15,d:.75,g:.7});for(let k=0;k<12;k++)K.n({t:t+.1+K.r()*.6,f:2600+K.r()*2400,q:3,a:.0006,d:.012,g:.5})},.9);
// 평타의 끝: 튀어 오른 톱니 넷이 0.42초에 떨어진다
jgAdd('h.dwarf.fin',1.2,K=>{[.42,.455,.5,.56].forEach((t,k)=>{iron(K,t,1250+k*310,.07,.2);K.n({t,f:2600,q:2,a:.0005,d:.01,g:.18,p:k%2?.4:-.4})})});
// 룬 기술자의 울타리: 톱니가 차례로 나와 물리고, 도는 동안 낮게 덜컹인다
jgAdd('jx.runist2.c',2.2,K=>{[.22,.29,.355,.42].forEach((t,k)=>{iron(K,t,620+k*120,.07,.9);K.n({t,f:1700,q:1.6,a:.0006,d:.02,g:1.2})});for(let k=0;k<13;k++){const t=.52+k*.115;body(K,t,120+(k%2)*22,.045,.6*(1-k/17));K.n({t,f:900,q:2,a:.001,d:.02,g:.5*(1-k/17)})}});
// 산의 방패의 벽과 성채: 무너진 돌덩이가 0.42초에 떨어져 구른다
jgAdd('jx.bulwark2.e jx.bulwark3.e',2.9,(K,i)=>{[0,.045,.1,.17,.26].forEach((d,k)=>{const t=.42+d,p=[-.5,.4,-.15,.55,-.4][k],g=.5*(1-k*.13);body(K,t,112+k*14,.12,1.5*g);slab(K,t+.003,200+k*45,1.5*g,p)});low(K,.42,46,.3,.5);for(let k=0;k<9;k++)slab(K,.62+k*.085+K.r()*.03,260+K.r()*180,.3*(1-k/11),K.r()-.5);debris(K,.5,1,14,820,.3)});
// 야만전사: 대지 강타는 첫 적이 맞는 순간(br.axe)에 큰 도끼가 박혀 떤다. 광폭화는 엄니 여덟이 잇달아 뚫고 나왔다가 1.2초에 들어간다
def('sk.barb.1',1.1,.7,K=>{whoosh(K,0,420,.19,.9);body(K,.21,92,.16,.8);rumble(K,.22,66,.5,.7);debris(K,.24,.5,10,800,.5)},.4);
def('br.axe',1.5,.8,K=>{const t=.06;slab(K,t,170,1.5);iron(K,t,233,.5,1.6);iron(K,t+.004,349,.32,.9);body(K,t,120,.12,1.3);for(let k=0;k<11;k++)iron(K,t+.05+k*.028,466,.03,.6*(1-k/12));debris(K,t+.05,.7,16,800,.7)},.6);
def('sk.barb.2',1.9,.85,K=>{body(K,0,96,.18,1.5);for(let k=0;k<8;k++){const t=k*.018+.05,p=(k%2?1:-1)*(.15+k*.07);body(K,t,150+k*13,.06,1.3);crack(K,t,1200+k*90,.05,1,5);slab(K,t+.004,240+k*26,.8,p)}warden(K,.02,.8,500,1150,42,1.9);growl(K,.02,.8,1.4);K.n({t:.02,f:[500,1400,600],q:.7,a:.1,h:.2,d:.5,g:1.1,r:.4});rumble(K,.12,70,.8,.9);for(let k=0;k<7;k++)K.n({t:1.2+k*.035,f:420-k*25,q:1.6,a:.004,d:.03,g:.8});body(K,1.44,105,.08,.8)},.5);
// 늑대인간 달의 포효: 울림 넷이 0.13초마다 퍼진다. 서리 송곳니: 눈꽃이 0.2초에 걸쳐 언다
jgAdd('sk.wolf.2',2.4,K=>{[0,1,2,3].forEach(k=>K.n({t:.3+k*.13,f:[260+k*40,620+k*70,300],q:1,a:.05,d:.13,g:1*(1-k*.18),p:k%2?.4:-.4,r:.4}))});
jgAdd('j.rime1.e',1.9,K=>{for(let k=0;k<12;k++){const t=.02+k*.016;K.n({t,f:2400+k*230,q:7,a:.0006,d:.03,g:.6,p:(k%2?1:-1)*k*.05})}['b6','e7','g#7'].forEach((n,k)=>stGlass(K,.2+k*.05,n,.35,.6))});
// 거너: 탄피 둘이 튀어 0.55초쯤 떨어지고, 신들린 손은 탄창이 내려앉은 뒤 여섯 발이 차오른다
jgAdd('s10.buck',1.3,K=>{gunShell(K,.55,2500,.5,.35);gunShell(K,.63,2150,.42,-.3)});
jgAdd('sk.gunner.2',1.2,K=>{K.n({f:[1800,600],q:1,a:.12,d:.05,g:.9});iron(K,.2,330,.16,1);body(K,.2,130,.09,1.4);for(let k=0;k<6;k++)gunMech(K,.27+k*.05,1150+k*130,1)});
// 엘프 화살비: 화살이 땅에 박히는 소리. 요정: 별이 떨어지기 전 수정 다섯이 하나씩 솟는다
jgAdd('sk.elf.1',2.4,K=>{for(let k=0;k<22;k++){const t=.31+k*.075+K.r()*.03;woody(K,t,.03,420+K.r()*320,1.1);K.n({t,f:[1700,700],q:1.2,a:.0006,d:.02,g:.9,p:K.r()*1.4-.7})}});
jgAdd('st.fall',.8,K=>{['e6','f#6','g#6','b6','d#7'].forEach((n,k)=>stGlass(K,.03+k*.08,n,.4,.3))});
// ── 71차 ── 요정의 나머지 새 그림(design/round16/직업다움-때.md 맨 아래)에 맞춤
// 은하수: 광선이 아니라 별이 떠내려가는 강. 0.17초에 물줄기가 뻗고, 1.7초 동안 물이 졸졸 흐르며 작은 종이 드문드문 떠간다
def('s10.river',2.6,.66,K=>{K.n({f:[500,1500,900],q:.8,a:.13,d:.16,g:1.5});splash(K,.16,620,.55,.3,2);for(let k=0;k<12;k++){const t=.1+k*.14;K.n({t,f:[620+K.r()*200,900+K.r()*500,560],q:1.1,a:.07,h:.03,d:.13,g:.8+K.r()*.3,p:Math.sin(k*.9)*.5})}
 for(let k=0;k<44;k++){const t=.14+k*.037+K.r()*.02,f=480+K.r()*900;K.o({t,f:[f,f*(1.35+K.r()*.5)],a:.008,d:.035+K.r()*.03,g:.34+K.r()*.3,p:K.r()*1.5-.75,r:.15})}
 ['e6','b5','g#6','e6','b6','g#5','e6','b6','g#6','e7'].forEach((n,k)=>stGlass(K,.2+k*.165,n,.6-(k%3)*.1,.7));K.n({t:1.72,f:[900,380],q:.9,a:.05,d:.35,g:.7})},.8);
// 별 징검다리: 별이 0.14초 동안 하나씩 놓이고, 닿는 순간 큰 별이 종 하나로 솟고, 0.5초에 작은 별로 흩어진다
def('s10.blink',.6,.55,K=>{['e6','g#6','b6','e7'].forEach((n,k)=>{starBit(K,k*.037,n,.85+k*.08,.1);K.n({t:k*.037,f:1500+k*260,q:1.8,a:.0006,d:.016,g:.9,p:-.5+k*.33})});K.n({f:[700,3000],q:1.1,a:.12,d:.05,g:.9})},.25);
def('s10.blinkpop',2,.95,K=>{tick(K,0,.8);body(K,0,150,.18,2.2);body(K,.003,300,.1,1.6);low(K,0,54,.28,.8);K.n({f:[3600,900],q:.8,a:.0005,d:.1,g:1.6});crack(K,.002,1500,.07,.9,8);stGlass(K,.004,'e5',2.1,1.5);stGlass(K,.006,'e6',.8,1);if(typeof jfBloom==='function')jfBloom(K,.1,.7,4);for(let k=0;k<11;k++)starBit(K,.5+k*.028+K.r()*.012,['e7','b6','g#6','e6'][k%4],.42*(1-k/15),.14);K.n({t:.49,w:'highpass',f:4200,a:.02,d:.16,g:.4})},.8);
// 별의 마도사 별자리: 별 일곱이 0.065초마다 하나씩 켜지고, 이어진 선이 한 번 울린다
def('j.astral1.c',1.4,.5,K=>{['e5','b5','g#5','e6','b5','g#6','b6'].forEach((n,i)=>{const t=.01+i*.065;starBit(K,t,n,.85+i*.04,.3);K.n({t,f:1700+i*120,q:1.8,a:.0006,d:.018,g:.8,p:i%2?.45:-.45})});body(K,0,170,.07,.6);['e5','b5','e6'].forEach((n,k)=>stGlass(K,.47+k*.012,n,.4,.6));K.n({t:.45,f:[4200,1300],q:1.2,a:.16,d:.05,g:1})},.7);
// 필살기 「제일 큰 별」: 부르는 순간 둘레의 작은 별 열이 0.035초마다 켜진다
if(S['uf.star']&&!S['uf.star'].fr){const q=S['uf.star'],a=q.fn;q.fr=1;q.fn=K=>{a(K);for(let k=0;k<10;k++)starBit(K,k*.035,['e6','g#6','b6','e7'][k%4],.5,.1)}}
// ── 68차 ── 요정의 필살기 둘. 마스터 「요정에 걸맞는」: 불과 폭발이 아니라 별, 종, 꽃, 나무
// 「제일 큰 별」 부름: 오르골처럼 한 음씩 내려오고, 포근한 바람이 낮아지며 커진다. 닿는 순간 land가 걷는다
def('uf.star',2.9,.7,K=>{const N=['e7','b6','g#6','e6','b5','g#5','e5','b4'];for(let k=0;k<22;k++){const u=Math.min(1,k/8);starBit(K,.02+k*.125,k<8?N[k]:['e5','b5','g#5','b4'][k%4],.5+u*.4,.3);starBit(K,.08+k*.125,N[Math.min(7,k+1)],.2+u*.2,.18)}K.n({f:[2600,1300,520],q:1.1,a:1.1,h:1.3,d:.2,g:1.5});K.n({w:'lowpass',f:[220,520],a:1.1,h:1.3,d:.2,g:1.8});I.choir(K,.05,hz(midi('e4')),2.3,.4,{r:.5})},.4);
// 쿵: 낮고 둥근 한 방, 수정이 솟고, 꽃이 피고, 종이 화음으로 남는다
def('uf.land',4,1,K=>{tick(K,0,.3);body(K,0,70,.42,2.6);body(K,.004,140,.34,3);body(K,.008,265,.2,2.2);low(K,0,46,.8,4);K.o({f:[170,82,62],a:.001,d:.32,g:1.3,dr:2});K.n({w:'lowpass',f:[1500,700,200],a:.002,h:.08,d:.5,g:1.9});K.n({t:.01,f:[1400,3800],q:1,a:.05,d:.12,g:1.1});for(let k=0;k<7;k++){const x=.05+k*.035;K.n({t:x,f:2600+k*330,q:6,a:.0006,d:.05,g:.9});starBit(K,x,['b6','e7','g#6','b7'][k%4],.3,.25)}
 for(let k=0;k<8;k++){const x=.13+k*.05;K.n({t:x,f:[520+k*60,1500+k*110],q:1.5,a:.014,d:.03,g:1.3,p:K.r()*1.4-.7});K.n({t:x+.022,f:1900+k*140,q:2.4,a:.0006,d:.014,g:.9})}
 ['e5','b5','g#5','e6','b6'].forEach((n,k)=>stGlass(K,.16+k*.085,n,1.25-k*.14,2));I.choir(K,.2,hz(midi('e4')),1.9,.5,{r:.7});I.choir(K,.25,hz(midi('b4')),1.8,.36,{r:.7});rumble(K,.1,62,.9,.8)},1.5);
// 반짝: 한 번마다 한 음씩 오른다
['e6','g#6','b6','e7'].forEach((n,i)=>def('uf.blink'+i,1.5,.5,K=>{K.n({f:[1400,4200],q:1.4,a:.05,d:.05,g:.8});body(K,.05,180,.07,.9);stGlass(K,.05,n,1.1,1);stGlass(K,.11,['b5','e6','g#6','b6'][i],.6,.9);for(let k=0;k<4;k++)starBit(K,.16+k*.06,['e7','b7','g#7','e7'][k],.2-k*.035,.2)},.9));
// 「하룻밤 숲」: 겹이 돋을 때마다 따로 부른다(멈칫으로 늘어져도 맞는다). 흙이 솟고, 나무가 기지개를 켜고, 잎이 벌어지고, 나무 실로폰이 한 음씩 오른다
def('uf.grow',1,.5,K=>{K.n({w:'lowpass',f:[160,420],a:.3,d:.3,g:1.6});for(let k=0;k<6;k++)woody(K,.02+k*.07,.04,170+k*25,.6);starBit(K,.05,'e6',.3,.3)},.5);
[[1,'e4','b4'],[1.1,'g#4','e5'],[1.25,'b4','g#5']].forEach(([g,a,b],j)=>def('uf.ring'+j,j>1?3:1.1,[.74,.82,.95][j],K=>{thump(K,0,104-j*11,1.4*g,1.3);K.n({w:'lowpass',f:[300,800,350],a:.05,h:.06,d:.2,g:1.9*g});for(let k=0;k<7;k++)woody(K,.02+k*.03+K.r()*.01,.04,210+k*55+j*20,g);for(let k=0;k<16+j*6;k++){const u=k/(16+j*6);K.n({t:.08+u*.34+K.r()*.02,f:2200+K.r()*2600,q:1.8,a:.004,d:.022,g:.8*g*(1-u*.6),p:K.r()*1.6-.8})}[a,b].forEach((n,k)=>{const f=hz(midi(n)),x=.02+k*.09;K.o({t:x,f,a:.002,d:.42,g:.85*g,r:.4});K.o({t:x,f:f*3.93,a:.001,d:.09,g:.3*g});K.n({t:x,f:f*2,q:2,a:.0006,d:.02,g:1.1*g})});for(let k=0;k<3+j;k++)K.n({t:.2+k*.05,f:[700,1900],q:1.6,a:.012,d:.03,g,p:K.r()-.5});
 if(j>1){I.choir(K,.05,hz(midi('e4')),1.9,.45,{r:.7});I.choir(K,.09,hz(midi('b4')),1.8,.34,{r:.7});[.75,.92,1.35].forEach((t,k)=>{for(let q=0;q<3;q++)K.n({t:t+q*.07,f:[3100+k*240,4200+k*240,3300],q:14,a:.012,d:.03,g:1.1,p:k%2?.6:-.6,r:.6})})}},j>1?1.2:.5));
// ── 70차 ── 1~5층 보스가 나타나고 무너지는 몸짓(디자인3팀 design/round16/bossact)에 맞춤. 때는 그 글의 시간표 그대로, 0초는 쓰러진 때와 화면에 들어온 때
const bsHit=(K,t,f,g)=>{tick(K,t,g*.7);body(K,t,f,.2,g*2.1);low(K,t,f*.5,.34,g*1.3);K.n({t,w:'lowpass',f:[1700,240],a:.001,d:.22,g:g*1.3})},bsDust=(K,t,d,g)=>{K.n({t,f:[1900,700],q:.6,a:d*.25,h:d*.2,d:d*.6,g});debris(K,t,d,Math.round(d*30),1500,g*1.1)},
bsCr=(K,t,d,f,g)=>{for(let k=0,x=0;x<d;k++,x+=.03+K.r()*.03)ringy(K,t+x,[f*(1+x*.5)+K.r()*12,f*2.1,f*3.3],9,.03,g*(.6+K.r()*.5))};
// 1층 강철 골렘: 핵이 꺼지고, 주먹 둘, 몸통, 머리가 차례로 떨어져 돌가루가 된다
def('sm.bd1',2.5,1,K=>{tick(K,0,1);body(K,0,105,.14,1.8);crack(K,.003,1300,.12,1.3,10);K.o({f:[150,92,38],w:'sawtooth',a:.004,h:.1,d:.12,g:.5,lp:[900,200],dr:2});for(let k=0;k<4;k++)K.n({t:.03+k*.05,f:2600-k*420,q:3,a:.001,d:.02,g:.8-k*.12});body(K,.22,150,.05,.9);
 for(let k=0;k<5;k++)slab(K,.26+k*.035,300-k*18,.35,k%2?.4:-.4);bsHit(K,.44,84,1.05);slab(K,.445,230,1,-.4);debris(K,.45,.16,8,900,.7);bsHit(K,.52,76,1.15);slab(K,.525,200,1,.4);debris(K,.53,.18,9,800,.7);bsHit(K,.70,58,1.35);slab(K,.705,150,1.3);crack(K,.71,900,.2,1.2,12);rumble(K,.7,60,.7,.9);body(K,.86,130,.1,1.5);slab(K,.865,310,1.1,.3);slab(K,.99,350,.55,.45);slab(K,1.07,380,.3,.5);bsDust(K,1.06,.6,.75)},.7);
// 2층 수정 어미거미: 번쩍 젖히며 비명, 등으로 떨어지고, 다리를 오므리고, 등의 수정이 하나씩 꺼진다
def('sm.bd2',2.7,1,K=>{tick(K,0,1);body(K,0,150,.1,1.5);voice(K,{f:[900,1750,1300,620],d:.34,v:'iei',z:.7,g:.8,b:.5,j:1.5,jr:60,rough:[47,.8],br:6000,r:.4,q:.8});for(let k=0;k<9;k++)K.n({t:.2+k*.035+K.r()*.01,f:2500+K.r()*900,q:3,a:.0006,d:.014,g:.7,p:k%2?.5:-.5});
 bsHit(K,.56,92,1.2);crack(K,.562,2300,.14,1.3,12);['e6','b5','g6'].forEach((n,k)=>stGlass(K,.565+k*.02,n,.55,.5));K.n({t:.56,f:[900,350],q:1.1,a:.001,d:.1,g:1.5});for(let k=0,x=.64;k<9;k++,x+=.022+k*.005)K.n({t:x,f:2100-k*90,q:3,a:.0006,d:.014,g:.75-k*.05,p:k%2?.4:-.4});bsCr(K,.62,.2,420,.5);body(K,.82,210,.05,.8);
 K.n({t:1.06,f:[1400,500],q:.8,a:.02,d:.25,g:1});debris(K,1.06,.25,8,2200,.5);[['b6',1.2],['g6',1.33],['e6',1.48]].forEach(([n,t],k)=>{stGlass(K,t,n,.8-k*.1,.45+k*.15);crack(K,t+.01,4200,.09,.6,5)})},1);
// 3층 썩은 뿌리 군주: 땅이 다리부터 삼키고, 치켜든 두 손이 맨 나중에 끌려 들어간다
def('sm.bd3',2.4,1,K=>{tick(K,0,.9);body(K,0,120,.14,1.7);woody(K,.01,.12,240,1.1);voice(K,{t:.02,f:[92,120,84,46],d:.8,v:'ooau',z:1.6,g:.42,b:1.1,j:1.2,rough:[26,.7],r:.4});rumble(K,.12,64,.5,.8);for(let k=0;k<5;k++)glug(K,.18+k*.1,150-k*12,.6,k%2?.3:-.3);debris(K,.15,.5,18,620,.9);bsCr(K,.2,.42,210,.7);bsHit(K,.66,66,1.6);debris(K,.67,.2,9,700,.7);
 bsCr(K,.80,.2,300,.9);K.n({t:.88,f:[300,900,260],q:1.1,a:.1,d:.14,g:1.1});glug(K,1.06,130,1.5);body(K,1.06,95,.12,1.5);glug(K,1.14,190,1.2,-.4);body(K,1.14,140,.07,1.2);glug(K,1.20,170,1.2,.4);body(K,1.20,115,.09,1.4);low(K,1.2,48,.25,.9);debris(K,1.24,.4,12,800,.5)},.5);
// 4층 심해의 파수장: 창을 짚고 무릎을 꿇은 뒤, 속이 빈 갑옷만 와르르 내려앉고 창이 맨 나중에 쓰러진다
def('sm.bd4',2.9,1,K=>{tick(K,0,.9);body(K,0,130,.1,1.5);iron(K,.002,262,.25,.8);voice(K,{t:.03,f:[80,98,66],d:.4,v:'oau',z:1.5,g:.5,b:1.2,r:.6});for(let k=0;k<6;k++)iron(K,.08+k*.045,520+K.r()*420,.05,.3);body(K,.40,170,.07,1.4);iron(K,.40,392,.5,.8);bsHit(K,.43,84,.9);iron(K,.432,174,.25,.8);
 for(let k=0;k<5;k++)iron(K,.64+k*.045,600+K.r()*500,.06,.35);bsHit(K,.88,68,1.2);for(let k=0;k<12;k++){const t=.88+Math.pow(k/12,1.2)*.26;iron(K,t,240+K.r()*640,.13,.9*(1-k/18));K.n({t,f:1300+K.r()*1600,q:1.6,a:.0006,d:.02,g:1*(1-k/18),p:K.r()*1.2-.6})}splash(K,.9,520,.7,.35,3);body(K,.96,210,.06,1.2);iron(K,.96,466,.25,1);iron(K,1.05,494,.14,.5);
 body(K,1.12,125,.1,1.7);iron(K,1.12,311,1.1,1.3);iron(K,1.21,330,.5,.6);iron(K,1.28,338,.3,.35);for(let k=0;k<4;k++)glug(K,1.2+k*.11,230+k*45,.5,k%2?.4:-.4)},1);
// 5층 잿불 거룡: 마지막으로 울부짖고, 옆으로 쓰러지고, 목이 늦게 떨어진 뒤 재가 된다
def('sm.bd5',3.1,1,K=>{tick(K,0,1);body(K,0,100,.14,1.6);beast(K,.02,60,1.65,.46,.8);beast(K,.03,86,1.4,.42,.42,{p:.4});K.n({t:.03,w:'lowpass',f:[500,3000,500],a:.15,d:.4,g:.7});gust(K,.3,.34,700,1.2,-.3);bsHit(K,.62,48,1.6);low(K,.62,34,.7,1.6);crack(K,.625,800,.24,1.4,16);rumble(K,.62,52,.8,.7);debris(K,.64,.35,14,700,.9);
 bsHit(K,.78,80,1.6);K.n({t:.79,f:1500,q:1.6,a:.0006,d:.03,g:1.5});body(K,.87,180,.05,.8);K.n({t:1.02,f:[1200,420],q:.7,a:.05,d:.28,g:1.1,p:.4});K.n({t:1.07,f:[1000,380],q:.7,a:.05,d:.28,g:1,p:-.4});K.n({t:1.1,f:[2200,4200,1800],q:.5,a:.25,h:.2,d:.75,g:.7});for(let k=0;k<30;k++)K.n({t:1.12+Math.pow(k/30,1.3)*1.1+K.r()*.03,f:1500+K.r()*3200,q:2.4,a:.0005,d:.009+K.r()*.012,g:.9*(1-k/36),p:K.r()*1.4-.7})},1);
// 나타남. 1층은 돌무더기가 쌓여 주먹이 붙고, 2층은 천장에서 떨어지고, 3층은 두 손부터 솟고, 4층은 일어서 창을 찍고, 5층은 내려앉아 울부짖는다
def('bb.1',2,.86,K=>{rumble(K,.1,70,.75,.9);for(let k=0;k<9;k++){const t=.3+k*.05+K.r()*.012;slab(K,t,170+k*16,.5+k*.05,k%2?.45:-.45)}debris(K,.28,.45,12,800,.5);K.n({t:.25,w:'lowpass',f:[200,520],a:.45,d:.06,g:1});bsHit(K,.8,72,1.3);slab(K,.805,190,1.2);K.o({t:.78,f:[60,120,92],w:'sawtooth',a:.05,h:.15,d:.5,g:.5,lp:[300,1100,200],dr:2});K.m({t:.8,f:92,k:[1,1.41,2.2,3.1],a:.01,d:.7,g:.3,r:.4})},.7);
def('bb.2',2,.84,K=>{K.n({f:[3800,1500],q:2.5,a:.2,h:.15,d:.12,g:.8});K.o({f:[1500,420],a:.15,h:.2,d:.12,g:.14});bsHit(K,.5,98,1.25);crack(K,.503,2200,.12,1.1,10);['g6','d6'].forEach((n,k)=>stGlass(K,.505+k*.03,n,.5,.5));for(let k=0;k<8;k++)K.n({t:.55+k*.03+K.r()*.008,f:2300+K.r()*800,q:3,a:.0006,d:.014,g:.8,p:k%2?.5:-.5});snarl(K,.76,.3,1.3,900);voice(K,{t:.8,f:[700,1300,900],d:.32,v:'iei',z:.7,g:.45,b:.6,rough:[47,.8],br:6000,r:.4})},.9);
def('bb.3',2.1,.86,K=>{bsHit(K,.1,82,1.1);debris(K,.1,.3,14,700,1);woody(K,.1,.12,260,1.2);rumble(K,.1,62,.8,1.1);bsCr(K,.2,.6,190,.8);for(let k=0;k<4;k++)woody(K,.28+k*.14,.07,220+k*40,.7);voice(K,{t:.8,f:[60,98,84,52],d:.7,v:'ooau',z:1.6,g:.75,b:1.1,rough:[26,.7],r:.4});bsCr(K,.86,.16,320,.6)},.6);
def('bb.4',2.5,.86,K=>{for(let k=0;k<8;k++)iron(K,.16+k*.05+K.r()*.01,300+k*45+K.r()*120,.07,.4+k*.03);bsCr(K,.16,.4,520,.4);rumble(K,.16,80,.4,.5);gust(K,.6,.28,900,.9,.3);bsHit(K,.9,76,1.3);K.n({t:.9,f:1700,q:1.2,a:.0006,d:.03,g:1.6});iron(K,.902,294,1.2,1.2);iron(K,.904,147,.8,.8);splash(K,.92,520,.5,.3,3)},1);
def('bb.5',2.9,.92,K=>{[.05,.32].forEach((t,k)=>{K.n({t,w:'lowpass',f:[300,1300,240],a:.09,d:.17,g:1.9,p:k?.3:-.3});low(K,t+.07,60,.12,.5)});bsHit(K,.6,50,1.5);low(K,.6,36,.5,1.2);crack(K,.605,900,.16,1.1,10);debris(K,.62,.25,9,700,.7);beast(K,.84,58,1.65,1.1,.95);beast(K,.86,83,1.4,1,.5,{p:.4});K.n({t:.85,w:'lowpass',f:[500,3200,500],a:.3,d:.8,g:.7,r:.3})},1.4);
// 혼석의 장면이 없는 승리: 무너지는 소리 뒤에 오는 금관(예전 bosskill의 뒷부분)
def('bosskill.b',3.2,.95,K=>{I.taiko(K,0,55,1,.6);[[.1,'d4 a4 d5 f#5'],[.55,'g4 b4 d5 g5'],[1,'d4 a4 d5 f#5 a5']].forEach(([t,s],i)=>s.split(' ').forEach(n=>I.brass(K,t,hz(midi(n)),i===2?1.3:.36,.13,{r:.6})))},2.2);
// ── 72차 ── 4층의 창(쓰러지지 않고 저 혼자 곧게 섬)과 6~10층 보스. 0초는 쓰러진 때와 화면에 들어온 때
def('sm.bd4',2.9,1,K=>{tick(K,0,.9);body(K,0,130,.1,1.5);iron(K,.002,262,.25,.8);voice(K,{t:.03,f:[80,98,66],d:.4,v:'oau',z:1.5,g:.5,b:1.2,r:.6});for(let k=0;k<6;k++)iron(K,.08+k*.045,520+K.r()*420,.05,.3);body(K,.40,170,.07,1.4);iron(K,.40,392,.5,.8);bsHit(K,.43,84,.9);iron(K,.432,174,.25,.8);
 bsCr(K,.56,.2,360,.5);for(let k=0;k<5;k++)iron(K,.64+k*.045,600+K.r()*500,.06,.35);bsHit(K,.88,68,1.2);for(let k=0;k<9;k++){const t=.88+Math.pow(k/9,1.2)*.16;iron(K,t,240+K.r()*640,.09,.9*(1-k/14));K.n({t,f:1300+K.r()*1600,q:1.6,a:.0006,d:.02,g:1*(1-k/14),p:K.r()*1.2-.6})}splash(K,.9,520,.5,.25,2);body(K,.96,210,.06,1);iron(K,.96,466,.08,.7);
 body(K,1.02,150,.06,1.2);iron(K,1.02,294,1.5,1.5);K.m({t:1.02,f:588,k:[1,2.01,3.02],a:.002,d:1.3,g:.22,r:.7});K.n({t:1.2,f:[1800,3600,1400],q:.8,a:.1,d:.4,g:.45})},1.3);
// 6층 모래왕: 무릎과 지팡이가 무너져도 한 팔은 끝까지 천장을 받친다. 몸이 모래로 쏟아지고 팔이 맨 나중
const bsSand=(K,t,d,g)=>{K.n({t,f:[2600,1500,900],q:.5,a:d*.25,h:d*.35,d:d*.5,g});for(let k=0;k<d*46;k++)K.n({t:t+K.r()*d,f:1400+K.r()*3000,q:2.5,a:.0005,d:.01,g:g*(.5+K.r()*.7),p:K.r()*1.6-.8})};
def('sm.bd6',2.6,1,K=>{tick(K,0,1);body(K,0,115,.14,1.7);voice(K,{t:.02,f:[88,104,66],d:.42,v:'aoa',z:1.3,g:.55,b:1.6,rough:[21,.6],r:.4});bsSand(K,.05,.25,.5);bsHit(K,.44,76,1.2);woody(K,.50,.07,330,1.4);body(K,.50,230,.06,1.3);woody(K,.58,.05,360,.7);rumble(K,.56,58,.5,.6);bsCr(K,.6,.52,165,.75);for(let k=0;k<5;k++)slab(K,.66+k*.1,210+k*14,.22+k*.05,k%2?.4:-.4);bsSand(K,.92,.45,1);bsHit(K,1.19,70,1.1);slab(K,1.2,170,.8);bsSand(K,1.24,.42,.55)},.7);
// 7층 그리핀: 마지막으로 날아오르다 떨어지고, 날개가 늦게 땅에 눕는다
const bsFlap=(K,t,g,p)=>{K.n({t,w:'lowpass',f:[320,1500,260],a:.05,d:.13,g:g*1.9,p});cloth(K,t+.02,.09,g*.7);low(K,t+.05,62,.1,g*.5)};
def('sm.bd7',2.7,1,K=>{tick(K,0,1);body(K,0,135,.11,1.6);voice(K,{t:.01,f:[700,1600,1250,560],d:.42,v:'eia',z:.85,g:.8,b:.6,j:1.6,jr:70,rough:[38,.7],br:7000,r:.5,q:.7});bsFlap(K,.03,1,-.3);bsFlap(K,.2,.8,.3);K.n({t:.3,f:[1700,500],q:.9,a:.2,d:.07,g:1.1});bsHit(K,.58,62,1.5);crack(K,.583,1000,.18,1.2,12);debris(K,.6,.25,9,800,.7);body(K,.72,120,.07,.7);cloth(K,.86,.15,.9);body(K,1.02,95,.16,2.6);low(K,1.02,50,.25,1);K.n({t:1.02,w:'lowpass',f:[1300,260],a:.004,d:.22,g:2.8});gust(K,1.06,.5,1100,.9,.3);for(let k=0;k<6;k++)K.n({t:1.14+k*.06,w:'highpass',f:3200,a:.0005,d:.012+K.r()*.02,g:.6*(1-k/8),p:k%2?.5:-.5})},.9);
// 8층 기사단장: 대검과 제 투구가 떨어지고, 목의 혼불이 꺼진 뒤 손이 바닥을 더듬다 멈춘다. 그다음은 조용히
def('sm.bd8',2.8,1,K=>{tick(K,0,1);body(K,0,120,.12,1.6);iron(K,.002,220,.3,1);for(let k=0;k<5;k++)iron(K,.08+k*.05,430+K.r()*360,.05,.35);bsHit(K,.42,80,1);iron(K,.422,185,.2,.9);body(K,.50,105,.1,1.6);iron(K,.50,147,.6,1.5);iron(K,.505,415,.22,1.3);[.60,.67,.72,.755].forEach((t,k)=>{iron(K,t,430+k*16,.08,.7-k*.14);body(K,t,240,.03,.6-k*.12)});
 K.n({t:.62,f:[900,2200,300],q:.9,a:.03,d:.2,g:1.2});K.o({t:.62,f:[240,70],a:.02,d:.2,g:.4});[.74,.81,.87,.92].forEach((t,k)=>{K.n({t,f:[1900-k*200,2500-k*200],q:3,a:.02,d:.035,g:1-k*.16,p:.25});iron(K,t+.03,760-k*50,.03,.45-k*.08)});for(let k=0;k<7;k++)iron(K,1.08+k*.05,500+K.r()*400,.05,.3*(1-k/9));bsDust(K,1.08,.35,.4);iron(K,1.24,392,1,.55)},1.1);
// 9층 심연의 눈: 부릅떴다가 떨어지고, 감기지 않으려 두 번 버티다 끝내 감긴다
def('sm.bd9',2.7,1,K=>{tick(K,0,.9);body(K,0,140,.1,1.5);wet(K,.002,1.1);K.o({f:[300,1250,900],a:.14,d:.16,g:.35,vib:[17,50],r:.5});voice(K,{t:.03,f:[120,210,150,70],d:.6,v:'uiw',z:1.2,g:.6,b:1.1,j:1,r:.7});bsHit(K,.60,64,1.4);wet(K,.60,1.5);wet(K,.64,.8,.4);[.49,.75].forEach((t,k)=>{voice(K,{t:t-.07,f:[95,140-k*16,90],d:.22,v:'uiu',z:1.3,g:.55,b:1.2,rough:[33,.8],r:.5});bsCr(K,t-.05,.12,260,.5)});
 body(K,1.0,88,.16,1.9);wet(K,1.0,1.4);low(K,1,42,.4,1);K.n({t:1.1,f:[1600,700,300],q:.9,a:.12,d:.5,g:.7,r:.6});for(let k=0;k<5;k++)K.o({t:1.14+k*.07,f:[260+K.r()*200,90],a:.03,d:.12,g:.14,p:K.r()-.5,r:.6})},1.5);
// 10층 종말의 군주(먼저 오른 나): 검을 놓치고, 문 쪽으로 손을 뻗다가 떨어뜨린다. 큰 소리는 앞에만 있고 뒤는 비운다
def('sm.bd10',3.6,1,K=>{tick(K,0,1);body(K,0,105,.15,1.8);low(K,0,46,.3,1);iron(K,.002,233,.3,.8);voice(K,{t:.02,f:[150,172,118],d:.34,v:'oau',z:1.1,g:.5,b:.9,r:.7});body(K,.44,160,.07,1.5);iron(K,.44,330,.7,1.5);iron(K,.55,349,.3,.7);iron(K,.61,362,.15,.4);bsHit(K,.48,66,1.25);cloth(K,.5,.14,.9);K.o({t:.7,f:[146.8,146.8],a:.25,h:.1,d:.35,g:.28,r:.8});I.choir(K,.68,hz(midi('d4')),.5,.24,{a:.2,r:.9});
 K.n({t:.90,f:[1900,700],q:.7,a:.06,d:.3,g:.75});debris(K,.9,.3,9,2000,.4);body(K,1.14,92,.16,1.5);cloth(K,1.14,.1,.7);I.toll(K,1.15,hz(midi('d3')),2,.42,{r:.9});K.n({t:1.2,f:[2200,3800,1500],q:.5,a:.15,h:.1,d:.6,g:.35})},2.4);
// 나타남
def('bb.6',2,.86,K=>{bsSand(K,0,.6,1.1);K.n({f:[260,900,1500],q:.8,a:.5,d:.15,g:1.5});rumble(K,0,60,.7,1);for(let k=0;k<5;k++)K.n({t:.06+k*.12,f:[500,1200,500],q:1.2,a:.05,d:.06,g:.9,p:k%2?.6:-.6});body(K,.85,150,.09,1.7);woody(K,.85,.06,300,1.3);iron(K,.852,262,.6,.8);low(K,.85,52,.25,.8)},.8);
def('bb.7',2,.86,K=>{gust(K,0,.6,900,1.4,0);[.06,.30,.52].forEach((t,k)=>bsFlap(K,t-.05,.9,k%2?.35:-.35));bsHit(K,.63,70,1.35);crack(K,.633,1100,.12,1,8);debris(K,.65,.2,7,900,.6);voice(K,{t:.83,f:[620,1500,1350,900],d:.5,v:'eia',z:.85,g:.5,b:.6,j:1.6,jr:70,rough:[38,.7],br:7000,r:.5,q:.7})},1);
def('bb.8',2.2,.86,K=>{K.n({t:.2,f:[300,1700,700],q:.7,a:.1,h:.1,d:.35,g:1.8});body(K,.24,110,.12,1.2);K.o({t:.22,f:[70,190,150],a:.1,h:.1,d:.4,g:.4,dr:2});for(let k=0;k<7;k++)iron(K,.38+k*.05+K.r()*.01,280+k*40+K.r()*120,.07,.45);bsHit(K,.74,88,1);iron(K,.742,165,.8,1.1)},1);
def('bb.9',2.1,.84,K=>{K.o({f:[48,62,96],w:'sawtooth',a:.42,d:.06,g:.55,lp:[150,700]});K.n({f:[240,1100],q:1.2,a:.42,d:.05,g:1});body(K,.1,80,.09,.9);body(K,.3,84,.09,1.1);wet(K,.48,1.6);bsHit(K,.50,92,1.15);K.o({t:.5,f:[420,1150,980],a:.03,h:.1,d:.5,g:.26,vib:[13,40],r:.6});K.o({t:.5,f:[445,1220,1040],a:.03,h:.1,d:.5,g:.18,r:.6})},1.4);
def('bb.10',2.9,.9,K=>{I.choir(K,0,hz(midi('d3')),.8,.3,{a:.4,r:.9});for(let k=0;k<7;k++)iron(K,.1+k*.07+K.r()*.01,190+k*26+K.r()*80,.09,.4);cloth(K,.46,.3,.9);body(K,.6,120,.08,1.1);body(K,.78,110,.08,1.1);K.n({t:.82,w:'lowpass',f:[260,1700,300],a:.07,d:.4,g:2.4});bsHit(K,.9,56,1.4);low(K,.9,38,.6,1.4);I.toll(K,.9,hz(midi('d2')),1.6,.4,{r:.8})},2);
// ── 73차 ── 1층 들판의 세 몬스터(디자인3팀 design/round16/fieldact). 때는 그 글의 표 그대로
// 슬라임: 길게 늘어나다 0.10초에 둘로 갈라져 튀고, 0.52초에 양쪽에서 톡 내려앉는다
def('fa.split',1.1,.62,K=>{K.n({f:[420,1500],q:2.2,a:.07,d:.03,g:1.3});K.o({f:[170,420],a:.06,d:.04,g:.5});K.n({t:.10,f:[2300,620],q:1,a:.0008,d:.05,g:2});body(K,.10,210,.06,1.5);wet(K,.105,1,-.4);wet(K,.125,1,.4);K.o({t:.12,f:[260,720],a:.02,d:.16,g:.4,p:-.4});K.o({t:.14,f:[300,820],a:.02,d:.16,g:.36,p:.4});[[.52,-.45,190],[.545,.45,225]].forEach(([t,p,f])=>{K.n({t,f:[1300,420],q:1.2,a:.001,d:.05,g:1.3,p});body(K,t,f,.05,.9);glug(K,t+.03,f*2,.5,p)})},.15);
// 늑대: 짧게 으르렁대며 뛴다. 무는 순간 이빨이 맞물리고, 고개를 흔드는 동안 그르렁거린다
[0,1].forEach(i=>def('fa.leap'+i,.7,.4,K=>{const q=1+i*.1;snarl(K,0,.16,1.5,400*q);K.n({t:.02,f:[480*q,1500*q,620],q:.9,a:.08,d:.16,g:1.3});for(let k=0;k<3;k++)K.n({t:k*.025,f:1700+k*200,q:2,a:.0006,d:.014,g:.7})},.15));
[0,1].forEach(i=>def('fa.bite'+i,.9,.8,K=>{const q=1+i*.08;s10Jaw(K,0,q,1.2);body(K,.004,170*q,.07,1.3);wet(K,.01,.5);for(let k=0;k<4;k++){const t=.07+k*.092;snarl(K,t,.09,4*(1-k*.15),330*q);K.n({t,f:[900,1900,900],q:1,a:.025,d:.05,g:2*(1-k*.15),p:k%2?.35:-.35})}},.15));
// ── 75차 ── 뿔토끼가 돌아섬(개발2팀 rabbit.js, 0.38초): 0~0.11 앞발로 버티며 미끄러지고, 0.28에 돌아서 딛는다
[0,1].forEach(i=>def('fa.turn'+i,.6,.5,K=>{const q=1+i*.1;K.n({f:[1700*q,700*q],q:1,a:.008,h:.05,d:.07,g:1.2});for(let k=0;k<7;k++)K.n({t:k*.015+K.r()*.006,f:1500*q+K.r()*1400,q:2,a:.0006,d:.01,g:.8*(1-k*.09),p:K.r()*.6-.3});
  K.n({t:.11,f:[500*q,1300*q,700*q],q:1,a:.07,d:.09,g:.5});[[.281,1,-.2],[.303,.8,.2]].forEach(([t,g,p])=>{body(K,t,175*q,.06,1.9*g,p);K.n({t,w:'lowpass',f:[2400,500],a:.001,d:.05,g:1.5*g,p});crack(K,t,1500*q,.03,.7*g,4)});debris(K,.3,.14,6,1700,.5)},.12));
// 독두꺼비: 부푼 턱이 꺼지며 퉤 뱉고, 0.75초 뒤 독이 철퍼덕 떨어져 보글거린다
def('fa.spit',.6,.6,K=>{for(let k=0;k<4;k++)K.n({t:k*.016,f:260+k*40,q:3,a:.002,d:.02,g:1.3});K.n({t:.05,f:[500,1900],q:1.2,a:.02,d:.05,g:1.7});body(K,.05,200,.06,1.3);wet(K,.06,1);K.o({t:.06,f:[180,420],a:.02,d:.1,g:.5})},.15);
def('fa.drop',1.5,.72,K=>{K.n({f:[1900,420],q:.8,a:.001,d:.11,g:2});body(K,0,150,.1,1.6);wet(K,.004,1.5);wet(K,.05,.8,.4);for(let k=0;k<5;k++)K.n({t:.08+K.r()*.2,f:900+K.r()*900,q:3,a:.001,d:.02,g:.8,p:K.r()*1.4-.7});for(let k=0;k<6;k++)glug(K,.22+k*.13+K.r()*.05,260+K.r()*200,1.8*(1-k*.1),K.r()*.8-.4);K.n({t:.06,w:'highpass',f:3800,a:.05,h:.3,d:.6,g:.55})},.2);
/*CALACTSND*/// ── 74차 ── 들판의 재앙 둘의 새 몸짓(디자인3팀 calact). 때는 그 글의 표 그대로
// 어미의 울음: t초부터 d초. 개구리 목의 드르륵이 부풀고, 가운데가 가장 크다
const momCry=(K,t,d,g,q=1)=>{const n=Math.round(d/.058);for(let k=0;k<n;k++){const e=Math.sin(Math.PI*(k+1)/(n+1)),x=t+k*d/n;K.n({t:x,f:(128+50*e)*q,q:2.4,a:.005,d:.05,g:4.6*e*g});K.n({t:x,f:(390+120*e)*q,q:3.5,a:.004,d:.038,g:4.2*e*g});K.n({t:x,f:1020*q,q:2,a:.003,d:.02,g:1.7*e*g})}};
// 어미가 못으로 돌아감: 0.02~0.60 길게 울고, 0.50 웅크려 0.70에 뛰고, 1.60에 물에 떨어지고, 2.45부터 거품, 끝에 새끼 하나
def('td.end',4.4,.95,K=>{momCry(K,.02,.62,2.6,.94);wet(K,.56,.7);body(K,.7,140,.1,1.3);K.n({t:.7,f:[420,1200,520],q:.9,a:.3,h:.2,d:.35,g:1.3});
  const t=1.6;body(K,t,100,.26,2.2);crack(K,t,800,.08,1.2,6);K.n({t,f:[1500,800,520],q:.5,a:.008,h:.14,d:.7,g:2.4});K.n({t:t+.02,f:3000,q:.6,a:.02,d:.45,g:.8});wet(K,t+.02,1.5);for(let k=0;k<18;k++)K.n({t:t+.25+K.r()*.7,f:800+K.r()*2000,q:2.6,a:.001,d:.03,g:.9*(1-k/22),p:K.r()*1.6-.8});
  for(let k=0;k<7;k++)glug(K,2.45+k*.11+K.r()*.04,300-k*16,1.1*(1-k*.09),K.r()*.9-.45);kid(K,3.25,600,6,.6,.1)},.8);
// 골렘이 다 선 뒤 두 팔을 벌리고 포효한다(첫 공격 0.92초 전부터, 가장 큰 때는 0.68~0.32초 전)
def('dm.wake',1.7,.95,K=>{K.n({f:[300,900],q:.9,a:.14,d:.06,g:1.2});warden(K,.06,.78,185,450,25,1.3);warden(K,.08,.74,280,720,33,.85);K.n({t:.05,f:[420,1250,420],q:.9,a:.2,h:.3,d:.28,g:1.4,r:.5});body(K,.2,110,.2,1.1);iron(K,.2,147,.7,.7);debris(K,.3,.6,12,1000,.5)},.9);
// ── 77차 ── 남은 네 직업(디자인2팀 jobfeel/남은네직업-때.md). 있던 소리에 그림의 물건 소리를 그림의 때에 얹는다
const jhAdd=(l,len,f)=>l.split(' ').forEach((n,i)=>{const q=S[n];if(!q||q.jh)return;const a=q.fn;q.jh=1;q.fn=K=>{a(K);f(K,i)};q.len=Math.max(q.len,len)});
// 그림자 사수: 뿔활이 삐걱이며 당겨지고, 까마귀가 울며 날아가 0.2초에 박혀 떤다
jhAdd('j.shadow1.c',2.6,K=>{for(let k=0;k<11;k++){const u=k/11;creak(K,.06+u*.78+K.r()*.02,300+u*190,4,.5+u*1.1)}});
jhAdd('j.shadow1.e',1.8,K=>{warden(K,.03,.2,1050,1850,70,1.5);warden(K,.27,.13,980,1720,70,.7);jfWing(K,.02,.7,-.2);jfWing(K,.12,.5,.25);body(K,.2,176,.06,1.3);woody(K,.2,.04,360,1.3);for(let k=0;k<8;k++)K.n({t:.225+k*.031,f:430,q:3,a:.002,d:.014,g:1.1*(1-k/9)})});
// 무쇠 덫: 용수철이 튕기고 0.10초에 큰 턱이 철컥 물린다. 0.78초에 땅 밑으로 꺼진다
jhAdd('jx.shadow2.e',1.7,K=>{creak(K,0,620,6,1.4);K.n({t:.02,f:[700,2400],q:1.2,a:.06,d:.02,g:1.5});const t=.1;tick(K,t,2);K.n({t,f:3100,q:.9,a:.0004,d:.016,g:3.2});iron(K,t,236,.2,3.4);iron(K,t+.004,371,.13,2.6);body(K,t,104,.17,2.8);body(K,t+.003,228,.09,2);low(K,t,50,.22,1);iron(K,t+.062,290,.1,1.3);body(K,t+.062,180,.04,1);for(let k=0;k<5;k++)gunMech(K,t+.12+k*.045,1500-k*130,.5*(1-k*.15));K.n({t:.78,w:'lowpass',f:[620,180],a:.05,d:.24,g:.6});debris(K,.78,.25,8,800,.3)});
// 파괴자: 집채만 한 돌망치가 박힌다. 솟는 돌판은 jhPlate가 마디마다 더 크게 낸다
jhAdd('j.crusher1.e',2.1,K=>{slab(K,0,136,2.2);body(K,.001,62,.2,1.6);K.n({f:[1400,300],q:.8,a:.0008,d:.12,g:2});slab(K,.055,220,1,.3)});
[0,1,2,3].forEach(i=>def('jh.plate'+i,.9,[.5,.62,.75,.9][i],K=>{const q=1-i*.08;K.n({f:[380*q,900*q],q:1,a:.025,d:.04,g:1.5});slab(K,.02,250*q,1.6);body(K,.02,122*q,.1+i*.02,1.7);crack(K,.02,1200,.06+i*.02,1,7+i*2);debris(K,.06,.3+i*.06,6+i*3,900,.5)},.25));
// 거인의 발: 넓은 돌바닥이 눌리고 발가락 셋이 잇달아 닿는다. 0.34초 뒤 땅으로 꺼진다
jhAdd('jx.crusher3.e0 jx.crusher3.e1 jx.crusher3.e2 jx.crusher3.e3',1.5,(K,i)=>{const v=.8+i*.25,q=1-i*.08;slab(K,0,150*q,2*v);body(K,.001,66*q,.17+i*.04,1.5*v);K.n({w:'lowpass',f:[900,160],a:.001,d:.16+i*.05,g:1.8*v});[.028,.05,.075].forEach((t,k)=>slab(K,t,230*q+k*36,.8*v,(k-1)*.3));K.n({t:.34,f:[420,170],q:.9,a:.05,d:.24,g:.35*v});debris(K,.36,.3,6+i*3,700,.2*v)});
let jhN=0;const jhPlate=(id,w,o)=>{if(w==='c'){if(id==='crusher')warm([0,1,2,3].map(i=>'jh.plate'+i));if(id==='grove')warm(['jh.tree0','jh.tree1']);return}if(id!=='crusher')return;if(w==='e')jhN=0;else if(w==='h')p('jh.plate'+Math.min(3,jhN++),{...o,gap:.04,late:.15})};
// 숲의 인도자: 굵은 뿌리가 땅을 뚫고, 큰 나무가 걸을 때만 쿵. 가시 숲은 줄기가 휘감기며 가시가 드르륵 긁는다
jhAdd('j.grove1.e',1.9,K=>{for(let k=0;k<5;k++){const t=.01+k*.045;woody(K,t,.07,170+k*34,1.5);body(K,t,118+k*12,.06,.9)}slab(K,0,190,1.1);debris(K,.06,.5,12,800,.6)});
[0,1].forEach(i=>def('jh.tree'+i,.7,.5,K=>{const q=i?1.1:1;body(K,0,92*q,.13,1.8);K.n({f:380*q,q:1.2,a:.002,d:.06,g:1.5});woody(K,.01,.09,210*q,.8);creak(K,.1,340*q,5,.6);leafy(K,.04,.28,.8)},.15));
jhAdd('jx.grove2.c',1.5,K=>{[.05,.21,.37].forEach((t,k)=>{creak(K,t,420+k*70,7,1.5);for(let j=0;j<9;j++)K.n({t:t+.02+j*.011,f:2500+j*170+k*200,q:5,a:.0005,d:.009,g:1.5*(1-j/12),p:(j%2?1:-1)*.35});K.n({t:t+.01,f:[900,2600],q:1.3,a:.035,d:.03,g:1.2})})});
// 난전의 무법자: 심지가 타고, 다이너마이트는 종이통이 찢기며 터진다. 화약통은 0.44초에 널빤지와 쇠테가 떨어져 구른다
jhAdd('jx.outlaw1.c',.9,K=>{for(let k=0;k<30;k++)K.n({t:.05+k*.02+K.r()*.008,f:3600+K.r()*2200,q:1.8,a:.0006,d:.012,g:1.1*(.5+K.r()*.7),p:K.r()-.5});K.n({t:.06,w:'highpass',f:4200,a:.05,h:.35,d:.15,g:.5})});
jhAdd('jx.outlaw1.h0 jx.outlaw1.h1 jx.outlaw1.h2',.9,(K,i)=>{const q=1+(i-1)*.07;body(K,0,98*q,.13,1.7);K.n({f:1250*q,q:.7,a:.0005,d:.035,g:2.4});for(let k=0;k<6;k++)K.n({t:.06+k*.03,f:2100+K.r()*1500,q:1.6,a:.002,d:.016,g:.5})});
const jhHoop=(K,t,f,g,p)=>{let x=t,d=.13;for(let k=0;k<8;k++){const v=g*(1-k*.11);iron(K,x,f*(1+k*.008),.085,v);K.n({t:x,f:f*2.2,q:3,a:.0005,d:.012,g:v*1.1,p});x+=d;d*=.8}};
jhAdd('jx.outlaw2.e',2.4,K=>{const t=.44;[0,.05,.13,.19].forEach((d,k)=>{const g=.62*(1-k*.16);woody(K,t+d,.035,330+k*85,1.5*g);body(K,t+d,190+k*22,.05,1.3*g);K.n({t:t+d,f:900+k*160,q:1.4,a:.0006,d:.025,g:1.5*g,p:(k%2?1:-1)*.4})});jhHoop(K,t,760,.85,.4);jhHoop(K,t+.07,1010,.6,-.4)});
jhAdd('jx.outlaw3.c',1.8,K=>{K.n({t:.06,w:'lowpass',f:[1100,240],a:.008,d:.3,g:2});K.n({t:.08,f:[800,1500],q:.7,a:.12,d:.5,g:.9})});
// 연막 속의 커다란 권총 둘. 4초 동안 이어지므로 묵직하되 작게
[0,1].forEach(i=>def('jx.outlaw3.s'+i,.7,.5,K=>{const q=i?1.12:1;K.n({f:2500*q,q:.8,a:.0004,d:.012,g:2.3});body(K,0,138*q,.09,1.9);body(K,.002,290*q,.045,1.2);K.n({f:[2100*q,420*q],q:.7,a:.0006,d:.09,g:1.9});K.n({t:.02,f:[700,300],q:.8,a:.01,d:.16,g:.6,r:.3});gunMech(K,.1,1400*q,.8)},.2));
// 걷는 숲의 나무가 발을 디딜 때(x, y는 나와의 거리)
let jhTr=0;const treeStep=o=>{p('jh.tree'+(jhTr^=1),{gap:.14,late:.06,...o});return true};
// ── 80차 ── 재앙의 미리 알리는 소리(mr.g 골렘, mr.m 어미)와 비틀거림. 저마다 박자가 다르다. 길이는 알림과 같아 끝나는 순간이 곧 닿는 때
// 몰림 = 점점 빨라지는 발 구르기 / 멀리 = 마디마다 돌이 맞물려 뻗는 드르륵 / 늦은 주먹 = 고른 셋을 세고 숨을 참음 / 길목 = 양쪽을 번갈아 두드림
def('mr.g.crowd',3.15,.9,K=>{let t=0,s=.62;for(let k=0;t<2.95;k++,t+=s,s=Math.max(.11,s*.8)){const u=t/3;thump(K,t,92+u*34,1.1+u*.7,1.2);if(k<5)slab(K,t+.004,230+k*18,.8);debris(K,t+.02,.14,4,900,.5)}rumble(K,.3,82,2.75,.5);K.n({t:1.2,f:[130,360],q:1,a:1.7,d:.1,g:1.5})},.35);
def('mr.g.far',3.15,.78,K=>{for(let k=0;k<26;k++){const t=.02+2.7*Math.pow(k/26,.9),f=300*Math.pow(2,k/15);slab(K,t,f,.75+k*.016);crack(K,t,f*4.2,.02,.9,2);iron(K,t+.004,f*1.5,.05,.28)}dmGrind(K,.05,2.7,300,1150,.5);K.n({t:2.72,f:[500,2100],q:1,a:.34,d:.07,g:2})},.3);
def('mr.g.early',3.85,.97,K=>{[0,.72,1.44].forEach((t,k)=>{body(K,t,210,.1,2);slab(K,t,400,1.3);iron(K,t,392,.34,.8);tick(K,t,1)});for(let k=0;k<5;k++){creak(K,2.2+k*.3+(k===4?.06:0),190+k*26,11,1+.16*k);K.n({t:2.2+k*.3,f:[300,380],q:3,a:.05,d:.1,g:.6})}debris(K,2.3,1.3,9,1300,.35);K.n({t:3.44,f:[420,1700],q:.9,a:.33,d:.05,g:1.6})},.3);
def('mr.g.side',3.15,1,K=>{for(let k=0;k<5;k++){const t=k*.56,p=k%2?.75:-.75,f=k%2?330:235;[0,.13].forEach(x=>{K.n({t:t+x,f:f*2.6,q:2.2,a:.0006,d:.05,g:2.3,p});K.n({t:t+x,f,q:1.6,a:.001,d:.1,g:2.6,p});K.n({t:t+x,w:'highpass',f:3000,a:.0004,d:.009,g:.8,p})});body(K,t,f*.5,.08,.6);for(let j=0;j<7;j++)K.n({t:t+.2+j*.035,f:700+K.r()*900,q:2,a:.001,d:.02,g:.5,p})}K.n({t:2.72,f:[260,900],q:1,a:.38,d:.06,g:1.8})},.25);
// 어미: 몰림 = 목에 차오르는 보글거림 / 멀리 = 세 번 날름거림 / 배 밑 = 끊기지 않고 한 번에 길게 부푸는 숨
const mrBub=(K,t,f,g,p=0)=>{K.o({t,f:[f,f*1.9],a:.004,d:.05,g:g*.5,p});K.n({t,f:[f*1.5,f*2.6],q:4,a:.004,d:.045,g:g*1.5,p})};
def('mr.m.crowd',2.65,.8,K=>{let t=0;for(let k=0;t<2.3;k++){const u=t/2.3;mrBub(K,t,190+u*330+K.r()*70,.9+u*.9,K.r()*.8-.4);if(k%3===0)wet(K,t,.35+u*.4);t+=.15-.105*u}K.n({t:.3,f:[200,620],q:1.2,a:1.9,d:.1,g:1.5});K.n({t:2.3,f:[900,300],q:1,a:.2,d:.08,g:2});body(K,2.3,150,.1,1.2)},.3);
def('mr.m.far',2.65,.74,K=>{[0,.8,1.6].forEach((t,j)=>{const p=[0,.65,-.65][j];for(let k=0;k<11;k++)K.n({t:t+.36*Math.pow(k/11,.8),f:700+k*150+j*120,q:3.4,a:.0015,d:.022,g:1+k*.12,p});K.n({t:t+.02,f:[500,2300],q:1.3,a:.32,d:.05,g:1.6,p});K.n({t:t+.38,f:2900,q:1,a:.0005,d:.02,g:2.2,p});wet(K,t+.385,1,p)});K.n({t:2.28,f:[400,1900],q:1,a:.3,d:.05,g:1.9})},.2);
def('mr.m.near',2.65,.84,K=>{K.n({f:[190,420,1150],q:.9,a:2.1,d:.1,g:3});K.n({w:'lowpass',f:[160,300,520],a:2,d:.14,g:2.6});for(let k=0;k<70;k++){const u=k/70;K.n({t:.05+u*2.15,f:118+u*96,q:3,a:.01,d:.04,g:(.5+u*1.7)*2});K.n({t:.05+u*2.15,f:(118+u*96)*3.1,q:3,a:.006,d:.03,g:(.3+u)*1.1})}K.n({t:2.28,f:[1300,300],q:.9,a:.14,d:.16,g:1.8});body(K,2.22,96,.16,1.6)},.25);
def('mr.hit.crowd',1.6,.95,K=>{body(K,0,104,.2,2);low(K,0,52,.25,.7);K.n({f:[2600,420],q:.8,a:.001,d:.24,g:2.2});wet(K,.004,1.7);for(let k=0;k<14;k++)mrBub(K,.1+k*.05+K.r()*.03,300+K.r()*500,.8*(1-k/16),K.r()*1.4-.7)},.35);
def('mr.hit.far',1,.95,K=>{[0,.045,.09].forEach((t,k)=>{const p=[0,.6,-.6][k];K.n({t,f:2100-k*260,q:.9,a:.0005,d:.035,g:2.6,p});body(K,t,190-k*18,.08,1.5);wet(K,t+.01,1.2,p)});K.n({t:.12,f:[1300,500],q:1.4,a:.02,d:.2,g:1.1})},.25);
def('mr.hit.near',1.8,1,K=>{thump(K,0,84,1.9,1.8);K.n({f:[1500,300],q:.7,a:.001,d:.3,g:1.9});wet(K,.01,1.5);debris(K,.06,.5,12,900,.8);[.16,.3,.41].forEach((t,k)=>body(K,t,130-k*12,.08,.8-.2*k))},.45);
// 비틀거림 2.6초: 셋이 함께 쓰는 첫 음(빈틈의 유리 세 음)은 보스의 빈틈과 같다. 골렘은 좌우로 기우뚱, 어미는 물주머니처럼 출렁
def('mr.reel.g',2.75,.95,K=>{thump(K,0,104,1.5,1.4);crack(K,0,1400,.16,1.5,12);bmFree(K,.14);[.5,1.08,1.66].forEach((t,k)=>{const p=k%2?.6:-.6,v=1-k*.18;for(let j=0;j<12;j++)K.n({t:t+j*.026,f:(k%2?330:250)*(1+j*.025),q:3,a:.002,d:.028,g:3*v*Math.sin(Math.PI*(j+1)/13),p});body(K,t+.34,112-k*8,.13,2.2*v);K.n({t:t+.34,f:560,q:1.3,a:.001,d:.06,g:1.5*v,p});for(let j=0;j<6;j++)K.n({t:t+.38+K.r()*.14,f:900+K.r()*1500,q:2.6,a:.0006,d:.025,g:.9*v,p})});dmGrind(K,2.2,.24,210,420,.7);thump(K,2.46,96,1,1)},.4);
def('mr.reel.m',2.75,.92,K=>{wet(K,0,1.7);body(K,0,128,.16,1.8);K.n({f:[2200,700],q:.8,a:.002,d:.2,g:1.5});bmFree(K,.14);[.48,.9,1.3,1.68,2.02].forEach((t,k)=>{const p=k%2?.55:-.55,v=1-k*.14;K.n({t,f:[230,430,210],q:2.4,a:.07,h:.03,d:.16,g:3.6*v,p});body(K,t+.1,126+k*5,.09,1.6*v);wet(K,t+.13,.75*v,p)});for(let k=0;k<12;k++){const e=Math.sin(Math.PI*(k+1)/13);K.n({t:.62+k*.07,f:430-k*17,q:4,a:.004,d:.045,g:1.7*e});K.n({t:.62+k*.07,f:1000-k*30,q:3,a:.003,d:.025,g:.8*e})}},.35);
// ── 80차 ── 3~5층의 꾀(tk.<층>): 목소리는 층마다, 박자는 꾀마다. laugh 짧은 웃음 넷 / call 올려 부름 둘 / reply 뒤에서 내려 답함 / hop 뒤로 폴짝 / leap 함께 뛰어듦 / trip 헛디뎌 넘어짐 / bump 둘이 부딪힘
const tkVo={3:(K,t,f,d,g,p=0)=>{warden(K,t,d,f,f*2.7,58,g*.9);K.n({t,f:[f*2,f*4.2],q:1.1,a:d*.3,d:d*.6,g:g*1.1,p});K.n({t,w:'highpass',f:3600,a:.01,d:d*.5,g:g*.3,p})},
 4:(K,t,f,d,g,p=0)=>{const n=Math.max(2,Math.round(d/.05));for(let k=0;k<n;k++)mrBub(K,t+k*d/n,f*(.72+.1*Math.sin(k*2)),g*1.5,p);warden(K,t,d,f*.75,f*1.9,40,g*.75)},
 5:(K,t,f,d,g,p=0)=>{warden(K,t,d,f*1.15,f*2.5,82,g);snarl(K,t,d,g*.7,f*1.3);bmEmber(K,t,d+.05,Math.ceil(d*26),g*.9)}};
const tkF={3:620,4:470,5:540};
[3,4,5].forEach(f=>{const V=tkVo[f],F=tkF[f];
def('tk.laugh'+f,1,.95,K=>{[0,.14,.28,.45].forEach((t,k)=>V(K,t,F*[1.25,1.12,1,1.42][k],k===3?.2:.09,[1.3,1.2,1.1,1.5][k]))},.12);
def('tk.call'+f,.75,.95,K=>{V(K,0,F*.85,.16,1.3);V(K,.24,F*1.35,.26,1.6);body(K,.5,150,.06,.8)},.12);
def('tk.reply'+f,.75,.64,K=>{V(K,0,F*1.5,.13,1.3);V(K,.18,F*1.02,.28,1.5)},.2);
def('tk.hop'+f,.7,.58,K=>{thump(K,0,165,.7,.6);K.n({f:[600,2000,1100],q:1.1,a:.06,d:.16,g:1.5});V(K,.1,F*1.5,.09,1);V(K,.23,F*1.3,.08,.9);thump(K,.27,190,.4,.4)},.08);
def('tk.leap'+f,1.05,.72,K=>{V(K,0,F,.3,1.2,-.5);V(K,.05,F*1.24,.3,1.2,.5);for(const p of[-.6,.6])K.n({t:.1,f:[400,1900],q:1,a:.72,d:.08,g:1.7,p})},.12);
def('tk.trip'+f,1.35,.84,K=>{K.n({f:2300,q:.8,a:.0006,d:.022,g:1.5});skid(K,0,.24,1.1);thump(K,.2,140,1.3);V(K,.04,F*1.5,.12,1.3);V(K,.3,F*.95,.34,1.4);debris(K,.22,.3,8,1400,.6);[['e5',.34],['a5',.43],['e6',.52]].forEach(([n,t])=>stGlass(K,t,n,1.2,.9))},.15);
def('tk.bump'+f,1.5,.94,K=>{for(const[t,q,p]of[[0,150,-.3],[.03,122,.3]]){body(K,t,q,.14,2);K.n({t,f:760,q:1.1,a:.0007,d:.05,g:2.5,p})}tick(K,0,1.1);woody(K,.004,.03,460,1.4);V(K,.1,F*1.3,.14,1.2,-.6);V(K,.2,F*.9,.3,1.3,.6);thump(K,.3,128,1);thump(K,.42,112,.9);debris(K,.3,.35,9,1200,.6);[['e5',.34],['a5',.43],['e6',.52]].forEach(([n,t])=>stGlass(K,t,n,1.3,.9))},.18)});
// ── 81차 ── 들판의 꾀. 뿔토끼: call 쿵쿵 발 구름과 콧김 / aim 양쪽에서 점점 빨라지는 발길질(0.95초) / run 맞달림 / bump 뿔끼리 부딪힘. 늑대: call 짧은 울음 / growl 돌며 으르렁 / leap 앞뒤에서 덮침(1.1초) / bump 깨갱 / rush 나머지가 몰려듦
const tkGlass=(K,t,g=1.3)=>[['e5',0],['a5',.09],['e6',.18]].forEach(([n,d])=>stGlass(K,t+d,n,g,.9)),tkYip=(K,t,f,g,p)=>{K.o({t,w:'triangle',f:[f,f*1.5,f*.8],a:.008,h:.02,d:.1,g:g*.8,p});K.n({t,f:[f*2,f*3,f*1.7],q:4,a:.006,d:.11,g:g*1.5,p})};
def('tk.callrab',.95,.95,K=>{[0,.2].forEach((t,k)=>{thump(K,t,118-k*10,1.5,1.1);K.n({t,f:620,q:1.2,a:.001,d:.05,g:1.6});debris(K,t+.01,.12,5,1400,.6)});K.n({t:.44,f:[1500,700],q:1,a:.03,d:.17,g:1.9});K.n({t:.44,w:'highpass',f:2800,a:.02,d:.12,g:.5})},.12);
def('tk.aimrab',1.05,.72,K=>{let s=.2;for(let t=0,k=0;t<.93;k++){for(const p of[-.75,.75]){const x=t+(p>0?.028:0),u=t/.95;K.n({t:x,f:[1300+u*900,520],q:1.2,a:.002,d:.05,g:1.3+u,p});K.n({t:x,f:210+u*60,q:1.6,a:.001,d:.05,g:1.5+u,p});for(let j=0;j<3;j++)K.n({t:x+.01+j*.012,f:1900+K.r()*1300,q:2,a:.0006,d:.012,g:.6+u*.5,p})}t+=s;s=Math.max(.07,s*.84)}},.1);
def('tk.runrab',.55,.68,K=>{for(let k=0;k<9;k++){const t=k*.045;for(const q of[-1,1]){const p=q*.8*(1-k/8);K.n({t:t+(q>0?.02:0),f:190+k*12,q:1.5,a:.001,d:.04,g:1.9,p});K.n({t:t+(q>0?.02:0),f:1100+k*90,q:1.2,a:.001,d:.025,g:1.2,p})}}K.n({f:[500,2000],q:1,a:.33,d:.05,g:1.9})},.1);
def('tk.bumprab',1.6,.98,K=>{tick(K,0,1.5);woody(K,0,.05,640,2.2);woody(K,.018,.05,520,1.9);body(K,0,172,.13,2);K.n({f:1250,q:1.4,a:.0005,d:.05,g:2.6});crack(K,.004,2100,.06,1.2,7);tkYip(K,.1,760,1.1,-.5);tkYip(K,.17,690,1.1,.5);thump(K,.32,136,1.1);thump(K,.42,122,1);debris(K,.3,.35,10,1400,.7);tkGlass(K,.24)},.18);
def('tk.callwolf',1.25,.9,K=>{for(const[t,f,g,p]of[[0,410,1,-.25],[.16,530,.6,.4]]){K.o({t,w:'triangle',f:[f*.8,f*1.3,f*1.34,f*1.25,f*.85],a:.09,h:.45,d:.3,g:g*.9,p});K.n({t,f:[f*.8,f*1.3,f*1.34,f*1.25,f*.85],q:9,a:.09,h:.45,d:.3,g:g*3,p});K.n({t,f:[f*2,f*3.1,f*3.2,f*2],q:5,a:.1,h:.35,d:.25,g:g*1.1,p})}},.4);
[0,1,2].forEach(i=>def('tk.growlwolf'+i,.6,.5,K=>{const q=[1,1.14,.9][i];growl(K,0,.44,1.1);snarl(K,.02,.4,1.5,330*q);K.n({t:.05,f:900*q,q:2,a:.12,d:.22,g:.7})},.08));
def('tk.leapwolf',1.15,.8,K=>{for(const p of[-.7,.7]){const t=p>0?.07:0;for(let x=0;x<.3;x+=.024)K.n({t:t+x,f:420+K.r()*80,q:2,a:.002,d:.02,g:2.1,p});K.n({t:t+.05,f:1150,q:2.4,a:.06,d:.2,g:1.6,p});K.n({t:.3,f:[420,1900],q:1,a:.72,d:.06,g:1.9,p})}thump(K,.02,150,.9)},.12);
def('tk.bumpwolf',1.5,.96,K=>{tick(K,0,1);for(const[t,f,p]of[[0,146,-.3],[.03,120,.3]]){body(K,t,f,.14,2);K.n({t,f:700,q:1.1,a:.0008,d:.055,g:2.3,p})}[[.07,880,-.6],[.19,780,.6],[.3,700,-.5]].forEach(([t,f,p])=>tkYip(K,t,f,1.5,p));thump(K,.34,126,1);debris(K,.3,.3,8,1100,.6);tkGlass(K,.26)},.18);
def('tk.rushwolf',.8,.62,K=>{for(let k=0;k<16;k++){const t=.02+k*.034,p=(K.r()*1.6-.8)*(1-k/16);K.n({t,f:180+K.r()*80,q:1.6,a:.001,d:.045,g:1.5,p});K.n({t,f:1200+K.r()*900,q:1.3,a:.001,d:.02,g:.8,p})}snarl(K,.1,.2,1,380);snarl(K,.34,.2,1,460)},.1);
// ── 78차 ── 3층과 4층의 하드(개발4팀 grade3·grade4)와 고블린 혼석(개발2팀 gobsoul)
// 포자: 내려앉음(seed), 옆으로 번지기 0.4초 앞(creep), 뿌린 몬스터를 잡아 번지기가 멎음(still)
[0,1].forEach(i=>def('sp.seed'+i,.5,.36,K=>{wet(K,0,.7);K.n({f:[700+i*120,260],q:.9,a:.005,d:.13,g:1.6});K.n({t:.03,f:[2600,4200],q:.9,a:.05,d:.2,g:.5})},.12));
def('sp.creep',.6,.5,K=>{for(let k=0;k<13;k++){const u=k/13,t=.4*Math.pow(u,.7);creak(K,t,420+u*520,2,.9+u*.8);if(k%3===0)wet(K,t,.35+u*.3,k%2?.3:-.3)}K.n({f:[300,1500],q:1,a:.38,d:.05,g:1.3})},.12);
def('sp.still',1.3,.7,K=>{const t=.14;K.n({t,f:[1900,320],q:.9,a:.03,h:.14,d:.5,g:1.7});K.n({t,w:'highpass',f:[4800,2200],a:.02,d:.45,g:.4});for(let k=0;k<14;k++)K.n({t:t+.06+k*.036+K.r()*.02,f:1700-k*80+K.r()*500,q:3,a:.0006,d:.014,g:1.1*(1-k/17),p:K.r()-.5});woody(K,t+.34,.05,520,1.9);body(K,t+.34,210,.05,.8);woody(K,t+.52,.06,390,2.1);body(K,t+.52,160,.07,1)},.25);
// 번지는 뿌리: 땅 밑의 신음(root), 마디마다 파고드는 소리가 높아지며 다가옴(burrow0~5), 0.7초 뒤 솟음(thrust)
def('rt.root',1.5,.8,K=>{body(K,0,72,.24,1.7);low(K,0,42,.4,.8);for(let k=0;k<26;k++){const u=k/26;K.n({t:.02+u*.85+K.r()*.012,f:190+90*Math.sin(u*3.1),q:3.5,a:.004,d:.03,g:1.9*Math.sin(Math.PI*(u*.9+.1))})}woody(K,.1,.55,170,1);debris(K,.05,.8,16,760,.7)},.35);
for(let i=0;i<6;i++)def('rt.burrow'+i,.5,[.5,.54,.58,.63,.68,.74][i],K=>{const q=1+i*.09;for(let k=0;k<5;k++){body(K,k*.045,92*q+k*5,.05,1.1+k*.12);K.n({t:k*.045,f:330*q,q:1.6,a:.003,d:.035,g:1.5})}creak(K,.05,360*q,7,1);debris(K,.02,.24,7,900*q,.6)},.12);
[0,1].forEach(i=>def('rt.thrust'+i,.9,.86,K=>{const q=i?1.1:1;tick(K,0,.9);body(K,0,112*q,.13,1.8);woody(K,0,.1,230*q,1.7);crack(K,.002,1350*q,.08,1.3,9);K.n({f:[420,1500],q:1,a:.012,d:.07,g:1.6});debris(K,.05,.35,10,950,.6)},.2));
// 물길: 0.45초 차오른 뒤 흐름(go, 온 방은 tide), 거꾸로 돎(turn), 낸 몬스터를 잡아 멎음(calm), 물기둥(spout)
const flBub=(K,t,d,n,g)=>{for(let k=0;k<n;k++)K.n({t:t+d*k/n+K.r()*.04,f:[420+K.r()*500,900+K.r()*700],q:5,a:.006,d:.03,g:g*(.5+K.r()*.6),p:K.r()*1.2-.6})};
def('fl.go',2.7,.44,K=>{for(let k=0;k<4;k++)glug(K,.02+k*.1,220+k*55,.9);K.n({f:[260,900],q:1,a:.42,d:.06,g:1.4});for(let k=0;k<9;k++){const t=.4+k*.22;K.n({t,f:[620+(k%3)*90,980,640],q:.8,a:.1,h:.08,d:.16,g:1.3,p:k%2?.3:-.3});K.n({t,f:[1900,2700,1900],q:.8,a:.1,h:.06,d:.16,g:.5})}flBub(K,.4,1.95,34,.8)},.12);
def('fl.tide',4.9,.72,K=>{body(K,0,66,.3,1.5);low(K,0,40,.5,.8);for(let k=0;k<5;k++)glug(K,.02+k*.085,150+k*40,1.3);K.n({f:[150,700],q:.9,a:.44,d:.08,g:2});for(let k=0;k<15;k++){const t=.4+k*.28;K.n({t,w:'lowpass',f:[340,620,360],a:.14,h:.1,d:.2,g:1.6});K.n({t,f:[560+(k%3)*120,1050,600],q:.8,a:.13,h:.1,d:.2,g:1.2,p:k%2?.45:-.45});K.n({t,f:[2000,2900,2000],q:.8,a:.13,d:.22,g:.45})}flBub(K,.4,4,56,.9)},.25);
def('fl.turn',.9,.6,K=>{K.n({f:[1500,260],q:1.1,a:.02,d:.26,g:1.7});for(let k=0;k<4;k++)glug(K,.14+k*.06,420-k*60,1.1);K.n({t:.3,f:[260,1700,800],q:.9,a:.14,h:.04,d:.22,g:2});body(K,.44,120,.1,1)},.15);
def('fl.calm',1,.45,K=>{K.n({f:[1100,240],q:.9,a:.01,d:.38,g:1.5});[0,.17,.33,.46].forEach((d,k)=>K.o({t:.14+d,f:[700+k*130,1150+k*160],a:.002,d:.05,g:.5-k*.08}));glug(K,.05,300,.8)},.25);
[0,1].forEach(i=>def('fl.spout'+i,1,.74,K=>{const q=i?1.1:1;body(K,0,104*q,.14,1.8);K.n({f:[300*q,2200],q:.8,a:.03,h:.04,d:.16,g:2.1});K.n({t:.02,w:'highpass',f:2800,a:.03,d:.24,g:.7});for(let k=0;k<12;k++)wet(K,.16+k*.032+K.r()*.02,.34*(1-k/15),K.r()-.5)},.2));
// 고블린 혼석: 놀림당한 무리가 성이 남(mad, 넷까지 겹침), 끝에 서로 부딪힘(crash0 약하게, 1 비틀거림까지)
[0,1].forEach(i=>def('gb.mad'+i,.7,.44,K=>{const n=i?4:2;for(let k=0;k<n;k++){snarl(K,k*.06+K.r()*.02,.2+k*.03,1,[300,420,250,360][k]);warden(K,.03+k*.07,.16,[620,800,540,700][k],[1300,1650,1150,1450][k],55,.8)}K.n({t:.02,f:620,q:1.5,a:.001,d:.05,g:1})},.1));
[0,1].forEach(i=>def('gb.crash'+i,1.1,.8,K=>{[0,.035,.08].forEach((t,k)=>{body(K,t,150-k*18,.1,1.7-k*.3);K.n({t,f:720-k*90,q:1.2,a:.0008,d:.045,g:2-k*.4,p:(k-1)*.4})});tick(K,0,.9);woody(K,.004,.03,480,1.3);crack(K,.01,1500,.05,1,5);snarl(K,.1,.12,.7,520);debris(K,.06,.25,6,1100,.5);if(i)[0,.11,.23,.36].forEach((d,k)=>{const f=[1480,1175,1320,1047][k];K.o({t:.22+d,f:[f,f*.94],a:.004,d:.07,g:.34-k*.05,p:k%2?.5:-.5})})},.15));
// ── 79차 ── 5층의 하드(개발4팀 grade5). 불씨: 붙음(give), 타들어 감(fuse, 3초 가운데 끝 0.9초는 다급하게), 떨어뜨림(drop), 터짐(blow)
def('em.give',.9,.66,K=>{K.n({f:2600,q:1.2,a:.0005,d:.02,g:2});K.n({t:.01,f:[500,2400,900],q:.8,a:.05,h:.02,d:.2,g:2});flameUp(K,.02,.34,.9);body(K,0,190,.06,1);for(const[t,f]of[[.05,880],[.15,932]])ringy(K,t,[f,f*1.5],18,.07,1.6)},.12);
def('em.fuse',3.1,.66,K=>{for(let k=0;k<70;k++){const t=3*Math.pow(k/70,.85);K.n({t,f:1600+K.r()*2600,q:2.2,a:.0006,d:.011+K.r()*.01,g:.7+t*.3,p:K.r()*.8-.4})}for(let k=0;k<8;k++)K.n({t:k*.37,f:[700+k*60,1100+k*80],q:.8,a:.16,h:.06,d:.18,g:.5+k*.05});for(let k=0,t=2.1,s=.17;t<2.98;k++,t+=s,s=Math.max(.055,s*.86)){K.n({t,f:1500+k*70,q:4,a:.0006,d:.022,g:2.1+k*.08});body(K,t,210+k*9,.03,.9)}},.05);
def('em.drop',.7,.5,K=>{body(K,0,170,.06,1.1);K.n({f:[1500,500],q:1,a:.002,d:.07,g:1.3});for(let k=0;k<9;k++)K.n({t:.06+k*.05,f:1700+k*190,q:3,a:.0006,d:.016,g:1+k*.12});K.n({t:.08,f:[420,1900],q:1,a:.42,d:.04,g:1.2})},.1);
def('em.blow',1.6,.95,K=>{tick(K,0,1.4);body(K,0,96,.2,2.1);body(K,.003,214,.11,1.5);low(K,0,46,.3,.8);K.n({f:[3800,420],q:.6,a:.001,d:.28,g:1.9});flameUp(K,.03,.5,1.5);crack(K,.003,1700,.12,1.3,12);for(let k=0;k<9;k++)K.n({t:.16+k*.05+K.r()*.03,f:2200+K.r()*2200,q:2,a:.0006,d:.014,g:.8*(1-k/11),p:K.r()*1.4-.7})},.45);
// 그림자 사냥: 솟구침(up), 머리 위의 날갯짓(wing), 내리꽂음(dive 0.34초), 땅에 닿음(land). 날갯짓이 멎은 뒤 불이 켜지는 포효가 나면 진짜, 바람 빠지는 소리면 거짓
const shWing=(K,t,g,q=1)=>{K.n({t,w:'lowpass',f:[150*q,520*q,200*q],a:.07,h:.02,d:.15,g:2.8*g});K.n({t:t+.03,f:[260*q,820*q,330*q],q:.9,a:.05,d:.13,g:2*g});body(K,t+.08,84*q,.08,1*g)};
def('sh.up',1.5,.85,K=>{body(K,0,78,.2,1.7);K.n({f:[1800,300],q:.8,a:.002,d:.14,g:1.4});growl(K,.04,.55,1.1);shWing(K,.06,1.1);shWing(K,.34,.95,1.1);shWing(K,.62,.7,1.2);debris(K,.05,.5,12,900,.6)},.4);
[0,1].forEach(i=>def('sh.wing'+i,.5,.62,K=>shWing(K,0,1.2,i?1.08:1),.2));
def('sh.dive',.6,.6,K=>{K.n({f:[2600,420],q:1.6,a:.24,d:.12,g:2.1});K.n({f:[900,240],q:1,a:.26,d:.1,g:1.7})},.15);
def('sh.land',1.9,1,K=>{tick(K,0,1.4);body(K,0,70,.3,2.3);body(K,.004,162,.16,1.6);low(K,0,38,.5,1);crack(K,.002,950,.18,1.6,16);slab(K,.01,190,1.3);flameUp(K,.05,.6,1.2);rumble(K,.05,76,.7,.8);debris(K,.12,.8,18,950,.7)},.6);
def('bm.real.drake',1.25,.86,K=>{flameUp(K,0,.34,1.4);growl(K,.02,.85,1.5);for(let k=0;k<20;k++){const u=k/20,t=.05+u*.84,g=.6+u*1.4,f=104*(1+.5*u);K.n({t,f,q:3,a:.016,d:.05,g:2*g});K.n({t,f:f*2.02,q:4,a:.014,d:.045,g:1.7*g});K.n({t,f:f*4.1,q:4,a:.012,d:.035,g:1.1*g})}bmEmber(K,.1,.75,12,.9)},.2);
def('bm.fake.drake',1,.56,K=>{K.n({f:[3000,600],q:.8,a:.003,d:.26,g:1.5});K.n({t:.03,f:[900,380],q:.9,a:.04,h:.1,d:.4,g:1.1});for(let k=0;k<7;k++)K.n({t:.12+k*.06,f:2600-k*200+K.r()*400,q:3,a:.0006,d:.012,g:.6*(1-k/9)})},.12);
/*R82*/// ── 82차 ── 깊은 들판(dp.*). 들어설 때 한 번, 머무는 동안 드문드문 먼 바람과 짐승, 나오면 가벼운 바람. 문 가까이(0단계)는 아무 소리도 더하지 않는다
const dpWood=(K,t,f,d,g,p=0)=>{K.n({t,f:f*2.4,q:3,a:.0006,d:.03,g:g*1.3,p,r:.3});K.n({t,f,q:5,a:.0008,d:d*1.4,g:g*2,p,r:.3});K.n({t,f:f*1.5,q:6,a:.0008,d,g:g*1.1,p,r:.3})};
const dpGust=(K,t,d,f1,f2,g,p=0)=>{K.n({t,f:[f1,f2,f1*.8],q:1.1,a:d*.45,d:d*.5,g,p,r:.3});K.n({t:t+d*.1,f:[f1*2.6,f2*2.3,f1*2],q:3.2,a:d*.4,d:d*.35,g:g*.45,p:-p,r:.3})};
const dpHowl=(K,t,f,d,g,p=0)=>{[[1,1],[2,.45],[3,.22]].forEach(([m,v])=>K.o({t,f:[f*m*.72,f*m,f*m*1.03,f*m*1.01,f*m*.84],a:.16,h:d*.5,d:d*.5,g:g*v,p,r:1}));K.n({t,f:[f*2,f*2.9,f*2.3],q:5,a:.2,d:d*.7,g:g*.8,p,r:.8})};
def('dp.in1',3.4,.6,K=>{dpGust(K,0,2.4,620,340,2.1,-.4);creak(K,.35,310,13,1.1);creak(K,1.15,240,16,1.3);for(let k=0;k<7;k++)K.n({t:.25+k*.07,f:1500+k*120,q:1.6,a:.006,d:.03,g:.9*(1-k/9),p:-.2+k*.14,r:.4});warmBell(K,.5,hz(midi('a3')),1.9,.55);warmBell(K,.95,hz(midi('e4')),1.9,.38)},1);
def('dp.in2',5,.85,K=>{K.n({f:[1500,420,210],q:.9,a:.03,d:1.1,g:2.4,r:.3});thump(K,.5,96,1.5,1.9);body(K,.5,205,.2,1.3);rumble(K,.55,92,1.9,.9);horn(K,.62,hz(midi('d3')),1.1,.34);horn(K,.62,hz(midi('a3')),1.1,.2);K.o({t:.7,f:[hz(midi('d#4')),hz(midi('d4'))],a:.4,h:.5,d:1,g:.16,r:.8});creak(K,1.2,180,20,1.6);dpHowl(K,1.95,430,1.7,.26,.5);dpHowl(K,2.65,350,1.4,.13,-.6);dpGust(K,1.6,3,380,210,1.8,.3)},1.8);
def('dp.out',2.4,.5,K=>{dpGust(K,0,1.5,340,900,2,.3);starBit(K,.3,'d5',.55,.5);starBit(K,.52,'a5',.5,.6);starBit(K,.74,'d6',.36,.7)},1);
[0,1].forEach(i=>{def('dp.g1'+i,3.2,.42,K=>{dpGust(K,0,2.9,480+i*90,760-i*100,1.8,i?.5:-.5);creak(K,1.1+i*.4,300-i*50,9,.5)},.6);
 def('dp.g2'+i,4.2,.52,K=>{dpGust(K,0,3.8,250+i*40,470,2.1,i?.6:-.6);K.n({t:.4,f:[690,930,620],q:16,a:1.2,d:1.5,g:2.2,p:i?-.5:.5,r:.7});rumble(K,.8,100,1.9,.3)},.9)});
def('dp.f10',1.6,.62,K=>{dpWood(K,0,420,.05,1);creak(K,.1,330,14,1.1);debris(K,.25,.4,8,1700,.4)},.7);
def('dp.f11',1.8,.3,K=>{[0,.42].forEach((t,k)=>K.o({t,f:[420,470,410],a:.05,h:.08+k*.1,d:.2,g:.5,r:1}));K.n({t:0,f:470,q:6,a:.05,d:.2,g:.6})},1);
def('dp.f20',3,.42,K=>{dpHowl(K,0,410,1.6,.5,-.6);dpHowl(K,.85,345,1.3,.28,.3)},1.8);
def('dp.f21',2.2,.42,K=>{growl(K,.1,.9,.8);crack(K,1.15,1500,.05,1.1,5);dpWood(K,1.15,330,.07,1.2);debris(K,1.2,.4,9,1100,.5)},.9);
def('dp.f22',2.4,.75,K=>{[0,.3,.48,1.1].forEach((t,k)=>{dpWood(K,t,250+k*18,.08,1.3-k*.15);K.n({t,f:820,q:3,a:.0008,d:.04,g:1,p:.5-k*.3,r:.6})});creak(K,1.35,170,18,1.2)},1);
// ── 82차 ── 깨어난 전설 곰(aw.*). 들은 소리 셋은 낮은 북 셋(높이가 차례로 오름), 덮칠 때도 같은 높이라 다음이 몇째인지 들린다. 유리 세 음은 벽에 박아 틈이 났을 때만
const awF=[118,157,210],awN=['a3','d4','g4'],awDrum=(K,t,i,g)=>{thump(K,t,awF[i],1.1*g,1.5);K.n({t,f:awF[i]*2,q:7,a:.001,d:.16,g:2.6*g});warmBell(K,t,hz(midi(awN[i])),.5,.34*g)};
const awRoar=(K,t,d,g)=>{warden(K,t,d,255,690,31,1.15*g);growl(K,t,d*.9,1.1*g);snarl(K,t,d*.75,1.1*g,330);K.n({t,f:[420,980,560,260],q:.9,a:.07,h:d*.3,d:d*.55,g:2.2*g,r:.3});for(const x of[1,1.011])K.o({t,w:'sawtooth',f:[92*x,138*x,120*x,70*x],a:.06,h:d*.35,d:d*.5,g:.34*g,lp:[500,1500,600],r:.3})};
def('aw.stir',2.4,.85,K=>{[0,1.02].forEach((t,k)=>{thump(K,t,100,.9+k*.35,1.3);thump(K,t+.24,86,.6+k*.25,1.2)});K.n({t:1.3,f:[240,520,420],q:1.3,a:.5,d:.4,g:2});K.n({t:1.35,f:[620,1300],q:5,a:.45,d:.3,g:1});debris(K,1.3,.6,9,1200,.4)},.6);
// 깨어남: 귀 하나, 또 하나(.08, .34), 등의 불씨 셋(.72 .90 1.08, 소리 셋과 같은 높이), 울부짖음(1.3), 내려딛음(1.86). 디자인3팀 bearwake의 때
def('aw.wake',4.4,1,K=>{[.08,.34].forEach((t,k)=>{const q=k?.35:-.35;tick(K,t,1.3);K.n({t,f:[900,2100],q:2.6,a:.05,d:.03,g:1.4,p:q});body(K,t,240+k*40,.04,1,q)});[.72,.9,1.08].forEach((t,k)=>{awDrum(K,t,k,.8);K.n({t,f:[700,2600],q:1.1,a:.02,d:.1,g:1.1})});K.n({t:.5,f:[240,520,1300],q:1.3,a:.76,d:.05,g:2.2});
 const t=1.3;thump(K,t,110,1.2,1.5);awRoar(K,t,1.5,1.25);horn(K,t+.03,hz(midi('d3')),1,.3);horn(K,t+.03,hz(midi('g#3')),1,.18);const x=1.86;thump(K,x,100,1.9,2);body(K,x,205,.15,1.7);slab(K,x+.004,290,1.7);crack(K,x,1700,.2,1.4,15);debris(K,x+.05,1.2,26,950,.8);low(K,x,48,.55,.8)},1.1);
// 몇째 소리인지는 두드리는 수(하나, 둘, 셋)와 높이로 함께 알린다. 기억할 때(hear)와 그 자리를 겨눌 때(aim)가 같다
const awTap=(K,i,g,s,o=.02)=>{for(let k=0;k<=i;k++)awDrum(K,o+k*s,i,g*(k===i?1:.72))};
[0,1,2].forEach(i=>def('aw.hear'+i,.85,.78,K=>{K.n({f:[900,1900],q:2.4,a:.03,d:.02,g:.9});tick(K,.02,.8);awTap(K,i,1,.105)},.35));
[[0,.7],[1,.45],[2,.45],[0,.45]].forEach(([i,T],n)=>def('aw.aim'+n,T+.12,.84,K=>{awTap(K,i,1.05,.085,T>.6?.36:.02);growl(K,.04,T-.06,.7);K.n({t:.1,f:[240+i*40,760+i*120],q:1.5,a:T-.13,d:.04,g:2.2})},.15));
[0,1,2].forEach(i=>{def('aw.go'+i,1,.74,K=>{snarl(K,0,.3,1.2,300+i*40);body(K,0,150,.08,1.3);for(let k=0;k<7;k++)body(K,.06+k*.12,118+k%2*16,.05,.9);K.n({t:.03,f:[300+i*50,900+i*130,1500+i*150],q:1,a:.84,d:.06,g:2.4})},.15);
 def('aw.land'+i,1.5,.98,K=>{body(K,0,140,.09,1.5);slab(K,.002,260,1);K.n({t:.05,f:[300,1300],q:1.2,a:.42,d:.03,g:1.5});const t=.5;awDrum(K,t,i,1.35);slab(K,t+.002,290+i*45,1.5);body(K,t,190+i*20,.12,1.4);for(let k=0;k<4;k++)K.n({t:t+.02+k*.022,f:[2600-k*220,900],q:1.2,a:.002,d:.07,g:1.3,p:-.36+k*.24});crack(K,t+.01,1900,.09,1,8);debris(K,t+.05,.5,15,1000,.65);low(K,t,50,.35,.6)},.35)});
def('aw.slam',2.1,1,K=>{body(K,0,140,.1,1.5);snarl(K,.02,.45,1.3,320);K.n({t:.05,f:[240,1700],q:1.1,a:.52,d:.03,g:2.1});const t=.6;thump(K,t,106,1.8,2);slab(K,t+.003,280,1.8);body(K,t,205,.15,1.7);crack(K,t,1700,.16,1.4,13);debris(K,t+.05,.9,24,950,.8);rumble(K,t+.05,84,.8,.7);low(K,t,48,.5,.7)},.5);
def('aw.bonk',3.5,1,K=>{thump(K,0,108,1.7,1.6);dpWood(K,0,360,.09,2);slab(K,.003,240,1.7);crack(K,.01,1300,.2,1.4,14);debris(K,.05,.8,22,900,.8);bmFree(K,.16);K.o({t:.2,w:'sawtooth',f:[330,410,260,190],a:.03,h:.15,d:.4,g:.3,lp:[1200,900,500],r:.3});[.95,1.5,2.05].forEach((t,k)=>{const q=k%2?.5:-.5,v=1-k*.2;growl(K,t,.3,.5*v);K.n({t,f:[420,300],q:2.5,a:.06,d:.2,g:1.9*v,p:q});body(K,t+.26,125,.1,1.4*v,q)});growl(K,2.72,.45,1);K.n({t:2.72,f:[280,900],q:1.3,a:.42,d:.05,g:1.9})},.5);
def('aw.end',3.6,.92,K=>{awRoar(K,0,.46,.8);const t=.52;thump(K,t,92,1.7,2.1);body(K,t,170,.2,1.6);crack(K,t,1000,.12,1.1,9);debris(K,t+.06,.8,18,800,.7);thump(K,t+.34,84,.8,1.4);K.n({t:1.3,f:[520,300,210],q:1.5,a:.35,d:1.3,g:1.9,r:.4})},1);
// 보상: 조각은 하나 더 모을 때마다 음이 하나씩 쌓이고, 셋째에서 화음이 찬다. 고르기 창은 왼쪽, 가운데, 오른쪽에 하나씩 선다
const awP3=['d5','a5','d6'];[1,2,3].forEach(n=>def('aw.piece'+n,n>2?3.4:2.5,.62+n*.06,K=>{const o=.83;K.n({t:.25,f:[500,1900],q:1.3,a:.56,d:.03,g:1.6});dpWood(K,o,760,.03,1.2);K.n({t:o,f:[1900,800],q:1.2,a:.001,d:.05,g:1.3});dpWood(K,o+.09,980,.025,.7);iron(K,o+.01,1350,.2,.5);for(let k=0;k<n;k++)starBit(K,o+.1+k*.15,awP3[k],1-.08*k,.55);if(n>2){K.n({t:o+.2,f:[600,3200],q:1,a:.45,d:.05,g:1.4});const t=o+.68;thump(K,t,130,1.1,1.3);['d4','a4','d5','f#5'].forEach((m,k)=>warmBell(K,t+k*.012,hz(midi(m)),1.4,.4));K.n({t,w:'highpass',f:4200,a:.001,d:.1,g:.6})}},.8));
def('aw.open',2.8,.8,K=>{K.n({f:[300,1500],q:1,a:.3,d:.06,g:1.6});[-.6,0,.6].forEach((q,k)=>{const t=.34+k*.26;K.n({t:t-.12,f:[500,1700],q:1.3,a:.11,d:.02,g:1.2,p:q});slab(K,t,330+k*50,1.2,q);body(K,t,165+k*20,.09,1.2,q);starBit(K,t+.02,['d5','f#5','a5'][k],.9,.6)});['d4','a4'].forEach(m=>warmBell(K,.9,hz(midi(m)),1.4,.35))},1);
def('aw.take',4,.95,K=>{[0,.05,.1,.15].forEach((t,k)=>K.n({t,f:[3000-k*250,1100],q:1.1,a:.002,d:.08,g:1.7,p:-.45+k*.3}));growl(K,.05,.35,.8);K.n({t:.22,f:[500,4200],q:.9,a:.36,d:.02,g:1.9});const t=.62;thump(K,t,112,1.7,1.9);body(K,t,215,.14,1.5);iron(K,t,820,.8,1);crack(K,t,2100,.1,1.1,10);low(K,t,50,.45,.6);['d4','a4','d5','f#5','a5'].forEach((m,k)=>{warmBell(K,t+.05+k*.07,hz(midi(m)),1.9,.42);starBit(K,t+.07+k*.07,m.replace(/\d/,d=>+d+1),.5,.7)});I.choir(K,t+.1,hz(midi('d5')),1.4,.1,{a:.15})},1.8);
def('aw.ember',1.7,.66,K=>{dpWood(K,0,760,.03,.8);flameUp(K,.05,.7,1);starBit(K,.22,'a5',.7,.5);debris(K,.2,.6,10,2600,.35)},.6);
def('aw.look',3.2,.7,K=>{[0,.34,.68,1.02].forEach((t,k)=>{const q=-.6+k*.4;body(K,t,150-k*6,.09,1.5,q);K.n({t,w:'lowpass',f:[1100,300],a:.002,d:.1,g:1.5,p:q});for(let j=0;j<4;j++)K.n({t:t+.02+j*.012,f:2300+j*200,q:3,a:.0006,d:.016,g:.7,p:q});warmBell(K,t+.02,hz(midi(['d4','f#4','a4','d5'][k])),.9,.36)});starBit(K,1.1,'d6',.6,.9)},1.2);
/*R82E*/
/*R84*/// ── 84차 ── 연계에 들어온 늑대 혼석(lw.*). 무엇으로 된 늑대인지는 종족의 재료로: 엘프 화살, 야만전사 돌, 드워프 쇠, 늑대인간 발톱, 요정 별, 거너 탄피
const lwMat={elf:(K,t,g,i)=>{cnArrow(K,t,.9*g,520+i*60);K.n({t:t+.01,f:[3200,1900],q:1.2,a:.002,d:.06,g:.7*g})},barb:(K,t,g,i)=>{slab(K,t,300+i*40,1.2*g);debris(K,t+.02,.18,6,1300,.8*g)},dwarf:(K,t,g,i)=>{iron(K,t,760+i*110,.09,1*g);slab(K,t,380,.7*g)},
 wolf:(K,t,g,i)=>{for(let k=0;k<3;k++)K.n({t:t+k*.016,f:[3400-k*300+i*120,1100],q:1.3,a:.001,d:.045,g:1.2*g,p:-.3+k*.3})},fairy:(K,t,g,i)=>{starBit(K,t,['e6','b5','g#6'][i%3],.8*g,.14);tick(K,t,.7*g)},gunner:(K,t,g,i)=>{iron(K,t,1650+i*170,.07,.75*g);tick(K,t,1*g);body(K,t,300,.03,.8*g)}};
for(const r in lwMat){const M=lwMat[r];
 def('lw.rise.'+r,.5,.5,K=>{M(K,0,.7,0);M(K,.055,.55,1);growl(K,.02,.2,.9);s10Paw(K,.1,0,.9)},.1);
 def('lw.leap.'+r,.5,.72,K=>{s10Paw(K,0,-.2,1.2);s10Paw(K,.03,.2,1.3);body(K,.03,150,.05,1);snarl(K,.02,.2,1.15,330);K.n({t:.04,f:[420,1900,1000],q:1,a:.18,d:.2,g:1.5});M(K,.03,.35,1)},.1);
 [0,1,2].forEach(i=>def('lw.bite.'+r+i,.42,.94,K=>{snarl(K,0,.05,.9,360+i*30);biteDown(K,.022,1.15);body(K,.022,178-i*15,.09,2.6);thump(K,.022,128-i*6,.9,.8);K.n({t:.022,f:[2600-i*220,800],q:1,a:.0006,d:.05,g:1.5});M(K,.03,.75,i)},.1))}
[0,1].forEach(i=>{def('lw.sit'+i,.4,.17,K=>{growl(K,.02,.26,.8);s10Paw(K,0,i?.2:-.2,.7)},.05);def('lw.nip'+i,.26,.6,K=>{biteDown(K,0,.8);body(K,0,200-i*18,.06,2)},.06)});
def('lw.paw',.3,.5,K=>{s10Paw(K,0,-.15,1.3);s10Paw(K,.045,.15,1);body(K,0,140,.05,1)},.06);
// 유니크의 우두머리: 짧게 울고 크게 문다
def('lw.lead',1.1,.8,K=>{snarl(K,0,.16,1.1,260);for(const x of[1,1.008])K.o({t:.06,w:'sawtooth',f:[250*x,392*x,392*x,330*x],a:.07,h:.3,d:.3,g:.22,lp:[700,1700,900],r:.35});K.n({t:.06,f:[392,392],q:7,a:.1,h:.25,d:.25,g:1,r:.35})},.5);
def('lw.big',.9,1,K=>{snarl(K,0,.09,1.3,280);biteDown(K,.03,1.5);thump(K,.03,112,1.5,1.5);body(K,.03,205,.12,1.6);crack(K,.034,1500,.1,1.2,9);warmBell(K,.04,hz(midi('a4')),.5,.3)},.25);
// ── 84차 ── 골렘의 「달려오는 금」(gc.*). 다섯 번 쩍쩍 갈라지며 음이 올라오고, 0.9초 뒤 같은 박자로 다섯 번 솟는다. 전에 남은 금은 낮게 두 번 숨 쉬고 솟는다
[0,1,2,3,4].forEach(i=>{const f=[150,168,189,212,238][i];def('gc.run'+i,.5,.84,K=>{crack(K,0,1150+i*190,.07,1.7,10);slab(K,0,f*1.9,1.5);body(K,0,f,.05,1.5);dpWood(K,.002,f*3.1,.02,.9);for(let k=0;k<6;k++)crack(K,.03+k*.02,1500+i*170+k*130,.014,.8*(1-k*.11),3);debris(K,.05,.16,5,1700,.5)},.08);
 def('gc.up'+i,1.15,1,K=>{thump(K,0,104+i*7,1.6,1.6);body(K,0,f*1.05,.1,1.6);slab(K,.003,260+i*28,1.7);crack(K,.002,1500+i*120,.1,1.5,11);for(let k=0;k<3;k++)slab(K,.03+k*.03,420+k*90+i*25,.8,-.3+k*.3);K.n({t:.01,f:[500,2100,900],q:.9,a:.03,d:.16,g:1.5});debris(K,.09,.5,14,1150,.75);low(K,0,50,.22,.5)},.2)});
// 차오름: 첫 금에서 첫 솟음까지 0.9초. 땅속에서 밀고 올라오다 솟기 직전에 뚝 끊긴다
def('gc.hold',.95,.62,K=>{for(let k=0;k<24;k++){const u=k/24,t=.03+u*.82,g=.35+u*1.5,f=92*(1+.75*u*u);K.n({t,f,q:3,a:.014,d:.045,g:2.1*g});K.n({t,f:f*2.02,q:4,a:.012,d:.04,g:1.7*g});K.n({t,f:f*4.1,q:4,a:.01,d:.03,g:.9*g})}K.n({t:.12,f:[240,1000],q:1.2,a:.72,d:.03,g:.8})},.08);
def('gc.old',.95,.78,K=>{[0,.42].forEach((t,k)=>{thump(K,t,88+k*12,1+k*.4,1.3);K.n({t,f:[240+k*60,620+k*160,300],q:1.8,a:.14,d:.16,g:1.9+k*.6});flameUp(K,t+.03,.25,.5+k*.3)});K.n({t:.5,f:[420,1900],q:1.2,a:.36,d:.03,g:1.5});for(let k=0;k<5;k++)tick(K,.6+k*.055,.5+k*.15)},.1);
def('gc.oldup',1.3,.96,K=>{thump(K,0,96,1.7,1.7);slab(K,.003,230,1.6);crack(K,.002,1200,.12,1.4,10);flameUp(K,.01,.4,1.1);K.n({t:0,f:[900,2600,700],q:.9,a:.02,d:.22,g:1.5});debris(K,.1,.6,14,1000,.7);low(K,0,48,.25,.5)},.25);
/*R84E*/
// ── 83차 ── 11·12층 보스가 나타나고 앉는 소리. 죽는 것이 아니라 앉는 것이라 무너지는 소리 없이 조용히 맺는다. 때는 디자인3팀 bossact12
// 바르단: 길에 앉아 있다가 옷자락을 추스르고 일어서 지팡이로 쿵(.96, 종은 이어지는 포효가 울린다) / 털썩 앉고(.50) 지팡이의 종이 저 혼자 잦아든 뒤 긴 숨
const bsBel=(K,t,g,d)=>{const f=698.4;[[1,1,1],[1.19,.4,.6],[2.01,.5,.4]].forEach(([m,v,k])=>K.o({t,f:f*m,a:.0015,d:d*k,g:g*v*.3,r:.6}));K.n({t,f:2400,q:2,a:.0006,d:.012,g:g*.9})};
def('bb.11',1.9,.8,K=>{cloth(K,.12,.34,1.7);creak(K,.22,300,12,1.7);body(K,.34,170,.06,1);debris(K,.3,.3,7,1400,.5);bsBel(K,.3,.35,.25);bsBel(K,.52,.45,.3);cloth(K,.5,.2,.8);K.n({t:.68,f:[500,1400],q:1,a:.25,d:.03,g:1.4});bsHit(K,.96,92,1.3);ringy(K,.96,[430,790,1330],9,.06,1.2);slab(K,.964,250,.9);debris(K,.99,.4,12,1000,.6)},.5);
def('sm.bd11',4.2,.72,K=>{tick(K,0,.7);body(K,0,135,.1,1.3);voice(K,{t:.03,f:[118,128,92],d:.34,v:'oa',z:1.42,g:.34,b:1.6,r:.5});bsBel(K,.06,.7,.3);bsBel(K,.17,.5,.25);cloth(K,.24,.24,1);const t=.5;body(K,t,112,.16,2.3);low(K,t,54,.24,.9);K.n({t,w:'lowpass',f:[1100,240],a:.003,d:.2,g:2});cloth(K,t+.02,.18,1);debris(K,t+.03,.4,10,1000,.5);
 bsBel(K,.56,.8,.5);bsBel(K,.8,.5,.5);bsBel(K,1.16,.32,.6);K.n({t:1.0,f:[380,620,300],q:1.4,a:.35,d:.9,g:1.3,r:.5});voice(K,{t:1.2,f:[104,98,78],d:.9,v:'ou',z:1.42,g:.16,b:2.6,a:.2,s:.7,r:.7});staffBell(K,2.15,.34,1.6)},1.8);
// 세필: 종이학이 날갯짓 셋으로 내려와 접히고(.62) 펼쳐짐(.90) / 붓이 딱 부러지고(.16) 붓머리가 구르고(.52) 주저앉음(.62), 낱장 셋이 내려앉는다
def('bb.12',1.7,.8,K=>{[0,.2,.4].forEach((t,k)=>{pcrisp(K,t,.11,8,1500+k*200,2700,1.6,.5-k*.4,.1-k*.1);K.n({t,f:[350,900,300],q:1,a:.05,d:.1,g:2.4,p:.5-k*.25})});[.62,.69,.755,.81].forEach((t,k)=>crease(K,t,.8+k*.15,1400+k*220,k%2?.3:-.3));pcrisp(K,.8,.12,12,1200,3600,1);const t=.9;crease(K,t,2.2,760);body(K,t,178,.11,1.7);K.n({t,f:[2400,600],q:.8,a:.002,d:.16,g:2,r:.3});pcrisp(K,t+.03,.5,18,3400,1700,.6,-.6,.6)},.5);
def('sm.bd12',4.2,.7,K=>{tick(K,0,.8);body(K,0,150,.08,1.1);const t=.16;K.n({t,f:1250,q:1.3,a:.0005,d:.03,g:3});ringy(K,t,[620,1180,2050],7,.05,1.8);crack(K,t,2300,.05,1.2,7);K.n({t:.2,f:[900,2000,700],q:1.8,a:.14,d:.16,g:.9,p:.5});[.52,.6,.655,.69].forEach((x,k)=>{ringy(K,x,[760+k*30,1420],8,.03,1-k*.22);K.n({t:x,f:2100,q:2,a:.0005,d:.012,g:.9-k*.2,p:.45})});
 body(K,.62,118,.13,1.9);K.n({t:.62,w:'lowpass',f:[1200,260],a:.004,d:.18,g:1.6});cloth(K,.62,.2,1);pcrisp(K,.66,.35,12,2600,1500,.6,-.4,.4);voice(K,{t:.84,f:[150,138,110],d:.7,v:'ou',z:1.12,g:.13,b:2.6,a:.15,s:.6,r:.7});[1.35,1.95,2.7].forEach((x,k)=>{const p=[-.6,.5,-.1][k],v=1-k*.2;for(let j=0;j<3;j++)K.n({t:x-.42+j*.14,f:[700,1500,800],q:1.5,a:.05,d:.07,g:.8*v,p:p*(1-j*.2)});crease(K,x,.55*v,1900,p);pcrisp(K,x,.1,5,2300,3000,.4*v,p,p)});warmBell(K,2.75,hz(midi('a4')),1.1,.22)},1.5);
/*R86*/// ── 86차 ── 연계에 들어온 두꺼비와 슬라임 혼석(lm.*). 음이 미끄러지면 고무줄처럼 들리므로 모두 소음과 몸통의 부딪힘으로만. 혀끝에는 늑대처럼 종족의 재료가 묻는다
const lmCroak=(K,t,d,f,g)=>{const n=Math.max(3,d/.026|0);for(let k=0;k<n;k++){const u=k/n;K.n({t:t+k*.026,f:f*(1-.12*u),q:2.6,a:.002,d:.016,g:g*(1.7-u*.8)});K.n({t:t+k*.026,f:f*3.1,q:2,a:.001,d:.008,g:g*.7})}};
const lmDrip=(K,t,d,n,g)=>{for(let k=0;k<n;k++){const u=K.r();K.n({t:t+u*d,f:1100+K.r()*1900,q:3,a:.001,d:.012+K.r()*.014,g:g*(1-u*.7),p:K.r()*1.4-.7})}};
for(const r in lwMat)def('lm.tg.'+r,.5,.9,K=>{wet(K,0,.6);K.n({t:.01,f:[900,3600],q:1.1,a:.075,d:.02,g:1.2});const t=.1;tick(K,t,.9);K.n({t,f:[3000,1400],q:.7,a:.0008,d:.04,g:2.4});crack(K,t,1700,.04,1.3,5);body(K,t,176,.07,2.3);wet(K,t+.004,1);lwMat[r](K,t+.008,.55,1)},.1);
[0,1,2].forEach(i=>{def('lm.yank'+i,.6,.95,K=>{K.n({f:[1500,620],q:1,a:.05,d:.05,g:1.3});const t=.06;thump(K,t,132-i*9,1.35,1.1);body(K,t,196-i*12,.08,1.5);crack(K,t,1200,.05,1,5);debris(K,t+.02,.18,7,1000,.8)},.15);
 def('lm.splat'+i,.6,.95,K=>{tick(K,0,.5);thump(K,0,138-i*10,1.3,1);wet(K,0,1.3);K.n({f:[3400,800],q:.8,a:.001,d:.07,g:1.9});lmDrip(K,.04,.28,9,1.1)},.12);
 def('lm.hop'+i,.35,.6,K=>{wet(K,0,.8);body(K,0,182+i*16,.05,1.7);K.n({t:.002,f:[2300,900],q:1,a:.001,d:.03,g:1.3});lmDrip(K,.03,.12,3,.6)},.06)});
[0,1].forEach(i=>{def('lm.tsit'+i,.5,.17,K=>{lmCroak(K,.02,.22,230+i*30,1)},.08);def('lm.ssit'+i,.4,.17,K=>{wet(K,0,.9);body(K,.01,200+i*20,.04,.9);lmDrip(K,.06,.16,3,.6)},.06);
 def('lm.split'+i,.5,.8,K=>{crack(K,0,2100,.035,1.1,6);K.n({f:[1200,4200],q:.9,a:.03,d:.02,g:1.7});for(const[t,p]of[[.035,-.55],[.085,.55]]){K.n({t,f:[2600,700],q:.9,a:.001,d:.045,g:1.9,p});body(K,t,p<0?158:190,.06,1.7);wet(K,t,.7,p)}},.1)});
def('lm.trise',.45,.5,K=>{wet(K,0,.9);lmCroak(K,.03,.13,250,1.1);body(K,.02,150,.06,1)},.08);def('lm.srise',.4,.45,K=>{wet(K,0,1);wet(K,.05,.7,.3);body(K,.01,185,.05,1)},.08);
def('lm.tleap',.5,.5,K=>{lmCroak(K,0,.1,260,1.2);body(K,.03,128,.07,1.6);K.n({t:.03,f:[380,1500,800],q:.9,a:.14,d:.18,g:1.6});wet(K,.02,.7)},.1);def('lm.sleap',.5,.54,K=>{wet(K,0,1.1);body(K,0,165,.06,1.6);K.n({t:.02,f:[600,2300,1200],q:1,a:.13,d:.16,g:1.4});lmDrip(K,.05,.25,6,.7)},.1);
def('lm.plop',.7,.95,K=>{thump(K,0,104,1.5,1.3);body(K,.004,165,.1,1.6);wet(K,.004,1.1);lmCroak(K,.06,.09,210,.8);debris(K,.03,.2,8,900,.8)},.15);
def('lm.big',1,1,K=>{tick(K,0,1);thump(K,.01,98,1.6,1.6);body(K,.01,200,.12,1.7);wet(K,.01,1.4);crack(K,.012,1500,.1,1.2,9);lmDrip(K,.05,.4,12,1);warmBell(K,.03,hz(midi('a4')),.5,.3)},.25);
/*R86E*/
/*R85*/// ── 85차 ── 5층·10층 보스의 새 공격 셋(q5.*). 불은 「숨소리처럼 길게 타오름」, 그림자는 「나를 따라오는 발소리」, 문은 「쇠가 낮게 긁히며 닫힘」. 모두 끝이 닿는 때
// 줄불 1.25초: 네 줄에 불이 옮겨붙고(치치치칙), 한 줄기로 거세게 타오르다 터지기 직전에 숨을 들이쉬듯 끊긴다. 물결마다 조금씩 높아진다
[0,1,2].forEach(i=>{const u=1+i*.12;def('q5.fire'+i,1.3,.6,K=>{for(let k=0;k<4;k++){const t=k*.075,q=-.6+k*.4;K.n({t,f:[1500*u,4200*u],q:1.1,a:.008,d:.06,g:1.7,p:q});tick(K,t,.7);K.n({t:t+.02,w:'lowpass',f:[500,1500],a:.03,d:.12,g:1,p:q})}
  K.n({t:.28,w:'lowpass',f:[320*u,1100*u,2700*u],a:.84,d:.04,g:1.9});K.n({t:.3,f:[420*u,980*u],q:.8,a:.82,d:.04,g:1.3});for(let k=0;k<26;k++){const v=k/26;K.n({t:.32+Math.pow(v,.7)*.84,f:1700+K.r()*2600,q:2.6,a:.0006,d:.012,g:(.4+v)*.9*(.5+K.r()),p:K.r()*1.4-.7})}body(K,0,120,.1,1)},.05);
 def('q5.fireup'+i,1.3,.98,K=>{thump(K,0,112,2.1,1.8);for(let k=0;k<4;k++){const q=-.6+k*.4;K.n({t:k*.02,w:'lowpass',f:[3600,900],a:.004,d:.26,g:1.1,p:q});K.n({t:k*.02,f:[700*u,2400*u,800],q:.8,a:.03,d:.2,g:1,p:q})}body(K,0,185,.13,2.3);flameUp(K,.02,.55,1.2);crack(K,.004,1900,.09,.8,7);low(K,0,52,.25,.5)},.25)});
// 그림자: 발소리 하나마다 뒤에서 한 번 더 디딘다(뚜벅, 뚜벅). again은 한 음 낮고 메아리가 앞에 온다
[0,1,2,3,4,5].forEach(i=>{const q=i%2?.35:-.35,v=1+.045*i;for(const ag of[0,1])def('q5.'+(ag?'again':'step')+i,.42,.84,K=>{const f=(ag?138:178)*v,S=(t,g,p)=>{body(K,t,f,.04,3*g,p);dpWood(K,t,f*2.7,.022,1.3*g,p);K.n({t,f:[1500,600],q:1.2,a:.0008,d:.028,g:1.1*g,p})};if(ag){K.n({f:[300,900],q:3,a:.085,d:.012,g:1.5,p:-q});S(.09,1.1,q);S(.15,.45,-q)}else{S(0,1.1,q);K.n({t:.03,f:[420,1000],q:3,a:.07,d:.015,g:1.1,p:-q});S(.115,.55,-q)}},.12)});
[0,1,2].forEach(i=>def('q5.shade'+i,.75,.9,K=>{thump(K,0,98+i*8,1.25,1.3);body(K,0,205-i*12,.07,1.3);K.n({f:[1100,330],q:1.3,a:.003,d:.15,g:2.1});for(const[f,g]of[[560,.9],[1180,.6]])K.n({t:.01,f:[f,f*.72],q:6,a:.01,d:.16,g:2.2*g});cloth(K,.01,.14,.8)},.2));
// 닫히는 문 1.45초: 걸쇠가 둘 풀리고(철컥, 철컥), 경첩이 길게 울며, 사슬이 점점 빨라지다 쾅
// 닫히는 문: 예고가 먼 만큼 길어지므로 길이를 셋으로. 걸쇠 둘 뒤에 쇠가 낮게 이어 울고, 마지막 1초에 높아지며 사슬이 빨라진다
[['',1.45],['M',2.25],['L',3.05]].forEach(([s,T])=>def('q5.gate'+s,T+.05,.9,K=>{[0,.16].forEach((t,k)=>{iron(K,t,250-k*35,.14,2);slab(K,t,200,1.4);body(K,t,150,.05,1.3)});const e=T-.05,a=e-1.1;for(let t=.3;t<e;t+=.0239){const u=Math.max(0,(t-a)/1.1),f=150+70*u+18*Math.sin((t-a)*17.3);K.n({t,f,q:9,a:.006,d:.03,g:1.4+1.6*u});K.n({t,f:f*3.02,q:10,a:.005,d:.022,g:1+1.1*u});K.n({t,f:f*5.1,q:9,a:.004,d:.016,g:.2+.25*u})}let t=.34,d=.155;while(t<e-.02){iron(K,t,470+K.r()*70,.035,.8);body(K,t,210,.02,.5);t+=d;if(t>a+.04)d=Math.max(.045,d*.84)}rumble(K,.3,80,T-.35,.7)},.06));
def('q5.slam',2.4,1,K=>{thump(K,0,92,2,2);iron(K,0,196,.55,2.3);iron(K,.004,293,.4,1.5);slab(K,.002,230,1.9);body(K,0,165,.17,1.8);crack(K,.002,1300,.1,1.4,10);K.n({f:[2800,500],q:.8,a:.001,d:.12,g:1.6});[.11,.19].forEach((t,k)=>{iron(K,t,420,.1,.9-k*.3);body(K,t,140,.06,.9-k*.3)});debris(K,.06,.6,12,900,.6);low(K,0,46,.5,.7)},.6);
// 그 층에만 있는 전설 넷(q5.leg): 전설의 칼 소리 앞 1초. 모두 꼭 1초째에 딱 맞아 전설 소리로 넘어간다
// 사슬: 세 번 당겨지다 끊어진다
def('q5.leg0',1.5,.86,K=>{[0,.3,.56].forEach((t,k)=>{for(let j=0;j<5;j++)iron(K,t+j*.026,620+k*90+j*45,.05,1.1*(1-j*.12));body(K,t+.1,190+k*20,.05,1.3);K.n({t:t+.1,f:[260+k*60,330+k*70],q:7,a:.05,d:.1,g:1.9})});K.n({t:.72,f:[330,760],q:8,a:.25,d:.02,g:2});for(let j=0;j<7;j++)iron(K,1+j*.032,1050-j*40+K.r()*160,.07,1.2*(1-j*.1));crack(K,1,2100,.06,1.5,7);body(K,1,210,.08,1.7)},.35);
// 날개: 접힌 날개가 두 번 퍼덕이고 활짝 펴진다
def('q5.leg1',1.5,.86,K=>{const W=(t,g,d)=>{K.n({t,w:'lowpass',f:[300,1300,350],a:d*.45,d:d*.55,g:2.3*g,p:-.5});K.n({t,w:'lowpass',f:[300,1300,350],a:d*.45,d:d*.55,g:2.3*g,p:.5});body(K,t+d*.45,125,.08,1.4*g);cloth(K,t+d*.2,d*.6,1.5*g)};W(0,.6,.3);W(.34,.8,.3);K.n({t:.68,f:[280,1700],q:.9,a:.3,d:.02,g:1.7});W(.93,1.25,.42);thump(K,1,110,1.2,1.4);flameUp(K,1,.3,.7)},.35);
// 문고리: 똑, 똑, 똑 두드리고, 고리가 돌아가 열린다
def('q5.leg2',1.5,.86,K=>{[0,.2,.4].forEach((t,k)=>{iron(K,t,510,.09,1.5);dpWood(K,t,300,.045,1.9);body(K,t,150,.06,1.2)});[.62,.7,.77].forEach((t,k)=>{tick(K,t,1);iron(K,t,980+k*120,.03,.9)});creak(K,.79,310,15,1.5);iron(K,1,330,.3,1.9);slab(K,1,270,1.4);body(K,1,175,.1,1.5)},.35);
// 모자: 지팡이가 바닥을 세 번 치고, 낮은 나팔이 오르며 왕이 들어선다
def('q5.leg3',1.6,.86,K=>{[0,.34,.68].forEach((t,k)=>{dpWood(K,t,230,.06,1.9);iron(K,t,360,.12,.9);thump(K,t,96,.7+k*.15,1.2)});[['d3',.05],['a3',.39],['d4',.73]].forEach(([n,t])=>horn(K,t,hz(midi(n)),.26,.34));thump(K,1,100,1.4,1.5);I.choir(K,1,hz(midi('d4')),.35,.12,{a:.03});cloth(K,.98,.3,1)},.4);
/*R85E*/
/*R87*/// ── 87차 ── 「트리플 샷」의 그림자(ts.*). 세 갈래라서 늘 셋으로 센다: 예고는 뿔이 하나씩 돋는 세 번, 쏠 때는 셋이 한꺼번에. 그 셋(d a d)이 이긴 뒤에는 내 것으로 울린다
const tsN=['d4','a4','d5'],tsHn=(K,t,g,i,p=0)=>{const f=[520,690,920][i];K.n({t,f:[f*.8,f*1.5],q:3.2,a:.02,d:.035,g:g*1.9,p});K.n({t:t+.022,f:f*3.1,q:2.2,a:.0008,d:.016,g:g*1.6,p});iron(K,t+.022,f*1.6,.035,.45*g);body(K,t+.022,190+i*24,.045,1.1*g)},
 tsDark=(K,t,d,g)=>{K.n({t,w:'lowpass',f:[120,420,200],a:d*.55,h:d*.15,d:d*.3,g:g*1.8});ghost(K,t,d,.8*g);rumble(K,t,62,d,.7*g)};
// 깨어남 3.2초: 두 빛이 좌우로 맴돌며 가까워져 1.9초에 불로 들어가고, 불이 꺼지며 어둠이 번진다
def('ts.wake',3.9,.9,K=>{for(let k=0;k<26;k++){const t=K.r()*1.85;K.n({t,f:1500+K.r()*2400,q:1.8,a:.0006,d:.007+K.r()*.01,g:.35+K.r()*.5})}K.n({w:'lowpass',f:[300,620],a:1.6,d:.25,g:.9});
 let t=.05,d=.2;for(let k=0;t<1.84;k++){const u=t/1.9,p=Math.cos(t*3.2+(k%2?3.14:0))*.75*(1-u*u);if(k%2){iron(K,t,980+u*260,.06,.55+.3*u);K.n({t,f:[900,1500],q:2,a:.01,d:.03,g:.8+.5*u,p})}else{stGlass(K,t,['a4','d5','e5','a5'][Math.min(3,u*4|0)],.55+.25*u,.22);wet(K,t,.35+.2*u,p)}t+=d;d=Math.max(.05,d*.925)}
 K.n({t:1.35,f:[500,2600],q:1,a:.5,d:.03,g:1.5});const s=1.9;tick(K,s,.9);thump(K,s,104,1.4,1.4);body(K,s+.004,172,.12,1.5);flameUp(K,s,.4,1.1);crack(K,s,1300,.1,1.1,9);K.n({t:s+.25,f:[3600,700],q:.8,a:.03,d:.5,g:.8});tsDark(K,s+.15,1.5,1.25);tsN.forEach((n,i)=>K.n({t:2.45+i*.25,f:hz(midi(n)),q:22,a:.05,d:.2,g:2.4,p:[0,-.5,.5][i],r:.5}))},.5);
// 바닥에서 솟음: 1.5초 차오르고, 끝에 몸이 선다(born)
def('ts.rise',1.7,.58,K=>{tsDark(K,0,1.55,1.2);for(let k=0;k<11;k++)wet(K,.15+k*.125,.25+k*.06,k%2?.4:-.4);K.n({t:.5,f:[260,1700],q:.9,a:.96,d:.03,g:1.5})},.3);
def('ts.born',1.5,1,K=>{tick(K,0,1);thump(K,0,88,1.7,1.8);body(K,.004,160,.14,1.7);wet(K,.004,1.3);crack(K,.004,1100,.12,1.2,9);[0,1,2].forEach(i=>tsHn(K,.13+i*.085,1,i,[-.5,.5,0][i]));K.n({t:.02,w:'lowpass',f:[2600,260],a:.002,d:.45,g:1.2,r:.4});rumble(K,.05,70,.8,.7)},.4);
// 세 갈래 뿔: 예고는 하나, 둘, 셋 돋고 조인다. 끝이 쏘는 때. aim 0.7초, aimS 0.55초
[['',.7],['S',.55]].forEach(([s,T])=>def('ts.aim'+s,T+.03,.78,K=>{[0,1,2].forEach(i=>tsHn(K,T*(.03+i*.21),1+.15*i,i,[-.5,.5,0][i]));K.n({t:T*.62,f:[700,3000],q:1.3,a:T*.36,d:.012,g:1.7});K.n({t:T*.62,w:'lowpass',f:[200,800],a:T*.36,d:.012,g:1.3})}));
[0,1].forEach(i=>def('ts.shot'+i,.6,.9,K=>{tick(K,0,1);for(const[t,p]of[[0,0],[.014,-.6],[.026,.6]]){K.n({t,f:[3800-i*300,900],q:.9,a:.001,d:.085,g:1.9,p});K.n({t,f:1900+i*150,q:1.2,a:.0008,d:.024,g:1.6,p})}body(K,0,168-i*12,.085,2);thump(K,0,122,.9,.8);wet(K,.02,.5)},.15));
def('ts.split',1,.95,K=>{K.n({f:[700,3600],q:.9,a:.11,d:.02,g:2});crack(K,.03,1900,.1,1.2,9);for(const[t,p,f]of[[.13,-.65,128],[.2,.65,150]]){thump(K,t,f,1.2,1);wet(K,t,1.2,p);K.n({t,f:[2600,700],q:.9,a:.001,d:.06,g:1.7,p})}tsHn(K,.33,.8,0,-.6);tsHn(K,.4,.8,1,.6)},.25);
def('ts.merge',1.7,1,K=>{K.n({f:[500,2400],q:1,a:.36,d:.03,g:1.6,p:-.5});K.n({f:[420,2100],q:1,a:.36,d:.03,g:1.6,p:.5});for(let k=0;k<6;k++)wet(K,.04+k*.055,.4+k*.08,(k%2?1:-1)*(.7-k*.1));const t=.4;tick(K,t,1.1);thump(K,t,82,1.8,1.9);body(K,t+.004,156,.15,1.7);crack(K,t,1000,.14,1.2,10);wet(K,t,1.2);rumble(K,t+.04,66,.9,.8);[0,1,2].forEach(i=>tsHn(K,t+.16+i*.06,1.1,i,[-.5,.5,0][i]))},.45);
// 둘레에 화살을 꽂음 0.75초: 아홉 발이 돌아가며 빠르게 박힌 뒤 조인다. 세 번 치는 뿔과 헷갈리지 않게 잘게 센다
def('ts.ring',.78,.82,K=>{for(let k=0;k<9;k++){const t=.02+k*.05,a=k/9*6.28;K.n({t,f:[2400,1100],q:1.1,a:.001,d:.018,g:1.6,p:Math.cos(a)*.7});woody(K,t+.004,.035,330+k*22,.9);body(K,t,205+k*6,.03,1)}K.n({t:.46,f:[480,2600],q:1,a:.28,d:.012,g:1.9});K.n({t:.46,w:'lowpass',f:[180,760],a:.28,d:.012,g:1.4})});
def('ts.burst',1,1,K=>{tick(K,0,1.1);thump(K,0,100,1.6,1.5);body(K,.004,182,.12,1.7);crack(K,.002,1900,.12,1.3,14);K.n({f:[4200,700],q:.7,a:.001,d:.14,g:2});for(let k=0;k<9;k++){const a=k/9*6.28;K.n({t:.02+k*.008,f:[3000,1300],q:1.2,a:.001,d:.05,g:.9,p:Math.cos(a)*.8})}debris(K,.05,.4,12,1100,.7)},.3);
// 지쳐 주저앉음: 털썩, 그리고 「빈틈」의 유리 세 음
def('ts.tired',1.6,.78,K=>{K.n({f:[1500,420],q:1,a:.03,d:.2,g:1.4});thump(K,.12,112,1.2,1.2);wet(K,.12,1);body(K,.26,150,.07,1);bmFree(K,.2)},.5);
// 이기고 빼앗음 2.9초: 무너짐, 가운데 조각이 1.3초에, 양옆 둘이 1.85초에 몸으로 들어와 1.9초에 셋이 하나로 울린다
def('ts.win',3.9,1,K=>{tick(K,0,1.1);thump(K,0,84,1.8,1.9);body(K,.004,166,.15,1.7);crack(K,.002,1500,.2,1.3,16);K.n({f:[3800,500],q:.7,a:.001,d:.4,g:1.6,r:.4});ghost(K,.05,.8,1);
 const fly=(a,b,p,n)=>{K.n({t:a,f:[600,2900],q:1.4,a:(b-a)*.94,d:.02,g:1.3,p});for(let k=0;k<7;k++)starBit(K,a+(b-a)*(1-Math.pow(1-k/7,1.8)),n,.16+.035*k,.14);tick(K,b,.7);body(K,b,196,.06,1.4)};fly(.55,1.3,0,'d5');stGlass(K,1.3,'d4',1,.9);fly(1.1,1.85,-.6,'a5');fly(1.1,1.85,.6,'d6');
 const t=1.9;thump(K,t,92,1.7,1.8);body(K,t+.004,184,.14,1.6);flameUp(K,t,.5,.8);tsN.forEach((n,i)=>{warmBell(K,t+i*.07,hz(midi(n)),1.5,.55);stGlass(K,t+i*.07,['d5','a5','d6'][i],1.1,1.2)});I.brass(K,t,hz(midi('d3')),.5,.35,{r:.4});I.brass(K,t,hz(midi('a3')),.5,.28,{r:.4})},.9);
/*R87E*/
const WHO={bella:[.88,225,0,.085],gordon:[1.12,92,.3,.12],shaman:[1.02,128,.55,.1],maren:[.86,238,0,.095],torby:[.6,360,.15,.07],kaira:[.92,185,0,.09],iren:[.9,205,0,.11],noa:[1,140,.1,.12],first:[1.02,112,.1,.13],me:[1,130,0,.09],isla:[.94,172,.22,.125],mio:[.6,335,0,.075],mio2:[.6,335,0,.085],somni:[.86,212,.4,.135],duna:[.64,292,0,.08],bardan:[1.38,80,.35,.155],
// 12층 종이 사람
bandi:[.9,214,0,.098,'p'],six:[.6,318,.1,.068,'p'],dure:[1.1,112,.28,.14,'p'],umb:[.84,252,0,.08,'p'],
// 13층 바닷가
batu:[1.2,122,.4,.085],onpil:[1.06,118,.22,.145],jajang:[.88,196,.3,.15,'s'],ttoru:[.62,322,0,.07],
// 14층 하루만 사는 나라. 여왕이 시계를 내려놓으면 태엽 소리가 사라진다
bomi:[.58,368,0,.07],halmi:[.9,208,.25,.13,'t'],queen2:[.9,200,.3,.14],noreut:[1.14,104,.2,.095],soso:[.94,172,0,.064],dungsil:[.84,246,0,.105],pony:[.7,285,.4,.085,'t'],
// 15층 색이 바랜 사람들
luka:[.72,262,0,.085],kn1:[1.06,108,.15,.15,'g'],kn2:[.92,178,.1,.145,'g'],kn3:[1.18,90,.25,.155,'g'],eldan:[1.02,124,.12,.125,'g'],mora:[.88,212,.12,.14,'g'],haron:[1.3,84,.3,.16],
etc:[1,150,.1,.095]},
// 한 사람이 여러 이름으로 나올 때
TALIAS={somni12:'somni',bomi2:'bomi',pony2:'pony'},
TTEX={p:(K,t,q,d)=>pcrisp(K,t,d,4,1900,2600,.5),s:(K,t,q,d)=>K.n({t,f:[700,1100,800],q:.9,a:d*.5,d:d*1.1,g:.16}),t:(K,t,q,d)=>{for(let k=0;k<2;k++)K.n({t:t+d*(.3+k*.5),f:2300+k*300,q:3,a:.0005,d:.008,g:.55})},g:(K,t,q,d)=>K.n({t,f:[620,980,700],q:1.3,a:d*.3,d:d*1.3,g:.5})};
for(const w in WHO)for(let k=0;k<7;k++)def('t.'+w+'.'+k,.24,.34,K=>{const[z,f,ro,sp]=WHO[w],r=K.r,V='aeoyuiw',a=V[k],b=V[(k*3+2)%7],q=f*(.92+r()*.22),tx=WHO[w][4];if(k%3===0)K.n({f:1500+r()*2500,q:1.5,d:.02,g:.25});voice(K,{t:k%3===0?.012:0,f:[q,q*(k%2?1.08:.94)],d:sp*1.35,v:a+b,z,g:tx==='g'?.3:.55,b:tx==='g'?1.1:.1,a:.012,s:.6,rough:ro?[30,ro]:null});if(tx)TTEX[tx](K,0,q,sp)});

// ── 그리기: 악보를 소리 데이터로 ──
const run=c=>new Promise((ok,no)=>{c.oncomplete=e=>ok(e.renderedBuffer);const p=c.startRendering();if(p&&p.then)p.then(ok,no)});
const peakOf=b=>{let p=0;for(let c=0;c<b.numberOfChannels;c++)for(const x of b.getChannelData(c))if(x>p)p=x;else if(-x>p)p=-x;return p};
async function drawS(n){const s=S[n],K=studio(s.len,SR,s.rev||0,hash(n)),was=STY;if(was==='f')STY=/^h\.\w+\.\d$/.test(n)?'e':'c';const lift=STY>'c'?.74:1;try{s.fn(K)}finally{STY=was}const b=await run(K.c),N=b.length;if(/^(sm\.bd|bb\.)\d/.test(n)){const q=2.1/(peakOf(b)||1);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<N;i++)d[i]=Math.tanh(d[i]*q)}}if(n==='uf.land'){const q=2.6/(peakOf(b)||1);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<N;i++)d[i]=Math.tanh(d[i]*q)}}if(n==='dw.anvil'||n==='br.axe'||/^ts\./.test(n)||/^q5\./.test(n)||/^lm\./.test(n)||/^(gc|lw)\./.test(n)||/^aw\./.test(n)||/^(mr|tk)\./.test(n)||/^(jh|rt|gb)\.|^(sp\.still|fl\.(spout|calm)|em\.blow|sh\.(land|up))|^j\.crusher1\.e$|^jx\.(shadow2|outlaw2|crusher3)\.e/.test(n)){const q=2.8/(peakOf(b)||1);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<N;i++)d[i]=Math.tanh(d[i]*q)}}if(/^im\./.test(n)){const q=(n.endsWith('.L')?3.4:3.8)/(peakOf(b)||1);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<N;i++)d[i]=Math.tanh(d[i]*q)}}if(/^(h|kill|k|el|bite|gi|dm\.(slam|crack|kneel|sweepgo|wave|roar|win|arm|rockhit\d)|jx\.(berserk[23]\.[ce]|\w+\.(e\d?|h\d|s\d|u)|grove2\.c|bulwark2\.c|feral2\.c)|gn\.(six|shot\d+|close)|s10\.(tossed|claw\d|vinepop|peck|piercego|blinkpop|linkpop|stormpop|buck|pouchpop|ram|yank|pull|break|kegpop|pothit|potboom|magset|magend|toypop)|f13\.(snap|stuck|skip\d|eel|curl|roll\d|bump\d|claw|burst)|f14\.(pop|stab|strike\d|again\d|step\d)|f15\.(knock\d|four|shut|clank\d|yank|march\d|gape|fist\d|last|frame|mark\d|mfour)|f12\.(cut\d|dive|fall|card\d|tear\d|snip)|hs\.(near|me|wood\d?|stuck|splash\w)|gs\.(stick|fall|break|slam)\d|gs\.burst|ct\.(p|b|h|lv))\b|^ct\.(pop|pull|boom|hold)/.test(n)){const q=4.2/(peakOf(b)||1);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<N;i++)d[i]=Math.tanh(d[i]*q)}}if(/^nw\.(wa|last|brk|gate|mend|swing)|^[ucdj]\.|^r\.|^b\.(e|s|l|k|go)|^hurt$/.test(n)){const q=(/^b\.(k|go)|^r\.c|^j\.\w+\.[cxu]$|\.c$|^c.maren|^d.(up|free)/.test(n)?(n==='j.bulwark1.u'?4.5:2.4):/^d\.|^hurt/.test(n)?3.6:/^r\.s/.test(n)?4:/^u.(dragon|doom)/.test(n)?6:5)/(peakOf(b)||1);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<N;i++)d[i]=Math.tanh(d[i]*q)}}const vm=/^v\.\w+\.(\w+)\.\d$/.exec(n),p=peakOf(b)||1,g=(vm?VLV[VST][vm[1]]:s.lv)*.9/p*(/^(h|kill)\b/.test(n)?lift:1);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<N;i++)d[i]*=g*(N-i<1800?(N-i)/1800:1)}return b}
// 음악 파일: 「백층 미궁」 곡을 music-src.js로 그려 mp3로 구운 것. 앞뒤에 0.15초씩 겹쳐 담아, 어느 기기에서 풀어도 이음매 없이 돈다
const LEN=/*LEN*/{town:62.608696,f1:64.615385,f2:54.857143,f3:51.428571,f4:66.206897,f5:58.77551,f6:57.6,f7:60.0,f8:61.935484,f9:75.789474,f10:58.181818,boss:66.666667,boss5:60.0,boss10:76.8,title:65.454545,night:60.0,night2:60.0,f11:70.0,lplain:62.608696,lforest:62.608696,lswamp:62.608696,lfight:62.608696,f12:64.285714,f12b:64.285714,f13:68.571429,f14:59.52381,f14b:60.952381,f15:64,f15b:64,boss15:66.315789,ltoad:62.608696,dooma:64,doomb:64}/*END*/,EDGE=.1;
async function loadM(n){const r=await fetch(SND.base+n+'.mp3');if(!r.ok)throw Error(n);const a=await r.arrayBuffer();return new Promise((ok,no)=>{const p=ctx.decodeAudioData(a,ok,no);if(p&&p.catch)p.catch(no)})}

// ── 틀기 ──
let ctx=null,gM,gS,gV,gA,cur=null,want=null,mc=new Map,busy={},last={},live=0,q=[],pumping=false,lis=[];
const cache={},set={all:.8,music:.7,sfx:.8,voice:.7,mute:false};try{Object.assign(set,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
function apply(){if(!ctx)return;const t=ctx.currentTime;gA.gain.setTargetAtTime(set.mute?0:set.all,t,.03);gM.gain.setTargetAtTime(set.music,t,.03);gS.gain.setTargetAtTime(set.sfx,t,.03);gV.gain.setTargetAtTime(set.voice,t,.03)}
function unlock(){if(!AC)return null;if(!ctx){try{ctx=new AC({latencyHint:'interactive'})}catch(e){ctx=new AC}
    gA=ctx.createGain();gA.gain.value=0;const l=ctx.createDynamicsCompressor();l.threshold.value=-6;l.knee.value=5;l.ratio.value=8;l.attack.value=.007;l.release.value=.18;SND.an=ctx.createAnalyser();SND.an.fftSize=2048;gA.connect(l);const h=ctx.createGain(),ws=ctx.createWaveShaper(),cv=new Float32Array(1025);h.gain.value=.4;for(let i=0;i<1025;i++){const x=(i/512-1)*2.5,q=Math.abs(x);cv[i]=q<.7?x:Math.sign(x)*(.7+.27*Math.tanh((q-.7)/.27))}ws.curve=cv;l.connect(h);h.connect(ws);ws.connect(SND.an); // 여러 소리가 겹쳐도 찢어지지 않게 끝을 둥글린다
    SND.an.connect(ctx.destination);
    SND.duck=ctx.createGain();smG=ctx.createGain();smG.connect(gA);SND.duck.connect(smG);gH=ctx.createGain();gH.connect(SND.duck);gM=ctx.createGain();gM.connect(gH);gS=ctx.createGain();gB=ctx.createGain();gB.connect(gS);gD=ctx.createGain();gK=ctx.createGain();gI=ctx.createGain();gS.connect(gK);gK.connect(gD);gI.connect(gD);gD.connect(gA);smB=ctx.createGain();smB.connect(gS);gV=ctx.createGain();gV.connect(gA);apply();
    warm(CORE);warm(Object.keys(S).filter(n=>n.startsWith('im.')&&n.endsWith('.L')));if(want){const w=want;want=null;music(w)}}
  if(ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{});return ctx}
// 자주 쓰는 소리는 미리, 나머지는 처음 부를 때 만든다. 한 번에 하나씩이라 게임이 끊기지 않는다
const CORE=['tick','open','close','roll','kill','hurt','gold','junk','warn','boom','eshot','potion','slam'];
function warm(L){for(const n of L)if(S[n]&&!cache[n]&&!q.includes(n))q.push(n);pump()}
async function pump(){if(pumping)return;pumping=true;while(q.length){const n=q.shift();if(!cache[n])try{await need(n)}catch(e){}await new Promise(r=>setTimeout(r,4))}pumping=false}
const need=n=>!S[n]?need(n.replace(/\.atk\d$/,'.atk')+'.0'):cache[n]?Promise.resolve(cache[n]):busy[n]||(busy[n]=(/^y\./.test(n)?yclip(n):/^v\.\w+\.(atk|skill|hurt|die)\.\d$/.test(n)&&(VST==='h'||VST==='w')?vclip(n):drawS(n)).then(b=>{cache[n]=b;delete busy[n];return b}));
// 효과음: o = {v 크기, p 좌우 -1~1, k 높낮이, gap 같은 소리 사이 최소 간격(초), late 늦어도 되는지}
let swing=null,gH=null,grp={t:-9,n:0,c:0},var0=0;
function sX(u,v){return SND.sx?SND.sx(u,v):u} // 땅의 거리를 화면의 가로 거리로
function p(n,o={}){if(fdOn&&/^st\.drop\d/.test(n)&&ctx&&ctx.state==='running')return fdRare(+n[7]>2?2:+n[7]>1?1:0,o);if(o.d>380)o={...o,v:(o.v??1)*Math.max(.25,1-(o.d-380)/600)};if(n.includes('.gunner')&&!S[n]&&n[0]!=='v')n=n.replace('.gunner','.elf');if(GI)[n,o]=giP(n,o);if(ctx&&ctx.currentTime<smQ&&!/^(sm|v|y)\./.test(n))return;if(!o.nw&&n.startsWith('nw.'))return night(n,o);if(!S[n]){const m=/^v\.(\w+)\.(atk\d|skill|hurt|die)$/.exec(n);if(m&&RV[m[1]])vox(m[1],m[2],o);return}o=bbW(n,o);farTap(n);imT(n);fsCast(n);if(ctx&&ctx.currentTime<ulQ&&n.startsWith(ulN))return;lis.forEach(f=>f(n));if(!ctx||ctx.state!=='running'||set.mute)return;const t=ctx.currentTime;if(t<boomT&&(n==='doomboom'||n==='boomL')||t-senT<.05&&(n==='warn'||n==='beamup'))return;if(t-(last[n]??-9)<(o.gap??.045))return;last[n]=t;const b=cache[n];
  if(!b){need(n).then(b=>{if(ctx.currentTime-t<(o.late??.18))fire1(n,b,o)}).catch(()=>{});return}fire1(n,b,o)}
// 스킬이 터지는 동안 비켜날 소리(휘두르기, 평타, 몬스터의 화살과 터짐). 위험을 알리는 warn과 목소리는 그대로 둔다
let gB=null;const rmBK=/^(sw|h|hit|e|tz|kill|r)[.\d]|^(eshot|charge|slam|block)$/;
function room(n,o){const q=TNX[n];if(!gB||!q||q[2]<.85||(o.d||0)>380)return;const a=ctx.currentTime+(o.at||0)+q[0],g=gB.gain;g.cancelScheduledValues(a);g.setTargetAtTime(.3,a,.012);g.setTargetAtTime(1,a+.42,.14)}
function fire1(n,b,o){const jc=/^j\..+\.c$/.test(n);if(live>26||jc&&!jobQ)return;const s=ctx.createBufferSource(),g=ctx.createGain(),vo=/^(v|y|t|m|roar)\./.test(n);s.buffer=b;s.playbackRate.value=(o.k||1)*(/^(sw|hit|kill|gold|junk|eshot|step|m|v|boom|h|n)\b/.test(n)?.94+Math.random()*.12:1);g.gain.value=(o.v??1)*(n.startsWith('sw.')?.6:1);if(/^u\..+\.e$|^u\.(golem|sand|dull)\.h/.test(n))usrc={g,t:ctx.currentTime,v:g.gain.value};if(jc)jobG={g};if(/^b\.r\d/.test(n))bigR={g,t:ctx.currentTime};if(n==='d.stun')stunG={g,t:ctx.currentTime};if(n.startsWith('sw.'))swing={g,t:ctx.currentTime};s.connect(g);let x=g;if(o.p&&ctx.createStereoPanner){const q=ctx.createStereoPanner();q.pan.value=Math.max(-.8,Math.min(.8,o.p));g.connect(q);x=q}x.connect(vo?gV:rmBK.test(n)?gB:/^im\./.test(n)?gI:gS);room(n,o);live++;s.onended=()=>{live--;x.disconnect()};s.start(o.at?ctx.currentTime+o.at:0);
  if(/^(roar|legend|bosskill|clear|doomboom|die|knock3)/.test(n)){const d=SND.duck.gain,t=ctx.currentTime;d.cancelScheduledValues(t);d.setTargetAtTime(.35,t,.05);d.setTargetAtTime(1,t+b.duration*.55,.5)}}
// 맞았을 때 부른다: o = { race 종족, crit 치명타, fin 3타, skill 기술, heavy 묵직한 기술, nat 성질, big 정예·수호자, p 좌우 }
// 한 번에 여럿이 맞으면 세 번까지 살짝 어긋나게 겹쳐 「드드득」 들리게 한다. 닿는 순간 휘두르는 소리와 음악은 잠깐 물러난다
function hit(o){if(o.skill){if(ctx)farDip(.5,.25);if(ctx&&swing&&ctx.currentTime-swing.t<.6){swing.g.gain.setTargetAtTime(.12,ctx.currentTime,.012);swing=null}if(o.nat)p('n.'+o.nat,{p:o.p,v:.8,at:.008,gap:.09});imp(o);return}const t=ctx?ctx.currentTime:0;if(t-grp.t>.034||!ctx)grp={t,n:0,c:0};const k=grp.n++,strong=o.fin||o.heavy;if(!k&&ctx)farDip(.5,.25);if(k>2&&!(o.crit&&!grp.c))return;
  var0=(var0+1+(Math.random()*2|0))%3;const at=k*.026,v=(k?.55:1)*(t<soft?.4:1),n=o.skill?(o.heavy?'h.heavy':'h.multi.'+var0):o.fin?'h.'+o.race+'.fin':'h.'+o.race+'.'+var0;
  if(k<3)p(n,{p:o.p,v,at,gap:.02,late:.12});if(o.crit&&!grp.c){grp.c=1;p('h.crit',{p:o.p,at,gap:.06,late:.12})}if(!k&&o.nat)p('n.'+o.nat,{p:o.p,v:.8,at:.008,gap:.09});
  if(!ctx||k)return;if(swing&&t-swing.t<.6){swing.g.gain.setTargetAtTime(.12,t,.012);swing=null}
  const q=o.crit?.45:strong?.55:o.big?.75:.85,d=gH.gain;d.cancelScheduledValues(t);d.setTargetAtTime(q,t,.006);d.setTargetAtTime(1,t+(o.crit||strong?.13:.05),.09)}
// 쓰러질 때마다 부른다: slay({p 좌우, big 정예}). 같은 순간에 쓰러진 수는 저절로 센다. 0.45초 안에 이어지면 계속 더한다
// 셋째, 여섯째, 그 뒤로는 여섯 마리마다 큰 소리가 한 번씩 얹힌다. 소리마다 몇 마리까지 겹칠지를 정해 두어 열 마리가 죽어도 뭉개지지 않는다
const sl={n:0,t:-9,tier:0,q:[]};
function slay(o={}){sl.q.push(o);if(sl.q.length===1)queueMicrotask(()=>{const L=sl.q;sl.q=[];if(!ctx)return;const t=ctx.currentTime;if(t-sl.t>.45)sl.n=sl.tier=0;sl.t=t;const n0=sl.n;sl.n+=L.length;
  L.slice(0,5).forEach((q,i)=>{const c=Math.min(6,n0+i);p('k.pop'+(n0+i)%4,{p:q.p,at:.03+i*.034+(i?Math.random()*.012:0),v:i?.8-.07*i:1,k:1+c*.035,gap:-1,late:.15});if(q.big)p('kill.big',{p:q.p,at:.02,late:.2})});
  const T=sl.n>=6?1+Math.floor(sl.n/6):sl.n>=3?1:0;if(T>sl.tier){sl.tier=T;const six=T>1,at=six?.085:.06;p(six?'k.six':'k.three',{at,gap:.12,late:.2});
    const h=gH.gain,d=SND.duck.gain;h.setTargetAtTime(six?.4:.6,t+.02,.02);h.setTargetAtTime(1,t+(six?.3:.16),.1);if(six){d.cancelScheduledValues(t);d.setTargetAtTime(.45,t+.02,.03);d.setTargetAtTime(1,t+.5,.3)}}});return true}
const slayWarm=()=>warm(['k.pop0','k.pop1','k.pop2','k.pop3','k.three','k.six','kill.big']);
// 혼석 기술이 부른다: soul(기술, 때, o). 때는 'c' 시전, 'h' 맞는 순간(여러 번이면 매번), 'e' 마무리. 마무리가 없는 기술은 'e'를 불러도 맞는 소리가 난다
// 마지막 한 방 앞의 고요는 게임의 soulHush가 만든다. 화면 멈춤만큼 박자가 밀리므로 여기서 시간을 미리 재지 않는다
// 부르고 나서 곧바로 이어지는 공통 타격음은 작아진다. 기술마다의 소리가 앞에 서게 하려는 것이다
// 음악을 낮추는 일은 hit()이 만지지 않는 SND.duck에서 한다. 그래야 맞을 때마다 고요가 지워지지 않는다
let soft=-9,boomT=-9,hitT=-9,uk=0;const UBIG={dragon:1,doom:1},USOFT={dragon:.12,sand:.2,abyss:.2};
const uname=(id,w)=>w==='e'&&!S['u.'+id+'.e']||w==='h'?'u.'+id+'.h'+(uk=(uk+1)%3):'u.'+id+'.'+w;
function soul(id,w,o={}){if(!S['u.'+id+'.c'])return false;const q=ctx?ctx.currentTime:0;if(w==='h'&&ctx){if(q-hitT<(USOFT[id]||.05))return true;hitT=q}const n=uname(id,w);p(n,{gap:w==='h'?USOFT[id]||.05:.05,late:w==='c'?.35:.2,...o});if(!ctx)return true;const t=ctx.currentTime;if(w!=='c')soft=t+.07;if(w==='e')boomT=t+.14;
  const d=SND.duck.gain,big=UBIG[id];d.cancelScheduledValues(t);
  if(w==='c'){d.setTargetAtTime(big?.4:.7,t,.02);d.setTargetAtTime(big?.55:1,t+.25,.1);if(big)d.setTargetAtTime(1,t+2.8,.4)}
  else if(w==='e'){d.setTargetAtTime(.2,t,.012);d.setTargetAtTime(1,t+(big?1.5:.5),.35)}
  return true}
// 동료가 부른다: ally(동료, 때, {say:false면 외침 없이}). 전용 소리가 아직 없는 동료면 false. 합동 공격이 나오는 순간 울리고 있던 혼석 기술의 여운은 잠깐 작아진다
let usrc=null;const yk={};
const AW={help:'a',tick:'t',block:'b',call:'c',duo:'j'};
function ally(id,w,o={}){if(w==='j'){if(!ally(id,'call',o))return false;p('c.'+id+'.j',{late:.25,...o,at:.2});return true}w=AW[w]||w;const n='c.'+id+'.'+w;if(!S[n])return false;p(n,{gap:w==='t'?.3:.1,late:.25,...o});if(w==='a'||w==='c'){const y='y.'+id+'.'+((w==='c'?2:0)+(yk[id+w]=(yk[id+w]||0)+1)%2);if(S[y]&&o.say!==false)p(y,{at:w==='c'?.02:.1,late:.3})}if(ctx&&w!=='t'){const t=ctx.currentTime;if(usrc&&t-usrc.t<2.5){const g=usrc.g.gain;g.setTargetAtTime(usrc.v*.35,t,.03);g.setTargetAtTime(usrc.v*.7,t+.9,.3)}const d=SND.duck.gain;d.cancelScheduledValues(t);d.setTargetAtTime(.5,t,.02);d.setTargetAtTime(1,t+.6,.3)}return true}
const allyWarm=id=>warm(Object.keys(S).filter(n=>n.startsWith('c.'+id+'.')||n.startsWith('y.'+id+'.')));
// 주인공이 맞은 반응을 부른다: react(반응, {race, big 가장 큰 공격, t 기절의 길이(초), p, v}). 반응은 flinch push fly land up stun free break
// push, fly, stun은 예전의 'hurt'를 대신한다. 기절하는 동안 음악이 멀어지고, free나 break를 부르면(또는 t가 지나면) 돌아온다
let stunG=null,rk=0;
function react(w,o={}){const n=w==='flinch'?'d.flinch'+(rk=(rk+1)%3):w==='push'?'d.push'+(rk=(rk+1)%3):w==='land'?'d.land.'+(WEAR[o.race]?o.race:'barb'):'d.'+w;if(!S[n])return false;
  p(n,{gap:.05,late:.2,...o,k:o.big&&w!=='stun'?.86:o.k});if(!ctx)return true;const t=ctx.currentTime,d=SND.duck.gain;
  if(w==='stun'){d.cancelScheduledValues(t);d.setTargetAtTime(.22,t,.04);d.setTargetAtTime(1,t+(o.t||.8),.15)}
  if(w==='free'||w==='break'){if(stunG&&t-stunG.t<2)stunG.g.gain.setTargetAtTime(0,t,.03);stunG=null;d.cancelScheduledValues(t);d.setTargetAtTime(1,t,.08)}
  return true}
const reactWarm=race=>warm(['d.flinch0','d.flinch1','d.flinch2','d.push0','d.push1','d.push2','d.fly','d.land.'+race,'d.up','d.stun','d.free','d.break']);
// 직업 스킬이 부른다: job(직업, 때, o). 직업은 'berserk' 'crusher' 'wind' 'shadow', o.n은 몇째 스킬인지(없으면 1). 때는 c 시작, h 맞을 때마다, e 가장 센 순간, x 그 기술에만 있는 순간, stop 끊김
// c의 소리는 e나 stop을 부르면 그 자리에서 끊긴다. 모으는 시간이 달라져도 맞는다
let jobG=null,jk=0,jhT=-9;const JGAP={wind:.04},J6D={grove:.07,bulwark:.06,rime:.1};let jeT=-9;
function job(id,w,o={}){const u='j.'+id+(o.n||1)+'.';if(!S[u+'c'])return false;const t=ctx?ctx.currentTime:0,d=ctx&&SND.duck.gain;
  if((w==='e'||w==='stop')&&jobG){jobG.g.gain.setTargetAtTime(0,t,w==='e'?.012:.05);jobG=null}
  if(w==='stop'){jobQ=false;if(d){d.cancelScheduledValues(t);d.setTargetAtTime(1,t,.08)}return true}
  if(w==='h'&&ctx){if(t-jhT<(JGAP[id]||.05))return true;jhT=t}
  if(w==='u'){const n=u+'u',big=id==='bulwark';if(!S[n])return false;p(n,{gap:big?.08:.25,late:.15,...o});if(d&&big){soft=t+.12;d.cancelScheduledValues(t);d.setTargetAtTime(.4,t,.01);d.setTargetAtTime(1,t+.28,.2)}return true}
  const n=u+(w==='h'?'h'+(jk=(jk+1)%3):w);if(!S[n])return false;if(J6D[id]){if(w==='e')jeT=t;else if(w==='h'&&t-jeT<.04)o={at:J6D[id],v:.6,...o}}jhPlate(id,w,o);if(w==='c')jobQ=true;if(w==='e')jobQ=false;p(n,{gap:.03,late:w==='c'?.35:.2,...o});if(!d)return true;
  if(w==='h'||w==='e')soft=t+.07;
  if(w==='c'){d.cancelScheduledValues(t);d.setTargetAtTime(id==='shadow'?.3:.75,t,.06);d.setTargetAtTime(1,t+(id==='shadow'?2.2:.25),.2)}
  if(w==='e'){d.cancelScheduledValues(t);d.setTargetAtTime(.35,t,.012);d.setTargetAtTime(1,t+.3,.25)}
  return true}
let jobQ=false;const jobWarm=id=>warm(Object.keys(S).filter(n=>n.startsWith('j.'+id)));
// 몬스터 등급이 부른다: rank(때, 이름, {p, v, r 몬스터의 반지름}). 때는 sen 문장(이름은 특성), cry 정예의 외침(이름은 특성), wake·die 전설(bear echo mush), up 다시 일어남
let senT=-9,cryT=-9,ck=0;const RCRY={rage:'frenzy drain twice crit bleed blast swift quake',call:'pack rally rise mend split regen'},cryOf=k=>RCRY.rage.split(' ').includes(k)?'rage':RCRY.call.split(' ').includes(k)?'call':'trick';
function rank(w,id,o={}){const t=ctx?ctx.currentTime:0,n=w==='sen'?'r.s.'+(SG[id]?id:'twice'):w==='cry'?'r.c.'+cryOf(id)+(ck^=1):'r.'+({wake:'w',die:'d',up:'u'})[w]+'.'+id;if(!S[n])return false;
  if(ctx){if(w==='cry'){if(t-cryT<.35||t-senT<.3)return true;cryT=t}if(w==='sen'){if(t-senT<.12)return true;senT=t}}
  p(n,{gap:w==='sen'?.4:.1,late:w==='sen'?.12:.3,k:w==='cry'&&o.r?Math.max(.8,Math.min(1.25,Math.pow(18/o.r,.5))):1,...o});if(!ctx||w==='cry')return true;const d=SND.duck.gain;d.cancelScheduledValues(t);
  if(w==='sen'){d.setTargetAtTime(.5,t,.015);d.setTargetAtTime(1,t+.4,.15)}else{d.setTargetAtTime(.25,t,.03);d.setTargetAtTime(1,t+(w==='up'?.5:1.4),.35)}return true}
const rankWarm=(w,id)=>warm(w==='sen'?['r.s.'+id]:Object.keys(S).filter(n=>new RegExp('^r\\..\\.'+w+'$').test(n)));
// 큰 기술(혼석 문장)이 부른다: big('ready', 칸 0~2) 단추가 빛남, big('out', 칸) 못 쓰고 꺼짐, big('go') 누른 순간, big('hit', {id:'barb0', k:특성이나 재료, pair:이름 있는 짝이면 참, p}) 첫 타격, big('step', {id, p}) 이어지는 타격마다, big('last', {id, k, p}) 가장 센 마지막 타격(지금은 회전 베기만)
// 재료는 몸통의 센 순간에 가리지 않을 만큼 뒤에 놓는다
let bigR=null;const BAT={barb0:.05,barb1:.05,barb2:.42};const BMAP={fire:'blast trail',ice:'chill',thunder:'chain swift pierce',blood:'bleed drain crit frenzy',grav:'pull',twin:'twice vanish ambush',venom:'pool curse',giant:'barrier shell quake split',dark:'rise steal',leaf:'mend regen bind rally pack'},bigK=k=>BK[k]?k:Object.keys(BMAP).find(m=>BMAP[m].split(' ').includes(k));
function big(w,o){const t=ctx?ctx.currentTime:0,d=ctx&&SND.duck.gain;
  if(w==='ready'){p('b.r'+Math.max(0,Math.min(2,o|0)),{gap:.3,late:.35});if(d){d.cancelScheduledValues(t);d.setTargetAtTime(.7,t,.03);d.setTargetAtTime(1,t+.45,.15)}return true}
  if(bigR&&(w==='go'||w==='hit')&&t-bigR.t<1.3)bigR.g.gain.setTargetAtTime(0,t,.03);bigR=null;
  if(w==='out'){p('b.out',{late:.4});return true}
  if(w==='go'){p('b.go',{late:.1});if(d){d.cancelScheduledValues(t);d.setTargetAtTime(.35,t,.03);d.setTargetAtTime(1,t+1.2,.3)}return true}
  o=o||{};const k=bigK(o.k);if(w==='step'){const n='b.s.'+o.id;if(!S[n])return false;p(n,{gap:.05,late:.12,p:o.p,v:o.v,k:.94+Math.random()*.12});soft=t+.05;return true}
  if(w!=='hit'&&w!=='last')return false;const e=(w==='hit'?'b.e.':'b.l.')+o.id;if(!S[e])return false;p(e,{gap:.1,late:.2,p:o.p,v:o.v});if(k)p('b.k.'+k,{gap:.1,late:.2,p:o.p,v:(o.v??1)*(w==='hit'&&S['b.l.'+o.id]?.75:1),at:/grav|ice|twin/.test(k)?0:BAT[o.id]||.05});if(o.pair&&w==='hit')p('b.pair',{gap:.1,late:.25,v:o.v});
  soft=t+.1;boomT=t+.14;if(d){d.cancelScheduledValues(t);d.setTargetAtTime(.15,t,.012);d.setTargetAtTime(1,t+(o.pair?1.1:.6),.35)}return true}
// 문장을 끼우거나 구역에 들어갈 때: bigWarm([{id, k, pair}])
const bigWarm=(L=[])=>warm(['b.r0','b.r1','b.r2','b.out','b.go'].concat(...L.map(o=>['b.e.'+o.id,'b.s.'+o.id,'b.l.'+o.id,'b.k.'+bigK(o.k)].concat(o.pair?'b.pair':[]))));
// 등불의 맹세가 부른다: vow('swear' 맹세 | 'break' 깨짐 | 'done' 이룸, {at 몇 초 뒤에}). 깨지는 소리는 싸움이 이어지므로 짧고, 음악을 잠깐만 낮춘다
const vowWarm=()=>warm(['vow.swear','vow.break','vow.done']);
function vow(w,o={}){const n='vow.'+w;if(!S[n])return false;p(n,{gap:.5,late:.4,...o});if(ctx){const t=ctx.currentTime+(o.at||0),d=SND.duck.gain,[v,h]={swear:[.4,1.3],break:[.45,.35],done:[.35,1.9]}[w];d.setTargetAtTime(v,t,.04);d.setTargetAtTime(1,t+h,.35)}return true}
// 마을을 지키는 밤: 이름이 nw.으로 시작하는 소리. SN.p('nw.gate') 하나로 음악 낮추기, 좌우, 간격까지 한다. 길목을 알면 nw.gate.e처럼 n, e, s를 붙인다
const NWG={n:0,e:.6,s:-.35},NWI={gate:.28,fire:.35,mend:.8,swing:.15},NWC={bell:[.3,2.6],w:[.6,1],urge:[.7,.3],last:[.5,1.2],brk:[.4,.8],lose:[.2,2.4],win:[.12,3.8]};
function night(n,o){if(!S[n])return;const[,w,g]=n.split('.');const c=NWC[w],t=ctx?ctx.currentTime:0,gap=o.gap??NWI[w]??.3;if(ctx&&t-(last[n]??-9)<gap)return;p(n,{late:/^(gate|fire|swing)$/.test(w)?.12:.5,p:g?NWG[g]:0,...o,gap,nw:1});
  if(ctx&&c){const d=SND.duck.gain,a=t+(o.at||0);d.cancelScheduledValues(t);d.setTargetAtTime(c[0],a,.04);d.setTargetAtTime(1,a+c[1],.35)}}
let nwW=0;function nwWarm(){if(nwW)return;nwW=1;warm(Object.keys(S).filter(n=>n.startsWith('nw.')));if(ctx)for(const n of['night','night2'])fetch(SND.base+n+'.mp3').catch(()=>{});else nwW=0}
// 매 프레임 불러도 된다. 가장 급한 길목 하나('n'|'e'|'s')와 그 길목의 남은 체력(0~1). 급한 곳이 없으면 null. 체력이 줄수록 자주 울린다
let ng={g:null,t:-9};function nwUrge(g,k=.3){if(!g||!ctx){ng.g=null;return}const t=ctx.currentTime,q=g===ng.g?1.5+3*Math.max(0,Math.min(1,k)):1;if(t-ng.t<q)return;ng={g,t};p('nw.urge.'+g)}
const soulWarm=id=>{if(S['u.'+id+'.c'])warm(Object.keys(S).filter(n=>n.startsWith('u.'+id+'.')))};
// 배경음악: 같은 곡이면 그대로 두고, 다른 곡이면 서서히 갈아탄다. 최근 두 곡만 기억해 메모리를 아낀다
const miss={}; // 곡을 못 받으면 조금씩 간격을 늘리며 다시 받는다
async function music(n){if(n===want)return;want=n;if(!ctx)return;const old=cur;cur=null;const nn=old&&(/^night/.test(n||'')&&/^night/.test(old.n)||/^f12/.test(n||'')&&/^f12/.test(old.n)||/^doom/.test(n||'')&&/^doom/.test(old.n)),fade=()=>{const t=ctx.currentTime;old.g.gain.cancelScheduledValues(t);old.g.gain.setTargetAtTime(0,t,/^(boss|night)/.test(n||'')?.15:.5);old.s.stop(t+(/^(boss|night)/.test(n||'')?.8:2.6))};if(old&&!nn)fade();
  if(!n||!LEN[n])return;let b=mc.get(n);if(!b){SND.loading=n;const job=busy['~'+n]||(busy['~'+n]=loadM(n));try{b=await job}catch(e){delete busy['~'+n];if(nn)fade();if(SND.loading===n)SND.loading=null;miss[n]=Math.min(4,(miss[n]||0)+1);setTimeout(()=>{if(want===n&&!cur)want=null},miss[n]*6000);return}delete busy['~'+n];if(SND.loading===n)SND.loading=null;mc.delete(n);mc.set(n,b);while(mc.size>SND.keep)mc.delete(mc.keys().next().value)}else{mc.delete(n);mc.set(n,b)}
  if(nn)fade();if(want!==n||cur)return;const s=ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime;s.buffer=b;s.loop=true;s.loopStart=EDGE;s.loopEnd=EDGE+LEN[n];g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+(/^(boss|night|f14|doom)/.test(n)?.08:1.4));s.connect(g);g.connect(gM);const of=/^doom/.test(n)?dmPos():nn?(t-old.t0+(old.of||0))%LEN[n]:0;s.start(t,EDGE+of);cur={n,s,g,t0:t,len:LEN[n],of}}
const later=[];function hush(){later.splice(0).forEach(clearTimeout)}
function talk(who,n){hush();who=TALIAS[who]||who;const w=WHO[who]?who:'etc',sp=WHO[w][3]*1000,L=Math.min(14,Math.max(3,Math.round((n||12)/3)));warm([0,1,2,3,4,5,6].map(k=>'t.'+w+'.'+k));let k=0;for(let i=0;i<L;i++)if(i%5!==4)later.push(setTimeout(()=>{let j;do j=Math.random()*7|0;while(j===k);k=j;p('t.'+w+'.'+j,{gap:.02,late:.4,k:i===L-1?.9:1})},60+i*sp*1.15))}
// 게임이 매 프레임 부른다. 지금 상황에 맞는 곡을 고른다. 첫 싸움의 소리가 늦지 않도록 그 층에 필요한 소리도 미리 만든다
let lastKey='';const BID={1:'golem',2:'crys',3:'root',4:'tide',5:'dragon',6:'sand',7:'storm',8:'dull',9:'abyss',10:'doom',11:'shepherd',12:'scribe',13:'mooncrab',14:'clockqueen',15:'knocker'};
// 시작 장면: 매 프레임 opening(상태, 초, 컷 시간표)을 부른다. 상태는 'title' 시작 화면, 's' 장면, 그 밖은 끝. 컷의 길이가 바뀌어도 시간표를 따라간다
let op=null;function cue(n){let dead=false,h=null;const o={stop(d){dead=true;if(h){h.g.gain.setTargetAtTime(0,ctx.currentTime,d);h.s.stop(ctx.currentTime+d*6)}}};if(ctx&&ctx.currentTime<ulQ&&n.startsWith(ulN))return o;farTap(n);lis.forEach(f=>f(n));if(!ctx||set.mute)return o;const t0=ctx.currentTime;need(n).then(b=>{const late=ctx.currentTime-t0;if(dead||late>.5)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.connect(g);g.connect(gS);s.onended=()=>g.disconnect();s.start(0,late>.06?late:0);h={s,g}}).catch(()=>{});return o}
const OPS=['op.0','op.1','op.fall','op.3','op.4','op.5'];
function opening(m,t,C){const dr=m==='title'&&window.TITLE2;if(dr)door('wind');else if(drW)door('off');if(m!=='title'&&m!=='s'){if(op){if(op.q)op.q.stop(.25);op=null;lastKey=''}return}
  if(!op){op={i:-1,k:-1,q:null};if(dr)warm(['dr.open','dr.wind']);warm(OPS.concat(['op.pen.0','op.pen.1','op.pen.2'],[0,1,2,3,4,5,6,7,8,9].map(i=>'op.w'+i),[0,1,2,3,4,5,6].map(k=>'t.bella.'+k)))}
  if(m==='title'){if(op.q){op.q.stop(.1);op.q=null}op.i=-1;music('title');return}
  let i=C.findIndex(c=>t<c[1]);if(i<0)i=C.length-1;const u=(t-C[i][0])/(C[i][1]-C[i][0]);
  if(i!==op.i){if(op.q)op.q.stop(i===3?.01:.07);hush();op.i=i;op.k=-1;op.q=cue(OPS[i]);if(i<4)music(null);else{music('town');talk('bella',i===4?18:14)}}
  // 「로그아웃」의 획이 지워지는 소리와, 스쳐 가는 열 층
  const k=i===0?Math.floor((u-.2)/.73*7):i===2?Math.floor(u*10):-1;if(k>op.k&&k<(i===2?10:7)){op.k=k;p(i===2?'op.w'+k:'op.pen.'+k%3,{gap:.02,late:.25})}}
// 여섯째 값은 마을을 지키는 밤: 0 평소(소리를 미리 만든다), 1 싸움, 2 더 급한 싸움, 없으면 지금과 같다
// ── 이어진 땅의 음악과 바탕 소리 ── 게임이 매 장면 부른다: land({고장 이름: 무게}, 쫓아오는 적의 수). 고장은 town, plain, forest, swamp. 큰 땅이 아니면 land(null)
// 네 곡은 빠르기와 길이가 같아서 한 시계(LD.t0)에 맞춰 돌리고 크기만 바꾼다. 필요한 곡만 불러오고, 6초 동안 안 들리면 멈춘다
// 쫓아오는 적이 넷을 넘으면 북(lfight)이 얹히고, 열둘이면 가장 크다. 보스전처럼 다른 음악이 나올 때는 스스로 물러난다
const LTR={town:'town',plain:'lplain',forest:'lforest',swamp:'lswamp'},LN={town:2,plain:3,forest:3,swamp:3},LD={on:false,t0:0,tr:{},bd:{},w:{},c:0,next:0,last:-9};
const BEDL=12,bedBuf=k=>LD.beds[k]||(LD.beds[k]=loadM('bed-'+k).catch(e=>{delete LD.beds[k];throw e}));
const landBuf=async n=>{const b=mc.get(n);if(b)return b;const j=busy['~'+n]||(busy['~'+n]=loadM(n));try{return LD.buf[n]=await j}finally{delete busy['~'+n]}};LD.buf={};LD.beds={};
// 하나의 줄: 무게가 생기면 불러서 틀고, 오래 0이면 멈춘다
function landRow(R,k,v,get,out,tc,off){let q=R[k];const t=ctx.currentTime;if(!q){if(v<.03)return;q=R[k]={g:null,v:0,z:t};get().then(b=>{if(R[k]!==q)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g);g.connect(out===gS?smB:out);const o=off(s,b);s.start(ctx.currentTime,o);q.s=s;q.g=g;q.v=-1}).catch(()=>{q.bad=t});return}
  if(q.bad&&t-q.bad>5){delete R[k];return}if(v>=.03)q.z=t;if(!q.g)return;if(Math.abs(q.v-v)>.012||v===0&&q.v>0){const up=v>q.v;q.v=v;q.g.gain.setTargetAtTime(v,t,up?tc[0]:tc[1])}if(t-q.z>6){q.s.stop();delete R[k]}}
function landSet(w,c){const L=LEN.town,mus=(s,b)=>{s.loopStart=EDGE;s.loopEnd=EDGE+L;return EDGE+(ctx.currentTime-LD.t0)%L},amb=s=>{s.loopStart=EDGE;s.loopEnd=EDGE+BEDL;return EDGE+Math.random()*BEDL},on=want==='land',f=on?Math.max(0,Math.min(1,(c-3)/9)):0;
  for(const k in LTR){const v=w[k]||0;landRow(LD.tr,k,on&&!PD.boss?Math.pow(v,.7):0,()=>landBuf(LTR[k]),gM,[.9,1.1],mus);landRow(LD.bd,k,Math.sqrt(v)*.75*(1-.45*f),()=>bedBuf(k),gS,[.7,.9],amb)}
  landRow(LD.tr,'t',on&&PD.boss?1:0,()=>landBuf('ltoad'),gM,[.12,1],mus);landRow(LD.tr,'~',f&&!PD.boss?.3+.35*f:0,()=>landBuf('lfight'),gM,[.25,1.3],mus)}
function land(w,c=0){if(!w){if(LD.on){LD.on=false;if(ctx){for(const R of[LD.tr,LD.bd])for(const k in R){const q=R[k];if(q.g){q.g.gain.setTargetAtTime(0,ctx.currentTime,.3);q.s.stop(ctx.currentTime+1.6)}delete R[k]}}LD.buf={}}return false}
  if(!ctx||ctx.state!=='running')return LD.on=true;const t=ctx.currentTime;if(!LD.on||!LD.t0){LD.on=true;LD.t0=t;LD.next=t+5;warm(['ct.pull','ct.hold','ct.ripe0','ct.ripe1','ct.ripe2','ct.pop0','ct.pop1','ct.pop2','ct.fuse','ct.boom'])}
  if(t-LD.last<.12)return true;LD.last=t;let s=0;for(const k in LTR)s+=w[k]||0;const W={};for(const k in LTR)W[k]=(w[k]||0)/(s||1);LD.w=W;LD.c=c;landSet(W,c);
  // 드문드문 들리는 소리: 선 자리의 고장에서 하나. 싸울 때는 쉰다
  if(t>LD.next&&!PD.q){LD.next=t+5+Math.random()*7;if(c<4){let r=Math.random(),k;for(k in LTR){r-=W[k];if(r<=0)break}p('a.'+k+(Math.random()*LN[k]|0),{p:Math.random()*1.4-.7,v:.6+Math.random()*.4,late:3})}}return true}
// 몰아서 터뜨리는 싸움이 부른다. pop은 옆으로 번질 때마다 조금 높고 작게
let ctP=0,ctT=-9,elK=null,elL=null,seqN=0,seqT=-9;const ctWarm=()=>warm(SND.list.sfx.filter(n=>/^(ct|el|mix|bite|lt)\.|^gi\.up1/.test(n)));
const rkP=o=>o.x===undefined?0:Math.max(-.85,Math.min(.85,o.x/420));
// 거대화: 게임이 몸의 배율 z를 부른다. 커지고 줄어드는 소리, 커진 동안의 목소리와 휘두름은 여기서 낮춘다(giP). 발소리는 stride가 걸은 거리로 낸다(매 장면 내 자리를 부른다. 한 번에 멀리 뛰면 걸음으로 치지 않는다). slam은 땅에 닿는 순간
let GI=0,giT=-9,giS=0,giU=-9;const GK=[1,.94,.87,.8],giI=z=>z>=1.88?3:z>=1.48?2:z>=1.18?1:0;
const giP=(n,o)=>{if(!GI)return[n,o];if(S[n]&&/^(v|sw)\./.test(n))return[n,{...o,k:(o.k||1)*GK[GI]}];return[n,o]};
let giX=0,giY=0,giD=0;function stride(x,y){const d=Math.hypot(x-giX,y-giY);giX=x;giY=y;if(!GI||d>40)return;giD+=d;if(giD>[0,50,62,76][GI]){giD=0;p('gi.step'+GI+(giS^=1),{v:.6,gap:[0,.2,.26,.32][GI],late:.1})}}
function giant(o){const t=ctx?ctx.currentTime:0,i=o.z===undefined?GI:giI(o.z);if(o.m==='slam'){const j=Math.max(1,i);giT=t;p('gi.slam'+j,{p:rkP(o),late:.15});if(ctx){const d=SND.duck.gain;d.cancelScheduledValues(t);d.setTargetAtTime([0,.65,.5,.35][j],t,.02);d.setTargetAtTime(1,t+.25+.15*j,.3)}return true}
  if(i===GI)return true;if(i>GI){p('gi.up'+i,{late:.3,v:t-giU<.5?.75:1});giU=t;warm(['gi.slam1','gi.slam2','gi.slam3','gi.up2','gi.up3','gi.down'].concat([1,2,3].flatMap(k=>['gi.step'+k+'0','gi.step'+k+'1'])))}else if(i===0&&t-giT>.8)p('gi.down',{late:.3});GI=i;return true}
// 1층 준보스: mid('toad'|'powder', w). near는 곁에 있는 동안 매 장면(드문드문 스스로 고른다), croak 어미의 외침, sneeze 재채기, hurt 체력 절반, end 물러남, leave 두 번째부터의 물러남
let mdT=0,mdL=-1;function mid(id,w,o={}){const x=rkP(o),t=ctx?ctx.currentTime:0,q=(n,d=0,v=1)=>setTimeout(()=>p('md.'+n,{p:x,v}),d);if(w==='near'){if(!ctx||t<mdT)return true;if(mdL!==id){mdL=id;warm(SND.list.sfx.filter(n=>n.startsWith('md.'+id)||n==='md.stone'))}mdT=t+(id==='toad'?3.5:3)+Math.random()*4;p(id==='toad'?'md.toad.kid'+(Math.random()*3|0):Math.random()<.6?'md.powder.sniff'+(Math.random()*2|0):'md.powder.fuse',{p:x,v:o.v??1,late:.5});return true}
  mdT=t+3;if(id==='toad'){if(w==='croak')q('toad.croak');else if(w==='hurt')q('toad.hide');else if(w==='end'||w==='leave'){q('stone');q('toad.sink',350);if(w==='leave')q('toad.bub',3300)}else return false}else if(id==='powder'){if(w==='sneeze')q('powder.sneeze');else if(w==='hurt'){q('powder.fuse');q('powder.sniff1',500)}else if(w==='end'){q('powder.sneeze');q('stone',1000);q('powder.flee',1700)}else if(w==='leave'){q('powder.flee');q('stone',150)}else return false}else return false;return true}
// 혼을 빼앗는다: rob('golem'|'toad'|'powder', 그 밖은 두루 쓰는 소리). 쓰러지는 소리가 끝난 뒤, 혼이 떠오르는 순간에 한 번. 가슴에 박히는 때는 1.5초 뒤
const robWarm=id=>warm(['rob.'+(S['rob.'+id]?id:'any')]);
function rob(id){const n='rob.'+(S['rob.'+id]?id:'any');p(n,{late:1});if(ctx){const d=SND.duck.gain,t=ctx.currentTime;d.cancelScheduledValues(t);d.setTargetAtTime(.35,t,.12);d.setTargetAtTime(.12,t+1.25,.05);d.setTargetAtTime(1,t+2.7,.5)}return 1.5}
// 혼석: 등급은 게임이 drops의 넷째 값으로 알려 준다(0 일반, 1 영웅, 2 전설, 3 보스). 영웅은 자주 나오므로 잇달아 나오면 작아지고, 전설과 보스는 다른 소리를 잠깐 눌러 준다
let stT=()=>0,stN=0,stP=-9;const stTier=d=>Math.max(0,Math.min(3,stT(d)|0));
function stHit(d,x,y){if(!ctx||!ltL.includes(d))return;const r=stTier(d),t=ctx.currentTime,pan=Math.max(-.7,Math.min(.7,sX(d.x-x,d.y-y)/520)),near=Math.max(.5,1-Math.hypot(d.x-x,d.y-y)/900);
  if(!r)return p('st.drop0',{p:pan,v:near,gap:.1,late:.3});if(r===1){const v=t-stP<6?.7:1;stP=t;return p('st.drop1'+stN++%2,{p:pan,v:v*Math.max(.8,near),gap:.15,late:.5})}
  if(r===3&&t<smH)return;const w=r===3?Math.max(0,1.15-(t-(last.bosskill??-9))):0;setTimeout(()=>{if(!ltL.includes(d))return;p('st.drop'+r,{p:pan*.5,v:1,gap:.3,late:1});const g=SND.duck.gain,c=ctx.currentTime,k=r===3;g.cancelScheduledValues(c);g.setTargetAtTime(k?.35:.45,c,.08);g.setTargetAtTime(1,c+(k?2.2:1.2),.5)},w*1000)}
// 혼석을 주울 때. n 0 일반, 1 영웅, 2 전설
function stoneGet(n=0){p('st.get'+Math.max(0,Math.min(2,n|0)),{gap:.08,late:.3});return true}
// 보스의 혼석: 시각은 pm/soul-moment/순서.md. re는 다시 이긴 보스의 짧은 장면
// 'fall',{re} 마지막 한 방(bosskill 대신) → 'rise',{re,sure} 흰빛이 뜰 때, 'hush' 오므라들 때(안 불러도 스스로 끝난다) → 'win',{id} 터짐과 가락과 뒤집힘 → 'take' 카드가 날아들 때 → 'slot' 또는 'up'
// 안 나오면 'lose',{n 못 얻은 횟수, max 반드시 나오는 번, last}. 'off' 도중에 구역을 나갈 때. 'friend' 친구가 얻었을 때. 'warm',{id} 미리 그려 두기(보스 싸움이 시작되면 스스로 한다)
// fall부터 결과까지 음악은 0.2초 안에 사라지고 다른 효과음도 나지 않는다. 결과가 오지 않아도 6초 뒤에는 저절로 돌아온다
let gD=null,smG=null,smB=null,smQ=0,smH=0,smR=null;const smId=o=>S['sm.tune.'+o.id]?o.id:'any';
function soulDrop(w,o={}){const t=ctx?ctx.currentTime:0,back=(d,k)=>{if(smG)for(const{gain:g}of[smG,smB]){g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.05);g.setTargetAtTime(1,t+d,k)}},cut=()=>{if(smR){smR.stop(.012);smR=null}},P=(n,q)=>p('sm.'+n,{gap:.2,late:.4,...q});
  if(w==='take'&&t<smQ)return true;
  if(w==='off'){cut();smQ=smH=0;if(smG)for(const{gain:g}of[smG,smB]){g.cancelScheduledValues(t);g.setTargetAtTime(1,t,.2)}return true}
  if(w==='warm')warm(['sm.fall','sm.fall2','sm.rise','sm.rise2','sm.risesure','sm.rise2sure','sm.win','sm.lose0','sm.lose1','sm.lose2','sm.lose3','sm.take','sm.slot','sm.up','sm.tune.'+smId(o)]);
  else if(w==='fall'){soulDrop('warm',o);if(!(t-bdT<.5))P(o.re?'fall2':'fall');smQ=t+6;smH=t+9;back(6,.8)}
  else if(w==='rise'){cut();smR=cue('sm.rise'+(o.re?'2':'')+(o.sure?'sure':''));smQ=Math.max(smQ,t+4)}
  else if(w==='hush'){cut();if(bdR){bdR.stop(.04);bdR=null}}
  else if(w==='win'){cut();smQ=t+.2;smH=t+8;P('win');p('sm.tune.'+smId(o),{late:.4});back(2.9,1)}
  else if(w==='lose'){cut();smQ=t+.2;P('lose'+(o.last?3:Math.max(0,Math.min(2,Math.floor(((o.n||1)-1)/((o.max||10)-2)*3)))));back(1.5,.5)}
  else if(w==='friend')p('st.call3',{late:.5,v:1.2});else if(w==='take'||w==='slot'||w==='up')P(w);else return false;return true}
// 들판: field(몬스터들, 내 x, 내 y)를 들판에 있는 동안 매 장면 부르고, 나오면 field(null). 다시 나온 몬스터는 스스로 안다. 그동안은 drops가 알리는 혼석이 들판의 소리로 바뀐다
// mate({x,y,tier}) 친구가 혼석을 얻음(x, y는 내 자리에서 잰 거리, 다른 구역이면 비움)
let fdOn=false,fdM=null,fdT=-9,fdQ=null,fdW=false;
function field(L,x,y){if(!L){fdOn=false;fdM=fdQ=null;return true}if(!ctx||ctx.state!=='running')return true;const t=ctx.currentTime;if(!fdW){fdW=true;foeDo('warm');warm(SND.list.sfx.filter(n=>n.startsWith('fd.')))}fdOn=true;
  if(!fdM){fdM=new WeakSet;for(const m of L)fdM.add(m);return true}let n=0;for(const m of L)if(!fdM.has(m)){fdM.add(m);if(m.hp>0){n++;const d=Math.hypot(m.x-x,m.y-y);if(d<700&&!(m.boss)){if(!fdQ)fdQ={t:t+.12,n:0,x:0,d:9e9};fdQ.n++;if(d<fdQ.d){fdQ.d=d;fdQ.x=m.x-x;fdQ.f=typeof m.fdT==='number'?Math.max(0,-m.fdT):-1;if(fdQ.f>0)fdQ.t=Math.max(fdQ.t,t+.12+fdQ.f)}}}}
  if(n>L.length*.7)fdQ=null;if(fdQ&&t>fdQ.t){const q=fdQ;fdQ=null;if(t-fdT>1.1){fdT=t;p(q.f>=0?(q.n>3?'pd.landx':'pd.land'+(Math.random()*3|0)):q.n>3?'fd.bornx':'fd.born'+(Math.random()*3|0),{p:Math.max(-.8,Math.min(.8,q.x/380)),v:Math.max(.25,1-q.d/800),k:.94+Math.random()*.12,late:.3})}}return true}
// 둘레의 효과음과 음악을 잠깐 물리고, 혼석만 그대로 들린다
function fdRare(i,o){const n='fd.rare'+i,t=ctx.currentTime;if(t-(last[n]??-9)<.25)return;last[n]=t;lis.forEach(f=>f(n));if(set.mute)return;need(n).then(b=>{const a=ctx.currentTime;if(a-t>.5)return;for(const[g,v,h,r]of[[gD.gain,.3,.34+i*.12,.16],[SND.duck.gain,.22,.9+i*.5,.4]]){g.cancelScheduledValues(a);g.setTargetAtTime(v,a,.008);g.setTargetAtTime(1,a+h,r)}
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=Math.max(.75,o.v??1)*gS.gain.value;s.connect(g);if(ctx.createStereoPanner){const q=ctx.createStereoPanner();q.pan.value=Math.max(-.6,Math.min(.6,(o.p||0)*.7));g.connect(q);q.connect(gA)}else g.connect(gA);s.start()}).catch(()=>{})}
function mate(o={}){const d=Math.hypot(o.x||0,o.y||0),i=Math.max(0,Math.min(2,(o.tier||0)-1))|0;p('fd.mate'+i,{gap:1,late:.6,p:Math.max(-.8,Math.min(.8,(o.x||0)/380)),v:o.x===undefined?.55:Math.max(.5,1-d/1600)});return true}
// 1층 들판의 못: pond(0~1로 찬 만큼, {x,y: 나에게서 못까지, boss: 어미가 살아 있나})를 들판에 있는 동안 매 장면. 나오면 pond(null)
// 개구리 여섯이 못이 찰수록 한 마리씩 더 운다. 1이 되는 순간 모두 멎고, boss가 서면 솟고, 내려가면 아문다
const PD={f:-1,st:'',t:0,nx:[],fr:[],full:0,q:false,hu:1,boss:false,dt:-9,c:0,W:false,T:[]},PDB=[.25,.5,.75];
function pdPlay(n,x,v){need(n).then(b=>{if(PD.q||!ctx)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=.95+Math.random()*.1;g.gain.value=v;s.connect(g);if(ctx.createStereoPanner){const q=ctx.createStereoPanner();q.pan.value=Math.max(-.85,Math.min(.85,x/420));g.connect(q);q.connect(gS)}else g.connect(gS);s.start();const h={s,g};PD.fr.push(h);s.onended=()=>{g.disconnect();PD.fr=PD.fr.filter(a=>a!==h)}}).catch(()=>{})}
const pdDip=(v,h,r)=>{const t=ctx.currentTime;for(const g of[SND.duck.gain,smB.gain]){g.cancelScheduledValues(t);g.setTargetAtTime(v,t,.05);g.setTargetAtTime(1,t+h,r)}},pdOff=()=>{PD.T.forEach(clearTimeout);PD.T=[];PD.f=-1;PD.st='';PD.q=PD.boss=false;PD.fr=[];PD.nx=[]};
function pond(f,o={}){if(f===null||f===undefined){pdOff();return true}if(!ctx||ctx.state!=='running')return true;const t=ctx.currentTime,x=o.x||0,y=o.y||0,d=Math.hypot(x,y),nr=Math.max(0,1-d/1500),b=!!o.boss;
  if(!PD.W){PD.W=true;warm(SND.list.sfx.filter(n=>/^(pd|td)\./.test(n)))}
  if(PD.f<0){PD.f=f;PD.full=PDB.filter(k=>f>=k).length;PD.st=b?'boss':f>=1?'hush':'';PD.q=PD.boss=b;if(!b&&f>=1)PD.q=true;PD.c=t;if(b)landBuf('ltoad').catch(()=>{});return true}
  if(!b&&PD.st===''){if(f>PD.f+1e-6){if(t-PD.dt>.07){PD.dt=t;p('pd.drop'+Math.min(5,f*6|0),{p:Math.max(-.8,Math.min(.8,x/420)),v:.35+.65*nr,gap:.05,k:.98+Math.random()*.04,late:.3})}
      const n=PDB.filter(k=>f>=k).length;if(n>PD.full&&f<1){p('pd.full'+(n-1),{p:Math.max(-.6,Math.min(.6,x/420)),v:.55+.45*nr,late:.5});if(n>2)landBuf('ltoad').catch(()=>{})}PD.full=n}PD.f=f;
    if(f>=1){PD.st='hush';PD.q=true;PD.t=t;PD.fr.forEach(h=>{h.g.gain.setTargetAtTime(0,t,.012);h.s.stop(t+.1)});pdDip(0,2.5,.5);PD.T.push(setTimeout(()=>p('pd.eye',{p:Math.max(-.6,Math.min(.6,x/420)),v:.6+.4*nr,late:.3}),1800),setTimeout(()=>p('pd.drip',{p:Math.max(-.6,Math.min(.6,x/420)),late:.5}),850))}
    else if(nr>0)for(let k=0;k<6;k++)if(f>=k/7-.001&&t-PD.c>k*1.1){const a=k*1.047+.4,fx=x+Math.cos(a)*190,fd=Math.hypot(fx,y+Math.sin(a)*130);if(PD.nx[k]===undefined)PD.nx[k]=t+Math.random()*1.5;if(t>PD.nx[k]){PD.nx[k]=t+(3.4-2*f)*(.6+Math.random()*.8)+.3;const v=Math.max(0,1-fd/1400);if(v>.06)pdPlay('pd.frog'+k+(Math.random()*2|0),fx,v*v*.9)}}}
  if(b&&PD.st!=='boss'){PD.st='boss';PD.q=PD.boss=true;PD.T.forEach(clearTimeout);PD.T=[];pdDip(0,.75,.18);pdRs=t;p('pd.rise',{p:Math.max(-.5,Math.min(.5,x/500)),v:.7+.3*nr})}
  else if(!b&&PD.st==='boss'){PD.st='';PD.boss=PD.q=false;PD.f=f;PD.full=PDB.filter(k=>f>=k).length;PD.nx=[];PD.c=t+4;PD.nx=[0,1,2,3,4,5].map(k=>t+4+k*1.1);pdDip(.1,1.6,1);p('pd.calm',{p:Math.max(-.5,Math.min(.5,x/500)),v:.6+.4*nr});}
  return true}
// 못가의 모닥불: 들리는 동안 매 장면 camp({x,d}), 앉아서 몸이 낫기 시작할 때 camp('sit')
let cpT=0;function camp(o){if(o==='sit'){p('pd.sit',{gap:2});return true}if(!o||!ctx||ctx.state!=='running')return true;const t=ctx.currentTime;if(t<cpT)return true;cpT=t+.42+Math.random()*.3;const v=1-(o.d||0)/620;if(v>.05)p('pd.fire'+(Math.random()*4|0),{p:rkP(o),v:v*v,k:.9+Math.random()*.2,late:.2});return true}
// 마을의 들판 문: fdGate()는 나갈 때, fdGate('back')은 돌아올 때
function fdGate(w){p(w==='back'?'pd.gateback':'pd.gate',{gap:1.5,late:.8});return true}
// 어미 두꺼비의 몸짓과 독 가죽: toad(이름, {x, n}). 들이켜는 소리는 삼키거나 맨살이 되면 끊긴다
let pdRs=-9,tdS=null,tdW=false;function toad(k,o={}){if(k==='croak'&&ctx&&ctx.currentTime-pdRs<4)return true;if(k==='back')return toad('end',{...o,lose:1});if(k==='end'&&!o.lose)p('md.stone',{p:rkP(o)});const x=rkP(o),n=Math.max(0,o.n||0),q=(s,v=1,g)=>p('td.'+s,{p:x,v,gap:g??.05,late:.4});if(!tdW&&ctx){tdW=true;warm(SND.list.sfx.filter(a=>a.startsWith('td.')))}
  if(tdS&&/^(gulp|bare|burst|fill|lick)$/.test(k)){tdS.stop(.04);tdS=null}
  if(k==='suck'){tdS=cue('td.suck');return true}if(k==='melt')q('melt'+Math.min(3,Math.max(0,(n||1)-1)*.5|0),.95,.06);else if(k==='hiss')q('hiss'+Math.min(4,(n-1)/3|0),.9,.045);else if(k==='pop')q('pop'+(n>=10?2:n>=4?1:0));else if(k==='peep')q('peep'+(Math.random()*3|0),.9,.09);else if(S['td.'+k])q(k);else return false;
  if(k==='bare'||k==='burst')SND.duck&&ctx&&pdDuck(k==='burst'?.3:.45,k==='burst'?.35:.2);return true}
const pdDuck=(v,h)=>{const g=SND.duck.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,.01);g.setTargetAtTime(1,t+h,.25)};
// 떨어진 것을 스스로 알아본다: 게임이 매 장면 drops(바닥에 놓인 것들, 내 x, 내 y)를 부른다. 새로 생긴 것만 소리 내고, 날아가는 것(d.fly>0)은 땅에 닿을 때 낸다
// 한꺼번에 놓인 것은 하나씩 이어 떨어지고 가장 좋은 것이 마지막이다. 그 전에 주운 것은 줍는 소리에 맡긴다. 전설은 게임의 「전설 등장」이 울리므로 여기서는 쉰다
let ltS=new WeakSet,ltF=[],ltL=[],ltC=0,ltP=-9;const ltR=d=>d.k==='item'?d.it&&d.it.ri||0:d.k==='ess'?[1,2,3,3.5][stTier(d)]:-1;
function ltPour(n,q=0){const t=ctx.currentTime;if(t-ltP<.5)return;ltP=t;p('lt.spill'+(n>=35?2:n>=20?1:0),{p:q,late:.3})}
function ltHit(d,x,y,far){if(d.k==='ess')return stHit(d,x,y);if(!ctx||!ltL.includes(d))return;const r=ltR(d),pan=Math.max(-.8,Math.min(.8,sX(d.x-x,d.y-y)/460)),near=Math.max(.45,1-Math.hypot(d.x-x,d.y-y)/900);if(r>3)return;
  if(r<2)return p(d.k==='gold'?'lt.gold'+(Math.random()*3|0):d.k==='item'?'lt.item'+r:d.k==='potion'?'lt.pot':'lt.mat',{p:pan,v:near*(far?.7:1),k:.95+Math.random()*.1,gap:.035,late:.2});
  p('lt.item'+r,{p:pan*.7,v:Math.max(.85,near),gap:.1,late:.5});const q=SND.duck.gain,c=ctx.currentTime;q.cancelScheduledValues(c);q.setTargetAtTime(r>2?.35:.6,c,.05);q.setTargetAtTime(1,c+(r>2?1.1:.6),.4)}
function drops(L,x,y,tier){ltL=L;if(tier)stT=tier;if(!ctx||ctx.state!=='running')return;const N=[],t=ctx.currentTime;for(const d of L)if(!ltS.has(d)){ltS.add(d);if(d.age>.5)continue;(d.fly>0?ltF:N).push(d);ltC=Math.max(ltC,t+5)}
  if(ltF.length)ltF=ltF.filter(d=>d.fly>0&&ltL.includes(d)||(ltHit(d,x,y),false));
  if(N.length){const m=N.length>5;if(m)ltPour(N.length*2,Math.max(-.5,Math.min(.5,sX(N[0].x-x,N[0].y-y)/700)));N.sort((a,b)=>ltR(a)-ltR(b));const A=N.filter(d=>ltR(d)<2).slice(-7),B=N.filter(d=>ltR(d)>1).slice(-4);A.forEach((d,i)=>setTimeout(ltHit,60+i*45,d,x,y,m));B.forEach((d,i)=>setTimeout(ltHit,(A.length?130+A.length*45:60)+i*240,d,x,y))}
  if(t>ltC){ltC=t+3.5;let b=null,r=1;for(const d of L)if(ltR(d)>r&&ltR(d)<=4&&!d.skip){const q=Math.hypot(d.x-x,d.y-y);if(q>120&&q<1100){b=d;r=ltR(d)}}if(b)p(b.k==='ess'?'st.call'+Math.max(1,stTier(b)):'lt.call'+r,{p:Math.max(-.85,Math.min(.85,sX(b.x-x,b.y-y)/400)),v:.9,late:.6})}}
// 사냥 시험판: hunt(k,o). x는 내 자리에서 잰 가로 거리, d는 거리(땅의 자, 화면 점 단위)
// far 멀리서 들리는 재채기 / wind 가까이서 숨을 들이켬(1초 뒤 near) / near 터지며 달려듦 / wood{s} 나무를 뚫음(0 울타리, 1 나무, 2 망루 밑동이 꺾임, 3 망루가 쓰러져 땅에 닿음) / splash{big} 물에 빠짐(잇달아 빠지면 저절로 음이 오름) / slam{n} 골렘의 주먹(n 붙은 돌의 수) / stuck 바위에 박힘 / mewind, me{race} 내 재채기
// roll{s,T} 돌이 굴러옴(s 크기 0~2, T 붙기까지 초) / stick{s,n} 붙음(n 지금 붙은 수) / fall{s} 떨어짐 / break{s} 깨짐 / burst 한꺼번에 날아감 / groan 커진 골렘 / pebble 길 위의 자갈
let huF=0,huS=0,huT=-9;function hunt(k,o={}){const x=rkP(o),d=o.d||0,s=Math.max(0,Math.min(2,o.s??1))|0,v=Math.max(.3,1-d/1100),dk=(a,b)=>{if(!ctx)return;const q=SND.duck.gain,t=ctx.currentTime;q.cancelScheduledValues(t);q.setTargetAtTime(a,t,.03);q.setTargetAtTime(1,t+b,.35)};
  if(k==='warm')warm(SND.list.sfx.filter(n=>/^(hs|gs)\./.test(n)&&(!/^hs\.me/.test(n)||n.endsWith('.'+(o.race||'barb')))));
  else if(k==='far'){p('hs.far'+(huF++%2),{p:x*.8,v:Math.max(.55,1-Math.max(0,d-900)/6000),gap:2,late:.6});dk(.7,1.6)}
  else if(k==='wood'){const w=Math.max(0,Math.min(3,o.s??1))|0;p('hs.wood'+(w===1?'':w),{p:x,v,gap:.05,late:.12,k:.94+Math.random()*.12});if(w>2)dk(.5,.4)}
  else if(k==='splash'){if(o.big){p('hs.splashb',{p:x,v:Math.max(.7,v),late:.15});dk(.45,.7)}else{const t=ctx?ctx.currentTime:0;huS=t-huT<.7?huS+1:0;huT=t;p('hs.splash'+huS%3,{p:x,v:v*Math.max(.55,1-huS*.05),k:.92+Math.min(huS,10)*.035,gap:.055,late:.12})}}
  else if(k==='slam'){const w=(o.n||0)>8?2:(o.n||0)>3?1:0;p('gs.slam'+w,{p:x,v:Math.max(.6,v),late:.12,k:.97+Math.random()*.06});dk(w>1?.4:.6,.35)}
  else if(k==='wind'||k==='near'||k==='stuck'){p('hs.'+k,{p:x,v,late:.12,k:.98+Math.random()*.04});if(k==='stuck')dk(.4,.7);else if(k==='near')dk(.55,.4)}
  else if(k==='mewind')p('hs.mew.'+(o.race||'barb'),{late:.12});else if(k==='me'){p('hs.me.'+(o.race||'barb'),{late:.12});dk(.35,.8)}
  else if(k==='roll'){const q=(o.T||1.4)<.95;p((q?'gs.rq':'gs.roll')+s,{p:x,v,k:Math.max(.7,Math.min(1.6,(q?.7:1.4)/(o.T||1.4)))*(.96+Math.random()*.08),gap:.07,late:.15})}
  else if(k==='stick'){p('gs.stick'+s,{p:x,v,k:Math.max(.78,1.08-(o.n||0)*.03),gap:.05,late:.12});if(s>1)dk(.6,.2)}
  else if(k==='fall'||k==='break')p('gs.'+k+s,{p:x,v,k:.94+Math.random()*.12,gap:.05,late:.12});
  else if(k==='burst'){p('gs.burst',{p:x,late:.15});dk(.3,.9)}else if(k==='groan')p('gs.groan',{p:x,v,gap:1.5,late:.3});else if(k==='pebble')p('gs.peb'+(Math.random()*3|0),{p:x,v,gap:1.1,late:.3});else return false;return true}
// 12층: f12(k,{s,x,d}). rain 비가 시작됨(음악이 듣던 자리에서 비 오는 곡으로) / dry 그침 / wet 소리 없이 음악만 비 오는 곡으로 {on} / fold·tear{s 0~2} / soak 찢어지기 전 / fall 무너짐 / umb 우산 / gloom 비 오기 3초 전
// 몬스터: snip·crab 가위게, flap·quill·flop 학, paw·mew·leap 고양이, card·droop 기사, rustle·unfold 구겨진 사람 / 보스: brush{T,wet} 붓(T초에 맞춤), cut{wet}, erase, bfold, dive. 「한 획」은 brush와 cut을 그대로 쓴다
const F12R={flap:2,paw:2,mew:2,card:3,rustle:2},F12G={flap:.16,paw:.1,mew:.9,card:.07,rustle:.25,crab:.3,droop:.3,flop:.3};
let f12W=false;function f12(k,o={}){const x=rkP(o),v=Math.max(.35,1-(o.d||0)/1000),s=Math.max(0,Math.min(2,o.s??1))|0,q=w=>{f12W=w;if(want==='f12'||want==='f12b')music(w?'f12b':'f12')};
  if(k==='warm')warm(SND.list.sfx.filter(n=>n.startsWith('f12.')));else if(k==='rain'){if(f12W)return true;q(true);p('f12.rain',{late:.5})}else if(k==='dry'){if(!f12W)return true;q(false);p('f12.dry',{late:.5})}else if(k==='wet')q(!!o.on);
  else if(k==='fold'||k==='tear')p('f12.'+k+s,{p:x,v,k:.93+Math.random()*.14,gap:.06,late:.15});else if(k==='soak')p('f12.soak'+(Math.random()*2|0),{p:x,v,gap:.3,late:.2});else if(k==='fall'||k==='umb')p('f12.'+k,{p:x,v,k:.95+Math.random()*.1,gap:.08,late:.15});else if(k==='brush'){const w=o.wet?1:0;p('f12.brush'+w,{p:x,v:Math.max(.6,v),k:Math.max(.5,Math.min(3,1.2/(o.T||1.2))),gap:.05,late:.15})}else if(k==='cut'){p('f12.cut'+(o.wet?1:0),{p:x,v:Math.max(.7,v),k:.97+Math.random()*.06,gap:.05,late:.12});if(ctx){const g=SND.duck.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(.4,t,.015);g.setTargetAtTime(1,t+.35,.3)}}
  else if(S['f12.'+k]||F12R[k]){const n=F12R[k];p('f12.'+k+(n?Math.random()*n|0:''),{p:x,v,k:.95+Math.random()*.1,gap:F12G[k]||.06,late:.2})}else return false;return true}
// 13층부터 층마다의 소리를 부르는 틀: R 여러 벌 가운데 하나를 고르는 것, G 같은 소리 사이의 가장 짧은 틈, X 따로 다루는 것
// flDuck(a,b,c): 음악만 a까지 눌렀다가 b초 뒤에 c의 빠르기로 되돌림. 타격이 쓰는 duck과 따로라, 때리는 중에도 고요가 지켜진다
const flDuck=(a,b,c=.3)=>{if(!ctx||!cur)return;const g=cur.g.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(a,t,.03);g.setTargetAtTime(1,t+b,c)},
 flSnd=(N,R,G,X)=>(k,o={})=>{const x=rkP(o),v=Math.max(.35,1-(o.d||0)/1000),P=(n,q={})=>p(N+'.'+n,{p:x,v,k:.96+Math.random()*.08,gap:G[k]||.07,late:.2,...q});if(k==='warm'){warm(SND.list.sfx.filter(n=>n.startsWith(N+'.')));return true}if(X[k]){X[k](o,P,v);return true}if(R[k]){P(k+(Math.random()*R[k]|0));return true}if(S[N+'.'+k]){P(k);return true}return false};
// 13층: song 조개의 노래(물이 차기 전), tide, ebb, gasp 물속 / puff·spit 해파리, open·snap 조개, drag·swing·stuck 선원, skip{i 0~2} 게, sink·eel 뱀장어 / curl, roll{n,T}, bump{n}, claw, heave, burst 소라게. 「달 굴리기」는 roll, bump, burst
const f13=flSnd('f13',{gasp:2,drag:2},{gasp:.8,drag:.8,song:2,tide:2,ebb:2,bump:.05,puff:.4},{song:(o,P)=>{P('song',{k:1,late:.6});flDuck(.45,3,.8)},tide:(o,P)=>P('tide',{k:1,late:.6}),skip:(o,P)=>P('skip'+Math.max(0,Math.min(2,o.i||0)),{v:1}),
  roll:(o,P)=>P('roll'+((o.n||0)>7?1:0),{k:Math.max(.6,Math.min(1.8,1.9/(o.T||1.9)))}),bump:(o,P)=>P('bump'+Math.min(2,(o.n||0)/4|0),{k:Math.max(.72,1.1-(o.n||0)*.02)}),burst:(o,P)=>{P('burst',{v:1});flDuck(.35,.7)},claw:(o,P)=>{P('claw');flDuck(.55,.3)}});
// 14층: bell 저녁 종(음악이 2.6초 뒤 첫 마디로 돌아감), whole{on} 이긴 뒤 튀지 않는 곡으로 / hoof·neigh 목마, cake·cream 케이크, laugh·toss·pop 광대, step{i 0~2}·stab 병정, twirl·drape 빈 옷 / strike{i}, onemore, again{i}, spin 여왕. 「한 번 더」는 onemore 뒤 again{i}
let f14W=false;const f14Re=()=>{if(want!=='f14'&&want!=='f14b')return;const n=f14W?'f14b':'f14',q=cur;cur=null;want=null;if(q&&ctx){q.g.gain.cancelScheduledValues(ctx.currentTime);q.g.gain.setTargetAtTime(0,ctx.currentTime,.04);q.s.stop(ctx.currentTime+.4)}music(n)},
 f14=flSnd('f14',{hoof:2,cake:2},{bell:3,hoof:.22,cake:.3,laugh:1.6,spin:1.2,step:.09},{bell:(o,P)=>{P('bell',{k:1,late:.6});if(ctx){const q=cur,t=ctx.currentTime;if(q&&/^f14/.test(q.n)){q.g.gain.cancelScheduledValues(t);q.g.gain.setTargetAtTime(0,t+.05,.35)}}setTimeout(f14Re,2600)},whole:o=>{f14W=!!o.on;if(want==='f14'||want==='f14b')f14Re()},
  step:(o,P)=>P('step'+(o.i||0)%3),strike:(o,P)=>{P('strike'+(o.i||0)%4,{k:1,v:1});flDuck(.6,.25)},again:(o,P)=>{P('again'+(o.i||0)%4,{k:1,v:1});flDuck(.45,.35)},onemore:(o,P)=>{P('onemore',{k:1,v:1});flDuck(.4,1)}});
// 15층: knock{i 0~2} 층 어디서나 들리는 세 번(세 번째 뒤로 음악이 사라져 고요해진다), four 네 번째, calm 네 번째 없이 지나감(음악만 천천히 돌아옴), answer{on} 대답한 뒤의 곡으로
// creak·shut 문짝, clank·yank 사냥개, moth·dust 나방, march·blade 기사, gape 네 번째 노크 / fist{i}, tremble, hold, last, frame, white 보스 / mark{i}, mfour 혼석 「네 번째 노크」
let f15W=false;const f15=flSnd('f15',{creak:2,clank:2,moth:2,march:2},{creak:.5,clank:.25,moth:.4,march:.12,knock:.1,fist:.1,four:1,last:.5},{knock:(o,P)=>{const i=Math.max(0,Math.min(2,o.i||0));P('knock'+i,{k:1,v:1,p:x15(o),late:.5});flDuck([.55,.35,.02][i],i>1?9:2.5,i>1?1.6:.8)},four:(o,P)=>{P('four',{k:1,v:1,late:.5});flDuck(.02,1.2,1.4)},calm:()=>flDuck(.25,.1,1.6),
  fist:(o,P)=>{const i=Math.max(0,Math.min(2,o.i||0));P('fist'+i,{k:1,v:1});flDuck([.5,.3,.02][i],i>1?3:1.2,.5)},last:(o,P)=>{P('last',{k:1,v:1});flDuck(.15,.5,.3)},hold:(o,P)=>{P('hold',{k:1,v:1});flDuck(.3,.2,.9)},mark:(o,P)=>P('mark'+(o.i||0)%3,{k:1}),mfour:(o,P)=>{P('mfour',{v:1});flDuck(.35,.4)},answer:o=>{f15W=!!o.on;if(want==='f15'||want==='f15b')music(f15W?'f15b':'f15')}}),x15=o=>o.x===undefined?0:rkP(o)*.6;
// 드워프: keg 술통에 탐, kegpop 내리며 터짐 / pot 단지를 놓음(심지가 탐), pothit 망치로 침, potboom{s} 터짐(s:1은 스스로 작게) / mag 망치를 박음(1.9초 울림), magend 내리찍음 / toy 병정을 세움(5초), toypop 터짐
// 야만전사의 새 스킬: bull 달리기 시작, ram 들이받음(달리던 소리가 끊김) / hook 사슬이 날아감, yank{n} 발앞에 부딪힘(끌려온 것이 없으면 소리 없음) / rock 뽑아서 굴림, break{x,d} 깨짐(구르던 소리가 끊김) / drum 한 번 / lunge 이어 덮치기
// stop 구역을 옮기거나 쓰러졌을 때 달리고 구르는 소리만 멈춤
const s10L={keg:[null,'keg'],pot:['potset','fuse'],mag:['magset','mag'],toy:[null,'toy']},s10E={kegpop:'keg',pothit:'fuse',potboom:'fuse',magend:'mag',toypop:'toy'}; // 오래 나는 소리와, 그것을 끊는 소리
// 늑대인간, 엘프, 요정의 새 스킬과 총알 폭풍. 아래 이름은 s10()이 먼저 여기에 묻는다
// 늑대 fang, bite{n 0부터} / toss, tossed / pack(달리는 내내), packend / moon, claw  엘프 vine(조이는 내내), vinepop / hawk, dive, peck / pierce, piercego / twin, twinshot
// 요정 blink, blinkpop, again / river(쏟는 내내), riverend / link{n 이어진 수}, share, linkpop / moth(나오는 내내), mothpop  거너 storm(쏘는 내내), stormpop, stormend / buck, pouch, pouchpop, duel
const s10BC={pack:'packend',vine:'vinepop',river:null,moth:null,storm:'stormpop'},s10BE={packend:'pack',vinepop:'vine',riverend:'river',stormpop:'storm',stormend:'storm',mothend:'moth'},
 s10BV={claw:2,twinshot:3,share:3,mothpop:4},s10BG={twinshot:.07,share:.16,mothpop:.05,peck:.1,claw:.1},
 s10BO='fang toss tossed moon hawk dive peck pierce piercego twin blink blinkpop again linkpop buck pouch pouchpop duel'.split(' '),
 s10BW={wolf:['fang','bite','toss','pack','moon','claw'],elf:['vine','hawk','dive','peck','pierce','twin'],fairy:['blink','again','river','star','share','linkpop','moth'],gunner:['storm','buck','pouch','duel']};
let s10BT=[];
function s10b(k,o,P,cut){const V=s10BV[k];
  if(k==='bite'){P('bite'+Math.min(5,o.n||0),{gap:.04,late:.08});return true}
  if(V){P(k+(Math.random()*V|0),{gap:s10BG[k],late:.1,k:.97+Math.random()*.06});return true}
  if(k in s10BC){cut(k);s10C[k]=cue('s10.'+k);return true}
  if(s10BE[k]){cut(s10BE[k]);if(S['s10.'+k])P(k);return true}
  if(k==='link'){s10BT.forEach(clearTimeout);s10BT=[];for(let i=0;i<Math.min(8,o.n||0);i++)s10BT.push(setTimeout(()=>P('star'+i,{p:Math.sin(i*2.4)*.6}),i*48));return true}
  if(s10BO.includes(k)){P(k,s10BG[k]?{gap:s10BG[k]}:{});return true}
  if(k==='stop'){s10BT.forEach(clearTimeout);s10BT=[];return false}
  if(k==='warm'&&s10BW[o.r]){warm(SND.list.sfx.filter(n=>s10BW[o.r].some(a=>n.startsWith('s10.'+a))).concat(o.r==='wolf'?['lunge0','lunge1','lunge2'].map(n=>'s10.'+n):[]));if(o.r==='gunner')gun('warm');return true}
  return false}
const s10C={};let s10N=0;function s10(k,o={}){const P=(n,q={})=>p('s10.'+n,{late:.2,p:rkP(o),v:Math.max(.4,1-(o.d||0)/1100),...q}),cut=n=>{if(s10C[n]){s10C[n].stop(.025);s10C[n]=null}};
  if(s10b(k,o,P,cut))return true;
  if(k==='bull'){cut('bull');s10C.bull=cue('s10.bull');warm(['s10.ram'])}else if(k==='ram'){cut('bull');P('ram')}else if(k==='hook'){P('hook');warm(['s10.yank'])}else if(k==='yank'){if(o.n!==0)P('yank')}
  else if(k==='rock'){cut('rock');P('pull');const h=s10C.rock={stop(d){clearTimeout(h.t);if(h.q)h.q.stop(d)}};h.t=setTimeout(()=>h.q=cue('s10.roll'),170);warm(['s10.roll','s10.break'])}else if(k==='break'){cut('rock');P('break')}
  else if(k==='drum')P('drum'+(s10N++%2),{gap:.3,k:.985+Math.random()*.03});else if(k==='lunge')P('lunge'+(Math.random()*3|0),{gap:.12,late:.1,k:.92+Math.random()*.16});else if(s10L[k]){const[a,n]=s10L[k];cut(n);if(a)P(a);s10C[n]=cue('s10.'+n)}else if(s10E[k]){cut(s10E[k]);P(k,o.s?{v:.7,k:1.12}:{})}else if(k==='stop'){for(const n in s10C)cut(n)}else if(k==='warm')warm((o.r==='dwarf'?'keg kegpop potset fuse pothit potboom magset mag magend toy toypop':'bull ram hook yank pull roll break drum0 drum1').split(' ').concat('lunge0','lunge1','lunge2').map(n=>'s10.'+n));else return false;return true}
// 거너: shot{h 0 왼손 1 오른손, x}(h가 없으면 번갈아) / six 여섯째 / empty 빈 총 / reload{T} 장전 전체를 T초에 맞춰(탄피, 한 발씩 여섯, 철컥) / roll 구르며 바로 장전(하던 장전 소리는 멈춤) / stop 장전이 끊김
let gnH=0,gnT=[];function gun(k,o={}){const P=(n,q={})=>p('gn.'+n,{p:rkP(o),late:.1,gap:.03,...q}),cut=()=>{gnT.forEach(clearTimeout);gnT=[]};
  if(k==='shot'){const h=o.h===undefined?gnH^=1:o.h?1:0;P('shot'+h+(Math.random()*3|0),{k:.98+Math.random()*.04,p:Math.max(-.85,Math.min(.85,rkP(o)+(h?.16:-.16)))})}else if(k==='six')P('six');else if(k==='empty')P('empty',{gap:.25});
  else if(k==='reload'){cut();const T=Math.max(.5,o.T||1.1);P('open');for(let i=0;i<6;i++)gnT.push(setTimeout(()=>P('load'+i),(.24+i*(T-.45)/6*1)*1000));gnT.push(setTimeout(()=>P('close'),(T-.17)*1000))}
  else if(k==='roll'){cut();P('roll')}else if(k==='stop')cut();else if(k==='warm')warm(SND.list.sfx.filter(n=>n.startsWith('gn.')));else return false;return true}
// 직업의 둘째, 셋째 스킬: job2(스킬, 때, n). 때는 c 시작, h 맞음, e 끝, s 쏘는 순간(거너), t 종(열두 번의 종, n 몇째)
// 오래 이어지는 것은 끝나는 소리가 끊고, 구역을 나가거나 쓰러지면 게임이 job2(null,'stop')을 부른다
const JXE={berserk3:1,crusher2:1,wind2:1,shadow3:1,astral2:1,bulwark2:1,feral2:1,rime3:1,outlaw2:1},JXD={crusher2:.35,astral2:.3,berserk3:.3,bulwark3:.3,outlaw2:.35,noon3:.3};
let jxC={},jxN=0,jxT=-9,jxP='',jxH=-9;const jxCut=(k,d)=>{const q=jxC[k];if(q){q.stop(d);delete jxC[k]}},jxDuck=(v,d)=>{if(!ctx)return;const g=SND.duck.gain,t=ctx.currentTime;soft=t+.07;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,.012);g.setTargetAtTime(1,t+d,.25)};
function job2(k,w,n=0){if(w==='stop'){for(const q in jxC)jxCut(q,.06);return true}const u='jx.'+k+'.',j=k.slice(0,-1),t=ctx?ctx.currentTime:0;
  if(w==='c'){if(!S[u+'c'])return false;jxCut(k,.03);jxN=0;if(JXE[k])jxC[k]=cue(u+'c');else p(u+'c',{late:.35});return true}
  if(w==='h'){if(t-jxH<.045)return true;jxH=t;const g=j==='outlaw'||j==='noon';if(g)return gunjob(j,'h',.7);p('j.'+j+'1.h'+(Math.random()*3|0),{v:.72,gap:.03,late:.15});return true}
  if(w==='s'){if(k==='noon2'){p(u+'s'+jxN++%3,{late:.2});jxDuck(.5,.12)}else if(k==='outlaw3')p(u+'s'+jxN++%2,{late:.15,gap:.05,k:.97+Math.random()*.06});else gun('shot',{h:jxN++%2});return true}
  if(w==='t'){p(u+'t',{v:.62+Math.min(5,n)*.076,late:.2});return true}
  if(w==='e'){jxCut(k,.012);const m=k==='crusher3'?u+'e'+Math.min(3,jxN++):k==='runist3'?u+'e'+jxN++%2:u+'e';if(!S[m])return false;p(m,{late:.25,gap:.04});jxDuck(JXD[k]||.45,.22);return true}return false}
// 거너의 두 길: gunjob('outlaw'|'noon', 때). u 고유한 힘, c h e 직업 스킬, s 구르며 쏘는 총알, t 겨눔
function gunjob(k,w,v=1){const u='jx.'+k+'1.',t=ctx?ctx.currentTime:0;if(w==='h'){if(t-jxT>.4)jxN=0;if(t-jxT<.03)return true;jxT=t;if(k==='outlaw')p(u+'h'+(Math.random()*3|0),{v,gap:.03,late:.15});else p(u+'h'+Math.min(3,jxN++),{v,gap:.03,late:.15});return true}
  if(w==='s'){gun('shot',{h:jxN++%2});return true}if(!S[u+w])return false;if(w==='u'&&k==='noon'){soft=t+.07;jxDuck(.55,.1)}p(u+w,{late:.25,gap:w==='u'?.12:.03});return true}
// 혼석을 끼운 스킬: ss(혼석, 칸)은 쓰는 순간 게임이 부른다(0 산탄, 1 반동 뛰기, 2 신들린 손. 거룡 강림은 '지옥개'). 나머지는 ssLook(zone.ss, zone.decoy, pl)이 매 장면 보고 스스로 안다
const SZW={'슬라임':'sl','동굴 거미':'wb','늑대':'wf'};let szS=null,szM=null,szB=null,szC=0,szR=0,szD=null,szH=0,szHB=0,szT=-9,szQ='',szZ=false;
const szP=(n,x,y,o={})=>p('sz.'+n,{p:Math.max(-.75,Math.min(.75,x/320)),v:Math.max(.35,1-Math.hypot(x,y)/900)*(o.v||1),gap:o.gap||.05,late:.15,k:o.k||1});
function ss(k,i){if(!szZ){szZ=true;warm(SND.list.sfx.filter(n=>n.startsWith('sz.')))}if(i===2&&SZW[k])szQ=k;if(i===1&&k==='동굴 거미'&&szB){szB=null;p('sz.wbZ',{late:.15})}return true}
function ssLook(S,D,l){if(!ctx||ctx.state!=='running')return true;const t=ctx.currentTime,r2=()=>Math.random()*2|0,r3=()=>Math.random()*3|0;
  if(szQ){if(l.gunF>0&&!l.ssN&&!(S&&S.A.some(a=>a.lead)))p('sz.on.'+SZW[szQ],{late:.15});szQ=''}
  const E=l.ssB||null;if(E!==szB&&E)szB=E;else if(!E&&szB)szB=null;
  const R=l.ssR>0;if(R&&!szR)p('sz.wfR',{late:.15});szR=R;const C=l.ssC||0;if(C>szC)p('sz.wfN',{late:.15,k:1+Math.min(3,C-1)*.06});szC=C;
  const q=D&&D.ss?D:null;if(q!==szD){if(szD)szP('slP',szD.x-l.x,szD.y-l.y);if(q){szP('slD',q.x-l.x,q.y-l.y);szH=q.ss.hp}szD=q}else if(q&&q.ss.hp<szH){szH=q.ss.hp;if(q.ss.hp>0)szP('slH'+r2(),q.x-l.x,q.y-l.y)}
  if(!S){szS=null;return true}if(S!==szS){szS=S;szM=new WeakMap}
  let nb=0,bn=0,bx;for(const b of S.B){const m=szM.get(b);if(!m){szM.set(b,{n:b.bn});nb++;bx=b}else if(b.bn<m.n){m.n=b.bn;if(bn++<2)szP('slN'+r2(),b.x-l.x,b.y-l.y,{gap:.07})}}if(nb)l.gunF>0?szP('slN'+r2(),bx.x-l.x,bx.y-l.y,{gap:.16,v:.6}):szP('slA',bx.x-l.x,bx.y-l.y,{gap:.12});
  let w=0,wx;for(const a of S.A){const m=szM.get(a);if(!m){szM.set(a,{s:a.sw});if(a.k==='슬라임')szP('slK',a.x-l.x,a.y-l.y,{gap:.15,k:a.s<.6?1.12:1});else if(a.k==='지옥개')szP('hdA',a.x-l.x,a.y-l.y,{gap:.5});else if(a.lead)szP('wfL',a.x-l.x,a.y-l.y,{gap:.5});else{w++;wx=a}}
    else{if(a.sw>m.s+.05){const X=a.x-l.x,Y=a.y-l.y;if(a.k==='슬라임')szP('slB'+r3(),X,Y,{gap:.08,v:.7});else if(a.k==='지옥개')szP('hdB'+r2(),X,Y,{gap:.12,v:.85});else szP('wfB'+r3(),X,Y,{gap:.09,v:a.lead?1:.8,k:a.lead?.86:1})}m.s=a.sw}}if(w)szP(w>1?'wfA2':'wfA',wx.x-l.x,wx.y-l.y,{gap:.2});
  for(const o of S.W){const a=o.M[0]||l,m=szM.get(o);if(!m){szM.set(o,{u:!!o.pull,n:o.M.length});szP('wbA',a.x-l.x,a.y-l.y)}else{if(o.M.length>m.n){const e=o.M[o.M.length-1];szP('wbN',e.x-l.x,e.y-l.y,{gap:.14,k:.94+Math.min(5,o.M.length)*.04})}m.n=o.M.length;if(o.pull&&!m.u)szP('wbP',o.pull.x-l.x,o.pull.y-l.y);m.u=!!o.pull}}
  for(const f of S.T){const m=szM.get(f);if(!m){szM.set(f,{n:f.in.size});szP('wbT',f.x-l.x,f.y-l.y)}else if(f.in.size>m.n){m.n=f.in.size;szP('wbC'+r2(),f.x-l.x,f.y-l.y,{gap:.1})}}
  for(const f of S.G)if(!szM.has(f)){szM.set(f,1);szP('slG',f.x-l.x,f.y-l.y)}return true}
// ── 52차 ── 제련: refine('go',{b 망치의 때, hit 결과의 때, from, ore}), refine('end',{ok,to,from}), get{ore}, swap, warm{from}. go는 한 번에 잡아 두고, end가 먼저 오면(건너뛰기) 남은 것을 모두 걷는다
let rfB=null;
function rfCut(){if(!rfB)return;const b=rfB,t=ctx.currentTime;rfB=null;b.off=1;b.g.gain.cancelScheduledValues(t);b.g.gain.setTargetAtTime(0,t,.012);setTimeout(()=>{b.L.forEach(s=>{try{s.stop()}catch(e){}});b.g.disconnect()},120);const d=SND.duck.gain;d.cancelScheduledValues(t);d.setTargetAtTime(1,t,.2)}
function refine(k,o={}){const f=o.from||0;
  if(k==='warm'){warm(f<5?['rf.tap','rf.up'+(f+1)]:['rf.melt'+(f<10?0:1),'rf.blow0','rf.blow1','rf.blow2','rf.hush'+(f<10?0:1),...(f<15?['rf.up'+(f+1)]:[]),f>11?'rf.down'+f:'rf.fail0']);return true}
  if(k==='get'){p(o.ore==='d'?'rf.get1':'rf.get0',{late:.3,gap:.1});return true}if(k==='swap'){p('rf.swap',{late:.3});return true}
  if(k==='go'){if(!ctx)return true;rfCut();if(ctx.state!=='running'||set.mute)return true;const B=o.b||[.2],L=B[B.length-1],H=o.hit||.3,t0=ctx.currentTime,b=rfB={g:ctx.createGain(),L:[],off:0};b.g.connect(gS);
    const P=(n,at,v=1)=>{lis.forEach(q=>q(n));need(n).then(u=>{const d=t0+at-ctx.currentTime;if(b.off||d<-.06)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=u;g.gain.value=v;s.connect(g);g.connect(b.g);s.start(Math.max(ctx.currentTime,t0+at));b.L.push(s)}).catch(()=>{})};
    if(B.length<2){P('rf.tap',B[0]);return true}
    P('rf.melt'+(f<10?0:1),0,.8);B.forEach((t,i)=>P('rf.blow'+Math.min(2,i),t));const h=f<10?0:1,T=[.4,.93][h];P('rf.hush'+h,Math.max(L+.1,H-T));
    const d=SND.duck.gain;d.cancelScheduledValues(t0);d.setTargetAtTime(.55,t0,.1);d.setTargetAtTime(.12,t0+L+.1,.08);d.setTargetAtTime(1,t0+H+1.2,.4);return true}
  if(k==='end'){const B=rfB;if(B)rfCut();const n=Math.max(1,Math.min(15,o.to||1)),dn=!o.ok&&n<f,big=o.ok&&(n===10||n===15),q=o.ok?'rf.up'+n:dn?'rf.down'+Math.max(12,Math.min(15,f)):'rf.fail'+(Math.random()*2|0);p(q,{late:.35,gap:.02});
    if(ctx&&(big||dn)){const d=SND.duck.gain,t=ctx.currentTime;d.cancelScheduledValues(t);d.setTargetAtTime(big?.15:.4,t,.03);d.setTargetAtTime(1,t+(big?n>10?2.4:1.6:.8),.4)}return true}
  return false}
// 네 배 맵: runStep({on 달리는 중, w pl.walk, race, floor, g 땅}) 매 장면. 걷는 소리는 내지 않고 달릴 때만 낸다
// places(L, 내 x, 내 y, 싸우는 중) 매 장면. L은 [{id,k,x,y}], k는 horde elite blow quest hidden story rest edge. 가장 가까운 한 곳만 부르고, 다다르면 한 번 울리고 그 뒤로는 부르지 않는다
const RNG=['','grass','stone','wet','wet','sand','sand','snow','stone','stone','stone','snow','paper','sand','stone','stone'],RNK={barb:.9,dwarf:.84,wolf:.94,gunner:1,elf:1.12,fairy:1};
let rnOn=false,rnS=0,rnN=0,rnW=null,rnG='';function runStep(o){if(!ctx||ctx.state!=='running')return true;const g=o.race==='fairy'?'air':rnFoot[o.g]?o.g:RNG[o.floor]||'stone';
  if(!o.on){if(rnOn){rnOn=false;if(rnW){rnW.stop(.25);rnW=null}}return true}
  if(g!==rnG){rnG=g;warm(['rn.'+g+'0','rn.'+g+'1','rn.go','rn.wind'])}
  const s=Math.floor(o.w/Math.PI);if(!rnOn){rnOn=true;rnN=0;rnS=s;p('rn.go',{late:.3});return true}
  if(s!==rnS){rnS=s;p('rn.'+g+(s&1),{v:.72+Math.random()*.28,k:(RNK[o.race]||1)*(.97+Math.random()*.06),p:s&1?.08:-.08,gap:.09,late:.08});if(++rnN%14===6)rnW=cue('rn.wind')}return true}
const fpSeen=new Set;let fpT=0,fpK='';function places(L,x,y,busy){if(!ctx||ctx.state!=='running'||!L)return true;const t=ctx.currentTime;let b=null,bd=1e9;for(const q of L){if(fpSeen.has(q.id))continue;const d=Math.hypot(q.x-x,q.y-y);if(d<bd){bd=d;b=q}}
  if(!b)return true;if(bd<130){fpSeen.add(b.id);fpT=t+6;p('fp.in',{late:.5});return true}if(busy){fpT=Math.max(fpT,t+2.5);return true}
  if(bd>1000||t<fpT)return true;const k=S['fp.'+b.k]?b.k:'story';if(fpK!==k){fpK=k;warm(['fp.'+k,'fp.in'])}fpT=t+3.2+bd/1000*3.6;p('fp.'+k,{p:Math.max(-.85,Math.min(.85,(b.x-x)/420)),v:Math.max(.3,1-bd/1150),late:1});return true}
// 층을 옮기거나 캐릭터를 바꾸면 부른다. 이미 가 본 곳의 이름을 넘기면 다시 부르지 않는다
function placesSeen(L){fpSeen.clear();for(const q of L||[])fpSeen.add(q);fpT=ctx?ctx.currentTime+2:0;return true}
// 구역 이름으로 가 볼 곳의 종류(pm/floors/가-볼-곳.md)와 땅을 안다. 표에 없으면 큰 떼, 땅은 층을 따른다
const FPZ={blow:'고블린 숲,독안개 늪,보랏빛 수정밭,썩은 고목길,산호 정원,무너진 성벽,마른 오아시스,저주받은 분수',elite:'늑대 언덕,거꾸로 선 숲,재가 내리는 길,용의 뼈마당,하얀 능선,근위대 막사,왕가의 묘원,버려진 신상,눈들의 벽,핏빛 회랑,마지막 방벽,이정표 골짜기',
 rest:'토비의 은신처,버섯 사람 마을,공기 방울 쉼터,병사들의 식당,해골 상인의 시장,알 마을,바람 없는 섬,로사의 여관,등지기의 다리,열 개의 자리,우산 다리',edge:'용암 균열,끊어진 다리,쇳물 수로,전갈 골짜기,구름다리,갈라진 하늘,뒤집힌 계단,무너지는 하늘,끝없는 층계',
 hidden:'버려진 폐광,얼어붙은 호수,무너진 갱도,울림의 회랑,거인의 발자국,덩굴 지름길,무너진 종탑,대장간 거리,녹슨 열차,신기루 마을,매달린 암자,얼어붙은 사다리,무너진 대성당,이름 없는 묘지,손자국 벽,젖은 성벽',
 story:'풀잎 평원,버려진 농장,망자의 길,젖은 숲 어귀,재가 된 피난민,사막의 문턱,떨어진 비행선,끝나지 않는 행렬,첫 장,오려 낸 거리',
 quest:'기사단 폐허,두더지 굴,거울 호수,울림 없는 굴,이끼 언덕,포자 안개,이름 적힌 묘원,덩굴 장막,물의 저울,조개 무덤,진주 회랑,기도하는 석상들,벽화 회랑,소용돌이 광장,잿빛 병영,사슬 감는 탑,뼈만 남은 대상,유리 평원,배들의 무덤,파묻힌 석상,황금 오벨리스크,바람의 이빨,메아리 절벽,빈 몸 보관소,빈 시장거리,거꾸로 선 마을,세운 적 없는 밭,그림자 미로,거꾸로 흐르는 강,이름 없는 제단,속삭이는 구덩이,아홉 수호자의 회랑,사도의 예배당,왕관 없는 기사들,짐승들의 길,보따리 산,등불 골목,수레 언덕,접힌 골목,먹구름 옥상,잉크 나루'};
const FPK={};for(const k in FPZ)for(const n of FPZ[k].split(','))FPK[n]=k;const placeKind=n=>FPK[n]||'horde';
const RNZ={'얼어붙은 호수':'snow','독안개 늪':'wet','해골 묘지':'stone','거미 동굴':'stone','버려진 폐광':'stone','용암 균열':'stone','기사단 폐허':'stone','망자의 길':'stone','구름다리':'stone','짐승들의 길':'snow'},placeGround=(n,f)=>RNZ[n]||RNG[f]||'stone';
// ── 51차 ── 스킬 연계: link(쓰는 법, {n 이은 수 2·3, c 이어진 것의 수, x, y}). 쓰는 법은 carry, throw, burst, gather. stick은 남김, ready는 단추가 빛날 때, step은 차례만 알릴 때
function link(k,o={}){const x=rkP(o),c=Math.max(0,Math.min(8,o.c||0)),P=(n,q)=>p('cn.'+n,{p:x,late:.15,gap:.05,...q});
  if(k==='warm'){warm(SND.list.sfx.filter(n=>n.startsWith('cn.')));return true}
  if(k==='stick'){P('stick'+(Math.random()*3|0),{gap:.03,k:.94+Math.random()*.12,v:.8});return true}if(k==='ready'){P('ready',{gap:1.5,p:0});return true}
  if(k!=='step'){if(!S['cn.'+k])return false;P(k,{k:.97+Math.random()*.06,v:1});const t=k==='gather'?.02:.05;for(let i=0;i<c;i++)P('bit'+i%3,{at:t+i*.034,gap:-1,k:1+i*.05,v:.75-.05*i,p:Math.max(-.8,Math.min(.8,x+(i%2?.3:-.3)))})}
  if(!ctx)return true;const at=k==='step'?0:k==='gather'?.27:.09,t=ctx.currentTime+at;if((o.n||2)>2){P('tie3',{at,v:1,p:x*.5});const d=SND.duck.gain;d.cancelScheduledValues(t);d.setTargetAtTime(.4,t,.03);d.setTargetAtTime(1,t+.5,.25)}else P('tie2',{at,v:.9,p:x*.5});return true}
// 친구의 소리: 내 것과 길이 따로다. 작고(0.4배), 높은 쪽을 덜어 벽 너머처럼 옅고, 멀수록 더하다. 음악도 내 타격도 밀어내지 않으며, 내가 때리거나 적의 예고가 울리면 도리어 물러난다
// 들리는 것은 스킬뿐. 기합, 맞는 소리, 줍는 소리, 안내음은 나지 않는다
const FARN=/^(sk\.|sz\.|s10\.|jx?\.|gn\.(?!shot|empty)|u\.|b\.(go|hit|[esl]\.)|lw\.leap|lm\.[ts]leap|ub\.(in|toll|pop)|uf\.(star|land|ring)|ul\.(cast|lift)|cn\.(carry|throw|burst|gather|tie)|roll$)/,farG={};let gF=null,farL=0;
function farDip(v,h){if(!gF)return;const g=gF.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,.015);g.setTargetAtTime(1,t+h,.12)}
function far(n,o={}){if(!S[n]||!FARN.test(n))return false;const d=o.d||0;if(!ctx||ctx.state!=='running'||set.mute||d>900||farL>5||typeof smQ!=='undefined'&&ctx.currentTime<smQ)return true;const t=ctx.currentTime+(o.at||0)+(n.startsWith('cn.tie')?.09:0);if(t-(farG[n]??-9)<.12)return true;farG[n]=t;
  if(!gF){gF=ctx.createGain();gF.connect(gS)}
  need(n).then(b=>{const now=ctx.currentTime;if(now-t>.5||farL>5)return;const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),q=ctx.createStereoPanner?ctx.createStereoPanner():null,a=Math.max(now,t),v=.4*(1-.75*d/900);s.buffer=b;f.type='lowpass';f.Q.value=.5;f.frequency.value=3000-2000*d/900;g.gain.setValueAtTime(v,a);if(b.duration>2){g.gain.setValueAtTime(v,a+1.6);g.gain.linearRampToValueAtTime(0,a+2);s.stop(a+2.05)}
    s.connect(f);f.connect(g);if(q){q.pan.value=Math.max(-.8,Math.min(.8,o.p||0));g.connect(q);q.connect(gF)}else g.connect(gF);farL++;s.onended=()=>{farL--;(q||g).disconnect()};s.start(a)}).catch(()=>{});return true}
// 내가 낸 스킬 소리를 적어 두었다가 친구에게 보낼 꼴로: farOut()은 [마지막 번호, 이름, 몇 ms 전, 이름, 몇 ms 전, …] (최근 1.2초, 여섯 개까지). 받은 쪽은 farIn(친구마다의 빈 칸, 받은 것, {p,d})
const farQ=[];let farN=0,farT=0,farH=0;
function farTap(n){if(/^(warn|beamup|doomwarn|roar)/.test(n)){farDip(.3,.8);return}if(!FARN.test(n))return;farDip(.5,.25);const t=performance.now(),h=/\.h[\w]*$|\.h\d/.test(n);if(t-farT<60&&!/^cn\.tie/.test(n)||h&&t-farH<260)return;farT=t;if(h)farH=t;farQ.push([farN=(farN+1)%1e6,n,t]);if(farQ.length>6)farQ.shift()}
function farOut(){const t=performance.now();while(farQ.length&&t-farQ[0][2]>1200)farQ.shift();return[farN,...farQ.flatMap(q=>[q[1],Math.round(t-q[2])])]}
function farIn(f,a,o){if(!f||!Array.isArray(a)||!Number.isFinite(a[0]))return;const m=Math.min(6,(a.length-1)>>1),was=f.fsn;f.fsn=a[0];if(was===undefined)return;const c=Math.min(m,(a[0]-was+1e6)%1e6);let t0=null;for(let i=m-c;i<m;i++){const n=a[1+i*2],ago=+a[2+i*2];if(typeof n!=='string'||!(ago>=0))continue;if(t0===null)t0=ago;far(n,{...o,at:Math.max(0,Math.min(.8,(t0-ago)/1000))})}}
// ── 53차 ── 전설이 떨어짐: legend({p 좌우, T 솟아 꽂힐 때까지 초(보통 .3)}). 그 사이 다른 효과음과 음악이 함께 물러난다. 겹친 수에 막히지 않도록 길을 따로 쓴다
let lgT=-9,lgD=null;const lgBus=()=>{if(typeof gD!=='undefined'&&gD)return gD;if(!lgD){lgD=ctx.createGain();gS.disconnect();gS.connect(lgD);lgD.connect(gA)}return lgD};const legDrop=o=>legend(o);function legend(o={}){if(o==='warm'){warm(['lt.legup','lt.legin','item.4']);return true}const M=spM;spM=0;lis.forEach(f=>{if(M!==2)f('lt.legup');if(M!==1)f('lt.legin')});if(!ctx||ctx.state!=='running'||set.mute)return true;const t=ctx.currentTime,w=typeof smQ!=='undefined'&&smQ>t?smQ-t:0;if(w>7)return true;if(t-lgT<.25)return true;lgT=t;
  const go=()=>{const t0=ctx.currentTime,T=Math.max(.15,Math.min(1,o.T||.3)),out=ctx.createGain(),x=Math.max(-.6,Math.min(.6,(o.p||0)*.6));out.gain.value=gS.gain.value;let e=out;if(ctx.createStereoPanner){const q=ctx.createStereoPanner();q.pan.value=x;out.connect(q);e=q}e.connect(gA);const P=(n,at,k)=>need(n).then(b=>{const late=ctx.currentTime-t0-at;if(late>.4)return;const s=ctx.createBufferSource();s.buffer=b;s.playbackRate.value=k;s.connect(out);s.start(Math.max(ctx.currentTime,t0+at));if(n==='lt.legin')s.onended=()=>e.disconnect()}).catch(()=>{});
    if(M!==2)P('lt.legup',0,.3/T);if(M!==1)P('lt.legin',M===2?0:T,1);const g=lgBus().gain;g.cancelScheduledValues(t0);g.setTargetAtTime(.15,t0,.04);g.setTargetAtTime(1,t0+T+.5,.3);const d=SND.duck.gain;d.cancelScheduledValues(t0);d.setTargetAtTime(.1,t0,.05);d.setTargetAtTime(1,t0+T+1.9,.6)};
  if(w)setTimeout(go,w*1000+60);else go();return true}
// 보스 상자: bossChest('in'|'key'|'open'). key는 뚜껑이 열리기 전에 건너뛰면 open이 걷어 낸다
let bcQ=null;function bossChest(k,o={}){const dk=(v,h)=>{if(!ctx)return;const d=SND.duck.gain,t=ctx.currentTime;d.cancelScheduledValues(t);d.setTargetAtTime(v,t,.06);d.setTargetAtTime(1,t+h,.5)};if(k==='in'){p('chest.bin',{p:(o.p||0)*.5,late:.5,gap:.5});warm(['chest.bkey','chest.bopen']);dk(.5,1.2);return true}
  if(k==='key'){if(bcQ)bcQ.stop(.02);bcQ=cue('chest.bkey');dk(.4,2.6);return true}if(k==='open'){if(bcQ){bcQ.stop(.02);bcQ=null}p('chest.bopen',{late:.5,gap:.5});dk(.25,2);return true}return false}
// 층 등급: grade('at',{f 층, g 등급, v 마을인가})를 매 장면 부르면 마을에서 그 층에 처음 들어선 때와 등급이 바뀐 때에만 한 번 울린다. grade('set',{g}), grade('open',{g}). habit 몬스터가 새 버릇을 씀, link 다른 몬스터가 이어 씀({x,y} 또는 {p})
let gdK='';function grade(k,o={}){const g=Math.max(0,Math.min(2,o.g|0)),dk=(v,h)=>{if(!ctx)return;const d=SND.duck.gain,t=ctx.currentTime;d.cancelScheduledValues(t);d.setTargetAtTime(v,t,.06);d.setTargetAtTime(1,t+h,.6)};
  if(k==='at'){const q=o.v?'':o.f+':'+g;if(q===gdK)return true;gdK=q;if(q&&g&&ctx){const t=ctx.currentTime;if(!(typeof smQ!=='undefined'&&smQ>t)){p('gr.in'+g,{at:.25,late:.8,gap:1});dk(.25,g>1?2.2:1.6)}}return true}
  if(k==='habit'||k==='link'){p('gr.'+k+(Math.random()*2|0),{p:rkP(o),v:Math.max(.5,1-(o.d||0)/900),gap:.35,late:.15});return true}
  if(k==='set'){p('gr.set'+g,{late:.4});if(g)warm(['gr.in'+g]);return true}if(k==='open'){if(!g)return true;p('gr.open'+g,{late:.4,gap:1});dk(.2,3.2);return true}return false}
// ── 56차 ── spill(때,{x,y,n,r}): up 솟음(n 개수, r 가장 높은 등급 0~4) · draw 빨려 옴 · coin 금화가 닿음 · mat 재료와 물약이 닿음 · beam{r} 기둥 · legup, leghit 바로 다음에 부르는 전설 소리를 솟음만, 꽂힘만으로 · warm
let spM=0,spN=0,spT=-9,spD=-9;function spill(k,o={}){if(k==='warm'){warm(SND.list.sfx.filter(n=>n.startsWith('lo.')));return true}if(k==='legup'||k==='leghit'){spM=k==='legup'?1:2;setTimeout(()=>spM=0);return true}if(!ctx)return true;const t=ctx.currentTime,x=rkP(o);
  if(k==='up'){p('lo.up'+((o.r||0)>2||(o.n||1)>7?2:(o.n||1)>2?1:0),{p:x,v:Math.max(.5,1-Math.hypot(o.x||0,o.y||0)/1000),k:.95+Math.random()*.1,gap:.07,late:.12});return true}
  if(k==='draw'){if(t-spD>.45){spD=t;p('lo.draw',{p:x*.5,v:.8,late:.2})}return true}
  if(k==='coin'){if(t-spT>.7)spN=0;spT=t;p('lo.coin'+Math.min(7,spN++),{v:Math.max(.6,1-spN*.03),p:Math.random()*.4-.2,gap:.03,late:.15});return true}
  if(k==='mat'){p('lo.mat'+(Math.random()*3|0),{v:.9,gap:.05,late:.15});return true}
  if(k==='beam'){if(o.r===3)p('lo.beam3',{p:x*.7,gap:.4,late:.4});return true}return false}
// calgate({k 다가온 만큼 0~1, d 골렘까지의 거리, g 문까지의 거리, x}): 들판에 있는 동안 매 장면 부른다. 걸음은 다가올수록 커지고 문 앞에 서면 숨만 쉰다. 없으면 calgate(null)
let cgT=0,cgD=0;function calgate(o){if(!o||!ctx||ctx.state!=='running')return true;const t=ctx.currentTime,x=rkP(o);if(t<cgT-9)cgT=0;
  if(t>cgT){const n=Math.random()*2|0;if(o.k<1){cgT=t+1.55;p('cg.step'+n,{p:x*.6,v:Math.max(.07,(.25+.75*o.k)*(1-o.d/1900)),k:.97+Math.random()*.06,late:.3})}else{cgT=t+5.2;if(o.d<1100)p('cg.breath'+n,{p:x*.6,v:Math.max(.1,1-o.d/1100),late:.5})}}
  if(t>cgD&&o.g<620){cgD=t+3+Math.random()*2.5;p('cg.door'+(Math.random()*2|0),{p:x*.6,v:Math.max(.15,1-o.g/620),late:.4})}return true}
// fx3(무엇 mt·st·ar, 결 1~5,{x}): 새 스킬 이펙트의 세 박자. 부른 때가 모임의 시작이고 0.1초 뒤에 터진다
function fx3(w,s,o={}){const n='fx.'+w+'.'+s;if(!S[n])return false;p(n,{p:rkP(o),v:o.v??1,gap:.05,late:.05});return true}
// 전직 필살기. k: full 게이지가 가득, no 덜 찼을 때 누름, cast 밤이 내림, pin 화살이 꽂힘{i 몇 번째}, lift 밤이 걷힘, pil 빛기둥{i 몇 번째, boss}, warm 미리 그려 둠
let ulQ=-9,ulN='jx.shadow3.';
function mount(k,o={}){if(k==='warm'){warm(['mt.up','mt.hit','mt.shake','mt.small','mt.big','ul.full','ul.no']);return true}const n='mt.'+k;if(!S[n])return false;const now=ctx?ctx.currentTime:0;
  if(k==='up'){ulN='jx.crusher2.';ulQ=now+1.6;ulRoom(.3,0,1.05);if(SND.duck){const d=SND.duck.gain;d.cancelScheduledValues(now);d.setTargetAtTime(.3,now,.06);d.setTargetAtTime(1,now+2.2,.5)}}
  if(k==='hit')ulRoom(.25,0,.9);if(k==='big'||k==='small'){ulN='jx.crusher3.e';ulQ=now+.03;if(k==='big')ulRoom(.3,0,.8)}
  p(n,{p:o.p||0,gap:.1,late:k==='shake'?.15:.5});return true}
function ulRoom(v,at,d){if(!gB||!ctx)return;const a=ctx.currentTime+at,g=gB.gain;g.cancelScheduledValues(a);g.setTargetAtTime(v,a,.02);g.setTargetAtTime(1,a+d,.2)}
function ult(k,o={}){const P2=k==='pil'?(o.boss?'ul.boss':'ul.pil'+Math.min(5,((o.i||1)-1)>>1)):k==='pin'?'ul.pin'+Math.min(7,(o.i||0)>>1):'ul.'+k;
  if(k==='warm'){ult3('warm');warm(['ul.full','ul.cast','ul.lift','ul.boss','ul.no',...[0,1,2,3,4,5,6,7].map(i=>'ul.pin'+i),...[0,1,2,3,4,5].map(i=>'ul.pil'+i)]);return true}
  if(!S[P2])return false;
  if(k==='cast'){ulN='jx.shadow3.';ulQ=ctx?ctx.currentTime+3:-9;ulRoom(.25,0,1.6);if(SND.duck){const d=SND.duck.gain,t=ctx.currentTime;d.cancelScheduledValues(t);d.setTargetAtTime(.3,t,.06);d.setTargetAtTime(1,t+2.6,.5)}}
  if(k==='lift')ulRoom(.25,0,1.1);if(k==='full')ulRoom(.4,0,.75);
  p(P2,{p:o.p||0,v:k==='pin'?.7:k==='pil'&&!o.boss?Math.max(.45,1-(o.i||1)*.06):1,gap:k==='pil'?.07:.05,late:k==='full'||k==='lift'?.6:.25});return true}
// 늘어나는 무기. { race, h 몇 번째 공격(0~2), R 뻗은 길이, p 좌우 }. 본래 길이(50) 안쪽이면 예전 소리만 난다
let rcN=0;
function reachS(o){if(!/^(barb|dwarf|wolf)$/.test(o.race))return false;if(o.R<58)return false;const k=o.h===2?2:rcN++%2;p('rc.'+o.race+k,{p:o.p||0,v:Math.min(1,.6+o.R/300),gap:.06,late:.12});return true}
// ── 55차 ── tease(때,{x,y}): tell 놀림 · run 달아남 · back 친구를 데려옴 · laugh 궁수가 웃음 · hop 폴짝 · down 넘어짐 · butt 엉덩방아 · paid 갚음 · stop · warm
// mind(때,{x,y,f 층,k 버릇}): read 읽힘(음악이 잠깐 물러남) · open 비틀거림 · last 마지막에 버릇을 말함 · warm
let tzRun=null;function tease(k,o={}){const N={tell:3,run:0,back:0,laugh:3,hop:2,down:2,butt:2,paid:0};if(k==='warm'){warm(SND.list.sfx.filter(n=>n.startsWith('tz.')));return true}
  if(k==='stop'||k==='down'||k==='back'||k==='paid'){if(tzRun){tzRun.stop(.04);tzRun=null}if(k==='stop')return true}if(!(k in N))return false;if(!ctx)return true;
  const far=Math.hypot(o.x||0,o.y||0),v=Math.max(.45,1-far/1300),x=rkP(o);if(k==='tell'){warm(['tz.run','tz.back','tz.down0','tz.down1','tz.paid'])}else if(k==='laugh')warm(['tz.hop0','tz.hop1','tz.butt0','tz.butt1','tz.paid']);
  if(k==='run'){if(tzRun)tzRun.stop(.04);tzRun=cue('tz.run');return true}
  p('tz.'+k+(N[k]?Math.random()*N[k]|0:''),{p:x,v,k:k==='paid'?1:.96+Math.random()*.08,gap:.12,late:k==='down'||k==='butt'?.15:.35});return true}
function mind(k,o={}){const w=o.f>=10?'king':o.f>=5?'drake':'gol',n=k==='last'?'bm.last':'bm.'+k+'.'+w;if(k==='warm'){warm(['bm.read.'+w,'bm.open.'+w,'bm.last','bm.real.'+w,'bm.fake.'+w,'bm.fakeStop.'+w].filter(n=>S[n]));return true}if(!S[n])return false;if(!ctx)return true;
  const d=SND.duck.gain,t=ctx.currentTime,[a,h]={read:[.35,1.1],open:[.6,.7],last:[.25,2.2],real:[.75,.7],fake:[.5,.5],fakeStop:[.5,.2]}[k];if(!(typeof smQ!=='undefined'&&smQ>t)){if(typeof soft!=='undefined')soft=t+.08;d.cancelScheduledValues(t);d.setTargetAtTime(a,t,.05);d.setTargetAtTime(1,t+h,.35)}
  p(n,{p:rkP(o)*.6,gap:.4,late:k==='read'?.25:/^(real|fake)/.test(k)?.12:.5});if(k==='read')warm(['bm.open.'+w,'bm.last']);return true}
// 재앙의 밤의 음악. 게임이 매 장면 dmMus(싸움)을 부르고, 참이면 보통 음악(scene)은 쉰다. 곡의 자리는 골렘의 시간 t에 맞춰, 늦게 들어와도 모두 같은 마디를 듣는다
let dmAt=null,dmCy=-1;const dmPos=()=>dmAt?Math.max(0,dmAt.t+(performance.now()-dmAt.w)/1000)%64:0;
function dmMus(D){if(!D){dmAt=null;dmCy=-1;return false}if(op)return false;if(D.ph!=='on'||D.t<0){if(want!==null)music(null);return true}
  dmAt={t:D.t,w:performance.now()};const n=D.phs>0?'doomb':'dooma',c=Math.floor(D.t/16);
  if(cur&&cur.n===n&&c!==dmCy&&ctx){dmCy=c;const e=((ctx.currentTime-cur.t0+(cur.of||0)-D.t)%64+96)%64-32;if(Math.abs(e)>.18){const q=cur;cur=null;want=null;q.g.gain.cancelScheduledValues(ctx.currentTime);q.g.gain.setTargetAtTime(0,ctx.currentTime,.04);q.s.stop(ctx.currentTime+.4)}}
  if(n!==want)music(n);return true}
// ── 54차 ── 들판의 재앙. calam(때, 값)
// far 10분 전, come 나타남, leave 떠남, win 쓰러짐({drop 스킬이 나오면 혼을 얻는 장면이 시작할 때까지의 초, 안 나오면 비움}), pay 결과 창({n 못 얻고 이긴 횟수}) 불씨 둘과 돌에 새기는 금
// drop 장면이 없는 판에서 스킬이 나옴(빛은 1.5초), friend 친구에게 나옴({x,y}나 {p}), coal 불씨 하나, mark({n}), warm 미리 만들기
// busy:true 면 싸우는 중이라 작게 난다. 혼을 얻는 장면이 도는 동안에는 기다렸다가 낸다
let caT={};function calam(k,o={}){const A={far:'dm.far',come:'cal.come',leave:'dm.leave',win:'cal.down',coal:'cal.coal'+(Math.random()*2|0),mark:'cal.mark'+Math.max(0,Math.min(10,(o.n||1)-1)),drop:'cal.drop',friend:'cal.friend',pay:'cal.coal0'};
  if(k==='warm'){warm(['cal.down','cal.song','cal.beat','cal.friend','cal.coal0','cal.coal1',...Array.from({length:11},(_,i)=>'cal.mark'+i)]);return true}const n=A[k];if(!n||!S[n])return false;if(!ctx)return true;
  const w=typeof smQ!=='undefined'&&smQ>ctx.currentTime?smQ-ctx.currentTime:0;if(w&&(k==='far'||k==='come')&&!o.again){clearTimeout(caT[k]);caT[k]=setTimeout(()=>calam(k,{...o,again:1}),w*1000+400);return true}
  if(k==='pay'){p('cal.coal0',{at:.5,late:.6,gap:.2});p('cal.coal1',{at:.78,late:.6,gap:.2});if(o.n>0)p('cal.mark'+Math.min(10,o.n-1),{at:1.5,late:.6,gap:.5});return true}
  const dk=(v,h,r=.6)=>{const d=SND.duck.gain,t=ctx.currentTime;if(typeof soft!=='undefined')soft=t+.08;d.cancelScheduledValues(t);d.setTargetAtTime(v,t,.06);d.setTargetAtTime(1,t+h,r)};
  p(n,{v:k==='friend'?.8:o.busy?.45:1,p:k==='friend'?rkP(o):0,gap:k==='coal'?.1:1,late:k==='coal'||k==='mark'?.4:1.2});
  if(k==='far')dk(o.busy?.75:.45,3.6);else if(k==='come'){dk(o.busy?.7:.2,3.4);calam('warm')}else if(k==='win'){const T=o.drop||0;if(!T){p('cal.song',{at:2.2,late:1,gap:1});dk(.12,5.4,.9)}else{if(T>=2)p('cal.beat',{at:T-1.3,late:.5,gap:1});dk(.06,T+.3,.3)}}else if(k==='drop')dk(.06,3.4,.8);return true}
// 일반 혼석을 끼운 연계: linkMob('tongue' 혀가 나감,{big 안 끌려옴} | 'drag' 날아가며 끌고 감 | 'leap' 뛰어오름 | 'bite' 묾 | 'split' 갈라짐,{x,y}). 여럿이 한꺼번에 불러도 넷까지만, 뒤로 갈수록 작게
const lmQ={};function linkMob(k,o={}){const N={tongue:['tg',3,.055],drag:['tgs',0,.12],leap:['wfl',3,.05],bite:['wfb',3,.045],split:['sl',2,.06]}[k];if(!N)return false;if(!ctx)return true;const t=ctx.currentTime,q=lmQ[k]||(lmQ[k]={t:-9,n:0});if(t-q.t>.3)q.n=0;if(q.n>=4&&t-q.t<.3)return true;if(t-q.t<N[2])return true;q.t=t;const v=(k==='leap'?.85:1)*(1-.16*q.n++),x=rkP(o),R=n=>Math.random()*n|0;
  p('cn.'+N[0]+(N[1]?R(N[1]):''),{p:x,v,k:.95+Math.random()*.1,gap:.03,late:.12});if(k==='tongue'&&!o.big&&q.n<4)p('cn.tgp'+R(2),{p:x*.6,v:v*.9,at:.2,gap:.05,late:.15});return true}
// 63차: 떨어지는 별 star(때,{p 좌우, T 떨어지는 시간, R 넓이}): fall · hush 닿기 0.12초 앞 · hit 닿는 순간 · comet 박힌 별이 터짐 · warm
let fsF=null,fsT=-9,fsI=0,fsA=-9;function star(k,o={}){if(k==='warm'){warm(['sk.fairy.2','st.fall','st.fallS','st.hit','st.mid0','st.mid1']);return true}const t=ctx?ctx.currentTime:performance.now()/1000,cut=d=>{if(fsF){fsF.stop(d);fsF=null}},duck=(v,c,at,b)=>{if(ctx&&SND.duck){const g=SND.duck.gain;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,c);g.setTargetAtTime(1,t+at,b)}};
  // 별비: 내려오는 소리는 첫 별만
  if(k==='fall'){if(t-fsA<1.8)return true;fsA=t;cut(.02);fsF=cue(o.T<.7?'st.fallS':'st.fall');return true}
  if(k==='hush'){if(!fsF)return true;cut(.008);ulRoom(.06,0,.14);duck(.08,.012,.16,.02);return true}
  // 별비는 첫 별과 마지막 별을 크게, 사이의 별은 짧게. wait: 더 큰 별이 아직 내려오는 중, last: 이것이 마지막
  const big=k==='hit'&&!o.wait&&(t-fsT>=1.2||(o.last||(o.R||112)>=100)&&t-fsT>=.45);cut(.008);if(big){fsT=t;ulRoom(.3,0,.35);duck(.3,.01,.55,.35)}else ulRoom(.45,0,.2);
  p(big?'st.hit':'st.mid'+(fsI++%2),{p:o.p||0,v:big?2:k==='comet'?1:1.3,gap:.07,late:.12,k:big?1:.95+Math.random()*.1});return true}
// 64차: 들판의 혼석 스킬 fss(때,{p 좌우, k 몬스터 이름, q 부푼 정도 0~1}): open·pick·set·out / ven·pud·crawl·spread / bub·grow·pop·warm
let fsV=0;function fss(k,o={}){const P={p:Math.max(-.75,Math.min(.75,o.p||0)),late:.15},T=(n,g,v=1)=>{p('sgf.'+n,{...P,gap:g,v});return true};
  if(k==='warm'){warm(SND.list.sfx.filter(n=>n.startsWith('sgf.')));return true}
  if(k==='set')return T('set'+Math.max(0,['슬라임','늑대','독두꺼비','어미 두꺼비'].indexOf(o.k)),.1);
  if(k==='open'||k==='pick'||k==='out')return T(k,.06);
  if(k==='ven')return T('ven'+(fsV++%2),.16,.8);
  if(k==='pud')return T('pud',.5,.85);
  if(k==='crawl')return T('crawl',.8);
  if(k==='spread')return T('spread',.09);
  if(k==='bub')return T('bub',.12);
  if(k==='grow')return T('gr'+Math.max(0,Math.min(7,Math.round((o.q||0)*8)-1)),.05,1.3);
  if(k==='pop')return o.q>.6?(ulRoom(.45,0,.25),T('bp1',.09,1.1)):T('bp0',.07,.9);
  return false}
// 65차: 스킬의 타격 한 묶음(같은 순간에 맞은 적들)을 세어 크기를 정하고, 닿는 점 앞뒤로 자리를 비운다
// 예전에는 내 스킬이 맞는 소리(h.heavy, h.multi)가 평타와 같은 길(gB)에 있어, 58차의 「비켜나기」에 제 소리까지 0.3배로 눌렸다
let gI=null,gK=null,imL=-9,imA=-9,imB=-9,imN=0,imC=-9,imQ=null;
function imT(n){if(/^(st\.(hit|mid)|ul\.(lift|pil|boss)|ub\.(pop|toll)|mt\.)/.test(n))imB=ctx?ctx.currentTime:performance.now()/1000;
  // 스킬을 쓰는 순간부터 평타와 몬스터 소리가 비켜나, 맞을 때에는 자리가 비어 있게 한다
  else if(ctx&&gB&&/^(sk|jx?|s10)\./.test(n)&&!/^jx?\..+\.[ehx]\d?$/.test(n)&&ctx.currentTime-imC>.5){const t=imC=ctx.currentTime,g=gB.gain;g.cancelScheduledValues(t);g.setTargetAtTime(.28,t,.03);g.setTargetAtTime(1,t+.55,.15)}} // 저마다 지은 큰 타격이 있으면 겹치지 않는다
function imp(o){if(imQ){imQ.push(o);return}imQ=[o];queueMicrotask(()=>{const Q=imQ;imQ=null;const t=ctx?ctx.currentTime:performance.now()/1000,n=Q.length,hv=Q.some(q=>q.heavy),cr=Q.some(q=>q.crit),q=Q[0],r=IMX[q.race]?q.race:'barb';if(t-imB<.07)return;
  const big=hv||n>2,L=(big||t-imA>1.2)&&t-imL>.8,M=!L&&(big||n>1)&&t-imA>.13;if(!L&&t-imA<.065)return;imA=t;if(L)imL=t;fsHit(t);
  const at=L?.035:.006;if(ctx&&gK){gI.gain.value=gS.gain.value;const g=gK.gain;if(L||M){g.cancelScheduledValues(t);g.setTargetAtTime(L?.03:.4,t,.006);g.setTargetAtTime(L?.25:.55,t+at+.03,.03);g.setTargetAtTime(1,t+at+(L?.26:.07),L?.16:.06)}const d=gH.gain;d.cancelScheduledValues(t);d.setTargetAtTime(L?.3:M?.55:.85,t,.006);d.setTargetAtTime(1,t+(L?.3:.06),.12)}
  p('im.'+r+(L?'.L':M?'.M'+(imN++%2):'.S'+(imN++%3)),{p:(q.p||0)*.7,at,d:q.d,v:(L?big?1.25:1.05:M?1:.75)*(cr?1.1:1),k:(cr?.95:1)*(.97+Math.random()*.06),gap:.03,late:.1});
  if(cr&&!L)p('h.crit',{p:q.p,at,v:.8,gap:.06,late:.12})});}
// 61차: 3타에 뛰어들기 leap({race, step 반 걸음}) / 창과 전직 win(k,{g 등급}) tab·pick·make·fuse·got·up·roll·take·lock·free·buy·shelf·pack·tell·job
let lpN=0;function leap(o={}){if(o.warm){warm(['lp.barb','lp.dwarf','lp.wolf'].filter(n=>n.endsWith(o.race)).concat('lp.step').flatMap(n=>[n+0,n+1]));return true}const i=lpN++%2,n=o.step?'lp.step':'lp.'+(S['lp.'+o.race+'0']?o.race:'barb');p(n+i,{gap:.12,late:.08,v:o.step?1:1.35,k:.95+Math.random()*.1});return true}
function win(k,o={}){const g=Math.max(0,Math.min(3,o.g|0)),n='wn.'+k+(/^(make|got|roll)$/.test(k)?g:'');if(k==='warm'){warm(Object.keys(S).filter(q=>q.startsWith('wn.')&&!/tell|job|up$/.test(q)).concat('tap'));return true}if(!S[n])return false;
  if(k==='tell'&&ctx&&ctx.currentTime<smQ&&!(o.n>3)){setTimeout(()=>win('tell',{n:(o.n||0)+1}),Math.min(3000,(smQ-ctx.currentTime)*1000+250));return true} // 혼을 얻는 장면의 숨죽임 뒤로 미룬다
  const big=k==='up'||k==='job'||g>2;if(big&&ctx&&SND.duck){const d=SND.duck.gain,t=ctx.currentTime;d.cancelScheduledValues(t);d.setTargetAtTime(.35,t,.1);d.setTargetAtTime(1,t+(k==='job'?3.4:2.4),.5)}
  p(n,{gap:.08,late:k==='tell'?2:.4});return true}
// 62차: 필살기 둘째 묶음 ult2(때,값): start 종이 시작됨 · bell {i,n} · toll / breath 시작 · beat {q} 이어지는 동안(부르는 쪽이 매 순간 불러도 됨) · full · rise · pop {q} / off 중간에 끝남 · warm noon|berserk
let u2B=0,u2I=0,u2R=null;function ult2(k,o={}){if(k==='warm'){warm(Object.keys(S).filter(n=>/^ub\./.test(n)));return true}const t=ctx?ctx.currentTime:performance.now()/1000,cut=()=>{if(u2R){u2R.stop(.01);u2R=null}},duck=(v,d)=>{if(ctx&&SND.duck){const g=SND.duck.gain;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,.06);g.setTargetAtTime(1,t+d,.5)}};
  if(k==='off'){cut();ulQ=-9;if(ctx)duck(1,0);return true}
  if(k==='start'){ulN='jx.noon3.';ulQ=t+.5;u2I=0;duck(.35,2.5);return true}
  if(k==='bell'){const i=Math.max(1,Math.min(12,o.i|0)),skip=i-u2I>1;u2I=i;ulRoom(.45-.02*i,0,.16);p('ub.bell'+(skip?3:i),{gap:.03,late:.1,v:1.1+.04*i});if(i>=(o.n||12)&&!skip){cut();u2R=cue('ub.hush')}return true}
  if(k==='toll'){cut();ulN='jx.noon3.';ulQ=t+.15;ulRoom(.2,0,.8);duck(.3,1.4);p('ub.toll',{gap:.3,late:.3});return true}
  if(k==='breath'){ulN='jx.berserk3.';ulQ=t+.5;u2B=t+.62;ulRoom(.4,0,.4);duck(.3,3.8);p('ub.in',{gap:.3,late:.3});return true}
  const q=Math.max(0,Math.min(1,+o.q||0));
  if(k==='beat'){if(t<u2B)return true;u2B=t+.62-.34*q;p('ub.beat'+Math.min(3,q*3.99|0),{gap:.1,late:.1,k:1+.06*q});return true}
  if(k==='rise'){cut();u2R=cue('ub.rise');return true}
  if(k==='full'){ulRoom(.4,0,.35);p('ub.full',{gap:.5,late:.2});return true}
  if(k==='pop'){cut();ulN='jx.berserk3.';ulQ=t+.15;ulRoom(.2,0,.5+.4*q);duck(.3,.9+.6*q);p('ub.pop'+(q<.4?0:q<.85?1:2),{gap:.3,late:.3});return true}
  return false}
// 66차: 「백층의 문」. wind는 시작 화면에 있는 동안 저절로, open은 title2.js가 문을 여는 순간에
let drW=null,drT=-9,drO=null;function door(k){if(k==='open'){const go=()=>{drO=cue('dr.open');if(drW){drW.stop(.5);drW=null}drT=ctx.currentTime+30;const d=SND.duck.gain,t=ctx.currentTime;d.cancelScheduledValues(t);d.setTargetAtTime(.25,t,.12);d.setTargetAtTime(1,t+2.2,.6)};if(!ctx)return false;if(ctx.state==='running')go();else{const t=performance.now();ctx.resume().then(()=>{if(performance.now()-t<350)go()}).catch(()=>{})}return true}
  if(k==='wind'){if(ctx&&ctx.state==='running'&&!set.mute&&ctx.currentTime-drT>6){drT=ctx.currentTime;drW=cue('dr.wind')}return true}
  if(k==='off'){if(drW)drW.stop(.6);drW=null;drT=-9;return true}return false}
// 69차: anvil 드워프 땅 가르기의 끝(그림의 모루가 솟는 순간에 부른다). fsCast·fsHit 대지 강타를 쓴 뒤 처음 맞는 순간에 도끼가 박힌다
function anvil(){ulRoom(.3,0,.35);p('dw.anvil',{v:1.1,gap:.3,late:.1});return true}
let fsA1=-9;function fsCast(n){if(n==='sk.barb.1')fsA1=ctx?ctx.currentTime:performance.now()/1000}function fsHit(t){if(t-fsA1<1.2){fsA1=-9;p('br.axe',{gap:.2,late:.15})}}
// 68차: 요정의 필살기 ult3(때,{n}): star 부름 · land 쿵 · blink 반짝 n(1~4) · grow 숲의 시작 · ring 한 겹이 돋음 n(1~3) · warm
let u3R=null;function ult3(k,o={}){if(k==='warm'){warm(Object.keys(S).filter(n=>n.startsWith('uf.')));return true}const t=ctx?ctx.currentTime:performance.now()/1000,own=d=>{try{imB=t+d}catch(e){}},duck=(v,d)=>{if(ctx&&SND.duck){const g=SND.duck.gain;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,.06);g.setTargetAtTime(1,t+d,.5)}};
  if(k==='star'){ulRoom(.35,0,1.1);duck(.35,1.3);if(u3R)u3R.stop(.02);u3R=cue('uf.star');return true}
  if(k==='land'){if(u3R){u3R.stop(.01);u3R=null}own(0);ulRoom(.15,0,.7);duck(.25,1.2);p('uf.land',{v:1.3,gap:.3,late:.3});return true}
  if(k==='blink'){own(0);p('uf.blink'+Math.max(0,Math.min(3,(o.n|0)-1)),{v:.9,gap:.2,late:.2});return true}
  if(k==='grow'){own(.3);ulRoom(.3,0,1.6);duck(.35,2);p('uf.grow',{gap:.3,late:.1});return true}
  if(k==='ring'){own(0);ulRoom(.25,0,.4);p('uf.ring'+Math.max(0,Math.min(2,(o.n|0)-1)),{v:1.15,gap:.1,late:.2});return true}
  return false}
// 10층은 이긴 기쁨보다 이야기의 끝이라 금관을 내지 않고 종 하나로 맺는다
// 1~10층 보스의 몸짓 소리(70차). bossOut(층, 혼석의 장면이 이어지는가) 쓰러진 때, bossIn(층) 화면에 들어온 때, bossIn(0) 몸짓이 끊긴 때. 맡은 층이면 true
let bdR=null,bdT=-9,bbR=null,bbT=-9,bbF=0;
// 깨어나는 포효가 나타나는 몸짓과 겹치면, 몸짓이 입을 벌리는 때로 미룬다
const bbA=[0,.84,.8,.84,.95,.84,.84,.84,.44,.58,.86,.94,.88],bbW=(n,o)=>{const d=ctx?bbT+bbA[bbF]-ctx.currentTime:0;return bbR&&d>.02&&n.startsWith('roar.')?{...o,at:(o.at||0)+d}:o};
function bossOut(f,soul){if(!S['sm.bd'+f])return false;bossIn(0);bdT=ctx?ctx.currentTime:0;bdR=cue('sm.bd'+f);if(!soul&&!(f>9&&f<13))p('bosskill.b',{at:1.65,late:1});return true}
function bossIn(f){if(!f){if(bbR)bbR.stop(.05);bbR=null;return true}if(!S['bb.'+f])return false;bbR=cue('bb.'+f);bbF=f;bbT=ctx?ctx.currentTime:-9;return true}
// 들판 세 몬스터의 짓(73차): split 슬라임이 갈라짐 · leap 늑대가 뜀 · bite 늑대가 묾 · spit 두꺼비가 뱉음 · drop 독이 떨어짐. 여럿이 겹치면 성기게, 멀면 작게
let faI=0;function foeDo(k,o={}){if(k==='warm'){warm(Object.keys(S).filter(n=>n.startsWith('fa.')));return true}const two=k==='leap'||k==='bite'||k==='turn',n='fa.'+k+(two?faI++%2:'');if(!S[n])return false;const t=ctx?ctx.currentTime:0;if(t&&t-(faL[k]??-9)<(k==='leap'?.16:.08))return true;faL[k]=t;p(n,{k:.95+Math.random()*.1,late:k==='split'?.08:.15,gap:.05,...o});return true}const faL={};
// 80차: plot(때,{w g 골렘·m 어미, k 읽은 것, T 알림의 초, p, d}) read 알림 · hit 닿음(어미만) · reel 비틀거림 · off 끄기 / trick(때,{f 층, p, d}) 3~5층의 꾀
let plH=null;function plot(k,o={}){if(k==='off'){if(plH)plH.stop(.06);plH=null;return true}
  const W=o.w==='m'?'m':'g';if(k==='read'){const n='mr.'+W+'.'+o.k;if(!S[n])return false;plot('off');lis.forEach(f=>f(n,{}));warm(['mr.reel.'+W].concat(W==='m'?['mr.hit.'+o.k]:[]));if(!ctx||ctx.state!=='running'||set.mute)return true;
   const D=SND.duck.gain,t0=ctx.currentTime,T=Math.max(1,Math.min(6,o.T||3)),h=plH={stop(d){h.x=1;if(h.g){h.g.gain.cancelScheduledValues(ctx.currentTime);h.g.gain.setTargetAtTime(0,ctx.currentTime,d);h.s.stop(ctx.currentTime+d*6)}}};if(!(typeof smQ!=='undefined'&&smQ>t0)){if(typeof soft!=='undefined')soft=t0+.08;D.cancelScheduledValues(t0);D.setTargetAtTime(.45,t0,.08);D.setTargetAtTime(1,t0+T,.3)}
   need(n).then(b=>{const l=ctx.currentTime-t0;if(h.x||l>T*.5)return;const s=ctx.createBufferSource(),g=ctx.createGain(),L=W==='m'?2.6:o.k==='early'?3.8:3.1,r=Math.max(.8,Math.min(1.35,L/T));s.buffer=b;s.playbackRate.value=r;s.connect(g);let x=g;if(ctx.createStereoPanner){const q=ctx.createStereoPanner();q.pan.value=Math.max(-.5,Math.min(.5,(o.p||0)*.6));g.connect(q);x=q}x.connect(gS);g.gain.value=Math.max(.5,1-(o.d||0)/1600);h.g=g;h.s=s;s.onended=()=>x.disconnect();s.start(0,l*r)}).catch(()=>{});return true}
  const n=k==='hit'?'mr.hit.'+o.k:'mr.reel.'+W;if(!S[n])return false;if(k==='reel')plot('off');(k==='reel'?keyP:p)(n,{dip:.5,p:(o.p||0)*.6,v:Math.max(.55,1-(o.d||0)/1600),k:1,late:.3,gap:.5});return true}
// 떼 속에서도 들리게: 꾀의 부름과 넘어짐, 비틀거림은 다른 효과음의 줄 밖으로 내고, 그동안 나머지를 잠깐(0.3초) 낮춘다
function keyP(n,o={}){lis.forEach(f=>f(n,o));if(!ctx||ctx.state!=='running'||set.mute)return;const t0=ctx.currentTime,T=o.dip||.3;if(t0-(last['k:'+n]??-9)<.25)return;last['k:'+n]=t0;
  need(n).then(b=>{const t=ctx.currentTime;if(t-t0>(o.late||.2))return;const s=ctx.createBufferSource(),g=ctx.createGain(),q=ctx.createStereoPanner?ctx.createStereoPanner():null;s.buffer=b;s.playbackRate.value=o.k||1;g.gain.value=(o.v??1)*set.sfx;s.connect(g);if(q){q.pan.value=Math.max(-.7,Math.min(.7,o.p||0));g.connect(q)}(q||g).connect(lgBus());s.onended=()=>(q||g).disconnect();s.start();
   const d=gS.gain;d.cancelScheduledValues(t);d.setTargetAtTime(set.sfx*.5,t,.012);d.setTargetAtTime(set.sfx,t+T,.1)}).catch(()=>{})}
function trick(k,o={}){const W=o.f==='rab'||o.f==='wolf',f=W?o.f:o.f>4?5:o.f>3?4:3;let n='tk.'+k+f;if(k==='growl')n+=Math.random()*3|0;if(!S[n])return false;
  if(k==='laugh')warm(['tk.hop'+f,'tk.trip'+f]);else if(k==='call')warm(W?SND.list.sfx.filter(x=>x.startsWith('tk.')&&x.includes(f)):['tk.reply'+f,'tk.leap'+f,'tk.bump'+f]);
  const q={p:o.p,d:o.d,k:k==='aim'||k==='run'||k==='leap'?1:.96+Math.random()*.08,gap:.25,late:/^(trip|bump|leap|aim|run)/.test(k)?.12:.3};if(/^(laugh|call|trip|bump|aim|leap)$/.test(k))keyP(n,{...q,v:Math.max(.5,1-(o.d||0)/900),dip:k==='trip'||k==='bump'?.5:.4});else p(n,q);return true}
// 78차: hardS(짓, {p, d, i 마디, v, T 물길의 초, id 물길}) / gob('mad'|'crash', {p, d, n 마리, g 등급})
const gdF={};function gdFlow(n,o){if(!ctx||ctx.state!=='running'||set.mute)return;const t0=ctx.currentTime,h=gdF[o.id]={stop(d){h.dead=1;if(h.g){h.g.gain.cancelScheduledValues(ctx.currentTime);h.g.gain.setTargetAtTime(0,ctx.currentTime,d);h.s.stop(ctx.currentTime+d*6)}delete gdF[o.id]}};
  need(n).then(b=>{const l=ctx.currentTime-t0,T=o.T||2.3;if(h.dead||l>.6)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.connect(g);let x=g;if(o.p&&ctx.createStereoPanner){const q=ctx.createStereoPanner();q.pan.value=Math.max(-.7,Math.min(.7,o.p));g.connect(q);x=q}x.connect(gS);const e=t0+T;g.gain.value=Math.max(.3,1-(o.d||0)/900);g.gain.setTargetAtTime(0,e-.18,.06);h.g=g;h.s=s;s.onended=()=>{x.disconnect();if(gdF[o.id]===h)delete gdF[o.id]};s.start(0,l);s.stop(e+.3)}).catch(()=>{})}
function hardS(k,o={}){const r=Math.random,K=.95+r()*.1,P=(n,q)=>p(n,{k:K,late:.12,gap:.07,p:o.p,d:o.d,v:o.v??1,...q});
  if(k==='off'){for(const i in gdF)gdF[i].stop(.05);return true}
  if(k==='seed'){warm(['sp.creep','sp.still']);P('sp.seed'+(r()*2|0))}else if(k==='creep')P('sp.creep',{gap:.15});else if(k==='still')P('sp.still',{gap:.3,late:.3});
  else if(k==='root'){warm([0,1,2,3,4,5].map(i=>'rt.burrow'+i).concat('rt.thrust0','rt.thrust1'));P('rt.root',{k:1,late:.3})}else if(k==='burrow')P('rt.burrow'+Math.min(5,o.i||0));else if(k==='thrust')P('rt.thrust'+(r()*2|0));
  else if(k==='flow'||k==='tide'){warm(['fl.turn','fl.calm']);if(k==='tide')warm(['fl.spout0','fl.spout1']);const n=k==='flow'?'fl.go':'fl.tide';lis.forEach(f=>f(n));gdFlow(n,o)}
  else if(k==='turn'){const h=gdF[o.id];if(h&&h.g){const t=ctx.currentTime,g=h.g.gain,v=g.value;g.setTargetAtTime(v*.25,t,.05);g.setTargetAtTime(v,t+.42,.1)}P('fl.turn',{gap:.2})}
  else if(k==='calm'){if(gdF[o.id])gdF[o.id].stop(.07);P('fl.calm',{gap:.3,late:.3})}else if(k==='spout')P('fl.spout'+(r()*2|0),{gap:.1});else return false;return true}
// 79차: h5S(짓, {p, d}) give·drop·blow·cool(끄기)·up·wing·dive·land
function h5S(k,o={}){if(k==='cool'){if(gdF.em)gdF.em.stop(.03);return true}const P=(n,q)=>p(n,{k:.96+Math.random()*.08,late:.15,gap:.06,p:o.p,d:o.d,...q});
  if(k==='give'){warm(['em.fuse','em.drop','em.blow']);if(gdF.em)gdF.em.stop(.03);P('em.give',{late:.35});lis.forEach(f=>f('em.fuse'));gdFlow('em.fuse',{id:'em',T:3.05})}
  else if(k==='drop'){if(gdF.em)gdF.em.stop(.03);P('em.drop')}else if(k==='blow')P('em.blow',{late:.3})
  else if(k==='up'){warm(['sh.wing0','sh.wing1','sh.dive','sh.land','bm.real.drake','bm.fake.drake']);P('sh.up',{k:1,late:.35})}else if(k==='wing')P('sh.wing'+(Math.random()*2|0),{gap:.2});else if(k==='dive')P('sh.dive',{k:1});else if(k==='land')P('sh.land',{k:1,late:.3});else return false;return true}
function gob(k,o={}){if(!(o.n>0))return true;const q={p:o.p,d:o.d,k:.95+Math.random()*.1};if(k==='mad'){warm(['gb.crash0','gb.crash1']);p('gb.mad'+(o.n>2?1:0),{...q,v:.75+.05*o.n,gap:.3,late:.25})}else if(k==='crash'){p('gb.crash'+(o.g>1?1:0),{...q,v:.6+.08*o.n,gap:.15,late:.15});p('tz.laugh'+(Math.random()*3|0),{...q,v:.6,at:.16,late:.3,gap:.3})}else return false;return true}
/*R82F*/// 82차: deep(단계 0·1·2 또는 null, {busy 싸우는 중}) 들판을 걷는 동안 매 순간 부른다. 단계가 .5초 넘게 머물러야 바뀐 것으로 보고, 같은 들어섬은 20초 안에 되풀이하지 않는다
const DP={n:null,w:null,wt:0,at:-9,nx:0,k:0,in:[0,-99,-99],out:-99};function deep(n,o={}){if(n==null){DP.n=DP.w=null;return true}const t=performance.now()/1000,q=Math.max(0,Math.min(2,n|0)),far=t-DP.at>1.5;DP.at=t;
  if(far||DP.n===null){DP.n=DP.w=q;DP.nx=t+6;if(q)warm(['dp.g'+q+'0','dp.g'+q+'1']);else warm(['dp.in1']);return true}
  if(q!==DP.w){DP.w=q;DP.wt=t;if(q>DP.n)warm(['dp.in'+q])}else if(q!==DP.n&&t-DP.wt>.5){const up=q>DP.n;DP.n=q;DP.nx=t+(up?5.5:5);
   if(up){if(t-DP.in[q]>20){DP.in[q]=t;p('dp.in'+q,{late:1.2,v:o.busy?.75:1});if(ctx&&ctx.state==='running'&&q===2&&!(typeof smQ!=='undefined'&&smQ>ctx.currentTime)){const D=SND.duck.gain,c=ctx.currentTime;D.cancelScheduledValues(c);D.setTargetAtTime(.3,c,.15);D.setTargetAtTime(1,c+3.2,.9)}}warm(q===2?['dp.g20','dp.g21','dp.f20','dp.f21','dp.f22']:['dp.g10','dp.g11','dp.f10','dp.f11','dp.in2'])}
   else if(!q&&t-DP.out>20){DP.out=t;p('dp.out',{late:1})}}
  if(DP.n&&t>DP.nx){const d=DP.n===2,k=DP.k++;DP.nx=t+(d?5:11)+Math.random()*(d?4:7);if(k%2&&!o.busy)p('dp.f'+DP.n+(Math.random()*(d?3:2)|0),{late:2,p:Math.random()*1.4-.7,k:.94+Math.random()*.1});else p('dp.g'+DP.n+(Math.random()*2|0),{late:2,v:o.busy?.6:1})}return true}
// 82차: awake(때,{i 몇째 0부터(셋마다 되풀이), n 모은 조각 1~3, T 닿을 때까지 초, p, d}) stir·wake·hear·aim·go·land·slam·bonk·end 싸움 / piece·open·take·ember·look 보상
// 모두 다른 효과음의 줄 밖으로 내어 떼와 스킬 속에서도 들리고, 그동안 나머지를 잠깐 낮춘다. wake의 포효는 T초 뒤(새 모습이 있으면 1.3, 없으면 .5)에 터진다
let awL={};function awake(k,o={}){if(k==='warm'){warm(SND.list.sfx.filter(x=>x.startsWith('aw.')));return true}const i=Math.max(0,o.i|0)%3,n='aw.'+(k==='piece'?'piece'+Math.max(1,Math.min(3,o.n|0)):/^(hear|go|land)$/.test(k)?k+i:k==='aim'?'aim'+(!i&&o.i>0?3:i):k);if(!S[n])return false;
  lis.forEach(f=>f(n,o));if(k==='stir'||k==='wake')warm(SND.list.sfx.filter(x=>/^aw\.(wake|hear|aim|go|land|slam|bonk|end|piece)/.test(x)));if(k==='end')warm(['aw.open','aw.take','aw.ember','aw.look']);if(!ctx||ctx.state!=='running'||set.mute)return true;const t0=ctx.currentTime;if(t0-(awL[n]??-9)<.12)return true;awL[n]=t0;
  const big=/^(wake|end|take|open)$/.test(k),dip=k==='wake'?2.9:k==='end'?.9:k==='stir'?2:k==='slam'||k==='land'?.8:k==='take'?2.4:k==='bonk'?.7:k==='piece'?1.6:k==='open'||k==='look'?.9:.35,T=k==='wake'?Math.max(.1,o.T||(window.AWB&&AWB.on?1.3:.5)):0,rt=k==='go'&&o.T?Math.max(.6,Math.min(1.9,.88/o.T)):1;
  need(n).then(b=>{const t=ctx.currentTime,l=t-t0;if(l>(big?.9:.25))return;const s=ctx.createBufferSource(),g=ctx.createGain(),q=ctx.createStereoPanner?ctx.createStereoPanner():null;s.buffer=b;s.playbackRate.value=rt;g.gain.value=Math.max(.5,1-(o.d||0)/1100)*set.sfx;s.connect(g);if(q){q.pan.value=Math.max(-.7,Math.min(.7,o.p||0));g.connect(q)}(q||g).connect(lgBus());s.onended=()=>(q||g).disconnect();
   if(k==='wake'){const x=T-l-1.3;s.start(t+Math.max(0,x),Math.max(0,-x))}else s.start(t,/^(go|aim)$/.test(k)?l*rt:0);
   const d=gS.gain;d.cancelScheduledValues(t);d.setTargetAtTime(set.sfx*(big?.35:.5),t,.015);d.setTargetAtTime(set.sfx,t+dip,.15);if((big||k==='bonk')&&!(typeof smQ!=='undefined'&&smQ>t)){const D=SND.duck.gain;D.cancelScheduledValues(t);D.setTargetAtTime(k==='wake'?.15:.4,t,.1);D.setTargetAtTime(1,t+dip,.5)}}).catch(()=>{});return true}
/*R82G*/
/*R84F*/// 84차: 끼운 늑대 혼석의 연계 lkWolf(때,{n 수, r 종족, x, y, uq 우두머리}) sit 웅크림 · rise 일어남 · leap 덮침(한 떼에 하나) · land 묾 · miss 헛디딤 · back 도는 동안 묾 · lead 우두머리의 울음
// 여러 마리가 잇달아 물어도 0.45초에 넷까지, 사이는 0.07초 넘게, 뒤로 갈수록 작게. 나머지는 소리 없이 지나간다
const lwQ={t:-9,n:0,w:{}};function lkWolf(k,o={}){const r=S['lw.leap.'+o.r]?o.r:'barb',R=n=>Math.random()*n|0,x=rkP(o),d=Math.hypot(o.x||0,o.y||0);if(k==='warm'||!lwQ.w[r]){lwQ.w[r]=1;warm(SND.list.sfx.filter(n=>n.startsWith('lw.')&&(!/^lw\.(rise|leap|bite)/.test(n)||n.includes('.'+r))));if(k==='warm')return true}
  const P=(n,q)=>p('lw.'+n,{p:x,d,late:.13,k:.95+Math.random()*.1,...q});
  if(k==='sit')P('sit'+R(2),{gap:.3,v:.7});else if(k==='rise')P('rise.'+r,{gap:.25,v:Math.min(1,.7+.08*(o.n||1))});else if(k==='leap')P('leap.'+r,{gap:.18,at:.09,v:Math.min(1,.75+.07*(o.n||1)),k:1-Math.min(.1,.02*(o.n||1))});else if(k==='lead')P('lead',{gap:1.2,late:.3,k:1});
  else if(k==='back'){const t=ctx?ctx.currentTime:0;if(t-(lwQ.b??-9)<.3)return true;lwQ.b=t;P('nip'+R(2),{v:.6})}
  else if(k==='land'||k==='miss'){const t=ctx?ctx.currentTime:performance.now()/1000;if(o.uq){r84P('lw.big',.95*Math.max(.5,1-d/900),.5,.25,x,o);lwQ.t=t;lwQ.n=2;lwQ.z=t;return true}if(t-lwQ.t>.45){lwQ.t=t;lwQ.n=0}if(lwQ.n>3||t-(lwQ.z??-9)<.07)return true;lwQ.z=t;const f=!lwQ.n,v=[1,.85,.65,.5][lwQ.n++];if(f&&k==='land'){r84P('lw.bite.'+r+R(3),.95*Math.max(.5,1-d/900),.5,.14,x,o);return true}k==='miss'?P('paw',{v:.7*v}):P('bite.'+r+R(3),{v,gap:.03})}
  else return false;return true}
// 떼와 스킬의 소리 줄 밖으로 바로 내고, 그동안 나머지를 잠깐 낮춘다
function r84P(n,g,dp,at,x,o){lis.forEach(f=>f(n,o));if(!ctx||ctx.state!=='running'||set.mute)return;const t0=ctx.currentTime;need(n).then(b=>{const t=ctx.currentTime;if(t-t0>.2)return;const s=ctx.createBufferSource(),G=ctx.createGain(),q=ctx.createStereoPanner?ctx.createStereoPanner():null;s.buffer=b;G.gain.value=g*set.sfx;s.connect(G);if(q){q.pan.value=Math.max(-.7,Math.min(.7,x));G.connect(q)}(q||G).connect(lgBus());s.onended=()=>(q||G).disconnect();s.start(t,n==='gc.hold'||n==='gc.old'?t-t0:0);
    if(dp){const D=gS.gain;D.cancelScheduledValues(t);D.setTargetAtTime(set.sfx*dp,t,.015);D.setTargetAtTime(set.sfx,t+(at||.3),.12)}}).catch(()=>{})}
// 84차: 「달려오는 금」 crack(때,{x,y}) run 한 칸 갈라짐(몇째 칸인지는 스스로 셈) · old 남은 금이 숨 쉼 · rise 솟음({old}). 예고라서 떼와 스킬의 소리 줄 밖으로 내고, 그동안 나머지를 잠깐 낮춘다
const gcQ={r:-9,i:0,u:-9,j:0};function crack84(k,o={}){if(k==='warm'){warm(SND.list.sfx.filter(n=>n.startsWith('gc.')));return true}if(!/^(run|old|rise)$/.test(k))return false;const t=ctx?ctx.currentTime:performance.now()/1000,x=rkP(o),d=Math.hypot(o.x||0,o.y||0),v=Math.max(.55,1-d/900),
  P=(n,g,dp,at)=>r84P(n,g,dp,at,x,o);
  if(k==='run'){if(t-gcQ.r>.5){gcQ.i=0;warm(SND.list.sfx.filter(n=>n.startsWith('gc.')));P('gc.hold',.85,0)}else gcQ.i=Math.min(4,gcQ.i+1);gcQ.r=t;P('gc.run'+gcQ.i,v,.55,.25)}
  else if(k==='old'){if(t-(gcQ.o??-9)<.4)return true;gcQ.o=t;P('gc.old',Math.max(.75,v),.6,.9)}
  else if(o.old){if(t-(gcQ.p??-9)<.3)return true;gcQ.p=t;P('gc.oldup',v,.5,.3)}
  else{gcQ.j=t-gcQ.u>.5?0:Math.min(4,gcQ.j+1);gcQ.u=t;P('gc.up'+gcQ.j,v*(.8+.05*gcQ.j),.5,.25)}return true}
/*R84G*/
/*R86F*/// 86차: 두꺼비와 슬라임 혼석의 연계 lkMob(때,{g 혼석 이름, r 종족, n 수, x, y, D 혀가 닿은 거리, big 안 끌려오는 큰 적, uq 우두머리})
// 함께: sit·rise·leap·land·miss·lead · 두꺼비: tongue 혀가 나감(0.1초 뒤 붙고 거리만큼 뒤에 쿵) · drag 날며 끌고 감 · 슬라임: split 갈라짐 · hop 튐
// 혀, 갈라짐, 튐, 떨어짐은 저마다 0.45초에 넷까지, 뒤로 갈수록 작게. 첫 소리만 나머지를 짧게 낮춰 떼 속에서 들리게 한다
const lmK={},lmW={};function lkMob(k,o={}){const T=/두꺼비/.test(o.g||'');if(!T&&o.g!=='슬라임')return false;const r=S['lm.tg.'+o.r]?o.r:'barb',R=n=>Math.random()*n|0,x=rkP(o),d=Math.hypot(o.x||0,o.y||0),c=T?'t':'s';
  if(k==='warm'||!lmW[c+r]){lmW[c+r]=1;warm(SND.list.sfx.filter(n=>n.startsWith('lm.')&&(!n.startsWith('lm.tg.')||T&&n==='lm.tg.'+r)).concat(T?['cn.tgs']:[]));if(k==='warm')return true}
  const P=(n,q)=>p('lm.'+n,{p:x,d,late:.13,k:.95+Math.random()*.1,...q}),t=ctx?ctx.currentTime:performance.now()/1000,
  C=(w,gap)=>{const q=lmK[w]||(lmK[w]={t:-9,z:-9,n:0});if(t-q.t>.45){q.t=t;q.n=0}if(q.n>3||t-q.z<gap)return-1;q.z=t;return q.n++},V=[1,.82,.64,.5],F=(n,a)=>r84P('lm.'+n,.95*Math.max(.5,1-d/900),.5,a,x,o);
  if(k==='sit')P(c+'sit'+R(2),{gap:.3,v:.7});else if(k==='rise')P(c+'rise',{gap:.25,v:Math.min(1,.7+.08*(o.n||1))});else if(k==='leap')P(c+'leap',{gap:.18,v:Math.min(1,.75+.07*(o.n||1))});
  else if(k==='lead')P(c+'rise',{gap:1,k:.8,v:1.2});
  else if(k==='tongue'){const i=C('g',.055);if(i<0)return true;if(i)P('tg.'+r,{v:V[i],gap:.03});else F('tg.'+r,.2);if(o.big)p('cn.tgs',{p:x,d,v:.7*V[i],at:.1,gap:.3});else if(i<3)P('yank'+R(3),{v:V[i],at:.07+Math.min(.3,(o.D||120)/620),gap:-1})}
  else if(k==='drag')p('cn.tgs',{p:x,d,gap:.25,late:.13});
  else if(k==='split'){const i=C('s',.06);if(i<0)return true;if(i)P('split'+R(2),{v:V[i],gap:.03});else F('split'+R(2),.14)}
  else if(k==='hop'){const i=C('h',.07);if(i>=0)P('hop'+R(3),{v:V[i],gap:.03})}
  else if(k==='land'||k==='miss'){if(o.uq){F('big',.25);return true}const i=C('l',.07),n=T?'plop':'splat'+R(3);if(i<0)return true;if(!i&&k==='land')F(n,.14);else P(n,{v:(k==='miss'?.6:1)*V[i],gap:.03})}
  else return false;return true}
/*R86G*/
/*R85F*/// 85차: b5haz('up'|'hit', 예고의 이름, {x, y, T 남은 초}) 5층·10층 보스의 새 공격. 제 것이 아니면 false를 돌려주어 예전 소리가 난다. 한 번에 여러 줄이 떠도 하나로 모은다
const b5N={'줄지어 덮치는 불길':'fire','뒤따라온 그림자':'step','다시 밟은 그림자':'again','닫히는 문':'gate'},b5Q={};
// 떼와 스킬의 소리 줄 밖으로 내고 그동안 나머지를 잠깐 낮춘다. len을 주면 소리의 끝이 T초 뒤에 오게 빠르기를 맞춘다
function b5Play(n,o){lis.forEach(f=>f(n,o));if(!ctx||ctx.state!=='running'||set.mute)return;const t0=ctx.currentTime;need(n).then(b=>{const t=ctx.currentTime,l=t-t0;if(l>.3)return;const s=ctx.createBufferSource(),G=ctx.createGain(),q=ctx.createStereoPanner?ctx.createStereoPanner():null,r=o.len&&o.T?Math.max(.7,Math.min(1.5,o.len/o.T)):1;s.buffer=b;s.playbackRate.value=r;G.gain.value=(o.v||1)*set.sfx;s.connect(G);if(q){q.pan.value=Math.max(-.6,Math.min(.6,o.p||0));G.connect(q)}(q||G).connect(lgBus());s.onended=()=>(q||G).disconnect();s.start(t,o.len?l*r:0);
    if(o.dip){const D=gS.gain;D.cancelScheduledValues(t);D.setTargetAtTime(set.sfx*o.dip,t,.015);D.setTargetAtTime(set.sfx,t+(o.hold||.25),.15)}}).catch(()=>{})}
function b5haz(k,nm,o={}){if(k==='warm'){warm(SND.list.sfx.filter(n=>n.startsWith('q5.')&&!n.startsWith('q5.leg')));return true}const a=b5N[nm];if(!a)return false;const t=ctx?ctx.currentTime:performance.now()/1000,key=k+a,Q=b5Q[key]||(b5Q[key]={t:-9,i:-1}),gap=t-Q.t;if(gap<(a==='gate'||a==='fire'?.35:.06))return true;
  Q.i=gap>(a==='gate'||a==='fire'?2:.9)?0:Q.i+1;Q.t=t;const i=Q.i,p=rkP(o),near=a==='fire'?1:Math.max(.55,1-Math.hypot(o.x||0,o.y||0)/900);if(!i&&k==='up')b5haz('warm');
  if(k==='up'){if(a==='fire')b5Play('q5.fire'+i%3,{len:1.25,T:o.T,dip:.55,hold:.9});else if(a==='gate'){const T=o.T||1.45,j=T<1.85?0:T<2.65?1:2;b5Play('q5.gate'+['','M','L'][j],{len:[1.45,2.25,3.05][j],T,p:Math.sign(p)*.55,dip:.55,hold:Math.max(1,T-.45)})}else b5Play('q5.'+a+i%6,{v:.95,p:p*.5,dip:.6,hold:.12})}
  else if(a==='fire')b5Play('q5.fireup'+i%3,{dip:.5,hold:.3});else if(a==='gate')b5Play('q5.slam',{p:Math.sign(p)*.5,dip:.4,hold:.45});else b5Play('q5.shade'+i%3,{v:.9*near,p,dip:.65,hold:.1});return true}
// 그 층에만 있는 전설이 나타날 때 전설 소리 앞에 그 물건의 소리를 깐다. b5leg('b5-0'…, {T 전설 소리가 터질 때까지, p})
function b5leg(u,o={}){const n={'b5-0':'q5.leg0','b5-1':'q5.leg1','b10-0':'q5.leg2','b10-1':'q5.leg3'}[u];if(!n)return false;if(o==='warm'){warm([n]);return true}lis.forEach(f=>f(n,o));if(!ctx||ctx.state!=='running'||set.mute)return true;const t0=ctx.currentTime,w=typeof smQ!=='undefined'&&smQ>t0?smQ-t0:0;if(w>7)return true;
  const T=Math.max(.15,Math.min(1.5,o.T||.3)),go=at=>need(n).then(b=>{const t=ctx.currentTime,x=Math.max(0,1-T)+Math.max(0,t-at);if(t-at>.6)return;const s=ctx.createBufferSource(),G=ctx.createGain(),q=ctx.createStereoPanner?ctx.createStereoPanner():null;s.buffer=b;G.gain.value=gS.gain.value;s.connect(G);if(q){q.pan.value=Math.max(-.6,Math.min(.6,(o.p||0)*.6));G.connect(q)}(q||G).connect(gA);s.onended=()=>(q||G).disconnect();s.start(Math.max(t,at+Math.max(0,T-1)),Math.max(0,x-Math.max(0,T-1)))}).catch(()=>{});if(w)setTimeout(()=>go(ctx.currentTime),w*1000+60);else go(t0);return true}
/*R85G*/
/*R87F*/// 87차: 「트리플 샷」의 그림자 tsh(때,{p 좌우}) wake 깨어남 3.2초 · rise 솟음 1.5초 · born 섬 · split 갈라짐 · merge 뭉침 · tired 주저앉음 · win 빼앗음 2.9초 · off 끊김 · warm
// 뿔과 둘레의 화살은 예고의 이름으로 찾아 저절로 난다(b5haz). 세 줄이 함께 떠도 하나로 모은다
let tsR=null;const tsQ={};function tsh(k,o={}){const all=()=>warm(SND.list.sfx.filter(n=>n.startsWith('ts.')&&n!=='ts.wake'));if(k==='warm'){warm(['ts.wake']);return true}
  const cut=d=>{if(tsR){tsR.stop(d);tsR=null}},duck=(v,d)=>{if(ctx&&SND.duck){const g=SND.duck.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,.08);g.setTargetAtTime(1,t+d,.5)}},F=(n,d,h)=>{r84P('ts.'+n,.95,d,h,Math.max(-.6,Math.min(.6,o.p||0)),o);return true};
  if(k==='off'){cut(.08);duck(1,0);return true}
  if(k==='wake'){cut(.05);tsR=cue('ts.wake');duck(.3,3.4);all();return true}if(k==='rise'){tsR=cue('ts.rise');duck(.35,1.6);all();return true}if(k==='win'){cut(.02);ulRoom(.35,0,2);duck(.25,2.9);tsR=cue('ts.win');return true}
  if(k==='born'){cut(.03);return F('born',.5,.4)}if(k==='split')return F('split',.45,.35);if(k==='merge')return F('merge',.45,.6);if(k==='tired')return F('tired',.5,.45);return false}
{const f=b5haz;b5haz=function(k,nm,o={}){const a=nm==='세 갈래 뿔'?0:nm==='둘레에 꽂은 화살'?1:-1;if(a<0)return f(k,nm,o);const t=ctx?ctx.currentTime:performance.now()/1000,q=k+a;if(t-(tsQ[q]??-9)<.12)return true;tsQ[q]=t;const T=o.T||.7,p=a?rkP(o):0;
  if(k==='up')a?b5Play('ts.ring',{len:.75,T,p,dip:.6,hold:T-.1}):b5Play(T<.63?'ts.aimS':'ts.aim',{len:T<.63?.55:.7,T,p,dip:.6,hold:T-.1});else a?b5Play('ts.burst',{p,dip:.5,hold:.25}):b5Play('ts.shot'+(Math.random()*2|0),{dip:.55,hold:.14});return true}}
/*R87G*/
// 잇달아 터지고 부딪힐 때 몇 번째인지. 0.4초 쉬면 처음부터
function seq(){const t=ctx?ctx.currentTime:0;seqN=t-seqT<.4?seqN+1:0;seqT=t;return seqN}
function ct(w,o={}){const n=o.n||0,t=ctx?ctx.currentTime:0;if(w==='lootLand')return true;else if(w==='loot'){if(ctx&&n>9)ltPour(n)}else if(w==='grab')p(o.m==='hold'?'ct.hold':'ct.pull',{late:.3});else if(w==='ripe')p('ct.ripe'+(n>6?2:n>3?1:0),{gap:.2,late:.2});else if(w==='mix'){if(o.k===elL)return true;elL=o.k||null;if(elL&&S['mix.'+elL]){p('mix.'+elL,{late:.2});warm(['el.'+elL])}}else if(w==='pop'){const ctP0=t-ctT<.4?1:0;if(o.k&&S['el.'+o.k]&&(o.k!==elK||ctP0===0)){elK=o.k;elL=null;p('el.'+o.k,{v:Math.min(1,.55+n*.05),late:.15})}if(ctP0&&t-ctT<.04)return true;ctP=ctP0?ctP+1:0;ctT=t;p('ct.pop'+(n>5?2:n>2?1:0),{v:Math.pow(.86,Math.min(ctP,5)),k:1+Math.min(ctP,6)*.045,gap:.04,late:.15});if(ctx&&n>2){const d=SND.duck.gain;d.cancelScheduledValues(t);d.setTargetAtTime(n>5?.4:.6,t,.015);d.setTargetAtTime(1,t+.28,.25)}}else if(w==='boom'){const n=seq();p('ct.boom',{v:n?.72:1,k:1+Math.min(n,6)*.05,gap:.07,late:.2})}else if(w==='bite'){const n=seq(),d=o.x!==undefined?Math.max(-1,Math.min(1,o.x/420)):0;p('bite.'+({poison:'psn'}[o.k]||o.k),{v:Math.max(.5,.9-n*.05),k:1+Math.min(n,9)*.035,gap:.035,late:.15,p:d})}else if(w==='lvup')p('ct.lv'+(n>13?2:n>5?1:0),{late:.2,gap:.5});else if(w==='giant')return giant(o);else if(w==='fog')p('el.fog',{late:.4});else if(w==='fuse')p('ct.fuse',{gap:.12,late:.2});else return false;return true}
let smW=false;function scene(floor,town,boss,race,bossRoom,nt){if(op)return;if(!boss)smW=false;else if(ctx&&!smW){smW=true;soulDrop('warm',{id:['','golem','crys','root','tide','dragon','sand','storm','dull','abyss','doom'][floor]})}const n=nt?(nt>1?'night2':'night'):boss?(floor===5?'boss5':floor===10?'boss10':floor===15?'boss15':'boss'):LD.on?'land':town?'town':floor===12&&f12W?'f12b':floor===14&&f14W?'f14b':floor===15&&f15W?'f15b':'f'+Math.min(15,floor);/* 전에는 'f'+(floor>10?7:floor) */if(nt!=null)nwWarm();if(n!==want)music(n);if(floor===12&&ctx&&lastKey!==floor+race+(bossRoom?1:0)){f12('warm');fetch(SND.base+(f12W?'f12':'f12b')+'.mp3').catch(()=>{})}const k=floor+race+(bossRoom?1:0);if(ctx&&k!==lastKey&&floor>12&&floor<16)[f13,f14,f15][floor-13]('warm');if(ctx&&k!==lastKey){lastKey=k;warm([0,1,2].flatMap(h=>['sw.'+race+'.'+h,'sk.'+race+'.'+h]).concat(vnames(race),'h.'+race+'.0','h.'+race+'.1','h.'+race+'.2','h.'+race+'.fin','h.crit','h.heavy','h.multi.0','h.multi.1','h.multi.2','kill.big','k.pop0','k.pop1','k.pop2','k.pop3','k.three','k.six','d.flinch0','d.flinch1','d.flinch2','d.push0','d.push1','d.push2','d.fly','d.land.'+race,'d.up','d.stun','d.free','d.break','r.c.rage0','r.c.rage1','r.c.call0','r.c.call1','r.c.trick0','r.c.trick1','b.r0','b.r1','b.r2','b.go','b.out','m.small','m.mid','m.big',bossRoom?['roar.'+BID[floor],...(S['sm.bd'+floor]?['bb.'+floor,'sm.bd'+floor,'bosskill.b']:[]),...(floor===11?['roar.shepherd2','sh.bell']:floor>11&&BID[floor]?['roar.'+BID[floor]+'2']:[]),'beamup','beam','wave','breath','charge','leap','boomL','bosskill','summon','pool','pull']:[]))}}
const SWH={barb:'hit',gunner:'hit.arrow',elf:'hit.arrow',fairy:'hit.dust',dwarf:'hit.blunt',wolf:'hit.claw'};
// 혼석 id를 성질로
const EL={regen:'holy',gold:'blade',hp:'web',speed:'wind',burn:'fire',poison:'poison',roll:'web',crit:'blade',atk:'war',slow:'ice',leech:'blood',cool:'dark',boom:'fire',guard:'stone',golem:'stone',crys:'crystal',root:'web',tide:'water',dragon:'fire',sand:'sand',storm:'thunder',dull:'dark',abyss:'dark',doom:'fire'};
const SND=window.SND={has:n=>!!S[n],hardS,h5S,gob,treeStep,foeDo,bossOut,bossIn,ult3,anvil,door,ult2,leap,win,fss,star,calam,linkMob,dmMus,dmWarm:n=>{if(!n&&ctx)for(const m of['dooma','doomb'])fetch(SND.base+m+'.mp3').catch(()=>{});warm(n?[n]:SND.list.sfx.filter(x=>/^dm\.(?!far|arm)/.test(x)))},tease,mind,tsh,b5haz,b5leg,lkMob,lkWolf,crack:crack84,deep,awake,plot,trick,ult,mount,reach:reachS,pond,camp,fdGate,toad,field,mate,spill,calgate,fx3,legend,legDrop,bossChest,grade,link,far,farOut,farIn,runStep,places,placesSeen,placeKind,placeGround,refine,stoneGet,soulDrop,ss,ssLook,job2,gunjob,gun,s10,p,hit,f12,f13,f14,f15,hunt,drops,mid,rob,robWarm,stride,land,landNow:()=>({on:LD.on,w:LD.w,c:LD.c,g:Object.fromEntries(Object.entries({...LD.tr,...Object.fromEntries(Object.entries(LD.bd).map(([k,q])=>['bed.'+k,q]))}).map(([k,q])=>[k,q.g?+q.g.gain.value.toFixed(2):-1]))}),ct,ctWarm,slay,slayWarm,slayOn:false,soul,soulWarm,ally,allyWarm,react,reactWarm,job,jobWarm,rank,rankWarm,big,bigWarm,vow,vowWarm,nwWarm,nwUrge,music,talk,hush,scene,opening,unlock,warm,need,set,keep:2,loading:null,SWH,EL,BID,WHO,
  get list(){return{sfx:Object.keys(S),music:Object.keys(LEN)}},LEN,base:'bgm/',get now(){return cur},on(f){lis.push(f)},
  ok:!!(AC&&OC),_:{cache,I,studio,run,hz,midi,hash,seed,knock,MR,OC},voice(v){if(!v||v===VST)return VST;VST=v;for(const n in cache)if(/^v\./.test(n)){delete cache[n];delete busy[n]}return v},vnames,style(v){if(!v||v===STY)return STY;STY=v;for(const n in cache)if(/^(h|kill|k|el|bite|gi|dm\.(slam|crack|kneel|sweepgo|wave|roar|win|arm|rockhit\d)|jx\.(berserk[23]\.[ce]|\w+\.(e\d?|h\d|s\d|u)|grove2\.c|bulwark2\.c|feral2\.c)|gn\.(six|shot\d+|close)|s10\.(tossed|claw\d|vinepop|peck|piercego|blinkpop|linkpop|stormpop|buck|pouchpop|ram|yank|pull|break|kegpop|pothit|potboom|magset|magend|toypop)|f13\.(snap|stuck|skip\d|eel|curl|roll\d|bump\d|claw|burst)|f14\.(pop|stab|strike\d|again\d|step\d)|f15\.(knock\d|four|shut|clank\d|yank|march\d|gape|fist\d|last|frame|mark\d|mfour)|f12\.(cut\d|dive|fall|card\d|tear\d|snip)|hs\.(near|me|wood\d?|stuck|splash\w)|gs\.(stick|fall|break|slam)\d|gs\.burst|ct\.(p|b|h|lv))\b|^ct\.(pop|pull|boom|hold)/.test(n))delete cache[n];return v},change(k,v){set[k]=v;apply();try{localStorage.setItem(KEY,JSON.stringify(set))}catch(e){}},drawS};
// 브라우저는 손이 닿기 전에는 소리를 막는다. 첫 터치에서 켜고, 화면을 떠나면 멈춘다
for(const e of['pointerdown','pointerup','touchend','keydown'])addEventListener(e,()=>{if(SND.auto!==false||ctx)unlock()},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else ctx.resume().catch(()=>{})});
})();
