---

description: "Tasks do Lab de System Design gamificado (fase 1: motor + Encurtador)"
---

# Tasks: Lab de System Design gamificado

**Input**: Design documents from `specs/001-system-design-lab/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: incluídos, porque o plano (research R10) e o quickstart definem testes de núcleo, de conteúdo e de ponta a ponta.

**Organization**: tarefas agrupadas por história de usuário; cada fase entrega um incremento testável.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história da spec (US1 a US5)
- Caminhos relativos à raiz do repositório

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: estrutura do lab e ferramentas de teste

- [X] T001 Criar a estrutura de pastas do plano: `lab/css/`, `lab/js/`, `lab/casos/`, `lab/vendor/`, `lab/tests/solucoes/` e `data/`
- [X] T002 [P] Criar `lab/package.json` com `"type": "module"`, scripts `test` (`node --test tests/`) e `e2e` (`node tests/e2e.mjs`) e devDependency `playwright-core`; criar `lab/.gitignore` com `node_modules/` e `tests/capturas/`
- [X] T003 [P] Gerar os bundles vendored com esbuild a partir das versões fixadas em research R2 e R3: `lab/vendor/codemirror.js` e `lab/vendor/sucrase.js`, com `lab/vendor/README.md` (versões, licenças MIT, comando para regenerar)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: conteúdo compartilhado, casca do lab e núcleo sem DOM

**⚠️ CRITICAL**: nenhuma história começa antes desta fase

- [X] T004 Extrair o literal `var CASES = {...};` de `plano/index.html` para `data/cases.js` por script, byte a byte, e trocar o literal por `<script src="../data/cases.js"></script>` antes do script principal em `plano/index.html` (contrato integracao-plano §1)
- [X] T005 Incluir `../data/cases.js` em `ARQUIVOS` e trocar a `VERSAO` em `plano/sw.js`
- [X] T006 [P] Teste de extração em `lab/tests/extracao.test.js`: `data/cases.js` avaliado num `vm` define `CASES` com 12 cases e 102 decisões; `plano/index.html` não tem mais `var CASES` e carrega `../data/cases.js` antes do script principal; `plano/sw.js` pré-carrega o arquivo. (A igualdade byte a byte com o literal antigo é conferida uma vez pelo próprio script de extração do T004.)
- [X] T007 Criar `lab/index.html`: GA4 `G-SM44B38PW8`, fontes e `../assets/css/base.css`, `css/lab.css`, `<script src="../data/cases.js">`, `<script type="module" src="js/app.js">`, contêiner `#app`, link "← home"
- [X] T008 [P] Criar `lab/css/lab.css` com os componentes do lab sobre os tokens de `base.css`: catálogo, briefing, quadro em camadas, lacuna, folha de opções, régua, carta, falha, estrelas, botões de 44 px; claro e escuro; sem rolagem horizontal a partir de 320 px
- [X] T009 Criar `lab/js/progresso.js`: ler e gravar `localStorage["lab-v1"]` (data-model "Estado da pessoa"), recuo para memória com aviso único quando o armazenamento falha, `hoje()` em `AAAA-MM-DD`
- [X] T010 Criar `lab/js/motor.js` com as funções puras: `veredito(opcao, contexto)`, `desenhoDe(progresso, contexto)`, `avaliar(caso, desenho, contexto)` (veredito por lacuna e lista de requisitos que falham), `perfil(caso, desenho)` (média dos seis eixos), `estrelaDesenho(...)`
- [X] T011 Criar `lab/casos/index.js` com `JOGAVEIS` (contrato caso-jogo) e `lab/js/app.js` com o roteador de fragmento (`#/`, `#/c/<id>`, `#/d/...`), carregamento do caso e da camada de jogo, e renderização vazia por rota

**Checkpoint**: /plano igual ao de antes lendo `data/cases.js`; `/lab/` abre e navega entre rotas vazias

---

## Phase 3: User Story 1 - Desenhar a arquitetura de um case (Priority: P1) 🎯 MVP

**Goal**: jogar a rodada de desenho do Encurtador e ganhar a estrela 1

**Independent Test**: num celular, jogar o Encurtador só com a rodada de desenho: 8 lacunas jogáveis, retorno a cada escolha, estrela 1 dada ou negada com motivo

### Tests for User Story 1

- [X] T012 [P] [US1] Testes de conteúdo em `lab/tests/dados.test.js`: invariantes 1 a 5, 7 (contexto base) e 10 do contrato caso-jogo
- [X] T013 [P] [US1] Testes do motor em `lab/tests/motor.test.js`: veredito base, desenho de referência atende, troca para uma opção `nao` reprova com a lacuna e o requisito certos, perfil da régua, estrela 1

### Implementation for User Story 1

