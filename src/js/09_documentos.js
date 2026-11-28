// ════════════════════════════════════════════════════════════════
// HELPERS DE EXTENSO (datas, horas, números)
// ════════════════════════════════════════════════════════════════
// numExt, dataExt e horaExt: ver 10_texto_balaustre.js

// ════════════════════════════════════════════════════════════════
// GERAR PDF (via print do browser)
// ════════════════════════════════════════════════════════════════
async function gerarPDF() {
  const num = parseInt(v('num_bal'));
  if (!num) { setFormStatus('Preencha o número do balaústre.', 'err'); return; }
  const loja = currentLoja || {};
  const titulo = (loja.nome || 'Loja') + ' - Balaustre ' + String(num).padStart(3,'0');
  const html = documentoHtml(titulo, '', '<div class="no-print" style="text-align:center;margin-top:20px">'
    + '<button onclick="window.print()" style="padding:10px 30px;font-size:14px;cursor:pointer;background:#b8972a;color:#fff;border:none;border-radius:3px">Imprimir / Salvar PDF</button></div>');
  const win = window.open('', '_blank');
  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(function(){ try { win.print(); } catch(e){} }, 600);
}

// v032: página do PDF com a mesma aparência do Word
// (Georgia 12, entrelinha 1,5, justificado, cargos em lista 11, cabeçalho com símbolo dos dois lados,
//  margens do Word; o cabeçalho se repete em cada página, como no Word)
function documentoHtml(titulo, antes, depois) {
  const loja = currentLoja || {};
  const logo = logoDaLoja(loja);
  const cab = montarBalaustre().cabecalho;
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const css = '@page{size:A4;margin:1.25cm 2.74cm 2.5cm 2.5cm}'
    + 'body{margin:0;font-family:Georgia,"Times New Roman",serif;font-size:12pt;line-height:1.5;text-align:justify;color:#000}'
    + '@media screen{body{max-width:15.8cm;margin:1cm auto;padding:0 1cm}}'
    + 'table.pg{width:100%;border-collapse:collapse}table.pg td{padding:0;vertical-align:top}'
    + '.cab{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:.9cm}'
    + '.cab img{width:3cm;height:3cm;object-fit:contain}'
    + '.cab .t{flex:1;text-align:center;font-size:18pt;line-height:1.25;white-space:nowrap}'
    + 'p{margin:0 0 10pt}'
    + 'ul.cargos{margin:0 0 15.7pt;padding-left:1.27cm;font-size:11pt;line-height:1.08}ul.cargos li{margin:0}'
    + '.assinatura{display:flex;justify-content:space-between;margin-top:1.6cm;padding:0 .3cm;break-inside:avoid}'
    + '@media print{.no-print{display:none}}';
  const cabecalho = '<div class="cab"><img src="' + logo + '" alt=""><div class="t">' + esc(cab.loja)
    + (cab.fundacao ? '<br>' + esc(cab.fundacao) : '') + '</div><img src="' + logo + '" alt=""></div>';
  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>' + esc(titulo) + '</title>'
    + '<style>' + css + '</style></head><body>' + (antes || '')
    + '<table class="pg"><thead><tr><td>' + cabecalho + '</td></tr></thead><tbody><tr><td>'
    + buildTextoPDF() + assinaturasHtml()
    + '</td></tr></tbody></table>' + (depois || '') + '</body></html>';
}

function buildTextoPDF() {
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let html = '', lista = false;
  montarBalaustre().blocos.forEach(b => {
    if (b.tipo === 'cargo' && !lista) { html += '<ul class="cargos">'; lista = true; }
    if (b.tipo !== 'cargo' && lista) { html += '</ul>'; lista = false; }
    html += b.tipo === 'cargo' ? `<li>${esc(b.texto)}</li>` : `<p>${esc(b.texto)}</p>`;
  });
  return html + (lista ? '</ul>' : '');
}

async function baixarDocx() {
  const num = parseInt(v('num_bal'));
  if (!num || !v('data_sessao')) { setFormStatus('Preencha o número do balaústre e a data da sessão.', 'err'); return; }
  if (!window.JSZip) { setFormStatus('Aguarde o carregamento da biblioteca JSZip...', ''); return; }
  const btn = document.getElementById('btn-gerar-docx');
  if (btn) btn.disabled = true;
  const loja = currentLoja || {};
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
  const doc = montarBalaustre();
  const nCargos = doc.blocos.filter(b => b.tipo === 'cargo').length;
  let iCargo = 0;
  const body = [
    ...doc.blocos.map(b => b.tipo === 'cargo'
      ? li4(rs(b.texto), ++iCargo === nCargos ? 314 : undefined)
      : p0(rn(b.texto), 200)),
    // Linhas em branco e assinaturas
    p00(rn(' '), 312, 259),
    p00(rn(' '), 314, 259),
    `<w:p><w:pPr><w:spacing w:after="202" w:line="259" w:lineRule="auto"/><w:ind w:left="293" w:firstLine="0"/><w:jc w:val="left"/><w:rPr/></w:pPr>${rn(doc.assinaturas.join('                                        '))}</w:p>`,
  ].join('');

  const sectPr = `<w:sectPr><w:headerReference r:id="rId7" w:type="default"/><w:headerReference r:id="rId8" w:type="first"/><w:headerReference r:id="rId9" w:type="even"/><w:pgSz w:h="16838" w:w="11906" w:orient="portrait"/><w:pgMar w:bottom="2006" w:top="2630" w:left="1418" w:right="1553" w:header="708" w:footer="720"/><w:pgNumType w:start="1"/></w:sectPr>`;

  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r<w:document ${ns}><w:body>${body}${sectPr}</w:body></w:document>`;

  if (!window.JSZip) { setFormStatus('Erro: biblioteca JSZip não carregou. Verifique sua conexão com internet.', 'err'); if(btn) btn.disabled = false; return; }

  try {
    setFormStatus('Montando o arquivo .docx...', '');
    const zip = new JSZip();

    // Preparar substituição do logo se a loja tiver um próprio
    // v031: a imagem do modelo de Word é da Luz Suprema; sempre troca pelo símbolo da loja ou, sem ele, pelo da GLMM
    const logoBytes = Uint8Array.from(atob(logoDaLoja(loja).split(',')[1]), c => c.charCodeAt(0));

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

        const cab = doc.cabecalho;
        const xeH = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        // Troca o texto "A.'.R.'.L.'.S.'. ..." do modelo pelo nome da loja e acrescenta a fundação
        headerXml = headerXml.replace(
          /(<w:t[^>]*>)A\.\u2019\.R\.\u2019\.L\.\u2019\.S\.\u2019\.[^<]*(<\/w:t>)/g,
          '$1' + xeH(cab.loja) + (cab.fundacao ? '</w:t><w:br/><w:t xml:space="preserve">' + xeH(cab.fundacao) : '') + '$2'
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
    a.download = num + '_-_' + (currentLoja?.nome||'Loja') + '_-_Balaustre_' + numExt(num) + '.docx';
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
