// Núcleo do lab, sem DOM: vereditos, desenho por contexto, estrelas, falhas, régua, XP e selos.
// Roda no navegador e no Node (lab/tests/motor.test.js).

export const EIXOS = [
  ["lat", "Latência p99"],
  ["cons", "Consistência"],
  ["disp", "Disponibilidade"],
  ["custo", "Custo"],
  ["oper", "Operação"],
  ["dep", "Dependência"]
];

export const NIVEL_TXT = { atende: "Atende", ressalva: "Atende com ressalva", nao: "Não atende" };
export const FALHA_TXT = { aguenta: "Aguenta", perda: "Aguenta com perda", cai: "Cai" };

export function lacunaDe(caso, id) {
  return caso.lacunas.find((l) => l.id === id) || null;
}

export function opcaoDe(lacuna, id) {
  return (lacuna && lacuna.opcoes.find((o) => o.id === id)) || null;
}

export function cartaDe(caso, id) {
  return caso.cartas.find((c) => c.id === id) || null;
}

export function referencia(lacuna) {
  return lacuna.opcoes.find((o) => o.ref) || null;
}

// Veredito de uma opção num contexto: a chave da carta, se existir; senão, o base.
export function veredito(opcao, ctx) {
  const v = (ctx && opcao.v[ctx]) || opcao.v.base;
  return { nivel: v[0], motivo: v[1], req: v[2] || null };
}

// Desenho (lacuna → opção) de um contexto: o base, com as mudanças da variação por cima.
export function desenhoDe(pc, ctx) {
  const base = Object.assign({}, (pc && pc.base) || {});
  if (!ctx) return base;
  const varia = (pc && pc.variacoes && pc.variacoes[ctx]) || {};
  return Object.assign(base, varia);
}

// Grava uma escolha no base ou numa variação; na variação, guarda só o que difere do base.
export function escolher(pc, ctx, lacunaId, opcaoId) {
  if (!ctx) {
    pc.base = pc.base || {};
    pc.base[lacunaId] = opcaoId;
    return;
  }
  pc.variacoes = pc.variacoes || {};
  const v = (pc.variacoes[ctx] = pc.variacoes[ctx] || {});
  if (pc.base && pc.base[lacunaId] === opcaoId) delete v[lacunaId];
  else v[lacunaId] = opcaoId;
}

export function avaliar(caso, desenho, ctx) {
  const out = { lacunas: {}, vazias: [], nao: [], ressalva: [], completo: true, atende: false };
  caso.lacunas.forEach((l) => {
    const o = opcaoDe(l, desenho[l.id]);
    if (!o) {
      out.lacunas[l.id] = null;
      out.vazias.push(l.id);
      out.completo = false;
      return;
    }
    const v = veredito(o, ctx);
    out.lacunas[l.id] = Object.assign({ opcao: o }, v);
    if (v.nivel === "nao") out.nao.push(l.id);
    else if (v.nivel === "ressalva") out.ressalva.push(l.id);
  });
  out.atende = out.completo && out.nao.length === 0;
  return out;
}

// Requisitos que o desenho fere, com as lacunas responsáveis.
export function requisitosFeridos(caso, avaliacao) {
  const mapa = new Map();
  avaliacao.nao.forEach((id) => {
    const r = avaliacao.lacunas[id].req;
    const req = (r && caso.requisitos.find((x) => x.id === r)) || null;
    const chave = req ? req.id : "_";
    if (!mapa.has(chave)) mapa.set(chave, { req, lacunas: [] });
    mapa.get(chave).lacunas.push(id);
  });
  return [...mapa.values()];
}

// Média dos eixos das opções escolhidas, de -2 a +2.
export function perfil(caso, desenho) {
  const soma = {};
  let n = 0;
  EIXOS.forEach(([k]) => (soma[k] = 0));
  caso.lacunas.forEach((l) => {
    const o = opcaoDe(l, desenho[l.id]);
    if (!o) return;
    n++;
    EIXOS.forEach(([k]) => (soma[k] += o.eixos[k]));
  });
  const media = {};
  EIXOS.forEach(([k]) => (media[k] = n ? soma[k] / n : 0));
  return { media, n };
}

export function mudadas(caso, pc, ctx) {
  const v = (pc.variacoes && pc.variacoes[ctx]) || {};
  return caso.lacunas.filter((l) => v[l.id] !== undefined && v[l.id] !== (pc.base || {})[l.id]).length;
}