- [X] T014 [US1] Escrever a camada de jogo base em `lab/casos/encurtador.js`: camadas, peças fixas, as 8 lacunas (uma por decisão, com `confere`), de 3 a 4 opções por lacuna com eixos e veredito `base` tirados do texto da decisão, e as 2 estimativas a partir de `numeros`
- [X] T015 [US1] Catálogo em `lab/js/app.js`: os 12 cases por grupo, nível, estrelas, jogável ou "em breve" com link para o case no /plano
- [X] T016 [US1] Briefing e estimativas em `lab/js/app.js`: cenário, requisitos, números; campo numérico com `inputmode="decimal"`, validação inline, faixa de fator 2, conta de referência sempre visível depois de responder
- [X] T017 [US1] Quadro em `lab/js/app.js`: camadas de cima para baixo, peças fixas e lacunas com estado (vazia, atende, ressalva, não atende), só toques
- [X] T018 [US1] Folha de opções em `lab/js/app.js`: tocar mostra o efeito na régua sem revelar a referência; "Confirmar" grava; depois de confirmar, mostra veredito, porquê, contra e quando muda (texto do case)
- [X] T019 [US1] Avaliação e estrela 1 em `lab/js/app.js` e `lab/js/motor.js`: com as 8 lacunas preenchidas, mostrar o resultado; sem "não atende", gravar a estrela 1; senão, listar requisito e lacuna que falharam

**Checkpoint**: US1 jogável de ponta a ponta e testada sozinha

---

## Phase 4: User Story 2 - Mudar o requisito e sobreviver às falhas (Priority: P1)

**Goal**: campanha de cartas como variações, modo livre e rodada de falhas; estrela 2

**Independent Test**: com um desenho fechado, cada carta muda o veredito de pelo menos uma lacuna; redesenhar volta a "atende"; falhas dão resultados diferentes para desenhos diferentes

### Tests for User Story 2

- [X] T020 [P] [US2] Ampliar `lab/tests/dados.test.js` com os invariantes 6, 7 (todos os contextos), 8 e 9 do contrato caso-jogo
- [X] T021 [P] [US2] Ampliar `lab/tests/motor.test.js`: variação começa como cópia do base, contagem de lacunas mudadas, avanço da campanha só sem "não", regras de falha (primeira que casa, padrão), estrela 2 e `concluidoEm`

### Implementation for User Story 2

- [X] T022 [US2] Escrever em `lab/casos/encurtador.js` as 7 cartas (uma por "quando muda" que muda o desenho), os vereditos por carta nas opções afetadas, a campanha com 4 cartas e as 6 falhas com regras sobre as escolhas
- [X] T023 [US2] Funções de variação, campanha e falhas em `lab/js/motor.js`: `variacao(progresso, carta)`, `mudadas(base, variacao)`, `avaliarFalhas(caso, desenho)`, `estrelaMudancas(...)`
- [X] T024 [US2] Interface da campanha em `lab/js/app.js`: carta em destaque, lacunas afetadas marcadas, "você mudou N de 8", avançar só quando tudo atende
- [X] T025 [US2] Modo livre em `lab/js/app.js`: escolha única entre "Sem carta" e cada carta, vereditos atualizados na hora sem perder escolhas
- [X] T026 [US2] Rodada de falhas em `lab/js/app.js`: um cartão por falha com aguenta, perda ou cai e a explicação; estrela 2 e `concluidoEm` gravados em `lab/js/progresso.js`

**Checkpoint**: US1 + US2 completas; o case pode ser concluído

---

## Phase 5: User Story 3 - Escrever o código dentro do componente (Priority: P2)

**Goal**: desafio de código na peça do serviço de encurtamento; estrela 3

**Independent Test**: solução correta passa; solução que sobrescreve falha no cenário de colisão; laço infinito é interrompido em até 5 s com a página respondendo

### Tests for User Story 3

- [X] T027 [P] [US3] Soluções de teste em `lab/tests/solucoes/`: `encurtador-ok.ts`, `encurtador-sobrescreve.ts`, `encurtador-sem-limite.ts`, `encurtador-math-random.ts`, `encurtador-laco.ts` (o laço infinito é testado no e2e, no navegador)
- [X] T028 [P] [US3] `lab/tests/desafio.test.js`: roda os cenários de `lab/casos/encurtador-desafio.js` no Node contra cada solução (transpilada com `lab/vendor/sucrase.js`) e confere quais passam e quais falham, com as mensagens esperadas; confere que o código inicial falha com mensagens úteis

### Implementation for User Story 3

- [X] T029 [US3] Cenários e ambiente simulado em `lab/casos/encurtador-desafio.js` (contrato desafio-runner): tabela com `putSeNaoExiste`/`get`, colisões forçadas, sorteio com semente, kit `h`
- [X] T030 [US3] Worker em `lab/js/runner-worker.js`: transpilar, carregar, exportar, rodar cenários; mensagens de erro para a pessoa por fase
- [X] T031 [US3] Desafio em `lab/js/desafio.js`: abrir dentro da peça, enunciado, CodeMirror sob demanda com recuo para `<textarea>`, rodar com tempo limite de 5 s, resultado por cenário, código salvo por desafio e "voltar ao código inicial"
- [X] T032 [US3] Ligar o selo de código da peça e a estrela 3 em `lab/js/app.js` e `lab/casos/encurtador.js` (`desafios[]`)

