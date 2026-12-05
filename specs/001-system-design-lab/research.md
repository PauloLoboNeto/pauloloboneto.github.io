# Research: Lab de System Design gamificado

**Feature**: `001-system-design-lab` · **Data**: 2026-12-05

Cada item segue o formato Decisão / Por quê / Alternativas. Os números de tamanho foram medidos nesta sessão, não estimados.

## R1. Go no navegador (fase 0, teste técnico)

**Decisão**: Go é viável com o Yaegi (interpretador de Go) compilado para WebAssembly, carregado só quando a pessoa pede, dentro de um Worker. Não entra neste ciclo (FR-018); entra num ciclo seguinte como opção "Escrever em Go" por desafio.

**Medições** (Yaegi v0.16.1, Go 1.24.7, `GOOS=js GOARCH=wasm`, `-ldflags="-s -w"`, executado no Node 22 com o `wasm_exec.js` do Go):

| Build | .wasm | gzip -9 | Iniciar | Avaliar um programa pequeno |
|---|---|---|---|---|
| Biblioteca padrão inteira (`stdlib.Symbols`) | 39,4 MB | 8,3 MB | 275 ms | 69 ms |
| Só 12 pacotes (fmt, strings, strconv, errors, sort, sync, sync/atomic, time, context, math/rand, crypto/rand, encoding/base64) | 11,3 MB | 2,7 MB | 60 ms | 64 ms |

O programa de teste (`fmt` + `strings`, função chamada de `main`) rodou certo nos dois builds.

**Por quê**: 2,7 MB comprimidos é aceitável como download opcional com aviso ("Go: baixar 2,7 MB"), e a avaliação leva dezenas de milissegundos. Como não sabemos se o GitHub Pages comprime `application/wasm`, o arquivo deve ser publicado já em gzip e descomprimido no navegador com `DecompressionStream("gzip")` antes do `WebAssembly.instantiate`. Rodar dentro de um Worker resolve o laço infinito do mesmo jeito que no TypeScript (R4).

**Riscos anotados para o ciclo do Go**: o Yaegi tem suporte parcial a genéricos; o build precisa partir de um clone do repositório do Yaegi numa tag fixa (`replace` para o diretório local), porque o ambiente desta sessão não alcança `proxy.golang.org` nem `sum.golang.org`; o conjunto de pacotes precisa cobrir o que os desafios usam.

**Alternativas**: TinyGo no navegador (o compilador não roda no navegador); playground oficial do Go (exige servidor e não tem CORS para uso direto); GopherJS (compila Go para JS, mas o compilador também não roda no navegador).

## R2. Executar TypeScript no navegador

**Decisão**: Sucrase 3.35.0 (transforms `typescript` e `imports`), num único arquivo ESM em `lab/vendor/sucrase.js`: 206 KB, 47 KB com gzip.

**Por quê**: o Sucrase só remove tipos e converte `export`/`import` para CommonJS, que é tudo o que o desafio precisa, e é rápido. Assim o desafio aceita TypeScript e JavaScript puro com o mesmo caminho.

**Alternativas**: o compilador do TypeScript (vários MB e lento para iniciar); `esbuild-wasm` (cerca de 10 MB); remover tipos com expressão regular (quebra em casos comuns, como genéricos e `as`).

## R3. Editor de código

**Decisão**: CodeMirror 6 (codemirror 6.0.1, @codemirror/view 6.44.2, @codemirror/state 6.7.6, @codemirror/lang-javascript 6.2.2), num único arquivo ESM em `lab/vendor/codemirror.js`: 507 KB, 169 KB com gzip, baixado só quando a pessoa abre um desafio (SC-007). Se o import falhar (sem conexão, por exemplo), o desafio usa uma `<textarea>` com fonte monoespaçada e os testes rodam igual.

