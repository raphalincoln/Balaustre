// ════════════════════════════════════════════════════════════════
// BALAÚSTRES
// ════════════════════════════════════════════════════════════════
let mostrarOcultos2 = false;
function toggleOcultos() {
  mostrarOcultos2 = !mostrarOcultos2;
  document.getElementById('btn-ocultos-label').textContent = mostrarOcultos2 ? 'Ocultar Ocultos' : 'Mostrar Ocultos';
  carregarBalaustres();
}

// v033: grau na lista no formato ∴ ("Apr.\'." → "Apr∴")
function grauCurto(g) { return g ? (compacto(g).split(/[\s∴]/)[0] + '∴') : '—'; }

function isAdm() {
  const p = currentUser?.perfil || (currentUser?.is_admin ? 'adm_loja' : 'comum');
  return p === PERFIL.ADM_GERAL || p === PERFIL.ADM_LOJA;
}

async function ocultarBalaustre(id, ocultar) {
  if (!confirm(ocultar ? 'Ocultar este balaústre?' : 'Restaurar este balaústre?')) return;
  lsOcultar(currentLoja.id, id, ocultar);
  if (DB_CONFIGURED && !id.startsWith('local_')) {
    const { error } = await db.from('balaustres').update({oculto: ocultar}).eq('id', id);
    if (error) { aviso('Não foi possível alterar: ' + error.message, 'err'); return; }
  }
  aviso(ocultar ? '✓ Balaústre ocultado.' : '✓ Balaústre restaurado.');
  carregarBalaustres();
}

async function aprovarBalaustre(id, aprovado) {
  const msg = aprovado ? 'Marcar este balaústre como Aprovado?' : 'Remover aprovação?';
  if (!confirm(msg)) return;
  lsAprovar(currentLoja.id, id, aprovado);
  if (DB_CONFIGURED && !id.startsWith('local_')) {
    const { error } = await db.from('balaustres').update({aprovado}).eq('id', id);
    if (error) { aviso('Não foi possível alterar: ' + error.message, 'err'); return; }
  }
  aviso(aprovado ? '✓ Balaústre aprovado.' : '✓ Aprovação removida.');
  carregarBalaustres();
}

// v033: busca e filtro da lista de balaústres
let _listaBal = [];
function passaFiltroBal(b) {
  const busca = (document.getElementById('bal-busca')?.value || '').trim().toLowerCase();
  const st = document.getElementById('bal-filtro')?.value || '';
  if (st === 'pendente' && (b.aprovado || b.rascunho)) return false;
  if (st === 'aprovado' && !b.aprovado) return false;
  if (st === 'rascunho' && !b.rascunho) return false;
  if (!busca) return true;
  if (String(b.num_balaustre) === busca.replace(/\D/g, '')) return true;
  return [b.gerado_por, b.tipo_sessao, b.data_sessao, JSON.stringify(b.dados || {})].join(' ').toLowerCase().includes(busca);
}
function filtrarBalaustres() { carregarBalaustres(true); }

