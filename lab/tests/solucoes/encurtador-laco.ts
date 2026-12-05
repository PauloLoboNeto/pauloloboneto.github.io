// Errada de propósito: laço infinito síncrono. A página precisa interromper aos 5 segundos.
export async function criarLink(url: string, deps: { tabela: any; aleatorio(): number }): Promise<string> {
  while (true) {}
}
