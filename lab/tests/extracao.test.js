import { test } from "node:test";
import assert from "node:assert/strict";
import { carregarCases, lerArquivo } from "./apoio.js";

test("data/cases.js define CASES com os 12 cases e as 102 decisões", () => {
  const CASES = carregarCases();
  assert.equal(CASES.cases.length, 12);
  assert.equal(CASES.cases.reduce((n, c) => n + c.decisoes.length, 0), 102);
  assert.ok(Array.isArray(CASES.grupos) && CASES.grupos.length === 5);
  assert.ok(CASES.metodo && CASES.metodo.regua);
});

test("o /plano não tem mais o literal e carrega o arquivo compartilhado antes do script principal", () => {
  const html = lerArquivo("plano/index.html");
  assert.ok(!html.includes("var CASES = {"), "o literal ainda está no plano/index.html");
  const iCases = html.indexOf('<script src="../data/cases.js"></script>');
  const iMain = html.indexOf("<script>\n(function () {");
  assert.ok(iCases > 0, "falta o <script src=\"../data/cases.js\">");
  assert.ok(iCases < iMain, "data/cases.js precisa vir antes do script principal");
});

test("o service worker do /plano pré-carrega data/cases.js", () => {
  const sw = lerArquivo("plano/sw.js");
  assert.match(sw, /const ARQUIVOS = \[[^\]]*"\.\.\/data\/cases\.js"/);
});
