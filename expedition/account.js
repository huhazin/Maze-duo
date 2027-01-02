// 계정: 아이디와 비밀번호로 어느 기기에서나 이어 하기(마스터 2027-01-01 18:51). 「100층 미궁 원정대」의 전용 주소에만 들어간다
// 로그인과 비밀번호는 Firebase Auth가 맡고(이 파일은 비밀번호를 어디에도 남기지 않는다), 저장은 Firestore의 saves/{uid} 한 장에 통째로 둔다
// 저장을 잃지 않게: 올릴 때마다 「내가 마지막으로 본 서버의 판」일 때만 덮어쓴다(Firestore의 currentDocument). 그사이 다른 기기가 올렸으면 멈추고 첫 화면에서 묻는다. 서버의 것으로 바꿀 때는 이 기기의 것을 한 벌 남긴다(BAK)
// 올리는 것: 이름이 baekcheung-save로 시작하는 저장(관리자 캐릭터와 읽지 못한 저장은 뺌). 관리자 열쇠는 절대 올리지 않는다
(()=>{'use strict';
const CFG={apiKey:'AIzaSyCB-ivCeL6TfNN27cPCvUGs9bAF0Buj_MI',projectId:'migoon',mail:'@migoon.firebaseapp.com'},A=window.__acct||{};
const AU=A.auth||'https://identitytoolkit.googleapis.com/v1/accounts:',TK=A.token||'https://securetoken.googleapis.com/v1/token',FS=A.store||'https://firestore.googleapis.com/v1/projects/'+CFG.projectId+'/databases/(default)/documents/saves/';
const KEY='baekcheung-acct',BAK='baekcheung-acctbak',MAX=900000,EVERY=A.every||45000;
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
let me=null;try{me=JSON.parse(LS.get(KEY)||'null')}catch(e){}if(me&&!(me.uid&&me.rt))me=null;
let idTok='',idExp=0,lastUp='',busy=false,hold=false,told=false;
const keep=()=>LS.set(KEY,JSON.stringify(me));
const mine=k=>/^baekcheung-save/.test(k)&&!/-adm-|-bad/.test(k);
const sort=o=>{const q={};for(const k of Object.keys(o).sort())q[k]=o[k];return q},hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a,33)^c;b=Math.imul(b,31)+c|0}return s.length+':'+(a>>>0)+':'+(b>>>0)};
const pack=()=>{const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(mine(k))o[k]=localStorage.getItem(k)}}catch(e){}return sort(o)};
const unpack=o=>{const was=pack();if(Object.keys(was).length)LS.set(BAK,JSON.stringify({d:was,t:Date.now()}));try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(mine(k))localStorage.removeItem(k)}}catch(e){}for(const k in o)if(mine(k)&&typeof o[k]==='string')LS.set(k,o[k])};
const MSG={EMAIL_EXISTS:'이미 있는 아이디다. 다른 아이디를 쓰거나 「로그인」을 누르자.',INVALID_LOGIN_CREDENTIALS:'아이디나 비밀번호가 맞지 않는다.',EMAIL_NOT_FOUND:'아이디나 비밀번호가 맞지 않는다.',INVALID_PASSWORD:'아이디나 비밀번호가 맞지 않는다.',WEAK_PASSWORD:'비밀번호는 여섯 글자 이상이어야 한다.',INVALID_EMAIL:'아이디에 쓸 수 없는 글자가 있다.',TOO_MANY_ATTEMPTS_TRY_LATER:'너무 여러 번 틀렸다. 조금 뒤에 다시 하자.',USER_DISABLED:'쓸 수 없게 된 계정이다.',OPERATION_NOT_ALLOWED:'서버에서 아이디 로그인이 꺼져 있다.'};
const say=e=>{const c=String(e&&e.message||e).split(' ')[0].replace(/:$/,'');return MSG[c]||(/Failed to fetch|NetworkError|Load failed/.test(String(e&&e.message))?'서버에 닿지 못했다. 인터넷을 확인하자.':'잘 되지 않았다('+c.slice(0,40)+').')};
async function post(u,b,h){const r=await fetch(u,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},h),body:JSON.stringify(b)}),j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error&&(j.error.message||j.error.status)||'HTTP_'+r.status);return j}
const mailOf=id=>id.includes('@')?id:id+CFG.mail;
async function sign(id,pw,up){const j=await post(AU+(up?'signUp':'signInWithPassword')+'?key='+CFG.apiKey,{email:mailOf(id),password:pw,returnSecureToken:true});me={uid:j.localId,id,rt:j.refreshToken,t:0};idTok=j.idToken;idExp=Date.now()+(+j.expiresIn-120)*1000;keep()}
async function tok(){if(idTok&&Date.now()<idExp)return idTok;const r=await fetch(TK+'?key='+CFG.apiKey,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(me.rt)}),j=await r.json().catch(()=>({}));
  if(!r.ok){const c=j.error&&j.error.message||'';if(/TOKEN_EXPIRED|INVALID_REFRESH_TOKEN|USER_NOT_FOUND|USER_DISABLED/.test(c)){out();throw new Error('LOGIN_AGAIN')}throw new Error(c||'HTTP_'+r.status)}
  idTok=j.id_token;idExp=Date.now()+(+j.expires_in-120)*1000;if(j.refresh_token&&j.refresh_token!==me.rt){me.rt=j.refresh_token;keep()}return idTok}
