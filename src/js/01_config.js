// ════════════════════════════════════════════════════════════════
// SUPABASE
// ════════════════════════════════════════════════════════════════
const SUPABASE_URL = localStorage.getItem('sb_url') || 'https://nkjjxcvpdrslqdztjasx.supabase.co';
const SUPABASE_KEY = localStorage.getItem('sb_key') || 'sb_publishable_ezBNn8uPlSG3-kjST2elCQ_u4mR-sYm';
// v019: cada requisição leva o token da sessão no cabeçalho "x-sessao".
// O banco usa esse token para aplicar as regras de acesso por perfil e loja.
let db = criarCliente(null);
function criarCliente(token) {
  const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
  if (token) opcoes.global = { headers: { 'x-sessao': token } };
  return window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, opcoes);
}
const DB_CONFIGURED = !SUPABASE_URL.includes('SEU_PROJETO');

// ════════════════════════════════════════════════════════════════
// PERFIS
// ════════════════════════════════════════════════════════════════
const PERFIL = { ADM_GERAL: 'adm_geral', ADM_LOJA: 'adm_loja', COMUM: 'comum' };

function perfilLabel(p) {
  return p === PERFIL.ADM_GERAL ? 'Admin Geral' : p === PERFIL.ADM_LOJA ? 'Admin de Loja' : 'Comum';
}
function perfilBadgeClass(p) {
  return p === PERFIL.ADM_GERAL ? 'badge-adm-geral' : p === PERFIL.ADM_LOJA ? 'badge-adm-loja' : 'badge-comum';
}

// ════════════════════════════════════════════════════════════════
// DADOS FIXOS (fallback sem Supabase)
// ════════════════════════════════════════════════════════════════
const OBREIROS_FIXOS = [
  'Raphael Lincoln Martins dos Reis','Abraão Lincoln Martins dos Reis',
  'Thiago Oliveira Assis','Luciano Silva de Souza','Demetrius Arakan Belizario',
  'Gustavo Alves do Nascimento Neto','Ivanildo Mores dos Santos',
  'Hélcio Ferreira','Fabio Gonçalves',
];

const LOJAS_FIXAS = [
  {
    id: 'loja-luz-suprema', nome: 'Luz Suprema Nº 10', numero: '10', rito: 'REAA',
    padroeiro: 'São João', fundacao_cv: '11-09-2017', fundacao_vl: '11-09-6017',
    oriente: 'São Paulo', estado: 'São Paulo',
    rua: 'Rua Trapicheiro', rua_num: 'Trezentos e Quarenta e Quatro', bairro: 'Vila Carrão',
    altitude: '760', alt_ext: 'setecentos e sessenta',
    lat_ext: 'vinte e três graus, trinta e dois minutos e cinquenta e um segundos',
    lon_ext: 'quarenta e seis graus, trinta e oito minutos e dez segundos',
    logo_b64: ''
  },
  {
    id: 'loja-hiram-abiff', nome: 'Hiram Abiff Nº 02', numero: '02', rito: 'REAA',
    padroeiro: 'São João', fundacao_cv: '', fundacao_vl: '',
    oriente: 'São Paulo', estado: 'São Paulo',
    rua: '', rua_num: '', bairro: '',
    altitude: '', alt_ext: '', lat_ext: '', lon_ext: '',
    logo_b64: ''
  },
];

// v031: símbolo da GLMM — usado quando a loja não tem símbolo próprio
const LOGO_GLMM_SRC = '{{LOGO_GLMM}}';
function logoDaLoja(loja) { return loja?.logo_b64 ? 'data:image/jpeg;base64,' + loja.logo_b64 : LOGO_GLMM_SRC; }

// v019: não há mais usuários fixos no código. Login só pelo banco.
const USUARIOS_FIXOS = [];
// Colunas de usuarios que a API pode ler (a senha não está entre elas)
const USUARIO_COLS = 'id,nome,contato,perfil,criado_em,Status_Membro,Grau_Membro,Filosofico_Membro,loja_principal_id,oculto';
const LOJAS_MAP = Object.fromEntries(LOJAS_FIXAS.map(l => [l.id, l]));

// ════════════════════════════════════════════════════════════════
// ESTADO GLOBAL
// ════════════════════════════════════════════════════════════════
let currentUser = null;
let currentLoja = null;       // loja ativa no momento
let userLojas   = [];         // todas as lojas do usuário
let bolsas=[], ordens=[], palavras={sul:[],nor:[],ori:[]}, extras=[];
let editingBalaustreId = null;
let modalBalData = null;
let mostrarOcultos = false;

// ════════════════════════════════════════════════════════════════
// INIT
// ════════════════════════════════════════════════════════════════

// ═══ CONFIGURAÇÃO SUPABASE ═══
function mostrarConfig() { const el = document.getElementById('s-config'); if (el) el.style.display = 'flex'; }
function fecharConfig() { const el = document.getElementById('s-config'); if (el) el.style.display = 'none'; }
function salvarConfig() {
  const url = document.getElementById('cfg-url').value.trim();
  const key = document.getElementById('cfg-key').value.trim();
  const err = document.getElementById('cfg-err');
  if (!url || !url.includes('supabase.co')) { err.textContent = 'URL invalida. Deve conter supabase.co'; return; }
  if (!key || key.length < 20) { err.textContent = 'Chave invalida.'; return; }
  localStorage.setItem('sb_url', url);
  localStorage.setItem('sb_key', key);
  err.textContent = 'Credenciais salvas! Recarregando...';
  setTimeout(function(){ location.reload(); }, 800);
}
function usarSemBanco() { localStorage.removeItem('sb_url'); localStorage.removeItem('sb_key'); fecharConfig(); }

document.addEventListener('DOMContentLoaded', async () => {
  if (!DB_CONFIGURED) { mostrarConfig(); }
  await carregarLojasLogin();
  document.getElementById('data_sessao').valueAsDate = new Date();
  addBolsa(); addOrdem(); addExtra();
  addPalavra('sul'); addPalavra('nor'); addPalavra('ori');
});

