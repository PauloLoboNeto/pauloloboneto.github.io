# Contrato: link do desenho

```text
https://pauloloboneto.github.io/lab/#/d/<case>/<versao>/<base>[/<carta>:<variacao>]…
```

- `<case>`: `CasoJogo.id`.
- `<versao>`: `CasoJogo.versao` usada para codificar.
- `<base>`: um caractere por lacuna, na ordem de `lacunas[]`; o caractere é o índice da opção em base36 (`0`–`9`, `a`–`z`) ou `-` para lacuna vazia.
- `<carta>:<variacao>`: uma parte por variação com alguma diferença em relação ao base; a variação é codificada como o base completo daquela variação.

Exemplo: `#/d/encurtador/1/00000000/c-curto:10000000`.

## Regras de leitura

1. Case desconhecido ou fragmento malformado: abrir o catálogo com o aviso "Esse link de desenho não abriu. Jogue o case do zero." (caso de borda da spec).
2. Versão diferente da atual: ler mesmo assim; índice fora do intervalo da lacuna vira lacuna vazia e a lacuna aparece como "em aberto" (cenário 3 da história 4).
3. Carta desconhecida: ignorada.
4. O desenho do link abre em modo de leitura, com o veredito de cada lacuna e os botões "Comparar com a referência" e "Jogar este case". Nada é gravado no progresso de quem abriu.

## Funções (`lab/js/link.js`)

```js
codificar(caso, { base, variacoes }) → string   // só o fragmento, começando por "#/d/"
decodificar(caso, fragmento) → { base, variacoes, avisos[] } | null
```

Propriedade testada: `decodificar(caso, codificar(caso, d))` devolve `d` para qualquer desenho com opções válidas (SC-005).
