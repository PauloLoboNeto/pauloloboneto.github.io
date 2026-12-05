// Apoio aos testes: lê arquivos do repositório e carrega o CASES compartilhado como o navegador faria.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export function lerArquivo(rel) {
  return fs.readFileSync(path.join(RAIZ, rel), "utf8");
}

let cache = null;
export function carregarCases() {
  if (cache) return cache;
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(lerArquivo("data/cases.js"), ctx, { filename: "data/cases.js" });
  cache = ctx.CASES;
  return cache;
}

export function caseDe(id) {
  return carregarCases().cases.find((c) => c.id === id);
}
