// Teste de ponta a ponta do lab e da integração com o /plano, no Chrome do sistema.
// Uso: cd lab && npm install && npm run e2e   (CHROME=/caminho/do/chrome para outro executável)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { RAIZ, lerArquivo } from "./apoio.js";
import caso from "../casos/encurtador.js";
import * as M from "../js/motor.js";

const CAPTURAS = path.join(RAIZ, "lab/tests/capturas");
fs.mkdirSync(CAPTURAS, { recursive: true });
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webmanifest": "application/manifest+json", ".ts": "text/plain; charset=utf-8" };

const servidor = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (rel.endsWith("/")) rel += "index.html";
  const arq = path.join(RAIZ, rel);
  if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) {
    res.writeHead(404);
    return res.end("404");
  }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream" });
  fs.createReadStream(arq).pipe(res);
});
await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
const BASE = "http://127.0.0.1:" + servidor.address().port;

const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let falhou = 0;
async function etapa(nome, fn) {
  const t0 = Date.now();
  try {
    await fn();
    console.log("ok  " + nome + " (" + (Date.now() - t0) + " ms)");
  } catch (e) {
    falhou++;
    console.log("ERRO " + nome + "\n     " + (e && e.stack ? e.stack.split("\n").slice(0, 4).join("\n     ") : e));
  }
}

function vigiarErros(pg) {
  const erros = [];
  pg.on("pageerror", (e) => erros.push("pageerror: " + e.message));
  pg.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    // Fontes e analytics de fora não carregam no ambiente de teste; o 404 do favicon é do site todo.
    if (/ERR_TUNNEL|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|ERR_PROXY|ERR_CONNECTION|favicon/.test(t)) return;
    if (/Failed to load resource: the server responded with a status of 404/.test(t)) return;
    erros.push("console: " + t);
  });
  return erros;
}

async function semRolagemHorizontal(pg, onde) {
  const { sw, iw } = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  assert.ok(sw <= iw + 1, onde + ": rolagem horizontal (" + sw + " > " + iw + ")");
}

const clicar = (pg, k) => pg.click('[data-k="' + k + '"]');

// Escolhe e confirma uma opção numa lacuna no contexto atual da tela.
async function escolher(pg, lacuna, opcao) {
  const aberta = await pg.getAttribute('[data-k="lac-' + lacuna + '"]', "aria-expanded");
  if (aberta !== "true") await clicar(pg, "lac-" + lacuna);
  await clicar(pg, "op-" + lacuna + "-" + opcao);
  const conf = await pg.$('[data-k="confirmar-' + lacuna + '"]');
  if (conf) await conf.click();
}

const ref = Object.fromEntries(caso.lacunas.map((l) => [l.id, M.referencia(l).id]));

/* ---------- 1. Telas em várias larguras e temas ---------- */
for (const largura of [320, 390, 1280]) {
  for (const tema of ["light", "dark"]) {
    await etapa("telas " + largura + " px, " + tema, async () => {
      const ctx = await browser.newContext({ viewport: { width: largura, height: 800 }, colorScheme: tema });
      const pg = await ctx.newPage();
      const erros = vigiarErros(pg);
      await pg.goto(BASE + "/lab/");
      await pg.waitForSelector(".case-card");
      assert.equal(await pg.locator(".case-card").count(), 12);
      await semRolagemHorizontal(pg, "catálogo");
      await pg.screenshot({ path: path.join(CAPTURAS, "catalogo-" + largura + "-" + tema + ".png"), fullPage: true });
      await pg.goto(BASE + "/lab/#/c/encurtador");
      await pg.waitForSelector(".abas");
      await clicar(pg, "aba-desenho");
      await clicar(pg, "lac-borda");
      await clicar(pg, "op-borda-cdn-kvs");
      await semRolagemHorizontal(pg, "desenho");
      await pg.screenshot({ path: path.join(CAPTURAS, "desenho-" + largura + "-" + tema + ".png"), fullPage: true });
      const alvosPequenos = await pg.$$eval(".lacuna, .opcao, .aba, .btn", (els) =>
        els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 36).map((e) => e.className + ":" + Math.round(e.getBoundingClientRect().height))
      );
      assert.deepEqual(alvosPequenos, [], "alvos de toque baixos demais");
      assert.deepEqual(erros, []);
      await ctx.close();
    });
  }
}

