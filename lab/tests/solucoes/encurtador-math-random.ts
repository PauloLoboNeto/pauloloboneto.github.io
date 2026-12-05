// Errada: sorteia com Math.random no lugar de deps.aleatorio.
const ALFABETO = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export async function criarLink(url: string, deps: { tabela: any; aleatorio(): number }): Promise<string> {
  for (let t = 0; t < 5; t++) {
    let codigo = "";
    for (let i = 0; i < 7; i++) codigo += ALFABETO[Math.floor(Math.random() * 62)];
    if (await deps.tabela.putSeNaoExiste(codigo, url)) return codigo;
  }
  throw new Error("sem código livre");
}
