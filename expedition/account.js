// 계정: 아이디와 비밀번호로 어느 기기에서나 이어 하기(마스터 2027-01-01 18:51). 「100층 미궁 원정대」의 전용 주소에만 들어간다
// 로그인과 비밀번호는 Firebase Auth가 맡고(이 파일은 비밀번호를 어디에도 남기지 않는다), 저장은 Firestore의 saves/{uid} 한 장에 통째로 둔다
// 올리는 것: 이름이 baekcheung-save로 시작하는 저장(관리자 캐릭터와 읽지 못한 저장은 뺌). 관리자 열쇠는 절대 올리지 않는다
(()=>{'use strict';
const CFG={apiKey:'AIzaSyCB-ivCeL6TfNN27cPCvUGs9bAF0Buj_MI',projectId:'migoon',mail:'@migoon.firebaseapp.com'},A=window.__acct||{};
const AU=A.auth||'https://identitytoolkit.googleapis.com/v1/accounts:',TK=A.token||'https://securetoken.googleapis.com/v1/token',FS=A.store||'https://firestore.googleapis.com/v1/projects/'+CFG.projectId+'/databases/(default)/documents/saves/';
const KEY='baekcheung-acct',MAX=900000,EVERY=A.every||45000;
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
let me=null;try{me=JSON.parse(LS.get(KEY)||'null')}catch(e){}if(me&&!(me.uid&&me.rt))me=null;
let idTok='',idExp=0,lastUp='',busy=false;
const keep=()=>LS.set(KEY,JSON.stringify(me));
const mine=k=>/^baekcheung-save/.test(k)&&!/-adm-|-bad/.test(k);
const pack=()=>{const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(mine(k))o[k]=localStorage.getItem(k)}}catch(e){}return o};
const unpack=o=>{try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(mine(k))localStorage.removeItem(k)}}catch(e){}for(const k in o)if(mine(k)&&typeof o[k]==='string')LS.set(k,o[k])};
const MSG={EMAIL_EXISTS:'이미 있는 아이디다. 다른 아이디를 쓰거나 「로그인」을 누르자.',INVALID_LOGIN_CREDENTIALS:'아이디나 비밀번호가 맞지 않는다.',EMAIL_NOT_FOUND:'아이디나 비밀번호가 맞지 않는다.',INVALID_PASSWORD:'아이디나 비밀번호가 맞지 않는다.',WEAK_PASSWORD:'비밀번호는 여섯 글자 이상이어야 한다.',INVALID_EMAIL:'아이디에 쓸 수 없는 글자가 있다.',TOO_MANY_ATTEMPTS_TRY_LATER:'너무 여러 번 틀렸다. 조금 뒤에 다시 하자.',USER_DISABLED:'쓸 수 없게 된 계정이다.',OPERATION_NOT_ALLOWED:'서버에서 아이디 로그인이 꺼져 있다.'};
const say=e=>{const c=String(e&&e.message||e).split(' ')[0].replace(/:$/,'');return MSG[c]||(/Failed to fetch|NetworkError|Load failed/.test(String(e&&e.message))?'서버에 닿지 못했다. 인터넷을 확인하자.':'잘 되지 않았다('+c.slice(0,40)+').')};
async function post(u,b,h){const r=await fetch(u,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},h),body:JSON.stringify(b)}),j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error&&(j.error.message||j.error.status)||'HTTP_'+r.status);return j}
const mailOf=id=>id.includes('@')?id:id+CFG.mail;
async function sign(id,pw,up){const j=await post(AU+(up?'signUp':'signInWithPassword')+'?key='+CFG.apiKey,{email:mailOf(id),password:pw,returnSecureToken:true});me={uid:j.localId,id,rt:j.refreshToken,t:0};idTok=j.idToken;idExp=Date.now()+(+j.expiresIn-120)*1000;keep()}
async function tok(){if(idTok&&Date.now()<idExp)return idTok;const r=await fetch(TK+'?key='+CFG.apiKey,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(me.rt)}),j=await r.json().catch(()=>({}));
  if(!r.ok){const c=j.error&&j.error.message||'';if(/TOKEN_EXPIRED|INVALID_REFRESH_TOKEN|USER_NOT_FOUND|USER_DISABLED/.test(c)){out();throw new Error('LOGIN_AGAIN')}throw new Error(c||'HTTP_'+r.status)}
  idTok=j.id_token;idExp=Date.now()+(+j.expires_in-120)*1000;if(j.refresh_token&&j.refresh_token!==me.rt){me.rt=j.refresh_token;keep()}return idTok}
