// Worker de módulo: recebe o código da pessoa, roda os cenários e devolve uma única mensagem.
// A página encerra este Worker na resposta ou aos 5 segundos. Contrato: contracts/desafio-runner.md
import { transform } from "../vendor/sucrase.js";
import { executar } from "./executor.js";

self.onmessage = async (e) => {
  const m = e.data || {};
  if (m.tipo !== "rodar") return;
  let mod;
  try {
    mod = await import(m.cenarios);
  } catch (err) {
    self.postMessage({ tipo: "erro", fase: "carregar", msg: "Os testes deste desafio não carregaram. Recarregue a página e tente de novo." });
    return;
  }
  try {
    self.postMessage(await executar({ codigo: String(m.codigo || ""), funcao: m.funcao, mod, transform }));
  } catch (err) {
    self.postMessage({ tipo: "erro", fase: "carregar", msg: "Não foi possível rodar: " + (err && err.message ? err.message : String(err)) });
  }
};
