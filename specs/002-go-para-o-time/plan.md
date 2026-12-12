# Implementation Plan: Trilha "Go para o time" no /plano

**Branch**: `002-go-para-o-time` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-go-para-o-time/spec.md`

## Summary

Uma quinta trilha de aprofundamento no app /plano, "Go para o time", com 11 módulos que acompanham os blocos da apresentação de sexta-feira (18/12): por que Go e o benchmark, Go para quem vem de Java, erros, goroutines, concorrência, Fiber, toolchain e dependências, observabilidade, CPU e memória, boas e más práticas e o ensaio geral. A trilha usa o motor genérico que já atende Kafka, Concorrência, Segurança e Inglês (`ESTUDO.trilhas` + `renderTrilha`), então a maior parte do trabalho é conteúdo. As mudanças de código são pequenas e opcionais por trilha: o prazo de nascimento dos cartões passa a ser configurável (`nasce`, padrão 7 dias; 1 dia na trilha Go) e os exemplos de código aceitam os rótulos "Errado" e "Certo" além de "Vulnerável" e "Corrigido".

## Technical Context

**Language/Version**: HTML, CSS e JavaScript ES5 sem build, no estilo do `plano/index.html` (funções, `var`, concatenação de strings)

**Primary Dependencies**: nenhuma nova; o app usa só o que já está no arquivo (motor de trilhas, cartões de Leitner, backup)

**Storage**: `localStorage` do navegador, no mesmo documento de estado do app (`S.estudo.go`, com `lidos`, `passos`, `mods` e `foco`; cartões em `S.estudo.rev.cards` com chaves `go:<módulo>:<pergunta>`)

**Testing**: validação dos dados da trilha em Python (estrutura, tamanhos, números do benchmark contra o repositório) e teste de ponta a ponta em Chromium sem interface (Playwright), abrindo a aba Go, marcando progresso e conferindo os cartões e as outras abas

**Target Platform**: GitHub Pages; celular (375 a 430 px) e computador; instalável e offline pelo service worker

**Project Type**: site estático com um app de página única (`plano/index.html`)

**Performance Goals**: a aba abre tão rápido quanto as outras trilhas; o arquivo cresce no máximo cerca de 120 KB

**Constraints**: sem build e sem dependência nova; o JSON de `ESTUDO` continua numa linha só; a versão do service worker muda a cada publicação; nenhum comportamento das outras trilhas muda

**Scale/Scope**: 11 módulos, cerca de 15 leituras, 40 perguntas, 35 passos de ensaio; até 11 horas de estudo de domingo a quarta e até 2 horas de ensaio geral na quinta

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

O arquivo `.specify/memory/constitution.md` ainda é o modelo, sem princípios ratificados. Valem as regras do `CLAUDE.md` e as convenções do próprio /plano:

| Regra | Como o plano atende |
|---|---|
| Site estático, sem build nem bundler | Conteúdo e código entram no `plano/index.html`, como as outras trilhas |
| Fluxo SpecKit (spec → plan → tasks → implement) | Este ciclo segue o fluxo, na branch `002-go-para-o-time`, com PR para a `main` |
| Versão do service worker a cada mudança | `plano/sw.js` ganha uma `VERSAO` nova |
| Não quebrar o que existe | O prazo dos cartões continua 7 dias sem o campo `nasce`; o teste de ponta a ponta abre todas as abas |

**Resultado**: passa. Sem violações a justificar.

## Project Structure

### Documentation (this feature)

```text
specs/002-go-para-o-time/
├── plan.md              # Este arquivo
├── research.md          # Decisões (fase 0)
├── data-model.md        # Entidades e estado salvo (fase 1)
├── quickstart.md        # Como validar de ponta a ponta (fase 1)
├── contracts/
│   └── trilha.md        # O formato de uma trilha que o motor consome
├── checklists/
│   └── requirements.md
└── tasks.md             # Fase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
plano/
├── index.html           # aba "Go", lista de abas, rota #go, ESTUDO.trilhas.go,
│                        # T.nasce nos cartões, rótulos Errado/Certo nos exemplos
└── sw.js                # nova VERSAO

specs/002-go-para-o-time/tools/
├── trilha_go.py         # fonte do conteúdo da trilha (dados) e injeção no index.html
├── valida_trilha.py     # checa estrutura, tempos e números do benchmark
└── e2e_trilha.js        # teste de ponta a ponta no Chromium
```

**Structure Decision**: o conteúdo é escrito como dados em Python (`trilha_go.py`), que gera o objeto da trilha e o injeta em `ESTUDO.trilhas` no `index.html`, logo depois da trilha de Segurança. Assim o texto longo fica legível e revisável no PR, e o arquivo publicado continua igual em formato ao das outras trilhas. As ferramentas ficam na pasta da spec, fora do que o site serve.

## Complexity Tracking

Sem violações.
