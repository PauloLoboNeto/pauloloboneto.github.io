import { test } from "node:test";
import assert from "node:assert/strict";
import caso from "../casos/encurtador.js";
import { codificar, decodificar, lerCabecalho } from "../js/link.js";

function aleatorio(seed) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
}

function desenhoAleatorio(r, vazias) {
  const d = {};
  caso.lacunas.forEach((l) => {
    if (vazias && r() < 0.2) return;
    d[l.id] = l.opcoes[Math.floor(r() * l.opcoes.length)].id;
  });
  return d;
}

test("ida e volta para 300 desenhos com variações", () => {
  const r = aleatorio(11);
  for (let i = 0; i < 300; i++) {
    const base = desenhoAleatorio(r, true);
    const variacoes = {};
    caso.cartas.forEach((c) => {
      if (r() < 0.5) return;
      const v = {};
      caso.lacunas.forEach((l) => {
        if (r() < 0.3) {
          const o = l.opcoes[Math.floor(r() * l.opcoes.length)].id;
          if (o !== base[l.id]) v[l.id] = o;
        }
      });
      if (Object.keys(v).length) variacoes[c.id] = v;
    });
    const frag = codificar(caso, { base, variacoes });
    const d = decodificar(caso, frag);
    assert.deepEqual(d.base, base, frag);
    assert.deepEqual(d.variacoes, variacoes, frag);
    assert.deepEqual(d.avisos, []);
  }
});

test("formato: case, versão, um caractere por lacuna e variação só quando difere", () => {
  const base = Object.fromEntries(caso.lacunas.map((l) => [l.id, l.opcoes[0].id]));
  const frag = codificar(caso, { base, variacoes: { "c-curto": {}, "c-global": { banco: base.banco } } });
  assert.equal(frag, "#/d/encurtador/1/" + "0".repeat(caso.lacunas.length));
  const cab = lerCabecalho(frag);
  assert.equal(cab.caseId, "encurtador");
  assert.equal(cab.versao, 1);
});

test("lacuna vazia vira '-' e volta vazia", () => {
  const frag = codificar(caso, { base: {}, variacoes: {} });
  assert.equal(frag, "#/d/encurtador/1/" + "-".repeat(caso.lacunas.length));
  assert.deepEqual(decodificar(caso, frag).base, {});
});

test("índice fora do intervalo vira lacuna em aberto com aviso", () => {
  const n = caso.lacunas.length;
  const frag = "#/d/encurtador/2/" + "z" + "0".repeat(n - 1);
  const d = decodificar(caso, frag);
  assert.equal(d.base[caso.lacunas[0].id], undefined);
  assert.deepEqual(d.avisos, [caso.lacunas[0].id]);
  assert.equal(d.versao, 2);
});

test("carta desconhecida é ignorada", () => {
  const n = caso.lacunas.length;
  const d = decodificar(caso, "#/d/encurtador/1/" + "0".repeat(n) + "/c-nao-existe:" + "1".repeat(n));
  assert.deepEqual(d.variacoes, {});
});

test("fragmento malformado ou de outro case devolve null", () => {
  assert.equal(decodificar(caso, "#/d/encurtador/1/012"), null);
  assert.equal(decodificar(caso, "#/d/encurtador/x/0000"), null);
  assert.equal(decodificar(caso, "#/c/encurtador"), null);
  assert.equal(decodificar(caso, "#/d/feed/1/" + "0".repeat(caso.lacunas.length)), null);
  assert.equal(decodificar(caso, "#/d/encurtador/1/" + "<".repeat(caso.lacunas.length)), null);
});
