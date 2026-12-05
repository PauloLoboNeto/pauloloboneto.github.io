# lab/vendor

Dois arquivos de terceiros, já empacotados, que o lab baixa só quando a pessoa abre um desafio de código. O site não tem build: estes arquivos são gerados uma vez e commitados.

| Arquivo | O que é | Tamanho | Com gzip |
|---|---|---|---|
| `codemirror.js` | CodeMirror 6: editor com destaque para TypeScript e JavaScript | 507 KB | 169 KB |
| `sucrase.js` | Sucrase 3.35.0: remove os tipos do TypeScript e converte `export` para CommonJS | 206 KB | 47 KB |

## Versões

- codemirror 6.0.1, @codemirror/view 6.44.2, @codemirror/state 6.7.6, @codemirror/lang-javascript 6.2.2, @codemirror/language 6.13.1, @codemirror/commands 6.11.2, @codemirror/autocomplete 6.20.4, @codemirror/search 6.7.3, @codemirror/lint 6.9.8, @lezer/common 1.5.7, @lezer/highlight 1.2.5, @lezer/javascript 1.5.7, @lezer/lr 1.4.13, crelt 1.0.7, style-mod 4.1.5, w3c-keyname 2.2.8, @marijn/find-cluster-break 1.0.4
- sucrase 3.35.0, lines-and-columns 1.2.4, @jridgewell/gen-mapping 0.3.13, @jridgewell/trace-mapping 0.3.31, @jridgewell/sourcemap-codec 1.6.0, @jridgewell/resolve-uri 3.1.3, ts-interface-checker 0.1.13
- empacotados com esbuild 0.24.2 (`--bundle --format=esm --minify`)

## Licenças

Todos MIT, exceto ts-interface-checker (Apache-2.0). O topo de cada arquivo traz o aviso de licença; os textos completos estão nos repositórios de origem:

- CodeMirror e Lezer: https://github.com/codemirror/dev (MIT)
- Sucrase: https://github.com/alangpierce/sucrase (MIT)
- ts-interface-checker: https://github.com/gristlabs/ts-interface-checker (Apache-2.0)

## Como regenerar

```sh
./gerar.sh
```

As entradas são `codemirror.entry.js` (o que o lab importa do CodeMirror) e `sucrase.entry.js`. Depois de gerar, copie os arquivos para cá, mantenha o comentário de licença no topo e atualize as versões e os tamanhos acima.
