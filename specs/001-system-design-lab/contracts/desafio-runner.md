# Contrato: execução dos desafios de código

## Mensagens entre a página e o Worker

Worker: `new Worker("js/runner-worker.js", { type: "module" })`, um por execução.

Página → Worker:

```js
{ tipo: "rodar", desafio: "encurtador-criar-link", cenarios: "../casos/encurtador-desafio.js", funcao: "criarLink", codigo: "<texto da pessoa>" }
```

Worker → página (uma única mensagem):

```js
{ tipo: "resultado", ok: true, ms: 41, cenarios: [{ id, t, ok, msg }] }
{ tipo: "erro", fase: "transpilar" | "carregar" | "exportar", msg: "texto para a pessoa" }
```

A página encerra o Worker quando a resposta chega ou aos 5000 ms. No tempo limite, mostra: "A execução passou de 5 segundos e foi interrompida. Procure um laço que não termina ou uma promessa que nunca resolve." (FR-017).

## Fases dentro do Worker

1. **Transpilar**: `transform(codigo, { transforms: ["typescript", "imports"] })` do Sucrase vendored. Erro de sintaxe → `fase: "transpilar"` com linha e coluna.
2. **Carregar**: avaliar o CommonJS com `new Function("exports", "module", "require", código)`; `require` lança "Este desafio não usa imports." Erro → `fase: "carregar"`.
3. **Exportar**: `exports[funcao]` precisa ser uma função; senão, `fase: "exportar"` com "Exporte uma função chamada criarLink".
4. **Rodar**: importa o módulo de cenários e executa cada um em sequência, cada um com o próprio ambiente simulado novo. Exceção dentro de um cenário vira `ok: false` com a mensagem, sem parar os outros.

## Módulo de cenários

```js
export const cenarios = [
  { id: "basico", t: "Cria um link e grava a URL", rodar: async (fn, h) => { /* … */ } },
];
```

`h` é o kit de apoio: `h.esperar(cond, msgSeFalhar)`, `h.igual(a, b, msg)` e as fábricas do ambiente simulado do case (no Encurtador, `h.novaTabela({ colidirAs })` e `h.sorteio(seed)`).

## Ambiente simulado do Encurtador

```ts
interface Tabela {
  // Grava só se o código não existe; devolve false em colisão (como PutItem com attribute_not_exists).
  putSeNaoExiste(codigo: string, url: string): Promise<boolean>;
  get(codigo: string): Promise<string | undefined>;
}
interface Deps { tabela: Tabela; aleatorio(): number; } // aleatorio() em [0, 1), como Math.random
export async function criarLink(url: string, deps: Deps): Promise<string>;
```

Os testes conferem: formato (7 caracteres do alfabeto base62), gravação, nova tentativa quando há colisão, nenhum link sobrescrito, desistência com erro depois de um limite de tentativas quando tudo colide, uso do sorteio recebido (e não de um contador) e códigos diferentes para chamadas diferentes.
