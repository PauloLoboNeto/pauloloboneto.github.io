# Feature Specification: Lab de System Design gamificado

**Feature Branch**: `001-system-design-lab`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Lab de System Design gamificado no GitHub Pages: seção pública /lab onde a pessoa joga os 12 cases de system design já mapeados no /plano. Em cada case, lê cenário e requisitos, estima a carga, preenche lacunas de um quadro de arquitetura escolhendo componentes/abordagens (opções derivadas das decisões do case) avaliadas numa régua de 6 eixos (latência p99, consistência, disponibilidade, custo, operação, dependência). Cartas de requisito novo (derivadas do campo muda) mudam o desenho de solução; rodada de falhas simuladas; desafios de código escritos dentro do componente da arquitetura e testados no navegador contra um ambiente simulado (TypeScript/JS primeiro; Go via WebAssembly depois de um teste técnico). Gamificação com estrelas, XP, selos, progresso no navegador e compartilhamento do desenho por link. Decisões aprovadas: lab público separado do /plano; terminar um case no lab marca "Desenhei sozinho" no /plano no mesmo navegador; extrair o CASES do plano/index.html para um arquivo compartilhado; TypeScript primeiro e Go depois do teste. Escopo deste ciclo: fase 0 (teste técnico) e fase 1 (motor + case Encurtador completo)."

## User Scenarios & Testing *(mandatory)*

Quem joga é qualquer visitante do site (engenheiros estudando system design, leitores dos artigos que chegam pelo LinkedIn) e o próprio Paulo, que usa o lab como prática dos cases do /plano. O lab é público; não há conta nem login.

### User Story 1 - Desenhar a arquitetura de um case (Priority: P1)

A pessoa abre o lab, escolhe o case do Encurtador de URL e lê o cenário, os requisitos funcionais e os não funcionais. Antes de desenhar, estima a carga (por exemplo, quantos redirecionamentos por segundo no pico) e vê a conta de referência. Depois chega a um quadro da arquitetura com as camadas desenhadas e lacunas para preencher. Cada lacuna é uma decisão do case ("Como gerar o código?", "Onde guardar?", "301 ou 302?") e oferece de três a quatro opções. Ao escolher, a pessoa vê o efeito da opção nos seis eixos da régua e, depois de confirmar, a explicação: por que a resposta de referência ganha, o que as alternativas oferecem e em que condição a resposta muda. Com todas as lacunas preenchidas, o lab avalia o desenho contra os requisitos e dá a primeira estrela se ele atende a todos.

**Why this priority**: É o coração do jogo. Sozinha, essa jornada já entrega valor: transforma a leitura passiva do case em decisões ativas com retorno imediato, que é o estudo profundo que o Paulo quer.

**Independent Test**: Abrir /lab num celular, jogar o Encurtador do início ao fim só com a rodada de desenho e verificar que todas as 8 decisões aparecem como lacunas jogáveis, que cada escolha mostra o retorno e que a estrela de desenho é dada ou negada com o motivo.

**Acceptance Scenarios**:

1. **Given** a pessoa nunca jogou, **When** abre /lab, **Then** vê o catálogo dos 12 cases agrupados como no /plano, com o Encurtador jogável e os outros marcados como "em breve" com link para o case no /plano.
2. **Given** a pessoa está na estimativa de carga, **When** digita um número dentro de um fator 2 da conta de referência, **Then** a estimativa é marcada como boa e soma XP; fora dessa faixa, vê a conta de referência passo a passo e segue sem perder nada além do bônus.
3. **Given** uma lacuna aberta, **When** a pessoa toca numa opção, **Then** a régua mostra o efeito daquela opção antes da confirmação, sem revelar se é a resposta de referência.
4. **Given** a pessoa confirmou uma opção, **When** abre a explicação, **Then** lê o porquê, o contra e o "quando muda" daquela decisão, com o mesmo texto do case no /plano.
5. **Given** todas as lacunas preenchidas e todas com veredito "atende", **When** o desenho é avaliado, **Then** a pessoa ganha a estrela de desenho; se alguma lacuna não atende a um requisito, o lab mostra qual requisito falhou e em qual lacuna, e permite trocar a escolha.

---

### User Story 2 - Mudar o requisito e sobreviver às falhas (Priority: P1)

