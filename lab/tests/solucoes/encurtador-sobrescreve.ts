// Errada: ignora o retorno de putSeNaoExiste e devolve um código que pode ser de outro link.
const ALFABETO = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export async function criarLink(url: string, deps: { tabela: any; aleatorio(): number }): Promise<string> {
  let codigo = "";
  for (let i = 0; i < 7; i++) codigo += ALFABETO[Math.floor(deps.aleatorio() * 62)];
  await deps.tabela.putSeNaoExiste(codigo, url);
  return codigo;
}
