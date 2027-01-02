// 칠하는 방식(디자인팀). hero3d.js 뒤에 읽는다. LOOK.on = 0 지금 것, 1~5 다섯 느낌
// 1 부드러운 햇빛  2 어둠과 횃불  3 붓질과 빛줄기  4 차가운 밤과 새는 빛  5 큰 그림자
window.LOOK=(()=>{'use strict';const H3=window.H3,L={on:window.LOOK0||0};if(!H3||!H3.ok||!H3._||!window.LOOKTEX)return L;
const{R,scene,cam,cv,fit,look,lines,bodyMat,charMat,U}=H3._,TH=THREE,C=c=>{const q=new TH.Color(c);return new TH.Vector3(Math.pow(q.r,2.2),Math.pow(q.g,2.2),Math.pow(q.b,2.2))};
// sun 해(또는 달)의 빛, sky·gnd 둘레 빛, rim 가장자리 빛, lamp 내 둘레의 빛[빛깔, 세기, 넓이], soft 그늘의 부드러움, hard 면을 끊는 정도, br 붓 결, gr 잔 결, sp 번들거림, ln 테두리[굵기, 어둡기],
// sat 몸의 진하기, gsat 땅의 진하기, gmul 땅의 밝기, gt 땅에 섞는 빛깔, cont 명암차, sh·hi 그늘과 밝은 곳의 빛깔, dir 해의 방향
const P={
1:{sun:['#ffe6bc',1.75],sky:['#9cc0ec',.5],gnd:['#5a6a40',.3],rim:['#fff2cf',.75],lamp:['#ffdca0',.15,7],soft:.55,hard:0,br:.25,gr:.3,sp:.22,ln:[.010,.30],sat:1.0,gsat:.80,gmul:.52,gt:['#5f7a3c',.35],cont:1.12,sh:'#eef2ff',hi:'#fffaf0',dir:[-4,7,3.4],grass:1.0,expo:.92},
2:{sun:['#9ab0dc',.85],sky:['#5a6c90',.30],gnd:['#3a2e26',.16],rim:['#9fc0ff',1.25],lamp:['#ffb266',3.6,8.2],soft:.3,hard:0,br:.3,gr:.8,sp:.8,ln:[.006,.10],sat:.74,gsat:.45,gmul:.50,gt:['#5a5638',.45],cont:1.16,sh:'#dfe8ff',hi:'#fff2e0',dir:[-5,5,-3],grass:.85,expo:1.12},
3:{sun:['#ffc074',2.2],sky:['#6c88c0',.42],gnd:['#54603a',.26],rim:['#ffe0a0',1.5],lamp:['#ffd090',.3,7],soft:.4,hard:.35,br:1,gr:.3,sp:.15,ln:[.007,.18],sat:.9,gsat:.62,gmul:.50,gt:['#4c6a3a',.5],cont:1.16,sh:'#dde6ff',hi:'#fff4dc',dir:[-6,4.2,-2.2],grass:1.1,expo:1.18},
4:{sun:['#a8c8ff',1.15],sky:['#4a6698',.42],gnd:['#2c3c50',.24],rim:['#bfe0ff',1.7],lamp:['#9fd0ff',1.0,7.5],soft:.35,hard:0,br:.15,gr:.5,sp:1.15,ln:[.006,.08],sat:.95,gsat:.40,gmul:.56,gt:['#3c5668',.5],cont:1.2,sh:'#d4e2ff',hi:'#f4f8ff',dir:[5,6,-3],grass:.8,expo:1.05},
5:{sun:['#ffd6a0',2.2],sky:['#46508c',.26],gnd:['#3a2448',.2],rim:['#ffb070',1.2],lamp:['#ffc080',.5,7],soft:.10,hard:1,br:.45,gr:0,sp:.1,ln:[.022,.05],sat:1.06,gsat:.55,gmul:.42,gt:['#2f6a5c',.6],cont:1.28,sh:'#cfc8ff',hi:'#fff6e0',dir:[-5,5.5,3],grass:1,expo:.98}};
const mk=(b,o)=>Object.assign({},P[b],b===2||b===4?{dir:[-5,6,2.2]}:{},o),DIR1=[-4,7,3.4],E_={
field:mk(1,{gr:.3,gmul:.45,gsat:.68,grass:.88}),
dusk:mk(3,{hard:.15,expo:1.1}),
town:mk(2,{sun:['#8fa4dc',.85],sky:['#5a68a0',.42],gnd:['#4a3a34',.22],lamp:['#ffb870',1.5,8.5],rim:['#ffd0a0',.9],sat:.95,gsat:.75,gt:['#5c6044',.3],expo:1.2,cb:1.9,air:2,dir:DIR1}),
wood:mk(1,{sun:['#ffe2a8',1.35],sky:['#7aa890',.50],gnd:['#40502e',.28],lamp:['#ffe0a8',.35,7],gt:['#48642e',.4],expo:.95,cb:1.5,air:3}),
gloom:mk(2,{sun:['#b6c8b0',.95],sky:['#5c7c70',.48],gnd:['#34402c',.22],lamp:['#ffc888',1.6,8.5],rim:['#c4f0d0',1.1],sat:.92,gsat:.65,gt:['#3e5638',.45],expo:1.15,cb:1.9,air:6}),
cave:mk(2,{sun:['#b4bce0',.95],sky:['#6a6c94',.45],gnd:['#3a3038',.24],lamp:['#ffb468',2.6,9],rim:['#b4c6ff',1.2],sat:.95,gsat:.5,gt:['#565260',.45],expo:1.18,cb:2.0,air:2}),
snow:mk(4,{sun:['#ffeedd',1.45],sky:['#86a8dc',.62],gnd:['#8090a8',.3],lamp:['#ffdcb0',.5,7.5],rim:['#ffffff',.9],sat:1,gsat:.55,gt:['#c4d4e6',.35],expo:.98,cb:1.45,air:7,dir:[-5,5,2.6]}),
fire:mk(2,{sun:['#ffdcc4',1.0],sky:['#6c6478',.46],gnd:['#5a2c1c',.34],lamp:['#ffa860',1.7,8.5],rim:['#ff9a58',1.3],sat:.98,gsat:.16,gt:['#4c484c',.75],expo:1.15,cb:1.8,air:8}),
sand:mk(3,{sun:['#ffdca0',2.0],sky:['#90a8d0',.45],gnd:['#9a7848',.34],lamp:['#ffe0b0',.25,7],hard:.1,br:.5,sat:1,gsat:.65,gt:['#c8a468',.35],expo:.98,cb:1.4,air:3,dir:[-5,5.4,2.4]}),
sea:mk(4,{sun:['#cfeeea',1.15],sky:['#4c90a4',.45],gnd:['#2c5860',.3],lamp:['#ffe2b0',.9,8],rim:['#c0fff4',1.2],sat:.98,gsat:.48,gt:['#4a6268',.5],expo:1.08,cb:1.65,air:9}),
ruin:mk(2,{sun:['#c4c8de',1.0],sky:['#686c8c',.4],gnd:['#3c3644',.24],lamp:['#ffbc78',2.0,8.8],rim:['#c0ccff',1.2],sat:.94,gsat:.5,gt:['#5c5a62',.45],expo:1.17,cb:1.9,air:2}),
void:mk(4,{sun:['#d0baff',1.1],sky:['#5c48a0',.5],gnd:['#40246a',.34],lamp:['#ffc8a0',1.0,8],rim:['#d8b0ff',1.5],sat:1,gsat:.45,gt:['#48406a',.5],expo:1.12,cb:1.75,air:10}),
// 다섯 느낌을 층의 이야기에 맞춰 나눈 것: 1 맑은 들판, 2 어둠과 횃불, 3 해 질 녘 붓질, 4 차가운 달밤, 5 큰 그림자
crystal:mk(4,{sun:['#b4ccff',1.25],sky:['#5460b4',.5],gnd:['#34306a',.32],lamp:['#b8d8ff',1.3,8.5],rim:['#a8f0ff',1.7],sat:1.08,gsat:.22,gt:['#4a4e70',.78],expo:1.12,cb:1.85,air:11}),
spore:mk(5,{sun:['#dcecb4',1.8],sky:['#3a7488',.48],gnd:['#402458',.34],lamp:['#ffd890',.7,8],rim:['#a8ffc0',1.2],gsat:.42,gt:['#2c7468',.7],expo:1.0,cb:1.55,air:12}),
sky:mk(1,{sun:['#fff0d0',1.85],sky:['#8cbcf4',.62],gnd:['#90a8c0',.34],rim:['#ffffff',.9],gsat:.6,gt:['#cfdcec',.35],expo:.9,cb:1.4,air:13}),
abyss:mk(5,{sun:['#e8d0ff',1.9],sky:['#4a48b0',.46],gnd:['#3c1068',.36],lamp:['#ffb890',.9,8],rim:['#ff90e0',1.3],gsat:.12,gt:['#3e3c72',.86],expo:1.02,cb:1.85,air:10}),
doom5:mk(5,{sun:['#ffd6b8',1.9],sky:['#54487c',.44],gnd:['#50101c',.34],lamp:['#ffa870',1.1,8.5],rim:['#ff7868',1.3],gsat:.1,gt:['#4a4450',.85],expo:.98,cb:1.6,air:8}),
dusk11:mk(3,{sun:['#ffdcb8',1.6],sky:['#8c98cc',.5],gnd:['#6c5c78',.28],hard:.2,gsat:.72,gt:['#808080',0],expo:.98,cb:1.5,air:3,dir:[-5,5.4,2.4]}),
ink12:mk(5,{sun:['#f2ece8',1.35],sky:['#7c88b0',.5],gnd:['#4c4860',.28],rim:['#ffffff',.7],lamp:['#ffdca0',.5,7.5],ln:[.024,.03],gsat:.9,gt:['#808080',0],expo:.8,cb:1.45,air:14}),
moon13:mk(4,{sun:['#dce2f4',1.45],sky:['#6c78b0',.52],gnd:['#3a3670',.3],lamp:['#ffd8a8',1.5,8.5],rim:['#cfe4ff',1.5],sat:1.02,gsat:.66,gt:['#808080',0],cont:1.18,expo:1.08,cb:1.75,air:4,dir:[5,6,2.4]}),
fair14:mk(3,{sun:['#ffdfae',1.7],sky:['#a0a8e0',.5],gnd:['#8a6c88',.28],lamp:['#ffe0b0',.5,7.5],rim:['#fff0d0',1.0],hard:.12,br:.4,sat:1,gsat:.88,gt:['#808080',0],expo:1.0,cb:1.45,air:3,dir:[-5,5.2,2.6]}),
ash15:mk(2,{sun:['#ccd2e2',1.1],sky:['#6c7290',.42],gnd:['#46404a',.24],lamp:['#ffb468',2.3,8.8],rim:['#d4dcff',1.2],sat:1,gsat:.9,gt:['#808080',0],expo:1.14,cb:1.85,air:2}),
keep:mk(1,{sun:['#fff0d8',1.3],sky:['#a0b0d0',.5],lamp:['#ffdca0',.5,7.5],gsat:1,gt:['#808080',0],expo:.95,cb:1.5,air:1}),
doom:mk(2,{sun:['#ffb8a8',1.0],sky:['#74507c',.46],gnd:['#50242a',.3],lamp:['#ffb478',1.8,8.5],rim:['#ff9080',1.3],sat:.98,gsat:.34,gt:['#4c3a40',.55],expo:1.15,cb:1.85,air:8})};
// 재질: [바탕 재질, 길 재질, 밝기, 더하기]. 재질 이름은 KN
const KN={grass:[1,0,0,0],dirt:[0,1,0,0],rock:[0,0,1,0],cob:[0,0,0,1],slab:0,snow:0,sand:0},TN={grass:'#5f7a3c',dirt:'#7a6248',rock:'#68646c',cob:'#77747c',slab:'#74707c',snow:'#dce6f0',sand:'#c8a468',moss:'#4c6038',ash:'#5c4c48',ice:'#a8c8dc'};
const ZE={12:['town','grass','cob',.095],13:['field','grass','dirt',.115],14:['field','grass','dirt',.11],8:['wood','grass','dirt',.095],4:['wood','grass','dirt',.095],5:['wood','dirt','dirt',.10],1:['gloom','grass','dirt',.075],9:['gloom','grass','dirt',.07],2:['ruin','slab','dirt',.09],6:['ruin','dirt','dirt',.08],15:['ruin','grass','dirt',.07],0:['snow','snow','snow',.27],17:['snow','snow','snow',.3],7:['fire','rock','dirt',.06],10:['cave','rock','dirt',.085],11:['cave','rock','dirt',.085],3:['ruin','slab','slab',.085],16:['cave','rock','dirt',.08],18:['cave','slab','dirt',.085]},
 FE={2:['crystal','rock','dirt',.075],3:['spore','grass','dirt',.085],4:['sea','rock','slab',.065],5:['fire','rock','dirt',.06],6:['sand','sand','sand',.17],7:['sky','snow','snow',.25],8:['ruin','slab','cob',.09],9:['abyss','rock','slab',.065],10:['doom5','slab','slab',.045]},BOSS={3:1,102:1,208:1,306:1,402:1,500:1,602:1,705:0,806:1,902:1};
// 보스방 바닥의 밝기 BDIM(층마다, 1이면 그 층의 다른 구역과 같다)와 가장자리 빛 BRIM
const BRIM={3:2.2,10:2.8},BDIM={1:.5,2:.28,3:.42,4:.6,5:.48,6:.6,7:.45,9:.38,10:.38};
L.env=z=>{const f=z.floor||1;let e=ZE[z.i]||FE[f]||['ruin','dirt','dirt',.1,1];e=e.slice();if(f>10){e[0]=f===11?'dusk11':f===12?'ink12':f===13?'moon13':f===14?'fair14':f===15?'ash15':'keep';e[4]=1;e[6]=f===11?.50:f===12?.64:f===14?.66:f===15?.60:1}else if(BOSS[z.i]){e[1]=e[2]='slab';e[3]*=BDIM[f]||(f===6||f===7?.75:1);e[4]=.55;e[5]=1}return e};
const img=s=>{const t=new TH.Texture(),i=new Image();t.wrapS=t.wrapT=TH.RepeatWrapping;t.minFilter=TH.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;i.onload=()=>{t.image=i;t.needsUpdate=true};i.src=s;t.image=i;return t};
const V3=()=>new TH.Vector3(),FL=4,u={ta:{value:img(LOOKTEX.a)},tb:{value:img(LOOKTEX.b)},tc:{value:img(LOOKTEX.c)},gc:{value:null},gf:{value:null},hA:{value:new TH.Vector4(1,0,0,0)},hB:{value:new TH.Vector4(0,1,0,0)},hS:{value:new TH.Vector4(0,0,0,0)},q4:{value:new TH.Vector4(0,1,0,0)},q5:{value:new TH.Vector4(1,0,0,0)},tA:{value:V3()},tB:{value:V3()},cb:{value:new TH.Vector2(1.25,.012)},kS:{value:V3()},kD:{value:V3()},kA:{value:V3()},kG:{value:V3()},kR:{value:V3()},kL:{value:V3()},lp:{value:new TH.Vector4(0,2,0,8)},q1:{value:new TH.Vector4()},q2:{value:new TH.Vector4()},q3:{value:new TH.Vector4()},sh:{value:V3()},hi:{value:V3()},gt:{value:new TH.Vector4()},fp:{value:[...Array(FL)].map(()=>new TH.Vector4(0,-99,0,1))},fc:{value:[...Array(FL)].map(V3)},uT:{value:0},uLo:{value:0},sM:{value:new TH.Matrix4()},sD:{value:null},sK:{value:null},sZ:{value:new TH.Vector2(1,1)},sO:{value:new TH.Vector2(0,0)},sR:{value:.00042},uCut:H3._.CUT.uCut,gm:{value:null},gs:{value:new TH.Vector4(1,1,0,0)},ga:{value:1},ln:{value:new TH.Vector2()}};L.u=u;
const own=()=>{const a=TH.UniformsUtils.clone(TH.UniformsLib.lights);a.receiveShadow={value:true};return a};
// 모두가 함께 쓰는 빛: n 면의 방향, a 바탕색(선형), ao 그늘진 틈, gl 번들거림
const LIGHT=`uniform sampler2D sD,sK;uniform float uLo;uniform mat4 sM;uniform vec2 sZ,sO;uniform sampler2D ta,tb;uniform vec3 kS,kD,kA,kG,kR,kL,sh,hi;uniform vec4 lp,q1,q2,q3,gt;uniform vec4 fp[${FL}];uniform vec3 fc[${FL}];uniform float uT;uniform vec2 cb;
float dep(vec2 p){return dot(texture2D(sD,p),vec4(255./256./(256.*256.*256.),255./256./(256.*256.),255./256./256.,255./256.));}
float stG(vec3 w){vec2 p=(w.xz-kD.xz/kD.y*w.y-sO)*sZ;p.y=1.-p.y;return p.x<0.||p.y<0.||p.x>1.||p.y>1.?1.:texture2D(sK,p).r;}
float st1(vec3 w,vec3 n){vec3 q=(sM*vec4(w+n*.07,1.)).xyz;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;return step(q.z-.0012,dep(q.xy));}
vec3 lit(vec3 a,vec3 n,vec3 w,float ao,float gl,float s,float bn,float rm){vec3 v=normalize(cameraPosition-w);v=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
 float d=dot(n,kD)+(bn-.5)*.5*q1.z;float sm=smoothstep(-q1.x,.35+q1.x,d);sm=mix(sm,smoothstep(.16,.22,d)*.72+smoothstep(.62,.68,d)*.28,q1.y);float k=sm*s;
 vec3 o=a*(kS*k+mix(kG,kA,n.y*.5+.5)*ao);
 vec3 h=normalize(kD+v);o+=kS*pow(max(dot(n,h),0.),mix(14.,46.,gl))*gl*q2.x*k*.55;
 vec3 t=lp.xyz-w;float r=length(t);float f=pow(clamp(1.-r/lp.w,0.,1.),1.7);vec3 tn=t/r;float ld=clamp(dot(n,tn)*.75+.25,0.,1.);o+=a*kL*f*ld*mix(1.,ao,.5)*(.42+.58*s);if(uLo<.5&&f>0.){h=normalize(tn+v);o+=kL*f*pow(max(dot(n,h),0.),24.)*gl*q2.x*.5;}
 for(int i=0;i<${FL};i++){vec3 e=fp[i].xyz-w;float z=length(e),y=pow(clamp(1.-z/fp[i].w,0.,1.),1.8);e/=z;o+=fc[i]*y*(a*1.1*clamp(dot(n,e)*.7+.3,0.,1.)+gl*q2.x*.25*pow(max(dot(n,normalize(e+v)),0.),18.));}
 if(rm>.5||uLo<.5){float fr=pow(1.-clamp(dot(n,v),0.,1.),2.6);vec3 rd=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*.55+vec3(0.,.8,0.)-v*.25);o+=kR*fr*smoothstep(.0,.6,dot(n,rd))*rm*(.35+a*1.6);}
 return o;}
vec3 fin(vec3 o){o*=q3.z;o=(o*(2.51*o+.03))/(o*(2.43*o+.59)+.14);o=pow(clamp(o,0.,1.),vec3(.4545));o=mix(vec3(.42),o,q3.y);float l=dot(o,vec3(.3,.59,.11));o*=mix(sh,hi,smoothstep(.12,.7,l));return clamp(o,0.,1.);}
`;
const VS=`varying vec3 vC,vO,vN,vW,vM;
#include <common>
#include <shadowmap_pars_vertex>
void main(){vC=color;vO=position;vM=normal;mat4 mm=modelMatrix;
#ifdef USE_INSTANCING
mm=modelMatrix*instanceMatrix;vO=position*.6+instanceMatrix[3].xyz;
#endif
vec3 transformedNormal=mat3(viewMatrix)*(mat3(mm)*normal);vN=normalize(mat3(mm)*normal);vec4 worldPosition=mm*vec4(position,1.);vW=worldPosition.xyz;gl_Position=projectionMatrix*viewMatrix*worldPosition;
#include <shadowmap_vertex>
}`,FSH=`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
`;
const body=(ch,fl)=>new TH.ShaderMaterial({lights:true,vertexColors:true,uniforms:Object.assign(own(),u),vertexShader:VS,fragmentShader:FSH+LIGHT+`varying vec3 vC,vO,vN,vW,vM;uniform vec4 uCut;
vec3 tri(sampler2D t,vec3 p,vec3 n){vec3 b=abs(n);return texture2D(t,b.y>=max(b.x,b.z)?p.xz:b.x>b.z?p.zy:p.xy).rgb;}
void main(){`+(ch?'':`if(uCut.w>0.&&gl_FragCoord.z<uCut.z){vec2 q=(gl_FragCoord.xy-uCut.xy)/uCut.w;float a=smoothstep(1.,.62,length(q*vec2(1.3,.85)))*1.05;vec2 b=mod(floor(gl_FragCoord.xy),4.);if(mod(b.x*5.+b.y*7.+b.x*b.y*3.,16.)/16.<a)discard;}`)+`
 vec3 c=vC;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),st=(mx-mn)/max(mx,.01);float skin=smoothstep(.62,.8,mx)*smoothstep(.02,.1,c.r-c.g)*smoothstep(.6,.3,st);
 vec3 a=pow(c,vec3(2.2));float l=dot(a,vec3(.3,.59,.11));a=max(mix(vec3(l),a,q2.y),0.);
 vec3 t1=tri(tb,vO*.42,vM),t2=uLo>.5?vec3(.5+(t1.b-.5)*.8,.5+(t1.r-.5)*.8,t1.g):tri(tb,vO*1.15+.37,vM);float k=1.-skin*.85;
 a*=mix(1.,.55+.9*t1.r,q1.z*.62*k)*mix(1.,.5+t2.b,q1.w*.55*k)*mix(1.,.72+.56*t2.g,q1.w*.5*k);
 float leaf=`+(ch?'0.':'smoothstep(.02,.12,c.g-c.r)*smoothstep(.02,.12,c.g-c.b)+smoothstep(.35,.5,c.r-c.b)*smoothstep(.5,.7,c.r)*step(.3,c.g)*.9')+`;leaf=min(leaf,1.);vec3 lf=leaf>.01?tri(ta,vO*.62,vM):vec3(.5);a*=mix(1.,mix(.22,1.5,lf.r)*.8,leaf);
 vec3 n=normalize(gl_FrontFacing?vN:-vN);if(leaf>.3){float ed=abs(dot(n,normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]))));if(ed<.62*lf.r*leaf)discard;n=normalize(n+(vec3(lf.r,lf.r,1.-lf.r)-.5)*.9);}n=normalize(n+(t1-.5)*q1.z*.55*k+(t2-.5)*q1.w*.5*k);
 float hg=smoothstep(0.,`+(ch?'1.1':'.9')+`,vW.y);float ao=mix(.42,1.,hg)*mix(.72,1.,clamp(n.y*.5+.6,0.,1.));float metal=smoothstep(.25,.08,st)*smoothstep(.3,.7,mx);
 float s=`+(ch?'getShadowMask()*':'')+`st1(vW,normalize(gl_FrontFacing?vN:-vN));`+(ch?'a=a*cb.x*(1.+.45*skin)+cb.y+vec3(.035,.018,.012)*skin;':'')+`vec3 o=lit(a,n,vW,ao,mix(.25,1.,metal)*(1.-skin*.7),s,t1.r,`+(ch?'1.':'.3')+`);`+(ch?'o+=a*vec3(1.,.95,.9)*(.20+.22*skin)*smoothstep(.1,.95,dot(n,normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]))))*mix(.6,1.,hg);{float e2=1.-max(0.,dot(n,normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]))));o+=(vec3(.5)+normalize(kR+.001)*.8)*pow(e2,2.4)*.42*(.35+.65*smoothstep(-.3,.6,n.y));}':'')+`vec3 z=fin(o);`+(fl?'z=mix(z,vec3(.96,.9,1.),.38+.4*pow(1.-abs(dot(n,normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])))),1.5));':'')+`gl_FragColor=vec4(z,1.);}`});
const M={fl:body(1,1),ch:body(1),pr:body(0)};M.pr.extensions={derivatives:true};/*FRONTFIRST*/L.anSet=on=>{const q=L.an1;if(!q)return;q.v=q.v||[q[2].value,q[3].value];q[2].value=on?q.v[0]:q[0].value;q[3].value=on?q.v[1]:q[1].value};if((window.LOOKAN||1)<4&&window.matchMedia&&matchMedia('(pointer:coarse)').matches){const one=s=>{const v={value:img(s)};v.value.anisotropy=1;return v},A=one(LOOKTEX.a),B=one(LOOKTEX.b);for(const k in M){M[k].uniforms.ta=A;M[k].uniforms.tb=B}L.an1=[u.ta,u.tb,A,B]}
// 땅: 지금 땅 그림에서 큰 빛깔과 길의 자리만 가져오고, 결은 구역의 재질로 새로 입힌다
// hA·hB 바탕과 길의 재질[풀, 흙, 바위, 자갈길], hS[판돌(바탕), 판돌(길), 눈, 모래], q4[원래 그림을 남기는 정도, 밝기 맞춤, 물, 스스로 빛나는 금], q5[길을 나누는 정도, 둥근 무늬에만 원래 그림, 재질 크기, 번들거림]
M.gr=new TH.ShaderMaterial({lights:true,uniforms:Object.assign(own(),u),vertexShader:`varying vec2 vU;varying vec3 vW;
#include <common>
#include <shadowmap_pars_vertex>
void main(){vU=uv;vec3 transformedNormal=normalMatrix*normal;vec4 worldPosition=modelMatrix*vec4(position,1.);vW=worldPosition.xyz;gl_Position=projectionMatrix*viewMatrix*worldPosition;
#include <shadowmap_vertex>
}`,fragmentShader:FSH+LIGHT+`varying vec2 vU;varying vec3 vW;uniform sampler2D gm,gc,gf,tc;uniform vec4 hA,hB,hS,q4,q5,gs;uniform vec3 tA,tB;
float ht(vec2 p,vec4 k,float sl){float o=0.;if(k.x>0.){vec2 g=p*.20;o+=k.x*mix(texture2D(ta,g).r,texture2D(ta,g*.53+.31).r,.4);}if(k.y>0.)o+=k.y*texture2D(ta,p*.17).g;if(k.z>0.)o+=k.z*mix(texture2D(tc,p*.075).r,texture2D(ta,p*.17).g,.25);if(k.w>0.)o+=k.w*texture2D(tc,p*.088).g;
 if(sl>0.)o+=sl*texture2D(tc,p*.058).b;if(hS.z>0.)o+=hS.z*(texture2D(tb,p*.045).b*.75+texture2D(ta,p*.12).g*.25);if(hS.w>0.){float q=texture2D(tb,p*.03).b;o+=hS.w*(.5+.32*sin(dot(p,vec2(1.9,3.1))+q*9.)*smoothstep(.25,.7,texture2D(tb,p*.021+.3).b)+.25*(texture2D(ta,p*.17).g-.5));}return o;}
void main(){vec2 p=vW.xz,uo=vU*gs.z-gs.w,vQ=gs.w>0.?clamp(1.-abs(1.-mod(uo,2.)),.002,.998):uo;vec2 od=max(abs(uo-.5)-.5,0.);float out_=length(od*vec2(1./gs.x,1./gs.y));vec4 full=texture2D(gf,vQ);if(full.a<.35)discard;vec3 big=texture2D(ta,p*.021).rgb,N0=texture2D(tb,p*.06).rgb;vec2 wb=(vec2(N0.b,texture2D(tb,p*.06+.5).b)-.5);
 vec3 m=texture2D(gm,vQ+wb*.014).rgb;vec4 cl=texture2D(gc,vQ+wb*.009);float water=cl.g*q4.z;
 float hL=ht(p,hA,hS.x),hP=ht(p,hB,hS.y);float w=clamp(cl.r*1.6-.3+(hP-hL)*.55+(N0.b-.5)*.3,0.,1.);w=smoothstep(.28,.72,w)*q5.x;
 vec2 e=vec2(.05,0.);float h0=mix(hL,hP,w),hx=mix(ht(p+e,hA,hS.x),ht(p+e,hB,hS.y),w)-h0,hy=mix(ht(p+e.yx,hA,hS.x),ht(p+e.yx,hB,hS.y),w)-h0;
 vec3 n=normalize(vec3(-hx*1.25,1.,-hy*1.25));
 float rs=length((vQ-.5)*vec2(1.,.78)),dt=max(q4.x*mix(1.,smoothstep(.34,.25,rs),q5.y),cl.b);dt=max(dt,smoothstep(.35,.7,cl.b));
 float fw=hA.x*(1.-.8*smoothstep(.35,.8,cl.r))*(1.-step(.99,q4.x))*smoothstep(.07,.20,dot(full.rgb-m,vec3(.34)))*smoothstep(-.05,.03,max(full.r,full.b)-full.g);
 vec3 c=pow(mix(m,full.rgb,dt),vec3(2.2));float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,q2.z),0.)*q4.y;l*=q4.y;
 vec3 gA=mix(c,tA*(l*1.25+.01),gt.w*(1.-dt)),gB=mix(c,tB*(l*1.25+.01),gt.w*(1.-dt));
 float dry=smoothstep(.35,.8,N0.b);gA*=mix(vec3(1.),mix(vec3(.9,1.,1.05),vec3(1.16,1.02,.72),dry),hA.x);
 gA*=mix(.36,1.45,hL)*mix(.70,1.26,big.b);gB*=mix(.40,1.32,hP)*mix(.76,1.15,big.b);
 if(hS.z>0.)gB*=.62;vec3 a=mix(gA,gB,w);a=mix(a,a*(.55+.9*texture2D(tb,p*.11).r),q1.z*.55);
 a=mix(a,pow(full.rgb,vec3(2.2))*vec3(.62,.58,.56),fw);if(cl.b>.35&&q4.x<.5){float kk=smoothstep(.35,.7,cl.b);if(q5.y>1.5){a=mix(a,c*(.50+.22*N0.r)*mix(vec3(1.),vec3(2.3,1.55,1.05),smoothstep(-.01,.02,c.r-c.b)),kk);n=normalize(mix(n,vec3(0.,1.,0.),.94*kk));}else{a*=mix(1.,.72,kk);n=normalize(mix(n,vec3(0.,1.,0.),.6*kk));}}
 if(hS.z>0.&&water>.01){float k=smoothstep(.3,.65,water);vec3 ic=pow(full.rgb,vec3(2.2))*vec3(.26,.40,.52)*(.55+.75*big.b);a=mix(a,ic,k);n=normalize(mix(n,vec3(0.,1.,0.),k*.92));water=0.;}
 float s=getShadowMask();float ao=mix(.55,1.,h0);s*=stG(vW);float gl=mix(.1,.3,max(w,hA.z+hS.x))*q2.x+q5.w*(1.-h0);
 if(water>.01){vec2 wv=vec2(texture2D(tb,p*.09+uT*.012).b,texture2D(tb,p*.09-uT*.01+.4).b)-.5;vec3 wn=normalize(vec3(wv.x*.5,1.,wv.y*.5));vec3 wc=c*.16+vec3(.006,.02,.025)+kA*.05;wc+=kS*pow(max(dot(wn,normalize(kD+normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])))),0.),60.)*.9*s+kA*smoothstep(.52,.75,wv.x+wv.y+.62)*.25;
  vec3 o0=lit(a*.5,n,vW,ao,.9,s,N0.r,0.);vec3 o=mix(o0,wc+lit(c*.25,wn,vW,1.,1.,s,.5,0.),smoothstep(.25,.7,water));gl_FragColor=vec4(fin(o),1.);return;}
 vec3 o=lit(a,n,vW,ao,gl,s,N0.r,0.);
 if(hS.z>0.)o+=kS*hS.z*s*.22*step(.965,texture2D(tb,p*.9).g)*(.4+.6*sin(uT*2.+p.x*9.+p.y*7.));
 if(q4.w>0.){float em=smoothstep(.30,.62,full.r-full.b)*smoothstep(.45,.8,full.r)*q4.w;o+=vec3(1.9,.55,.08)*em*(.8+.25*sin(uT*1.7+p.x*.7+p.y*.5))*(.5+h0);}
 o*=mix(1.,.16,smoothstep(.5,9.,out_));gl_FragColor=vec4(fin(o),1.);}`});
// 풀잎: 화면에 보이는 자리에만 심는다
const GN=5200,geo=(()=>{const P=[],X=[],I=[];let v=0;for(let b=0;b<5;b++){const a=b*2.4,ox=Math.cos(a)*.13*(b%3),oz=Math.sin(a)*.13*(b%3),h=.62+.34*((b*7)%5)/5,w=.042,cx=Math.cos(a*1.7)*.16,cz=Math.sin(a*1.7)*.1;for(const[t,k]of[[0,1],[.55,.8],[1,0]])for(const s of k?[-1,1]:[0]){P.push(ox+cx*t*t+s*w*k,h*t,oz+cz*t*t);X.push(t,b/5)}I.push(v,v+1,v+2,v+1,v+3,v+2,v+2,v+3,v+4);v+=5}const g=new TH.InstancedBufferGeometry();g.setAttribute('position',new TH.Float32BufferAttribute(P,3));g.setAttribute('uv',new TH.Float32BufferAttribute(X,2));g.setIndex(I);g.setAttribute('at',new TH.InstancedBufferAttribute(new Float32Array(GN*4),4));g.instanceCount=0;return g})();
M.bl=new TH.ShaderMaterial({lights:true,side:TH.DoubleSide,uniforms:Object.assign(own(),u),vertexShader:`attribute vec4 at;varying vec3 vC;uniform vec4 gs,q4;uniform float ga;uniform sampler2D gm;uniform vec3 tA;
#include <common>
#include <packing>
#include <shadowmap_pars_vertex>
#ifdef USE_SHADOWMAP
uniform sampler2D directionalShadowMap[1];
#endif
`+LIGHT+`
void main(){float vR=fract(at.w*7.31);float c=cos(at.w*6.283),s=sin(at.w*6.283);vec3 p=position;p.xz=mat2(c,-s,s,c)*p.xz;p*=at.z*ga;float wd=texture2D(tb,at.xy*.03+vec2(uT*.05,uT*.02)).b-.45;p.x+=wd*.5*uv.x*uv.x*at.z;p.z+=wd*.2*uv.x*uv.x;
 vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);vec4 worldPosition=vec4(p.x+at.x,p.y,p.z+at.y,1.);vec2 vG=1.-abs(1.-mod((at.xy-sO)*gs.xy,2.));gl_Position=projectionMatrix*viewMatrix*worldPosition;
#include <shadowmap_vertex>
 vec3 k=pow(texture2D(gm,vec2(vG.x,1.-vG.y)).rgb,vec3(2.2));float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,q2.z)*q4.y;l*=q4.y;k=mix(k,tA*(l*1.25+.01),gt.w);float big=texture2D(ta,worldPosition.xz*.021).b;
 vec3 a=k*mix(.66,1.3,big)*mix(.30,1.55,uv.x)*(.7+.6*uv.y);a=mix(a,a*vec3(1.35,1.1,.6),step(.72,vR)*.8);if(vR<.05&&uv.x>.72)a=mix(vec3(.75,.7,.62),vec3(.72,.45,.62),step(.025,vR))*(.6+.4*uv.y);
 float sd=1.;
#ifdef USE_SHADOWMAP
 {vec3 q=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)sd=step(q.z-.001,unpackRGBAToDepth(texture2D(directionalShadowMap[0],q.xy)));}
#endif
 sd*=stG(vec3(at.x,0.,at.y));vC=fin(lit(a,normalize(vec3((uv.y-.5)*.7,1.,.35)),worldPosition.xyz,mix(.5,1.,uv.x),.12,sd,.5,.25*uv.x));}`,fragmentShader:`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}`});
M.rk=body(0);const ground=new TH.Mesh(new TH.PlaneGeometry(1,1),M.gr),blades=new TH.Mesh(geo,M.bl);ground.rotation.x=-Math.PI/2;ground.receiveShadow=blades.receiveShadow=true;ground.frustumCulled=blades.frustumCulled=false;ground.visible=blades.visible=false;scene.add(ground,blades);
const rocksG=new TH.InstancedMesh((()=>{const g=new TH.IcosahedronGeometry(.5,1).toNonIndexed?new TH.IcosahedronGeometry(.5,1):0,p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.78+.34*Math.abs(Math.sin(x*9.1+y*5.3+z*7.7));p.setXYZ(i,x*k,y*k*.66,z*k)}g.computeVertexNormals();const c=new Float32Array(p.count*3).fill(.52);g.setAttribute('color',new TH.BufferAttribute(c,3));return g})(),null,90);scene.add(rocksG);rocksG.visible=false;rocksG.frustumCulled=false;rocksG.receiveShadow=true;rocksG.material=M.rk;const sun=new TH.DirectionalLight(0xffffff,0);scene.add(sun,sun.target);sun.castShadow=true;{const s=sun.shadow;s.mapSize.set(1536,1536);const c=s.camera;c.left=c.bottom=-26;c.right=c.top=26;c.near=1;c.far=90;s.bias=-.0009;s.normalBias=.03;s.radius=2.2}
// 테두리: 바탕색을 어둡게 한 가는 선
const line0=lines[''],lineN=new TH.ShaderMaterial({side:TH.BackSide,uniforms:{ln:u.ln},vertexShader:'uniform vec2 ln;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normalize(normal)*ln.x*2.,1.);}',fragmentShader:'uniform vec2 ln;void main(){gl_FragColor=vec4(vec3(.16,.13,.2)*ln.y,1.);}'});
const keep=Object.assign({},lines),thin={elite:'#ffb040',wind:'#ff5a3c',poi:'#8fe020',brn:'#ff7a20',slow:'#9fe0ff',safe:'#ffd68a'};const thinM={};for(const k in thin)thinM[k]=H3.mkLine(new TH.Color(thin[k]).multiplyScalar(.8),'0.018');let now=0;
const use=(p,u=L.u)=>{const S=(k,a,m)=>u[k].value.copy(C(a)).multiplyScalar(m);S('kS',...p.sun);S('kA',...p.sky);S('kG',...p.gnd);S('kR',...p.rim);S('kL',p.lamp[0],p.lamp[1]);u.lp.value.w=p.lamp[2];u.kD.value.set(...p.dir).normalize();u.q1.value.set(p.soft,p.hard,p.br,p.gr);u.q2.value.set(p.sp,p.sat,p.gsat,p.gmul);u.q3.value.set(0,p.cont,p.expo,0);const c=C(p.gt[0]);u.gt.value.set(c.x*1.6,c.y*1.6,c.z*1.6,p.gt[1]);u.sh.value.set(...new TH.Color(p.sh).toArray());u.hi.value.set(...new TH.Color(p.hi).toArray());u.ga.value=p.grass;u.ln.value.set(p.ln[0]*.5,p.ln[1]);u.cb.value.set(p.cb||1.25,.012*(p.cb||1.25));L.air_=p.air||(L.on===6?1:L.on)};
L.set=n=>{L.on=n;const p=n===6?E_.field:P[n];if(p)use(p);L.zk=null;
 lines['']=p?lineN:line0;for(const k in thin)if(keep[k])lines[k]=p?thinM[k]:keep[k];if(keep.me)lines.me=p?lineN:keep.me;R.shadowMap.enabled=!!p;R.shadowMap.type=TH.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;if(n!==now){now=n;for(const k in H3._.pool)for(const m of H3._.pool[k])m.look=null;L.key=''}};
H3._.mats=()=>L.on?M:null;
const swap=()=>{const s=H3._.still();const each=o=>{if(!o.isMesh)return;const k=o.userData.k;if(k==='body'){o.userData.m0=o.userData.m0||o.material;o.material=L.on?M.pr:o.userData.m0;o.castShadow=o.receiveShadow=false}else if(k==='line'){o.userData.m0=o.userData.m0||o.material;o.material=L.on?lineN:o.userData.m0;o.visible=!L.on||L.on===5}};if(s&&s.userData.lk!==L.on){s.userData.lk=L.on;s.traverse(each)}for(const c of H3._.chunks.values())if(c.userData.lk!==L.on){c.userData.lk=L.on;c.traverse(each)}};
// 정지 사물의 그림자: 해가 움직이지 않으므로 구역에 들어올 때 한 번만 깊이를 굽고, 땅에는 부드럽게 푼 그림자 한 장을 깐다. 매 장면의 그림자 지도에는 움직이는 것만 담긴다
let sb=null,sS=null,sN=4;const shadeMore=()=>{if(sN>=4)return;const w=sb.k.width,y=w*sN/4;sN++;const rt=R.getRenderTarget();sb.k.scissorTest=true;sb.k.scissor.set(0,y,w,w/4);R.setRenderTarget(sb.k);R.render(sb.sc,sb.cam);R.setRenderTarget(rt)};L.shading=()=>sN<4;const shadeBake=win=>{const s=win?win.key:H3._.still();if(!s||!L.sz||(sS===s&&sb.zk===L.zk)){/*FIELDLAG*/shadeMore();return}const O=win?win.o:[0,0],own=win?win.own:o=>o===s;if(!sb){const rt=(n,f)=>new TH.WebGLRenderTarget(n,n,{minFilter:f,magFilter:f,stencilBuffer:false,generateMipmaps:false});const q=new TH.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(uv*2.-1.,0.,1.);}',fragmentShader:LIGHT+`varying vec2 vU;uniform float sR;void main(){vec3 w=vec3(vU.x/sZ.x+sO.x,.02,(1.-vU.y)/sZ.y+sO.y);vec3 q=(sM*vec4(w,1.)).xyz;float s=0.;for(int i=0;i<16;i++){float a=float(i)*2.39996,r=sqrt(float(i)+.5)*sR;s+=step(q.z-.0012,dep(q.xy+vec2(cos(a),sin(a))*r));}gl_FragColor=vec4(s/16.);}`}),sc=new TH.Scene(),m=new TH.Mesh(new TH.PlaneGeometry(1,1),q);m.frustumCulled=false;sc.add(m);sb={d:rt(2048,TH.NearestFilter),k:rt(2048,TH.LinearFilter),c:new TH.OrthographicCamera(-1,1,1,-1,1,160),m:new TH.MeshDepthMaterial({depthPacking:TH.RGBADepthPacking,side:TH.DoubleSide}),sc,cam:new TH.Camera()};u.sD.value=sb.d.texture;u.sK.value=sb.k.texture}
 {const lo=win&&window.matchMedia&&matchMedia('(pointer:coarse)').matches,n=win?lo?640:1024:2048,m=lo?1280:2048;if(sb.k.width!==n)sb.k.setSize(n,n);if(sb.d.width!==m)sb.d.setSize(m,m)}sS=s;sb.zk=L.zk;const[W,H]=win?win.sz:L.sz,cx=O[0]+W/2,cz=O[1]+H/2,D=u.kD.value,c=sb.c;u.sZ.value.set(1/W,1/H);u.sO.value.set(O[0],O[1]);u.sR.value=win?sb.d.width<2048?.0003:.00024:.00042;c.position.set(cx,0,cz).addScaledVector(D,80);c.up.set(0,1,0);c.lookAt(cx,0,cz);c.updateMatrixWorld();const V=c.matrixWorldInverse.copy(c.matrixWorld).invert(),b=[1e9,-1e9,1e9,-1e9],p=new TH.Vector3();for(const x of[0,W])for(const z of[0,H])for(const y of[0,6]){p.set(O[0]+x,y,O[1]+z).applyMatrix4(V);b[0]=Math.min(b[0],p.x);b[1]=Math.max(b[1],p.x);b[2]=Math.min(b[2],p.y);b[3]=Math.max(b[3],p.y)}c.left=b[0];c.right=b[1];c.bottom=b[2];c.top=b[3];c.updateProjectionMatrix();
 const vis=scene.children.map(o=>o.visible);for(const o of scene.children)o.visible=!!own(o);const rt=R.getRenderTarget(),cc=R.getClearColor(new TH.Color()).clone(),ca=R.getClearAlpha();R.setClearColor(0xffffff,1);scene.overrideMaterial=sb.m;R.setRenderTarget(sb.d);R.clear();R.render(scene,c);scene.overrideMaterial=null;scene.children.forEach((o,i)=>{o.visible=vis[i]});u.sM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);sb.k.scissorTest=false;R.setRenderTarget(sb.k);if(win&&!win.slow){sN=4;R.render(sb.sc,sb.cam)}else if(win){sN=0}else{sN=0;R.clear()}R.setRenderTarget(rt);R.setClearColor(cc,ca)};L.shadeBake=shadeBake;cv.addEventListener('webglcontextrestored',()=>{sS=null});
