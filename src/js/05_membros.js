// ════════════════════════════════════════════════════════════════
// MEMBROS
// ════════════════════════════════════════════════════════════════
// v034: ordenar membros (nome, grau, status, perfil); empate sempre por nome
function ordenarMembros(lista, criterio) {
  const porNome = (a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' });
  const GRAU = { 'Mestre': 0, 'Companheiro': 1, 'Aprendiz': 2, 'Neófito': 3 };
  const STATUS = { 'Ativo': 0, 'Adormecido': 1 };
  const PERFIL = { adm_geral: 0, adm_loja: 1, comum: 2 };
  const chave = {
    grau: m => GRAU[m.Grau_Membro] ?? 9,
    status: m => STATUS[m.Status_Membro || 'Ativo'] ?? 9,
    perfil: m => PERFIL[m.perfil || 'comum'] ?? 9
  }[criterio];
  lista.sort((a, b) => criterio === 'nome_desc' ? porNome(b, a)
    : chave ? (chave(a) - chave(b)) || porNome(a, b) : porNome(a, b));
  return lista;
}

// v033: ver membros com vínculo desativado e reativar
let mostrarDesativados = false;
function toggleDesativados() {
  mostrarDesativados = !mostrarDesativados;
  document.getElementById('btn-desativados-label').textContent = mostrarDesativados ? 'Voltar aos ativos' : 'Mostrar desativados';
  carregarMembros();
}
async function reativarMembro(id) {
  if (!confirm('Reativar este membro nesta loja?')) return;
  const { error } = await db.from('usuario_lojas').update({ ativo: true }).eq('usuario_id', id).eq('loja_id', currentLoja.id);
  aviso(error ? 'Não foi possível reativar: ' + error.message : '✓ Membro reativado.', error ? 'err' : 'ok');
  carregarMembros();
}

async function carregarMembros() {
  if (!currentLoja) return;
  const tbody = document.getElementById('membros-tbody');
  tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;font-style:italic;color:var(--mid)">Carregando...</td></tr>';
  let membros = [];
  if (DB_CONFIGURED) {
    try {
      const { data } = await db.from('usuario_lojas').select(`usuarios(${USUARIO_COLS}), lojas(nome)`).eq('loja_id', currentLoja.id).eq('ativo', !mostrarDesativados);
      if (data) membros = data.filter(r => r.usuarios && !r.usuarios.oculto).map(r => ({...r.usuarios, lojasNomes: [currentLoja.nome]}));
    } catch(e) {}
  }
  if (!membros.length && !mostrarDesativados) {
    membros = USUARIOS_FIXOS.filter(u => u.lojas?.includes(currentLoja.id)).map(u => ({
      ...u, lojasNomes: (u.lojas||[]).map(id => LOJAS_MAP[id]?.nome || id)
    }));
  }
  // v034: ordenação escolhida no seletor "Ordenar"
  ordenarMembros(membros, document.getElementById('membros-ordem')?.value || 'nome');
  tbody.innerHTML = '';
  if (!membros.length) tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;font-style:italic;color:var(--mid)">${mostrarDesativados ? 'Nenhum membro desativado nesta loja.' : 'Nenhum membro.'}</td></tr>`;
  membros.forEach(m => {
    const perfil = m.perfil || (m.is_admin ? 'adm_loja' : 'comum');
    const grau = m.Grau_Membro || '—';
    const filo = m.Filosofico_Membro || '—';
    const status = m.Status_Membro || 'Ativo';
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
        ${mostrarDesativados
          ? `<button class="btn-link" style="color:var(--success)" onclick="reativarMembro('${m.id}')">Reativar</button>`
          : `<button class="btn-link" onclick="editarMembro('${m.id}')">Editar</button>`}
      </div></td>`;
    tbody.appendChild(tr);
  });
}

async function abrirModalMembro(membro) {
  document.getElementById('modal-membro-title').textContent = membro ? 'Editar Membro' : 'Cadastrar Membro';
  document.getElementById('m-id').value = membro?.id || '';
  document.getElementById('m-zona-perigo').style.display = membro ? '' : 'none';
  document.getElementById('m-zona-loja').textContent = currentLoja?.nome || '';
  document.getElementById('m-nome').value = membro?.nome || '';
  document.getElementById('m-senha').value = '';
  document.getElementById('m-contato').value = membro?.contato || '';
  document.getElementById('m-perfil').value = membro?.perfil || 'comum';
  document.getElementById('m-grau').value = membro?.Grau_Membro || 'Neófito';
  document.getElementById('m-filosofico').value = membro?.Filosofico_Membro || '';
  document.getElementById('m-status').value = membro?.Status_Membro || 'Ativo';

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
      const { data } = await db.from('usuario_lojas').select('loja_id').eq('usuario_id', membro.id).eq('ativo', true);
      if (data) lojasDoMembro = data.map(r => r.loja_id);
    } catch(e) {}
  }

  const cont = document.getElementById('m-lojas-checks');
  cont.innerHTML = '';
  // v027: lista alinhada (caixa + nome à esquerda, "Principal" à direita).
  // "Principal" só fica disponível para lojas marcadas.
  lojasMostrar.forEach(l => {
    const row = document.createElement('div');
    row.className = 'mlj-row';
    const checked = lojasDoMembro.includes(l.id) || (!membro && l.id === currentLoja.id);
    const isPrincipal = checked && (membro?.loja_principal_id === l.id || (!membro && l.id === currentLoja.id));
    row.innerHTML = `
      <label class="mlj-loja">
        <input type="checkbox" class="mlj-check" value="${l.id}" ${checked?'checked':''}>
        <span>${l.nome}</span>
      </label>
      <label class="mlj-princ" title="Definir como loja principal">
        <input type="radio" name="m-loja-principal" class="mlj-principal" value="${l.id}" ${isPrincipal?'checked':''} ${checked?'':'disabled'}>
        <span>Principal</span>
      </label>
    `;
    const chk = row.querySelector('.mlj-check'), rad = row.querySelector('.mlj-principal');
    chk.addEventListener('change', () => {
      rad.disabled = !chk.checked;
      if (!chk.checked) rad.checked = false;
      // sem principal marcada, a primeira loja marcada vira principal
      if (!cont.querySelector('.mlj-principal:checked')) {
        const primeira = cont.querySelector('.mlj-check:checked');
        if (primeira) primeira.closest('.mlj-row').querySelector('.mlj-principal').checked = true;
      }
    });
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
        // v030: lojas desmarcadas têm o vínculo desativado (não apagado)
        const desmarcadas = [...document.querySelectorAll('#m-lojas-checks .mlj-check:not(:checked)')].map(c => c.value);
        if (desmarcadas.length) await db.from('usuario_lojas').update({ ativo: false }).eq('usuario_id', id).in('loja_id', desmarcadas);
      } else {
        const { data, error } = await db.from('usuarios').insert([{...userData, senha}]).select(USUARIO_COLS).single();
        if (error) throw error;
        userId = data.id;
      }
      for (const lojaId of lojasSel) {
        await db.from('usuario_lojas').upsert({ usuario_id: userId, loja_id: lojaId, ativo: true }, { onConflict: 'usuario_id,loja_id' });
      }
      ok = true;
    } catch(e) { st.textContent = 'Erro: ' + e.message; st.className='status-bar err'; aviso('Não foi possível salvar o membro: ' + e.message, 'err'); }
  } else { ok = true; }

  if (ok) {
    st.textContent = '✦ Membro salvo!'; st.className='status-bar ok';
    aviso('✓ Membro salvo com sucesso.');
    setTimeout(() => { closeModal('modal-membro'); carregarMembros(); popularDatalistObreiros(); }, 800);
  }
}

// v029: confirmação digitando o nome do membro
async function confirmarRemocaoMembro() {
  const id = document.getElementById('m-id').value;
  const nome = document.getElementById('m-nome').value.trim();
  if (!id) return;
  const digitado = prompt(`Para remover "${nome}" da loja ${currentLoja?.nome || ''}, digite o nome dele exatamente como aparece:`);
  if (digitado === null) return;
  if (digitado.trim().toLowerCase() !== nome.toLowerCase()) { alert('O nome não confere. Nada foi removido.'); return; }
  closeModal('modal-membro');
  await removerMembro(id, true);
}

async function removerMembro(id, confirmado) {
  if (!confirmado) return;
  if (DB_CONFIGURED) {
    try {
      const { error } = await db.from('usuario_lojas').update({ ativo: false }).eq('usuario_id', id).eq('loja_id', currentLoja.id);   // v030: desativa, não apaga
      aviso(error ? 'Não foi possível remover: ' + error.message : '✓ Membro removido da loja.', error ? 'err' : 'ok');
    } catch(e) {}
  }
  carregarMembros();
}