Depois de fechar o desenho, entram cartas de requisito novo, uma de cada vez, tiradas das condições em que as decisões mudam ("o código precisa ter no máximo 6 caracteres e enumerar não é problema"). A carta muda o contexto: as lacunas cuja resposta deixa de servir ficam marcadas, e a pessoa redesenha só o que for preciso. A pessoa também pode ligar e desligar as cartas à vontade, para comparar o desenho com e sem cada requisito. Por fim, vem a rodada de falhas: o lab simula os incidentes do case ("a região cai", "um link vira campanha nacional") e mostra, para cada um, se o desenho escolhido aguenta, aguenta com perda ou cai, com a explicação.

**Why this priority**: É o que diferencia o lab de um quiz. Ver o desenho mudar quando o requisito muda é exatamente o raciocínio de trade-off que o case quer treinar, e já está escrito no conteúdo existente.

**Independent Test**: Com um desenho fechado no Encurtador, aplicar cada carta e verificar que cada uma muda o veredito de pelo menos uma lacuna, que redesenhar devolve tudo a "atende", e que a rodada de falhas dá um resultado diferente para desenhos diferentes.

**Acceptance Scenarios**:

1. **Given** um desenho que atende aos requisitos base, **When** a carta "código com até 6 caracteres" entra, **Then** a lacuna "Como gerar o código?" passa a "não atende", com o motivo, e a pessoa pode trocar a escolha.
2. **Given** uma carta ativa, **When** a pessoa a desliga no modo livre, **Then** os vereditos voltam a ser os do contexto base, sem perder as escolhas feitas.
3. **Given** a rodada de falhas, **When** o desenho tem cache na borda para os redirecionamentos, **Then** a falha "a região cai" mostra que os links quentes continuam respondendo; sem cache na borda, mostra que o redirecionamento cai.
4. **Given** a pessoa passou por todas as cartas da campanha com o desenho atendendo a cada uma e o desenho final sobrevive a todas as falhas sem queda total, **When** a rodada termina, **Then** ganha a segunda estrela.

---

### User Story 3 - Escrever o código dentro do componente (Priority: P2)

Algumas peças do quadro têm um selo de código. No Encurtador, o serviço de encurtamento pede a função que cria o link: gerar o código e gravar sem sobrescrever outro, tentando de novo quando houver colisão. A pessoa abre o editor dentro da peça, escreve a função e roda os testes. Os testes rodam no próprio navegador contra um ambiente simulado que força colisões, e mostram quais cenários passaram e quais falharam, com a mensagem de cada um. Passar em todos dá a terceira estrela.

**Why this priority**: Fecha o ciclo entre desenho e construção, mas o lab já tem valor sem ele. Depende do motor das histórias 1 e 2 para existir dentro de uma peça.

**Independent Test**: Abrir o desafio do Encurtador, enviar uma solução correta (todos os testes passam), uma que sobrescreve em colisão (o teste de colisão falha com mensagem clara) e uma com laço infinito (a execução é interrompida e a página continua respondendo).

**Acceptance Scenarios**:

1. **Given** o desafio aberto, **When** a pessoa roda o código inicial sem mudanças, **Then** os testes falham com mensagens que dizem o que falta, nunca com erro técnico cru.
2. **Given** uma solução que grava por cima quando o código já existe, **When** os testes rodam, **Then** o cenário de colisão falha e diz que um link existente foi sobrescrito.
3. **Given** uma solução com laço infinito, **When** os testes rodam, **Then** a execução é interrompida em até 5 segundos, a página continua usável e a mensagem explica o tempo limite.
4. **Given** todos os testes passam, **When** o resultado aparece, **Then** a pessoa ganha a terceira estrela e o código fica salvo neste navegador para a próxima visita.

---

### User Story 4 - Progresso, recompensas e compartilhar o desenho (Priority: P3)

A pessoa vê o progresso no catálogo (estrelas por case, XP total, selos como "sobreviveu às falhas" e "estimativa certeira"), e tudo continua lá quando volta ao site no mesmo navegador. Ao terminar, pode gerar um link do próprio desenho e postar; quem abre o link vê o mesmo desenho, com as mesmas escolhas, e pode comparar com o próprio ou com a referência.