async function carregarBalaustres(usarCache) {
  if (!currentLoja) return;
  document.getElementById('bal-loading').style.display = 'block';
  document.getElementById('bal-table').style.display = 'none';
  document.getElementById('bal-empty').style.display = 'none';

  let lista = [];
  if (usarCache === true) {
    lista = _listaBal;
  } else if (DB_CONFIGURED) {
    try {
      const { data } = await db.from('balaustres').select('*').eq('loja_id', currentLoja.id);
      lista = data || [];
    } catch(e) { lista = lsGetAll(currentLoja.id); }
  } else { lista = lsGetAll(currentLoja.id); }
  _listaBal = lista;

  const filtrada = lista.filter(b => mostrarOcultos2 ? b.oculto : !b.oculto).filter(passaFiltroBal);
  document.getElementById('bal-loading').style.display = 'none';

  if (!filtrada.length) {
    const temFiltro = (document.getElementById('bal-busca')?.value || '') || (document.getElementById('bal-filtro')?.value || '');
    const vazio = document.getElementById('bal-empty');
    vazio.textContent = temFiltro ? 'Nenhum balaústre encontrado com esse filtro.' : 'Nenhum balaústre registrado ainda.';
    vazio.style.display = 'block'; return;
  }

  // Agrupar por num_balaustre
  const grupos = {};
  filtrada.forEach(b => {
    const key = b.num_balaustre || 0;
    if (!grupos[key]) grupos[key] = [];
    grupos[key].push(b);
  });

  // Ordenar cada grupo por atualizado_em desc (mais recente primeiro)
  Object.values(grupos).forEach(arr => {
    arr.sort((a, b) => new Date(b.atualizado_em || b.criado_em || 0) - new Date(a.atualizado_em || a.criado_em || 0));
  });

  // Ordenar os balaústres por número desc
  const numeros = Object.keys(grupos).map(Number).sort((a, b) => b - a);

  const tbody = document.getElementById('bal-tbody');
  tbody.innerHTML = '';

  numeros.forEach(num => {
    const versoes = grupos[num];
    const principal = versoes[0]; // versão mais recente
    const numVersoes = versoes.length;

    const dtHr = principal.atualizado_em || principal.criado_em;
    const dtStr = dtHr ? new Date(dtHr).toLocaleString('pt-BR', {day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
    const dtSessao = principal.data_sessao ? new Date(principal.data_sessao+'T12:00:00').toLocaleDateString('pt-BR') : '—';

    const statusBadge = principal.aprovado
      ? `<span class="status-ok-badge">✓ Aprovado</span>`
      : `<span class="status-pend-badge">Pendente</span>`;

    const rascunhoBadge = principal.rascunho
      ? `<span style="font-size:10px;padding:2px 7px;border-radius:10px;background:rgba(184,151,42,.15);color:var(--gold);border:.5px solid var(--border2);margin-left:5px">Rascunho</span>`
      : '';

    const btnOc = isAdm() ? `<button class="btn-link" style="color:${principal.oculto?'var(--success)':'var(--danger)'}" onclick="ocultarBalaustre('${principal.id}',${!principal.oculto})">${principal.oculto?'Restaurar':'Ocultar'}</button>` : '';
    const btnApr = isAdm()
      ? (principal.aprovado
          ? `<button class="btn-link" style="color:var(--mid)" onclick="aprovarBalaustre('${principal.id}',false)">Desaprovar</button>`
          : `<button class="btn-link" style="color:var(--success)" onclick="aprovarBalaustre('${principal.id}',true)">✓ Dar Ok</button>`)
      : '';

    // Linha principal
    const tr = document.createElement('tr');
    tr.className = 'bal-row-main';
    if (principal.oculto) tr.style.opacity = '.55';

    const btnExpandir = numVersoes > 1
      ? `<button class="btn-link" style="color:var(--gold);font-weight:600;padding:0 6px" onclick="toggleVersoes(${num})" id="btn-exp-${num}">▸ ${numVersoes} versões</button>`
      : `<span style="color:var(--mid);font-size:11px;font-style:italic">1 versão</span>`;

    tr.innerHTML = `<td><strong>Nº ${num}</strong>${principal.oculto?' <span style="font-size:10px;color:var(--mid)">(oculto)</span>':''}${rascunhoBadge}${numVersoes > 1 ? '<br>' + btnExpandir : ''}</td>
      <td><strong>${dtSessao}</strong><br><span style="font-size:11px;color:var(--mid)">Salvo em ${dtStr}</span></td>
      <td>${principal.tipo_sessao||'—'}</td>
      <td>${grauCurto(principal.grau_sessao)}</td>
      <td>${principal.gerado_por||'—'}</td>
      <td>${statusBadge}</td>
      <td><div class="tbl-actions">
        <button class="btn-link" onclick="previewBalaustre('${principal.id}')">Visualizar</button>
        <button class="btn-link" onclick="carregarParaEdicao('${principal.id}')">Editar</button>
        ${btnApr}
        ${btnOc}
      </div></td>`;
    tbody.appendChild(tr);

    // Linhas de versões (ocultas por padrão)
    if (numVersoes > 1) {
      versoes.forEach((ver, idx) => {
        if (idx === 0) return; // pula a principal, já mostrada
        const trVer = document.createElement('tr');
        trVer.className = `bal-row-versao bal-versao-${num}`;
        trVer.style.display = 'none';
        trVer.style.background = 'rgba(184,151,42,.04)';

        const verDtHr = ver.atualizado_em || ver.criado_em;
        const verDtStr = verDtHr ? new Date(verDtHr).toLocaleString('pt-BR', {day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
        const verRascunho = ver.rascunho
          ? `<span style="font-size:10px;padding:2px 7px;border-radius:10px;background:rgba(184,151,42,.15);color:var(--gold);border:.5px solid var(--border2)">Rascunho</span>`
          : `<span style="font-size:10px;padding:2px 7px;border-radius:10px;background:rgba(41,128,185,.15);color:var(--info);border:.5px solid rgba(41,128,185,.3)">Final</span>`;

        const btnApagarVer = isAdm()
          ? `<button class="btn-link" style="color:var(--danger)" onclick="apagarVersao('${ver.id}')">Ocultar</button>`
          : '';

        trVer.innerHTML = `<td style="padding-left:1rem;color:var(--mid)">↳ ${verRascunho}</td>
          <td style="font-size:12px">Salvo em ${verDtStr}</td>
          <td colspan="3" style="font-size:12px;color:var(--mid);font-style:italic">Versão anterior — ${ver.gerado_por||'—'}</td>
          <td>${ver.aprovado ? '<span class="status-ok-badge">✓ Aprovado</span>' : '<span class="status-pend-badge">Pendente</span>'}</td>
          <td><div class="tbl-actions">
            <button class="btn-link" onclick="previewBalaustre('${ver.id}')">Visualizar</button>
            <button class="btn-link" onclick="carregarParaEdicao('${ver.id}')">Editar</button>
            ${btnApagarVer}
          </div></td>`;
        tbody.appendChild(trVer);
      });
    }
  });

  document.getElementById('bal-table').style.display = 'table';
}

function toggleVersoes(num) {
  const rows = document.querySelectorAll('.bal-versao-' + num);
  const btn = document.getElementById('btn-exp-' + num);
  const isOpen = rows[0] && rows[0].style.display !== 'none';
  rows.forEach(r => r.style.display = isOpen ? 'none' : '');
  if (btn) btn.innerHTML = (isOpen ? '▸ ' : '▾ ') + (rows.length + 1) + ' versões';
}

async function apagarVersao(id) {
  // v030: nada é apagado; a versão fica oculta (ver em "Mostrar Ocultos")
  if (!confirm('Ocultar esta versão? Ela continua salva e aparece em "Mostrar Ocultos".')) return;
  if (DB_CONFIGURED && !id.startsWith('local_')) {
    const { error } = await db.from('balaustres').update({ oculto: true }).eq('id', id);
    if (error) { aviso('Não foi possível ocultar: ' + error.message, 'err'); return; }
  }
  aviso('✓ Versão ocultada.');
  const lista = lsGetAll(currentLoja.id).map(b => b.id === id ? { ...b, oculto: true } : b);
  lsSave(currentLoja.id, lista);
  carregarBalaustres();
}

async function verBalaustre(id) {
  let data = null;
  if (DB_CONFIGURED) { try { const r = await db.from('balaustres').select('*').eq('id', id).single(); data = r.data; } catch(e) {} }
  if (!data) data = lsGet(currentLoja.id, id);
  if (!data) return;
  modalBalData = data;
  document.getElementById('modal-bal-title').textContent = `Balaústre Nº ${data.num_balaustre} — ${data.data_sessao ? new Date(data.data_sessao+'T12:00:00').toLocaleDateString('pt-BR') : ''}`;
  const d = data.dados || {};
  document.getElementById('modal-bal-body').innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px">
    <div><strong>Sessão nº:</strong> ${data.num_balaustre}</div>
    <div><strong>Data:</strong> ${data.data_sessao ? new Date(data.data_sessao+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'}) : '—'}</div>
    <div><strong>Grau:</strong> ${data.grau_sessao||'—'}</div>
    <div><strong>Tipo:</strong> ${data.tipo_sessao||'—'}</div>
    <div><strong>Abertura:</strong> ${d.hora_abert||'—'}</div>
    <div><strong>Encerramento:</strong> ${d.hora_enc||'—'}</div>
    <div><strong>Preside:</strong> ${d.vm_titulo||''} ${d.vm||'—'}</div>
    <div><strong>Secretário:</strong> ${d.sec||'—'}</div>
    <div><strong>Bal. anterior:</strong> ${d.bal_ant||'—'}${d.bal_ant_obs ? '<br><span style="font-size:11px;color:var(--mid)">'+d.bal_ant_obs+'</span>' : ''}</div>
    <div><strong>Tronco:</strong> R$ ${d.tronco||'0,00'}</div>
  </div>
  <div style="font-size:11px;color:var(--mid);margin-top:.8rem">Lavrado por: ${data.gerado_por||'—'} em ${data.criado_em ? new Date(data.criado_em).toLocaleString('pt-BR') : '—'}</div>`;
  document.getElementById('modal-bal').classList.add('open');
}

function editarBalaustreModal() { closeModal('modal-bal'); if (modalBalData) carregarParaEdicao(modalBalData.id); }
async function gerarDocxFromModal() { if (modalBalData) { carregarFormulario(modalBalData); closeModal('modal-bal'); setTimeout(() => baixarDocx(), 300); } }

async function carregarParaEdicao(id) {
  let data = null;
  if (DB_CONFIGURED) { try { const r = await db.from('balaustres').select('*').eq('id', id).single(); data = r.data; } catch(e) {} }
  if (!data) data = lsGet(currentLoja.id, id);
  if (!data) return;
  editingBalaustreId = id;
  carregarFormulario(data);
  showTabById('t-novo');
  window.scrollTo(0,0);
}

function carregarFormulario(b) {
  const d = b.dados || {};
  sv('num_bal', b.num_balaustre); sv('data_sessao', b.data_sessao);
  // Popular graus e selecionar o valor salvo (nome ritual)
  popularSelectGrauBalaustre(b.grau_sessao);
  sv('tipo', b.tipo_sessao); sv('exp1', d.exp1); sv('exp2', d.exp2); sv('exp3', d.exp3); toggleExpertos();
  sv('hora_abert', d.hora_abert); sv('hora_enc', d.hora_enc);
  sv('vm_titulo', tituloLegado(d.vm_titulo)); sv('vm', d.vm); sv('madj', d.madj);
  sv('vig1', d.vig1); sv('vig2', d.vig2); sv('orad', d.orad); sv('sec', d.sec);
  sv('tes', d.tes); sv('chanc', d.chanc); sv('mcer', d.mcer);
  sv('diac1', d.diac1); sv('diac2', d.diac2); sv('hosp', d.hosp);
  sv('gte', d.gte); sv('gti', d.gti); sv('pbandeira', d.pbandeira);
  sv('pespada', d.pespada); sv('ajur', d.ajur); sv('biblio', d.biblio); sv('mharm', d.mharm);
  sv('bal_ant', d.bal_ant); sv('bal_ant_obs', d.bal_ant_obs); toggleBalAntObs(); sv('landmark_titulo', tituloLegado(d.landmark_titulo));
  sv('landmark_num', d.landmark_num); sv('landmark_quem', d.landmark_quem);
  sv('estudos', d.estudos); sv('tronco', d.tronco); sv('data_aprov', d.data_aprov);
  limparDinamicos();
  (d.bolsaItems||[]).forEach(x => { addBolsa(); const id=bolsas[bolsas.length-1]; sv('bs_ir_'+id,x.ir); sv('bs_tema_'+id,x.tema); });
  (d.ordemItems||[]).forEach(x => { addOrdem(); sv('od_txt_'+ordens[ordens.length-1],x); });
  (d.extrasItems||[]).forEach(x => { addExtra(); const id=extras[extras.length-1]; sv('ex_cargo_'+id,x.cargo); sv('ex_nome_'+id,x.nome); });
  ['sul','nor','ori'].forEach(col => {
    (d[col+'Items']||[]).forEach(x => { addPalavra(col); const id=palavras[col][palavras[col].length-1]; sv('pw_ir_'+id,x.ir); sv('pw_txt_'+id,x.txt); });
  });
  setFormStatus('Balaústre carregado para edição.','ok');
}

function limparDinamicos() {
  bolsas=[]; ordens=[]; extras=[]; palavras={sul:[],nor:[],ori:[]};
  ['bolsa_list','ordem_list','extras_list','sul_list','nor_list','ori_list'].forEach(id => { document.getElementById(id).innerHTML=''; });
}

// ════════════════════════════════════════════════════════════════
// SALVAR BALAÚSTRE
// ════════════════════════════════════════════════════════════════
async function salvarRascunho() {
  if (!currentUser || !currentLoja) return;
  const num = parseInt(v('num_bal'));
  if (!num || !v('data_sessao')) { setFormStatus('Preencha o nº e a data.','err'); return; }
  const agora = new Date();
  const dataHora = agora.toLocaleDateString('pt-BR').replace(/\//g,'-') + '_' + agora.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}).replace(':','-');
  const nomeArq = `${currentLoja.nome} - Balaústre ${String(num).padStart(3,'0')} - ${dataHora}`;
  document.getElementById('btn-salvar').disabled = true;

  const payload = {
    loja_id: currentLoja.id, num_balaustre: num, data_sessao: v('data_sessao'),
    grau_sessao: v('grau'), tipo_sessao: v('tipo'), gerado_por: currentUser.nome,
    nome_arquivo: nomeArq, rascunho: true, dados: coletarDados(),
    atualizado_em: new Date().toISOString()
  };

  // Substituir rascunho existente do mesmo número/loja
  const res = await upsertVersao(payload, 'rascunho');

  document.getElementById('btn-salvar').disabled = false;
  editingBalaustreId = null;
  if (!res.ok) { setFormStatus('Erro ao salvar: ' + res.erro, 'err'); aviso('Não foi possível salvar o rascunho: ' + res.erro, 'err'); return; }
  setFormStatus('✦ Rascunho salvo: ' + nomeArq, 'ok');
  aviso('✓ Rascunho salvo com sucesso.');
}

async function salvarBalaustre(gerarFlag, formato) {
  if (!currentUser || !currentLoja) return;
  const num = parseInt(v('num_bal'));
  if (!num || !v('data_sessao')) { setFormStatus('Preencha o nº e a data.','err'); return; }
  if (!validarObrigatorios()) return;   // v024: campos usados na redação
  ['btn-salvar','btn-salvar-sem','btn-gerar-docx','btn-gerar-pdf'].forEach(id => { const el=document.getElementById(id); if(el) el.disabled=true; });
  setFormStatus('Salvando...','');

  const payload = {
    loja_id: currentLoja.id, num_balaustre: num, data_sessao: v('data_sessao'),
    grau_sessao: v('grau'), tipo_sessao: v('tipo'), gerado_por: currentUser.nome,
    dados: coletarDados(), rascunho: false,
    atualizado_em: new Date().toISOString()
  };

  // Substituir versão final existente do mesmo número/loja
  const res = await upsertVersao(payload, 'final');

  ['btn-salvar','btn-salvar-sem','btn-gerar-docx','btn-gerar-pdf'].forEach(id => { const el=document.getElementById(id); if(el) el.disabled=false; });
  if (!res.ok) { setFormStatus('Erro ao salvar: ' + res.erro, 'err'); aviso('Não foi possível salvar o balaústre: ' + res.erro, 'err'); return; }
  setFormStatus('✦ Balaústre salvo!','ok');
  aviso('✓ Balaústre salvo com sucesso.');
  editingBalaustreId = null;
  if (gerarFlag) formato === 'pdf' ? gerarPDF() : baixarDocx();
}

// Insere ou substitui a versão (rascunho ou final) do mesmo balaústre
async function upsertVersao(payload, tipo) {
  const isRascunho = tipo === 'rascunho';
  let gravouNoBanco = !DB_CONFIGURED, erroBanco = null;

  if (DB_CONFIGURED) {
    try {
      // Buscar versão existente do mesmo tipo/número/loja
      const { data: existentes } = await db.from('balaustres')
        .select('id')
        .eq('loja_id', payload.loja_id)
        .eq('num_balaustre', payload.num_balaustre)
        .eq('rascunho', isRascunho);

      let r;
      if (existentes && existentes.length > 0) {
        // Atualiza a existente
        r = await db.from('balaustres').update(payload).eq('id', existentes[0].id);
      } else {
        // Insere nova
        r = await db.from('balaustres').insert([payload]);
      }
      if (r?.error) throw r.error;
      gravouNoBanco = true;
    } catch(e) { console.error('upsertVersao:', e); erroBanco = e.message || String(e); }
  }

  // Fallback local
  const lista = lsGetAll(currentLoja.id);
  const idx = lista.findIndex(b =>
    b.num_balaustre === payload.num_balaustre && !!b.rascunho === isRascunho
  );
  if (idx >= 0) {
    lista[idx] = { ...lista[idx], ...payload };
  } else {
    lista.push({ ...payload, id: 'local_' + Date.now(), criado_em: new Date().toISOString() });
  }
  lista.sort((a,b) => new Date(b.atualizado_em||b.criado_em||0) - new Date(a.atualizado_em||a.criado_em||0));
  lsSave(currentLoja.id, lista);
  return { ok: gravouNoBanco, erro: erroBanco };
}

function coletarDados() {
  const bolsaItems  = bolsas.map(id=>({ir:v('bs_ir_'+id).trim(),tema:v('bs_tema_'+id).trim()})).filter(x=>x.ir||x.tema);
  const ordemItems  = ordens.map(id=>v('od_txt_'+id).trim()).filter(Boolean);
  const extrasItems = extras.map(id=>({cargo:v('ex_cargo_'+id),nome:v('ex_nome_'+id)})).filter(x=>x.cargo&&x.nome);
  const sulItems    = palavras.sul.map(id=>({ir:v('pw_ir_'+id).trim(),txt:v('pw_txt_'+id).trim()})).filter(x=>x.ir||x.txt);
  const norItems    = palavras.nor.map(id=>({ir:v('pw_ir_'+id).trim(),txt:v('pw_txt_'+id).trim()})).filter(x=>x.ir||x.txt);
  const oriItems    = palavras.ori.map(id=>({ir:v('pw_ir_'+id).trim(),txt:v('pw_txt_'+id).trim()})).filter(x=>x.ir||x.txt);
  return { hora_abert:v('hora_abert'),hora_enc:v('hora_enc'),vm_titulo:v('vm_titulo'),vm:v('vm'),madj:v('madj'),vig1:v('vig1'),vig2:v('vig2'),orad:v('orad'),sec:v('sec'),tes:v('tes'),chanc:v('chanc'),mcer:v('mcer'),diac1:v('diac1'),diac2:v('diac2'),hosp:v('hosp'),gte:v('gte'),gti:v('gti'),pbandeira:v('pbandeira'),pespada:v('pespada'),ajur:v('ajur'),biblio:v('biblio'),mharm:v('mharm'),exp1:expertos()[0],exp2:expertos()[1],exp3:expertos()[2],bal_ant:v('bal_ant'),bal_ant_obs:v('bal_ant_obs'),landmark_titulo:v('landmark_titulo'),landmark_num:v('landmark_num'),landmark_quem:v('landmark_quem'),estudos:v('estudos'),tronco:v('tronco'),data_aprov:v('data_aprov'),bolsaItems,ordemItems,extrasItems,sulItems,norItems,oriItems };
}

