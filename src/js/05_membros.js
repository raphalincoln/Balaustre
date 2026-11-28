// ════════════════════════════════════════════════════════════════
// MEMBROS
// ════════════════════════════════════════════════════════════════
async function carregarMembros() {
  if (!currentLoja) return;
  const tbody = document.getElementById('membros-tbody');
  tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;font-style:italic;color:var(--mid)">Carregando...</td></tr>';
  let membros = [];
  if (DB_CONFIGURED) {
    try {
      const { data } = await db.from('usuario_lojas').select(`usuarios(${USUARIO_COLS}), lojas(nome)`).eq('loja_id', currentLoja.id);
      if (data) membros = data.filter(r => r.usuarios).map(r => ({...r.usuarios, lojasNomes: [currentLoja.nome]}));
    } catch(e) {}
  }
  if (!membros.length) {
    membros = USUARIOS_FIXOS.filter(u => u.lojas?.includes(currentLoja.id)).map(u => ({
      ...u, lojasNomes: (u.lojas||[]).map(id => LOJAS_MAP[id]?.nome || id)
    }));
  }
  tbody.innerHTML = '';
  membros.forEach(m => {
    const perfil = m.perfil || (m.is_admin ? 'adm_loja' : 'comum');
    const grau = m.Grau_Membro || m.grau || '—';
    const filo = m.Filosofico_Membro || (m.filosofico ? 'Filosófico ' + String(m.filosofico).padStart(2,'0') : '—');
    const status = m.Status_Membro || m.status || 'Ativo';
    const statusBadge = status === 'Ativo'
      ? '<span style="font-size:11px;padding:2px 8px;border-radius:10px;background:rgba(39,174,96,.15);color:#1a7a44;border:.5px solid rgba(39,174,96,.3)">Ativo</span>'
      : '<span style="font-size:11px;padding:2px 8px;border-radius:10px;background:rgba(120,120,120,.15);color:#666;border:.5px solid rgba(120,120,120,.3)">Adormecido</span>';
    const tr = document.createElement('tr');
    if (status === 'Adormecido') tr.style.opacity = '.65';
    tr.innerHTML = `<td>${m.nome}</td>
      <td style="font-size:12px">${grau}</td>
      <td style="font-size:12px">${filo}</td>
      <td>${statusBadge}</td>
      <td style="font-size:11px">${(m.lojasNomes||[]).join(', ')}</td>
      <td><span class="perfil-tag ${perfilBadgeClass(perfil)}">${perfilLabel(perfil)}</span></td>
      <td>${m.contato||'—'}</td>
      <td><div class="tbl-actions">
        <button class="btn-link" onclick="editarMembro('${m.id}')">Editar</button>
        <button class="btn-link" style="color:var(--danger)" onclick="removerMembro('${m.id}')">Remover</button>
      </div></td>`;
    tbody.appendChild(tr);
  });
}

async function abrirModalMembro(membro) {
  document.getElementById('modal-membro-title').textContent = membro ? 'Editar Membro' : 'Cadastrar Membro';
  document.getElementById('m-id').value = membro?.id || '';
  document.getElementById('m-nome').value = membro?.nome || '';
  document.getElementById('m-senha').value = '';
  document.getElementById('m-contato').value = membro?.contato || '';
  document.getElementById('m-perfil').value = membro?.perfil || 'comum';
  document.getElementById('m-grau').value = membro?.Grau_Membro || membro?.grau || 'Neófito';
  document.getElementById('m-filosofico').value = membro?.Filosofico_Membro || membro?.filosofico || '';
  document.getElementById('m-status').value = membro?.Status_Membro || membro?.status || 'Ativo';

  // Buscar TODAS as lojas cadastradas
  let todasLojas = [];
  if (DB_CONFIGURED) {
    try {
      const { data } = await db.from('lojas').select('*').eq('oculta', false).order('nome');
      if (data) todasLojas = data;
    } catch(e) {}
  }
  if (!todasLojas.length) todasLojas = LOJAS_FIXAS;

  // Admin geral vê todas; admin de loja só a loja atual
  const lojasMostrar = currentUser?.perfil === PERFIL.ADM_GERAL
    ? todasLojas
    : todasLojas.filter(l => l.id === currentLoja.id);

  // Buscar lojas do membro atual (se editando)
  let lojasDoMembro = [];
  if (membro && membro.id && DB_CONFIGURED) {
    try {
      const { data } = await db.from('usuario_lojas').select('loja_id').eq('usuario_id', membro.id);
      if (data) lojasDoMembro = data.map(r => r.loja_id);
    } catch(e) {}
  }

  const cont = document.getElementById('m-lojas-checks');
  cont.innerHTML = '';
  lojasMostrar.forEach(l => {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:13px;padding:4px 6px;border-radius:2px';
    row.onmouseover = () => row.style.background = 'rgba(184,151,42,.06)';
    row.onmouseout = () => row.style.background = '';
    const checked = lojasDoMembro.includes(l.id) || (!membro && l.id === currentLoja.id);
    const isPrincipal = membro?.loja_principal_id === l.id || (!membro && l.id === currentLoja.id && checked);
    row.innerHTML = `
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer;flex:1">
        <input type="checkbox" class="mlj-check" value="${l.id}" ${checked?'checked':''} style="cursor:pointer">
        ${l.nome}
      </label>
      <label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:11px;color:var(--mid)" title="Definir como loja principal">
        <input type="radio" name="m-loja-principal" class="mlj-principal" value="${l.id}" ${isPrincipal?'checked':''} style="cursor:pointer">
        Principal
      </label>
    `;
    cont.appendChild(row);
  });

  document.getElementById('membro-status').textContent = '';
  document.getElementById('modal-membro').classList.add('open');
}

