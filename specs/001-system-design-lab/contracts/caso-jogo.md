# Contrato: camada de jogo de um case

Arquivo `lab/casos/<id>.js`, módulo ES com `export default` de um objeto `CasoJogo` (campos em [data-model.md](../data-model.md)). Registrado em `lab/casos/index.js`:

```js
export const JOGAVEIS = { encurtador: () => import("./encurtador.js") };
```

O lab só trata como jogável um case que está em `JOGAVEIS` e existe em `CASES.cases`.

## Esqueleto

```js
export default {
  id: "encurtador",
  versao: 1,
  requisitos: [{ id: "p99", t: "p99 < 50 ms no mundo" }, /* … */],
  camadas: [{ id: "borda", t: "Borda" }, /* … */],
  pecas: [{ id: "servico", camada: "servico", t: "Serviço de encurtamento", sub: "Lambda em Go", desafio: "encurtador-criar-link" }],
  lacunas: [{
    id: "codigo", decisao: 0, confere: "Como gerar o código", camada: "servico", rotulo: "Id do link",
    opcoes: [
      { id: "aleatorio", t: "Aleatório + escrita condicional", d: "…", ref: true,
        eixos: { lat: 1, cons: 1, disp: 2, custo: 1, oper: 2, dep: 0 },
        v: { base: ["atende", "…"], "c-curto": ["nao", "…", "adivinhar"] } },
      /* 2 a 3 alternativas */
    ]
  }],
  cartas: [{ id: "c-curto", t: "…", de: 0, afeta: ["codigo"] }],
  campanha: ["c-curto", /* … */],
  falhas: [{ id: "regiao", de: 1, regras: [{ se: { borda: ["cdn-kvs", "cdn"] }, r: "perda", m: "…" }], padrao: { r: "cai", m: "…" } }],
  estimativas: [{ id: "pico", p: "…", premissas: ["…"], ref: 40000, un: "por segundo", conta: ["…"], de: 1 }],
  selos: [{ id: "sobreviveu", t: "…", d: "…", quando: "sobreviveu" }],
  desafios: [{ id: "encurtador-criar-link", peca: "servico", titulo: "…", enunciado: "…", inicial: "…", funcao: "criarLink", cenarios: "./encurtador-desafio.js" }]
};
```

## Invariantes (verificados em `lab/tests/dados.test.js`)

1. Toda lacuna tem `decisao` válida e `CASES…decisoes[decisao].q` começa com `confere`.
2. Toda decisão do case tem exatamente uma lacuna (as 8 do Encurtador, SC-002).
3. Cada lacuna tem de 3 a 4 opções, ids únicos, exatamente uma `ref: true`, e a `ref` tem `v.base[0] === "atende"`.
4. `eixos` tem as seis chaves, todas inteiras de -2 a +2.
5. Todo veredito é `[nivel, motivo]` com `nivel` válido e motivo não vazio.
6. Cada carta muda o veredito de pelo menos uma opção em cada lacuna de `afeta`, e nenhuma opção fora de `afeta` tem chave para ela.
7. Em cada contexto (base e cada carta), cada lacuna tem pelo menos uma opção que não é `nao`.
8. `campanha` lista só cartas existentes, sem repetição, e cada carta da campanha reprova o desenho de referência (obriga a redesenhar).
9. Toda regra de falha cita lacunas e opções existentes; pelo menos duas falhas dão resultados diferentes entre o desenho de referência e algum outro desenho válido.
10. `camada` de lacunas e peças existe em `camadas`.
