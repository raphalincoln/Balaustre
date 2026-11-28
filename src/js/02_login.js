// ════════════════════════════════════════════════════════════════
// LOJAS NO LOGIN
// ════════════════════════════════════════════════════════════════
async function carregarLojasLogin() {
  const sel = document.getElementById('l-loja');
  sel.innerHTML = '<option value="">— Selecione a Loja —</option>';
  LOJAS_FIXAS.forEach(l => {
    const o = document.createElement('option'); o.value = l.id; o.textContent = l.nome; sel.appendChild(o);
  });
  if (DB_CONFIGURED) {
    try {
      const { data } = await db.from('lojas').select('id,nome').eq('oculta', false).order('nome');
      if (data && data.length > 0) {
        sel.innerHTML = '<option value="">— Selecione a Loja —</option>';
        data.forEach(l => { const o = document.createElement('option'); o.value = l.id; o.textContent = l.nome; sel.appendChild(o); });
      }
    } catch(e) {}
  }
}

// ════════════════════════════════════════════════════════════════
// LOGIN / LOGOUT
// ════════════════════════════════════════════════════════════════
async function doLogin() {
  const nome  = document.getElementById('l-user').value.trim();
  const senha = document.getElementById('l-pass').value;
  const err   = document.getElementById('l-err');
  if (!nome)  { err.textContent = 'Informe seu nome, Ir.·.'; return; }
  if (!senha) { err.textContent = 'Informe a senha, Ir.·.'; return; }

  let user = null;

  // v019: a senha é conferida no banco (função login); ela nunca vem para o navegador.
  err.textContent = 'Verificando...';
  try {
    const { data, error } = await criarCliente(null).rpc('login', { p_nome: nome, p_senha: senha });
    if (error) throw error;
    if (data && data.token) {
      db = criarCliente(data.token);
      user = data.usuario;
    }
  } catch (e) {
    err.textContent = 'Falha de conexão com o banco. Tente novamente.';
    console.error('login', e);
    return;
  }
  err.textContent = '';

  if (!user) {
    err.textContent = 'Usuário ou senha inválidos. Que a Luz te ilumine, Ir.·.';
    document.getElementById('l-pass').value = ''; return;
  }

  await carregarUserLojas(user, user.loja_principal_id || null);
}

async function carregarUserLojas(user, lojaIdInicial) {
  let lojas = [];
  const isAdmGeral = user.perfil === PERFIL.ADM_GERAL;

  if (DB_CONFIGURED) {
    try {
      if (isAdmGeral) {
        // Admin Geral vê todas as lojas
        const { data } = await db.from('lojas').select('*').eq('oculta', false).order('nome');
        if (data) lojas = data;
      } else {
        // Demais perfis: apenas as lojas vinculadas
        const { data } = await db.from('usuario_lojas').select('loja_id, lojas(*)').eq('usuario_id', user.id).eq('ativo', true);
        if (data) lojas = data.map(r => r.lojas).filter(l => l && !l.oculta);
      }
    } catch(e) {}
  }
  if (!lojas.length) {
    if (isAdmGeral) {
      lojas = LOJAS_FIXAS.slice();
    } else {
      const ids = user.lojas || (lojaIdInicial ? [lojaIdInicial] : ['loja-luz-suprema']);
      lojas = ids.map(id => LOJAS_MAP[id]).filter(Boolean);
      if (!lojas.length) lojas = LOJAS_FIXAS.slice(0,1);
    }
  }

  userLojas = lojas;
  currentUser = user;
  currentLoja = (lojaIdInicial && lojas.find(l => l.id === lojaIdInicial)) || lojas[0];

  entrarApp();
}

