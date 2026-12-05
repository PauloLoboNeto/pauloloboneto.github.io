import { test } from "node:test";
import assert from "node:assert/strict";
import caso from "../casos/encurtador.js";
import * as M from "../js/motor.js";

const ref = () => Object.fromEntries(caso.lacunas.map((l) => [l.id, M.referencia(l).id]));
const pcCom = (base) => ({ base, variacoes: {}, campanha: 0, estimativas: {}, primeira: {}, estrelas: {}, trocas: 0, execucoes: 0 });

test("veredito usa a chave da carta e recua para o base", () => {
  const o = M.opcaoDe(M.lacunaDe(caso, "codigo"), "aleatorio");
  assert.equal(M.veredito(o, null).nivel, "atende");
  assert.equal(M.veredito(o, "c-curto").nivel, "nao");
  assert.equal(M.veredito(o, "c-global").nivel, "atende");
});

test("o desenho de referência atende no base", () => {
  const r = M.avaliar(caso, ref(), null);
  assert.equal(r.completo, true);
  assert.equal(r.atende, true);
  assert.deepEqual(r.nao, []);
});

test("desenho incompleto não ganha a estrela e lista as lacunas vazias", () => {
  const d = ref();
  delete d.banco;
  const r = M.avaliar(caso, d, null);
  assert.equal(r.completo, false);
  assert.equal(r.atende, false);
  assert.deepEqual(r.vazias, ["banco"]);
  assert.equal(M.podeEstrelaDesenho(caso, pcCom(d)), false);
});

test("trocar para uma opção que não atende aponta a lacuna e o requisito", () => {
  const d = Object.assign(ref(), { borda: "regiao" });
  const r = M.avaliar(caso, d, null);
  assert.deepEqual(r.nao, ["borda"]);
  const feridos = M.requisitosFeridos(caso, r);
  assert.equal(feridos.length, 1);
  assert.equal(feridos[0].req.id, "p99");
  assert.deepEqual(feridos[0].lacunas, ["borda"]);
});

test("perfil da régua é a média dos eixos escolhidos", () => {
  const d = { codigo: "aleatorio", banco: "redis" };
  const p = M.perfil(caso, d);
  assert.equal(p.n, 2);
  assert.equal(p.media.lat, (1 + 2) / 2);
  assert.equal(p.media.custo, (1 - 2) / 2);
});

test("variação começa como cópia do base e guarda só o que difere", () => {
  const pc = pcCom(ref());
  assert.deepEqual(M.desenhoDe(pc, "c-curto"), ref());
  M.escolher(pc, "c-curto", "codigo", "contador");
  assert.deepEqual(pc.variacoes["c-curto"], { codigo: "contador" });
  assert.equal(M.mudadas(caso, pc, "c-curto"), 1);
  M.escolher(pc, "c-curto", "codigo", "aleatorio");
  assert.deepEqual(pc.variacoes["c-curto"], {});
  assert.equal(M.mudadas(caso, pc, "c-curto"), 0);
  assert.equal(pc.base.codigo, "aleatorio", "mexer na variação não mexe no base");
});

test("a campanha só avança quando o desenho da carta atende", () => {
  const pc = pcCom(ref());
  const c1 = M.cartaAtual(caso, pc);
  assert.equal(c1.id, "c-curto");
  assert.equal(M.podeAvancarCarta(caso, pc, c1.id), false);
  M.escolher(pc, c1.id, "codigo", "contador");
  assert.equal(M.podeAvancarCarta(caso, pc, c1.id), true);
});

test("estrela de mudanças pede campanha completa e nenhuma queda nas falhas", () => {
  const pc = pcCom(ref());
  assert.equal(M.podeEstrelaMudancas(caso, pc), false);
  pc.campanha = caso.campanha.length;
  assert.equal(M.campanhaCompleta(caso, pc), true);
  assert.equal(M.cartaAtual(caso, pc), null);
  assert.equal(M.podeEstrelaMudancas(caso, pc), true);
  pc.base.borda = "regiao";
  assert.equal(M.podeEstrelaMudancas(caso, pc), false, "sem CDN numa região só, a falha da região derruba tudo");
});

test("falhas: a primeira regra que casa decide e o padrão cobre o resto", () => {
  const porId = (d) => Object.fromEntries(M.avaliarFalhas(caso, d).map((x) => [x.falha.id, x.r]));
  assert.equal(porId(ref()).regiao, "perda");
  assert.equal(porId(Object.assign(ref(), { banco: "dynamo-global" })).regiao, "aguenta");
  assert.equal(porId(Object.assign(ref(), { borda: "regiao" })).regiao, "cai");
  assert.equal(porId(Object.assign(ref(), { abuso: "nada" })).maliciosa, "cai");
  assert.equal(porId(Object.assign(ref(), { http: "r301" })).maliciosa, "perda");
});

test("estimativa boa dentro de um fator 2", () => {
  const e = caso.estimativas.find((x) => x.id === "pico");
  assert.equal(M.estimativaBoa(e, 20000), true);
  assert.equal(M.estimativaBoa(e, 80000), true);
  assert.equal(M.estimativaBoa(e, 19999), false);
  assert.equal(M.estimativaBoa(e, 80001), false);
  assert.equal(M.estimativaBoa(e, "abc"), false);
});

test("selos por evento", () => {
  const pc = pcCom(ref());
  pc.estimativas = { pico: 40000, espaco: 3 };
  assert.deepEqual(M.selosDoEvento(caso, pc, "estimativas"), ["estimativa"]);
  pc.estimativas.espaco = 30;
  assert.deepEqual(M.selosDoEvento(caso, pc, "estimativas"), []);
  assert.deepEqual(M.selosDoEvento(caso, pc, "estrela-desenho"), ["de-primeira"]);
  pc.trocas = 1;
  assert.deepEqual(M.selosDoEvento(caso, pc, "estrela-desenho"), []);
  assert.deepEqual(M.selosDoEvento(caso, pc, "falhas"), [], "a referência perde links frios quando a região cai");
  pc.base.banco = "dynamo-global";
  assert.deepEqual(M.selosDoEvento(caso, pc, "falhas"), ["sobreviveu"]);
  pc.execucoes = 1;
  assert.deepEqual(M.selosDoEvento(caso, pc, "codigo"), ["codigo"]);
});

test("XP calculado do estado, sem contar em dobro", () => {
  const pc = pcCom(ref());
  pc.estimativas = { pico: 40000, espaco: 30 };
  pc.primeira = { codigo: "atende", banco: "ressalva", borda: "nao" };
  pc.campanha = 2;
  pc.estrelas = { desenho: "2026-12-05" };
  const xp = M.xpDoCase(caso, pc, 1);
  assert.equal(xp, M.XP.estimativa + M.XP.atende + M.XP.ressalva + 2 * M.XP.carta + M.XP.estrela + M.XP.selo);
  assert.equal(M.xpDoCase(caso, pc, 1), xp);
});

test("lerNumero entende o jeito brasileiro de escrever números", () => {
  const casos = { "40000": 40000, "40.000": 40000, "40 mil": 40000, "40k": 40000, "3,5": 3.5, "1,2 mi": 1200000, "2 bi": 2e9, " 7 ": 7 };
  Object.entries(casos).forEach(([txt, n]) => assert.equal(M.lerNumero(txt), n, txt));
  ["", "abc", "uns quarenta", "4..0"].forEach((txt) => assert.ok(Number.isNaN(M.lerNumero(txt)), txt));
});
