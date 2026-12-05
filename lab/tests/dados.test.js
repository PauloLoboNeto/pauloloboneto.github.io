// Invariantes do contrato caso-jogo para cada case jogável.
import { test } from "node:test";
import assert from "node:assert/strict";
import { caseDe } from "./apoio.js";
import { JOGAVEIS } from "../casos/index.js";
import { avaliar, avaliarFalhas, desenhoDe, veredito, EIXOS } from "../js/motor.js";

const NIVEIS = ["atende", "ressalva", "nao"];

for (const id of Object.keys(JOGAVEIS)) {
  const caso = (await JOGAVEIS[id]()).default;
  const dados = caseDe(id);
  const contextos = [null, ...caso.cartas.map((c) => c.id)];
  const refDesenho = Object.fromEntries(caso.lacunas.map((l) => [l.id, l.opcoes.find((o) => o.ref).id]));

  test(`${id}: existe em CASES e tem o mesmo id`, () => {
    assert.ok(dados, "case não encontrado em data/cases.js");
    assert.equal(caso.id, dados.id);
  });

  test(`${id}: 1. cada lacuna aponta para a decisão certa`, () => {
    caso.lacunas.forEach((l) => {
      const d = dados.decisoes[l.decisao];
      assert.ok(d, `${l.id}: decisão ${l.decisao} não existe`);
      assert.ok(d.q.startsWith(l.confere), `${l.id}: a decisão ${l.decisao} é "${d.q}", esperado começar com "${l.confere}"`);
    });
  });

  test(`${id}: 2. cada decisão do case tem exatamente uma lacuna`, () => {
    const usadas = caso.lacunas.map((l) => l.decisao).sort((a, b) => a - b);
    assert.deepEqual(usadas, Array.from({ length: dados.decisoes.length }, (_, i) => i));
  });

  test(`${id}: 3. de 3 a 4 opções, ids únicos e uma referência que atende`, () => {
    caso.lacunas.forEach((l) => {
      assert.ok(l.opcoes.length >= 3 && l.opcoes.length <= 4, `${l.id}: ${l.opcoes.length} opções`);
      assert.equal(new Set(l.opcoes.map((o) => o.id)).size, l.opcoes.length, `${l.id}: ids repetidos`);
      const refs = l.opcoes.filter((o) => o.ref);
      assert.equal(refs.length, 1, `${l.id}: ${refs.length} referências`);
      assert.equal(refs[0].v.base[0], "atende", `${l.id}: a referência não atende no base`);
    });
  });

  test(`${id}: 4. seis eixos inteiros de -2 a +2`, () => {
    caso.lacunas.forEach((l) =>
      l.opcoes.forEach((o) => {
        assert.deepEqual(Object.keys(o.eixos).sort(), EIXOS.map((e) => e[0]).sort(), `${l.id}/${o.id}`);
        Object.values(o.eixos).forEach((x) => assert.ok(Number.isInteger(x) && x >= -2 && x <= 2, `${l.id}/${o.id}: eixo ${x}`));
      })
    );
  });

  test(`${id}: 5. vereditos válidos, com motivo e requisito existente`, () => {
    const reqs = new Set(caso.requisitos.map((r) => r.id));
    const cartas = new Set(caso.cartas.map((c) => c.id));
    caso.lacunas.forEach((l) =>
      l.opcoes.forEach((o) => {
        assert.ok(o.v.base, `${l.id}/${o.id}: sem veredito base`);
        Object.entries(o.v).forEach(([ctx, v]) => {
          assert.ok(ctx === "base" || cartas.has(ctx), `${l.id}/${o.id}: contexto desconhecido ${ctx}`);
          assert.ok(NIVEIS.includes(v[0]), `${l.id}/${o.id}/${ctx}: nível ${v[0]}`);
          assert.ok(typeof v[1] === "string" && v[1].length > 20, `${l.id}/${o.id}/${ctx}: motivo curto demais`);
          if (v[2] !== undefined) assert.ok(reqs.has(v[2]), `${l.id}/${o.id}/${ctx}: requisito ${v[2]}`);
        });
      })
    );
  });

  test(`${id}: 6. cada carta muda o veredito em cada lacuna que diz afetar, e só nelas`, () => {
    caso.cartas.forEach((c) => {
      assert.ok(c.afeta.length > 0, `${c.id}: não afeta nada`);
      assert.ok(dados.decisoes[c.de], `${c.id}: decisão de origem ${c.de}`);
      caso.lacunas.forEach((l) => {
        const muda = l.opcoes.some((o) => veredito(o, c.id).nivel !== veredito(o, null).nivel);
        const temChave = l.opcoes.some((o) => o.v[c.id]);
        if (c.afeta.includes(l.id)) assert.ok(muda, `${c.id} diz afetar ${l.id} mas nenhum veredito muda`);
        else assert.ok(!temChave, `${c.id} tem veredito em ${l.id}, que não está em afeta`);
      });
    });
  });

  test(`${id}: 7. todo contexto tem solução em cada lacuna`, () => {
    contextos.forEach((ctx) =>
      caso.lacunas.forEach((l) => {
        assert.ok(l.opcoes.some((o) => veredito(o, ctx).nivel !== "nao"), `${l.id} sem saída no contexto ${ctx || "base"}`);
      })
    );
  });

  test(`${id}: 8. campanha só com cartas existentes, sem repetição`, () => {
    const ids = new Set(caso.cartas.map((c) => c.id));
    assert.ok(caso.campanha.length > 0);
    caso.campanha.forEach((c) => assert.ok(ids.has(c), c));
    assert.equal(new Set(caso.campanha).size, caso.campanha.length);
  });

  test(`${id}: 8b. cada carta da campanha reprova o desenho de referência (obriga a redesenhar)`, () => {
    caso.campanha.forEach((cid) => {
      const r = avaliar(caso, refDesenho, cid);
      assert.ok(r.nao.length > 0, `${cid} não reprova nada no desenho de referência`);
    });
  });

  test(`${id}: 9. regras de falha válidas e pelo menos duas falhas que dependem do desenho`, () => {
    caso.falhas.forEach((f) => {
      assert.ok(dados.falhas[f.de], `${f.id}: falha ${f.de} não existe no case`);
      [...f.regras, f.padrao].forEach((r) => assert.ok(["aguenta", "perda", "cai"].includes(r.r), `${f.id}: ${r.r}`));
      f.regras.forEach((r) =>
        Object.entries(r.se).forEach(([lac, ops]) => {
          const l = caso.lacunas.find((x) => x.id === lac);
          assert.ok(l, `${f.id}: lacuna ${lac}`);
          ops.forEach((o) => assert.ok(l.opcoes.some((x) => x.id === o), `${f.id}: opção ${lac}/${o}`));
        })
      );
    });
    // Para cada falha, existe um desenho (trocando uma lacuna da referência) com resultado diferente?
    const base = avaliarFalhas(caso, refDesenho);
    let dependentes = 0;
    caso.falhas.forEach((f, i) => {
      const varia = caso.lacunas.some((l) =>
        l.opcoes.some((o) => avaliarFalhas(caso, Object.assign({}, refDesenho, { [l.id]: o.id }))[i].r !== base[i].r)
      );
      if (varia) dependentes++;
    });
    assert.ok(dependentes >= 2, `só ${dependentes} falhas dependem do desenho`);
  });

  test(`${id}: 10. camadas de lacunas e peças existem; desafios apontam para peças`, () => {
    const cams = new Set(caso.camadas.map((c) => c.id));
    caso.lacunas.forEach((l) => assert.ok(cams.has(l.camada), l.id));
    caso.pecas.forEach((p) => assert.ok(cams.has(p.camada), p.id));
    caso.desafios.forEach((d) => assert.ok(caso.pecas.some((p) => p.id === d.peca && p.desafio === d.id), d.id));
  });

  test(`${id}: o desenho de referência ganha a estrela de desenho e não cai em nenhuma falha`, () => {
    assert.equal(avaliar(caso, refDesenho, null).atende, true);
    avaliarFalhas(caso, refDesenho).forEach((x) => assert.notEqual(x.r, "cai", x.falha.id));
    assert.deepEqual(desenhoDe({ base: refDesenho }, null), refDesenho);
  });

  test(`${id}: estimativas com referência positiva e linha de números existente`, () => {
    caso.estimativas.forEach((e) => {
      assert.ok(e.ref > 0, e.id);
      assert.ok(dados.numeros[e.de], e.id);
      assert.ok(e.premissas.length > 0 && e.conta.length > 0, e.id);
    });
  });
}