**Why this priority**: Dá motivo para voltar e para divulgar o lab, mas o aprendizado acontece nas histórias 1 a 3.

**Independent Test**: Jogar um case, fechar o navegador, reabrir e ver o progresso; gerar o link, abrir numa janela anônima e ver o desenho idêntico.

**Acceptance Scenarios**:

1. **Given** a pessoa ganhou estrelas, **When** reabre /lab no mesmo navegador, **Then** vê as estrelas, o XP e os selos de antes.
2. **Given** um desenho fechado, **When** a pessoa toca em "Compartilhar", **Then** recebe um link que, aberto em outro aparelho, mostra o mesmo desenho em modo de leitura, com a opção de jogar o case do zero.
3. **Given** um link de desenho com uma escolha que não existe mais no conteúdo atual, **When** é aberto, **Then** o lab mostra o restante do desenho e marca aquela lacuna como "em aberto", sem erro.

---

### User Story 5 - O lab conversa com o /plano (Priority: P3)

O Paulo estuda os cases pelo /plano. Quando ele conclui um case no lab (estrelas de desenho e de mudanças/falhas) no mesmo navegador em que usa o /plano publicado no site, o case passa a aparecer como "Desenhei sozinho" no /plano, com a data. O conteúdo dos cases passa a viver num lugar só, usado pelo /plano e pelo lab, de modo que corrigir um case corrige os dois.

**Why this priority**: Integra o lab à rotina de estudo e evita duas cópias do mesmo conteúdo, mas não muda a experiência de quem joga sem usar o /plano.

**Independent Test**: Concluir o Encurtador no lab, abrir o /plano no mesmo navegador e ver "Desenhei sozinho ✓" no case 1; e verificar que o /plano mostra os 12 cases, as decisões e os cartões de revisão exatamente como antes da mudança.

**Acceptance Scenarios**:

1. **Given** o case ainda não está marcado como "Desenhei sozinho" no /plano, **When** a pessoa conclui o Encurtador no lab, **Then** ao abrir o /plano no mesmo navegador o case aparece marcado com a data da conclusão.
2. **Given** o case já está marcado no /plano com uma data, **When** a pessoa conclui de novo no lab, **Then** a data original no /plano é mantida.
3. **Given** o /plano aberto em outra aba, **When** a pessoa conclui o case no lab, **Then** o /plano reflete a marca sem perder nada do que estava na tela e sem apagar a marca no próximo salvamento.
4. **Given** o conteúdo dos cases foi movido para o lugar compartilhado, **When** o /plano abre, **Then** mostra os mesmos 12 cases, decisões, leituras e cartões de revisão de antes, inclusive sem conexão depois da primeira visita.

---

### Edge Cases

- O navegador não permite guardar dados (modo privado restrito): o lab funciona, avisa uma vez que o progresso não será guardado e não quebra.
- O código da pessoa entra em laço infinito, lança erro, demora ou tenta mexer na página: a execução é isolada, interrompida no tempo limite e relatada como resultado de teste.
- A pessoa troca uma escolha depois de ganhar uma estrela: a estrela já conquistada fica, e o veredito atual é mostrado.
- Uma carta é aplicada a uma lacuna ainda vazia: a lacuna mostra o novo contexto quando for preenchida.
- O link compartilhado está corrompido ou é de uma versão antiga do conteúdo: o lab abre o case do zero com um aviso curto, ou mostra o que conseguir ler, sem erro técnico.
- Tela estreita (320 px) e uso só com o polegar: todo o quadro, as opções e o editor de código continuam usáveis.
- Tema escuro do sistema: todo o lab segue o tema, como o resto do site.
- A pessoa abre o desafio de código sem conexão depois de já ter visitado o lab: se o editor não puder carregar, aparece uma área de texto simples no lugar e os testes rodam do mesmo jeito.
- O /plano nunca foi aberto naquele navegador: o lab registra a conclusão no próprio progresso, e o /plano mostra a marca quando for aberto pela primeira vez.

## Requirements *(mandatory)*

### Functional Requirements

**Catálogo e briefing**