async function pull(){const r=await fetch(FS+me.uid,{headers:{Authorization:'Bearer '+await tok()}});if(r.status===404)return{no:1,ut:''};const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error&&j.error.status||'HTTP_'+r.status);const f=j.fields||{};let d=null;try{d=JSON.parse(f.d.stringValue)}catch(e){}return d&&typeof d==='object'&&Object.keys(d).some(mine)?{d:sort(d),t:+(f.t&&f.t.integerValue)||0,ut:j.updateTime||''}:{no:1,ut:j.updateTime||''}}
// 서버의 판 c와 이 기기의 저장을 견준다. same 같다, mine 서버의 것은 내가 전에 올린 것, newer 이 기기는 그대로인데 서버만 나아갔다, both 둘 다 달라졌다
const judge=c=>{if(c.no)return'mine';const s=JSON.stringify(pack());if(JSON.stringify(c.d)===s)return'same';if((me.sts||[]).includes(c.t)||c.t&&c.t===me.t||c.ut&&c.ut===me.ut)return'mine';return s==='{}'||me.h&&me.h===hash(s)?'newer':'both'};
const seen=(c,s)=>{me.ut=c.ut;me.t=c.t||me.t||0;if(s!==undefined){lastUp=s;me.h=hash(s)}keep()};
async function push(keepalive,force){const s=JSON.stringify(pack());if(s==='{}')return'none';if(s===lastUp&&!force)return'same';if(s.length>MAX)throw new Error('TOO_BIG');
  if(!force){if(hold)return'hold';if(me.ut===undefined){const c=await pull(),j=judge(c);if(j==='newer'||j==='both'){hold=true;return'hold'}seen(c)}}
  const t=Date.now();me.sts=[...(me.sts||[]).slice(-7),t];keep();const q=force?'':me.ut?'?currentDocument.updateTime='+encodeURIComponent(me.ut):'?currentDocument.exists=false';
  const r=await fetch(FS+me.uid+q,{method:'PATCH',keepalive:!!keepalive&&s.length<20000,headers:{'Content-Type':'application/json',Authorization:'Bearer '+await tok()},body:JSON.stringify({fields:{d:{stringValue:s},t:{integerValue:String(t)},id:{stringValue:String(me.id).slice(0,40)}}})}),j=await r.json().catch(()=>({}));
  if(!r.ok){const c=j.error&&j.error.status||'HTTP_'+r.status;if(!force&&/FAILED_PRECONDITION|ALREADY_EXISTS|NOT_FOUND|ABORTED/.test(c)){const c=await pull(),v=judge(c);if(v==='newer'||v==='both'){hold=true;return'hold'}seen(c);return'retry'}throw new Error(c)}
  hold=told=false;seen({ut:j.updateTime||undefined,t},s);return'ok'}
