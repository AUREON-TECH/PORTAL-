/* PORTAL X — conteúdo privado só do Raphael.
   A casca pública não carrega valores/nomes: busca o HTML em portal_pages
   com a sessão do dono; o RLS do servidor decide quem recebe. */
(function(){
  var appId = document.currentScript && document.currentScript.dataset.appId;
  var API='https://veznreiamwstlulkpocz.supabase.co';
  var APIKEY='sb_publishable_7ukoyUiZh73XRZxzBDhqjw_OsvJ8_JB';
  var OWNER_EMAILS=['raphaelbueno@gmail.com','raphaelbueno.captacao@gmail.com','aureonsaassuporte@gmail.com'];
  function session(){try{return JSON.parse(localStorage.getItem('portal-x-session-v1')||sessionStorage.getItem('portal-x-session-v1')||'null')}catch(e){return null}}
  function block(msg){
    document.documentElement.innerHTML='<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acesso restrito · PORTAL X</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#050505;color:#fff;font-family:system-ui,Arial,sans-serif;padding:24px;box-sizing:border-box"><main style="max-width:420px;text-align:center;border:1px solid #d2a35b55;border-radius:20px;padding:36px 28px;background:#0d0d0d"><div style="font-size:44px">🔒</div><h1 style="font-size:24px">Acesso restrito</h1><p style="color:#cfcfcf;line-height:1.55">'+msg+'</p><a href="https://aureon-tech.github.io/PORTAL-/" style="display:inline-block;background:#d2a35b;color:#111;font-weight:700;text-decoration:none;padding:14px 26px;border-radius:999px">← Voltar ao PORTAL X</a></main></body>';
  }
  var s=session();
  if(!appId||!s||!s.access_token){block('Este espaço é só do Raphael.<br>Se você caiu aqui por engano, volta ao PORTAL X — seus aplicativos estão lá.');return;}
  fetch(API+'/auth/v1/user',{headers:{apikey:APIKEY,Authorization:'Bearer '+s.access_token},cache:'no-store'})
    .then(function(r){if(!r.ok)throw 0;return r.json()})
    .then(function(u){
      if(OWNER_EMAILS.indexOf(String(u.email||'').toLowerCase())===-1)throw 0;
      return fetch(API+'/rest/v1/portal_pages?select=html&app_id=eq.'+encodeURIComponent(appId),{headers:{apikey:APIKEY,Authorization:'Bearer '+s.access_token},cache:'no-store'});
    })
    .then(function(r){if(!r.ok)throw 0;return r.json()})
    .then(function(rows){
      if(!rows||!rows[0]||!rows[0].html){block('Este conteúdo ainda não foi ligado no servidor.<br>Raphael: abre o PORTAL X logado e toca em “Proteger dados agora” no CONTROL (passo único, só você).');return;}
      document.open();document.write(rows[0].html);document.close();
    })
    .catch(function(){block('Este espaço é só do Raphael.<br>Se você caiu aqui por engano, volta ao PORTAL X — seus aplicativos estão lá.');});
})();