- **FR-001**: O lab MUST ficar numa seção pública própria do site, separada do /plano, com link a partir da página inicial.
- **FR-002**: O catálogo MUST listar os 12 cases com título, grupo, nível e progresso (estrelas), indicando quais estão jogáveis; neste ciclo, só o Encurtador de URL é jogável.
- **FR-003**: O briefing de um case MUST mostrar o cenário, os requisitos funcionais, os não funcionais e os números de referência, vindos do mesmo conteúdo que o /plano usa.
- **FR-004**: O lab MUST pedir pelo menos uma estimativa de carga por case, aceitar como boa uma resposta dentro de um fator 2 da referência e mostrar a conta de referência em qualquer caso.

**Quadro e decisões**

- **FR-005**: O quadro MUST mostrar a arquitetura em camadas (borda, entrada, serviço, dados, assíncrono ou equivalentes do case) com cada decisão do case como uma lacuna.
- **FR-006**: Cada lacuna MUST oferecer de 3 a 4 opções: a resposta de referência do case e as alternativas descritas no próprio case.
- **FR-007**: Cada opção MUST declarar o efeito nos seis eixos da régua (latência p99, consistência, disponibilidade, custo, complexidade de operação e dependência de serviço), mostrado ao tocar na opção.
- **FR-008**: Cada opção MUST ter um veredito por contexto ("atende", "atende com ressalva" ou "não atende", com motivo), e é o veredito, não a soma dos eixos, que decide as estrelas.
- **FR-009**: Depois de confirmar uma escolha, a pessoa MUST poder ler o porquê, o contra e o "quando muda" da decisão, com o texto do case.
- **FR-010**: O quadro MUST ser jogável só com toques (sem arrastar), a partir de 320 px de largura, com alvos de toque de pelo menos 44 px.

**Cartas de requisito e falhas**

- **FR-011**: Cada case jogável MUST ter cartas de requisito novo derivadas das condições "quando muda" das decisões; cada carta MUST mudar o veredito de pelo menos uma lacuna.
- **FR-012**: O modo campanha MUST apresentar as cartas uma de cada vez; o modo livre MUST permitir ligar e desligar qualquer carta e ver os vereditos mudarem na hora.
- **FR-013**: A rodada de falhas MUST simular os incidentes listados no case e, para cada um, dizer se o desenho escolhido aguenta, aguenta com perda ou cai, com a explicação.
- **FR-014**: O resultado de cada falha MUST depender das escolhas feitas: pelo menos duas falhas do Encurtador MUST dar resultados diferentes para desenhos diferentes.

**Desafios de código**

- **FR-015**: Peças do quadro com desafio MUST abrir um editor de código dentro da peça, com enunciado, código inicial e botão para rodar os testes.
- **FR-016**: Os testes MUST rodar no navegador, isolados da página, contra um ambiente simulado do case (por exemplo, armazenamento com escrita condicional que força colisões), e mostrar o resultado por cenário.
- **FR-017**: Uma execução MUST ser interrompida após no máximo 5 segundos, sem travar a página.
- **FR-018**: Neste ciclo, os desafios MUST aceitar TypeScript ou JavaScript; a viabilidade de Go MUST ser avaliada num teste técnico e a decisão registrada, sem obrigação de entregar Go neste ciclo.
- **FR-019**: O código da pessoa MUST ficar salvo no navegador por desafio, com opção de voltar ao código inicial.

**Progresso e compartilhamento**

- **FR-020**: Cada case MUST valer três estrelas: desenho (atende aos requisitos base), mudanças e falhas (atende a todas as cartas da campanha e sobrevive às falhas sem queda total) e código (todos os testes passam).
- **FR-021**: O lab MUST somar XP por estimativa boa, escolha que atende, estrela e desafio, e dar selos por marcos definidos no conteúdo do case.
- **FR-022**: Estrelas, XP, selos, escolhas e código MUST persistir no navegador entre visitas, sem conta.
- **FR-023**: A pessoa MUST poder gerar um link que reproduz o desenho (escolhas e cartas ativas) em modo de leitura em qualquer aparelho, sem servidor.
- **FR-024**: O lab MUST registrar eventos de uso (início de case, estrela, desafio concluído, compartilhamento) na ferramenta de analytics que o site já usa.

**Integração com o /plano**