**Por quê**: o CodeMirror 6 funciona bem no toque e no teclado do iPhone, tem destaque para TypeScript e é modular. Publicar o arquivo junto do site (vendored) evita dois problemas de CDN: cópias duplicadas de `@codemirror/state` ao resolver dependências em tempo de execução, e o site depender de outro domínio para o desafio funcionar. Os arquivos são gerados uma vez com esbuild e commitados; o site continua sem etapa de build. `lab/vendor/README.md` registra versões e o comando para regenerar.

**Alternativas**: Monaco (vários MB e ruim no celular); CodeMirror direto do esm.sh (risco de cópias duplicadas e dependência de outro domínio); só `<textarea>` (sem destaque nem indentação automática).

## R4. Isolamento do código da pessoa

**Decisão**: cada execução cria um Worker de módulo a partir de `lab/js/runner-worker.js` (mesma origem). A página manda o código e o id do desafio; o Worker transpila com o Sucrase, avalia o código, roda os cenários de teste contra o ambiente simulado e devolve o resultado por cenário. A página chama `worker.terminate()` aos 5 s (FR-017). O link compartilhado nunca carrega código, só escolhas; o código fica no navegador de quem escreveu.

**Por quê**: o Worker não tem acesso ao DOM, e terminar o Worker é o único jeito confiável de parar um laço síncrono. Como ninguém roda código de outra pessoa, não existe vetor de injeção por link.

**Alternativas**: `iframe` com `sandbox` (para o laço infinito, só travando junto a página se for da mesma origem); avaliar na página (trava a página com um laço infinito).

## R5. Como o desenho é avaliado

**Decisão**: cada opção tem um veredito escrito à mão por contexto (`atende`, `ressalva` ou `nao`, com o motivo). O contexto é o base ou uma carta. Os seis eixos da régua (de -2 a +2 por opção) são só informação: mostram o efeito ao tocar e o perfil do desenho. As estrelas dependem só dos vereditos.

**Cartas como variações, uma por vez**: cada carta é uma variação do contexto base, não um requisito que se acumula. Uma variação começa como cópia do desenho base, e a pessoa muda só o que precisa. O lab mostra quantas lacunas mudaram ("você mudou 1 de 8"). No modo livre, a pessoa escolhe "Sem carta" ou uma carta (escolha única) e vê o desenho daquela variação.

**Por quê**: somar notas de eixos daria uma falsa precisão e premiaria desenhos errados. O veredito escrito sai direto do texto do case (escolha, contra, quando muda). As cartas não podem se acumular porque algumas se contradizem: no Encurtador, "painel ao vivo para clientes pagantes" (vem da D4) e "só existe o cache, sem painel ao vivo" (vem da D5) não valem ao mesmo tempo. Na vida real, uma mudança de requisito também se discute contra o desenho atual, e aprender a mudar o mínimo é parte do treino.

**Alternativas**: soma ponderada dos eixos contra limites por requisito (frágil e difícil de justificar); cartas que se acumulam (contradições e combinações demais para escrever veredito).

## R6. Rodada de falhas

**Decisão**: cada falha tem regras declarativas avaliadas em ordem, e a primeira que casa decide: `{ se: { lacuna: [opções] }, r: "aguenta" | "perda" | "cai", m: "explicação" }`, mais um resultado padrão. A falha é avaliada sobre o desenho base.

**Por quê**: regras como dados são testáveis em Node, serializáveis e fáceis de revisar contra o texto do case. Funções arbitrárias no conteúdo dificultariam a verificação.

## R7. Link do desenho

**Decisão**: o desenho vai no fragmento da URL: `/lab/#/d/<case>/<versão>/<base>[/<carta>:<variação>…]`. Cada parte é uma lista de índices de opção em base36, um caractere por lacuna e `-` para uma lacuna vazia. Exemplo: `#/d/encurtador/1/01020013/c-curto:11020013`. Índice desconhecido vira lacuna vazia (cenário 3 da história 4).

**Por quê**: fragmento não chega ao servidor (o GitHub Pages não precisa de rota), o link fica curto o bastante para postar, e a versão permite mudar o conteúdo sem quebrar links antigos.

