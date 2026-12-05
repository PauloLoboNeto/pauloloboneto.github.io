import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { criarProgresso, progressoDoCase, ganharSelo, selosDoCase, hoje, CHAVE } from "../js/progresso.js";
import { lerArquivo } from "./apoio.js";

function armazenamento() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
}

test("grava e lê lab-v1", () => {
  const st = armazenamento();
  const api = criarProgresso(st);
  const p = api.carregar();
  assert.deepEqual(p, { v: 1, selos: {}, cases: {} });
  const pc = progressoDoCase(p, "encurtador", 1);
  pc.base.codigo = "aleatorio";
  assert.equal(api.salvar(p), true);
  assert.equal(JSON.parse(st.m.get(CHAVE)).cases.encurtador.base.codigo, "aleatorio");
  assert.equal(criarProgresso(st).carregar().cases.encurtador.base.codigo, "aleatorio");
});

test("JSON quebrado ou versão desconhecida começa do zero", () => {
  const st = armazenamento();
  st.setItem(CHAVE, "{quebrado");
  assert.deepEqual(criarProgresso(st).carregar(), { v: 1, selos: {}, cases: {} });
  st.setItem(CHAVE, JSON.stringify({ v: 99, cases: { x: 1 } }));
  assert.deepEqual(criarProgresso(st).carregar(), { v: 1, selos: {}, cases: {} });
});

test("sem armazenamento, guarda em memória e avisa", () => {
  const quebrado = {
    getItem() {
      throw new Error("SecurityError");
    },
    setItem() {
      throw new Error("QuotaExceededError");
    }
  };
  const api = criarProgresso(quebrado);
  const p = api.carregar();
  assert.equal(api.armazenamentoOk, false);
  progressoDoCase(p, "encurtador", 1).base.codigo = "hash";
  assert.equal(api.salvar(p), false);
  assert.equal(api.carregar().cases.encurtador.base.codigo, "hash");
  assert.equal(criarProgresso(null).armazenamentoOk, false);
});

test("selos são por case e não se repetem", () => {
  const p = { v: 1, selos: {}, cases: {} };
  assert.equal(ganharSelo(p, "encurtador", "sobreviveu", "2026-12-05"), true);
  assert.equal(ganharSelo(p, "encurtador", "sobreviveu", "2026-12-06"), false);
  assert.equal(p.selos["encurtador:sobreviveu"], "2026-12-05");
  ganharSelo(p, "feed", "sobreviveu");
  assert.equal(selosDoCase(p, "encurtador"), 1);
});

test("hoje() em AAAA-MM-DD", () => {
  assert.equal(hoje(new Date(2026, 0, 9)), "2026-01-09");
});

// Mescla do /plano: a função real é tirada do plano/index.html e roda num contexto com S e localStorage falsos.
function mesclaDoPlano(labJson, estudo) {
  const html = lerArquivo("plano/index.html");
  const i = html.indexOf("  function mesclaLab() {");
  const j = html.indexOf("\n  }\n", i);
  assert.ok(i > 0 && j > i, "mesclaLab não encontrada no plano/index.html");
  const fonte = html.slice(i, j + 4);
  const ctx = {
    S: { estudo },
    localStorage: { getItem: () => labJson },
    clone: (o) => (o == null ? o : JSON.parse(JSON.stringify(o))),
    JSON
  };
  vm.createContext(ctx);
  vm.runInContext(fonte + "\nvar resultado = mesclaLab();", ctx);
  return { mudou: ctx.resultado, estudo: JSON.parse(JSON.stringify(ctx.S.estudo)) };
}

test("/plano: grava a data do lab quando o case ainda não tem a marca", () => {
  const lab = JSON.stringify({ v: 1, selos: {}, cases: { encurtador: { concluidoEm: "2026-12-05" }, feed: { base: {} } } });
  const r = mesclaDoPlano(lab, { cases: { lido: { encurtador: "2026-11-01" } } });
  assert.equal(r.mudou, true);
  assert.deepEqual(r.estudo.cases.sozinho, { encurtador: "2026-12-05" });
  assert.deepEqual(r.estudo.cases.lido, { encurtador: "2026-11-01" }, "o resto do estado fica igual");
});

test("/plano: não sobrescreve uma data que já existe", () => {
  const lab = JSON.stringify({ v: 1, cases: { encurtador: { concluidoEm: "2026-12-05" } } });
  const r = mesclaDoPlano(lab, { cases: { sozinho: { encurtador: "2026-10-10" } } });
  assert.equal(r.mudou, false);
  assert.equal(r.estudo.cases.sozinho.encurtador, "2026-10-10");
});

test("/plano: ignora data inválida, JSON quebrado e ausência do lab", () => {
  assert.equal(mesclaDoPlano(JSON.stringify({ v: 1, cases: { encurtador: { concluidoEm: "ontem" } } }), {}).mudou, false);
  assert.equal(mesclaDoPlano("{quebrado", {}).mudou, false);
  assert.equal(mesclaDoPlano(null, {}).mudou, false);
  const r = mesclaDoPlano(JSON.stringify({ v: 1, cases: { encurtador: { concluidoEm: "2026-12-05" } } }), {});
  assert.equal(r.estudo.cases.sozinho.encurtador, "2026-12-05", "funciona mesmo sem S.estudo.cases");
});
