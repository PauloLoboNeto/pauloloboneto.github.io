// Lab de System Design: rotas no fragmento, renderização e eventos.
// O conteúdo dos cases vem do global CASES (data/cases.js); a camada de jogo vem de lab/casos/.
import { JOGAVEIS } from "../casos/index.js";
import * as M from "./motor.js";
import { criarProgresso, progressoDoCase, ganharSelo, selosDoCase, hoje } from "./progresso.js";
import { codificar, decodificar, lerCabecalho } from "./link.js";
import { Desafio } from "./desafio.js";

const CASES = globalThis.CASES;
const app = document.getElementById("app");
const store = criarProgresso();
let P = store.carregar();
const jogos = {};

const S = {
  rota: { tipo: "catalogo" },
  caso: null,
  dados: null,
  aba: "desenho",
  aberta: null,
  foco: null,
  modo: "campanha",
  cartaLivre: "",
  aviso: null,
  compartilhar: null,
  leitura: null,
  ctxLeitura: "",
  comparar: false,
  desafios: {},
  desafioAberto: null,
  marcar: null,
  anima: false,
  avisouArmazenamento: false
};

/* ---------- Utilidades ---------- */
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n) => (Number.isInteger(n) ? n.toLocaleString("pt-BR") : n.toLocaleString("pt-BR", { maximumFractionDigits: 2 }));

function ga(evento, extra) {
  try {
    if (typeof window.gtag === "function") window.gtag("event", evento, Object.assign({ case_id: S.caso ? S.caso.id : undefined }, extra || {}));
  } catch (e) {
    /* analytics nunca quebra o lab */
  }
}

function salvar() {
  store.salvar(P);
  if (!store.armazenamentoOk && !S.avisouArmazenamento) {
    S.avisouArmazenamento = true;
    avisar("Este navegador não deixa guardar dados: o progresso vale só enquanto a página estiver aberta.", "alerta");
  }
}

function avisar(t, tipo) {
  S.aviso = { t, tipo: tipo || "ok" };
}

function pc() {
  return progressoDoCase(P, S.caso.id, S.caso.versao);
}

function estrelasHtml(est) {
  const e = est || {};
  const um = (on, nome) => '<span class="' + (on ? "on" : "") + '" title="' + nome + (on ? ": conquistada" : "") + '">' + (on ? "★" : "☆") + "</span>";
  const n = ["desenho", "mudancas", "codigo"].filter((k) => e[k]).length;
  return '<span class="estrelas" role="img" aria-label="' + n + ' de 3 estrelas">' + um(e.desenho, "Desenho") + um(e.mudancas, "Mudanças e falhas") + um(e.codigo, "Código") + "</span>";
}

function xpTotal() {
  let xp = 0;
  Object.keys(P.cases).forEach((id) => {
    const caso = jogos[id];
    if (caso) xp += M.xpDoCase(caso, P.cases[id], selosDoCase(P, id));
  });
  return xp;
}

/* ---------- Rotas ---------- */
async function carregarJogo(id) {
  if (jogos[id]) return jogos[id];
  if (!JOGAVEIS[id]) return null;
  jogos[id] = (await JOGAVEIS[id]()).default;
  return jogos[id];
}

async function rotear() {
  const h = location.hash || "#/";
  S.aviso = S.aviso && S.aviso.manter ? S.aviso : null;
  S.compartilhar = null;
  if (h.startsWith("#/c/")) {
    const id = decodeURIComponent(h.slice(4));
    const caso = await carregarJogo(id);
    const dados = CASES.cases.find((c) => c.id === id);
    if (!caso || !dados) {
      S.aviso = { t: "Esse case ainda não está jogável. Os outros entram nas próximas versões do lab.", tipo: "alerta", manter: true };
      location.hash = "#/";
      return;
    }
    const mudou = !S.caso || S.caso.id !== id || S.rota.tipo !== "case";
    S.rota = { tipo: "case", id };
    S.caso = caso;
    S.dados = dados;
    if (mudou) {
      S.aberta = null;
      S.foco = null;
      S.desafioAberto = null;
      S.anima = true;
      S.aba = abaInicial(caso, pc());
      ga("lab_case_inicio");
    }
  } else if (h.startsWith("#/d/")) {
    const cab = lerCabecalho(h);
    const caso = cab && (await carregarJogo(cab.caseId));
    const leitura = caso && decodificar(caso, h);
    if (!leitura) {
      S.aviso = { t: "Esse link de desenho não abriu. Jogue o case do zero.", tipo: "alerta", manter: true };
      location.hash = "#/";
      return;
    }
    S.rota = { tipo: "leitura", id: caso.id };
    S.caso = caso;
    S.dados = CASES.cases.find((c) => c.id === caso.id);
    S.leitura = leitura;
    S.ctxLeitura = "";
    S.comparar = false;
    S.anima = true;
  } else {
    S.rota = { tipo: "catalogo" };
    await Promise.all(Object.keys(P.cases).map(carregarJogo));
  }
  if (S.aviso) delete S.aviso.manter;
  render();
  window.scrollTo(0, 0);
}

function abaInicial(caso, p) {
  if (!p.estrelas.desenho) return caso.estimativas.every((e) => p.estimativas[e.id] !== undefined) ? "desenho" : "briefing";
  if (!M.campanhaCompleta(caso, p)) return "cartas";
  return p.estrelas.mudancas ? "desenho" : "falhas";
}