**Checkpoint**: três estrelas possíveis no Encurtador

---

## Phase 6: User Story 4 - Progresso, recompensas e compartilhar o desenho (Priority: P3)

**Goal**: XP, selos, progresso persistente e link do desenho em modo de leitura

**Independent Test**: jogar, recarregar e ver o progresso; abrir o link numa janela anônima e ver o mesmo desenho

### Tests for User Story 4

- [X] T033 [P] [US4] `lab/tests/link.test.js`: ida e volta para desenhos aleatórios válidos, lacuna vazia, índice fora do intervalo vira lacuna em aberto, carta desconhecida ignorada, fragmento malformado devolve `null`
- [X] T034 [P] [US4] `lab/tests/progresso.test.js`: gravação e leitura de `lab-v1`, recuo para memória quando o armazenamento lança erro, XP e selos

### Implementation for User Story 4

- [X] T035 [US4] `lab/js/link.js` conforme o contrato link-compartilhado
- [X] T036 [US4] XP e selos em `lab/js/motor.js` (regras do data-model) e cabeçalho do catálogo com XP total e selos em `lab/js/app.js`
- [X] T037 [US4] Botão "Compartilhar" (Web Share quando existir, senão copiar o link) e rota `#/d/...` em modo de leitura com "Comparar com a referência" e "Jogar este case" em `lab/js/app.js`
- [X] T038 [US4] Eventos GA4 da research R11 em `lab/js/app.js`

**Checkpoint**: lab completo para quem não usa o /plano

---

## Phase 7: User Story 5 - O lab conversa com o /plano (Priority: P3)

**Goal**: a conclusão no lab marca "Desenhei sozinho" no /plano do mesmo navegador

**Independent Test**: concluir o Encurtador no lab e ver a marca no /plano, inclusive com o /plano aberto em outra aba

### Tests for User Story 5

- [X] T039 [P] [US5] Ampliar `lab/tests/progresso.test.js` com a mescla do contrato integracao-plano (função extraída do `plano/index.html` e avaliada num `vm`): grava quando falta, não sobrescreve data existente, ignora data inválida e JSON quebrado

### Implementation for User Story 5

- [X] T040 [US5] Adicionar `mesclaLab()` em `plano/index.html`, chamada depois de `loadLocal()` em `goLocal()`, e o ouvinte de `storage` para `lab-v1` (contrato integracao-plano §2); trocar a `VERSAO` em `plano/sw.js` se ainda não trocada nesta entrega

**Checkpoint**: todas as histórias funcionando

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T041 [P] Link para o lab na página inicial em `index.html`
- [X] T042 Teste de ponta a ponta em `lab/tests/e2e.mjs`: fluxo completo do Encurtador (estimativas, desenho, campanha, falhas, desafio, compartilhar, link em contexto novo), marca no /plano em outra aba, /plano sem regressão (12 cases, contagem de cartões), em 320, 390 e 1280 px, claro e escuro, sem rolagem horizontal, sem erro no console
- [X] T043 Revisão de acessibilidade em `lab/js/app.js` e `lab/css/lab.css`: foco visível, `aria-live` no resultado, rótulos dos botões só com ícone, contraste nos dois temas
- [X] T044 Rodar o quickstart inteiro, marcar as tasks e atualizar `specs/001-system-design-lab/checklists/requirements.md` se algo mudou

---

## Dependencies & Execution Order

### Phase Dependencies

- Setup (fase 1) → Foundational (fase 2) → histórias
- US1 depende só da fase 2
- US2 depende de US1 (usa o desenho base e o quadro)
- US3 depende de US1 (a peça vive no quadro); independe de US2
- US4 depende de US1; o link fica completo com US2 (variações)
- US5 depende de US2 (`concluidoEm`) e de T004
- Polish depende de todas

### Within Each User Story

- Testes escritos antes e falhando, depois a implementação
- Conteúdo (`lab/casos/encurtador.js`) antes da interface que o mostra

### Parallel Opportunities

- T002 e T003 em paralelo
- T006 e T008 em paralelo com o resto da fase 2
- Testes marcados [P] de cada história em paralelo
- US3 (T027–T032) em paralelo com US2 depois de US1

---

## Parallel Example: User Story 3

```text
T027 soluções de teste em lab/tests/solucoes/
T028 lab/tests/desafio.test.js
(depois) T029 → T030 → T031 → T032
```

---

## Implementation Strategy

### MVP First

1. Fases 1 e 2 (inclui o /plano lendo `data/cases.js`)
2. Fase 3 (US1): parar e validar a rodada de desenho num celular

### Incremental Delivery

1. US1 → US2 (case concluível) → US3 (código) → US4 (progresso e link) → US5 (/plano)
2. Cada história validada antes da próxima; commit por fase no branch `001-system-design-lab`
3. Merge na `main` só com o aval do Paulo (pull request)

---

## Notes

- Commits por fase, mensagem em português, com as linhas de atribuição da sessão
- Conferir cada fato da AWS nas opções contra o texto do case; não inventar números novos
- A cópia do /plano como artifact no Claude não faz parte desta entrega