const rig=(x,y)=>{const a=H3.at(x,y);sun.target.position.set(a[0],0,a[1]);sun.position.copy(sun.target.position).addScaledVector(u.kD.value,42);u.lp.value.set(a[0]+.5,2.5,a[1]+.9,u.lp.value.w)};
// 빛나는 이펙트가 둘레를 비춘다: [x, y, 높이, 빛깔, 세기, 넓이]
L.fl=[];const flash=()=>{for(let i=0;i<FL;i++){const f=L.fl[i];if(!f){u.fc.value[i].set(0,0,0);continue}const a=H3.at(f[0],f[1]);u.fp.value[i].set(a[0],f[2]/U,a[1],f[5]/U);u.fc.value[i].copy(C(f[3])).multiplyScalar(f[4])}};
const rnd=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function plant(z,v){const st=1.05,A=H3.at(v.x+v.w/2,v.y+v.h/2),r=Math.hypot(v.w,v.h*1.6)/U*.66,k=(A[0]/2|0)+','+(A[1]/2|0)+','+z.i+L.on+(r|0)+(H3.ql||0);if(k===L.key)return;L.key=k;const at=geo.attributes.at,W=L.sz[0],H=L.sz[1],mr=v=>1-Math.abs(1-(((v%2)+2)%2)),O=u.gs.value.w?6:-.5;let n=0;const e=H3._.cell(z);
 for(let y=Math.floor((A[1]-r)/st);y<(A[1]+r)/st;y++)for(let x=Math.floor((A[0]-r)/st);x<(A[0]+r)/st&&n<GN;x++)for(let q=0;q<2;q++){const a=rnd(x+q*57,y),b=rnd(x,y+91+q*13),X=(x+a)*st,Y=(y+b)*st;if(X<-O||Y<-O||X>W+O||Y>H+O)continue;const fx=Math.min(.998,mr(X/W)),fy=Math.min(.998,mr(Y/H)),c=L.px(fx,fy);if(!c)continue;const big=Math.sin(X*.31+Math.sin(Y*.23)*2)+Math.sin(Y*.37+X*.11);const thick=big*.5+.5,edge=L.edge(fx,fy);if(a*.9+b*.5>.35+thick*.65+edge*.6)continue;if(X>0&&Y>0&&X<W&&Y<H&&!e(X,Y))continue;if(L.gn()<1&&rnd(x+31,y+q*7)>L.gn())continue;at.setXYZW(n++,X,Y,.42+rnd(x+3,y+7+q)*.55+(big>1?.3:0),a)}
 geo.instanceCount=n;at.needsUpdate=true;let m=0;const o=new TH.Object3D();for(let y=Math.floor((A[1]-r)/3);y<(A[1]+r)/3;y++)for(let x=Math.floor((A[0]-r)/3);x<(A[0]+r)/3&&m<90;x++){const X=(x+rnd(x,y+5))*3,Y=(y+rnd(x+9,y))*3;if(rnd(x+2,y+2)>.34||X<1||Y<1||X>W-1||Y>H-1||!e(X,Y))continue;const s=.18+rnd(x,y+77)**2*.75;o.position.set(X,.02,Y);o.rotation.y=rnd(x,y)*6;o.scale.set(s,s,s);o.updateMatrix();rocksG.setMatrixAt(m++,o.matrix)}rocksG.count=m;rocksG.instanceMatrix.needsUpdate=true}