/* ---------- Render ---------- */
function render() {
  const foco = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-k");
  let html;
  if (S.rota.tipo === "case") html = renderPartida();
  else if (S.rota.tipo === "leitura") html = renderLeitura();
  else html = renderCatalogo();
  app.innerHTML = html;
  S.anima = false;
  S.animaPainel = false;
  // Recoloca o desafio (elemento persistente) no lugar dele.
  const slot = app.querySelector("[data-slot-desafio]");
  if (slot && S.desafioAberto && S.desafios[S.desafioAberto]) {
    const d = S.desafios[S.desafioAberto];
    slot.replaceWith(d.el);
    d.reanexado();
  }
  if (foco) {
    const el = app.querySelector('[data-k="' + CSS.escape(foco) + '"]');
    if (el) el.focus({ preventScroll: true });
  }
  if (S.marcar) {
    const el = app.querySelector('[data-k="' + CSS.escape(S.marcar) + '"]');
    if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    S.marcar = null;
  }
}

function avisoHtml() {
  if (!S.aviso) return "";
  return '<div class="aviso aviso-' + S.aviso.tipo + '" role="status"><span>' + esc(S.aviso.t) + '</span><button type="button" class="fechar" data-act="fechar-aviso" aria-label="Fechar aviso">×</button></div>';
}

function renderCatalogo() {
  const nSelos = Object.keys(P.selos).length;
  const nEstrelas = Object.values(P.cases).reduce((n, c) => n + Object.keys(c.estrelas || {}).length, 0);
  let h = avisoHtml();
  h += '<header class="cab"><p class="cab-kicker">Lab · prática interativa</p><h1>Lab de System Design</h1>';
  h += '<p class="lede">Doze cases de arquitetura na AWS, jogados como decisões. Você escolhe as peças, os requisitos mudam no meio do caminho, as falhas chegam, e o código que importa é seu.</p>';
  h += '<div class="placar"><div><b>' + fmt(xpTotal()) + "</b><span>XP</span></div><div><b>" + nEstrelas + "</b><span>de " + CASES.cases.length * 3 + " estrelas</span></div><div><b>" + nSelos + "</b><span>" + (nSelos === 1 ? "selo" : "selos") + "</span></div></div></header>";
  CASES.grupos.forEach((g) => {
    const cs = CASES.cases.filter((c) => c.g === g.id);
    if (!cs.length) return;
    h += '<section class="grupo"><div class="grupo-cab"><h2>' + esc(g.t) + "</h2></div>";
    h += '<p class="grupo-q">' + esc(g.q) + '</p><div class="cases">';
    cs.forEach((c) => {
      const jogavel = !!JOGAVEIS[c.id];
      const est = P.cases[c.id] ? P.cases[c.id].estrelas : null;
      const meta = esc(c.nivel) + " · uns " + c.horas + " h de estudo no /plano";
      if (jogavel) {
        h += '<a class="case-card" href="#/c/' + c.id + '" data-k="case-' + c.id + '"><span class="case-n">' + String(c.n).padStart(2, "0") + '</span><span class="case-t">' + esc(c.t) + "</span>" + estrelasHtml(est) + '<span class="case-meta">' + esc(c.nivel) + " · jogável</span></a>";
      } else {
        h += '<div class="case-card breve"><span class="case-n">' + String(c.n).padStart(2, "0") + '</span><span class="case-t">' + esc(c.t) + '</span><span class="tag-breve">em breve</span><span class="case-meta">' + meta + ' · <a href="../plano/">ler no /plano</a></span></div>';
      }
    });
    h += "</div></section>";
  });
  h += '<p class="rodape">' + esc(CASES.metodo.aviso) + "</p>";
  return h;
}

function renderPartida() {
  const caso = S.caso, d = S.dados, p = pc();
  let h = '<div class="partida-cab"><div><a class="voltar" href="#/">← Lab</a><h1>Case ' + d.n + " · " + esc(d.t) + "</h1></div>";
  h += "<div>" + estrelasHtml(p.estrelas) + '<p class="xp">' + fmt(M.xpDoCase(caso, p, selosDoCase(P, caso.id))) + " XP</p></div></div>";
  h += avisoHtml();
  const abas = [
    ["briefing", "Briefing", ""],
    ["desenho", "Desenho", ""],
    ["cartas", "Cartas", p.estrelas.desenho ? (M.campanhaCompleta(caso, p) ? "feitas" : (p.campanha || 0) + "/" + caso.campanha.length) : "depois ★1"],
    ["falhas", "Falhas", M.campanhaCompleta(caso, p) ? "" : "depois"]
  ];
  h += '<div class="abas" role="tablist" aria-label="Etapas do case">';
  abas.forEach(([id, t, sub]) => {
    h += '<button type="button" role="tab" class="aba" id="aba-' + id + '" tabindex="' + (S.aba === id ? "0" : "-1") + '" aria-selected="' + (S.aba === id) + '" aria-controls="painel-aba" data-act="aba" data-id="' + id + '" data-k="aba-' + id + '">' + t + (sub ? "<small>" + sub + "</small>" : "") + "</button>";
  });
  h += '</div><div id="painel-aba" role="tabpanel" aria-labelledby="aba-' + S.aba + '">';
  if (S.aba === "briefing") h += renderBriefing();
  else if (S.aba === "cartas") h += renderCartas();
  else if (S.aba === "falhas") h += renderFalhas();
  else h += renderDesenho();
  return h + "</div>";
}

