// Solução de referência do desafio do Encurtador (usada nos testes e no quickstart).
const ALFABETO = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const TAMANHO = 7;
const MAX_TENTATIVAS = 5;

interface Tabela {
  putSeNaoExiste(codigo: string, url: string): Promise<boolean>;
  get(codigo: string): Promise<string | undefined>;
}

interface Deps {
  tabela: Tabela;
  aleatorio(): number;
}

export function gerarCodigo(aleatorio: () => number): string {
  let codigo = "";
  for (let i = 0; i < TAMANHO; i++) {
    codigo += ALFABETO[Math.floor(aleatorio() * ALFABETO.length)];
  }
  return codigo;
}

export async function criarLink(url: string, deps: Deps): Promise<string> {
  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
    const codigo = gerarCodigo(deps.aleatorio);
    if (await deps.tabela.putSeNaoExiste(codigo, url)) return codigo;
  }
  throw new Error(`Não foi possível gerar um código livre em ${MAX_TENTATIVAS} tentativas`);
}
