// ════════════════════════════════════════════════════════════════
// LOJAS (Admin Geral)
// ════════════════════════════════════════════════════════════════
// v033: ver lojas ocultas e reexibir
let mostrarLojasOcultas = false;
function toggleLojasOcultas() {
  mostrarLojasOcultas = !mostrarLojasOcultas;
  document.getElementById('btn-lojas-ocultas-label').textContent = mostrarLojasOcultas ? 'Voltar às visíveis' : 'Mostrar ocultas';
  carregarLojas();
}
async function reexibirLoja(id) {
  if (!confirm('Reexibir esta loja no sistema?')) return;
  const { error } = await db.from('lojas').update({ oculta: false }).eq('id', id);
  aviso(error ? 'Não foi possível reexibir: ' + error.message : '✓ Loja reexibida.', error ? 'err' : 'ok');
  carregarLojas(); atualizarSeletorLojas();
}

async function carregarLojas() {
  const tbody = document.getElementById('lojas-tbody');
  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;font-style:italic;color:var(--mid)">Carregando...</td></tr>';
  let lojas = [];
  if (DB_CONFIGURED) {
    try { const { data } = await db.from('lojas').select('*, usuario_lojas(count)').eq('oculta', mostrarLojasOcultas).eq('usuario_lojas.ativo', true).order('nome'); lojas = data || []; } catch(e) {}
  }
  if (!lojas.length && !mostrarLojasOcultas) lojas = LOJAS_FIXAS;
  tbody.innerHTML = '';
  if (!lojas.length) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;font-style:italic;color:var(--mid)">Nenhuma loja oculta.</td></tr>';
  lojas.forEach(l => {
    const tr = document.createElement('tr');
    const logoHtml = l.logo_b64 ? `<img src="data:image/jpeg;base64,${l.logo_b64}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:1px solid var(--border)">` : '<div style="width:36px;height:36px;border-radius:50%;background:var(--border2);display:flex;align-items:center;justify-content:center;font-size:16px">⬡</div>';
    tr.innerHTML = `<td>${logoHtml}</td><td><strong>${l.nome}</strong></td><td>${l.rito||'—'}</td><td>${l.oriente||'—'}</td><td>${l.usuario_lojas?.[0]?.count ?? '—'}</td>
      <td><div class="tbl-actions">
        ${mostrarLojasOcultas
          ? `<button class="btn-link" style="color:var(--success)" onclick="reexibirLoja('${l.id}')">Reexibir</button>`
          : `<button class="btn-link" onclick="editarLoja('${l.id}')">Editar</button>
        <button class="btn-link" style="color:var(--danger)" onclick="deletarLoja('${l.id}')">Ocultar</button>`}
      </div></td>`;
    tbody.appendChild(tr);
  });
}

function svLoja(id, val) { const el=document.getElementById(id); if(el) el.value=val||''; }

// ═══ GRAUS (carregados uma vez, cacheados) ═══
let GRAUS_CACHE = null;
async function carregarGraus() {
  if (GRAUS_CACHE) return GRAUS_CACHE;
  let graus = [];
  if (DB_CONFIGURED) {
    try {
      const { data } = await db.from('graus').select('*').order('ordem');
      if (data) graus = data;
    } catch(e) {}
  }
  if (!graus.length) {
    // Fallback mínimo se não houver banco
    graus = [
      { id: 1, ordem: 1, nome_curto: 'Aprendiz',    nome_ritual: "Apr.'. M.'. do R.'.E.'.A.'.A.'.",  categoria: 'inicial' },
      { id: 2, ordem: 2, nome_curto: 'Companheiro', nome_ritual: "Comp.'. M.'. do R.'.E.'.A.'.A.'.", categoria: 'inicial' },
      { id: 3, ordem: 3, nome_curto: 'Mestre',      nome_ritual: "M.'. M.'. do R.'.E.'.A.'.A.'.",    categoria: 'inicial' }
    ];
  }
  GRAUS_CACHE = graus;
  return graus;
}