function out(){me=null;idTok='';lastUp='';hold=told=false;LS.del(KEY);btn()}
// ── 화면 ──
const st=document.createElement('style');st.textContent='#acb{left:50%!important;right:auto!important;transform:translateX(-50%);white-space:nowrap}#acw{position:fixed;inset:0;z-index:99990;display:grid;place-items:center;background:#0009;padding:16px}#acw[hidden]{display:none}#acw,#acw *{box-sizing:border-box}#acw .bx{max-height:calc(100dvh - 32px);overflow-y:auto;width:min(100%,360px);background:#1a1420;border:1px solid #6b5a3a;border-radius:12px;padding:18px;color:#f6ecd8;font-size:15px;line-height:1.55;word-break:keep-all;text-wrap:pretty}@media(max-height:480px){#acw .bx{width:min(100%,600px)}#acw .r{position:sticky;bottom:-18px;background:#1a1420;padding:8px 0 12px}}#acw h2{margin:0 0 8px;font-size:18px;color:#ffe08a}#acw p{margin:6px 0}#acw label{display:block;margin:10px 0 0;font-size:13px;color:#cdbfa6}#acw input{display:block;width:100%;box-sizing:border-box;margin-top:4px;min-height:44px;padding:0 12px;border-radius:8px;border:1px solid #6b5a3a;background:#0e0a12;color:#fff;font-size:16px}#acw .r{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#acw button{flex:1 1 120px;min-height:44px;border-radius:8px;border:1px solid #6b5a3a;background:#2a2030;color:#f6ecd8;font-size:15px;font-weight:700}#acw button.p{background:#c8742a;border-color:#ffb86a;color:#1a0e04}#acw button:disabled{opacity:.5}#acw .e{color:#ff9a8a;min-height:1.5em}#act{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:99989;max-width:88vw;padding:8px 14px;border-radius:8px;background:#120c18e6;color:#ffe08a;font-size:14px;word-break:keep-all;text-align:center;pointer-events:none}';document.head.append(st);
const w=document.createElement('div');w.id='acw';w.hidden=true;w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');document.body.append(w);
for(const ev of['keydown','keyup','keypress','pointerdown','mousedown','touchstart','click','wheel'])w.addEventListener(ev,e=>e.stopPropagation());
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let tt=0;function toast(t){let e=document.getElementById('act');if(!e){e=document.createElement('div');e.id='act';document.body.append(e)}e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,4200)}
function box(h){w.innerHTML='<div class="bx">'+h+'</div>';w.hidden=false;const i=w.querySelector('input');if(i)i.focus({preventScroll:true})}
const close=()=>{w.hidden=true;w.innerHTML=''};
function openLogin(err){box('<h2>계정</h2><p>아이디와 비밀번호를 만들면 다른 기기에서도 하던 곳부터 이어서 할 수 있다.</p><p>로그인하면 들어온 때와 플레이한 시간이 기록되고, 게임을 만든 사람만 본다.</p><label>아이디<input id="acI" maxlength="20" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false"></label><label>비밀번호<input id="acP" type="password" maxlength="40" autocomplete="current-password"></label><p class="e" role="alert">'+esc(err||'')+'</p><div class="r"><button data-k="in" class="p">로그인</button><button data-k="up">새로 만들기</button><button data-k="x">닫기</button></div>')}
function openMe(msg){box('<h2>계정</h2><p><b>'+esc(me.id)+'</b>'+'(으)로 들어와 있다. 저장은 하는 동안 저절로 서버에 올라간다.</p><p>들어온 때와 플레이한 시간도 기록되고, 게임을 만든 사람만 본다.</p><p class="e" role="status">'+esc(msg||'')+'</p><div class="r"><button data-k="now" class="p">지금 올리기</button>'+(LS.get(BAK)?'<button data-k="bak">바꾸기 전 저장으로</button>':'')+'<button data-k="out">로그아웃</button><button data-k="x">닫기</button></div>')}
// 저장 안의 캐릭터를 한 줄씩
const who=d=>{const L=[];for(const k in d)try{const p=JSON.parse(d[k]);if(p&&p.lv>0)L.push((String(p.name||'이름 없음').slice(0,12))+' Lv.'+(p.lv|0)+(p.top>0?', '+(p.top|0)+'층까지':''))}catch(e){}return L.length?L.map(esc).join('<br>'):'캐릭터를 읽지 못했다'};
const when=t=>t?new Date(t).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}):'';
function openPick(c){box('<h2>어느 저장으로 할까</h2><p>서버의 저장과 이 기기의 저장이 서로 다르다. 고르지 않은 쪽은 덮어쓴다.</p><p><b>서버</b> '+esc(when(c.t))+'<br>'+who(c.d)+'</p><p><b>이 기기</b><br>'+who(pack())+'</p><div class="r"><button data-k="down" class="p">서버의 저장으로 이어 하기</button><button data-k="upl">이 기기의 저장을 올리기</button></div>');openPick.c=c}
const apply=c=>{unpack(c.d);hold=false;seen(c,JSON.stringify(pack()));toast('서버의 저장을 가져왔다.');setTimeout(()=>location.reload(),600)};
async function after(){const c=await pull(),loc=Object.keys(pack()).length;if(!c.no&&!loc)return apply(c);if(!c.no&&JSON.stringify(c.d)!==JSON.stringify(pack()))return openPick(c);seen(c);if(loc)await push();close();btn();toast(me.id+' 계정으로 들어왔다.')}
w.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||busy)return;const k=b.dataset.k;if(k==='x')return close();if(k==='vis')return openVisits();if(k==='vgo'){window.open('https://console.firebase.google.com/project/'+CFG.projectId+'/firestore/rules','_blank','noopener');return}
  if(k==='vcp'){const T=w.querySelector('#vsT');try{await navigator.clipboard.writeText(T.value)}catch(er){T.focus();T.select();try{document.execCommand('copy')}catch(e2){}}b.textContent='복사했다';return}
  if(k==='in'||k==='up'){const id=(w.querySelector('#acI').value||'').trim().toLowerCase(),pw=w.querySelector('#acP').value||'';if(!/^[a-z0-9_.-]{4,20}$/.test(id)&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(id))return openLogin('아이디는 영어 소문자와 숫자로 4~20자다.');if(pw.length<6)return openLogin('비밀번호는 여섯 글자 이상이어야 한다.');
    busy=true;for(const q of w.querySelectorAll('button'))q.disabled=true;try{await sign(id,pw,k==='up');await after()}catch(er){if(me&&String(er.message)==='PERMISSION_DENIED'){close();btn();toast('들어왔지만 서버가 저장을 받지 않는다. 개발팀에 알려 주자.')}else{if(!idTok)me=null;openLogin(say(er))}}busy=false;return}
  if(k==='out'){out();close();return toast('로그아웃했다. 이 기기의 저장은 그대로 있다.')}
  if(k==='now'){busy=true;try{lastUp='';let r=await push();if(r==='retry')r=await push();if(r==='hold'){const c=await pull();busy=false;return c.no?openMe():openPick(c)}openMe(r==='none'?'아직 올릴 저장이 없다.':'서버에 올렸다.')}catch(er){openMe(er.message==='TOO_BIG'?'저장이 너무 커서 올리지 못했다. 개발팀에 알려 주자.':say(er))}busy=false;return}
  if(k==='bak'){let c=null;try{c=JSON.parse(LS.get(BAK))}catch(er){}if(!c||!c.d)return openMe('남겨 둔 저장이 없다.');unpack(c.d);close();toast('서버의 것으로 바꾸기 전의 저장으로 되돌렸다.');setTimeout(()=>location.reload(),900);return}
  if(k==='down'){const c=openPick.c;close();return apply(c)}
  if(k==='upl'){busy=true;try{lastUp='';await push(false,true);close();btn();toast('이 기기의 저장을 서버에 올렸다.')}catch(er){openMe(say(er))}busy=false}});