/* ---------- Briefing e estimativas ---------- */
function renderBriefing() {
  const d = S.dados, caso = S.caso, p = pc();
  let h = '<section class="secao"><p class="rotulo">O problema</p><p class="pergunta">' + esc(d.q) + "</p><p>" + esc(d.cenario) + "</p></section>";
  h += '<section class="secao"><p class="rotulo">Precisa fazer</p><ul>' + d.req.map((r) => "<li>" + esc(r) + "</li>").join("") + "</ul></section>";
  h += '<section class="secao"><p class="rotulo">E precisa aguentar</p><ul>' + d.nreq.map((r) => "<li>" + esc(r) + "</li>").join("") + "</ul></section>";
  h += '<section class="secao"><p class="rotulo">Antes de desenhar: estime</p>';
  caso.estimativas.forEach((e) => {
    const resp = p.estimativas[e.id];
    h += '<div class="estimativa"><h3>' + esc(e.p) + "</h3><ul>" + e.premissas.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
    if (resp === undefined) {
      const erro = S.erroEstimativa && S.erroEstimativa.id === e.id ? S.erroEstimativa.msg : "";
      h += '<form class="campo" data-form="estimativa" data-id="' + e.id + '" novalidate><label class="sr-only" for="est-' + e.id + '">' + esc(e.p) + "</label>";
      h += '<input id="est-' + e.id + '" name="valor" inputmode="decimal" autocomplete="off" placeholder="sua estimativa" data-k="est-in-' + e.id + '"' + (erro ? ' aria-invalid="true" aria-describedby="err-' + e.id + '"' : "") + ' /><span class="un">' + esc(e.un) + "</span>";
      h += '<button class="btn" type="submit" data-k="est-ok-' + e.id + '">Conferir</button></form>';
      if (erro) h += '<p class="erro-campo" id="err-' + e.id + '">' + esc(erro) + "</p>";
    } else {
      const boa = M.estimativaBoa(e, resp);
      h += '<p class="resposta"><b>' + (boa ? "Na mosca: " : "Longe: ") + "</b>você disse " + fmt(resp) + " " + esc(e.un) + "; a conta do case dá " + fmt(e.ref) + " " + esc(e.un) + (boa ? ". Dentro de um fator 2, vale +" + M.XP.estimativa + " XP." : ". O bom é ficar dentro de um fator 2.") + "</p>";
      h += '<ol class="conta">' + e.conta.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol>";
    }
    h += "</div>";
  });
  const todas = caso.estimativas.every((e) => p.estimativas[e.id] !== undefined);
  if (todas) {
    h += '<p class="rotulo" style="margin-top:1.5rem">Os números do case</p><table class="numeros"><tbody>';
    d.numeros.forEach((n) => (h += "<tr><th>" + esc(n[0]) + "</th><td>" + esc(n[1]) + "</td><td>" + esc(n[2]) + "</td></tr>"));
    h += '</tbody></table><div class="acoes"><button type="button" class="btn primario" data-act="aba" data-id="desenho" data-k="ir-desenho">Ir para o desenho</button></div>';
  }
  return h + "</section>";
}

/* ---------- Quadro ---------- */
function ctxAtual() {
  if (S.aba !== "cartas") return null;
  const p = pc();
  if (S.modo === "campanha") {
    const c = M.cartaAtual(S.caso, p);
    return c ? c.id : null;
  }
  return S.cartaLivre || null;
}

function reguaHtml(eixos, titulo) {
  let h = titulo ? '<p class="regua-titulo">' + esc(titulo) + "</p>" : "";
  h += '<div class="regua">';
  M.EIXOS.forEach(([k, nome]) => {
    const v = eixos[k] || 0;
    const w = Math.min(Math.abs(v) / 2, 1) * 50;
    const txt = (v > 0 ? "+" : v < 0 ? "−" : "") + (Number.isInteger(v) ? Math.abs(v) : Math.abs(v).toFixed(1).replace(".", ","));
    h += "<span>" + nome + '</span><span class="trilho" role="img" aria-label="' + nome + " " + txt + '"><span class="barra ' + (v >= 0 ? "pos" : "neg") + '" style="width:' + w.toFixed(1) + '%"></span></span><span class="val">' + txt + "</span>";
  });
  return h + "</div>";
}

function nivelHtml(n) {
  if (!n) return "";
  const ic = { atende: "✓ ", ressalva: "! ", nao: "✗ " }[n];
  return '<span class="nivel n-' + n + '">' + ic + M.NIVEL_TXT[n] + "</span>";
}