async function pull(){const r=await fetch(FS+me.uid,{headers:{Authorization:'Bearer '+await tok()}});if(r.status===404)return null;const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error&&j.error.status||'HTTP_'+r.status);const f=j.fields||{};let d=null;try{d=JSON.parse(f.d.stringValue)}catch(e){}return d&&typeof d==='object'?{d,t:+(f.t&&f.t.integerValue)||0}:null}
async function push(keepalive){const d=pack(),s=JSON.stringify(d);if(!Object.keys(d).length)return'none';if(s===lastUp)return'same';if(s.length>MAX)throw new Error('TOO_BIG');const t=Date.now();
  const r=await fetch(FS+me.uid,{method:'PATCH',keepalive:!!keepalive&&s.length<60000,headers:{'Content-Type':'application/json',Authorization:'Bearer '+await tok()},body:JSON.stringify({fields:{d:{stringValue:s},t:{integerValue:String(t)},id:{stringValue:String(me.id).slice(0,40)}}})});
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error&&j.error.status||'HTTP_'+r.status)}lastUp=s;me.t=t;keep();return'ok'}
function out(){me=null;idTok='';lastUp='';LS.del(KEY);btn()}
// ── 화면 ──
const st=document.createElement('style');st.textContent='#acb{left:50%!important;right:auto!important;transform:translateX(-50%);white-space:nowrap}#acw{position:fixed;inset:0;z-index:99990;display:grid;place-items:center;background:#0009;padding:16px}#acw[hidden]{display:none}#acw,#acw *{box-sizing:border-box}#acw .bx{width:min(100%,360px);background:#1a1420;border:1px solid #6b5a3a;border-radius:12px;padding:18px;color:#f6ecd8;font-size:15px;line-height:1.55;word-break:keep-all;text-wrap:pretty}#acw h2{margin:0 0 8px;font-size:18px;color:#ffe08a}#acw p{margin:6px 0}#acw label{display:block;margin:10px 0 0;font-size:13px;color:#cdbfa6}#acw input{display:block;width:100%;box-sizing:border-box;margin-top:4px;min-height:44px;padding:0 12px;border-radius:8px;border:1px solid #6b5a3a;background:#0e0a12;color:#fff;font-size:16px}#acw .r{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#acw button{flex:1 1 120px;min-height:44px;border-radius:8px;border:1px solid #6b5a3a;background:#2a2030;color:#f6ecd8;font-size:15px;font-weight:700}#acw button.p{background:#c8742a;border-color:#ffb86a;color:#1a0e04}#acw button:disabled{opacity:.5}#acw .e{color:#ff9a8a;min-height:1.5em}#act{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:99989;max-width:88vw;padding:8px 14px;border-radius:8px;background:#120c18e6;color:#ffe08a;font-size:14px;word-break:keep-all;text-align:center;pointer-events:none}';document.head.append(st);
const w=document.createElement('div');w.id='acw';w.hidden=true;w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');document.body.append(w);
for(const ev of['keydown','keyup','keypress','pointerdown','mousedown','touchstart','click','wheel'])w.addEventListener(ev,e=>e.stopPropagation());
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let tt=0;function toast(t){let e=document.getElementById('act');if(!e){e=document.createElement('div');e.id='act';document.body.append(e)}e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,4200)}
function box(h){w.innerHTML='<div class="bx">'+h+'</div>';w.hidden=false;const i=w.querySelector('input');if(i)i.focus({preventScroll:true})}
const close=()=>{w.hidden=true;w.innerHTML=''};
function openLogin(err){box('<h2>계정</h2><p>아이디와 비밀번호를 만들면 다른 기기에서도 하던 곳부터 이어서 할 수 있다.</p><label>아이디<input id="acI" maxlength="20" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false"></label><label>비밀번호<input id="acP" type="password" maxlength="40" autocomplete="current-password"></label><p class="e" role="alert">'+esc(err||'')+'</p><div class="r"><button data-k="in" class="p">로그인</button><button data-k="up">새로 만들기</button><button data-k="x">닫기</button></div>')}
function openMe(msg){box('<h2>계정</h2><p><b>'+esc(me.id)+'</b>'+'(으)로 들어와 있다. 저장은 하는 동안 저절로 서버에 올라간다.</p><p class="e" role="status">'+esc(msg||'')+'</p><div class="r"><button data-k="now" class="p">지금 올리기</button><button data-k="out">로그아웃</button><button data-k="x">닫기</button></div>')}
function openPick(c){box('<h2>어느 저장으로 할까</h2><p>서버에도 저장이 있고, 이 기기에도 저장이 있다. 하나를 고르면 다른 하나는 덮어쓴다.</p><div class="r"><button data-k="down" class="p">서버의 저장으로 이어 하기</button><button data-k="upl">이 기기의 저장을 올리기</button></div>');openPick.c=c}
const apply=c=>{unpack(c.d);me.t=c.t;keep();lastUp=JSON.stringify(pack());toast('서버의 저장을 가져왔다.');setTimeout(()=>location.reload(),600)};
async function after(){const c=await pull(),loc=Object.keys(pack()).length;if(c&&loc&&JSON.stringify(c.d)!==JSON.stringify(pack()))return openPick(c);if(c&&!loc)return apply(c);if(loc){await push()}close();btn();toast(me.id+' 계정으로 들어왔다.')}
w.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||busy)return;const k=b.dataset.k;if(k==='x')return close();
  if(k==='in'||k==='up'){const id=(w.querySelector('#acI').value||'').trim().toLowerCase(),pw=w.querySelector('#acP').value||'';if(!/^[a-z0-9_.-]{4,20}$/.test(id)&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(id))return openLogin('아이디는 영어 소문자와 숫자로 4~20자다.');if(pw.length<6)return openLogin('비밀번호는 여섯 글자 이상이어야 한다.');
    busy=true;for(const q of w.querySelectorAll('button'))q.disabled=true;try{await sign(id,pw,k==='up');await after()}catch(er){if(me&&String(er.message)==='PERMISSION_DENIED'){close();btn();toast('들어왔지만 서버가 저장을 받지 않는다. 개발팀에 알려 주자.')}else{if(!idTok)me=null;openLogin(say(er))}}busy=false;return}
  if(k==='out'){out();close();return toast('로그아웃했다. 이 기기의 저장은 그대로 있다.')}
  if(k==='now'){busy=true;try{lastUp='';const r=await push();openMe(r==='none'?'아직 올릴 저장이 없다.':'서버에 올렸다.')}catch(er){openMe(er.message==='TOO_BIG'?'저장이 너무 커서 올리지 못했다. 개발팀에 알려 주자.':say(er))}busy=false;return}
  if(k==='down'){const c=openPick.c;close();return apply(c)}
  if(k==='upl'){busy=true;try{lastUp='';await push();close();btn();toast('이 기기의 저장을 서버에 올렸다.')}catch(er){openMe(say(er))}busy=false}});
