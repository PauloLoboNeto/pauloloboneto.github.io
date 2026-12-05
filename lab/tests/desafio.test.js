import { test } from "node:test";
import assert from "node:assert/strict";
import { transform } from "../vendor/sucrase.js";
import { executar } from "../js/executor.js";
import * as mod from "../casos/encurtador-desafio.js";
import caso from "../casos/encurtador.js";
import { lerArquivo } from "./apoio.js";

const desafio = caso.desafios[0];
const rodar = (codigo) => executar({ codigo, funcao: desafio.funcao, mod, transform });
const solucao = (nome) => lerArquivo("lab/tests/solucoes/" + nome);
const porId = (r) => Object.fromEntries(r.cenarios.map((c) => [c.id, c]));

test("a solução de referência passa em todos os cenários", async () => {
  const r = await rodar(solucao("encurtador-ok.ts"));
  assert.equal(r.tipo, "resultado");
  assert.deepEqual(r.cenarios.filter((c) => !c.ok), []);
  assert.equal(r.ok, true);
  assert.ok(r.ms < 3000, "levou " + r.ms + " ms");
});

test("o código inicial transpila e falha com mensagens úteis", async () => {
  const r = await rodar(desafio.inicial);
  assert.equal(r.tipo, "resultado");
  assert.equal(r.ok, false);
  const c = porId(r);
  assert.match(c.formato.msg, /0 caracteres; o esperado são 7/);
  r.cenarios.filter((x) => !x.ok).forEach((x) => assert.doesNotMatch(x.msg, /undefined|TypeError/));
});

test("ignorar o retorno de putSeNaoExiste reprova o cenário de colisão", async () => {
  const c = porId(await rodar(solucao("encurtador-sobrescreve.ts")));
  assert.equal(c.formato.ok, true);
  assert.equal(c["nao-sobrescreve"].ok, false);
  assert.match(c["nao-sobrescreve"].msg, /já era de outro link/);
  assert.equal(c["tenta-de-novo"].ok, false);
  assert.equal(c.desiste.ok, false);
});

test("tentar para sempre reprova o cenário de desistência", async () => {
  const c = porId(await rodar(solucao("encurtador-sem-limite.ts")));
  assert.equal(c["nao-sobrescreve"].ok, true);
  assert.equal(c.desiste.ok, false);
  assert.match(c.desiste.msg, /não para de tentar/);
});

test("Math.random no lugar de deps.aleatorio reprova o cenário do sorteio", async () => {
  const c = porId(await rodar(solucao("encurtador-math-random.ts")));
  assert.equal(c["usa-sorteio"].ok, false);
  assert.match(c["usa-sorteio"].msg, /deps\.aleatorio/);
  assert.equal(c.unicos.ok, true);
});

test("erro de sintaxe vira mensagem com linha e coluna", async () => {
  const r = await rodar("export async function criarLink(url: string {\n}");
  assert.equal(r.tipo, "erro");
  assert.equal(r.fase, "transpilar");
  assert.match(r.msg, /Erro de sintaxe \(linha \d+, coluna \d+\)/);
});

test("sem a função exportada, a mensagem diz o nome esperado", async () => {
  const r = await rodar("export function outra() { return 1; }");
  assert.equal(r.tipo, "erro");
  assert.equal(r.fase, "exportar");
  assert.match(r.msg, /criarLink/);
});

test("import no código da pessoa é recusado com mensagem clara", async () => {
  const r = await rodar('import fs from "fs";\nexport async function criarLink() { return String(fs); }');
  assert.equal(r.tipo, "erro");
  assert.equal(r.fase, "carregar");
  assert.match(r.msg, /não usa imports/);
});

test("JavaScript puro também é aceito", async () => {
  const js = solucao("encurtador-ok.ts")
    .replace(/interface [\s\S]*?\n}\n/g, "")
    .replace(/: \(\) => number/g, "")
    .replace(/: Promise<string>/g, "")
    .replace(/: string/g, "")
    .replace(/: Deps/g, "");
  const r = await rodar(js);
  assert.equal(r.ok, true, JSON.stringify(r.cenarios || r));
});