function quadroHtml({ ctx, desenho, editavel, comparar }) {
  const caso = S.caso, aval = M.avaliar(caso, desenho, ctx), p = S.rota.tipo === "case" ? pc() : null;
  let h = '<div class="quadro' + (S.anima ? " entra" : "") + '">';
  caso.camadas.forEach((cam) => {
    h += '<section class="camada" aria-label="Camada ' + esc(cam.t) + '"><h3 class="camada-t">' + esc(cam.t) + '</h3><div class="itens">';
    caso.pecas.filter((x) => x.camada === cam.id).forEach((pe) => {
      h += '<div class="peca"><div><span class="peca-t">' + esc(pe.t) + '</span><span class="peca-sub">' + esc(pe.sub) + "</span></div>";
      if (pe.desafio && editavel) {
        const aberto = S.desafioAberto === pe.desafio;
        const feito = p && p.estrelas.codigo;
        h += '<button type="button" class="btn btn-codigo" data-act="desafio" data-id="' + pe.desafio + '" aria-expanded="' + aberto + '" data-k="desafio-' + pe.desafio + '">' + (feito ? '<span class="ok">✓</span> ' : "") + "&lt;/&gt; " + (aberto ? "Fechar código" : "Escrever código") + "</button>";
      }
      h += "</div>";
      if (pe.desafio && editavel && S.desafioAberto === pe.desafio) h += "<div data-slot-desafio></div>";
    });
    caso.lacunas.filter((l) => l.camada === cam.id).forEach((l) => {
      const a = aval.lacunas[l.id];
      const aberta = editavel && S.aberta === l.id;
      h += '<div class="lacuna-wrap" data-estado="' + (a ? a.nivel : "vazia") + '">';
      const conteudo = '<span class="lacuna-rot">' + esc(l.rotulo) + '</span><span class="lacuna-esc' + (a ? "" : " vazia") + '">' + (a ? esc(a.opcao.t) : "Toque para escolher") + "</span>" + nivelHtml(a && a.nivel);
      if (editavel) h += '<button type="button" class="lacuna" data-act="abrir" data-id="' + l.id + '" aria-expanded="' + aberta + '" aria-controls="painel-' + l.id + '" data-k="lac-' + l.id + '">' + conteudo + "</button>";
      else h += '<div class="lacuna" style="cursor:default">' + conteudo + "</div>";
      if (comparar) {
        const r = M.referencia(l);
        h += '<p class="ref-linha" style="margin-left:0.85rem">Referência: <b>' + esc(r.t) + "</b>" + (a && a.opcao.id === r.id ? " (igual)" : "") + "</p>";
      }
      if (aberta) h += painelHtml(l, ctx, a);
      h += "</div>";
    });
    h += "</div></section>";
  });
  return h + "</div>";
}

function painelHtml(l, ctx, a) {
  const dec = S.dados.decisoes[l.decisao];
  const atual = a ? a.opcao.id : null;
  const foco = S.foco || atual;
  let h = '<div class="painel' + (S.animaPainel ? " abrindo" : "") + '" id="painel-' + l.id + '"><p class="painel-q">' + esc(dec.q) + "</p>";
  h += '<div class="opcoes" role="radiogroup" aria-label="' + esc(l.rotulo) + '">';
  l.opcoes.forEach((o) => {
    h += '<button type="button" role="radio" class="opcao" aria-checked="' + (foco === o.id) + '" data-act="foco" data-id="' + l.id + '" data-op="' + o.id + '" data-k="op-' + l.id + "-" + o.id + '"><span class="opcao-t">' + esc(o.t) + '</span><span class="opcao-d">' + esc(o.d) + "</span>" + (atual === o.id ? '<span class="tag">sua escolha</span>' : "") + "</button>";
  });
  h += "</div>";
  const fo = M.opcaoDe(l, foco);
  if (fo) h += reguaHtml(fo.eixos, "Efeito desta opção na régua");
  if (fo && foco !== atual) {
    h += '<div class="acoes"><button type="button" class="btn primario" data-act="confirmar" data-k="confirmar-' + l.id + '">' + (atual ? "Trocar para esta opção" : "Confirmar escolha") + "</button></div>";
  } else if (a) {
    const ref = M.referencia(l);
    h += '<div class="veredito n-' + a.nivel + '"><b>' + M.NIVEL_TXT[a.nivel] + (ctx ? " com a carta" : "") + "</b>" + esc(a.motivo) + "</div>";
    h += '<p class="ref-linha">Referência do case' + (ctx ? " sem a carta" : "") + ": <b>" + esc(ref.t) + "</b></p>";
    h += '<div class="explica"><details open><summary>Por que a referência</summary><p>' + esc(dec.por) + "</p></details>";
    h += "<details><summary>O que as alternativas oferecem</summary><p>" + esc(dec.contra) + "</p></details>";
    h += "<details><summary>Quando a resposta muda</summary><p>" + esc(dec.muda) + "</p></details></div>";
    h += '<div class="acoes"><button type="button" class="btn" data-act="fechar-painel" data-k="fechar-' + l.id + '">Fechar</button></div>';
  }
  return h + "</div>";
}