/* ---------- 2. Fluxo completo do Encurtador ---------- */
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const pg = await ctx.newPage();
const erros = vigiarErros(pg);
let link = "";

await etapa("briefing e estimativas (com validação)", async () => {
  await pg.goto(BASE + "/lab/#/c/encurtador");
  await pg.waitForSelector("#est-pico");
  await clicar(pg, "est-ok-pico");
  await pg.waitForSelector("#err-pico");
  assert.match(await pg.textContent("#err-pico"), /Digite uma estimativa/);
  await pg.fill("#est-pico", "uns quarenta");
  await clicar(pg, "est-ok-pico");
  assert.match(await pg.textContent("#err-pico"), /Não entendi/);
  await pg.fill("#est-pico", "40 mil");
  await clicar(pg, "est-ok-pico");
  await pg.fill("#est-espaco", "3,5");
  await clicar(pg, "est-ok-espaco");
  const txt = await pg.textContent("#painel-aba");
  assert.match(txt, /Na mosca/);
  assert.match(txt, /Os números do case/);
  await pg.screenshot({ path: path.join(CAPTURAS, "fluxo-1-briefing.png"), fullPage: true });
});

await etapa("desenho: troca para uma opção que não atende mostra o requisito", async () => {
  await clicar(pg, "ir-desenho");
  for (const l of caso.lacunas) await escolher(pg, l.id, l.id === "borda" ? "regiao" : ref[l.id]);
  const txt = await pg.textContent("#painel-aba");
  assert.match(txt, /O desenho ainda não atende/);
  assert.match(txt, /p99 < 50 ms no mundo/);
  assert.equal(await pg.locator('[data-estado="nao"]').count(), 1);
});

await etapa("desenho: corrigir dá a estrela 1", async () => {
  await escolher(pg, "borda", "cdn-kvs");
  await pg.waitForSelector(".aviso-ok");
  assert.match(await pg.textContent(".aviso-ok"), /Estrela de desenho/);
  assert.match(await pg.textContent("#painel-aba"), /atende a todos os requisitos/);
  await pg.screenshot({ path: path.join(CAPTURAS, "fluxo-2-desenho.png"), fullPage: true });
});

await etapa("cartas: campanha com variações", async () => {
  await clicar(pg, "ir-cartas");
  for (let k = 0; k < caso.campanha.length; k++) {
    const cid = caso.campanha[k];
    await pg.waitForSelector(".carta");
    assert.ok((await pg.textContent(".carta")).includes(M.cartaDe(caso, cid).t));
    assert.equal(await pg.$('[data-k="avancar"]'), null, cid + ": o botão de avançar apareceu antes de redesenhar");
    const aval = M.avaliar(caso, ref, cid);
    assert.ok(aval.nao.length > 0);
    for (const lid of aval.nao) {
      const l = M.lacunaDe(caso, lid);
      const boa = l.opcoes.find((o) => M.veredito(o, cid).nivel === "atende");
      await escolher(pg, lid, boa.id);
    }
    if (k === 0) await pg.screenshot({ path: path.join(CAPTURAS, "fluxo-3-carta.png"), fullPage: true });
    await clicar(pg, "avancar");
  }
  assert.match(await pg.textContent("#painel-aba"), /Campanha completa/);
});

await etapa("modo livre: alternar cartas não mexe no base", async () => {
  await clicar(pg, "ir-livre");
  await clicar(pg, "ctx-c-cobranca");
  assert.match(await pg.textContent(".status-linha[aria-live]"), /não atende/);
  await clicar(pg, "ctx-base");
  assert.equal(await pg.locator('[data-estado="nao"]').count(), 0);
});