L.ground=(g,z,v,k,t)=>{if(!L.on)return false;if(ground.userData.g!==z.gnd){ground.userData.g=z.gnd;const a=H3.at(v.GW,v.GH);ground.scale.set(a[0],a[1],1);ground.position.set(a[0]/2,0,a[1]/2);L.sz=a;
  L.zk=null;L.key=''}
 if(L.zk!==z){L.zk=z;{const a=L.sz,o=(z.floor||1)<11?1:0;u.gs.value.set(1/a[0],1/a[1],o?3:1,o);ground.scale.set(a[0]*(o?3:1),a[1]*(o?3:1),1)}const e=L.env(z),pp=L.on===6?E_[e[0]]:P[L.on];use(pp);if(BDIM[z.floor||1]&&BOSS[z.i])u.kR.value.multiplyScalar(BRIM[z.floor]||1.5);
  const c=document.createElement('canvas');c.width=Math.round(v.GW/8);c.height=Math.round(v.GH/8);const W=c.width,H=c.height,q=c.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';q.drawImage(z.gnd,0,0,W,H);const fold=()=>{if((z.floor||1)>10)return;const m=Math.round(W/(v.GW/32)*3.2),t=document.createElement('canvas');t.width=W;t.height=H;const o=t.getContext('2d'),f=(a,b,w,h,X,Y,x,y)=>{o.setTransform(x,0,0,y,X,Y);o.drawImage(c,a,b,w,h,0,0,w,h)};o.drawImage(c,0,0);f(m,0,m,H,m,0,-1,1);f(W-2*m,0,m,H,W,0,-1,1);q.drawImage(t,0,0);o.setTransform(1,0,0,1,0,0);o.drawImage(c,0,0);f(0,m,W,m,0,m,1,-1);f(0,H-2*m,W,m,0,H,1,-1);q.drawImage(t,0,0)};fold();const D0=q.getImageData(0,0,W,H).data;q.clearRect(0,0,W,H);q.drawImage(z.gnd,0,0,W,H);fold();{const t=document.createElement('canvas');t.width=W;t.height=H;t.getContext('2d').drawImage(c,0,0);q.filter='blur(1.6px)';q.drawImage(t,0,0);q.filter='none'}const D=q.getImageData(0,0,W,H).data;
  // 길은 문과 이어진다. 문 앞의 빛깔을 길의 씨로, 가운데값을 바탕의 씨로 삼아 둘로 가른다
  const mw=Math.round(v.GW/32),mh=Math.round(v.GH/32),at=(x,y)=>{const i=((y/mh*H|0)*W+(x/mw*W|0))*4;return[D[i],D[i+1],D[i+2]]},open=[],door=[];for(let y=2;y<mh-2;y++)for(let x=2;x<mw-2;x++){const k=z.t[y*mw+x];if(!k||k===4)open.push(at(x+.5,y+.5))}for(let y=0;y<mh;y++)for(let x=0;x<mw;x++)if(!z.t[y*mw+x]&&(x<1||y<1||x>mw-2||y>mh-2))door.push(at(Math.min(mw-2.2,Math.max(2.2,x+.5)),Math.min(mh-2.2,Math.max(2.2,y+.5))));
  const med=(A,k)=>{const q=A.map(a=>a[k]).sort((a,b)=>a-b);return q[q.length>>1]||0},M3=A=>[0,1,2].map(k=>med(A,k)),ft=c=>{const s=c[0]+c[1]+c[2]+30;return[c[0]/s*3,c[1]/s*3,c[2]/s*3,s/765*.55]},df=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2],a[3]-b[3]);let A=ft(M3(open)),B=door.length?ft(M3(door)):A;const two=e[1]!==e[2]||df(A,B)>.05;
  for(let n=0;n<3&&door.length&&two;n++){const a=[],b=[];for(const o of open)(df(ft(o),A)<=df(ft(o),B)?a:b).push(o);if(a.length>4)A=ft(M3(a));if(b.length>4)B=ft(M3(b))}
  const sep=df(A,B),am=M3(open),I=q.createImageData(W,H),X=I.data;let L0=0,n0=0;for(let i=0;i<W*H;i++){const r=D[i*4],G=D[i*4+1],b=D[i*4+2],f=ft([r,G,b]);let w=0;if(door.length&&sep>.07){const da=df(f,A),db=df(f,B);w=Math.max(0,Math.min(1,.5+(da-db)/sep*.9))}
    if(z.i===12){const s=(Math.max(r,G,b)-Math.min(r,G,b))/Math.max(r,G,b,1);w=Math.max(w,Math.max(0,Math.min(1,(.17-s)*9)))}const dk=Math.max(0,Math.min(1,(r+G+b-120)/100));if(e[1]==='grass'&&e[2]==='dirt')w=Math.max(w*dk*Math.max(0,Math.min(1,(r/Math.max(1,G)-.78)/.14)),Math.max(0,Math.min(1,(r-G+6)/26))*dk);const wt=Math.max(0,Math.min(1,((b-Math.max(r,G*.92))-(am[2]-Math.max(am[0],am[1]*.92))-26)/34))*(e[1]==='grass'?dk:1);X[i*4]=w*255;const ruin=e[0]==='ruin'&&e[1]==='slab',icy=e[1]==='snow';let W_=wt,K_=0;if(icy)W_=Math.max(0,Math.min(1,((b-r)-(am[2]-am[0])-16)/22))*(G>120?1:0);if(ruin){const d0=D0[i*4],d1=D0[i*4+1],d2=D0[i*4+2],lu=(d0+d1+d2)/3,lm=(am[0]+am[1]+am[2])/3;K_=Math.max(0,Math.min(1,Math.max((lu-lm-42)/26,(d2-d0-(am[2]-am[0])-26)/20)));W_=0}if(e[0]==='sea'){/* 4층: 웅덩이와 모래섬은 원래 그림을 살린다 */const d0=D0[i*4],d1=D0[i*4+1],d2=D0[i*4+2];K_=Math.max(0,Math.min(1,Math.max((d1+d2)/2-d0-((am[1]+am[2])/2-am[0])-26,(d0-d2-(am[0]-am[2])-20))/16))*(d1>80?1:0);W_=0}if(e[1]==='grass')W_=Math.max(0,Math.min(1,(b-Math.max(r,G*.92)-6)/26))*dk;X[i*4+1]=W_*255;X[i*4+2]=K_*255;X[i*4+3]=255;const l=.3*(r/255)**2.2+.59*(G/255)**2.2+.11*(b/255)**2.2;L0+=l;n0++}
  {let n=0;for(let i=0;i<W*H;i++)n+=X[i*4+1];L.wr=n/255/W/H;if(L.wr>.22)for(let i=0;i<W*H;i++)X[i*4+1]=0}// 바닥이 온통 푸르면 물이 아니다
  if(e[0]==='ruin'&&e[1]==='slab'){const B=new Uint8Array(W*H);for(let i=0;i<W*H;i++)B[i]=X[i*4+2];for(let y=0;y<H;y++)for(let x=0;x<W;x++){let m=0;for(let k=-1;k<=6;k++)for(let j=-1;j<=1;j++){const yy=y-k,xx=x+j;if(yy>=0&&yy<H&&xx>=0&&xx<W){const v=B[yy*W+xx]*(k>4?.7:1);if(v>m)m=v}}X[(y*W+x)*4+2]=m}}
  const ao=open.map(a=>.3*(a[0]/255)**2.2+.59*(a[1]/255)**2.2+.11*(a[2]/255)**2.2).sort((a,b)=>a-b),mid=ao[ao.length>>1]||L0/n0,gain=e[3]/Math.max(.004,mid),k2=document.createElement('canvas');k2.width=W;k2.height=H;{const wl=(x,y)=>x>=0&&y>=0&&x<mw&&y<mh&&z.t[y*mw+x]>4,Q=new Uint8Array(mw*mh);let any=0;for(let y=0;y<mh;y++)for(let x=0;x<mw;x++){let w=wl(x,y);if(!w&&x>1&&y>1&&x<mw-2&&y<mh-2)for(const[a,b]of[[1,0],[0,1]]){let l=0,r=0;for(let i=1;i<4;i++){l=l||wl(x-a*i,y-b*i);r=r||wl(x+a*i,y+b*i)}w=w||l&&r}if(w){Q[y*mw+x]=1;any=1}}
   if(any)for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X0=x/W*mw,Y0=y/H*mh,cx=X0|0,cy=Y0|0;let d=9;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const i=cx+a,j=cy+b;if(i<0||j<0||i>=mw||j>=mh||!Q[j*mw+i])continue;const ex=Math.max(i-X0,0,X0-i-1),ey=Math.max(j-Y0,0,Y0-j-1);d=Math.min(d,Math.hypot(ex,ey))}const i=(y*W+x)*4+2;X[i]=Math.max(X[i],255*Math.max(0,Math.min(1,(.95-d)/.45)))}}
   k2.getContext('2d').putImageData(I,0,0);
  const gb=e[1]==='grass';L.px=(x,y)=>{if(!gb)return 0;const i=((y*H|0)*W+(x*W|0))*4;return X[i]<95&&X[i+1]<40&&D0[i+3]>200?1:0};L.edge=(x,y)=>{const d=.012;for(const[a,b]of[[d,0],[-d,0],[0,d],[0,-d]])if(!L.px(Math.min(.999,Math.max(0,x+a)),Math.min(.999,Math.max(0,y+b))))return 1;return 0};
  const tx=(k,c,mip)=>{if(u[k].value)u[k].value.dispose();const t=new TH.CanvasTexture(c);t.minFilter=TH.LinearFilter;t.generateMipmaps=false;u[k].value=t};tx('gm',c);tx('gc',k2);tx('gf',z.gnd);
  const kn=(k,n)=>u[k].value.set(...(KN[n]||[0,0,0,0]));kn('hA',e[1]);kn('hB',e[2]);const has=(n,a)=>e[a]===n?1:0;u.hS.value.set(has('slab',1),has('slab',2),e[1]==='snow'?1:0,e[1]==='sand'?1:0);if(e[1]==='snow'||e[1]==='sand'){u.hA.value.set(0,0,0,0);u.hB.value.set(0,0,0,0)}
  const dt=e[4]||0;u.q4.value.set(dt,dt>.99?e[6]||1:gain,dt?0:1,e[0]==='fire'?1:0);u.q5.value.set(dt>.99?0:1,e[0]==='sea'?2:0,1,0);u.tA.value.copy(C({abyss:'#5e5a78',doom5:'#5c5664',spore:e[1]==='slab'?'#52706a':0,crystal:'#666c82',fire:'#565256'}[e[0]]||TN[e[1]])).multiplyScalar(4);u.tB.value.copy(C(e[1]==='snow'?'#9fb0c8':e[1]==='sand'?'#a88450':e[0]==='fire'?'#5a504c':e[0]==='spore'?'#4c5c50':TN[e[2]])).multiplyScalar(4);for(const k of['tA','tB']){const t=u[k].value,l=t.x*.3+t.y*.59+t.z*.11;t.multiplyScalar(1/l)}L.info=[z.def&&z.def.n,e.join('/'),'나눔',sep.toFixed(3),'밝기',gain.toFixed(2),'물',L.wr.toFixed(2)].join(' ')}
 swap();shadeBake();u.uLo.value=H3.ql>1?1:0;u.uT.value=t;L.sunFit(v);rig(v.px,v.py);flash();plant(z,v);L.bake();const vis=scene.children.map(o=>o.visible);for(const o of scene.children)if(!o.isLight)o.visible=false;ground.visible=blades.visible=rocksG.visible=true;sun.visible=true;
 const kg=k*H3.q*L.gq(),w=Math.max(16,Math.round(v.w*kg)),h=Math.max(16,Math.round(v.h*kg));fit(w,h);const c=H3.at(v.x+v.w/2,v.y+v.h/2);look.yaw=H3.yaw||0;look(v.w/U,v.h/U,c[0],c[1]);look.yaw=0;R.render(scene,cam);g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(cv,0,H3._.H()-h,w,h,0,0,g.canvas.width,g.canvas.height);g.restore();
 scene.children.forEach((o,i)=>{o.visible=vis[i]});ground.visible=blades.visible=rocksG.visible=false;return true};