/* ---------- Desenho ---------- */
function renderDesenho() {
  const caso = S.caso, p = pc(), desenho = M.desenhoDe(p, null), aval = M.avaliar(caso, desenho, null);
  const feridos = new Set(M.requisitosFeridos(caso, aval).map((f) => f.req && f.req.id));
  let h = '<p class="status-linha">Toque em cada lacuna, escolha uma opção e confirme. O veredito e a explicação aparecem depois de confirmar.</p>';
  h += '<div class="reqs" aria-label="Requisitos que o desenho precisa atender">' + caso.requisitos.map((r) => '<span class="req' + (feridos.has(r.id) ? " ferido" : "") + '">' + esc(r.t) + "</span>").join("") + "</div>";
  h += quadroHtml({ ctx: null, desenho, editavel: true });
  h += avaliacaoHtml(aval);
  const perf = M.perfil(caso, desenho);
  if (perf.n) h += '<div class="cartao"><h3>Perfil do seu desenho</h3><p style="font-size:13px;color:var(--text3);margin:0">Média dos efeitos das opções escolhidas, de −2 a +2. Informa; quem decide a estrela são os vereditos.</p>' + reguaHtml(perf.media) + "</div>";
  if (p.estrelas.desenho) h += compartilharHtml();
  return h;
}

function avaliacaoHtml(aval) {
  const caso = S.caso, p = pc();
  if (!aval.completo) {
    const faltam = aval.vazias.map((id) => M.lacunaDe(caso, id).rotulo);
    return '<div class="cartao" aria-live="polite"><h3>Faltam ' + faltam.length + " de " + caso.lacunas.length + ' lacunas</h3><p style="font-size:13.5px">' + esc(faltam.join(", ")) + "</p></div>";
  }
  if (aval.nao.length) {
    const f = M.requisitosFeridos(caso, aval);
    return '<div class="cartao ruim" aria-live="polite"><h3>O desenho ainda não atende</h3><ul>' +
      f.map((x) => "<li><b>" + esc(x.req ? x.req.t : "Escolha que não serve") + "</b>: " + esc(x.lacunas.map((id) => M.lacunaDe(caso, id).rotulo).join(", ")) + "</li>").join("") +
      "</ul></div>";
  }
  let h = '<div class="cartao ok" aria-live="polite"><h3>★ O desenho atende a todos os requisitos</h3>';
  h += "<p>" + (aval.ressalva.length ? aval.ressalva.length + " escolha(s) com ressalva: funcionam, mas leia o porquê de cada uma. " : "") + "Agora os requisitos vão mudar.</p>";
  h += '<div class="acoes"><button type="button" class="btn primario" data-act="aba" data-id="cartas" data-k="ir-cartas">' + (M.campanhaCompleta(caso, p) ? "Ver as cartas" : "Puxar a primeira carta") + "</button></div></div>";
  return h;
}

function compartilharHtml() {
  let h = '<div class="cartao"><h3>Compartilhar o desenho</h3><p style="font-size:13.5px">O link leva as suas escolhas (e as variações das cartas). Quem abre vê o desenho e pode comparar com a referência.</p>';
  h += '<div class="acoes"><button type="button" class="btn" data-act="compartilhar" data-k="compartilhar">Compartilhar</button></div>';
  if (S.compartilhar) h += '<label class="sr-only" for="link-desenho">Link do desenho</label><input id="link-desenho" class="link-campo" readonly value="' + esc(S.compartilhar) + '" data-k="link-desenho" />';
  return h + "</div>";
}

/* ---------- Cartas ---------- */
function renderCartas() {
  const caso = S.caso, p = pc();
  if (!p.estrelas.desenho) return '<div class="cartao"><h3>As cartas vêm depois do desenho</h3><p>Ganhe a estrela de desenho: preencha as lacunas até o desenho atender a todos os requisitos.</p><div class="acoes"><button type="button" class="btn primario" data-act="aba" data-id="desenho" data-k="ir-desenho">Ir para o desenho</button></div></div>';
  let h = '<div class="segmento" role="group" aria-label="Modo das cartas"><button type="button" aria-pressed="' + (S.modo === "campanha") + '" data-act="modo" data-id="campanha" data-k="modo-campanha">Campanha</button><button type="button" aria-pressed="' + (S.modo === "livre") + '" data-act="modo" data-id="livre" data-k="modo-livre">Modo livre</button></div>';
  if (S.modo === "livre") return h + renderLivre();
  const carta = M.cartaAtual(caso, p);
  if (!carta) {
    h += '<div class="cartao ok"><h3>Campanha completa</h3><p>As ' + caso.campanha.length + " cartas foram resolvidas. No modo livre, você compara o desenho com e sem cada requisito, incluindo " + (caso.cartas.length - caso.campanha.length) + " cartas extras.</p>";
    h += '<div class="acoes"><button type="button" class="btn primario" data-act="aba" data-id="falhas" data-k="ir-falhas">Rodar as falhas</button><button type="button" class="btn" data-act="modo" data-id="livre" data-k="ir-livre">Modo livre</button></div></div>';
    return h;
  }
  const k = (p.campanha || 0) + 1;
  h += cartaHtml(carta, "Carta " + k + " de " + caso.campanha.length);
  h += statusCartaHtml(carta.id);
  h += quadroHtml({ ctx: carta.id, desenho: M.desenhoDe(p, carta.id), editavel: true });
  if (M.podeAvancarCarta(caso, p, carta.id)) {
    h += '<div class="acoes"><button type="button" class="btn primario" data-act="avancar" data-k="avancar">' + (k === caso.campanha.length ? "Concluir a campanha" : "Próxima carta") + "</button></div>";
  }
  return h;
}

