# Contrato: integração com o /plano

## 1. Conteúdo compartilhado: `data/cases.js`

Script clássico com exatamente uma declaração:

```js
var CASES = { grupos: [...], metodo: {...}, cases: [...] };
```

- O /plano carrega `<script src="../data/cases.js"></script>` antes do script principal (o que hoje contém o literal).
- O lab carrega `<script src="../data/cases.js"></script>` antes de `js/app.js`.
- `plano/sw.js`: `../data/cases.js` entra em `ARQUIVOS` e a `VERSAO` muda.
- Conferência da extração: o objeto avaliado a partir de `data/cases.js` é idêntico (JSON igual) ao literal que saiu do `plano/index.html`; 12 cases e 102 decisões (SC-006).

## 2. Progresso do lab lido pelo /plano

Chave `localStorage["lab-v1"]`, gravada só pelo lab (formato em [data-model.md](../data-model.md)). O /plano só lê.

No `plano/index.html`, modo local:

```js
function mesclaLab() {
  var lab; try { lab = JSON.parse(localStorage.getItem("lab-v1") || "null"); } catch (e) { return false; }
  if (!lab || !lab.cases) return false;
  var mudou = false;
  Object.keys(lab.cases).forEach(function (id) {
    var em = lab.cases[id] && lab.cases[id].concluidoEm;
    if (!em || !/^\d{4}-\d{2}-\d{2}$/.test(em)) return;
    var cs = S.estudo.cases = clone(S.estudo.cases) || {};
    cs.sozinho = cs.sozinho || {};
    if (!cs.sozinho[id]) { cs.sozinho[id] = em; mudou = true; }
  });
  return mudou;
}
```

- Chamada em `goLocal()` depois de `loadLocal()` e da mescla do que já estava na tela, logo antes do `saveLocal()` que já existia.
- `window.addEventListener("storage", e => { if (e.key === "lab-v1" && S.mode === "local" && mesclaLab()) { saveLocal(); requestRender(); } })`.
- No modo nuvem (artifact no Claude), nada muda.
- Ids que não existem em `CASES.cases` são ignorados pela tela do /plano, como já acontece hoje.

## Garantias

- Data existente em `sozinho` nunca é sobrescrita.
- O lab nunca escreve em `plano-paulo-v1`, então um /plano aberto em outra aba não perde a marca (FR-028).
