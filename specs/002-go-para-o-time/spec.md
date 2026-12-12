# Feature Specification: Trilha "Go para o time" no /plano

**Feature Branch**: `002-go-para-o-time`

**Created**: 2026-12-12

**Status**: Draft

**Input**: User description: "Trilha \"Go para o time\" no app /plano: conteúdo de estudo para preparar, durante a semana, a apresentação de 60 minutos sobre Go para devs júnior, pleno e sênior (benchmark java_vt-vs-golang, Go para quem vem de Java, erros, goroutines e concorrência, Fiber, toolchain e dependências, observabilidade, CPU/memória/tuning, boas e más práticas e ensaio geral), no mesmo formato das trilhas existentes (módulos com Por baixo dos panos, leituras da O'Reilly e fontes primárias, perguntas que viram cartões e prática do tipo apresentação), com os cartões nascendo no dia seguinte para caber na semana."

## User Scenarios & Testing *(mandatory)*

Quem usa é o Paulo, sozinho, no celular ou no computador, nos seis dias entre hoje (sábado, 12/12) e a apresentação (sexta, 18/12). Ele vai apresentar Go para times de júnior, pleno e sênior em 60 minutos (50 de conteúdo e 10 de perguntas), com três demos ao vivo de um BFF em Fiber e os números do benchmark que ele fez. Ele estuda nos intervalos que tiver: às vezes 10 minutos, às vezes 40, às vezes uma hora; e não quer o estudo preso a datas.

### User Story 1 - Estudar cada bloco da apresentação no tempo que tiver (Priority: P1)

