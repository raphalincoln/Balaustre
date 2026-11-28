// ════════════════════════════════════════════════════════════════
// HELPERS DE EXTENSO (datas, horas, números)
// ════════════════════════════════════════════════════════════════
function numExt(n) {
  const u = ['','Um','Dois','Três','Quatro','Cinco','Seis','Sete','Oito','Nove','Dez','Onze','Doze','Treze','Quatorze','Quinze','Dezesseis','Dezessete','Dezoito','Dezenove'];
  const dz = ['','','Vinte','Trinta','Quarenta','Cinquenta','Sessenta','Setenta','Oitenta','Noventa'];
  const ct = ['','Cento','Duzentos','Trezentos','Quatrocentos','Quinhentos','Seiscentos','Setecentos','Oitocentos','Novecentos'];
  if (n===0) return 'Zero';
  if (n===100) return 'Cem';
  if (n<20) return u[n];
  if (n<100) return dz[Math.floor(n/10)] + (n%10 ? ' e '+u[n%10] : '');
  if (n<1000) return ct[Math.floor(n/100)] + (n%100 ? ' e '+numExt(n%100) : '');
  return n;
}

function dataExt(ds) {
  if (!ds) return { dia:'___', mes:'___', ano_ev:'___', ano_vl:'___' };
  const [y,m,d] = ds.split('-').map(Number);
  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const ord = ['','Primeiro','Segundo','Terceiro','Quarto','Quinto','Sexto','Sétimo','Oitavo','Nono','Décimo','Décimo Primeiro','Décimo Segundo','Décimo Terceiro','Décimo Quarto','Décimo Quinto','Décimo Sexto','Décimo Sétimo','Décimo Oitavo','Décimo Nono','Vigésimo','Vigésimo Primeiro','Vigésimo Segundo','Vigésimo Terceiro','Vigésimo Quarto','Vigésimo Quinto','Vigésimo Sexto','Vigésimo Sétimo','Vigésimo Oitavo','Vigésimo Nono','Trigésimo','Trigésimo Primeiro'];
  const evMap = {2025:'dois mil e Vinte e Cinco',2026:'dois mil e Vinte e Seis',2027:'dois mil e Vinte e Sete',2028:'dois mil e Vinte e Oito',2029:'dois mil e Vinte e Nove',2030:'dois mil e Trinta'};
  const vlMap = {2025:'seis mil e Vinte e Cinco',2026:'seis mil e Vinte e Seis',2027:'seis mil e Vinte e Sete',2028:'seis mil e Vinte e Oito',2029:'seis mil e Vinte e Nove',2030:'seis mil e Trinta'};
  return { dia: ord[d]||d, mes: meses[m-1], ano_ev: evMap[y]||y, ano_vl: vlMap[y]||(y+4000) };
}

function horaExt(h) {
  if (!h) return '___';
  const [hr,mn] = h.split(':').map(Number);
  const he = ['zero','uma','duas','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove','vinte','vinte e uma','vinte e duas','vinte e três'];
  const mins = ['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove','vinte','vinte e um','vinte e dois','vinte e três','vinte e quatro','vinte e cinco','vinte e seis','vinte e sete','vinte e oito','vinte e nove','trinta','trinta e um','trinta e dois','trinta e três','trinta e quatro','trinta e cinco','trinta e seis','trinta e sete','trinta e oito','trinta e nove','quarenta','quarenta e um','quarenta e dois','quarenta e três','quarenta e quatro','quarenta e cinco','quarenta e seis','quarenta e sete','quarenta e oito','quarenta e nove','cinquenta','cinquenta e um','cinquenta e dois','cinquenta e três','cinquenta e quatro','cinquenta e cinco','cinquenta e seis','cinquenta e sete','cinquenta e oito','cinquenta e nove'];
  const mStr = mn===0 ? '' : 'e ' + (mins[mn]||mn) + ' ';
  return (he[hr]||hr) + ' horas ' + mStr + 'minutos';
}

