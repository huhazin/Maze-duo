// 같은 몬스터 여러 마리를 한꺼번에 그린다(디자인3팀). thin.js 바로 다음에 읽는다. 새 그림일 때만. 끄기 HERD.on=0
// 한 마리마다 몸·그림자·테두리·빛을 따로 그리던 것을, 같은 종류·같은 칠끼리 모아 종류마다 그 수만큼만 그린다.
// 관절의 자리는 마리마다 한 줄씩 그림판 한 장에 적어 한 번만 올린다. 도형·칠·자세는 그대로라 모습은 같다. 규칙과 수치는 건드리지 않는다
(()=>{'use strict';if(!window.H3||!H3.ok||!H3._||!H3.rig||window.HERD)return;const TH=H3.kit.TH,X=H3._,R=X.R,Q=window.HERD={on:1,n:0,b:0},cp=R.capabilities;if(!cp.floatVertexTextures)return;
const SKB='bindMatrixInverse*getBoneMatrix(skinIndex.x)',Z=new Float32Array(16),
// 꼭짓점 글 머리: 마리 번호 hI의 줄에서 관절 i의 자리를 읽는다. 뼈가 없는 조각은 제 번호 hK를 쓴다
HD=sk=>`attribute float hI;uniform highp sampler2D hT;uniform vec2 hS;uniform float hK;${sk?'attribute vec4 skinIndex;':''}
mat4 hB(float i){float y=(hI+.5)*hS.y,x=i*4.+.5;return mat4(texture2D(hT,vec2(x*hS.x,y)),texture2D(hT,vec2((x+1.)*hS.x,y)),texture2D(hT,vec2((x+2.)*hS.x,y)),texture2D(hT,vec2((x+3.)*hS.x,y)));}
#define hM hB(${sk?'skinIndex.x':'hK'})
`,
// 칠 하나를 모아 그리는 칠로 바꾼다. 모르는 칠이면 0을 주고, 그 조각은 예전대로 그린다
okM=new WeakMap(),can=(m,sk)=>{let o=okM.get(m);if(o===undefined){if(m.isShaderMaterial){const s=m.vertexShader;o=!/normalMatrix|instanceMatrix(?!\[|;)/.test(s)&&/modelMatrix|modelViewMatrix/.test(s)&&(!sk||s.includes(SKB))?1:0}else o=m.isMeshBasicMaterial&&!m.map&&!m.envMap?1:0;if(m.stencilWrite||m.colorWrite===false)o=0;okM.set(m,o)}return o},
conv=(m,sk,U)=>{const c=m.clone();c.skinning=false;if(m.isShaderMaterial){c.uniforms=Object.assign({},m.uniforms,U);let s=m.vertexShader.replace('#include <skinning_pars_vertex>\n','').split('*'+SKB).join('');s=s.replace(/\bmodelViewMatrix\b/g,'(viewMatrix*hM)').replace(/\bmodelMatrix\b/g,'hM');c.vertexShader=HD(sk)+s}
 else{const f=m.onBeforeCompile,k=m.customProgramCacheKey;c.onBeforeCompile=(s,r)=>{if(f)f.call(m,s,r);Object.assign(s.uniforms,U);s.vertexShader=HD(sk)+s.vertexShader.replace('#include <project_vertex>','transformed=(hM*vec4(transformed,1.)).xyz;\n#include <project_vertex>')};c.customProgramCacheKey=()=>'herd'+(sk?1:0)+(k?k.call(m):'')}return c},
deep=(sk,U)=>{const c=new TH.MeshDepthMaterial({depthPacking:TH.RGBADepthPacking});c.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=HD(sk)+s.vertexShader.replace('#include <project_vertex>','transformed=(hM*vec4(transformed,1.)).xyz;\n#include <project_vertex>')};c.customProgramCacheKey=()=>'herdD'+(sk?1:0);return c};
// 나눠 쓰는 살은 두고 마리 번호만 버린다
const B=new Map(),loose=b=>{for(const w of b.G){for(const k in w.attributes)if(k!=='hI')w.deleteAttribute(k);w.setIndex(null);w.dispose()}b.G.clear()},grow=(b,n)=>{let h=b.cap||8;while(h<n)h*=2;if(h===b.cap)return;if(b.tx)b.tx.dispose();loose(b);b.cap=h;b.A=new Float32Array(b.w*h*16);b.tx=new TH.DataTexture(b.A,b.w*4,h,TH.RGBAFormat,TH.FloatType);b.tx.minFilter=b.tx.magFilter=TH.NearestFilter;b.tx.generateMipmaps=false;b.T.value=b.tx;b.S.value.set(1/(b.w*4),1/h);
  const a=new Float32Array(h);for(let i=0;i<h;i++)a[i]=i;b.I=new TH.InstancedBufferAttribute(a,1);b.W=new WeakMap()},
// 원래 도형의 살을 그대로 나눠 쓰고, 마리 번호만 더한다
wrap=(b,g)=>{let w=b.W.get(g);if(!w){w=new TH.InstancedBufferGeometry();for(const k in g.attributes)w.setAttribute(k,g.attributes[k]);w.setAttribute('hI',b.I);w.setIndex(g.index);b.W.set(g,w);b.G.add(w)}w.instanceCount=b.c;return w},
mk=(key,kind,P,nb,w)=>{const b={key,kind,w,c:0,M:[],O:[],G:new Set(),T:{value:null},S:{value:new TH.Vector2()},t:0};let r=nb;P.forEach(o=>{const sk=!!o.isSkinnedMesh,U={hT:b.T,hS:b.S,hK:{value:sk?0:r++}},q=new TH.Mesh(undefined,conv(o.material,sk,U));q.userData.src=o;q.userData.herd=1;Object.defineProperty(q,'geometry',{get(){return wrap(b,q.userData.src.geometry)},set(){},configurable:true});q.frustumCulled=false;q.matrixAutoUpdate=false;q.renderOrder=o.renderOrder;q.castShadow=o.castShadow;q.receiveShadow=o.receiveShadow;if(o.castShadow)q.customDepthMaterial=deep(sk,U);q.visible=false;X.scene.add(q);b.M.push(q)});B.set(key,b);return b},
kill=b=>{for(const q of b.M){X.scene.remove(q);q.material.dispose();if(q.customDepthMaterial)q.customDepthMaterial.dispose()}loose(b);if(b.tx)b.tx.dispose();B.delete(b.key)};
Q.free=n=>{for(const b of[...B.values()])if(!n||b.kind===n)kill(b)};
const d0=H3.drop;H3.drop=ns=>{ns.forEach(Q.free);d0(ns)};const f0=H3.rigFree;if(f0)H3.rigFree=n=>{Q.free(n);f0(n)};
const walk=(o,P)=>{for(const c of o.children)if(c.visible){if(c.isMesh)P.push(c);if(c.children.length)walk(c,P)}},isO=m=>Array.isArray(m);
// 뒤집힌 조각(좌우를 거울처럼 접은 날개 따위)은 면의 안팎이 바뀌니 모으지 않는다
const flip=(o,r)=>{let s=1;for(let p=o;p&&p!==r;p=p.parent)s*=p.scale.x*p.scale.y*p.scale.z;return s<0};
let tick=0,hid=[],low=[];
const gather=()=>{tick++;const L=[];for(const kind in X.pool){const d=X.defs[kind];if(!d||d.fine||/^[a-z]+\d*:/.test(kind)&&!/^(lg|calam):/.test(kind))continue;for(const m of X.pool[kind]){if(!m.root.visible||m.gho||!m.skin)continue;const all=[],P=[];walk(m.root,all);let key=kind,sk=null,free=0;
  for(const o of all){const t=o.material;if(!t||isO(t)||!t.visible||o.isInstancedMesh||!o.geometry.index||o.isSkinnedMesh&&(sk&&sk!==o.skeleton||!o.skeleton.bones)||!can(t,!!o.isSkinnedMesh)||!o.isSkinnedMesh&&flip(o,m.root)){free++;continue}if(o.isSkinnedMesh)sk=o.skeleton;P.push(o);key+='|'+t.id+(o.isSkinnedMesh?'s':'r')+(o.userData.hg||(o.userData.hg=gid(o)))+(o.castShadow?1:0)}
  // 조각이 많은 몸(뼈로 합치지 않은 전설과 보스)은 혼자 나오니, 모으면 도리어 무겁다
  if(P.length&&P.length<=7)L.push([m,kind,key,P,sk,free])}}
 if(!L.length)return;
 for(const q of L){let b=B.get(q[2]);if(!b){const nb=q[4]?q[4].bones.length:0;b=mk(q[2],q[1],q[3],nb,nb+q[3].filter(o=>!o.isSkinnedMesh).length)}if(b.t!==tick){b.t=tick;b.O.length=0}b.O.push(q)}
 const e=X.cam.matrixWorldInverse.elements;
 for(const b of B.values()){if(b.t!==tick)continue;const O=b.O;b.c=O.length;grow(b,b.c);
  for(const q of O){const r=q[0].root;r.updateMatrixWorld();const p=r.matrixWorld.elements;q[6]=e[2]*p[12]+e[6]*p[13]+e[10]*p[14]}
  // 비치는 몸은 먼 것부터, 나머지는 가까운 것부터
  const s=b.M.some(q=>q.material.transparent)?1:-1;O.sort((x,y)=>s*(x[6]-y[6]));
  O.forEach((q,i)=>{const[m,,,P,sk]=q;let a=i*b.w*16;if(sk){const J=sk.bones;for(const j of J){let v=1;for(let p=j;p&&p!==m.root;p=p.parent)if(!p.visible){v=0;break}if(v)j.matrixWorld.toArray(b.A,a);else b.A.set(Z,a);a+=16}}for(const o of P)if(!o.isSkinnedMesh){o.matrixWorld.toArray(b.A,a);a+=16}for(const o of P){o.visible=false;hid.push(o)}if(!q[5]){m.root.visible=false;low.push(m.root)}});
  b.tx.needsUpdate=true;const S=O[0][3];b.M.forEach((q,i)=>{const o=S[i],t=o.material;q.userData.src=o;if(q.material.isMeshBasicMaterial){q.material.color.copy(t.color);q.material.opacity=t.opacity}q.visible=true})}Q.n=L.length;Q.b=B.size},
back=()=>{for(const o of hid)o.visible=true;for(const r of low)r.visible=true;hid.length=low.length=0;for(const b of B.values())if(b.t===tick)for(const q of b.M)q.visible=false;if(B.size>90)for(const b of[...B.values()])if(tick-b.t>600)kill(b)};
let gn=1;const GI=new WeakMap(),gid=o=>{const g=o.geometry;let i=GI.get(g);if(!i)GI.set(g,i='g'+gn++);return i};
const r0=R.render;R.render=function(s,c){if(!Q.on||s!==X.scene||c!==X.cam||s.overrideMaterial||!(window.LOOK&&LOOK.on))return r0.apply(this,arguments);try{c.updateMatrixWorld();gather()}catch(e){Q.on=0;console.error('모아 그리기',e)}try{return r0.apply(this,arguments)}finally{back()}}})();