const f0=H3.frame;H3.frame=(g,v,k,E)=>{if(L.on){swap();if(L.shNext())R.shadowMap.needsUpdate=true}f0(g,v,k,E);if(L.on)L.air(g,v,k)};
// 공기: 어둠, 안개, 빛줄기, 가장자리 어둡기. 이펙트와 글자보다 아래에 깐다
const AIR={11:{v:['8,10,44',.62],fog:['120,150,255',.13],mote:['170,240,255',1]},12:{v:['14,20,40',.55],fog:['150,255,170',.10],ray:['240,255,170',.14,-.5],mote:['200,255,150',1]},13:{v:['50,90,150',.24],fog:['255,255,255',.13],mote:['255,255,255',.8]},14:{v:['24,22,40',.42],fog:['220,220,235',.10]},6:{v:['8,18,14',.5],fog:['150,190,150',.13],mote:['210,255,190',.6]},7:{v:['30,50,90',.34],fog:['220,235,255',.10],mote:['255,255,255',.9]},8:{v:['24,6,4',.6],fog:['255,120,70',.07],mote:['255,140,60',1]},9:{v:['2,26,36',.55],fog:['120,230,230',.13],mote:['190,255,250',.7]},10:{v:['14,4,34',.6],fog:['170,120,255',.13],mote:['220,180,255',.8]},1:{v:['20,30,50',.30],ray:['255,240,200',.10,-.5],mote:['255,246,210',.5]},2:{v:['4,6,14',.74],fog:['90,110,150',.10],mote:['255,170,90',.7],hole:1},3:{v:['20,16,34',.55],ray:['255,214,140',.26,-.5],fog:['230,200,150',.10],mote:['255,230,170',.8]},4:{v:['4,10,26',.72],fog:['120,170,230',.16],mote:['170,215,255',.6]},5:{v:['18,6,40',.62],mote:['255,190,120',.5]}};
let fogT=null,aC=null,vC_=null,vK='';L.air=(G0,v,k0)=>{const A=AIR[L.air_]||AIR[1],W0=G0.canvas.width,H0=G0.canvas.height,t=u.uT.value;if(!aC){aC=document.createElement('canvas');vC_=document.createElement('canvas')}let W=Math.ceil(W0/4),H=Math.ceil(H0/4),k=k0/4,g=aC.getContext('2d');if(A.fog||A.ray){if(aC.width!==W||aC.height!==H){aC.width=W;aC.height=H}else{g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H)}}g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
 if(A.fog){if(!fogT){const i=u.tb.value.image;if(i&&i.width){fogT=document.createElement('canvas');fogT.width=fogT.height=256;const q=fogT.getContext('2d');q.drawImage(u.ta.value.image,0,0,256,256);const D=q.getImageData(0,0,256,256);for(let i=0;i<D.data.length;i+=4){const a=D.data[i+2];D.data[i]=D.data[i+1]=D.data[i+2]=255;D.data[i+3]=Math.max(0,a-90)*1.5}q.putImageData(D,0,0);fogT.c={}}}
  if(fogT){let c=fogT.c[L.air_];if(!c){c=fogT.c[L.air_]=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.drawImage(fogT,0,0);q.globalCompositeOperation='source-in';q.fillStyle=`rgb(${A.fog[0]})`;q.fillRect(0,0,256,256)}g.globalAlpha=A.fog[1]*2;g.globalCompositeOperation='screen';const S=Math.round(H*1.5),ox=Math.round(((v.x*k*.9-t*9)%S+S)%S),oy=Math.round(((v.y*k*.9-t*4)%S+S)%S);for(let y=0;y<2;y++)for(let x=0;x*S-ox<W;x++)g.drawImage(c,x*S-ox,y*S-oy,S,S)}}
 if(A.ray){g.globalCompositeOperation='screen';g.translate(W*.5,0);g.rotate(.5);for(let i=0;i<6;i++){const x=(i-2.6)*W*.19+Math.sin(t*.13+i*2)*W*.02,w=W*(.05+.05*((i*7)%5)/5),a=A.ray[1]*(.55+.45*Math.sin(t*.4+i*1.9)),l=g.createLinearGradient(x-w,0,x+w,0);l.addColorStop(0,`rgba(${A.ray[0]},0)`);l.addColorStop(.5,`rgba(${A.ray[0]},${a})`);l.addColorStop(1,`rgba(${A.ray[0]},0)`);g.globalAlpha=1;g.fillStyle=l;g.fillRect(x-w,-H,w*2,H*3)}g.setTransform(1,0,0,1,0,0)}
 g.restore();{const q=L.air_+'/'+W+'/'+H;if(vK!==q){vK=q;vC_.width=W;vC_.height=H;g=vC_.getContext('2d');const cx=W*.5,cy=H*.52,o=Math.max(W*.66,H*.56),l=g.createRadialGradient(cx,cy,Math.min(H*.34,o*.5),cx,cy,o);l.addColorStop(0,`rgba(${A.v[0]},0)`);l.addColorStop(1,`rgba(${A.v[0]},${A.v[1]})`);g.fillStyle=l;g.fillRect(0,0,W,H)}}
 g=G0;W=W0;H=H0;k=k0;g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=L.ak;g.imageSmoothingEnabled=true;if(A.fog||A.ray){g.globalCompositeOperation='screen';g.drawImage(aC,0,0,W,H)}g.globalCompositeOperation='source-over';g.drawImage(vC_,0,0,W,H);
 if(A.mote){g.globalCompositeOperation='lighter';for(let i=0,N=H3.ql>1?12:26;i<N;i++){const q=(t*(.04+.03*rnd(i,1))+rnd(i,2))%1,x=((rnd(i,3)*W*1.2+Math.sin(t*.6+i)*14-v.x*k*.6+q*60)%W+W)%W,y=((rnd(i,4)*H*1.2-v.y*k*.6-q*H*.35)%H+H)%H,s=(.7+rnd(i,5)*1.3)*H/540;g.globalAlpha=A.mote[1]*Math.sin(q*3.14)*.8*L.ak;g.fillStyle=`rgb(${A.mote[0]})`;g.beginPath();g.arc(x,y,s,0,6.3);g.fill();g.globalAlpha*=.25;g.beginPath();g.arc(x,y,s*3,0,6.3);g.fill()}}
 g.restore()};