async function editarMembro(id) {
  let membro = null;
  if (DB_CONFIGURED) {
    try {
      const { data } = await db.from('usuarios').select(USUARIO_COLS).eq('id', id).single();
      if (data) membro = data;
    } catch(e) {}
  }
  if (!membro) membro = USUARIOS_FIXOS.find(u => u.id === id);
  if (membro) abrirModalMembro(membro);
}

async function salvarMembro() {
  const nome = document.getElementById('m-nome').value.trim();
  const senha = document.getElementById('m-senha').value;
  const contato = document.getElementById('m-contato').value.trim();
  const perfil = document.getElementById('m-perfil').value;
  const grau = document.getElementById('m-grau').value;
  const filosofico = document.getElementById('m-filosofico').value;
  const status = document.getElementById('m-status').value;
  const id = document.getElementById('m-id').value;
  const st = document.getElementById('membro-status');
  const lojasSel = [...document.querySelectorAll('#m-lojas-checks .mlj-check:checked')].map(c => c.value);
  const principalSelecionada = document.querySelector('#m-lojas-checks .mlj-principal:checked')?.value || null;
  // Só considera principal se a loja também está marcada
  const lojaPrincipal = principalSelecionada && lojasSel.includes(principalSelecionada)
    ? principalSelecionada
    : (lojasSel[0] || null);

  if (!nome) { st.textContent = 'Informe o nome.'; st.className='status-bar err'; return; }
  if (!id && !senha) { st.textContent = 'Informe a senha.'; st.className='status-bar err'; return; }
  if (!lojasSel.length) { st.textContent = 'Selecione ao menos uma loja.'; st.className='status-bar err'; return; }

  let ok = false;
  if (DB_CONFIGURED) {
    try {
      let userId = id;
      const userData = {
        nome, contato, perfil,
        Grau_Membro: grau, Filosofico_Membro: filosofico || null, Status_Membro: status,
        loja_principal_id: lojaPrincipal
      };
      if (senha) userData.senha = senha;
      if (id) {
        const { data: atualizados, error } = await db.from('usuarios').update(userData).eq('id', id).select('id');
        if (error) throw error;
        if (!atualizados?.length) throw new Error('sem permissão para alterar este membro.');
        await db.from('usuario_lojas').delete().eq('usuario_id', id);
      } else {
        const { data, error } = await db.from('usuarios').insert([{...userData, senha}]).select(USUARIO_COLS).single();
        if (error) throw error;
        userId = data.id;
      }
      for (const lojaId of lojasSel) {
        await db.from('usuario_lojas').insert([{ usuario_id: userId, loja_id: lojaId }]);
      }
      ok = true;
    } catch(e) { st.textContent = 'Erro: ' + e.message; st.className='status-bar err'; }
  } else { ok = true; }

  if (ok) {
    st.textContent = '✦ Membro salvo!'; st.className='status-bar ok';
    setTimeout(() => { closeModal('modal-membro'); carregarMembros(); popularDatalistObreiros(); }, 800);
  }
}

async function removerMembro(id) {
  if (!confirm('Remover este membro da loja?')) return;
  if (DB_CONFIGURED) {
    try {
      await db.from('usuario_lojas').delete().eq('usuario_id', id).eq('loja_id', currentLoja.id);
    } catch(e) {}
  }
  carregarMembros();
}

