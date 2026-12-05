# Data Model: Lab de System Design gamificado

**Feature**: `001-system-design-lab` · **Data**: 2026-12-05

Três camadas de dados: o **case** (já existe e é compartilhado com o /plano), a **camada de jogo** (nova, um arquivo por case jogável) e o **estado da pessoa** (no navegador e no link). Os formatos exatos estão em [contracts/](./contracts/).

## Case (existente, `data/cases.js`)

O mesmo objeto que hoje está no `plano/index.html`; a forma não muda. Campos usados pelo lab:

| Campo | Uso no lab |
|---|---|
| `id`, `n`, `g`, `t`, `q`, `nivel`, `horas` | catálogo |
| `cenario`, `req[]`, `nreq[]`, `numeros[][3]` | briefing e estimativas |
| `decisoes[] { q, e, por, contra, muda }` | título da lacuna e explicação depois da escolha (FR-009) |
| `falhas[][2]` | título e texto-base da rodada de falhas |
| `grupos[]` (no topo) | agrupamento do catálogo |
| `metodo.regua`, `metodo.aviso` | texto da régua e aviso sobre os fatos da AWS |

## Camada de jogo do case (nova, `lab/casos/<id>.js`)

```text
CasoJogo
├── id            = Case.id ("encurtador")
├── requisitos[]  { id, t }                        rótulos curtos dos requisitos, usados nos vereditos
├── versao        inteiro; sobe quando a ordem ou a quantidade de opções muda (link compartilhado)
├── camadas[]     { id, t }                        ordem visual do quadro, de cima para baixo
├── pecas[]       { id, camada, t, sub, desafio? } peças fixas (não são decisões), ex.: "API Gateway"
├── lacunas[]     Lacuna (uma por decisão do case)
├── cartas[]      Carta
├── campanha[]    ids de Carta, na ordem da campanha
├── falhas[]      Falha
├── estimativas[] Estimativa
├── selos[]       Selo
└── desafios[]    Desafio (ver Desafio)
```

### Lacuna

| Campo | Tipo | Regra |
|---|---|---|
| `id` | string | único no case; curto (`codigo`, `banco`) |
| `decisao` | inteiro | índice em `Case.decisoes` |
| `confere` | string | início de `Case.decisoes[decisao].q`; um teste falha se não bater (pega reordenação no /plano) |
| `camada` | string | um `camadas[].id` |
| `rotulo` | string | texto curto que aparece no quadro ("Id do link") |
| `opcoes` | Opcao[] | de 3 a 4 (FR-006); exatamente uma com `ref: true` |

### Opcao

| Campo | Tipo | Regra |
|---|---|---|
| `id` | string | único na lacuna |
| `t` | string | título curto (cabe no quadro em 320 px) |
| `d` | string | uma frase do que a opção faz |
| `ref` | booleano | resposta de referência do case no contexto base |
| `eixos` | `{ lat, cons, disp, custo, oper, dep }` | inteiros de -2 a +2 (FR-007); positivo é melhor para quem usa |
| `v` | `{ [contexto]: Veredito }` | `base` obrigatório; uma chave por carta que muda esta opção |

**Veredito** = `[nivel, motivo, requisito?]` com `nivel` em `atende`, `ressalva` ou `nao`; `requisito` é o id de um item de `requisitos` (o que a escolha fere) e aparece na avaliação. Sem a chave da carta ativa, vale o `base`.

### Carta

| Campo | Tipo | Regra |
|---|---|---|
| `id` | string | começa com `c-` |
| `t` | string | o requisito novo, em uma frase |
| `de` | inteiro | índice da decisão cujo "quando muda" originou a carta |
| `afeta` | string[] | lacunas cujo veredito muda; um teste confere que pelo menos uma opção de cada lacuna listada tem veredito diferente do `base` (FR-011, SC-003) |

Regra de solução: em todo contexto (base e cada carta), cada lacuna tem pelo menos uma opção com veredito diferente de `nao`.

### Falha

| Campo | Tipo | Regra |
|---|---|---|
| `id` | string | único |
| `de` | inteiro | índice em `Case.falhas` (título e texto-base) |
| `regras` | `{ se: { [lacuna]: string[] }, r, m }[]` | avaliadas em ordem; casa quando cada lacuna citada tem uma das opções listadas |
| `padrao` | `{ r, m }` | quando nenhuma regra casa |

