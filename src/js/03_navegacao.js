// ════════════════════════════════════════════════════════════════
// NAVEGAÇÃO
// ════════════════════════════════════════════════════════════════
function showTab(btn) {
  const id = btn.dataset.tab;
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  btn.classList.add('active');
  if (id === 't-balaustres') carregarBalaustres();
  if (id === 't-membros') carregarMembros();
  if (id === 't-lojas') carregarLojas();
  if (id === 't-novo') sugerirProximoNumero();
}

async function sugerirProximoNumero() {
  // Só sugere se está criando novo (não em edição) e o campo estiver vazio
  if (editingBalaustreId) return;
  const campo = document.getElementById('num_bal');
  if (!campo || campo.value) return;
  if (!currentLoja) return;

  let ultimo = 0;
  if (DB_CONFIGURED) {
    try {
      const { data } = await db.from('balaustres')
        .select('num_balaustre')
        .eq('loja_id', currentLoja.id)
        .order('num_balaustre', { ascending: false })
        .limit(1);
      if (data && data.length) ultimo = data[0].num_balaustre || 0;
    } catch(e) {}
  }
  // Fallback: pega do localStorage
  if (!ultimo) {
    const lista = lsGetAll(currentLoja.id);
    if (lista.length) ultimo = Math.max(...lista.map(b => b.num_balaustre || 0));
  }

  campo.value = ultimo + 1;
}

function showTabById(id) {
  const btn = document.querySelector(`.nav-tab[data-tab="${id}"]`);
  if (btn) showTab(btn); else {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.getElementById(id)?.classList.add('active');
  }
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  modalBalData = null;
}

// ════════════════════════════════════════════════════════════════
// STORAGE LOCAL
// ════════════════════════════════════════════════════════════════
function lsKey(lojaId) { return 'bal_' + lojaId; }
function lsGetAll(lojaId) { try { return JSON.parse(localStorage.getItem(lsKey(lojaId)) || '[]'); } catch { return []; } }
function lsSave(lojaId, l) { localStorage.setItem(lsKey(lojaId), JSON.stringify(l)); }
function lsUpsert(lojaId, payload, id) {
  const lista = lsGetAll(lojaId);
  if (id) {
    const i = lista.findIndex(b => b.id === id);
    if (i >= 0) lista[i] = {...lista[i], ...payload, atualizado_em: new Date().toISOString()};
    else lista.push({...payload, id, criado_em: new Date().toISOString()});
  } else {
    lista.push({...payload, id: 'local_' + Date.now(), criado_em: new Date().toISOString()});
  }
  lista.sort((a,b) => (b.num_balaustre||0) - (a.num_balaustre||0));
  lsSave(lojaId, lista);
}
function lsGet(lojaId, id) { return lsGetAll(lojaId).find(b => b.id === id) || null; }
function lsOcultar(lojaId, id, ocultar) {
  const lista = lsGetAll(lojaId);
  const i = lista.findIndex(b => b.id === id);
  if (i >= 0) { lista[i].oculto = ocultar; lsSave(lojaId, lista); }
}
function lsAprovar(lojaId, id, aprovado) {
  const lista = lsGetAll(lojaId);
  const i = lista.findIndex(b => b.id === id);
  if (i >= 0) { lista[i].aprovado = aprovado; lsSave(lojaId, lista); }
}


// v029: no celular as tabelas viram cartões; cada célula recebe o título da sua coluna
function rotularTabela(tbl) {
  const titulos = [...tbl.querySelectorAll('thead th')].map(th => th.textContent.trim());
  tbl.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => {
    if (!td.hasAttribute('data-label') && td.colSpan === 1) td.setAttribute('data-label', titulos[i] || '');
  }));
}
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('table.tbl').forEach(tbl => {
    const tb = tbl.querySelector('tbody');
    if (tb) new MutationObserver(() => rotularTabela(tbl)).observe(tb, { childList: true, subtree: true });
  });
});

// v035: aviso flutuante após salvar (ok = verde, err = vermelho)
function aviso(msg, tipo) {
  let el = document.getElementById('aviso-flutuante');
  if (!el) { el = document.createElement('div'); el.id = 'aviso-flutuante'; document.body.appendChild(el); }
  el.textContent = msg;
  el.className = 'aviso-flutuante ' + (tipo === 'err' ? 'aviso-err' : 'aviso-ok') + ' aviso-on';
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('aviso-on'), tipo === 'err' ? 6000 : 3000);
}