// ════════════════════════════════════════════════════════════════
// GERAR PDF (via print do browser)
// ════════════════════════════════════════════════════════════════
async function gerarPDF() {
  const num = parseInt(v('num_bal'));
  if (!num) { setFormStatus('Preencha o número do balaústre.', 'err'); return; }
  const loja = currentLoja || LOJAS_FIXAS[0];
  const nomeArquivo = loja.nome + ' - Balaustre ' + String(num).padStart(3,'0');
  const conteudo = buildTextoPDF();
  const assinaturaLabel = v('vm_titulo') && v('vm_titulo').includes('V.') ? "Ven.'.M.'." : "M.'.I.'.";
  const logoSrc = loja.logo_b64
    ? 'data:image/jpeg;base64,' + loja.logo_b64
    : (document.getElementById('tb-logo')?.src || '');
  const nomeLojaHeader = 'A.\u2019.R.\u2019.L.\u2019.S.\u2019. ' + (loja.nome || 'Luz Suprema n\u00ba10');

  const css = 'body{font-family:"Times New Roman",serif;font-size:12pt;margin:2.5cm 2.5cm 2.5cm 2.5cm;line-height:1.6;text-align:justify}'
    + '.pdf-header{display:flex;align-items:center;justify-content:space-between;padding-bottom:8px;border-bottom:1px solid #333;margin-bottom:14px}'
    + '.pdf-header img{width:70px;height:70px;object-fit:contain}'
    + '.pdf-header .hdr-title{flex:1;text-align:center;font-family:"Times New Roman",serif;font-size:16pt;font-weight:normal}'
    + 'h1{text-align:center;font-size:13pt;margin-bottom:4px}'
    + 'h2{text-align:center;font-size:12pt;font-style:italic;margin-bottom:16px}'
    + 'p{margin-bottom:8px}.cargo{margin-left:20px}'
    + '.coluna-titulo{margin-top:14px;font-weight:bold}.coluna-item{margin-left:30px}'
    + '.assinatura{margin-top:70px;display:flex;justify-content:space-between;text-align:center}'
    + '.assinatura div{flex:1;border-top:1px solid #333;padding-top:6px;margin:0 20px}'
    + '@media print{@page{margin:1.5cm 2cm 2cm 2cm}.no-print{display:none} .pdf-header{position:running(header)} @page{@top-center{content:element(header)}}}';

  const headerHtml = '<div class="pdf-header">'
    + (logoSrc ? '<img src="' + logoSrc + '" alt="">' : '<div style="width:70px"></div>')
    + '<div class="hdr-title">' + nomeLojaHeader + '</div>'
    + (logoSrc ? '<img src="' + logoSrc + '" alt="">' : '<div style="width:70px"></div>')
    + '</div>';

  const html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>' + nomeArquivo + '</title>'
    + '<style>' + css + '</style></head><body>'
    + headerHtml
    + conteudo
    + '<div class="assinatura">'
    + '<div>Orad.\'.</div><div>' + assinaturaLabel + '</div><div>Secr.\'.</div>'
    + '</div>'
    + '<div class="no-print" style="text-align:center;margin-top:20px">'
    + '<button onclick="window.print()" style="padding:10px 30px;font-size:14px;cursor:pointer;background:#b8972a;color:#fff;border:none;border-radius:3px">Imprimir / Salvar PDF</button>'
    + '</div></body></html>';
  const win = window.open('', '_blank');
  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(function(){ try { win.print(); } catch(e){} }, 600);
}


