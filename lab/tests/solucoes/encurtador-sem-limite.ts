// Errada: tenta de novo para sempre, sem desistir depois de 5 colisões.
const ALFABETO = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function gerar(aleatorio: () => number): string {
  let c = "";
  for (let i = 0; i < 7; i++) c += ALFABETO[Math.floor(aleatorio() * 62)];
  return c;
}

export async function criarLink(url: string, deps: { tabela: any; aleatorio(): number }): Promise<string> {
  while (true) {
    const codigo = gerar(deps.aleatorio);
    if (await deps.tabela.putSeNaoExiste(codigo, url)) return codigo;
  }
}
