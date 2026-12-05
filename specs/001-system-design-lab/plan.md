# Implementation Plan: Lab de System Design gamificado

**Branch**: `001-system-design-lab` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-system-design-lab/spec.md`

## Summary

Uma seção pública `/lab` onde a pessoa joga os cases de system design do /plano: lê o briefing, estima a carga, preenche as lacunas de um quadro de arquitetura em camadas, vê os vereditos e a régua de seis eixos, enfrenta cartas de requisito (variações tiradas do "quando muda" de cada decisão) e uma rodada de falhas, e escreve código dentro de uma peça do quadro, testado num Worker contra um ambiente simulado. Neste ciclo: o motor completo e o Encurtador de URL jogável de ponta a ponta, o conteúdo dos 12 cases movido para `data/cases.js` (lido pelo /plano e pelo lab) e a marca "Desenhei sozinho" no /plano quando o case é concluído no lab. O teste técnico do Go (fase 0) já foi feito e está em [research.md](./research.md#r1-go-no-navegador-fase-0-teste-técnico): viável, fica para um ciclo seguinte.

## Technical Context

**Language/Version**: JavaScript ES2020 em módulos nativos do navegador (sem build); os desafios aceitam TypeScript e JavaScript, transpilados no navegador pelo Sucrase.

**Primary Dependencies**: nenhuma em tempo de carga do catálogo. Sob demanda, no desafio: CodeMirror 6 e Sucrase 3.35.0, publicados junto do site em `lab/vendor/` (gerados uma vez com esbuild; ver research R2 e R3).

**Storage**: `localStorage["lab-v1"]` (progresso do lab); leitura de `lab-v1` pelo /plano; fragmento da URL para o desenho compartilhado.

**Testing**: `node --test` para o núcleo e o conteúdo; `playwright-core` com o Chrome do sistema para ponta a ponta.

**Target Platform**: navegadores atuais, celular primeiro (Safari do iPhone e Chrome), servidos como arquivos estáticos pelo GitHub Pages.

**Project Type**: página estática interativa dentro de um site estático já existente.

**Performance Goals**: catálogo abre em menos de 2 s em rede móvel (só HTML, CSS, `data/cases.js` e os módulos do lab); resultado dos testes de código em até 3 s; nenhuma tarefa longa na troca de opção.

**Constraints**: sem servidor e sem etapa de build; funciona a partir de 320 px; alvos de toque de 44 px; temas claro e escuro; execução de código interrompida aos 5 s; o /plano não pode mudar de comportamento.

**Scale/Scope**: 1 case jogável neste ciclo (8 lacunas, de 3 a 4 opções cada, 7 cartas com 4 na campanha, 6 falhas, 2 estimativas, 1 desafio), formato pronto para os outros 11.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

O arquivo `.specify/memory/constitution.md` ainda é o modelo, sem princípios ratificados. Na falta dele, valem como portões as regras de projeto do `CLAUDE.md` e do `README.md`:

| Portão | Situação |
|---|---|
| Site estático, sem build e sem bundler: HTML, CSS e JS puros | Passa. O lab é HTML, CSS e módulos ES. Os dois arquivos de `lab/vendor/` são gerados uma vez e commitados; o site não tem build (justificado em research R3). |
| Design system compartilhado em `assets/css/base.css` | Passa. O lab usa os tokens e as fontes de `base.css`; `lab/css/lab.css` só acrescenta componentes. |
| Analytics GA4 `G-SM44B38PW8` com eventos próprios | Passa (research R11). |
| Não quebrar o que já existe (/plano) | Passa com verificação: extração conferida por igualdade de JSON e testes de ponta a ponta do /plano (SC-006). |

**Re-check depois do design**: sem mudanças; nenhuma violação a justificar.

## Project Structure

### Documentation (this feature)

```text
specs/001-system-design-lab/
├── plan.md              # este arquivo
├── research.md          # Fase 0: decisões e medições
├── data-model.md        # Fase 1: entidades
├── quickstart.md        # Fase 1: como validar
├── contracts/
│   ├── caso-jogo.md            # formato e invariantes da camada de jogo
│   ├── link-compartilhado.md   # formato do link do desenho
│   ├── desafio-runner.md       # protocolo do Worker e ambiente simulado
│   └── integracao-plano.md     # data/cases.js e mescla com o /plano
├── checklists/
│   └── requirements.md
└── tasks.md             # Fase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
index.html                     # + link para /lab na página inicial
data/
└── cases.js                   # var CASES = {...}, extraído do plano/index.html
plano/
├── index.html                 # carrega ../data/cases.js; mesclaLab() no modo local
└── sw.js                      # pré-cache de ../data/cases.js; VERSAO nova
lab/
├── index.html                 # página única: catálogo, partida, desenho compartilhado
├── css/lab.css
├── js/
│   ├── app.js                 # rotas no fragmento, renderização, eventos, analytics
│   ├── motor.js               # núcleo puro: vereditos, estrelas, falhas, régua, XP, selos
│   ├── progresso.js           # lab-v1 no localStorage, com recuo para memória
│   ├── link.js                # codificar/decodificar o desenho
│   ├── desafio.js             # editor (CodeMirror sob demanda) e controle do Worker
│   └── runner-worker.js       # Worker: Sucrase, avaliação, cenários
├── casos/
│   ├── index.js               # JOGAVEIS
│   ├── encurtador.js          # camada de jogo do Encurtador
│   └── encurtador-desafio.js  # cenários e ambiente simulado do desafio
├── vendor/
│   ├── codemirror.js
│   ├── sucrase.js
│   └── README.md              # versões, licenças e como regenerar
├── tests/
│   ├── motor.test.js
│   ├── dados.test.js
│   ├── link.test.js
│   ├── progresso.test.js      # inclui a mescla do /plano
│   ├── desafio.test.js
│   ├── extracao.test.js       # data/cases.js: 12 cases, 102 decisões
│   ├── solucoes/              # soluções certas e erradas do desafio
│   └── e2e.mjs
├── package.json               # "type": "module", scripts de teste, playwright-core
└── .gitignore                 # node_modules, tests/capturas
```

**Structure Decision**: o lab fica em `lab/`, paralelo a `plano/` e `articles/`, com o núcleo sem DOM (`motor.js`, `link.js`, `progresso.js`) separado da interface para ser testado no Node. O conteúdo de jogo fica em `lab/casos/`, um arquivo por case, para que os próximos 11 entrem sem mexer no motor. O único arquivo compartilhado com o /plano é `data/cases.js`.

## Complexity Tracking

Nenhuma violação de portão.
