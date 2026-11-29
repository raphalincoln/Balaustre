// ════════════════════════════════════════════════════════════════
// TEXTO DO BALAÚSTRE (v024)
// Um único montador de texto, usado pelo Word e pelo PDF.
// Segue a ordem e a redação do balaústre modelo (Hiram Abiff nº 224).
// ════════════════════════════════════════════════════════════════

// ─── Números por extenso (minúsculas) ───────────────────────────
const _UN = ['zero','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'];
const _DZ = ['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'];
const _CT = ['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];

function extenso(n, feminino) {
  n = Math.floor(Math.abs(Number(n) || 0));
  const fem = s => feminino ? s.replace(/\bum$/, 'uma').replace(/\bdois$/, 'duas') : s;
  if (n < 20) return fem(_UN[n]);
  if (n < 100) return _DZ[Math.floor(n / 10)] + (n % 10 ? ' e ' + extenso(n % 10, feminino) : '');
  if (n === 100) return 'cem';
  if (n < 1000) return _CT[Math.floor(n / 100)] + (n % 100 ? ' e ' + extenso(n % 100, feminino) : '');
  if (n < 1000000) {
    const mil = Math.floor(n / 1000), r = n % 1000;
    const base = mil === 1 ? 'mil' : extenso(mil) + ' mil';
    if (!r) return base;
    return base + (r < 100 || r % 100 === 0 ? ' e ' : ' ') + extenso(r, feminino);
  }
  return String(n);
}
// Com iniciais maiúsculas ("Duzentos e Vinte e Quatro"), usado no número do balaústre
function numExt(n) {
  return extenso(n).split(' ').map(p => p === 'e' ? p : p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
}
function ordinalDia(d) {
  const u = ['','primeiro','segundo','terceiro','quarto','quinto','sexto','sétimo','oitavo','nono'];
  const dz = ['','décimo','vigésimo','trigésimo'];
  d = Number(d) || 0;
  return [dz[Math.floor(d / 10)], u[d % 10]].filter(Boolean).join(' ');
}
function dataExt(ds) {
  if (!ds) return { dia: '___', mes: '___', ano_ev: '___', ano_vl: '___' };
  const [y, m, d] = ds.split('-').map(Number);
  const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  return { dia: ordinalDia(d), mes: meses[m - 1], ano_ev: extenso(y), ano_vl: extenso(y + 4000) };
}
function horaExt(h) {
  if (!h) return '___';
  const [hr, mn] = h.split(':').map(Number);
  const horas = hr === 1 ? 'uma hora' : extenso(hr, true) + ' horas';
  const mins = !mn ? '' : ' e ' + extenso(mn) + (mn === 1 ? ' minuto' : ' minutos');
  return horas + mins;
}
function valorExtenso(valor) {
  const n = Math.round((parseFloat(String(valor || '0').replace(',', '.')) || 0) * 100);
  const reais = Math.floor(n / 100), cent = n % 100;
  const r = reais === 1 ? 'um real' : extenso(reais) + (reais && reais % 1000000 === 0 ? ' de reais' : ' reais');
  if (!cent) return r;
  const c = extenso(cent) + (cent === 1 ? ' centavo' : ' centavos');
  return reais ? r + ' e ' + c : c;
}
// "Trezentos e Quarenta e Quatro" → "344" (endereços gravados por extenso)
function extensoParaNumero(txt) {
  const t = String(txt || '').trim();
  if (!t || /\d/.test(t)) return t;
  const mapa = {};
  _UN.forEach((w, i) => mapa[w] = i); _DZ.forEach((w, i) => w && (mapa[w] = i * 10));
  _CT.forEach((w, i) => w && (mapa[w] = i * 100)); mapa.cem = 100;
  let total = 0, parcial = 0;
  for (const w of t.toLowerCase().split(/\s+/)) {
    if (w === 'e') continue;
    if (w === 'mil') { total += (parcial || 1) * 1000; parcial = 0; continue; }
    if (!(w in mapa)) return t;                  // não reconhecido: mantém como está
    parcial += mapa[w];
  }
  return String(total + parcial);
}

// ─── Símbolo maçônico ∴ ─────────────────────────────────────────
// Converte .'.  .’.  ·.  em ∴ e remove barras invertidas (não mexe no resto do texto)
function sym(s) {
  return String(s || '')
    .replace(/\\/g, '')
    .replace(/\.\s*['’]\s*\.?|·\./g, '∴')
    .replace(/'+$/, '')
    .trim();
}
// Para títulos e grau: junta as abreviações ("V∴ M∴" → "V∴M∴")
function compacto(s) { return sym(s).replace(/∴\s+(?=[A-ZÀ-Ú][a-zà-ú]{0,5}∴)/g, '∴'); }
// Título de quem preside: "V.'. M.'." → "V∴M∴"; Mestre Instalado → "M∴I∴"
// (balaústres antigos gravados como "I.'. M.'. I.'." também saem como M∴I∴)
function tituloLegado(t) { return t === "I.'. M.'. I.'." ? "M.'. I.'." : t; }
function tituloVM(t) { const c = compacto(t || "V.'. M.'."); return c === 'I∴M∴I∴' ? 'M∴I∴' : c; }
function mesmoNome(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }
function ponto(s) { s = String(s || '').trim(); return !s || /[.!?…”"]$/.test(s) ? s : s + '.'; }
function listaNomes(nomes) {
  return nomes.length <= 1 ? (nomes[0] || '') : nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1];
}

// ─── Campos obrigatórios para a redação ─────────────────────────
const CAMPOS_OBRIGATORIOS = [
  // Abertura
  ['num_bal', 'Nº do Balaústre'], ['data_sessao', 'Data da sessão'], ['hora_abert', 'Hora de abertura'],
  ['chanc', 'Chanceler'], ['vig1', '1º Vigilante'], ['vig2', '2º Vigilante'],
  // Encerramento
  ['hora_enc', 'Hora de encerramento'], ['sec', 'Secretário'], ['vm', 'Nome de quem preside'],
  ['orad', 'Orador'], ['data_aprov', 'Data prevista de aprovação']
];
function marcarObrigatorios() {
  CAMPOS_OBRIGATORIOS.forEach(([id]) => {
    const lbl = document.getElementById(id)?.closest('.field')?.querySelector('label');
    if (lbl && !lbl.querySelector('.obrig')) lbl.insertAdjacentHTML('beforeend', ' <span class="obrig" title="Obrigatório">*</span>');
  });
}
function validarObrigatorios() {
  const faltando = [];
  CAMPOS_OBRIGATORIOS.forEach(([id, nome]) => {
    const el = document.getElementById(id);
    const vazio = !el || !String(el.value || '').trim();
    el?.classList.toggle('campo-faltando', vazio);
    if (vazio) faltando.push(nome);
  });
  if (faltando.length) setFormStatus('Preencha os campos obrigatórios: ' + faltando.join(', ') + '.', 'err');
  return !faltando.length;
}
document.addEventListener('DOMContentLoaded', marcarObrigatorios);

// ─── Cargos (ordem do modelo; nomes por extenso) ────────────────
function cargosDaMesa() {
  const fixos = [
    ['Mestre Adjunto', 'madj'], ['1º Vigilante', 'vig1'], ['2º Vigilante', 'vig2'], ['Orador', 'orad'],
    ['Mestre de Cerimônias', 'mcer'], ['Secretário', 'sec'], ['Guarda do Templo Interno', 'gti'],
    ['1º Diácono', 'diac1'], ['2º Diácono', 'diac2'], ['Chanceler', 'chanc'],
    ['1º Experto', 'exp1'], ['2º Experto', 'exp2'], ['3º Experto', 'exp3'],   // v033: todo cargo preenchido sai no documento
    ['Tesoureiro', 'tes'], ['Hospitaleiro', 'hosp'], ['Mestre de Harmonia', 'mharm'],
    // fora do padrão da Mesa (campos ocultos): só saem se um balaústre antigo tiver valor
    ['Guarda do Templo Externo', 'gte'], ['Porta-Bandeira', 'pbandeira'], ['Porta-Espada', 'pespada'],
    ['Assessor Jurídico', 'ajur'], ['Bibliotecário', 'biblio']
  ].map(([cargo, id]) => [cargo, v(id)]);
  const adicionais = extras.map(id => [v('ex_cargo_' + id), v('ex_nome_' + id)]);
  return [...fixos, ...adicionais]
    .map(([c, n]) => [sym(c).trim(), sym(n).trim()])
    .filter(([c, n]) => c && n)
    .map(([c, n]) => `${c}: Ir∴ ${n}`);
}

// ─── Montagem do conteúdo ───────────────────────────────────────
// Retorna { cabecalho, blocos:[{tipo:'p'|'cargo', texto}], assinaturas:[...] }
function montarBalaustre() {
  const loja = currentLoja || {};
  const num = parseInt(v('num_bal'));
  const dt = dataExt(v('data_sessao'));
  const dtA = dataExt(v('data_aprov'));
  const vmTit = tituloVM(v('vm_titulo'));
  const vm = sym(v('vm'));
  const oriente = loja.oriente || '';
  const blocos = [];
  const p = texto => blocos.push({ tipo: 'p', texto });

  // Cabeçalho: nome da loja + fundação (da própria loja; sem fundação cadastrada, não sai)
  const fund = String(loja.fundacao_vl || '').trim().replace(/[/.]/g, '-');
  const cabecalho = { loja: 'A∴R∴L∴S∴ ' + (loja.nome || ''), fundacao: fund ? `Fundada em ${fund} V∴L∴` : '' };

  // 1. Abertura
  const coords = loja.lat_ext && loja.lon_ext
    ? ` aos ${loja.lat_ext.trim()} de latitude Sul e ${loja.lon_ext.trim()} de longitude Oeste,`
      + (loja.alt_ext ? ` a ${loja.alt_ext.trim()} metros acima do nível do mar,` : '') + ' em território brasileiro,'
    : '';
  const endereco = [loja.rua, extensoParaNumero(loja.rua_num), loja.bairro].map(s => String(s || '').trim()).filter(Boolean).join(', ');
  p(`Balaústre de número ${numExt(num)}. No ${dt.dia} dia do mês de ${dt.mes} do ano de ${dt.ano_ev} da E∴V∴ e do ano ${dt.ano_vl} da V∴L∴, `
    + `às ${horaExt(v('hora_abert'))}, reunidos em sua sede, em local Claríssimo, Forte e Terrível aos Tiranos, sob a Abóbada Celeste do Zênite,${coords}`
    + (oriente ? ` no Or∴ de ${oriente}` : '') + (loja.estado ? `, no Estado de ${loja.estado}` : '')
    + (endereco ? `, sito à ${endereco}` : '')
    + `, onde trabalha a A∴R∴L∴S∴ ${loja.nome || ''}, estando em número regular de seus OObr∴, cujas assinaturas constam em livro próprio de presenças, `
    + `certificado pelo Ir∴ Chanc∴, foram iniciados os trabalhos maçônicos em honra a ${loja.padroeiro || 'São João'}, nosso Padroeiro.`);

  // 2. Presidência e cargos
  p(`A reunião foi presidida pelo ${vmTit} ${vm}, que deu início à Sessão ${v('tipo')}, tendo como oficiais:`);
  cargosDaMesa().forEach(texto => blocos.push({ tipo: 'cargo', texto }));

  // 3. Grau
  p(`Os trabalhos foram abertos ritualisticamente no Grau de ${compacto(v('grau')).replace(/\.+$/, '')}.`);

  // 4. Balaústre anterior
  p(fraseBalAnt());

  // 5. Expediente
  const lm = String(v('landmark_num') || '').padStart(2, '0');
  const quem = sym(v('landmark_quem'));
  const explicou = !quem || mesmoNome(quem, vm) ? tituloVM(v('landmark_titulo')) : `Ir∴ ${quem}`;
  p('Expediente: Conforme o Decreto 003/2015, deveria ser lido um Landmark.'
    + (v('landmark_num') ? ` O Landmark nº ${lm} foi lido e explicado pelo ${explicou}.` : ''));

  // 6. Bolsa (agrupada por tema, na ordem em que aparecem)
  const bolsa = bolsas.map(id => ({ ir: sym(v('bs_ir_' + id)).trim(), tema: sym(v('bs_tema_' + id)).trim() })).filter(x => x.ir);
  if (!bolsa.length) {
    p('A BOLSA DE PROPOSTAS E INFORMAÇÕES cumpriu o seu giro regulamentar e nada colheu.');
  } else {
    p(`A BOLSA DE PROPOSTAS E INFORMAÇÕES cumpriu o seu giro regulamentar, colhendo ${String(bolsa.length).padStart(2, '0')} CCol∴ GGrav∴ dos IIr∴.`);
    const temas = [];
    bolsa.forEach(b => { const t = temas.find(x => mesmoNome(x.tema, b.tema)); t ? t.irs.push(b.ir) : temas.push({ tema: b.tema, irs: [b.ir] }); });
    p(temas.map(t => t.irs.length > 1
      ? `Os IIr∴ ${listaNomes(t.irs)} trouxeram como tema “${t.tema}”.`
      : `O Ir∴ ${t.irs[0]} trouxe como tema “${t.tema}”.`).join(' '));
  }

  // 7. Ordem do Dia
  const ordem = ordens.map(id => sym(v('od_txt_' + id)).trim()).filter(Boolean);
  if (!ordem.length) p('A ORDEM DO DIA: nada houve a registrar.');
  else ordem.forEach((t, i) => p((i === 0 ? 'A ORDEM DO DIA: ' : '') + ponto(t)));

  // 8. Tempo de Estudos
  p('TEMPO DE ESTUDOS: ' + (ponto(sym(v('estudos'))) || 'não houve.'));

  // 9. Tronco
  const tronco = parseFloat(String(v('tronco') || '0').replace(',', '.')) || 0;
  p(`O TRONCO DE BENEFICÊNCIA cumpriu o giro regular, colhendo a medalha cunhada de R$ ${tronco.toFixed(2).replace('.', ',')} (${valorExtenso(tronco)}).`);

  // 10. Palavra a bem da Ordem (Sul, Norte, Oriente)
  const colunas = [['sul', 'Na Col∴ do S∴'], ['nor', 'Na Col∴ do N∴'], ['ori', 'No Or∴']];
  const falas = colunas.map(([col, onde]) => {
    const itens = palavras[col].map(id => ({ ir: sym(v('pw_ir_' + id)).trim(), txt: sym(v('pw_txt_' + id)).trim() })).filter(x => x.ir || x.txt);
    if (!itens.length) return `${onde} reinou silêncio.`;
    return itens.map((it, i) => {
      const quemFala = mesmoNome(it.ir, vm) ? `o ${vmTit}` : `o Ir∴ ${it.ir}`;
      return (i === 0 ? `${onde}, fez uso da palavra ` : 'Em seguida, fez uso da palavra ') + `${quemFala}: ${ponto(it.txt)}`;
    }).join(' ');
  });
  p('A PALAVRA A BEM DA ORDEM GERAL E DO QUADRO EM PARTICULAR: ' + falas.join(' '));

  // 11. Conclusões
  const hEnc = (v('hora_enc') || '').split(':').map(Number)[0];
  p(`CONCLUSÕES: ${hEnc === 1 ? 'Já era' : 'Já eram'} ${horaExt(v('hora_enc'))} quando os trabalhos foram encerrados ritualisticamente. `
    + `Não havendo mais manifestações, por ata lavrada por este Secr∴, eu, ${sym(v('sec'))}, tracei e lavrei o presente Balaústre, `
    + `a fim de que a história, através dos tempos, possa registrar para os anais da Maçonaria que Ilustríssimos MM∴, Homens Livres e de Bons Costumes, `
    + `empenharam-se no crescimento desta gloriosa instituição. Após lido, discutido e aprovado, será assinado pelo ${vmTit}, pelo Ir∴ Orad∴ e por mim, `
    + `Secr∴ desta Ofic∴` + (oriente ? `, no Or∴ de ${oriente}` : '')
    + `, no ${dtA.dia} dia do mês de ${dtA.mes} do ano de ${dtA.ano_ev} da E∴V∴ e do ano ${dtA.ano_vl} da V∴L∴.`);

  return { cabecalho, blocos, assinaturas: ['O Orad∴', 'O ' + vmTit, 'O Secr∴'] };
}

// HTML das assinaturas (PDF e pré-visualização)
function assinaturasHtml() {
  return '<div class="assinatura">' + montarBalaustre().assinaturas.map(a => `<div>${a}</div>`).join('') + '</div>';
}