L.ak=1;L.x={u,M,FSH,LIGHT,own,ground,blades,rocksG,geo,GN,sun,E_,C,use,swap,rig,flash,shadeBake,rnd,KN,TN};// 새 칠을 가볍게(개발2팀). look.js 안, 맨 끝의 L.set(L.on) 바로 앞에 붙는다. 모습은 디자인1팀의 셰이더가 정하고, 여기서는 그리는 횟수만 줄인다. L.lite=0이면 원래대로
// 1 땅 굽기: 땅의 빛깔과 결은 가만히 있으므로 구역에 들어올 때 두 장으로 구워 두고, 매 장면에는 빛과 그림자만 셈한다
// 2 그림자: 한 점에 스무 번쯤 읽던 것을 네 번으로, 그림자 지도는 보이는 만큼만. 화질 단계가 낮으면 두 장면에 한 번
{L.lite=window.LOOKLITE==null?1:window.LOOKLITE;const CUTAT='float s=getShadowMask();float ao=',src=M.gr.fragmentShader,ci=src.lastIndexOf(CUTAT),mi=src.indexOf('void main(){vec2 p=vW.xz,uo='),BK={bA:{value:null},bB:{value:null},bS:{value:new TH.Vector2()},uE:{value:new TH.Vector3(0,1,0)}};
const full=M.gr;let baked=null,bt=null,bs=null,bcam=null,bm=null,bkey=null,bready=0,bst=null,bstep=0;const BN=4;
if(ci>0&&mi>0){const un=Object.assign({},full.uniforms,BK);
 bm=[0,1].map(P_=>new TH.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:Object.assign({},u,BK),vertexShader:'varying vec2 vU;varying vec3 vW;uniform vec2 bS;uniform vec4 gs;void main(){vU=(uv+gs.w)/gs.z;vW=vec3(uv.x*bS.x,0.,(1.-uv.y)*bS.y);gl_Position=vec4(uv*2.-1.,0.,1.);}',
  fragmentShader:(src.slice(0,ci).replace(FSH,'#include <common>\nuniform vec3 uE;\n')+`${P_?'vec3 vv=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])),hh=normalize(kD+uE);float d_=dot(n,kD)+(N0.r-.5)*.5*q1.z,sm=smoothstep(-q1.x,.35+q1.x,d_);sm=mix(sm,smoothstep(.16,.22,d_)*.72+smoothstep(.62,.68,d_)*.28,q1.y);float gl=mix(.1,.3,max(w,hA.z+hS.x))*q2.x+q5.w*(1.-h0),sp=pow(max(dot(n,hh),0.),mix(14.,46.,gl))*gl*q2.x*.55;gl_FragColor=vec4(n.x*.5+.5,n.z*.5+.5,.15+.85*clamp(h0,0.,1.),sm*stG(vW)*(1.+min(1.2,sp/max(.03,dot(a,vec3(.34)))))*.5);':'gl_FragColor=vec4(sqrt(clamp(a*.5,0.,1.)),clamp(water,0.,1.));'}}`).replace('if(full.a<.35)discard;','if(full.a<.35){gl_FragColor=vec4(0.);return;}')}));
 baked=new TH.ShaderMaterial({lights:true,uniforms:un,vertexShader:full.vertexShader,fragmentShader:src.slice(0,mi)+`uniform sampler2D bA,bB;void main(){vec2 p=vW.xz,uo=vU*gs.z-gs.w,fm=step(1.,mod(uo,2.))*gs.w,vQ=gs.w>0.?clamp(1.-abs(1.-mod(uo,2.)),.002,.998):uo;vec2 od=max(abs(uo-.5)-.5,0.);float out_=length(od*vec2(1./gs.x,1./gs.y));vec4 A_=texture2D(bA,vQ),B_=texture2D(bB,vQ);if(B_.b<.1)discard;float water=A_.a,w=.5,h0=(B_.b-.15)/.85;vec3 a=A_.rgb*A_.rgb*2.,c=vec3(0.);vec4 full=vec4(0.);vec3 n=vec3((B_.r*2.-1.)*(1.-2.*fm.x),0.,(B_.g*2.-1.)*(1.-2.*fm.y));n.y=sqrt(max(.05,1.-n.x*n.x-n.z*n.z));n=normalize(n);
 if(water>.01){c=pow(texture2D(gm,vQ).rgb,vec3(2.2));float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,q2.z),0.)*q4.y;}if(q4.w>0.)full=texture2D(gf,vQ);
 if(water<=.01){float s=getShadowMask(),K=B_.a*2.,S=s*min(1.,K*1.6),ao=mix(.55,1.,h0);vec3 o=a*(kS*K*s+mix(kG,kA,n.y*.5+.5)*ao);
  vec3 t=lp.xyz-vW;float r=length(t),f=clamp(1.-r/lp.w,0.,1.);f*=mix(f,1.,.3);o+=a*kL*f*clamp(dot(n,t)/r*.75+.25,0.,1.)*(.5+.5*ao)*(.42+.58*S);
  for(int i=0;i<4;i++){if(fc[i].x+fc[i].y+fc[i].z<=0.)continue;vec3 e=fp[i].xyz-vW;float z=length(e),y=clamp(1.-z/fp[i].w,0.,1.);y*=mix(y,1.,.2);o+=fc[i]*a*y*1.1*clamp(dot(n,e)/z*.7+.3,0.,1.);}
  if(hS.z>0.)o+=kS*hS.z*S*.22*step(.965,texture2D(tb,p*.9).g)*(.4+.6*sin(uT*2.+p.x*9.+p.y*7.));
  if(q4.w>0.){float em=smoothstep(.30,.62,full.r-full.b)*smoothstep(.45,.8,full.r)*q4.w;o+=vec3(1.9,.55,.08)*em*(.8+.25*sin(uT*1.7+p.x*.7+p.y*.5))*(.5+h0);}
  o*=mix(1.,.16,smoothstep(.5,9.,out_));gl_FragColor=vec4(fin(o),1.);return;}
 vec3 N0=texture2D(tb,p*.06).rgb;`+src.slice(ci)})}
