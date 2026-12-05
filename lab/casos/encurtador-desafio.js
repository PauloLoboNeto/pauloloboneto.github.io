// Cenários do desafio "Criar o link sem sobrescrever ninguém" e o ambiente simulado.
// Carregado só dentro do Worker (e nos testes do Node). Contrato: contracts/desafio-runner.md

const BASE62 = /^[0-9A-Za-z]{7}$/;
const LIMITE_DE_SEGURANCA = 50;

// Tabela que imita o PutItem com attribute_not_exists. colidirAs força as N primeiras gravações a colidir;
// colidirSempre faz toda gravação colidir. Um código que colide passa a pertencer a "outro link",
// para que devolver esse código seja detectável. Mais de 50 colisões seguidas interrompem a função,
// para que um laço de novas tentativas sem fim vire um teste reprovado em vez de travar o Worker.
function novaTabela({ colidirAs = 0, colidirSempre = false } = {}) {
  const dados = new Map();
  let chamadas = 0;
  let seguidas = 0;
  let forcadas = colidirAs;
  return {
    dados,
    get chamadas() {
      return chamadas;
    },
    async putSeNaoExiste(codigo, url) {
      chamadas++;
      if (seguidas >= LIMITE_DE_SEGURANCA) throw new Error("mais de " + LIMITE_DE_SEGURANCA + " colisões seguidas: a função não para de tentar");
      if (typeof codigo !== "string") throw new Error("putSeNaoExiste recebeu um código que não é texto");
      if (colidirSempre || forcadas > 0) {
        if (forcadas > 0) forcadas--;
        if (!dados.has(codigo)) dados.set(codigo, "https://outro.exemplo/link-" + chamadas);
        seguidas++;
        return false;
      }
      if (dados.has(codigo)) {
        seguidas++;
        return false;
      }
      seguidas = 0;
      dados.set(codigo, url);
      return true;
    },
    async get(codigo) {
      return dados.get(codigo);
    }
  };
}

// Gerador determinístico em [0, 1) (mulberry32), para os testes controlarem o sorteio.
function sorteio(semente) {
  let a = semente >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const kit = { novaTabela, sorteio };

function descreve(v) {
  return typeof v === "string" ? '"' + v + '"' : String(v);
}

export const cenarios = [
  {
    id: "formato",
    t: "Devolve um código de 7 caracteres base62",
    async rodar(criarLink, h) {
      const tabela = h.novaTabela();
      const codigo = await criarLink("https://exemplo.com/treino/1", { tabela, aleatorio: h.sorteio(1) });
      h.esperar(typeof codigo === "string", "A função precisa devolver o código como texto; devolveu " + descreve(codigo) + ".");
      h.esperar(codigo.length === 7, "O código tem " + codigo.length + " caracteres; o esperado são 7.");
      h.esperar(BASE62.test(codigo), "Use só os 62 caracteres de 0-9, A-Z e a-z; veio " + descreve(codigo) + ".");
    }
  },
  {
    id: "grava",
    t: "Grava a URL no código devolvido",
    async rodar(criarLink, h) {
      const tabela = h.novaTabela();
      const url = "https://exemplo.com/treino/2";
      const codigo = await criarLink(url, { tabela, aleatorio: h.sorteio(2) });
      h.igual(await tabela.get(codigo), url, "A URL não está gravada no código devolvido. Chame putSeNaoExiste(codigo, url) e devolva o mesmo código.");
    }
  },
  {
    id: "nao-sobrescreve",
    t: "Não devolve um código que já era de outro link",
    async rodar(criarLink, h) {
      const tabela = h.novaTabela({ colidirAs: 1 });
      const url = "https://exemplo.com/treino/3";
      const codigo = await criarLink(url, { tabela, aleatorio: h.sorteio(3) });
      h.igual(
        await tabela.get(codigo),
        url,
        "O código devolvido já era de outro link: putSeNaoExiste devolveu false e a função seguiu em frente. Confira o retorno e sorteie outro código."
      );
    }
  },
  {
    id: "tenta-de-novo",
    t: "Sorteia de novo a cada colisão",
    async rodar(criarLink, h) {
      const tabela = h.novaTabela({ colidirAs: 2 });
      const url = "https://exemplo.com/treino/4";
      const codigo = await criarLink(url, { tabela, aleatorio: h.sorteio(4) });
      h.igual(tabela.chamadas, 3, "Com duas colisões seguidas, o esperado são 3 gravações; foram " + tabela.chamadas + ".");
      h.igual(await tabela.get(codigo), url, "Depois das colisões, a URL precisa ficar gravada no código devolvido.");
    }
  },
  {
    id: "desiste",
    t: "Desiste com erro depois de 5 tentativas",
    async rodar(criarLink, h) {
      const tabela = h.novaTabela({ colidirSempre: true });
      const erro = await h.rejeita(criarLink("https://exemplo.com/treino/5", { tabela, aleatorio: h.sorteio(5) }));
      h.esperar(erro !== null, "Com colisão em toda tentativa, a função precisa desistir lançando um erro; ela devolveu um código.");
      h.esperar(
        !/não para de tentar/.test(erro.message || ""),
        "A função não para de tentar: depois de 5 colisões, lance um erro."
      );
      h.igual(tabela.chamadas, 5, "Desista depois de exatamente 5 tentativas; foram " + tabela.chamadas + ".");
    }
  },
  {
    id: "usa-sorteio",
    t: "Usa deps.aleatorio() para sortear",
    async rodar(criarLink, h) {
      const a = await criarLink("https://exemplo.com/a", { tabela: h.novaTabela(), aleatorio: h.sorteio(42) });
      const b = await criarLink("https://exemplo.com/b", { tabela: h.novaTabela(), aleatorio: h.sorteio(42) });
      const c = await criarLink("https://exemplo.com/c", { tabela: h.novaTabela(), aleatorio: h.sorteio(43) });
      h.igual(a, b, "Com o mesmo deps.aleatorio, o código precisa sair igual. Use deps.aleatorio() no lugar de Math.random ou de um contador.");
      h.esperar(a !== c, "Com sorteios diferentes, os códigos saíram iguais: o código precisa depender de deps.aleatorio().");
    }
  },
  {
    id: "unicos",
    t: "500 links, 500 códigos diferentes",
    async rodar(criarLink, h) {
      const tabela = h.novaTabela();
      const aleatorio = h.sorteio(7);
      const vistos = new Set();
      for (let i = 0; i < 500; i++) {
        const url = "https://exemplo.com/" + i;
        const codigo = await criarLink(url, { tabela, aleatorio });
        h.esperar(!vistos.has(codigo), "O código " + descreve(codigo) + " saiu duas vezes em 500 links.");
        vistos.add(codigo);
        h.igual(await tabela.get(codigo), url, "O link " + i + " não ficou gravado no próprio código.");
      }
    }
  }
];