function popularSelectGraus(selectId, valorSelecionado) {
  const sel = document.getElementById(selectId);
  if (!sel || !GRAUS_CACHE) return;
  sel.innerHTML = '';
  const grpIni = document.createElement('optgroup'); grpIni.label = 'Graus Iniciais';
  const grpFil = document.createElement('optgroup'); grpFil.label = 'Graus Filosóficos';
  GRAUS_CACHE.forEach(g => {
    const o = document.createElement('option');
    o.value = g.id;
    o.textContent = g.ordem + '. ' + g.nome_curto;
    if (String(g.id) === String(valorSelecionado)) o.selected = true;
    (g.categoria === 'inicial' ? grpIni : grpFil).appendChild(o);
  });
  sel.appendChild(grpIni);
  sel.appendChild(grpFil);
}

// Popula o select do formulário do balaústre com o texto ritual (não o id)
async function popularSelectGrauBalaustre(valorSelecionado) {
  await carregarGraus();
  const sel = document.getElementById('grau');
  if (!sel) return;
  sel.innerHTML = '';
  const grpIni = document.createElement('optgroup'); grpIni.label = 'Graus Iniciais';
  const grpFil = document.createElement('optgroup'); grpFil.label = 'Graus Filosóficos';
  GRAUS_CACHE.forEach(g => {
    const o = document.createElement('option');
    o.value = g.nome_ritual;
    o.textContent = g.ordem + '. ' + g.nome_curto;
    o.dataset.grauId = g.id;
    if (valorSelecionado && (String(valorSelecionado) === String(g.id) || valorSelecionado === g.nome_ritual)) {
      o.selected = true;
    }
    (g.categoria === 'inicial' ? grpIni : grpFil).appendChild(o);
  });
  sel.appendChild(grpIni);
  sel.appendChild(grpFil);
}

