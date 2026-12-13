// Teste de ponta a ponta da trilha Go no /plano (spec 002), num celular de 390 px.
// Uso: node specs/002-go-para-o-time/tools/e2e_trilha.js [pasta-das-capturas]
// Sobe um servidor estático na raiz do repositório, abre o app em modo local (sem nuvem) e confere:
// a aba Go, os 11 módulos, o módulo atual, os três tempos, o ambiente da demo, os exemplos Errado/Certo,
// a persistência de uma leitura marcada, os cartões no dia seguinte (Go) e em uma semana (Concorrência),
// e todas as abas sem erro no console.
const path = require("path");
const fs = require("fs");
const http = require("http");
const PW = process.env.PLAYWRIGHT || "/opt/node-tools/node_modules/playwright";
const { chromium } = require(PW);
const CHROME = process.env.CHROME || "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";

const raiz = path.resolve(__dirname, "../../..");
const capturas = process.argv[2] || "";
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css" };

function servidor() {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      const f = path.join(raiz, p);
      if (!f.startsWith(raiz) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    s.listen(0, "127.0.0.1", () => ok(s));
  });
}

// Data local (o app conta os dias no fuso do aparelho, não em UTC).
function iso(d) { const p = (n) => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
const falhas = [];
function confere(cond, msg) { console.log((cond ? "  ok   " : "  FALHA ") + msg); if (!cond) falhas.push(msg); }

(async () => {
  const srv = await servidor();
  const base = "http://127.0.0.1:" + srv.address().port + "/plano/";
  const browser = await chromium.launch({ executablePath: CHROME, timeout: 30000 });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: "block" });
  await ctx.route("**/*", (r) => (r.request().url().startsWith("http://127.0.0.1") ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) erros.push(m.text()); });
  const foto = async (nome) => { if (capturas) await page.screenshot({ path: path.join(capturas, nome + ".png"), fullPage: false }); };
  async function abrir(hash, estado) {
    await page.goto(base + "index.html", { waitUntil: "domcontentloaded" });
    await page.evaluate((e) => { localStorage.clear(); if (e) localStorage.setItem("plano-paulo-v1", JSON.stringify(e)); }, estado || null);
    // A query nova força um carregamento completo (só trocar o hash não recarrega o documento).
    await page.goto(base + "index.html?e2e=" + Date.now() + "#" + hash, { waitUntil: "load" });
    await page.waitForSelector("#app section", { timeout: 15000 });
  }

  console.log("1. A aba Go, do zero");
  await abrir("go");
  confere(await page.locator("#tab-go").count() === 1, "existe o link da aba Go");
  confere(await page.getAttribute("#tab-go", "aria-selected") === "true", "a aba Go fica selecionada em #go");
  confere(await page.locator("#app details.iam").count() === 11, "a aba mostra 11 módulos");
  confere((await page.locator("#app details.iam.atual .iam-id").first().textContent()) === "G-01", "o módulo atual é o G-01");
  confere(await page.locator('#app [data-act="tempo"][data-aba="go"]').count() === 3, "há três botões de tempo");
  const txt = await page.locator("#app").innerText();
  confere(txt.includes("A demo: o ambiente dos ensaios"), "o ambiente se chama A demo");
  confere(txt.includes("Go para o time: a apresentação de sexta"), "o título da trilha aparece");
  confere(await page.locator("#app .tr-ex .ia-dentro-h").first().textContent() === "Exemplos", "os exemplos se chamam só Exemplos");
  confere(/11 módulos: 11 ensaios\./.test(txt), "o resumo conta 11 ensaios");
  confere(await page.locator("#app .tr-ex-r.ruim").count() === 6, "os 6 blocos Errado ficam vermelhos");
  confere(await page.locator("#app .tr-ex-r.bom").count() === 6, "os 6 blocos Certo ficam verdes");
  const atual = await page.locator("#app details.iam.atual").textContent();  // textContent: o CSS põe títulos em caixa alta
  if (process.env.DEBUG) console.log(atual);
  confere(atual.includes("Na apresentação:"), "o rótulo Na apresentação aparece no módulo");
  confere(atual.includes("Perguntas · entram nos cartões no dia seguinte à conclusão, uma por dia"), "o texto das perguntas diz no dia seguinte");
  confere(atual.includes("O ensaio · Os nove minutos de abertura"), "a prática se chama O ensaio");
  confere(atual.includes("Ao final, você tem:"), "o rótulo Ao final, você tem aparece");
  await foto("go-01-topo");
  await page.click('#app [data-act="tempo"][data-aba="go"][data-v="40"]');
  const p40 = await page.locator("#app .tempo-p").textContent();
  if (process.env.DEBUG) console.log(p40);
  confere(p40.includes("Próxima leitura · cerca de 30 min") && p40.includes("Go at Google"), "o tempo de 30 min aponta a leitura do Rob Pike");
  await foto("go-02-tempo40");

  console.log("2. Persistência de uma leitura marcada");
  await page.click('#app details.iam.atual [data-act="trlido"][data-key="go:pike-splash"]');
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#app details.iam");
  confere(await page.getAttribute('#app details.iam.atual [data-act="trlido"][data-key="go:pike-splash"]', "aria-pressed") === "true", "a leitura continua marcada depois de recarregar");
  const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("plano-paulo-v1") || "{}"));
  confere(!!(salvo.estudo && salvo.estudo.go && salvo.estudo.go.lidos && salvo.estudo.go.lidos["go:pike-splash"]), "o progresso fica em estudo.go.lidos");

  console.log("3. Cartões: Go no dia seguinte, Concorrência em uma semana");
  const ontem = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return iso(d); })();
  await abrir("cartoes", { estudo: { go: { mods: { "G-01": ontem } }, concorrencia: { mods: { "C-01": ontem } } } });
  const fGo = (await page.locator('#app [data-act="rvfiltro"][data-id="go"]').innerText()).trim();
  const fCc = (await page.locator('#app [data-act="rvfiltro"][data-id="concorrencia"]').innerText()).trim();
  confere(fGo === "Go (1)", "o filtro Go mostra 1 cartão vencido (" + fGo + ")");
  confere(fCc === "Concorrência", "a Concorrência não tem cartão vencido (" + fCc + ")");
  await page.click('#app [data-act="rvfiltro"][data-id="go"]');
  const cart = await page.locator("#app").innerText();
  confere(cart.includes("Em que tipo de serviço Go costuma ser a melhor escolha"), "o cartão vencido é a primeira pergunta do G-01");
  confere(/Go · G-01 · Por que Go, e o que o benchmark mediu/.test(cart), "a segunda pergunta do G-01 está em Próximos a vencer");
  await foto("go-03-cartoes");

  console.log("4. O G-11 sem perguntas e o painel de conclusão");
  const tudo = {}; for (let i = 1; i <= 10; i++) tudo["G-" + String(i).padStart(2, "0")] = ontem;
  await abrir("go", { estudo: { go: { mods: tudo } } });
  confere((await page.locator("#app details.iam.atual .iam-id").first().textContent()) === "G-11", "com G-01 a G-10 concluídos, o atual é o G-11");
  confere(!(await page.locator("#app details.iam.atual").innerText()).includes("Perguntas ·"), "o G-11 não tem bloco de perguntas");
  await page.click('#app [data-act="tempo"][data-aba="go"][data-v="120"]');
  confere((await page.locator("#app .tempo-p").textContent()).includes("Próximo passo do ensaio · 10 a 15 minutos"), "o tempo de ensaio mostra o próximo passo");
  await foto("go-04-g11");

  console.log("5. Todas as abas sem erro no console");
  erros.length = 0;
  await abrir("hoje");
  for (const t of ["hoje", "backend", "ia", "kafka", "concorrencia", "seguranca", "go", "ingles", "pitch", "cartoes", "compras", "peso", "plano"]) {
    await page.evaluate((h) => { location.hash = h; }, t);
    await page.waitForTimeout(150);
    const sel = await page.getAttribute("#tab-" + t, "aria-selected");
    if (sel !== "true") falhas.push("a aba " + t + " não ficou selecionada");
  }
  confere(erros.length === 0, "nenhum erro no console" + (erros.length ? ": " + erros.join(" | ") : ""));
  const larg = await page.evaluate(() => { location.hash = "go"; return document.documentElement.scrollWidth; });
  confere(larg <= 390, "a página não rola de lado a 390 px (" + larg + ")");

  await browser.close();
  srv.close();
  console.log(falhas.length ? "\n" + falhas.length + " falha(s)" : "\nOK");
  process.exit(falhas.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