function casa(regra, desenho) {
  return Object.keys(regra.se).every((lacuna) => regra.se[lacuna].indexOf(desenho[lacuna]) >= 0);
}

export function avaliarFalhas(caso, desenho) {
  return caso.falhas.map((f) => {
    const regra = f.regras.find((r) => casa(r, desenho)) || f.padrao;
    return { falha: f, r: regra.r, m: regra.m };
  });
}

export function estimativaBoa(est, valor) {
  const x = Number(valor);
  return isFinite(x) && x >= est.ref / 2 && x <= est.ref * 2;
}

export function campanhaCompleta(caso, pc) {
  return (pc.campanha || 0) >= caso.campanha.length;
}

// Carta atual da campanha (ou null quando completa).
export function cartaAtual(caso, pc) {
  return campanhaCompleta(caso, pc) ? null : cartaDe(caso, caso.campanha[pc.campanha || 0]);
}

export function podeEstrelaDesenho(caso, pc) {
  return avaliar(caso, desenhoDe(pc, null), null).atende;
}

export function podeAvancarCarta(caso, pc, cartaId) {
  return avaliar(caso, desenhoDe(pc, cartaId), cartaId).atende;
}

export function podeEstrelaMudancas(caso, pc) {
  if (!campanhaCompleta(caso, pc)) return false;
  return avaliarFalhas(caso, desenhoDe(pc, null)).every((x) => x.r !== "cai");
}

// Selos de um evento; devolve os ids que passam a valer agora.
export function selosDoEvento(caso, pc, evento) {
  const ganhos = [];
  const tem = (q) => caso.selos.find((s) => s.quando === q);
  if (evento === "estimativas") {
    const s = tem("estimativas-todas-boas");
    const todas = caso.estimativas.every((e) => pc.estimativas && pc.estimativas[e.id] !== undefined && estimativaBoa(e, pc.estimativas[e.id]));
    if (s && todas) ganhos.push(s.id);
  }
  if (evento === "estrela-desenho") {
    const s = tem("desenho-de-primeira");
    if (s && !(pc.trocas > 0)) ganhos.push(s.id);
  }
  if (evento === "campanha") {
    const s = tem("minimo");
    if (s && caso.campanha.every((c) => mudadas(caso, pc, c) <= 1)) ganhos.push(s.id);
  }
  if (evento === "falhas") {
    const s = tem("sobreviveu");
    if (s && avaliarFalhas(caso, desenhoDe(pc, null)).every((x) => x.r === "aguenta")) ganhos.push(s.id);
  }
  if (evento === "codigo") {
    const s = tem("codigo-de-primeira");
    if (s && pc.execucoes === 1) ganhos.push(s.id);
  }
  return ganhos;
}

export const XP = { estimativa: 20, atende: 10, ressalva: 5, carta: 15, estrela: 50, selo: 25 };

// XP de um case, calculado do estado (nunca somado em duplicidade).
export function xpDoCase(caso, pc, selosDoCase) {
  if (!pc) return 0;
  let xp = 0;
  caso.estimativas.forEach((e) => {
    if (pc.estimativas && pc.estimativas[e.id] !== undefined && estimativaBoa(e, pc.estimativas[e.id])) xp += XP.estimativa;
  });
  Object.values(pc.primeira || {}).forEach((n) => {
    if (n === "atende") xp += XP.atende;
    else if (n === "ressalva") xp += XP.ressalva;
  });
  xp += Math.min(pc.campanha || 0, caso.campanha.length) * XP.carta;
  xp += Object.keys(pc.estrelas || {}).length * XP.estrela;
  xp += (selosDoCase || 0) * XP.selo;
  return xp;
}

// Aceita "40000", "40.000", "40 mil", "3,5", "40k", "1,2 mi".
export function lerNumero(txt) {
  let s = String(txt || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!s) return NaN;
  let mult = 1;
  const suf = /\s*(mil|k|mi|milh(ão|ões|oes|ao)|m|bi|bilh(ão|ões|oes|ao)|b)$/.exec(s);
  if (suf) {
    const u = suf[1];
    mult = u === "mil" || u === "k" ? 1e3 : u.startsWith("bi") || u === "b" ? 1e9 : 1e6;
    s = s.slice(0, suf.index).trim();
  }
  s = s.replace(/\s/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
  return Number(s) * mult;
}