const SH4=`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
float getShadowMask(){
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
vec4 q=vDirectionalShadowCoord[0];vec3 s=q.xyz/q.w;s.z+=directionalLightShadows[0].shadowBias;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.)return 1.;
vec2 z=directionalLightShadows[0].shadowMapSize,t=s.xy*z-.5,f=fract(t),b=(floor(t)+.5)/z,e=1./z;f=smoothstep(0.,1.,f);
float A=step(s.z,unpackRGBAToDepth(texture2D(directionalShadowMap[0],b))),B=step(s.z,unpackRGBAToDepth(texture2D(directionalShadowMap[0],b+vec2(e.x,0.)))),C=step(s.z,unpackRGBAToDepth(texture2D(directionalShadowMap[0],b+vec2(0.,e.y)))),D=step(s.z,unpackRGBAToDepth(texture2D(directionalShadowMap[0],b+e)));
return mix(mix(A,B,f.x),mix(C,D,f.x),f.y);
#else
return 1.;
#endif
}
`;
// 번쩍임이 없을 때는 그 빛 넷의 셈을 건너뛴다(모습은 같다)
const FX0='vec3 e=fp[i].xyz-w;';
if(L.lite){for(const m of[baked,M.fl,M.ch,M.pr,M.rk,M.bl])if(m)m.fragmentShader=m.fragmentShader.replace(FSH,SH4).replace(FX0,'if(fc[i].x+fc[i].y+fc[i].z<=0.)continue;'+FX0);sun.shadow.mapSize.set(1024,1024)}
L.SH4=L.lite?SH4:FSH;const okTex=L.okTex=()=>['ta','tb','tc'].every(k=>{const t=u[k]&&u[k].value,i=t&&t.image;return!u[k]||i&&i.complete&&i.naturalWidth});
L.bake=()=>{if(!L.lite||!baked||!okTex()||L.shading&&L.shading()){ground.material=full;return}if(L.shadeBake)L.shadeBake();const st=H3._.still();if(bkey!==L.zk||bst!==st){bkey=L.zk;bst=st;bstep=0;cam.updateMatrixWorld();BK.uE.value.set(0,0,1).transformDirection(cam.matrixWorld);const W=L.sz[0],H=L.sz[1],mx=Math.min(H3.ql>1?1536:2048,R.capabilities.maxTextureSize),k=mx/Math.max(W,H),w=Math.round(W*k),h=Math.round(H*k);
  if(!bt||bt[0].width!==w||bt[0].height!==h){if(bt)bt.forEach(t=>t.dispose());bt=[0,1].map(()=>{const t=new TH.WebGLRenderTarget(w,h,{depthBuffer:false,stencilBuffer:false,generateMipmaps:true,minFilter:TH.LinearMipmapNearestFilter});return t});BK.bA.value=bt[0].texture;BK.bB.value=bt[1].texture}
  if(!bs){bs=new TH.Scene();bcam=new TH.Camera();const m=new TH.Mesh(new TH.PlaneGeometry(1,1),bm[0]);m.frustumCulled=false;bs.add(m);bs.m_=m}
  BK.bS.value.set(W,H)}
 // 한 번에 구우면 그 장면이 굳는다. 네 띠로 나눠 한 장면에 한 띠씩 굽고, 다 될 때까지는 굽지 않은 땅을 그린다(모습은 같다)
 if(bstep<BN){const was=R.getRenderTarget(),e=R.shadowMap.enabled,w=bt[0].width,h=bt[0].height,y=Math.floor(h*bstep/BN),y1=Math.floor(h*(bstep+1)/BN);R.shadowMap.enabled=false;for(const i of[0,1]){const t=bt[i];bs.m_.material=bm[i];t.texture.generateMipmaps=bstep===BN-1;t.scissorTest=true;t.scissor.set(0,y,w,y1-y);R.setRenderTarget(t);R.render(bs,bcam)}R.setRenderTarget(was);R.shadowMap.enabled=e;bstep++;if(bstep<BN){ground.material=full;return}}
 ground.material=baked};