// ─── Coordenadas: exibição no padrão internacional (ISO 6709, graus/min/seg) ───
// Só muda a forma de mostrar. O valor gravado no banco fica como está, a não
// ser que o usuário altere o campo.
function formatarCoord(valor, hemisferio) {
  const txt = String(valor || '').trim();
  // Com símbolos (° ' ") a vírgula é casa decimal; sem símbolos ("23,32,51") ela separa g/m/s
  const nums = /[°'′"″]/.test(txt) ? txt.match(/\d+(?:[.,]\d+)?/g) : txt.match(/\d+(?:\.\d+)?/g);
  if (!nums || nums.length < 2) return txt;           // formato desconhecido: mostra como está
  const [g, m, s = '0'] = nums.map(n => n.replace(',', '.'));
  const p2 = n => { const [i, d] = n.split('.'); return i.padStart(2, '0') + (d ? '.' + d : ''); };
  return `${parseInt(g, 10)}°${p2(m)}′${p2(s)}″ ${hemisferio}`;
}
function mostrarCoord(id, valor, hemisferio) {
  const el = document.getElementById(id);
  if (!el) return;
  el.dataset.original = valor || '';
  el.value = el.dataset.formatado = formatarCoord(valor, hemisferio);
}
function valorCoord(id) {
  const el = document.getElementById(id);
  if (!el) return '';
  return el.value === el.dataset.formatado ? (el.dataset.original || '') : el.value;
}

async function abrirModalLoja() {
  document.getElementById('modal-loja-title').textContent = 'Cadastrar Loja';
  ['lj-id','lj-nome','lj-numero','lj-padroeiro','lj-fundacao-cv','lj-fundacao-vl',
   'lj-oriente','lj-estado','lj-rua','lj-rua-num','lj-bairro',
   'lj-altitude','lj-alt-ext','lj-lat','lj-lon','lj-lat-ext','lj-lon-ext',
   'lj-logo-b64'].forEach(id => svLoja(id,''));
  mostrarCoord('lj-lat', '', 'S'); mostrarCoord('lj-lon', '', 'W');
  document.getElementById('lj-rito').value = 'REAA';
  document.getElementById('lj-padroeiro').value = 'São João';
  await carregarGraus();
  popularSelectGraus('lj-grau-padrao', 1);
  document.getElementById('lj-membros-wrap').style.display = 'none';
  document.getElementById('lj-logo-preview').src = '{{LOGO_GLMM}}';
  document.getElementById('loja-status').textContent = '';
  document.getElementById('modal-loja').classList.add('open');
}

async function editarLoja(id) {
  let loja = LOJAS_FIXAS.find(l => l.id === id);
  if (DB_CONFIGURED) {
    try { const { data } = await db.from('lojas').select('*').eq('id', id).single(); if (data) loja = data; } catch(e) {}
  }
  if (!loja) return;
  document.getElementById('modal-loja-title').textContent = 'Editar Loja';
  document.getElementById('lj-id').value = loja.id;
  svLoja('lj-nome', loja.nome); svLoja('lj-numero', loja.numero);
  svLoja('lj-rito', loja.rito||'REAA'); svLoja('lj-padroeiro', loja.padroeiro||'São João');
  svLoja('lj-fundacao-cv', loja.fundacao_cv); svLoja('lj-fundacao-vl', loja.fundacao_vl);
  svLoja('lj-oriente', loja.oriente); svLoja('lj-estado', loja.estado);
  svLoja('lj-rua', loja.rua); svLoja('lj-rua-num', loja.rua_num); svLoja('lj-bairro', loja.bairro);
  svLoja('lj-altitude', loja.altitude); svLoja('lj-alt-ext', loja.alt_ext);
  mostrarCoord('lj-lat', loja.lat, 'S'); mostrarCoord('lj-lon', loja.lon, 'W');
  svLoja('lj-lat-ext', loja.lat_ext); svLoja('lj-lon-ext', loja.lon_ext);
  svLoja('lj-logo-b64', loja.logo_b64||'');
  await carregarGraus();
  popularSelectGraus('lj-grau-padrao', loja.grau_padrao_id || 1);
  if (loja.logo_b64) document.getElementById('lj-logo-preview').src = 'data:image/jpeg;base64,' + loja.logo_b64;
  document.getElementById('loja-status').textContent = '';
  document.getElementById('modal-loja').classList.add('open');
  // Mostrar e carregar membros vinculados
  document.getElementById('lj-membros-wrap').style.display = '';
  carregarMembrosDaLoja(loja.id);
}

async function carregarMembrosDaLoja(lojaId) {
  const cont = document.getElementById('lj-membros-list');
  cont.innerHTML = '<div style="text-align:center;font-style:italic;color:var(--mid);padding:1rem">Carregando...</div>';

  let todosMembros = [];
  let vinculados = new Set();
  let principaisMap = {};  // usuario_id → loja_principal_id

  if (DB_CONFIGURED) {
    try {
      // Todos os usuários (apenas admin geral vê todos; admin de loja vê os já vinculados + pesquisa)
      const { data: users } = await db.from('usuarios').select('id,nome,perfil,loja_principal_id').order('nome');
      if (users) {
        todosMembros = users;
        users.forEach(u => { principaisMap[u.id] = u.loja_principal_id; });
      }
      const { data: vinc } = await db.from('usuario_lojas').select('usuario_id').eq('loja_id', lojaId).eq('ativo', true);
      if (vinc) vinc.forEach(v => vinculados.add(v.usuario_id));
    } catch(e) {}
  }
  if (!todosMembros.length) todosMembros = USUARIOS_FIXOS;

  // Admin de Loja: só vê membros já vinculados à sua loja (para gerenciar); pode adicionar novos via botão
  if (currentUser?.perfil === PERFIL.ADM_LOJA) {
    todosMembros = todosMembros.filter(m => vinculados.has(m.id));
  }

  cont.innerHTML = '';
  if (!todosMembros.length) {
    cont.innerHTML = '<div style="text-align:center;font-style:italic;color:var(--mid);padding:1rem">Nenhum membro cadastrado. Clique em "+ Novo Membro" para começar.</div>';
    return;
  }

  todosMembros.forEach(m => {
    const row = document.createElement('div');
    const isVinculado = vinculados.has(m.id);
    const isPrincipalAqui = principaisMap[m.id] === lojaId;
    row.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:13px;padding:5px 8px;border-radius:2px;background:' + (isVinculado ? 'rgba(184,151,42,.08)' : 'transparent');
    row.innerHTML = `
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer;flex:1">
        <input type="checkbox" class="lj-membro-check" data-user-id="${m.id}" ${isVinculado?'checked':''} style="cursor:pointer">
        <span>${m.nome}</span>
        <span class="perfil-tag ${perfilBadgeClass(m.perfil || 'comum')}" style="font-size:9px">${perfilLabel(m.perfil || 'comum')}</span>
      </label>
      <label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:11px;color:var(--mid)" title="Definir esta loja como principal deste membro">
        <input type="checkbox" class="lj-membro-principal" data-user-id="${m.id}" ${isPrincipalAqui && isVinculado?'checked':''} ${isVinculado?'':'disabled'} style="cursor:pointer">
        Principal
      </label>
    `;
    // v035: desmarcar o membro tira o "Principal" (e só membro marcado pode ser principal)
    const chk = row.querySelector('.lj-membro-check'), pri = row.querySelector('.lj-membro-principal');
    chk.addEventListener('change', () => {
      pri.disabled = !chk.checked;
      if (!chk.checked) pri.checked = false;
      row.style.background = chk.checked ? 'rgba(184,151,42,.08)' : 'transparent';
    });
    cont.appendChild(row);
  });
}

// Abre modal de membro já preparado para adicionar vinculado à loja em edição
function abrirModalMembroFromLoja() {
  closeModal('modal-loja');
  setTimeout(() => abrirModalMembro(), 200);
}

function previewLogo(input) {
  const file = input.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const b64 = e.target.result.split(',')[1];
    document.getElementById('lj-logo-b64').value = b64;
    document.getElementById('lj-logo-preview').src = e.target.result;
  };
  reader.readAsDataURL(file);
}