function cartaHtml(carta, rotulo) {
  const dec = S.dados.decisoes[carta.de];
  return '<div class="carta" role="note"><p class="rotulo">' + esc(rotulo) + '</p><p class="carta-t">' + esc(carta.t) + '</p><p class="carta-de">Vem do "quando muda" de: ' + esc(dec.q) + "</p></div>";
}

function statusCartaHtml(cid) {
  const caso = S.caso, p = pc();
  const aval = M.avaliar(caso, M.desenhoDe(p, cid), cid);
  const n = M.mudadas(caso, p, cid);
  let t = "Você mudou <b>" + n + " de " + caso.lacunas.length + "</b> lacunas em relação ao desenho base. ";
  if (aval.nao.length) t += "<b>" + aval.nao.length + (aval.nao.length === 1 ? " lacuna não atende" : " lacunas não atendem") + "</b> com esse requisito: " + esc(aval.nao.map((id) => M.lacunaDe(caso, id).rotulo).join(", ")) + ".";
  else t += "Com esse requisito, o desenho atende.";
  return '<p class="status-linha" aria-live="polite">' + t + "</p>";
}

function renderLivre() {
  const caso = S.caso, p = pc(), ctx = S.cartaLivre || null;
  let h = '<p class="status-linha">Escolha um requisito para ver o desenho daquela variação. O que você muda aqui vale só para a variação; o desenho base fica igual.</p>';
  h += '<div class="contextos" role="radiogroup" aria-label="Requisito em vigor">';
  h += '<button type="button" role="radio" class="contexto" aria-checked="' + !ctx + '" data-act="ctx" data-id="" data-k="ctx-base">Sem carta: o desenho base</button>';
  caso.cartas.forEach((c) => {
    h += '<button type="button" role="radio" class="contexto" aria-checked="' + (ctx === c.id) + '" data-act="ctx" data-id="' + c.id + '" data-k="ctx-' + c.id + '">' + esc(c.t) + (caso.campanha.includes(c.id) ? "" : " <small>(extra)</small>") + "</button>";
  });
  h += "</div>";
  if (ctx) h += statusCartaHtml(ctx);
  h += quadroHtml({ ctx, desenho: M.desenhoDe(p, ctx), editavel: true });
  return h;
}

/* ---------- Falhas ---------- */
function renderFalhas() {
  const caso = S.caso, p = pc();
  if (!M.campanhaCompleta(caso, p)) return '<div class="cartao"><h3>As falhas vêm depois das cartas</h3><p>Resolva as ' + caso.campanha.length + ' cartas da campanha para liberar a rodada de falhas.</p><div class="acoes"><button type="button" class="btn primario" data-act="aba" data-id="' + (p.estrelas.desenho ? "cartas" : "desenho") + '" data-k="ir-cartas">' + (p.estrelas.desenho ? "Ir para as cartas" : "Ir para o desenho") + "</button></div></div>";
  const res = M.avaliarFalhas(caso, M.desenhoDe(p, null));
  const cai = res.filter((x) => x.r === "cai").length, perda = res.filter((x) => x.r === "perda").length;
  let h = '<p class="status-linha">Os incidentes do case contra o seu desenho base, um por um.</p><div class="cartao">';
  res.forEach((x) => {
    h += '<div class="falha"><h3>' + esc(S.dados.falhas[x.falha.de][0]) + '</h3><span class="r r-' + x.r + '">' + M.FALHA_TXT[x.r] + "</span><p>" + esc(x.m) + "</p></div>";
  });
  h += "</div>";
  if (cai) {
    h += '<div class="cartao ruim" aria-live="polite"><h3>' + cai + (cai === 1 ? " falha derruba" : " falhas derrubam") + " o sistema</h3><p>Volte ao desenho e troque o que deixa o sistema cair. A estrela de mudanças pede nenhuma queda total.</p><div class=\"acoes\"><button type=\"button\" class=\"btn primario\" data-act=\"aba\" data-id=\"desenho\" data-k=\"ir-desenho\">Voltar ao desenho</button></div></div>";
  } else {
    h += '<div class="cartao ok" aria-live="polite"><h3>★ Nenhuma queda total</h3><p>' + (perda ? perda + " incidente(s) com perda: o desenho segura o essencial. " : "Aguentou tudo sem perda. ") + "O case está concluído; o desafio de código vale a terceira estrela.</p></div>";
  }
  h += selosHtml();
  return h;
}

function selosHtml() {
  const caso = S.caso;
  let h = '<div class="cartao"><h3>Selos deste case</h3><div class="selos">';
  caso.selos.forEach((s) => {
    const tem = P.selos[caso.id + ":" + s.id];
    h += '<span class="selo' + (tem ? "" : " falta") + '" title="' + esc(s.d) + '">' + (tem ? "◆ " : "◇ ") + esc(s.t) + "</span>";
  });
  return h + '</div><p style="font-size:12.5px;color:var(--text3);margin-top:0.6rem">' + caso.selos.map((s) => esc(s.t) + ": " + esc(s.d)).join(" ") + "</p></div>";
}

