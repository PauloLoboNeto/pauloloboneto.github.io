# Tasks: Trilha "Go para o time" no /plano

**Input**: Design documents from `/specs/002-go-para-o-time/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/trilha.md, quickstart.md

**Tests**: a spec pede validação dos números do benchmark (SC-003) e ausência de regressão (SC-005), então há um validador de dados e um teste de ponta a ponta.

**Organization**: tarefas agrupadas por história de usuário; o conteúdo dos módulos (US1 e US2) mora no mesmo arquivo de dados, por isso a maioria não é paralelizável.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Criar a pasta de ferramentas em specs/002-go-para-o-time/tools/ com o esqueleto de trilha_go.py (cabeçalho da trilha, lista vazia de módulos, função de injeção no plano/index.html logo depois da trilha "seguranca")
- [X] T002 [P] Criar specs/002-go-para-o-time/tools/valida_trilha.py que lê o ESTUDO do plano/index.html e checa o formato do contrato (contracts/trilha.md), ids únicos, 3 a 5 perguntas (exceto G-11), até 4 passos, até 11 h para G-01 a G-10 e até 2 h para o G-11, e a tabela de números do benchmark

## Phase 2: Foundational (motor)

- [X] T003 Em plano/index.html, fazer revElegiveis usar T.nasce (padrão 7) no prazo dos cartões de trilha
- [X] T004 Em plano/index.html, fazer o texto "Perguntas · entram nos cartões ..." do trCard refletir T.nasce ("no dia seguinte" quando 1)
- [X] T005 Em plano/index.html, fazer trExemplos pintar rótulos "Errado" (ruim) e "Certo" (bom), além de "Vulnerável" e "Corrigido"
- [X] T006 Em plano/index.html, adicionar a aba Go: link #go depois de Segurança, "go" nas listas de abas de render() e da leitura do location.hash, e o comentário de layout no topo do arquivo

**Checkpoint**: o motor aceita uma trilha nova com cartões no dia seguinte, sem mudar as existentes.

## Phase 3: User Story 1 - Estudar cada bloco no tempo que tiver (P1) 🎯 MVP

**Goal**: a aba Go com 11 módulos completos (pergunta, Na apresentação, conceitos, Por baixo dos panos, exemplos, leituras e perguntas).

**Independent Test**: abrir #go, escolher os três tempos, marcar uma leitura e um passo, recarregar e ver o progresso.

- [X] T007 [US1] Escrever em specs/002-go-para-o-time/tools/trilha_go.py o cabeçalho da trilha: id, nome, pref "go", quando, título, sub, intro com o ritmo sugerido até sexta, rot, tempos (10 min, 30 min, 10 a 15 min), tempoTxt e nasce 1
- [X] T008 [US1] Escrever G-01 a G-03 (por que Go e o benchmark; Go para quem vem de Java; erros) em specs/002-go-para-o-time/tools/trilha_go.py
- [X] T009 [US1] Escrever G-04 a G-06 (goroutines e o agendador; concorrência na prática; Fiber) em specs/002-go-para-o-time/tools/trilha_go.py
- [X] T010 [US1] Escrever G-07 a G-10 (toolchain e dependências; observabilidade; CPU, memória e tuning; boas e más práticas e perguntas difíceis) em specs/002-go-para-o-time/tools/trilha_go.py
- [X] T011 [US1] Rodar a injeção e o validador (valida_trilha.py) até passar, gravando a trilha em plano/index.html

**Checkpoint**: a trilha abre e funciona com 10 módulos; o MVP já serve para estudar.

## Phase 4: User Story 2 - Ensaiar bloco a bloco e de ponta a ponta (P1)

**Goal**: cada módulo com a prática "para apresentar" (slides, demo, comandos, tempo) e o G-11, ensaio geral.

**Independent Test**: abrir cada módulo e conferir passos de até 15 minutos com slides e comandos; abrir o G-11 e ver a agenda cronometrada e o plano B.

- [X] T012 [US2] Conferir e completar a prática (pratica.passos, meca, pronto) de G-01 a G-10 com os números de slide do deck e os comandos do README do go-bff-demo, em specs/002-go-para-o-time/tools/trilha_go.py
- [X] T013 [US2] Escrever G-11, o ensaio geral para quinta-feira (agenda, cortes se atrasar, véspera, perguntas difíceis), em specs/002-go-para-o-time/tools/trilha_go.py
- [X] T014 [US2] Conferir os números do benchmark do texto contra os relatórios das rodadas 20261102-005118 e 20261102-215054 com valida_trilha.py

## Phase 5: User Story 3 - Cartões no dia seguinte (P2)

**Goal**: perguntas de um módulo concluído viram cartões no dia seguinte, com filtro "Go".

**Independent Test**: estado simulado com G-01 concluído ontem → cartão go:G-01:0 vencido; módulo de Concorrência concluído ontem → nenhum cartão vencido.

- [X] T015 [US3] Atualizar em plano/index.html os textos que listam as trilhas e o prazo dos cartões (cabeçalho da aba Cartões, mensagem de "Ainda não há cartões" e comentários do motor) para incluir a trilha Go e o dia seguinte

## Phase 6: User Story 4 - Ambiente da demo (P3)

**Goal**: bloco "O laboratório: o ambiente de todos os módulos" com os comandos do go-bff-demo.

**Independent Test**: os comandos existem no Makefile/README do go-bff-demo e cada bloco tem "Copiar".

- [X] T016 [US4] Escrever o campo lab (intro e blocos de comandos: preparar, subir, carga, demos, voltar ao estado limpo) em specs/002-go-para-o-time/tools/trilha_go.py

## Phase 7: Polish & Cross-Cutting

- [X] T017 Trocar a VERSAO do cache em plano/sw.js
- [X] T018 [P] Escrever specs/002-go-para-o-time/tools/e2e_trilha.js (cenários do quickstart.md) e rodá-lo em Chromium a 390 px, conferindo todas as abas sem erro no console
- [X] T019 Revisar a aba Go em capturas de tela (celular, claro e escuro) e corrigir o que quebrar
- [X] T020 Commit na branch 002-go-para-o-time, push e PR para a main

## Dependencies & Execution Order

- Setup (T001–T002) → Foundational (T003–T006) → US1 (T007–T011) → US2 (T012–T014) → US3 (T015) e US4 (T016) → Polish (T017–T020).
- T002 e T018 são independentes do conteúdo e podem ser escritos em paralelo.
- US3 depende só do motor (T003–T004) e de haver perguntas (US1).

## Implementation Strategy

1. MVP: Setup, motor e US1 (a trilha com 10 módulos estudáveis).
2. Depois US2 (ensaios e G-11), que é o que leva à sexta.
3. US3 e US4 fecham a revisão espaçada e o ambiente.
4. Polish: cache, teste de ponta a ponta, capturas e PR.

---

## Ajuste depois do merge: Actuator e repositório da demo (13/12)

O código da demo foi para <https://github.com/PauloLoboNeto/golang-bff>, com `/info` e `/loglevel` na porta 6060.

- [X] T021 [US1] Em specs/002-go-para-o-time/tools/trilha_go.py, acrescentar ao G-08 a comparação com o Actuator do Spring (parágrafo, conceito, pergunta e passo do ensaio), corrigir o exemplo do rótulo da rota (`GET /v1/clientes/:id/home`) e citar o Actuator no G-10
- [X] T022 [US4] Trocar o zip pelo repositório golang-bff no campo lab (clone, `make setup`, `/info`, `make info`, `make log-debug`, `make log-info`)
- [X] T023 Reinjetar, rodar valida_trilha.py e e2e_trilha.js, e trocar a VERSAO do plano/sw.js