// 첫 화면의 단추: 「저장 되돌리기」와 「관리자」 사이
let ab=null;function btn(){const o=document.getElementById('opn'),on=o&&!o.hidden&&o.querySelector('button.k.l');if(!on){if(ab){ab.remove();ab=null}return}if(!ab||!ab.isConnected){ab=document.createElement('button');ab.className='k';ab.id='acb';ab.addEventListener('click',e=>{e.stopPropagation();me?openMe():openLogin()});o.append(ab)}const t=me?me.id+' 계정':'로그인';if(ab.textContent!==t)ab.textContent=t}
new MutationObserver(btn).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});btn();
// 저절로: 켤 때 서버가 더 새것이면 가져오고, 하는 동안은 바뀐 것만 올린다
const title=()=>{const o=document.getElementById('opn');return!!(o&&!o.hidden)};
async function boot(){if(!me||busy||!w.hidden)return;try{const c=await pull(),v=judge(c);if(v==='same')seen(c,JSON.stringify(c.d));else if(v==='mine'){seen(c);hold=false}else if(title()){if(v==='newer')return apply(c);hold=true;openPick(c)}else hold=true}catch(e){if(e.message==='LOGIN_AGAIN')toast('다시 로그인해 주자.')}}
const tick=async k=>{if(!me||busy||!w.hidden)return;if(title()){if(hold)boot();return}try{const r=await push(k);if(r==='retry')await push(k);if(r==='hold'&&!told&&!k){told=true;toast('다른 기기에서 이 계정으로 더 나아간 저장이 있다. 이 기기의 저장은 서버에 올리지 않고 있으니, 첫 화면에서 어느 쪽으로 이어 할지 고르자.')}}catch(e){}};
setTimeout(boot,A.boot||1500);setInterval(tick,EVERY);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')tick(true)});
// ── 접속 기록 ── 마스터 2027-01-02 12:05: 누가 언제 들어와 얼마나 했는지. 로그인한 사람만, 들어온 때마다 [처음, 마지막, 플레이한 초]를 30일 동안 visits/{uid} 한 장에
// 게임 화면이 보이는 동안만 센다. 서버 규칙이 아직 없으면(403) 조용히 쉬고, 게임에는 아무 일도 없다
const VS=A.visits||FS.replace(/saves\/$/,'visits/'),VV=Object.assign({tick:15,first:60,every:120,gap:1800,days:30,poll:60},A.vv||{});let V=null,vOff='',vBusy=false;
const vName=()=>{try{const p=window.__game.P;return p?(p.adm?'관리자':String(p.name||'이름 없음').slice(0,12)+' Lv.'+(p.lv|0)):''}catch(e){return''}};
const vRead=j=>{let L=[];try{L=JSON.parse(j.fields.s.stringValue)}catch(e){}return(Array.isArray(L)?L:[]).filter(q=>Array.isArray(q)&&q.length>2&&q.every(Number.isFinite))};
async function vSend(last){if(!V||vBusy||vOff===me.uid)return;const q=V,H={Authorization:'Bearer '+await tok()};vBusy=true;try{
  if(!last||!q.L){const r=await fetch(VS+me.uid,{headers:H});if(r.status===403){vOff=me.uid;return}if(!r.ok&&r.status!==404)return;q.L=r.ok?vRead(await r.json()):[];
    // 껐다가 금방 다시 켠 것은 이어서 센다
    if(!q.in){const z=q.L[q.L.length-1];if(z&&q.a-z[1]<VV.gap*1000&&z[0]<q.a){q.a=z[0];q.s+=z[2]}q.in=1}}
  const L=q.L.filter(z=>z[0]!==q.a&&z[1]>Date.now()-VV.days*864e5).concat([[q.a,q.b,Math.round(q.s)]]).sort((a,b)=>a[0]-b[0]).slice(-200);
  const r=await fetch(VS+me.uid,{method:'PATCH',keepalive:!!last,headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify({fields:{id:{stringValue:String(me.id).slice(0,40)},n:{stringValue:vName()||q.n||''},s:{stringValue:JSON.stringify(L)}}})});
  if(r.status===403)vOff=me.uid;else if(r.ok){q.L=L;q.up=q.s;if(!LS.get('baekcheung-vst')&&!last){LS.set('baekcheung-vst','1');toast('들어온 때와 플레이 시간이 기록된다.')}}}catch(e){}finally{vBusy=false}}