/* ---------- Desenho compartilhado ---------- */
function renderLeitura() {
  const caso = S.caso, d = S.dados, L = S.leitura;
  const ctx = S.ctxLeitura || null;
  const desenho = Object.assign({}, L.base, ctx ? L.variacoes[ctx] : {});
  let h = avisoHtml();
  h += '<div class="partida-cab"><div><a class="voltar" href="#/">← Lab</a><p class="cab-kicker" style="margin:0.4rem 0 0">Desenho compartilhado</p><h1>Case ' + d.n + " · " + esc(d.t) + "</h1></div></div>";
  if (L.avisos.length) h += '<div class="aviso aviso-alerta"><span>' + L.avisos.length + (L.avisos.length === 1 ? " lacuna ficou" : " lacunas ficaram") + " em aberto porque o conteúdo do case mudou desde que o link foi criado.</span></div>";
  const cartas = Object.keys(L.variacoes);
  if (cartas.length) {
    h += '<div class="contextos" role="radiogroup" aria-label="Variação"><button type="button" role="radio" class="contexto" aria-checked="' + !ctx + '" data-act="ctx-leitura" data-id="" data-k="lctx-base">Desenho base</button>';
    cartas.forEach((cid) => {
      const c = M.cartaDe(caso, cid);
      h += '<button type="button" role="radio" class="contexto" aria-checked="' + (ctx === cid) + '" data-act="ctx-leitura" data-id="' + cid + '" data-k="lctx-' + cid + '">' + esc(c.t) + "</button>";
    });
    h += "</div>";
  }
  h += quadroHtml({ ctx, desenho, editavel: false, comparar: S.comparar });
  const aval = M.avaliar(caso, desenho, ctx);
  h += '<p class="status-linha">' + (aval.atende ? "Esse desenho atende aos requisitos" + (ctx ? " com a carta." : ".") : aval.completo ? "Esse desenho tem " + aval.nao.length + " lacuna(s) que não atendem." : "Esse desenho tem lacunas em aberto.") + "</p>";
  h += '<div class="acoes"><button type="button" class="btn" data-act="comparar" aria-pressed="' + S.comparar + '" data-k="comparar">' + (S.comparar ? "Esconder a referência" : "Comparar com a referência") + '</button><a class="btn primario" href="#/c/' + caso.id + '" data-k="jogar">Jogar este case</a></div>';
  return h;
}

/* ---------- Ações ---------- */
function irAba(id) {
  S.aba = id;
  S.aberta = null;
  S.foco = null;
  S.compartilhar = null;
  if (id === "falhas") checarFalhas();
  render();
  const tab = app.querySelector("#aba-" + id);
  if (tab) tab.scrollIntoView({ block: "nearest" });
}

function checarFalhas() {
  const caso = S.caso, p = pc();
  if (!M.campanhaCompleta(caso, p)) return;
  p.falhasVistas = true;
  M.selosDoEvento(caso, p, "falhas").forEach((s) => ganharSelo(P, caso.id, s));
  if (!p.estrelas.mudancas && M.podeEstrelaMudancas(caso, p)) {
    p.estrelas.mudancas = hoje();
    if (!p.concluidoEm) p.concluidoEm = hoje();
    avisar('★★ Case concluído. No /plano deste navegador, o case aparece como "Desenhei sozinho".');
    ga("lab_estrela", { estrela: 2 });
  }
  salvar();
}

function confirmar() {
  const caso = S.caso, p = pc(), ctx = ctxAtual();
  const l = M.lacunaDe(caso, S.aberta);
  const op = M.opcaoDe(l, S.foco);
  if (!l || !op) return;
  const antes = M.desenhoDe(p, ctx)[l.id];
  if (!ctx) {
    if (antes && antes !== op.id) p.trocas = (p.trocas || 0) + 1;
    if (!p.primeira[l.id]) p.primeira[l.id] = M.veredito(op, null).nivel;
  }
  M.escolher(p, ctx, l.id, op.id);
  S.foco = null;
  S.aviso = null;
  if (!ctx && !p.estrelas.desenho && M.podeEstrelaDesenho(caso, p)) {
    p.estrelas.desenho = hoje();
    M.selosDoEvento(caso, p, "estrela-desenho").forEach((s) => ganharSelo(P, caso.id, s));
    avisar("★ Estrela de desenho. As cartas de requisito estão liberadas.");
    ga("lab_estrela", { estrela: 1 });
  }
  salvar();
  render();
}

function avancar() {
  const caso = S.caso, p = pc(), carta = M.cartaAtual(caso, p);
  if (!carta || !M.podeAvancarCarta(caso, p, carta.id)) return;
  p.campanha = (p.campanha || 0) + 1;
  S.aberta = null;
  S.foco = null;
  ga("lab_carta", { carta: carta.id });
  if (M.campanhaCompleta(caso, p)) {
    M.selosDoEvento(caso, p, "campanha").forEach((s) => ganharSelo(P, caso.id, s));
    avisar("Campanha completa. Agora, as falhas.");
  } else {
    avisar("Carta resolvida. Próxima carta.");
  }
  salvar();
  render();
  S.marcar = "aba-cartas";
}

