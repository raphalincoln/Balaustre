// ════════════════════════════════════════════════════════════════
// BALAÚSTRE ANTERIOR — toggle obs field
// ════════════════════════════════════════════════════════════════
function toggleBalAntObs() {
  const val = v('bal_ant');
  const show = val === 'Aprovado com ressalvas' || val === 'Reprovado';
  document.getElementById('bal_ant_obs_wrap').style.display = show ? '' : 'none';
  if (!show) document.getElementById('bal_ant_obs').value = '';
}

// v023: Irmãos Expertos só aparecem (e só entram no documento) em sessão Iniciática
function toggleExpertos() {
  const el = document.getElementById('expertos_wrap');
  if (el) el.style.display = v('tipo') === 'Iniciática' ? '' : 'none';
}
function expertos() {
  return v('tipo') === 'Iniciática' ? [v('exp1'), v('exp2'), v('exp3')] : ['', '', ''];
}

// Retorna a frase do parágrafo "balaústre anterior" ajustada ao caso
// Formata valor numérico do tronco em padrão brasileiro (ex: 165,00)
function formatarTronco(input) {
  const raw = (input.value || '').toString().replace(',', '.');
  const n = parseFloat(raw);
  if (isNaN(n)) { input.value = ''; return; }
  input.value = n.toFixed(2);
}
function troncoFormatado() {
  const raw = (v('tronco') || '').toString().replace(',', '.');
  const n = parseFloat(raw);
  if (isNaN(n)) return '0,00';
  return n.toFixed(2).replace('.', ',');
}

function fraseBalAnt() {
  const val = v('bal_ant');
  const obs = sym(v('bal_ant_obs'));
  if (val === 'Leitura suprimida') return 'A leitura do balaústre da reunião anterior foi suprimida.';
  if (val === 'Adiada a aprovação') return 'A aprovação do balaústre da reunião anterior foi adiada' + (obs ? ', pelo seguinte motivo: ' + ponto(obs) : '.');
  return 'O balaústre da reunião anterior foi ' + val.toLowerCase()
    + (obs ? ', tendo sido registrado o seguinte: ' + ponto(obs) : '.');
}

// ════════════════════════════════════════════════════════════════
// PREVIEW DO BALAÚSTRE (abre PDF na janela)
// ════════════════════════════════════════════════════════════════
async function previewBalaustre(id) {
  let data = null;
  if (DB_CONFIGURED) { try { const r = await db.from('balaustres').select('*').eq('id', id).single(); data = r.data; } catch(e) {} }
  if (!data) data = lsGet(currentLoja.id, id);
  if (!data) return;

  // Temporariamente carrega os dados no formulário para usar buildTextoPDF
  const savedEditing = editingBalaustreId;
  carregarFormulario(data);

  const loja = currentLoja || {};
  const num = data.num_balaustre;
  const conteudo = buildTextoPDF();
  const nomeArq = loja.nome + ' - Balaústre ' + String(num).padStart(3,'0');

  // Restaura estado
  editingBalaustreId = savedEditing;

  const statusBadge = data.aprovado
    ? '<div style="text-align:center;margin:12px 0;padding:6px 20px;display:inline-block;background:#d4edda;border:1px solid #28a745;border-radius:4px;color:#155724;font-weight:bold">✓ APROVADO</div>'
    : '<div style="text-align:center;margin:12px 0;padding:6px 20px;display:inline-block;background:#fff3cd;border:1px solid #ffc107;border-radius:4px;color:#856404">⏳ Pendente de Aprovação</div>';

  const geradoEm = new Date().toLocaleString('pt-BR');

  const css = [
    'body{font-family:"Times New Roman",serif;font-size:12pt;margin:2.5cm;line-height:1.6;text-align:justify;color:#111}',
    'h1{text-align:center;font-size:13pt;margin-bottom:4px}',
    'h2{text-align:center;font-size:12pt;font-style:italic;margin-bottom:6px}',
    '.status-wrap{text-align:center;margin-bottom:16px}',
    'p{margin-bottom:8px}.cargo{margin-left:20px}',
    '.coluna-titulo{margin-top:14px;font-weight:bold}.coluna-item{margin-left:30px}',
    '.assinatura{margin-top:70px;display:flex;justify-content:space-between;text-align:center}',
    '.assinatura div{flex:1;border-top:1px solid #333;padding-top:6px;margin:0 20px;font-size:11pt}',
    '.page-num{text-align:right;font-size:9pt;color:#777;margin-top:30px}',
    '@media print{@page{margin:2cm;size:A4}.no-print{display:none}}'
  ].join('');

  const html = '<!DOCTYPE html><html><head>'
    + '<meta charset="UTF-8">'
    + '<title>' + nomeArq + '</title>'
    + '<style>' + css + '</style>'
    + '</head><body>'
    + '<div class="no-print status-wrap">' + statusBadge + '</div>'
    + conteudo
    + assinaturasHtml()
    + '<div class="page-num">Gerado em ' + geradoEm + '</div>'
    + '<div class="no-print" style="text-align:center;margin-top:20px">'
    +   '<button onclick="window.print()" style="padding:10px 30px;font-size:14px;cursor:pointer;background:#b8972a;color:#fff;border:none;border-radius:3px">Imprimir / Salvar PDF</button>'
    + '</div>'
    + '</body></html>';

  const win = window.open('', '_blank');
  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(() => { try { win.print(); } catch(e) {} }, 600);
}

