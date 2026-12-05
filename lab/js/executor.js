// Roda o código da pessoa contra os cenários de um desafio. Usado pelo Worker (runner-worker.js)
// e pelos testes no Node. Não toca no DOM. Contrato: contracts/desafio-runner.md

class Falha extends Error {}

const geral = {
  esperar(cond, msg) {
    if (!cond) throw new Falha(msg);
  },
  igual(a, b, msg) {
    if (a !== b) throw new Falha(msg);
  },
  async rejeita(promessa) {
    try {
      await promessa;
      return null;
    } catch (e) {
      return e || new Error("erro sem mensagem");
    }
  }
};

function posicao(msg) {
  const m = /\((\d+):(\d+)\)/.exec(msg || "");
  return m ? " (linha " + m[1] + ", coluna " + m[2] + ")" : "";
}

export function transpilar(codigo, transform) {
  return transform(codigo, { transforms: ["typescript", "imports"] }).code;
}

export function carregar(js) {
  const module = { exports: {} };
  const req = () => {
    throw new Error("Este desafio não usa imports: escreva tudo no mesmo arquivo.");
  };
  new Function("exports", "module", "require", js)(module.exports, module, req);
  return module.exports;
}

export async function executar({ codigo, funcao, mod, transform }) {
  const t0 = Date.now();
  let js;
  try {
    js = transpilar(codigo, transform);
  } catch (e) {
    return { tipo: "erro", fase: "transpilar", msg: "Erro de sintaxe" + posicao(e.message) + ": " + String(e.message).replace(/\s*\(\d+:\d+\)\s*$/, "") };
  }
  let exp;
  try {
    exp = carregar(js);
  } catch (e) {
    return { tipo: "erro", fase: "carregar", msg: "O código lançou um erro ao carregar: " + (e && e.message ? e.message : String(e)) };
  }
  const fn = exp[funcao];
  if (typeof fn !== "function") {
    return { tipo: "erro", fase: "exportar", msg: "Exporte uma função chamada " + funcao + " (export async function " + funcao + "(...))." };
  }
  const h = Object.assign({}, geral, mod.kit || {});
  const cenarios = [];
  for (const c of mod.cenarios) {
    try {
      await c.rodar(fn, h);
      cenarios.push({ id: c.id, t: c.t, ok: true, msg: "" });
    } catch (e) {
      const msg = e instanceof Falha ? e.message : "Seu código lançou um erro: " + (e && e.message ? e.message : String(e));
      cenarios.push({ id: c.id, t: c.t, ok: false, msg });
    }
  }
  return { tipo: "resultado", ok: cenarios.every((c) => c.ok), ms: Date.now() - t0, cenarios };
}
