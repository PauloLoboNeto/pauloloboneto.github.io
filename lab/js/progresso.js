// Progresso do lab em localStorage["lab-v1"], com recuo para memória quando o navegador não deixa guardar.
// O /plano lê esta chave (só lê) para marcar "Desenhei sozinho": contracts/integracao-plano.md.

export const CHAVE = "lab-v1";

function armazenamentoPadrao() {
  try {
    return globalThis.localStorage || null;
  } catch (e) {
    return null;
  }
}

export function hoje(d) {
  const x = d || new Date();
  const p = (n) => String(n).padStart(2, "0");
  return x.getFullYear() + "-" + p(x.getMonth() + 1) + "-" + p(x.getDate());
}

function vazio() {
  return { v: 1, selos: {}, cases: {} };
}

function normalizar(o) {
  if (!o || typeof o !== "object" || o.v !== 1) return vazio();
  o.selos = o.selos && typeof o.selos === "object" ? o.selos : {};
  o.cases = o.cases && typeof o.cases === "object" ? o.cases : {};
  return o;
}

export function criarProgresso(armazenamento) {
  const st = armazenamento === undefined ? armazenamentoPadrao() : armazenamento;
  let ok = !!st;
  let memoria = null;

  function carregar() {
    if (!ok) return memoria || (memoria = vazio());
    try {
      const raw = st.getItem(CHAVE);
      return normalizar(raw ? JSON.parse(raw) : null);
    } catch (e) {
      if (e instanceof SyntaxError) return vazio();
      ok = false;
      return memoria || (memoria = vazio());
    }
  }

  function salvar(p) {
    memoria = p;
    if (!ok) return false;
    try {
      st.setItem(CHAVE, JSON.stringify(p));
      return true;
    } catch (e) {
      ok = false;
      return false;
    }
  }

  return {
    carregar,
    salvar,
    get armazenamentoOk() {
      return ok;
    }
  };
}

// Garante a estrutura do progresso de um case. Se a versão do conteúdo mudou, as escolhas
// continuam valendo pelo id da opção; ids que não existem mais são ignorados pelo motor.
export function progressoDoCase(p, id, versao) {
  const pc = (p.cases[id] = p.cases[id] || {});
  pc.versao = pc.versao || versao;
  pc.estimativas = pc.estimativas || {};
  pc.base = pc.base || {};
  pc.variacoes = pc.variacoes || {};
  pc.primeira = pc.primeira || {};
  pc.estrelas = pc.estrelas || {};
  pc.codigo = pc.codigo || {};
  pc.campanha = pc.campanha || 0;
  pc.trocas = pc.trocas || 0;
  pc.execucoes = pc.execucoes || 0;
  return pc;
}

export function selosDoCase(p, caseId) {
  return Object.keys(p.selos).filter((k) => k.indexOf(caseId + ":") === 0).length;
}

export function ganharSelo(p, caseId, seloId, data) {
  const k = caseId + ":" + seloId;
  if (p.selos[k]) return false;
  p.selos[k] = data || hoje();
  return true;
}