- **FR-025**: O conteúdo dos 12 cases MUST ficar num único lugar compartilhado, lido pelo /plano e pelo lab.
- **FR-026**: Depois da mudança, o /plano MUST mostrar exatamente o mesmo conteúdo e comportamento de antes, inclusive sem conexão depois da primeira visita.
- **FR-027**: Concluir um case no lab (estrelas 1 e 2) MUST fazer o /plano publicado no site, no mesmo navegador, mostrar o case como "Desenhei sozinho" com a data da conclusão, sem sobrescrever uma data que já exista.
- **FR-028**: A marca vinda do lab MUST sobreviver a um /plano aberto em outra aba ao mesmo tempo.

### Key Entities

- **Case**: o conteúdo já existente de cada case (cenário, requisitos, números, decisões com escolha, porquê, contra e quando muda, fluxo, falhas, evolução). É compartilhado com o /plano e não muda de forma.
- **Camada de jogo do case**: o que o lab acrescenta a um case: as lacunas e onde ficam no quadro, as opções de cada lacuna com efeitos na régua e vereditos por contexto, as cartas, as regras das falhas, as estimativas, os selos e os desafios de código.
- **Lacuna**: uma decisão do case posicionada numa camada do quadro, com suas opções.
- **Opção**: uma resposta possível para uma lacuna, com efeito nos seis eixos e um veredito por contexto.
- **Carta de requisito**: um requisito novo que muda o contexto; tem texto, origem (qual "quando muda") e as lacunas que afeta.
- **Falha**: um incidente do case com a regra que decide, pelas escolhas, se o desenho aguenta, aguenta com perda ou cai.
- **Desafio de código**: enunciado, peça do quadro onde vive, código inicial, ambiente simulado e cenários de teste.
- **Progresso**: por case, as estrelas, as escolhas, as cartas vistas, o código salvo e a data de conclusão; no total, XP e selos.
- **Desenho compartilhado**: as escolhas e cartas ativas de um case, codificadas no próprio link.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma pessoa que nunca viu o lab termina a rodada de desenho do Encurtador num celular em até 15 minutos.
- **SC-002**: As 8 decisões do Encurtador estão jogáveis, cada uma com pelo menos 3 opções e explicação.
- **SC-003**: 100% das cartas do Encurtador mudam o veredito de pelo menos uma lacuna.
- **SC-004**: O resultado dos testes de código aparece em até 3 segundos para uma solução correta, e um laço infinito é interrompido em até 5 segundos sem a página parar de responder.
- **SC-005**: Um link compartilhado reproduz o mesmo desenho em 100% das aberturas, em outro aparelho.
- **SC-006**: Depois da mudança do conteúdo, o /plano mostra os mesmos 12 cases, a mesma quantidade de decisões (102) e a mesma contagem de cartões de revisão de antes.
- **SC-007**: O catálogo do lab abre em menos de 2 segundos numa conexão móvel comum; o editor de código só é baixado quando a pessoa abre um desafio.
- **SC-008**: Todo o fluxo do Encurtador funciona de 320 px a desktop, no tema claro e no escuro, sem rolagem horizontal.

## Assumptions

- O lab é só em português do Brasil, como o resto do site.
- Não há servidor, conta nem ranking: o site é estático, então progresso e compartilhamento vivem no navegador e no link.
- A integração com o /plano vale para o /plano publicado no site (que guarda o estado no navegador). A cópia do /plano que roda como artifact no Claude guarda o estado em outro lugar e não recebe a marca.
- "Concluir um case" para o /plano significa ganhar as estrelas de desenho e de mudanças e falhas; o desafio de código é opcional para essa marca, porque "Desenhei sozinho" é sobre desenho.
- As opções alternativas e os vereditos são escritos a partir do texto que já existe em cada decisão (escolha, contra e quando muda); quando o case não descreve uma alternativa, ela é escrita no mesmo tom e conferida contra as mesmas fontes.
- Os fatos de serviços da AWS seguem os do conteúdo dos cases (conferidos em novembro de 2026) e herdam o mesmo aviso de que limites e preços mudam.
- Os outros 11 cases entram em ciclos seguintes, já no formato definido aqui; o modo evolução (v1 a v4) e o modo de desenho livre ficam fora deste ciclo.
- Os eventos de uso vão para o mesmo analytics que o site já usa, sem dado pessoal.