function abrirDesafio(id) {
  if (S.desafioAberto === id) {
    S.desafioAberto = null;
    render();
    return;
  }
  const caso = S.caso, p = pc();
  const desafio = caso.desafios.find((d) => d.id === id);
  if (!S.desafios[id]) {
    S.desafios[id] = new Desafio({
      desafio,
      codigo: p.codigo[id] || desafio.inicial,
      aoSalvar: (txt) => {
        pc().codigo[id] = txt;
        salvar();
      },
      aoResultado: (r) => {
        const q = pc();
        if (r.tipo === "resultado") q.execucoes = (q.execucoes || 0) + 1;
        if (r.tipo === "resultado" && r.ok && !q.estrelas.codigo) {
          q.estrelas.codigo = hoje();
          M.selosDoEvento(caso, q, "codigo").forEach((s) => ganharSelo(P, caso.id, s));
          avisar("★ Estrela de código: todos os testes passaram.");
          ga("lab_desafio_ok", { desafio: id });
          ga("lab_estrela", { estrela: 3 });
        }
        salvar();
        render();
      }
    });
  }
  S.desafioAberto = id;
  S.aberta = null;
  render();
}

async function compartilhar() {
  const caso = S.caso, p = pc();
  const url = location.origin + location.pathname + codificar(caso, { base: p.base, variacoes: p.variacoes });
  S.compartilhar = url;
  ga("lab_compartilhar");
  let feito = false;
  if (navigator.share) {
    try {
      await navigator.share({ title: "Meu desenho: " + S.dados.t, text: "Meu desenho do case " + S.dados.t + " no Lab de System Design", url });
      feito = true;
    } catch (e) {
      /* a pessoa cancelou: mostra o link para copiar */
    }
  }
  if (!feito && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(url);
      avisar("Link copiado.");
    } catch (e) {
      avisar("Copie o link abaixo.", "alerta");
    }
  }
  render();
}

app.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el || !app.contains(el)) return;
  const act = el.dataset.act, id = el.dataset.id;
  if (act === "aba") return irAba(id);
  if (act === "abrir") {
    S.aberta = S.aberta === id ? null : id;
    S.animaPainel = !!S.aberta;
    S.foco = null;
    S.desafioAberto = S.aberta ? null : S.desafioAberto;
    return render();
  }
  if (act === "foco") {
    S.aberta = id;
    S.foco = el.dataset.op;
    return render();
  }
  if (act === "confirmar") return confirmar();
  if (act === "fechar-painel") {
    S.aberta = null;
    S.foco = null;
    render();
    const b = app.querySelector('[data-k="lac-' + id + '"]');
    if (b) b.focus();
    return;
  }
  if (act === "modo") {
    S.modo = id;
    S.aberta = null;
    S.foco = null;
    return render();
  }
  if (act === "ctx") {
    S.cartaLivre = id;
    S.aberta = null;
    S.foco = null;
    return render();
  }
  if (act === "avancar") return avancar();
  if (act === "desafio") return abrirDesafio(id);
  if (act === "compartilhar") return compartilhar();
  if (act === "fechar-aviso") {
    S.aviso = null;
    return render();
  }
  if (act === "ctx-leitura") {
    S.ctxLeitura = id;
    return render();
  }
  if (act === "comparar") {
    S.comparar = !S.comparar;
    return render();
  }
});

app.addEventListener("submit", (e) => {
  const f = e.target.closest("[data-form=estimativa]");
  if (!f) return;
  e.preventDefault();
  const caso = S.caso, p = pc(), id = f.dataset.id;
  const v = M.lerNumero(f.elements.valor.value);
  if (!isFinite(v) || v <= 0) {
    S.erroEstimativa = { id, msg: f.elements.valor.value.trim() ? "Não entendi esse número. Use algo como 40000, 40 mil ou 3,5." : "Digite uma estimativa antes de conferir." };
    render();
    const inp = app.querySelector("#est-" + id);
    if (inp) inp.focus();
    return;
  }
  S.erroEstimativa = null;
  p.estimativas[id] = v;
  M.selosDoEvento(caso, p, "estimativas").forEach((s) => ganharSelo(P, caso.id, s));
  salvar();
  render();
});

app.addEventListener("input", (e) => {
  if (S.erroEstimativa && e.target.id === "est-" + S.erroEstimativa.id) {
    S.erroEstimativa = null;
    const err = app.querySelector("#err-" + e.target.closest("form").dataset.id);
    if (err) err.remove();
    e.target.removeAttribute("aria-invalid");
  }
});

app.addEventListener("keydown", (e) => {
  // Setas entre as abas (padrão de tabs do ARIA).
  if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && e.target.getAttribute && e.target.getAttribute("role") === "tab") {
    const abas = [...app.querySelectorAll('[role="tab"]')];
    const i = abas.indexOf(e.target);
    const prox = abas[(i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length];
    e.preventDefault();
    irAba(prox.dataset.id);
    const novo = app.querySelector("#aba-" + prox.dataset.id);
    if (novo) novo.focus();
    return;
  }
  if (e.key === "Escape" && S.aberta) {
    const id = S.aberta;
    S.aberta = null;
    S.foco = null;
    render();
    const b = app.querySelector('[data-k="lac-' + id + '"]');
    if (b) b.focus();
  }
});

window.addEventListener("hashchange", rotear);
window.addEventListener("storage", (e) => {
  if (e.key === "lab-v1") {
    P = store.carregar();
    render();
  }
});

if (!CASES || !CASES.cases) {
  app.innerHTML = '<p class="aviso aviso-erro"><span>O conteúdo dos cases não carregou. Recarregue a página.</span></p>';
} else {
  rotear();
}