function buildTextoPDF() {
  const loja = currentLoja || LOJAS_FIXAS[0];
  const num = parseInt(v('num_bal'));
  const dt = dataExt(v('data_sessao'));
  const dtA = dataExt(v('data_aprov'));
  const ord = ['','Primeiro','Segundo','Terceiro','Quarto','Quinto','Sexto','Sétimo','Oitavo','Nono','Décimo',
               'Décimo Primeiro','Décimo Segundo','Décimo Terceiro','Décimo Quarto','Décimo Quinto',
               'Décimo Sexto','Décimo Sétimo','Décimo Oitavo','Décimo Nono','Vigésimo'];

  const bolsaArr = bolsas.map(id=>({ir:v('bs_ir_'+id),tema:v('bs_tema_'+id)})).filter(x=>x.ir.trim());
  const ordemArr = ordens.map(id=>v('od_txt_'+id)).filter(Boolean);
  const sulArr   = palavras.sul.map(id=>({ir:v('pw_ir_'+id).trim(),txt:v('pw_txt_'+id).trim()})).filter(x=>x.ir||x.txt);
  const norArr   = palavras.nor.map(id=>({ir:v('pw_ir_'+id).trim(),txt:v('pw_txt_'+id).trim()})).filter(x=>x.ir||x.txt);
  const oriArr   = palavras.ori.map(id=>({ir:v('pw_ir_'+id).trim(),txt:v('pw_txt_'+id).trim()})).filter(x=>x.ir||x.txt);

  function prefixo(ir) {
    return ir.trim().toLowerCase() === v('vm').trim().toLowerCase()
      ? v('vm_titulo') + ' ' + ir
      : "I.'. " + ir;
  }

  function colunaHtml(titulo, items, vazio) {
    let html = `<p class="coluna-titulo">${titulo}</p>`;
    if (!items.length) return html + `<p class="coluna-item">${vazio}</p>`;
    items.forEach(it => { html += `<p class="coluna-item">${prefixo(it.ir)} - ${it.txt}</p>`; });
    return html;
  }

  const cargos = [
    ['1º Vig', v('vig1')], ['2º Vig', v('vig2')], ['Orad', v('orad')],
    ['Sec', v('sec')], ['Tes', v('tes')], ['Chanc', v('chanc')],
    ['M∴ Cer', v('mcer')], ['1º Diac', v('diac1')], ['2º Diac', v('diac2')],
    ['Hosp', v('hosp')], ['G∴T∴ Ext', v('gte')], ['G∴T∴ Int', v('gti')],
    ['Porta-Bandeira', v('pbandeira')], ['Porta-Espada', v('pespada')],
    ['Assessor Jur', v('ajur')], ['Biblio', v('biblio')], ['M∴ Harm', v('mharm')],
    ...extras.map(id=>([v('ex_cargo_'+id), v('ex_nome_'+id)])).filter(c=>c[0]&&c[1])
  ].filter(c=>c[1]);

  return `
    <h1>À G∴L∴ D∴ G∴ A∴ D∴ U∴</h1>
    <h2>Fundada em ${loja.fundacao_vl||'11-09-6017'} V.'.L.'.</h2>
    <p><strong>Balaústre de número ${numExt(num)}.</strong> No ${dt.dia} dia do mês de ${dt.mes} do ano de ${dt.ano_ev} da E.'.V.'. e do ano ${dt.ano_vl} da V.'.L.'., as ${horaExt(v('hora_abert'))}, reunidos em sua sede, em lugar Claríssimo, Forte e Terrível aos Tiranos, situados debaixo da Abóboda Celeste do Zênite, aos ${loja.lat_ext||'vinte e três graus, trinta e dois minutos e cinquenta e um segundos'} da latitude Sul e ${loja.lon_ext||'quarenta e seis graus, trinta e oito minutos e dez segundos'} de longitude Oeste, a ${loja.alt_ext||'setecentos e sessenta'} metros acima do nível do mar, em território brasileiro, no Or.'. de ${loja.oriente||'São Paulo'} no Estado de ${loja.estado||'São Paulo'}, sito a ${loja.rua||'Rua Trapicheiro'}, número ${loja.rua_num||'Trezentos e Quarenta e Quatro'}, ${loja.bairro||'Vila Carrão'}, onde trabalha a A.'.R.'.L.'.S.'. ${loja.nome||'LUZ SUPREMA Nº 10'}, estando em número regular de seus OObr.'., cujas assinaturas constam em livro próprio de presenças certificado pelo Ir.'. Chanc.'. ${v('chanc')}, deram inícios aos trabalhos maçônicos em honra a ${loja.padroeiro||'São João'} nosso Padroeiro.</p>
    <p>A reunião foi presidida pelo ${v('vm_titulo')} ${v('vm')}.</p>
    ${cargos.map(c=>`<p class="cargo">${c[0]}∴ ${c[1]}</p>`).join('')}
    <p>Os trabalhos foram abertos ritualisticamente no Grau de ${v('grau')}.</p>
    <p>${fraseBalAnt()}</p>
    <p>A BOLSA DE PROPOSTA E INFORMAÇÕES cumpriu o seu giro regulamentar, colhendo ${String(bolsaArr.length).padStart(2,'0')} C∴C∴ol G∴Grav.∴ sendo estas os Trabalhos de:</p>
    ${bolsaArr.map(b=>`<p class="cargo">Ir∴ ${b.ir} Tema: ${b.tema}</p>`).join('') || '<p class="cargo">—</p>'}
    <p><strong>A ORDEM DO DIA:</strong></p>
    ${ordemArr.map(o=>`<p class="cargo">${o}</p>`).join('') || '<p class="cargo">—</p>'}
    <p>O Expediente conforme Decreto 003/2015, deverá ser lido um Landmark e o Landmark lido foi o de número ${v('landmark_num')||'—'}.</p>
    <p>O ${v('landmark_titulo')} ${v('landmark_quem')} explicou sobre o ${ord[parseInt(v('landmark_num'))]||v('landmark_num')||'—'} Landmark.</p>
    <p><strong>TEMPO DE ESTUDOS</strong></p>
    <p>${v('estudos')||'—'}</p>
    <p>O TRONCO DE BENEFICÊNCIA cumpriu o giro regular, colhendo a medalha cunhada de R$ ${troncoFormatado()} (reais).</p>
    <p><strong>A PALAVRA A BEM DA ORDEM GERAL E DO QUADRO EM PARTICULAR</strong></p>
    ${colunaHtml('Coluna do Sul:', sulArr, 'Reinou silêncio na coluna do Sul')}
    ${colunaHtml('Coluna do Norte:', norArr, 'Reinou silêncio na coluna do Norte')}
    ${colunaHtml('Oriente:', oriArr, 'Reinou silêncio no Oriente')}
    <p><strong>CONCLUSÕES:</strong> Já era ${horaExt(v('hora_enc'))}, quando os trabalhos foram encerrados ritualisticamente e não havendo mais manifestações dos presentes, por ata lavrada por este secretário eu, ${v('sec')}, tracei e lavrei o presente BALAÚSTRE, a fim de que a história através dos tempos possa registrar para os anais da maçonaria que Ilust. MM.'., Homens Livres e de Bons Costumes, empenharam-se no crescimento desta gloriosa instituição, berço de grandes homens e de conhecimentos profícuos, e que depois de lido, discutido e aprovado será assinado pelo ${v('vm_titulo').includes('V.') ? "Ven.'.M.'." : "M.'.I.'."} ${v('vm')}, pelo Ir.'. Orad.'. e pelo Secr.'. desta Ofic.'. do Or.'. de São Paulo, no ${dtA.dia} dia do mês de ${dtA.mes} do ano de ${dtA.ano_ev} da E.'.V.'. e do ano ${dtA.ano_vl} da V.'.L.'.</p>
  `;
}