**Alternativas**: JSON em base64 (link longo); query string (o GitHub Pages ignora, mas o analytics registraria cada desenho como página).

## R8. Integração com o /plano

**Decisão**: o lab grava só a própria chave, `lab-v1`, no `localStorage`. O /plano, quando está no modo local (o do site), lê `lab-v1` ao carregar e copia `concluidoEm` de cada case para `S.estudo.cases.sozinho[id]` quando ainda não existe data, e salva. Também escuta o evento `storage` da chave `lab-v1` para fazer a mesma cópia com outra aba aberta e redesenhar a tela.

**Por quê**: o /plano salva o estado inteiro que tem em memória (`saveLocal`). Se o lab escrevesse direto em `plano-paulo-v1`, um /plano aberto em outra aba apagaria a marca no próximo salvamento (FR-028). Copiar para a memória do /plano antes de salvar evita essa perda. A data existente nunca é sobrescrita (cenário 2 da história 5). Marcar "Desenhei sozinho" põe as decisões do case na revisão espaçada do /plano, como já acontece quando a marca é feita à mão; esse é o comportamento desejado.

**Limite**: a cópia do /plano que roda como artifact no Claude usa outra origem e outro armazenamento, então não recebe a marca. Isso está registrado nas premissas da spec.

## R9. Conteúdo compartilhado dos cases

**Decisão**: mover o literal `var CASES = {...};` de `plano/index.html` para `data/cases.js`, um script clássico que define o mesmo global. O /plano passa a carregar `<script src="../data/cases.js"></script>` antes do script principal; o `plano/sw.js` inclui `../data/cases.js` na lista de pré-cache e muda a `VERSAO`. O lab carrega o mesmo arquivo.

**Por quê**: é a forma de menor risco: o código do /plano continua lendo o global `CASES` sem nenhuma outra mudança. O service worker do /plano intercepta os pedidos das páginas que controla mesmo fora do escopo `/plano/`, então o arquivo fica disponível sem conexão (FR-026). A extração é feita por script, com o texto movido byte a byte e conferido.

**Alternativas**: JSON com `fetch` (obrigaria o /plano a esperar o carregamento antes de renderizar); duplicar o conteúdo no lab (duas fontes que divergem).

## R10. Testes

**Decisão**: testes do núcleo com `node --test` (sem dependências): motor de vereditos, estrelas e falhas, validação do conteúdo do Encurtador (cada carta muda pelo menos uma lacuna, cada lacuna tem de 3 a 4 opções, todo contexto tem solução, a lacuna aponta para a decisão certa do case), codificação do link, mescla com o /plano e os testes do desafio contra uma solução de referência e soluções erradas. Ponta a ponta com `playwright-core` no Chrome do sistema, em 320 px, 390 px e desktop, nos temas claro e escuro. `lab/package.json` declara `"type": "module"` só para o Node; `node_modules` fica fora do git.

**Por quê**: o núcleo sem DOM roda no Node e pega erros de conteúdo, que vão ser a maior fonte de bugs quando os outros 11 cases entrarem.

## R11. Analytics

**Decisão**: a página do lab carrega o mesmo GA4 (`G-SM44B38PW8`) e envia `lab_case_inicio`, `lab_estrela` (com `estrela` 1, 2 ou 3), `lab_desafio_ok`, `lab_compartilhar` e `lab_carta`, sempre com `case_id`. Nenhum dado pessoal e nenhum código.

## R12. Navegação e visual

**Decisão**: uma página só (`lab/index.html`) com rotas no fragmento (`#/`, `#/c/encurtador`, `#/d/...`). O visual usa os tokens e as fontes de `assets/css/base.css` (claro e escuro pelo `prefers-color-scheme`), com os componentes do lab em `lab/css/lab.css`.

**Por quê**: segue o padrão do site, sem servidor e sem build; o fragmento funciona no GitHub Pages sem 404.
