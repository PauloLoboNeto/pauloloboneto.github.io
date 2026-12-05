// Desenho no fragmento da URL: #/d/<case>/<versao>/<base>[/<carta>:<variacao>]…
// Um caractere por lacuna (índice da opção em base36) ou "-" para lacuna vazia.
// Contrato: specs/001-system-design-lab/contracts/link-compartilhado.md

function codificarDesenho(caso, desenho) {
  return caso.lacunas
    .map((l) => {
      const i = l.opcoes.findIndex((o) => o.id === desenho[l.id]);
      return i < 0 ? "-" : i.toString(36);
    })
    .join("");
}

function decodificarDesenho(caso, txt, avisos) {
  const d = {};
  if (typeof txt !== "string" || txt.length !== caso.lacunas.length || !/^[0-9a-z-]+$/.test(txt)) return null;
  caso.lacunas.forEach((l, k) => {
    const ch = txt[k];
    if (ch === "-") return;
    const o = l.opcoes[parseInt(ch, 36)];
    if (o) d[l.id] = o.id;
    else avisos.push(l.id);
  });
  return d;
}

export function codificar(caso, { base, variacoes }) {
  const b = base || {};
  let s = "#/d/" + caso.id + "/" + caso.versao + "/" + codificarDesenho(caso, b);
  Object.keys(variacoes || {}).forEach((cid) => {
    if (!caso.cartas.some((c) => c.id === cid)) return;
    const v = variacoes[cid] || {};
    const difere = caso.lacunas.some((l) => v[l.id] !== undefined && v[l.id] !== b[l.id]);
    if (!difere) return;
    s += "/" + cid + ":" + codificarDesenho(caso, Object.assign({}, b, v));
  });
  return s;
}

// Devolve { caseId, versao, base, variacoes, avisos } ou null se o fragmento não é de desenho.
export function lerCabecalho(fragmento) {
  const m = /^#\/d\/([a-z0-9-]+)\/(\d+)\/(.+)$/.exec(fragmento || "");
  if (!m) return null;
  return { caseId: m[1], versao: Number(m[2]), resto: m[3] };
}

export function decodificar(caso, fragmento) {
  const cab = lerCabecalho(fragmento);
  if (!cab || cab.caseId !== caso.id) return null;
  const partes = cab.resto.split("/");
  const avisos = [];
  const base = decodificarDesenho(caso, partes[0], avisos);
  if (!base) return null;
  const variacoes = {};
  partes.slice(1).forEach((p) => {
    const i = p.indexOf(":");
    if (i < 0) return;
    const cid = p.slice(0, i);
    if (!caso.cartas.some((c) => c.id === cid)) return;
    const d = decodificarDesenho(caso, p.slice(i + 1), avisos);
    if (!d) return;
    const so = {};
    Object.keys(d).forEach((k) => {
      if (d[k] !== base[k]) so[k] = d[k];
    });
    variacoes[cid] = so;
  });
  return { base, variacoes, avisos: [...new Set(avisos)], versao: cab.versao };
}