async function baixarDocx() {
  const num = parseInt(v('num_bal'));
  if (!num || !v('data_sessao')) { setFormStatus('Preencha o número do balaústre e a data da sessão.', 'err'); return; }
  if (!window.JSZip) { setFormStatus('Aguarde o carregamento da biblioteca JSZip...', ''); return; }
  const btn = document.getElementById('btn-gerar-docx');
  if (btn) btn.disabled = true;
  const loja = currentLoja || LOJAS_FIXAS[0];
  const dt   = dataExt(v('data_sessao'));
  const dtA  = dataExt(v('data_aprov'));

  const ord = ['','Primeiro','Segundo','Terceiro','Quarto','Quinto','Sexto','Sétimo','Oitavo','Nono','Décimo',
               'Décimo Primeiro','Décimo Segundo','Décimo Terceiro','Décimo Quarto','Décimo Quinto',
               'Décimo Sexto','Décimo Sétimo','Décimo Oitavo','Décimo Nono','Vigésimo'];

  // Coleta bolsa / ordem / palavra
  const bolsaArr = bolsas.map(id => ({ ir: v('bs_ir_'+id), tema: v('bs_tema_'+id) })).filter(x=>x.ir.trim());
  const ordemArr = ordens.map(id => v('od_txt_'+id)).filter(Boolean);
  const sulArr   = palavras.sul.map(id=>({ir:v('pw_ir_'+id).trim(),txt:v('pw_txt_'+id).trim()})).filter(x=>x.ir||x.txt);
  const norArr   = palavras.nor.map(id=>({ir:v('pw_ir_'+id).trim(),txt:v('pw_txt_'+id).trim()})).filter(x=>x.ir||x.txt);
  const oriArr   = palavras.ori.map(id=>({ir:v('pw_ir_'+id).trim(),txt:v('pw_txt_'+id).trim()})).filter(x=>x.ir||x.txt);

  function xe(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  // Runs com fonte normal
  function rn(t){ return `<w:r><w:rPr><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`; }
  // Run pequeno (11pt)
  function rs(t){ return `<w:r><w:rPr><w:sz w:val="22"/><w:szCs w:val="22"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`; }
  // Run grande (16pt)
  function rl(t){ return `<w:r><w:rPr><w:sz w:val="32"/><w:szCs w:val="32"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`; }
  // ∴ em Cambria Math pequeno
  function trip(){ return `<w:r><w:rPr><w:rFonts w:ascii="Cambria Math" w:cs="Cambria Math" w:eastAsia="Cambria Math" w:hAnsi="Cambria Math"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:rtl w:val="0"/></w:rPr><w:t>&#x2234;</w:t></w:r>`; }

  // Parágrafo simples ind=-5
  function p0(runs, after){ 
    const sp = after!=null ? `<w:spacing w:after="${after}" w:line="259" w:lineRule="auto"/>` : '';
    return `<w:p><w:pPr>${sp}<w:ind w:left="-5" w:firstLine="0"/><w:rPr/></w:pPr>${runs}</w:p>`; 
  }
  // Parágrafo left=0
  function p00(runs, after, line){
    line=line||259;
    return `<w:p><w:pPr><w:spacing w:after="${after||0}" w:line="${line}" w:lineRule="auto"/><w:ind w:left="0" w:firstLine="0"/><w:jc w:val="left"/><w:rPr/></w:pPr>${runs}</w:p>`;
  }
  // Parágrafo centered ind=276~290
  function pc(runs, after, line, ind){
    return `<w:p><w:pPr><w:spacing w:after="${after||0}" w:line="${line||259}" w:lineRule="auto"/><w:ind w:left="${ind||276}" w:firstLine="0"/><w:jc w:val="center"/><w:rPr/></w:pPr>${runs}</w:p>`;
  }
  // Lista numId=4 (cargos, 11pt)
  function li4(runs, after){
    const sp = after!=null ? `<w:spacing w:after="${after}" w:afterAutospacing="0" w:line="259" w:lineRule="auto"/>` : `<w:spacing w:after="0" w:afterAutospacing="0" w:line="259" w:lineRule="auto"/>`;
    return `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="4"/></w:numPr>${sp}<w:ind w:left="720" w:hanging="360"/><w:jc w:val="left"/><w:rPr><w:sz w:val="22"/><w:szCs w:val="22"/><w:u w:val="none"/></w:rPr></w:pPr>${runs}</w:p>`;
  }
  // Lista numId=2 (ordem do dia)
  function li2(runs, after){
    const sp = after!=null ? `<w:spacing w:after="${after}" w:afterAutospacing="0" w:line="259" w:lineRule="auto"/>` : `<w:spacing w:after="0" w:afterAutospacing="0" w:line="259" w:lineRule="auto"/>`;
    return `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr>${sp}<w:ind w:left="720" w:hanging="360"/><w:jc w:val="left"/><w:rPr><w:u w:val="none"/></w:rPr></w:pPr>${runs}</w:p>`;
  }
  // Lista numId=3 (bolsa — Times New Roman 12pt)
  function li3(text, after){
    const sp = after!=null?`<w:spacing w:after="${after}" w:line="259" w:lineRule="auto"/>`:`<w:spacing w:after="308" w:line="259" w:lineRule="auto"/>`;
    const r = `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${xe(text)}</w:t></w:r>`;
    return `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="3"/></w:numPr>${sp}<w:ind w:left="720" w:hanging="360"/><w:jc w:val="left"/><w:rPr><w:u w:val="none"/></w:rPr></w:pPr>${r}</w:p>`;
  }
  // numId=1 level 0 (coluna heading) e level 1 (item)
  function lh1(runs){ return `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="0" w:afterAutospacing="0" w:line="259" w:lineRule="auto"/><w:ind w:left="720" w:hanging="360"/><w:rPr><w:u w:val="none"/></w:rPr></w:pPr>${runs}</w:p>`; }
  function li1(runs, after){ 
    const sp = after!=null?`<w:spacing w:after="${after}" w:line="259" w:lineRule="auto"/>`:`<w:spacing w:after="0" w:afterAutospacing="0" w:line="259" w:lineRule="auto"/>`;
    return `<w:p><w:pPr><w:numPr><w:ilvl w:val="1"/><w:numId w:val="1"/></w:numPr>${sp}<w:ind w:left="1440" w:hanging="360"/><w:jc w:val="left"/><w:rPr><w:u w:val="none"/></w:rPr></w:pPr>${runs}</w:p>`;
  }

  // ── Cargo: label + ∴ + nome (padrão lista 4) ─────────────────
  function cargo(label, nome, after){
    return li4(rs(label) + trip() + rs(' ' + (nome||'—')), after);
  }
  // Cargo com símbolo duplo: M∴ Harm∴ / G∴T∴
  function cargo2(l1, mid, nome, after){
    return li4(rs(l1) + trip() + rs(mid) + trip() + rs(' ' + (nome||'—')), after);
  }

  // ── Cargos extras (todos que tenham valor) ────────────────────
  function buildCargosExtras() {
    const fixos = [
      ['Orad', v('orad')], ['Sec', v('sec')], ['Tes', v('tes')],
      ['Chanc', v('chanc')], ['M', v('mcer'), ' Cer'],
      ['1º Diac', v('diac1')], ['2º Diac', v('diac2')],
      ['Hosp', v('hosp')], ['G', v('gte')||'', 'T Ext'],
      ['G', v('gti')||'', 'T Int'],
      ['Porta-Bandeira', v('pbandeira')], ['Porta-Espada', v('pespada')],
      ['Assessor Jur', v('ajur')], ['Biblio', v('biblio')],
      ['M', v('mharm'), ' Harm']
    ];
    const dinamicos = extras.map(id => [v('ex_cargo_'+id), v('ex_nome_'+id)]).filter(c => c[0] && c[1]);
    const todos = [
      ...fixos.filter(c => c[1] && c[1].trim()),
      ...dinamicos
    ];
    return todos.map((c, i, arr) => {
      const isLast = i === arr.length - 1;
      const after = isLast ? 314 : undefined;
      return c[2] ? cargo2(c[0], c[2], c[1], after) : cargo(c[0], c[1], after);
    }).join('');
  }

  // ── Coluna da palavra ─────────────────────────────────────────
  function coluna(titulo, items, defaultMsg) {
    // Run com fonte forçada Times New Roman 12pt para coluna
    function rnCol(t){ return `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`; }
    let xml = lh1(rnCol(titulo));
    if (items.length === 0) {
      xml += li1(rnCol(defaultMsg), 204);
    } else {
      items.forEach((it, i) => {
        const isPresidente = it.ir.trim().toLowerCase() === v('vm').trim().toLowerCase();
        const prefix = isPresidente
          ? (v('vm_titulo') + ' ' + it.ir)
          : ('I.\'. ' + it.ir);
        xml += li1(rnCol(prefix + ' - ' + it.txt), i===items.length-1 ? 204 : undefined);
      });
    }
    return xml;
  }

  // ── Namespace (idêntico ao original) ─────────────────────────
  const ns = 'xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:w10="urn:schemas-microsoft-com:office:word" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml" xmlns:sl="http://schemas.openxmlformats.org/schemaLibrary/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:lc="http://schemas.openxmlformats.org/drawingml/2006/lockedCanvas" xmlns:dgm="http://schemas.openxmlformats.org/drawingml/2006/diagram" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml" xmlns:w16="http://schemas.microsoft.com/office/word/2018/wordml" xmlns:w16cex="http://schemas.microsoft.com/office/word/2018/wordml/cex" xmlns:w16cid="http://schemas.microsoft.com/office/word/2016/wordml/cid" xmlns="http://schemas.microsoft.com/office/tasks/2019/documenttasks" xmlns:cr="http://schemas.microsoft.com/office/comments/2020/reactions"';

  // ── Montar parágrafos na ordem exata do original ──────────────
  const body = [
    // [0] Fundada — centered
    pc(rn('Fundada em 11-09-6017 V.\'.L.\'. '), 204, 259, 290),
    // [1] blank
    `<w:p><w:pPr><w:spacing w:after="84" w:line="259" w:lineRule="auto"/><w:ind w:left="283" w:firstLine="0"/><w:jc w:val="left"/><w:rPr/></w:pPr></w:p>`,
    // [2] À Gl.'. — centered large
    `<w:p><w:pPr><w:spacing w:after="148" w:line="259" w:lineRule="auto"/><w:ind w:left="276" w:firstLine="0"/><w:jc w:val="center"/><w:rPr/></w:pPr>${rl('À Gl.\'. do G.\'.A.\'.D.\'.U.\'. ')}</w:p>`,
    // [3] Abertura principal
    p0(
      rn(`Balaústre de número ${numExt(num)}. No ${dt.dia} dia do mês de ${dt.mes} do ano de ${dt.ano_ev} da E.'.V.'. e do ano ${dt.ano_vl} da V.'.L.'., as ${horaExt(v('hora_abert'))}, reunidos em sua sede, em lugar Claríssimo, Forte e Terrível aos Tiranos, situados debaixo da Abóboda Celeste do Zênite, aos ${loja.lat_ext||'vinte e três graus, trinta e dois minutos e cinquenta e um segundos'} da latitude Sul e ${loja.lon_ext||'quarenta e seis graus, trinta e oito minutos e dez segundos'} de longitude Oeste, a ${loja.alt_ext||'setecentos e sessenta'} metros acima do nível do mar, em território brasileiro, no Or.'. de ${loja.oriente||'São Paulo'} no Estado de ${loja.estado||'São Paulo'}, sito a ${loja.rua||'Rua Trapicheiro'}, número ${loja.rua_num||'Trezentos e Quarenta e Quatro'}, ${loja.bairro||'Vila Carrão'}, onde trabalha a A.'.R.'.L.'.S.'. ${loja.nome||'LUZ SUPREMA Nº 10'}`) +
      `<w:r><w:rPr><w:sz w:val="28"/><w:szCs w:val="28"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve"> </w:t></w:r>` +
      rn(`estando em número regular de seus OObr.'., cujas assinaturas constam em livro próprio de presenças certificado pelo Ir.'. Chanc.'. ${v('chanc')}, deram inícios aos trabalhos maçônicos em honra a ${loja.padroeiro||'São João'} nosso Padroeiro. `)
    ),
    // [4] Presidida por
    `<w:p><w:pPr><w:spacing w:after="315" w:line="259" w:lineRule="auto"/><w:ind w:left="-5" w:firstLine="0"/><w:jc w:val="left"/><w:rPr/></w:pPr>${rn('A reunião foi presidida pelo ' + v('vm_titulo') + ' ' + v('vm') + '  ')}</w:p>`,
    // [5] 1º Vig
    cargo('1º Vig', v('vig1')),
    // [6] 2º Vig
    cargo('2º Vig', v('vig2')),
    // [7] Demais cargos
    buildCargosExtras(),
    // [8] Grau
    p00(rn('Os trabalhos foram abertos ritualisticamente no Grau de ' + v('grau') + '. '), 314, 259),
    // [9] Balaústre anterior
    p0(rn(fraseBalAnt())),
    // [10] Bolsa header
    p0(rn('A BOLSA DE PROPOSTA E INFORMAÇÕES cumpriu o seu giro regulamentar, colhendo ' + String(bolsaArr.length).padStart(2,'0') + '  CCol.\'. GGrav.\'. sendo estas os Trabalhos de: ')),
    // [11..] Bolsa items
    (bolsaArr.length ? bolsaArr.map(b => li3('Ir∴ ' + b.ir + ' Tema: ' + b.tema)).join('') : li3('—')),
    // Ordem do dia header
    `<w:p><w:pPr><w:spacing w:after="314" w:line="259" w:lineRule="auto"/><w:ind w:left="-5" w:firstLine="0"/><w:jc w:val="left"/><w:rPr/></w:pPr>${rn('A ORDEM DO DIA: ')}</w:p>`,
    // Ordem items
    (ordemArr.length ? ordemArr.map((t,i)=>li2(rn(t), i===ordemArr.length-1?314:undefined)).join('') : li2(rn('—'), 314)),
    // Expediente / Landmark
    `<w:p><w:pPr><w:spacing w:after="202" w:line="356" w:lineRule="auto"/><w:ind w:left="-5" w:firstLine="0"/><w:jc w:val="left"/><w:rPr/></w:pPr>${rn('O Expediente conforme Decreto 003/2015, deverá ser lido um Landmark e o Landmark. lido foi o de número ' + (v('landmark_num')||'—') + '. ')}</w:p>`,
    `<w:p><w:pPr><w:spacing w:after="314" w:line="259" w:lineRule="auto"/><w:ind w:left="-5" w:firstLine="0"/><w:rPr/></w:pPr>${rn('O ' + v('landmark_titulo') + ' ' + v('landmark_quem') + ' explicou sobre o ' + (ord[parseInt(v('landmark_num'))]||v('landmark_num')||'—') + ' Landmark.  ')}</w:p>`,
    // Tempo de estudos
    p0(rn('TEMPO DE ESTUDOS ')),
    p0(rn(v('estudos') || '—')),
    // Tronco
    p0(rn('O TRONCO DE BENEFICÊNCIA cumpriu o giro regular, colhendo a medalha cunhada de R$ ' + troncoFormatado() + ' (reais).  ')),
    // Palavra
    `<w:p><w:pPr><w:spacing w:after="315" w:line="259" w:lineRule="auto"/><w:ind w:left="-5" w:firstLine="0"/><w:jc w:val="left"/><w:rPr/></w:pPr>${rn('A PALAVRA A BEM DA ORDEM GERAL E DO QUADRO EM PARTICULAR ')}</w:p>`,
    coluna('Coluna do Sul:', sulArr, 'Reinou silencio na coluna do Sul'),
    coluna('Coluna do Norte', norArr, 'Reinou silencio na coluna do Norte'),
    coluna('Oriente:', oriArr, 'Reinou silencio no Oriente'),
    // Espaço
    `<w:p><w:pPr><w:spacing w:after="9" w:line="259" w:lineRule="auto"/><w:ind w:left="283" w:firstLine="0"/><w:jc w:val="left"/><w:rPr/></w:pPr></w:p>`,
    // Conclusão
    p0(rn('CONCLUSÕES: Já era ' + horaExt(v('hora_enc')) + ', quando os trabalhos foram encerrados ritualisticamente e não havendo mais manifestações dos presentes, por ata lavrada por este secretário eu, ' + v('sec') + ', tracei e lavrei o presente BALAÚSTRE, a fim de que a história através dos tempos possa registrar para os anais da maçonaria que Ilust. MM.\'.  , Homens Livres e de Bons Costumes, empenharam-se no crescimento desta gloriosa instituição, berço de grandes homens e de conhecimentos profícuos, e que depois de lido, discutido e aprovado será assinado pelo ' + (v('vm_titulo').includes('V.') ? "Ven.\\'.M.\\'." : "M.\\'.I.'.") + ' ' + v('vm') + ', pelo Ir.\'. Orad.\'. e pelo Secr.\'. desta Ofic.\'. do Or.\'. de São Paulo, no ' + dtA.dia + ' dia do mês de ' + dtA.mes + ' do ano de ' + dtA.ano_ev + ' da E.\'.V.\'. e do ano ' + dtA.ano_vl + ' da V.\'.L.\'.  . ')),
    // Linhas em branco para assinatura
    p00(rn(' '), 312, 259),
    p00(rn(' '), 314, 259),
    // Assinaturas — título central muda conforme quem presidiu
    `<w:p><w:pPr><w:spacing w:after="202" w:line="259" w:lineRule="auto"/><w:ind w:left="293" w:firstLine="0"/><w:jc w:val="left"/><w:rPr/></w:pPr>${rn("Orad.'.                                        " + (v('vm_titulo').includes('V.') ? "Ven.'.M.'." : "M.'.I.'.") + "                                         Secr.'. ")}</w:p>`,
  ].join('');

  const sectPr = `<w:sectPr><w:headerReference r:id="rId7" w:type="default"/><w:headerReference r:id="rId8" w:type="first"/><w:headerReference r:id="rId9" w:type="even"/><w:pgSz w:h="16838" w:w="11906" w:orient="portrait"/><w:pgMar w:bottom="2006" w:top="2630" w:left="1418" w:right="1553" w:header="708" w:footer="720"/><w:pgNumType w:start="1"/></w:sectPr>`;

  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r<w:document ${ns}><w:body>${body}${sectPr}</w:body></w:document>`;

  if (!window.JSZip) { setFormStatus('Erro: biblioteca JSZip não carregou. Verifique sua conexão com internet.', 'err'); if(btn) btn.disabled = false; return; }

  try {
    setFormStatus('Montando o arquivo .docx...', '');
    const zip = new JSZip();

    // Preparar substituição do logo se a loja tiver um próprio
    const logoBytes = loja.logo_b64 ? Uint8Array.from(atob(loja.logo_b64), c => c.charCodeAt(0)) : null;

    for (const [name, b64] of Object.entries(TPL)) {
      // Substituir imagem do logo (mesma imagem usada nos 3 headers)
      if (logoBytes && name === 'word/media/image1.jpg') {
        zip.file(name, logoBytes);
        continue;
      }

      // Ajustar texto do cabeçalho para refletir a loja atual
      if (name === 'word/header1.xml' || name === 'word/header2.xml' || name === 'word/header3.xml') {
        // Decodificar base64 → bytes → UTF-8 string
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        let headerXml = new TextDecoder('utf-8').decode(bytes);

        const nomeLoja = 'A.\u2019.R.\u2019.L.\u2019.S.\u2019. ' + (loja.nome || 'Luz Suprema n\u00ba10');
        // Substituir qualquer texto A.'.R.'.L.'.S.'. ... até fim da tag <w:t>
        headerXml = headerXml.replace(
          /(<w:t[^>]*>)A\.\u2019\.R\.\u2019\.L\.\u2019\.S\.\u2019\.[^<]*(<\/w:t>)/g,
          '$1' + nomeLoja + '$2'
        );

        // Re-codificar como UTF-8 bytes
        const outBytes = new TextEncoder().encode(headerXml);
        zip.file(name, outBytes);
        continue;
      }

      zip.file(name, b64, { base64: true });
    }
    zip.file('word/document.xml', docXml);
    const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = num + '_-_' + (currentLoja?.nome||'Luz_Suprema') + '_-_Balaustre_' + numExt(num) + '.docx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setFormStatus('✦ Arquivo .docx baixado com sucesso!', 'ok');
  } catch(e) {
    setFormStatus('Erro ao gerar .docx: ' + e.message, 'err');
    console.error(e);
  } finally {
    if(btn) btn.disabled = false;
  }
}

function setStatus(msg, type) {
  const el = document.getElementById('form-status');
  if (el) { el.textContent=msg; el.className='status-bar '+(type||''); }
}