async function salvarLoja() {
  const nome = document.getElementById('lj-nome').value.trim();
  const id = document.getElementById('lj-id').value;
  const st = document.getElementById('loja-status');
  if (!nome) { st.textContent = 'Informe o nome da loja.'; st.className='status-bar err'; return; }
  const vl = id => document.getElementById(id)?.value||'';
  const payload = {
    nome, numero: vl('lj-numero'), rito: vl('lj-rito'), padroeiro: vl('lj-padroeiro'),
    fundacao_cv: vl('lj-fundacao-cv'), fundacao_vl: vl('lj-fundacao-vl'),
    oriente: vl('lj-oriente'), estado: vl('lj-estado'),
    rua: vl('lj-rua'), rua_num: vl('lj-rua-num'), bairro: vl('lj-bairro'),
    altitude: vl('lj-altitude'), alt_ext: vl('lj-alt-ext'),
    lat: valorCoord('lj-lat'), lon: valorCoord('lj-lon'),
    lat_ext: vl('lj-lat-ext'), lon_ext: vl('lj-lon-ext'),
    logo_b64: vl('lj-logo-b64'),
    grau_padrao_id: parseInt(vl('lj-grau-padrao')) || null
  };
  if (DB_CONFIGURED) {
    try {
      let lojaId = id;
      if (id) {
        await db.from('lojas').update(payload).eq('id', id);
      } else {
        const { data } = await db.from('lojas').insert([payload]).select().single();
        lojaId = data?.id;
      }

      // Se estiver editando e a seção de membros estiver visível, aplicar mudanças de vínculo
      if (lojaId && document.getElementById('lj-membros-wrap').style.display !== 'none') {
        const checks = [...document.querySelectorAll('.lj-membro-check')];
        const principais = [...document.querySelectorAll('.lj-membro-principal:checked')].map(el => el.dataset.userId);

        for (const chk of checks) {
          const userId = chk.dataset.userId;
          if (chk.checked) {
            // Garante vínculo (insert ignorado se já existe)
            await db.from('usuario_lojas').upsert({ usuario_id: userId, loja_id: lojaId, ativo: true }, { onConflict: 'usuario_id,loja_id' });
          } else {
            // v030: desativa o vínculo (não apaga)
            await db.from('usuario_lojas').update({ ativo: false }).eq('usuario_id', userId).eq('loja_id', lojaId);
          }
        }

        // Atualiza loja_principal_id dos que foram marcados como principal aqui
        for (const userId of principais) {
          await db.from('usuarios').update({ loja_principal_id: lojaId }).eq('id', userId);
        }
        // Para os desmarcados de principal (que antes eram principais desta loja), limpa
        const desmarcadosPrincipal = [...document.querySelectorAll('.lj-membro-principal:not(:checked)')].map(el => el.dataset.userId);
        for (const userId of desmarcadosPrincipal) {
          const { data: u } = await db.from('usuarios').select('loja_principal_id').eq('id', userId).single();
          if (u?.loja_principal_id === lojaId) {
            await db.from('usuarios').update({ loja_principal_id: null }).eq('id', userId);
          }
        }
      }

      st.textContent = '✦ Loja salva!'; st.className='status-bar ok';
      aviso('✓ Loja salva com sucesso.');
      setTimeout(() => { closeModal('modal-loja'); carregarLojas(); carregarLojasLogin(); atualizarSeletorLojas(); }, 800);
    } catch(e) { st.textContent = 'Erro: ' + e.message; st.className='status-bar err'; aviso('Não foi possível salvar a loja: ' + e.message, 'err'); }
  } else {
    st.textContent = '✦ Salvo localmente!'; st.className='status-bar ok';
    setTimeout(() => { closeModal('modal-loja'); }, 800);
  }
}

