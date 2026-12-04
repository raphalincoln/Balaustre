#!/usr/bin/env node
/*
 * Monta o Sistema de Balaústre num único arquivo HTML.
 *
 *   node build.js
 *
 * Lê src/index.html, troca cada linha "<!-- @include caminho -->" pelo
 * conteúdo de src/caminho e {{LOGO_GLMM}} pelo logo em base64.
 *
 * Gera:
 *   index.html                                  -> o que vai para o Netlify
 *   publicar/index.html                         -> o que vai para o Cloudflare Pages
 *   dist/Sistema_Balaustre_Versão_NNN.html      -> cópia para teste local
 * (NNN vem do arquivo VERSAO)
 */
const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;
const SRC = path.join(RAIZ, 'src');

function incluir(arquivo, pilha = []) {
  if (pilha.includes(arquivo)) throw new Error('Include circular: ' + [...pilha, arquivo].join(' -> '));
  const texto = fs.readFileSync(path.join(SRC, arquivo), 'utf8');
  return texto.split('\n').map(linha => {
    const m = linha.match(/^<!-- @include (\S+) -->$/);
    if (!m) return linha;
    return incluir(m[1], [...pilha, arquivo]).replace(/\n$/, '');
  }).join('\n');
}

const logo = 'data:image/png;base64,' +
  fs.readFileSync(path.join(SRC, 'img', 'logo_glmm.jpg')).toString('base64');

const html = incluir('index.html').split('{{LOGO_GLMM}}').join(logo);

const versao = fs.readFileSync(path.join(RAIZ, 'VERSAO'), 'utf8').trim().padStart(3, '0');
fs.writeFileSync(path.join(RAIZ, 'index.html'), html);
// Pasta de publicação (Cloudflare Pages): só o index.html, sem código-fonte nem arquivos do banco
fs.mkdirSync(path.join(RAIZ, 'publicar'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'publicar', 'index.html'), html);
fs.mkdirSync(path.join(RAIZ, 'dist'), { recursive: true });
const copia = path.join(RAIZ, 'dist', `Sistema_Balaustre_Versão_${versao}.html`);
fs.writeFileSync(copia, html);

console.log(`Versão ${versao} montada (${(html.length / 1024).toFixed(0)} KB)`);
console.log('  index.html');
console.log('  ' + path.relative(RAIZ, copia));
