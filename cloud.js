(()=>{
  const root='https://malxzfopcrtmxhhzuojj.supabase.co';
  const apikey='sb_publishable_iOU0LvlMswhN4hR7w5csbg_5hgp6lx1';
  const $=id=>document.getElementById(id), sk='kh_account_v2';
  const msg=text=>$('cloudInfo').textContent=text;
  let busy=false;
  async function request(path,body,token){
    const headers={apikey,'Content-Type':'application/json'};
    if(token)headers.Authorization='Bearer '+token;
    const res=await fetch(root+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
    if(!res.ok)throw Error(String(res.status));
    return res.status===204?null:res.json();
  }
  function remember(s){
    localStorage.setItem(sk,JSON.stringify({access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at}));
  }
  const session=()=>KH.read(sk,null);
  function status(){
    $('credentials').hidden=!!session();
    $('disconnect').hidden=!session();
    if(!session())msg('개인 일정 · 이 기기에 저장');
  }
  async function pull(){
    if(busy||!session())return;
    busy=true;
    try{
      await navigator.locks.request('kh-private-v2',async()=>{
        let s=session();if(!s)return;
        if(s.expires_at<Date.now()/1000+90){
          s=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:s.refresh_token});
          if(!session())return;
          remember(s);
        }
        const token=s.access_token;
        const rows=KH.read(KH.key,[]);
        const sync=items=>request('/rest/v1/rpc/kh_merge_v2',{items},token);
        const marker='kh_seed_loaded_v2';
        if(!localStorage.getItem(marker)){
          const remote=await sync([]);
          const initial=await request('/rest/v1/kh_initial_v2?select=id,value',null,token);
          const skip=new Set([...remote,...rows].map(e=>e.id));
          for(const e of initial)if(!skip.has(e.id))rows.push({...e,stamp:1});
        }
        const remote=await sync(rows);
        if(session()?.access_token!==token)return;
        KH.merge(remote.map(({id,stamp,value})=>({id,stamp,value})));
        localStorage.setItem(marker,'1');
        msg('개인 일정 동기화 · '+new Date().toLocaleTimeString('ko-KR'));
      });
    }catch(err){msg('개인 일정 동기화 실패 · 이 기기에 보관 중 · 연결과 로그인을 확인하세요')}
    finally{busy=false;status()}
  }
  $('credentials').onsubmit=async ev=>{
    ev.preventDefault();
    const signup=ev.submitter.id==='signup';
    const email=$('loginEmail').value.trim(),password=$('loginPass').value;
    $('loginPass').value='';
    msg('인증 확인 중…');
    try{
      const s=await request('/auth/v1/'+(signup?'signup':'token?grant_type=password'),{email,password});
      if(!s?.access_token){msg('이메일에서 가입을 확인한 뒤 로그인하세요.');return}
      await request('/rest/v1/rpc/kh_merge_v2',{items:[]},s.access_token);
      remember(s);status();await pull();
    }catch(err){msg('인증 실패 · 가입 확인 메일, 계정과 비밀번호를 확인하세요.')}
  };
  $('disconnect').onclick=async()=>{
    if(!confirm('이 기기의 동기화를 중지할까요? 기존 일정과 백업은 이 기기에 남습니다.'))return;
    const s=session();
    localStorage.removeItem(sk);status();
    if(s)try{await request('/auth/v1/logout?scope=local',{},s.access_token)}catch{}
  };
  const hash=new URLSearchParams(location.hash.slice(1));
  if(hash.has('access_token')||hash.has('error')){
    history.replaceState(null,'',location.pathname);
    $('cloudBox').open=true;
    $('cloudHint').textContent=hash.has('error')?'만료된 링크입니다. 다시 확인해 주세요.':'이메일 확인 완료 · 각 기기에서 로그인하세요.';
  }
  $('syncBtn').addEventListener('click',pull);
  window.addEventListener('kh-saved',()=>setTimeout(pull,500));
  window.addEventListener('online',pull);
  window.addEventListener('focus',pull);
  window.addEventListener('storage',e=>{if(e.key===sk)status()});
  setInterval(()=>{if(!document.hidden)pull()},60000);
  status();pull();
})();