async function atualizarSeletorLojas() {
  if (!currentUser) return;
  const isAdmGeral = currentUser.perfil === PERFIL.ADM_GERAL;
  let lojas = [];
  if (DB_CONFIGURED) {
    try {
      if (isAdmGeral) {
        const { data } = await db.from('lojas').select('*').eq('oculta', false).order('nome');
        if (data) lojas = data;
      } else {
        const { data } = await db.from('usuario_lojas').select('loja_id, lojas(*)').eq('usuario_id', currentUser.id).eq('ativo', true);
        if (data) lojas = data.map(r => r.lojas).filter(l => l && !l.oculta);
      }
    } catch(e) {}
  }
  if (!lojas.length) return;
  userLojas = lojas;
  const sel = document.getElementById('loja-selector');
  sel.innerHTML = '';
  userLojas.forEach(l => {
    const o = document.createElement('option');
    o.value = l.id; o.textContent = l.nome;
    if (currentLoja && l.id === currentLoja.id) o.selected = true;
    sel.appendChild(o);
  });
  sel.style.display = userLojas.length > 1 ? '' : 'none';
}

async function deletarLoja(id) {
  // v030: nada é apagado; a loja fica oculta e tudo continua salvo
  if (!confirm('Ocultar esta loja? Ela deixa de aparecer no sistema, mas os balaústres e membros continuam salvos.')) return;
  if (DB_CONFIGURED) {
    const { error } = await db.from('lojas').update({ oculta: true }).eq('id', id);
    aviso(error ? 'Não foi possível ocultar: ' + error.message : '✓ Loja ocultada.', error ? 'err' : 'ok');
  }
  carregarLojas();
  atualizarSeletorLojas();
}


