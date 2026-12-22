/* PORTAL X — gate de administrador (22/12/2026, ordem do Raphael).
   Apps só do Raphael: LX STRATEGIC, DIÁRIO DE BORDO, ATLAS, PERFIL X,
   TERMÔMETRO DA EQUIPE, NEXUS e COMISSÃO X.
   Equipe (mesmo aprovada) e visitante sem login não abrem por link direto:
   só entra quem está logado no PORTAL X com a conta de administrador.
   A sessão é a mesma do portal (mesma origem aureon-tech.github.io). */
(function () {
  var OWNER_EMAILS = ['raphaelbueno@gmail.com', 'raphaelbueno.captacao@gmail.com', 'aureonsaassuporte@gmail.com'];
  var API = 'https://veznreiamwstlulkpocz.supabase.co';
  var APIKEY = 'sb_publishable_7ukoyUiZh73XRZxzBDhqjw_OsvJ8_JB';
  var SESSION_KEY = 'portal-x-session-v1';

  // Esconde tudo até confirmar que é o administrador.
  var style = document.createElement('style');
  style.id = 'admin-gate-style';
  style.textContent = 'html{visibility:hidden!important}';
  (document.head || document.documentElement).appendChild(style);

  function reveal() {
    var s = document.getElementById('admin-gate-style');
    if (s) s.remove();
    document.documentElement.style.visibility = '';
  }

  function block() {
    function draw() {
      document.title = 'Acesso restrito · PORTAL X';
      document.body.innerHTML =
        '<main style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#050505;color:#fff;font-family:system-ui,Arial,sans-serif;padding:24px;box-sizing:border-box">' +
        '<section style="max-width:420px;width:100%;text-align:center;border:1px solid #d2a35b55;border-radius:20px;padding:36px 28px;background:#0d0d0d">' +
        '<div style="font-size:44px;line-height:1">🔒</div>' +
        '<h1 style="font-size:24px;margin:18px 0 10px">Acesso restrito</h1>' +
        '<p style="color:#cfcfcf;line-height:1.55;margin:0 0 24px">Este aplicativo é só do administrador.<br>Entre no PORTAL X com a conta do Raphael para abrir.</p>' +
        '<a href="https://aureon-tech.github.io/PORTAL-/" style="display:inline-block;background:#d2a35b;color:#111;font-weight:700;text-decoration:none;padding:14px 26px;border-radius:999px">Ir para o PORTAL X</a>' +
        '</section></main>';
      reveal();
    }
    if (document.body) draw();
    else document.addEventListener('DOMContentLoaded', draw);
  }

  function savedSession() {
    var stores = [];
    try { stores.push(localStorage); } catch (e) {}
    try { stores.push(sessionStorage); } catch (e) {}
    for (var i = 0; i < stores.length; i++) {
      try {
        var saved = JSON.parse(stores[i].getItem(SESSION_KEY) || 'null');
        if (saved && saved.access_token) return saved;
      } catch (e) {}
    }
    return null;
  }

  function jwtPayload(token) {
    try {
      var part = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(part + '='.repeat((4 - part.length % 4) % 4)));
    } catch (e) { return null; }
  }

  var session = savedSession();
  if (!session) { block(); return; }
  var payload = jwtPayload(session.access_token);
  var email = String((session.user && session.user.email) || (payload && payload.email) || '').trim().toLowerCase();
  if (OWNER_EMAILS.indexOf(email) === -1) { block(); return; }
  if (payload && payload.exp && payload.exp * 1000 < Date.now()) { block(); return; }

  // Confirma o token no servidor: sessão forjada no aparelho não passa.
  // Sem rede, vale a conferência local acima (dono não fica barrado offline).
  fetch(API + '/auth/v1/user', {
    headers: { apikey: APIKEY, Authorization: 'Bearer ' + session.access_token }
  }).then(function (r) {
    if (r.ok) return r.json().then(function (u) {
      var serverEmail = String((u && u.email) || '').trim().toLowerCase();
      if (OWNER_EMAILS.indexOf(serverEmail) !== -1) reveal(); else block();
    });
    block();
  }).catch(function () { reveal(); });
})();