L.sunFit=v=>{if(!L.lite)return;const r=Math.ceil((Math.hypot(v.w,v.h*1.6)/U*.5+4)/3)*3,c=sun.shadow.camera;if(c.top!==r){c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix()}};
// 화질 단계(H3.ql 0~3): 낮을수록 땅을 작게 그려 늘리고, 풀포기를 줄이고, 그림자는 두 장면에 한 번
L.gq=()=>L.lite?[1,.85,.75,.65][H3.ql||0]:1;L.gn=()=>L.lite?[1,.75,.5,.35][H3.ql||0]:1;let sn=0;L.shNext=()=>!L.lite||!(sn++&1);
cv.addEventListener('webglcontextrestored',()=>{bkey=null;L.key=''})}
const PT={sun:['#ffe9d2',1.5],sky:['#8fa6da',.40],gnd:['#5a4438',.30],rim:['#a9c4ff',1.35],lamp:['#ffbe78',.6,9],soft:.42,hard:0,br:.25,gr:.3,sp:.55,ln:[.008,.22],sat:1.06,gsat:1,gmul:1,gt:['#808080',0],cont:1.2,cb:1.0,sh:'#eceaff',hi:'#fffaf0',dir:[-3.4,5.6,5.2],grass:0,expo:1.02,air:L.air_};
const pu={};for(const k of['kS','kA','kG','kR','kL','lp','kD','q1','q2','q3','gt','sh','hi','ga','ln','cb'])pu[k]={value:u[k].value&&u[k].value.clone?u[k].value.clone():u[k].value};{const a=L.air_;use(PT,pu);L.air_=a}
pu.lp.value.set(1.6,2.6,2.6,9);pu.uLo={value:0};pu.sM={value:new TH.Matrix4().makeTranslation(9,9,9)};pu.fc={value:[...Array(FL)].map(V3)};
M.pt=body(1);M.pt.fragmentShader=M.pt.fragmentShader.replace('getShadowMask()*','');Object.assign(M.pt.uniforms,pu);const lineP=lineN.clone();lineP.uniforms.ln=pu.ln;L.pt={m:M.pt,l:lineP,u:pu};
L.P=P;L.set(L.on);return L})();
