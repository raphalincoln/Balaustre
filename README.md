# Sistema de Balaústre — GLMM

Publicado em https://balaustre.netlify.app (Netlify Drop).

## Estrutura

```
src/
  index.html            esqueleto da página (inclui as partes abaixo)
  css/estilo.css        estilos
  telas/                HTML de cada tela e modal
  js/                   código, na ordem em que é executado
  img/logo_glmm.jpg     logo (embutido no HTML na montagem)
build.js                junta tudo num único HTML
VERSAO                  número da versão atual
index.html              GERADO — não editar à mão
```

## Montar

```
node build.js
```

Gera `index.html` (para o Netlify) e `dist/Sistema_Balaustre_Versão_NNN.html`
(para testar: abrir com dois cliques).

A cada entrega, aumentar o número em `VERSAO`.