O Paulo abre a aba Go do /plano e vê o módulo atual: o bloco da apresentação que ele está preparando, com a pergunta que o bloco responde, o que a plateia precisa levar, os conceitos e uma explicação de como a coisa funciona por baixo, usando o mesmo BFF da demo e os números do benchmark. Escolhe quanto tempo tem e o app mostra só o que cabe: em 10 minutos, os cartões; em cerca de 30, a próxima leitura (as seções certas de um capítulo da biblioteca da O'Reilly ou uma fonte primária, com o trecho em que focar); em 10 a 15 minutos, o próximo passo do ensaio. Marca o que fez e, no dia seguinte, o app continua de onde parou.

**Why this priority**: É o que transforma a apresentação montada em domínio do assunto. Sem isso, o Paulo apresenta slides que outra pessoa escreveu; com isso, ele entende cada afirmação e cada número.

**Independent Test**: Abrir a aba Go num celular, escolher cada uma das três durações, ler o módulo G-01, marcar uma leitura e um passo, recarregar a página e ver que o progresso continua e o próximo item mudou.

**Acceptance Scenarios**:

1. **Given** o Paulo nunca abriu a trilha, **When** abre a aba Go, **Then** vê o título da trilha, a introdução, o progresso zerado, o módulo atual G-01 aberto e a lista de todos os módulos na ordem da apresentação.
2. **Given** o módulo atual tem leituras pendentes, **When** ele escolhe 30 minutos, **Then** vê só a próxima leitura, com o link e o foco, e um botão para marcá-la como feita.
3. **Given** as leituras do módulo estão feitas, **When** ele escolhe 10 a 15 minutos, **Then** vê só o próximo passo do ensaio daquele bloco, com o que mostrar e o que falar.
4. **Given** ele terminou todos os passos, **When** marca o módulo como concluído, **Then** o próximo módulo vira o atual, sem data marcada.
5. **Given** ele quer pular para outro bloco, **When** toca em "Estudar este módulo agora" num módulo que não é o atual, **Then** esse módulo vira o foco até ser concluído.

---

### User Story 2 - Ensaiar a apresentação bloco a bloco e de ponta a ponta (Priority: P1)

Cada módulo fecha com um roteiro de ensaio do bloco: quais slides, qual demo, quais comandos rodar, o que falar e quanto tempo o bloco tem na agenda. Os passos pedem que ele explique em voz alta sem olhar os slides, rode a demo no próprio computador e responda às perguntas difíceis que a plateia pode fazer. O último módulo é o ensaio geral, para a quinta-feira: a apresentação inteira cronometrada, com as três demos e o plano B.

**Why this priority**: A apresentação é a entrega. Saber o conteúdo não basta se o bloco estourar o tempo ou a demo falhar na frente do time.

**Independent Test**: Abrir qualquer módulo e verificar que a prática tem passos curtos (até 15 minutos cada; no ensaio geral, até 30), que cita os números dos slides e os comandos da demo, e que o módulo final pede o ensaio completo com tempo por bloco.

**Acceptance Scenarios**:

1. **Given** um módulo de bloco com demo (concorrência, observabilidade ou CPU e memória), **When** ele abre a prática, **Then** vê os comandos exatos da demo, o resultado esperado e o que fazer se não aparecer.
2. **Given** o módulo do benchmark, **When** ele abre a explicação, **Then** os números de vazão, memória, CPU e startup batem com os do repositório do benchmark, e o roteiro diz o limite do cenário (só espera de I/O).
3. **Given** o módulo de ensaio geral, **When** ele abre a prática, **Then** vê a agenda com o tempo de cada bloco, o que cortar se atrasar e a lista do que preparar na véspera.

---

### User Story 3 - Fixar com cartões que nascem no dia seguinte (Priority: P2)

Quando ele conclui um módulo da trilha Go, as perguntas do módulo viram cartões de revisão a partir do dia seguinte, na mesma aba Cartões das outras trilhas, com o filtro "Go". Ele escreve a resposta antes de ver a do material; acertou, o cartão volta mais tarde; errou, volta logo. Assim ele revisa durante a própria semana de preparação, e não só depois da apresentação.

**Why this priority**: É o estudo profundo que ele pediu (recuperação ativa e espaçada), mas a trilha já tem valor sem os cartões.

**Independent Test**: Concluir um módulo, avançar a data do aparelho em um dia (ou simular) e ver os cartões do módulo vencidos na aba Cartões, filtráveis por "Go"; conferir que os cartões das outras trilhas continuam nascendo depois de uma semana.

**Acceptance Scenarios**:

1. **Given** ele concluiu o G-03 hoje, **When** abre a aba Cartões amanhã, **Then** vê o primeiro cartão do G-03 vencido e os outros nascendo um por dia.
2. **Given** ele concluiu um módulo de outra trilha, **When** abre os cartões, **Then** os dela continuam nascendo uma semana depois, como antes.
3. **Given** a aba Cartões, **When** ele toca no filtro "Go", **Then** vê só os cartões da trilha Go.

---

### User Story 4 - Montar o ambiente da demo uma vez (Priority: P3)

A trilha tem um bloco "O laboratório: o ambiente de todos os módulos" com os comandos para preparar o projeto da demo no computador dele (dependências, testes, subir a stack, gerar carga) e para voltar ao estado limpo entre ensaios.

**Why this priority**: Evita que cada módulo repita a preparação, mas as explicações e as leituras funcionam sem o ambiente.

**Independent Test**: Abrir o bloco do ambiente e conferir que cada comando tem botão de copiar e corresponde a um alvo do Makefile do projeto da demo.

**Acceptance Scenarios**:

1. **Given** o bloco do ambiente, **When** ele toca em "Copiar" num comando, **Then** o comando vai para a área de transferência.
2. **Given** os comandos do ambiente, **When** comparados ao README do projeto da demo, **Then** todos existem lá com o mesmo nome.

---

### Edge Cases

- O Paulo estuda fora de ordem: pode abrir qualquer módulo, marcar leituras e passos dele e concluí-lo; o módulo atual passa a ser o primeiro não concluído.
- Ele desmarca um módulo concluído: os cartões daquele módulo deixam de ser elegíveis, como nas outras trilhas.
- Ele usa o app offline: a aba Go abre do cache depois da primeira visita com a versão nova.
- Ele restaura um backup antigo, de antes da trilha existir: a aba Go aparece com o progresso zerado e nada das outras trilhas muda.
- Um link de leitura da O'Reilly exige login: o link abre a página do livro e o foco diz o trecho; a trilha não depende de o link abrir sem login.
- Ele conclui vários módulos no mesmo dia: os cartões nascem escalonados, um por dia por pergunta, sem lotar a fila de um dia só.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O /plano MUST ganhar uma aba "Go", ao lado das outras trilhas, acessível pela barra de abas e por link direto (#go).
- **FR-002**: A trilha MUST ter 11 módulos, na ordem da apresentação: por que Go e o benchmark; Go para quem vem de Java; erros; goroutines e o agendador; concorrência na prática; Fiber; toolchain e dependências; observabilidade; CPU, memória e tuning; boas e más práticas com as perguntas difíceis; e o ensaio geral.
- **FR-003**: Cada módulo MUST trazer a pergunta que ele responde, o que a plateia precisa levar ("Na apresentação"), os conceitos e uma explicação "Por baixo dos panos" de dois a quatro parágrafos, usando o BFF da demo e, quando couber, os números do benchmark.
- **FR-004**: Cada módulo MUST ter pelo menos uma leitura de livro da biblioteca da O'Reilly ou uma fonte primária (documentação oficial, texto de engenharia ou o repositório do benchmark), com o trecho em que focar; no total, a trilha MUST usar os livros de Go que ele já tem acesso.
- **FR-005**: Cada módulo, exceto o ensaio geral, MUST ter de 3 a 5 perguntas para responder sem consultar.
- **FR-006**: As perguntas de um módulo concluído da trilha Go MUST virar cartões a partir do dia seguinte, escalonados um por dia; as outras trilhas MUST continuar com o prazo de uma semana.
- **FR-007**: Cada módulo MUST fechar com uma prática do tipo "para apresentar", com passos de até 15 minutos (no ensaio geral, até 30) que citam os slides, a demo e os comandos daquele bloco, e com o critério de "está pronto quando".
- **FR-008**: Os módulos com conteúdo de código (Java x Go, erros, concorrência, Fiber, más práticas) MUST mostrar exemplos com o jeito errado e o certo, marcados visualmente como tal.
- **FR-009**: Todo número do benchmark citado na trilha MUST bater com as rodadas `20261102-005118` (padrão) e `20261102-215054` (otimizada) do repositório `java_vt-vs-golang`.
- **FR-010**: A trilha MUST ter um bloco de ambiente com os comandos do projeto da demo, cada um com botão de copiar.
- **FR-011**: O progresso MUST ficar salvo no navegador e entrar no backup, como nas outras trilhas, sem datas obrigatórias.
- **FR-012**: A aba Cartões MUST oferecer o filtro "Go" e contar os cartões da trilha nas estatísticas.
- **FR-013**: Depois da primeira visita com a nova versão, a aba Go MUST abrir sem internet.
- **FR-014**: Nenhuma aba, trilha, cartão ou dado salvo que já existe MUST mudar de comportamento, exceto pelos textos que listam as trilhas.
- **FR-015**: Todo o texto MUST estar em português do Brasil, no tom das outras trilhas.

### Key Entities

- **Trilha Go**: o conjunto de módulos, com título, introdução, rótulos próprios ("Na apresentação") e o bloco de ambiente.
- **Módulo**: um bloco da apresentação; tem pergunta, o que a plateia leva, conceitos, explicação, exemplos, leituras, perguntas e prática.
- **Leitura**: um capítulo de livro ou uma fonte primária, com link, trecho em que focar e marca de feita.
- **Prática de apresentação**: o roteiro de ensaio do bloco, com passos marcáveis, o que entregar e quando está pronto.
- **Cartão**: uma pergunta de um módulo concluído, com o estado da revisão espaçada; nasce no dia seguinte na trilha Go.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Cada próximo item que o app oferece cabe no tempo escolhido: cartões em 10 minutos, uma leitura em cerca de 30 e um passo de ensaio em até 15 (até 30 no ensaio geral).
- **SC-002**: Os módulos de estudo (G-01 a G-10) cabem de domingo a quarta: no máximo 11 horas, somando leituras e passos. O ensaio geral (G-11) cabe na quinta, em até 2 horas.
- **SC-003**: 100% dos números do benchmark citados na trilha batem com o repositório.
- **SC-004**: Os cartões de um módulo concluído aparecem no dia seguinte, e os das outras trilhas continuam a nascer em uma semana.
- **SC-005**: Nenhuma regressão nas outras abas: as trilhas existentes, os cartões e o backup se comportam como antes da mudança.
- **SC-006**: Depois do ensaio geral, o Paulo consegue fazer a apresentação inteira em 60 minutos, com margem de 3 minutos para mais ou para menos.

## Assumptions

- A apresentação é na sexta-feira, 18/12/2026. O Paulo quer terminar o estudo na quarta-feira (16/12): a trilha sugere G-01 a G-03 no domingo, G-04 e G-05 na segunda, G-06 e G-07 na terça e G-08 a G-10 na quarta, com o ensaio geral na quinta, mas não marca datas: o módulo atual espera onde parou. Depois da apresentação, a trilha continua útil como revisão.
- O projeto da demo (`go-bff-demo`) está no computador dele, a partir do zip entregue; a trilha não depende de ele estar no GitHub.
- Os livros de Go da O'Reilly usados são os que a trilha de Concorrência já cita, em inglês: Learning Go, 2ª edição (Bodner), Concurrency in Go (Cox-Buday) e Efficient Go (Płotka).
- O deck de slides e o README do projeto da demo são a referência para os números de slide e os comandos.
- O progresso fica no mesmo navegador, como no resto do /plano; não há conta nem sincronização nova.
- O tom e a estrutura seguem as trilhas de Concorrência e Segurança, que já usam a prática do tipo "para apresentar".
