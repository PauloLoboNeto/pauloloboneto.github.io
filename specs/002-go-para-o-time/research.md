# Research: Trilha "Go para o time"

## 1. Motor da trilha

- **Decision**: usar o motor genérico de trilhas (`ESTUDO.trilhas` + `renderTrilha`, `trPainel`, `trCard`), sem tela nova.
- **Rationale**: ele já tem tudo o que a spec pede: módulo atual sem data, menu de tempo (10/40/120), leituras com marca de feita, prática do tipo `apres` ("para apresentar") com passos marcáveis, bloco de ambiente (`lab`), exemplos com código e botão de copiar, e cartões a partir das perguntas. As trilhas de Concorrência e Segurança já usam o mesmo formato.
- **Alternatives considered**: uma aba própria com layout de roteiro (mais trabalho, duplicaria o motor e não ganharia os cartões); um documento separado como o "Fundamentos que não mudam" (sem progresso nem cartões).

## 2. Cartões no dia seguinte

- **Decision**: campo opcional `nasce` na trilha (dias até o primeiro cartão nascer); o código usa `T.nasce` quando existe e 7 quando não. A trilha Go usa `nasce: 1`. O texto "entram nos cartões uma semana depois" passa a vir do mesmo valor.
- **Rationale**: a apresentação é na sexta; com 7 dias, nenhum cartão nasceria antes dela. As outras trilhas não declaram `nasce`, então continuam iguais (FR-006, FR-014). O escalonamento de um dia por pergunta (`+ j`) se mantém.
- **Alternatives considered**: mudar `REV_DIAS[0]` para todos (quebra as outras trilhas); um tipo de cartão novo como o das frases de inglês (mais código e outra fila).

## 3. Exemplos "errado" e "certo"

- **Decision**: o rótulo do bloco de código pinta de vermelho quando começa com "Vulnerável" ou "Errado" e de verde quando começa com "Corrigido" ou "Certo".
- **Rationale**: a trilha de Segurança usa "Vulnerável/Corrigido"; em Go o contraste natural é "Errado/Certo". Mudança de uma expressão regular, sem efeito nos rótulos existentes.

## 4. Tempos

- **Decision**: `tempos` da trilha: 10 min (cartões), cerca de 30 min (ler e estudar), 10 a 15 min (ensaiar o bloco). Leituras apontam seções específicas para caber em 30 minutos; passos de até 15 minutos, e de até 30 no ensaio geral.
- **Rationale**: o estudo vai de domingo a quarta (SC-002: no máximo 11 horas para G-01 a G-10) e o ensaio geral fica na quinta. O validador estima os minutos de cada leitura e conta 10 minutos por passo (30 no ensaio geral).

## 5. Leituras

- **Decision**: livros de Go da biblioteca da O'Reilly que a trilha de Concorrência já cita (Learning Go 2ª ed., Concurrency in Go, Efficient Go), com capítulos conferidos no sumário oficial; fontes primárias da documentação do Go e do Fiber, o texto "Go at Google" do Rob Pike e o próprio repositório do benchmark.
- **Rationale**: o Paulo quer leitura ligada à prática e livros da biblioteca dele; as fontes primárias cobrem o que os livros não têm (Fiber v3, MVS, guia do GC, os números do benchmark).
- **Capítulos usados**: Learning Go 2ª ed. — 7 (Types, Methods, and Interfaces), 9 (Errors), 10 (Modules, Packages, and Imports), 11 (Go Tooling), 12 (Concurrency in Go), 14 (The Context); Concurrency in Go — 6 (Goroutines and the Go Runtime); Efficient Go — 5 (How Go Uses Memory Resource), 6 (Efficiency Observability), 9 (Data-Driven Bottleneck Analysis).

## 6. Números do benchmark

- **Decision**: o texto cita só números das rodadas `20261102-005118` (padrão) e `20261102-215054` (otimizada), e o `valida_trilha.py` confere cada número contra uma tabela tirada dos relatórios dessas rodadas.
- **Rationale**: FR-009 e SC-003; são os mesmos números do deck.

## 7. Fonte do conteúdo

- **Decision**: o conteúdo nasce em `specs/002-go-para-o-time/tools/trilha_go.py` e um passo de injeção o grava no `index.html`, na linha do `ESTUDO`, com `json.dumps(..., ensure_ascii=False, separators=(",", ":"))`.
- **Rationale**: editar um JSON de 1 MB numa linha à mão é frágil; o Python valida a estrutura antes de gravar e o diff do conteúdo fica legível no PR.