`r` em `aguenta`, `perda` ou `cai`. Pelo menos duas falhas do case têm resultados diferentes para desenhos diferentes (FR-014).

### Estimativa

| Campo | Tipo | Regra |
|---|---|---|
| `id` | string | |
| `p` | string | a pergunta ("Redirecionamentos por segundo no pico") |
| `ref` | número | resposta de referência |
| `un` | string | unidade exibida |
| `conta` | string[] | a conta passo a passo |
| `de` | inteiro | linha de `Case.numeros` que embasa a conta |
| `premissas` | string[] | o que a pessoa precisa saber para estimar, mostrado antes da resposta |

Boa quando `ref / 2 <= resposta <= ref * 2` (FR-004).

### Selo

`{ id, t, d, quando }`, com `quando` entre: `estimativas-todas-boas`, `desenho-de-primeira` (estrela 1 sem nenhuma troca depois de confirmar), `sobreviveu` (nenhuma falha `perda` nem `cai`), `minimo` (todas as cartas resolvidas mudando no máximo uma lacuna cada), `codigo-de-primeira` (desafio aprovado na primeira execução).

### Desafio

| Campo | Tipo | Regra |
|---|---|---|
| `id` | string | único no lab (`encurtador-criar-link`) |
| `peca` | string | `pecas[].id` onde o selo de código aparece |
| `titulo`, `enunciado` | string | o enunciado explica a assinatura e o ambiente simulado |
| `inicial` | string | código inicial em TypeScript que compila e falha nos testes com mensagem útil |
| `funcao` | string | nome exportado que os testes chamam (`criarLink`) |
| `cenarios` | módulo | arquivo com os cenários de teste, carregado só dentro do Worker |

## Estado da pessoa (`localStorage["lab-v1"]`)

```text
Progresso
├── v          1
├── selos      { ["<caseId>:<seloId>"]: "AAAA-MM-DD" }
└── cases      { [caseId]: ProgressoCase }

ProgressoCase
├── versao        CasoJogo.versao com que as escolhas foram feitas
├── estimativas   { [estimativaId]: número }
├── base          { [lacunaId]: opcaoId }               desenho base
├── variacoes     { [cartaId]: { [lacunaId]: opcaoId } } só o que mudou em relação ao base
├── campanha      inteiro: quantas cartas da campanha já foram resolvidas
├── falhasVistas  booleano
├── estrelas      { desenho?: data, mudancas?: data, codigo?: data }
├── trocas        inteiro: trocas depois de confirmar (selo desenho-de-primeira)
├── primeira      { [lacunaId]: nível } veredito da primeira confirmação no base (XP)
├── execucoes     inteiro: execuções do desafio (selo codigo-de-primeira)
├── codigo        { [desafioId]: string }
└── concluidoEm   "AAAA-MM-DD" quando desenho e mudancas existem (lido pelo /plano)
```

### Transições de um case

```text
novo → briefing → estimativas → desenho ─(todas as lacunas sem "nao")→ estrela 1
estrela 1 → campanha (carta k: variação começa como cópia do base; avança quando não há "nao")
campanha completa → falhas ─(nenhuma "cai")→ estrela 2 + concluidoEm
qualquer momento → desafio ─(todos os cenários passam)→ estrela 3
```

O XP não é guardado: sai do estado (estimativas boas, primeira confirmação de cada lacuna, cartas resolvidas, estrelas e selos), então nunca conta em dobro. Uma estrela conquistada não se perde quando a pessoa troca escolhas depois (caso de borda da spec). `concluidoEm` é gravado uma vez e não muda.

## Desenho compartilhado (link)

Escolhas do base e das variações codificadas no fragmento; ver [contracts/link-compartilhado.md](./contracts/link-compartilhado.md). Não carrega código, estimativas nem progresso.

## Mescla no /plano

Ao carregar no modo local, e a cada evento `storage` de `lab-v1`: para cada `caseId` com `concluidoEm` e sem `S.estudo.cases.sozinho[caseId]`, gravar `sozinho[caseId] = concluidoEm` e salvar. Ver [contracts/integracao-plano.md](./contracts/integracao-plano.md).