await etapa("falhas: estrela 2 e conclusão", async () => {
  await clicar(pg, "aba-falhas");
  await pg.waitForSelector(".falha");
  assert.equal(await pg.locator(".falha").count(), caso.falhas.length);
  assert.match(await pg.textContent("#painel-aba"), /Nenhuma queda total/);
  const lab = JSON.parse(await pg.evaluate(() => localStorage.getItem("lab-v1")));
  assert.ok(lab.cases.encurtador.estrelas.mudancas);
  assert.match(lab.cases.encurtador.concluidoEm, /^\d{4}-\d{2}-\d{2}$/);
  await pg.screenshot({ path: path.join(CAPTURAS, "fluxo-4-falhas.png"), fullPage: true });
});

await etapa("desafio: código inicial falha, referência passa, estrela 3", async () => {
  await clicar(pg, "aba-desenho");
  await clicar(pg, "desafio-encurtador-criar-link");
  await pg.waitForSelector(".desafio .cm-content", { timeout: 10000 });
  await pg.click('.desafio [data-r="rodar"]');
  await pg.waitForSelector(".desafio-res li", { timeout: 6000 });
  assert.match(await pg.textContent(".desafio-res"), /de 7 testes passaram/);
  await pg.click(".desafio .cm-content");
  await pg.keyboard.press("Control+A");
  await pg.keyboard.insertText(lerArquivo("lab/tests/solucoes/encurtador-ok.ts"));
  const t0 = Date.now();
  await pg.click('.desafio [data-r="rodar"]');
  await pg.waitForFunction(() => /Todos os testes passaram/.test(document.querySelector(".desafio-res").textContent), null, { timeout: 6000 });
  assert.ok(Date.now() - t0 < 3000, "resultado demorou " + (Date.now() - t0) + " ms");
  await pg.waitForFunction(() => /Estrela de código/.test((document.querySelector(".aviso-ok") || {}).textContent || ""));
  await pg.screenshot({ path: path.join(CAPTURAS, "fluxo-5-desafio.png"), fullPage: true });
});

await etapa("desafio: laço infinito é interrompido e a página continua respondendo", async () => {
  await pg.click(".desafio .cm-content");
  await pg.keyboard.press("Control+A");
  await pg.keyboard.insertText(lerArquivo("lab/tests/solucoes/encurtador-laco.ts"));
  const t0 = Date.now();
  await pg.click('.desafio [data-r="rodar"]');
  assert.equal(await pg.evaluate(() => 1 + 1), 2);
  await pg.waitForFunction(() => /passou de 5 segundos/.test(document.querySelector(".desafio-res").textContent), null, { timeout: 8000 });
  const ms = Date.now() - t0;
  assert.ok(ms < 6500, "interrupção levou " + ms + " ms");
  await pg.click('.desafio [data-r="reset"]');
});

await etapa("progresso persiste depois de recarregar", async () => {
  await pg.reload();
  await pg.waitForSelector(".partida-cab");
  assert.equal(await pg.locator(".partida-cab .estrelas .on").count(), 3);
  await pg.goto(BASE + "/lab/");
  await pg.waitForSelector(".placar");
  assert.match(await pg.textContent(".placar"), /3\s*de 36 estrelas/);
});

