/* PORTAL X — gate de administrador (22/12/2026, ordem do Raphael).
   Apps só do Raphael: LX STRATEGIC, DIÁRIO DE BORDO, ATLAS, PERFIL X,
   TERMÔMETRO DA EQUIPE, NEXUS e COMISSÃO X.
   Equipe (mesmo aprovada) e visitante sem login não abrem por link direto.
   Ordem de 02/01/2027: Paulo Victor, Felipe Ribeiro e Josyene Freitas têm
   acesso completo a todos os aplicativos — entram aqui com a própria conta
   aprovada/ativa no CONTROL. CONTROL continua só do Raphael.
   A sessão é a mesma do portal (mesma origem aureon-tech.github.io). */
(function () {
  var OWNER_EMAILS = ['raphaelbueno@gmail.com', 'raphaelbueno.captacao@gmail.com', 'aureonsaassuporte@gmail.com'];
  var FULL_ACCESS_PEOPLE = [
    { emails: ['pauloportal@gmail.com'], usernames: ['paulo.victor', 'paulovictor', 'paulo'], names: ['paulo victor'] },
    { emails: ['felipeportal@gmail.com'], usernames: ['felipe.ribeiro', 'feliperibeiro', 'felipe'], names: ['felipe ribeiro'] },
    { emails: ['josyeneportal@gmail.com'], usernames: ['josyene', 'josyene.freitas', 'josyenefreitas', 'josyene.aparecida', 'josi'], names: ['josyene freitas', 'josyene aparecida de freitas', 'josyene aparecida', 'josiane freitas'] }
  ];
  function foldPerson(v) {
    return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
  }
  function isFullAccessIdentity(email, name) {
    email = String(email || '').trim().toLowerCase();
    name = foldPerson(name);
    var username = email.split('@')[0];
    var isAureonmail = /@aureonmail(\.invalid)?$/.test(email);
    return FULL_ACCESS_PEOPLE.some(function (p) {
      return p.emails.indexOf(email) !== -1 ||
        (isAureonmail && p.usernames.indexOf(username) !== -1) ||
        (name && p.names.indexOf(name) !== -1);
    });
  }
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
        '<p style="color:#cfcfcf;line-height:1.55;margin:0 0 24px">Este espaço é só do Raphael (e de quem ele liberou com acesso completo).<br>Se você caiu aqui por engano, volta ao PORTAL X — seus aplicativos estão lá.</p>' +
        '<a href="https://aureon-tech.github.io/PORTAL-/" style="display:inline-block;background:#d2a35b;color:#111;font-weight:700;text-decoration:none;padding:14px 26px;border-radius:999px">← Voltar ao PORTAL X</a>' +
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
  var metaName = (session.user && session.user.user_metadata && session.user.user_metadata.display_name) ||
    (payload && payload.user_metadata && payload.user_metadata.display_name) || '';
  var isOwner = OWNER_EMAILS.indexOf(email) !== -1;
  if (!isOwner && !isFullAccessIdentity(email, metaName)) { block(); return; }
  if (payload && payload.exp && payload.exp * 1000 < Date.now()) { block(); return; }

  // Confirma o token no servidor: sessão forjada no aparelho não passa.
  // Acesso completo ainda confere a conta aprovada/ativa no CONTROL
  // (portal_members). Sem rede, vale a conferência local acima.
  var headers = { apikey: APIKEY, Authorization: 'Bearer ' + session.access_token };
  fetch(API + '/auth/v1/user', { headers: headers }).then(function (r) {
    if (!r.ok) { block(); return null; }
    return r.json();
  }).then(function (u) {
    if (!u) return;
    var serverEmail = String(u.email || '').trim().toLowerCase();
    if (OWNER_EMAILS.indexOf(serverEmail) !== -1) { reveal(); return; }
    return fetch(API + '/rest/v1/portal_members?select=display_name,email,active,user_id', { headers: headers })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        var own = (rows || []).filter(function (m) { return m.active && m.user_id === u.id; })[0];
        if (own && isFullAccessIdentity(own.email || serverEmail, own.display_name)) reveal();
        else block();
      });
  }).catch(function () { reveal(); });
})();