// ════════════════════════════════════════════════════════════════
// HELPERS FORM
// ════════════════════════════════════════════════════════════════
function v(id) { return (document.getElementById(id)||{}).value||''; }
function sv(id, val) { const el=document.getElementById(id); if(el && val!=null) el.value=val; }
function setFormStatus(msg, type) { const el=document.getElementById('form-status'); if(el){el.textContent=msg;el.className='status-bar '+(type||'');} }

// v024: identificador único por linha. Antes era Date.now(): ao carregar um balaústre salvo,
// várias linhas nasciam no mesmo milissegundo com o mesmo id e o sistema lia sempre a mesma.
let _ultimoId = 0;
function novoId() { _ultimoId = Math.max(_ultimoId + 1, Date.now()); return _ultimoId; }

function addBolsa() {
  const id=novoId(); bolsas.push(id);
  const d=document.createElement('div'); d.className='dyn-row'; d.id='bs_'+id;
  d.innerHTML=`<input type="text" list="ob-dl" placeholder="Nome do Ir.·." id="bs_ir_${id}" style="max-width:200px" autocomplete="off">
    <textarea placeholder="Tema / Assunto" id="bs_tema_${id}" style="min-height:54px;flex:1;font-family:'Crimson Pro',serif;font-size:13px;resize:vertical"></textarea>
    <button class="btn-rm" onclick="rm('bs_',${id},bolsas)">×</button>`;
  document.getElementById('bolsa_list').appendChild(d);
}
function addOrdem() {
  const id=novoId(); ordens.push(id);
  const d=document.createElement('div'); d.className='dyn-row'; d.id='od_'+id;
  d.innerHTML=`<textarea placeholder="Descrição do item" id="od_txt_${id}" style="min-height:54px;flex:1;font-family:'Crimson Pro',serif;font-size:13px;resize:vertical"></textarea>
    <button class="btn-rm" onclick="rm('od_',${id},ordens)">×</button>`;
  document.getElementById('ordem_list').appendChild(d);
}
function addExtra() {
  const id=novoId(); extras.push(id);
  const d=document.createElement('div'); d.className='dyn-row'; d.id='ex_'+id;
  d.innerHTML=`<input type="text" list="cargos-dl" placeholder="Cargo" id="ex_cargo_${id}" autocomplete="off" style="max-width:180px">
    <input type="text" list="ob-dl" placeholder="Nome do Ir.·." id="ex_nome_${id}" autocomplete="off">
    <button class="btn-rm" onclick="rmExtra(${id})">×</button>`;
  document.getElementById('extras_list').appendChild(d);
}
function addPalavra(col) {
  const id=novoId(); palavras[col].push(id);
  const d=document.createElement('div'); d.className='dyn-row'; d.id='pw_'+id;
  d.innerHTML=`<input type="text" list="ob-dl" placeholder="Nome do Ir.·." id="pw_ir_${id}" style="max-width:200px" autocomplete="off">
    <textarea placeholder="O que disse / comunicou" id="pw_txt_${id}" style="min-height:54px;flex:1;font-family:'Crimson Pro',serif;font-size:13px;resize:vertical"></textarea>
    <button class="btn-rm" onclick="rmPalavra('${col}',${id})">×</button>`;
  document.getElementById(col+'_list').appendChild(d);
}
function rm(prefix,id,arr) { arr.splice(arr.indexOf(id),1); document.getElementById(prefix+id).remove(); }
function rmExtra(id) { extras=extras.filter(x=>x!==id); document.getElementById('ex_'+id).remove(); }
function rmPalavra(col,id) { palavras[col]=palavras[col].filter(x=>x!==id); document.getElementById('pw_'+id).remove(); }