await etapa("compartilhar e abrir o link em outro navegador", async () => {
  await pg.goto(BASE + "/lab/#/c/encurtador");
  await clicar(pg, "aba-desenho");
  await clicar(pg, "compartilhar");
  await pg.waitForSelector("#link-desenho");
  link = await pg.inputValue("#link-desenho");
  assert.match(link, /#\/d\/encurtador\/1\/[0-9a-z-]{8}/);
  const outro = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await outro.newPage();
  const e2 = vigiarErros(p2);
  await p2.goto(link);
  await p2.waitForSelector(".quadro");
  const escolhidos = await p2.$$eval(".lacuna-esc", (els) => els.map((e) => e.textContent));
  const lab = JSON.parse(await pg.evaluate(() => localStorage.getItem("lab-v1")));
  const esperado = caso.camadas.flatMap((cam) => caso.lacunas.filter((l) => l.camada === cam.id).map((l) => M.opcaoDe(l, lab.cases.encurtador.base[l.id]).t));
  assert.deepEqual(escolhidos, esperado);
  await p2.click('[data-k="comparar"]');
  assert.ok((await p2.locator(".ref-linha").count()) === caso.lacunas.length);
  assert.equal(await p2.evaluate(() => localStorage.getItem("lab-v1")), null, "abrir o link não grava progresso");
  await p2.goto(BASE + "/lab/#/d/encurtador/1/xyz");
  await p2.waitForSelector(".aviso-alerta");
  assert.match(await p2.textContent(".aviso-alerta"), /não abriu/);
  assert.deepEqual(e2, []);
  await outro.close();
});

await etapa("/plano: o case concluído aparece como Desenhei sozinho", async () => {
  await pg.goto(BASE + "/plano/");
  await pg.click("#tab-backend");
  await pg.waitForTimeout(300);
  const plano = JSON.parse(await pg.evaluate(() => localStorage.getItem("plano-paulo-v1")));
  const lab = JSON.parse(await pg.evaluate(() => localStorage.getItem("lab-v1")));
  assert.equal(plano.estudo.cases.sozinho.encurtador, lab.cases.encurtador.concluidoEm);
  const html = await pg.content();
  assert.ok(html.includes("Desenhei sozinho ✓"));
  assert.equal(await pg.evaluate(() => CASES.cases.length), 12);
});

assert.deepEqual(erros, [], "erros no console durante o fluxo");
await ctx.close();

/* ---------- 3. /plano aberto em outra aba não apaga a marca ---------- */
await etapa("/plano em outra aba recebe a marca e não a apaga ao salvar", async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const plano = await c.newPage();
  const e3 = vigiarErros(plano);
  await plano.goto(BASE + "/plano/");
  await plano.click("#tab-backend");
  const lab = await c.newPage();
  await lab.goto(BASE + "/lab/");
  await lab.evaluate(() => localStorage.setItem("lab-v1", JSON.stringify({ v: 1, selos: {}, cases: { encurtador: { concluidoEm: "2026-12-05", estrelas: { desenho: "2026-12-05", mudancas: "2026-12-05" } } } })));
  await plano.waitForFunction(() => {
    const p = JSON.parse(localStorage.getItem("plano-paulo-v1") || "{}");
    return p.estudo && p.estudo.cases && p.estudo.cases.sozinho && p.estudo.cases.sozinho.encurtador === "2026-12-05";
  }, null, { timeout: 3000 });
  // Uma ação qualquer no /plano salva o estado inteiro: a marca precisa continuar lá.
  const marcou = await plano.evaluate(() => {
    const el = document.querySelector('[data-act="cslido"][data-id="ratelimit"]');
    if (el) el.click();
    return !!el;
  });
  assert.ok(marcou, "não achei o botão Terminei o case do rate limiter");
  await plano.waitForTimeout(300);
  const p = JSON.parse(await plano.evaluate(() => localStorage.getItem("plano-paulo-v1")));
  assert.ok(p.estudo.cases.lido && p.estudo.cases.lido.ratelimit, "a outra ação não foi salva");
  assert.equal(p.estudo.cases.sozinho.encurtador, "2026-12-05");
  assert.ok((await plano.content()).includes("Desenhei sozinho ✓"));
  assert.deepEqual(e3, []);
  await c.close();
});

await browser.close();
servidor.close();
console.log(falhou ? "\n" + falhou + " etapa(s) falharam" : "\nTodas as etapas passaram");
process.exit(falhou ? 1 : 0);