function entrarApp() {
  const user = currentUser;
  const loja = currentLoja;

  // Topbar
  document.getElementById('tb-loja-nome').textContent = loja.nome;
  document.getElementById('tb-user').textContent = 'Ir.·. ' + user.nome.split(' ')[0];
  const badge = document.getElementById('tb-badge');
  badge.textContent = perfilLabel(user.perfil || user.is_admin ? (user.perfil || 'adm_loja') : 'comum');
  badge.className = 'topbar-badge ' + perfilBadgeClass(user.perfil || (user.is_admin ? 'adm_loja' : 'comum'));

  // Logo da loja
  if (loja.logo_b64) document.getElementById('tb-logo').src = 'data:image/jpeg;base64,' + loja.logo_b64;

  // Seletor de loja (se tiver mais de uma)
  const sel = document.getElementById('loja-selector');
  if (userLojas.length > 1) {
    sel.innerHTML = '';
    userLojas.forEach(l => { const o = document.createElement('option'); o.value = l.id; o.textContent = l.nome; if(l.id===loja.id) o.selected=true; sel.appendChild(o); });
    sel.style.display = '';
  } else { sel.style.display = 'none'; }

  // Abas por perfil
  const perfil = user.perfil || (user.is_admin ? 'adm_loja' : 'comum');
  const isAdmGeral = perfil === PERFIL.ADM_GERAL;
  const isAdm = isAdmGeral || perfil === PERFIL.ADM_LOJA;
  document.getElementById('tab-membros').style.display = isAdm ? '' : 'none';
  document.getElementById('tab-lojas').style.display   = isAdmGeral ? '' : 'none';
  document.getElementById('btn-ocultos-wrap').style.display = isAdm ? '' : 'none';

  // Mostrar opção adm_geral só pro adm_geral
  const optAdmGeral = document.getElementById('opt-adm-geral');
  if (optAdmGeral) optAdmGeral.style.display = isAdmGeral ? '' : 'none';

  popularDatalistObreiros();

  document.getElementById('s-login').classList.remove('active');
  document.getElementById('s-app').classList.add('active');

  document.getElementById('bal-loja-sub').textContent = loja.nome;
  document.getElementById('membros-sub').textContent = loja.nome;

  carregarBalaustres();
  if (isAdm) carregarMembros();
  if (isAdmGeral) carregarLojas();
  popularSelectGrauBalaustre(loja.grau_padrao_id);
}

function trocarLoja(lojaId) {
  const loja = userLojas.find(l => l.id === lojaId);
  if (!loja) return;
  currentLoja = loja;
  document.getElementById('tb-loja-nome').textContent = loja.nome;
  document.getElementById('bal-loja-sub').textContent = loja.nome;
  document.getElementById('membros-sub').textContent = loja.nome;
  if (loja.logo_b64) document.getElementById('tb-logo').src = 'data:image/jpeg;base64,' + loja.logo_b64;
  else document.getElementById('tb-logo').src = '{{LOGO_GLMM}}';
  popularDatalistObreiros();
  carregarBalaustres();
  carregarMembros();
  popularSelectGrauBalaustre(loja.grau_padrao_id);
  // Limpar campo para novo número ser sugerido ao entrar na aba
  const nb = document.getElementById('num_bal');
  if (nb) nb.value = '';
}

function doLogout() {
  db.rpc('logout').then(() => {}, () => {});   // encerra a sessão no banco
  db = criarCliente(null);
  currentUser = null; currentLoja = null; userLojas = [];
  document.getElementById('s-app').classList.remove('active');
  document.getElementById('s-login').classList.add('active');
  document.getElementById('l-pass').value = '';
  document.getElementById('l-err').textContent = '';
  document.getElementById('loja-selector').style.display = 'none';
}

// ════════════════════════════════════════════════════════════════
// DATALIST
// ════════════════════════════════════════════════════════════════
async function popularDatalistObreiros() {
  const dl = document.getElementById('ob-dl');
  const nomes = new Set(OBREIROS_FIXOS);
  if (DB_CONFIGURED && currentLoja) {
    try {
      const { data } = await db.from('usuario_lojas').select('usuarios(nome)').eq('loja_id', currentLoja.id).eq('ativo', true);
      if (data) data.forEach(r => r.usuarios?.nome && nomes.add(r.usuarios.nome));
    } catch(e) {}
  }
  dl.innerHTML = '';
  [...nomes].sort().forEach(n => { const o = document.createElement('option'); o.value = n; dl.appendChild(o); });
}

