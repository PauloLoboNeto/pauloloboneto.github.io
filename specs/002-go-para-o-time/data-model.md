# Data Model: Trilha "Go para o time"

## Trilha (`ESTUDO.trilhas.go`)

| Campo | Tipo | Regra |
|---|---|---|
| `id` | texto | `"go"`; igual à chave e ao `#go` da aba |
| `nome` | texto | `"Go"`; aparece no filtro dos cartões |
| `pref` | texto | `"go"`; prefixo das chaves dos cartões, único entre as trilhas (`k`, `cc`, `sg`, `en`) |
| `quando`, `titulo`, `sub` | texto | cabeçalho da aba |
| `intro` | lista de parágrafos | inclui o ritmo sugerido até sexta, sem datas obrigatórias |
| `rot` | objeto | rótulos próprios: `prod` = "Na apresentação", `tpasso`, `p40`, e os novos `amb` e `ambs` (título e subtítulo do ambiente da demo) e `ex` ("Exemplos") |
| `tempos` | lista de 3 `[chave, rótulo, nome]` | chaves fixas `"10"`, `"40"`, `"120"` |
| `tempoTxt` | texto | explica o menu de tempo |
| `nasce` | número | `1`; dias até o primeiro cartão de um módulo concluído |
| `lab` | `{intro, blocos: [[título, comandos]]}` | o ambiente da demo; cada bloco tem botão de copiar |
| `mods` | lista de 11 módulos | na ordem da apresentação |

## Módulo

| Campo | Regra |
|---|---|
| `id` | `G-01` a `G-11`, únicos |
| `g` | grupo (bloco da agenda) |
| `t`, `q` | título e pergunta do módulo |
| `prod` | o que a plateia precisa levar (rótulo "Na apresentação") |
| `conceitos` | uma frase com os conceitos, separados por ponto e vírgula |
| `dentro` | 2 a 4 parágrafos de "Por baixo dos panos" |
| `exemplos` | opcional; `{t, txt, cod: [[rótulo, código]]}`; rótulos "Errado"/"Certo" pintam o bloco |
| `resolver` | opcional; parágrafos de "Como resolver" |
| `leituras` | 1 a 3; cada uma `[chave, tipo, título, url, foco, rótulo, livro, original]` |
| `perguntas` | 3 a 5 (o G-11 pode não ter) |
| `pratica` | `{tipo: "ensaio", t, contexto, passos[], meca, pronto[]}`; até 4 passos. O tipo novo `ensaio` (título "O ensaio · ", "Ao final, você tem:") entra em TR_TIPOS, porque o `apres` da Segurança fala do que "o time leva" e aqui quem ensaia é você |

### Leitura

- `chave`: `go:<livro>:<capítulo>` ou `go:<site>`; única dentro da trilha.
- `tipo`: `lgo`, `cig`, `effgo` (livros) ou `site`, `post` (fontes primárias, contam como "original").
- `original`: `false` em inglês; o app mostra "(em inglês)" nos livros.

## Estado salvo (`S.estudo.go`)

| Campo | Conteúdo |
|---|---|
| `lidos` | `{chave da leitura: data}` |
| `passos` | `{"G-0N:i": data}` |
| `mods` | `{"G-0N": data de conclusão}` |
| `foco` | id do módulo escolhido com "Estudar este módulo agora" |

## Cartão

- Chave `go:G-0N:j`; nasce em `data de conclusão + nasce + j` dias.
- Depois de nascer segue o ciclo de Leitner comum (caixas de 3, 8 e 20 semanas; erro volta em 3 dias).
- Desmarcar o módulo tira os cartões dele da lista de elegíveis, como nas outras trilhas.