// 첫 화면의 단추: 「저장 되돌리기」와 「관리자」 사이
let ab=null;function btn(){const o=document.getElementById('opn'),on=o&&!o.hidden&&o.querySelector('button.k.l');if(!on){if(ab){ab.remove();ab=null}return}if(!ab||!ab.isConnected){ab=document.createElement('button');ab.className='k';ab.id='acb';ab.addEventListener('click',e=>{e.stopPropagation();me?openMe():openLogin()});o.append(ab)}const t=me?me.id+' 계정':'로그인';if(ab.textContent!==t)ab.textContent=t}
new MutationObserver(btn).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});btn();
// 저절로: 켤 때 서버가 더 새것이면 가져오고, 하는 동안은 바뀐 것만 올린다
async function boot(){if(!me)return;try{const c=await pull();if(c&&c.t>(me.t||0)&&JSON.stringify(c.d)!==JSON.stringify(pack())){const o=document.getElementById('opn');if(o&&!o.hidden)return apply(c);return toast('다른 기기에서 더 나아간 저장이 있다. 첫 화면에서 가져온다.')}if(c)lastUp=JSON.stringify(c.d)}catch(e){if(e.message==='LOGIN_AGAIN')toast('다시 로그인해 주자.')}}
const tick=async k=>{if(!me||busy||!w.hidden)return;const o=document.getElementById('opn');if(o&&!o.hidden)return;try{await push(k)}catch(e){}};
setTimeout(boot,A.boot||1500);setInterval(tick,EVERY);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')tick(true)});
window.__acctApi={me:()=>me&&{id:me.id,t:me.t},push:()=>push(),pull:()=>pull()};
})();