setInterval(()=>{if(!me||title()||document.visibilityState==='hidden')return;const n=Date.now();if(!V||V.uid!==me.uid||n-V.b>VV.gap*1000)V={uid:me.uid,a:n,b:n,s:0,up:0};else{V.s+=Math.min(VV.tick*2,(n-V.b)/1000);V.b=n}V.n=vName()||V.n;if(V.s>=VV.first&&(!V.up||V.s-V.up>=VV.every))vSend()},VV.tick*1000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&me&&V&&V.uid===me.uid&&V.L&&V.s-V.up>20)vSend(true)});
// 보는 창(관리자 창의 「접속 기록」). 읽을 수 있는 것은 서버 규칙에 적힌 마스터의 계정뿐
const vMin=s=>{const m=Math.max(1,Math.round(s/60)),h=m/60|0;return(h?h+'시간'+(m%60?' ':''):'')+(m%60||!h?m%60+'분':'')},vDay=t=>new Date(t).toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'short'}),vHm=t=>new Date(t).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'});
const vRule=()=>"    match /visits/{uid} {\n      allow read, write: if request.auth != null && request.auth.uid == uid;\n      allow read: if request.auth != null && request.auth.uid == '"+String(me.uid).replace(/[^\w-]/g,'')+"';\n    }\n";
const vDocs=j=>(j.documents||[]).map(d=>({u:String(d.name||'').split('/').pop(),id:d.fields&&d.fields.id&&d.fields.id.stringValue||'?',n:d.fields&&d.fields.n&&d.fields.n.stringValue||'',L:vRead(d)})).filter(d=>d.L.length).sort((a,b)=>b.L[b.L.length-1][1]-a.L[a.L.length-1][1]),vOn=(q,now)=>now-q[1]<(VV.every+60)*1000;
const vGet=async()=>fetch(VS.replace(/\/$/,'')+'?pageSize=100',{headers:{Authorization:'Bearer '+await tok()}});
// 「접속 ○명」(coop.js의 #cop, 관리자에게만) 바로 밑에 사람마다 한 줄. 마스터 2027-01-02 12:29 「그 밑에 접속한 사람이랑 그 기록 언제 얼마나 했는지 바로 뜨게끔」. 누르면 전체 기록. 읽을 수 없는 계정(403)에는 안 보인다
let vL=null,vAt=0,vNo='',vFor='';
const vDayS=t=>{const d=new Date();d.setHours(0,0,0,0);const k=+d;return t>=k?'오늘':t>=k-864e5?'어제':new Date(t).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})};
function vStrip(){let e=document.getElementById('cov');const c=document.getElementById('cop');if(!me||!c||!c.offsetParent||vNo===me.uid){if(e)e.remove();return}
  const now=Date.now();if(vFor!==me.uid){vFor=me.uid;vL=null;vAt=0}
  if(now-vAt>VV.poll*1000&&document.visibilityState!=='hidden'){vAt=now;const u=me.uid;vGet().then(async q=>{if(q.status===403)vNo=u;else if(q.ok&&vFor===u)vL=vDocs(await q.json())}).catch(()=>{})}
  if(!vL){if(e)e.remove();return}
  if(!e){e=document.createElement('button');e.id='cov';e.type='button';e.setAttribute('aria-label','접속 기록 모두 보기');for(const k of['pointerdown','mousedown','touchstart'])e.addEventListener(k,q=>q.stopPropagation());e.addEventListener('click',q=>{q.stopPropagation();e.blur();openVisits()});c.parentNode.append(e)}
  // 마을 밖에서는 손가락이 지나가게 두고(움직이기), 캐릭터를 안 가리게 짧게
  const out=!window.__game.nvTown();if(e.out!==out){e.out=out;e.classList.toggle('out',out)}
  // 다른 사람을 먼저, 내 줄은 맨 끝에. 모두 셋까지
  const R=vL.filter(d=>d.u!==me.uid).slice(0,3),my=vL.find(d=>d.u===me.uid);if(R.length<3&&my)R.push(my);
  const h=R.map(d=>{let q=d.L[d.L.length-1];if(d.u===me.uid&&V&&V.L)q=[V.a,V.b,V.s];const on=vOn(q,now);if(out){const s=esc(d.id.length>8?d.id.slice(0,7)+'…':d.id);return'<span><b>'+s+'</b> '+(on?'<i>하는 중</i> ':vDayS(q[0])+' ')+vMin(q[2])+'</span>'}return'<span><b>'+esc(d.id)+(d.u===me.uid?'(나)':'')+'</b> '+(on?'<i>하는 중</i> ':vDayS(q[0])+' ')+vHm(q[0])+(on?'부터 ':', ')+vMin(q[2])+'</span>'}).join('')||'<span>아직 쌓인 기록이 없다</span>';
  if(e.v!==h){e.v=h;e.innerHTML=h}// 누운 화면처럼 아래에 자리가 없으면 접속 표시 위로
  const b=c.offsetTop+c.offsetHeight+4,H=e.offsetHeight,y=(b+H>c.parentNode.clientHeight-40?Math.max(4,c.offsetTop-H-26):b)+'px',x=c.offsetLeft+'px';if(e.style.top!==y)e.style.top=y;if(e.style.left!==x)e.style.left=x}
{const q=document.createElement('style');q.textContent='#app:has(#panel:not([hidden])) #cov{display:none}#cov{position:absolute;z-index:5;display:block;max-width:min(72vw,300px);min-height:32px;margin:0;padding:4px 8px;border:0;border-left:3px solid #ffe08a;border-radius:6px;background:#0e1a24c9;color:#f6ecd8;font:500 11px/1.55 "IBM Plex Sans KR",sans-serif;text-align:left}#cov span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#cov b{color:#ffe08a}#cov.out{pointer-events:none;max-width:164px}#cov i{font-style:normal;color:#9fe8a0}';document.head.append(q)}
setInterval(vStrip,500);
async function openVisits(){if(!me){openLogin('접속 기록은 마스터의 계정으로 로그인해야 보인다.');return}box('<h2>접속 기록</h2><p>불러오는 중이다.</p>');let j=null,st=0;try{const r=await vGet();st=r.status;if(r.ok)j=await r.json()}catch(e){}
  if(!j){if(st!==403)return box('<h2>접속 기록</h2><p>서버에 닿지 못했다. 잠시 뒤에 다시 열어 보자.</p><div class="r"><button data-k="vis" class="p">다시 열기</button><button data-k="x">닫기</button></div>');
    return box('<h2>접속 기록 켜기</h2><p>서버에 한 번만 붙여 넣으면 된다. 지금 <b>'+esc(me.id)+'</b> 계정만 기록을 보게 된다.</p><ol style="margin:8px 0;padding-left:20px"><li>「글 복사」를 누른다.</li><li>「서버 규칙 열기」를 누른다.</li><li><b>match /databases</b>로 시작하는 줄 바로 아래에 붙여 넣는다. 있던 글은 지우지 않는다.</li><li>「게시」를 누르고 여기로 돌아온다.</li></ol><textarea id="vsT" readonly rows="5" style="width:100%;font:12px/1.5 monospace;background:#0e0a12;color:#dfe;border:1px solid #6b5a3a;border-radius:8px;padding:8px;white-space:pre;overflow:auto">'+esc(vRule())+'</textarea><div class="r"><button data-k="vcp" class="p">글 복사</button><button data-k="vgo">서버 규칙 열기</button><button data-k="vis">다시 열기</button><button data-k="x">닫기</button></div>')}
  vOff=vNo='';const D=vL=vDocs(j),now=Date.now();
  box('<h2>접속 기록</h2>'+(D.length?D.map(d=>{const w=d.L.filter(q=>q[1]>now-7*864e5).reduce((a,q)=>a+q[2],0),on=vOn(d.L[d.L.length-1],now);return'<div style="margin-top:12px;border-top:1px solid #6b5a3a;padding-top:10px"><b style="color:#ffe08a">'+esc(d.id)+'</b> '+esc(d.n)+(on?' · <b style="color:#9fe8a0">하는 중</b>':'')+'<p style="font-size:13px;color:#cdbfa6">지난 7일 동안 '+(w?vMin(w):'안 함')+'</p>'+d.L.slice().reverse().slice(0,20).map(q=>'<p>'+vDay(q[0])+' '+vHm(q[0])+' ~ '+(vDay(q[0])===vDay(q[1])?'':vDay(q[1])+' ')+vHm(q[1])+'<br><b>'+vMin(q[2])+'</b> 플레이</p>').join('')+'</div>'}).join(''):'<p>아직 쌓인 기록이 없다. 로그인한 사람이 1분 넘게 하면 여기에 나온다.</p>')+'<p style="font-size:13px;color:#cdbfa6">로그인한 사람만, 30일 동안 남는다.<br>게임 화면을 켜 둔 시간을 센 것이다.</p><div class="r"><button data-k="vis" class="p">새로 보기</button><button data-k="x">닫기</button></div>')}
window.__acctApi={visits:openVisits,tick,hold:()=>hold,me:()=>me&&{id:me.id,t:me.t},push:()=>push(),pull:()=>pull()};
})();
