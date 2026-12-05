// Camada de jogo do case 1, Encurtador de URL.
// O texto do case (cenário, decisões, porquê, contra, quando muda, falhas) vem de data/cases.js;
// aqui ficam só as lacunas, as opções com efeitos e vereditos, as cartas, as regras das falhas,
// as estimativas e o desafio. Formato: specs/001-system-design-lab/contracts/caso-jogo.md.
//
// Eixos de -2 a +2, positivo é melhor: lat (latência p99), cons (consistência), disp (disponibilidade),
// custo, oper (operação simples), dep (pouca dependência de um serviço específico).
// Veredito: [nível, motivo, requisito?] com nível "atende", "ressalva" ou "nao".

export default {
  id: "encurtador",
  versao: 1,

  requisitos: [
    { id: "p99", t: "p99 < 50 ms no mundo" },
    { id: "disp", t: "99,99% no redirecionamento" },
    { id: "adivinhar", t: "Não adivinhável" },
    { id: "guardar", t: "Guardar por 5 anos" },
    { id: "stats", t: "Cliques por link" },
    { id: "maliciosa", t: "Bloquear URL maliciosa" }
  ],

  camadas: [
    { id: "borda", t: "Borda" },
    { id: "entrada", t: "Entrada" },
    { id: "servico", t: "Serviço" },
    { id: "dados", t: "Dados" },
    { id: "assincrono", t: "Assíncrono" }
  ],

  pecas: [
    { id: "cliente", camada: "borda", t: "Quem clica", sub: "fit.ly/aB3x9Kq no mundo todo" },
    { id: "gateway", camada: "entrada", t: "API Gateway", sub: "POST /links e GET /{codigo} na origem" },
    { id: "servico", camada: "servico", t: "Serviço de encurtamento", sub: "Lambda em Go", desafio: "encurtador-criar-link" }
  ],

  lacunas: [
    {
      id: "borda", decisao: 3, confere: "Onde o redirecionamento acontece", camada: "borda", rotulo: "Onde redireciona",
      opcoes: [
        { id: "cdn-kvs", t: "CloudFront com cache + KeyValueStore", d: "Cache na borda para os links mais clicados e uma CloudFront Function lendo o KeyValueStore só para uma lista curta de links promovidos.", ref: true,
          eixos: { lat: 2, cons: 1, disp: 2, custo: 1, oper: 0, dep: -1 },
          v: {
            base: ["atende", "O cache resolve os links quentes na borda sem código; o KeyValueStore cobre os links de campanha que não mantêm o cache quente e permite desativar um link em segundos."],
            "c-so-cache": ["nao", "Sem campanhas e sem painel ao vivo, a function cobra por invocação e o KeyValueStore não traz ganho que pague esse custo. Com orçamento apertado, fique só com o cache."]
          } },
        { id: "cdn", t: "CloudFront só com cache", d: "302 com cache curto na borda e origem regional para o resto; nenhum código na borda.",
          eixos: { lat: 2, cons: 1, disp: 2, custo: 2, oper: 1, dep: -1 },
          v: {
            base: ["ressalva", "Resolve os links mais clicados, mas um link de campanha com menos de um clique por TTL em cada ponto de presença quase sempre cai na origem, e desativar um link exige invalidação."],
            "c-so-cache": ["atende", "Sem campanhas e sem painel, os links quentes já são os que ficam no cache, e a origem vê uma requisição por ponto de presença a cada poucos minutos."]
          } },
        { id: "edge-lambda", t: "Lambda@Edge lendo o DynamoDB", d: "Uma função na borda busca o código no DynamoDB a cada redirecionamento.",
          eixos: { lat: 0, cons: 1, disp: 1, custo: -1, oper: -1, dep: -1 },
          v: {
            base: ["ressalva", "Roda na borda, mas paga a ida até a região do DynamoDB mesmo assim e custa mais que uma origem regional comum."],
            "c-so-cache": ["nao", "Com orçamento apertado, pagar uma função por clique para ainda ir até a região não se justifica."]
          } },
        { id: "regiao", t: "Sem CDN: tudo na região", d: "Cada clique vai direto ao API Gateway e ao serviço numa região só.",
          eixos: { lat: -2, cons: 2, disp: -1, custo: 0, oper: 1, dep: 0 },
          v: {
            base: ["nao", "Cada clique do mundo vai até a sua região: fora dela o p99 passa dos 50 ms, e o pico de 40 mil por segundo cai inteiro na origem.", "p99"]
          } }
      ]
    },
    {
      id: "http", decisao: 2, confere: "301 ou 302", camada: "borda", rotulo: "Resposta HTTP",
      opcoes: [
        { id: "r302", t: "302 com cache de alguns minutos", d: "Redirecionamento temporário com Cache-Control curto.", ref: true,
          eixos: { lat: 1, cons: 2, disp: 1, custo: 1, oper: 1, dep: 0 },
          v: {
            base: ["atende", "Mantém o controle: estatística de todos os cliques, troca de destino e desativação de link malicioso valem em minutos, e o CloudFront ainda absorve a carga."],
            "c-301": ["ressalva", "Funciona, mas o navegador volta a perguntar a cada poucos minutos sem necessidade: sem estatística e com destino fixo, o 301 economiza essas requisições."]
          } },
        { id: "r301", t: "301 permanente", d: "O navegador guarda o redirecionamento e não pergunta mais.",
          eixos: { lat: 2, cons: -2, disp: 1, custo: 2, oper: 1, dep: 0 },
          v: {
            base: ["nao", "O navegador guarda o 301 e não pergunta mais: você perde a estatística dos cliques seguintes e não consegue desativar um link malicioso para quem já clicou.", "stats"],
            "c-301": ["atende", "Domínio próprio, destino que nunca muda e nenhuma estatística: o segundo clique é instantâneo e não custa nada."]
          } },
        { id: "r302-sem", t: "302 sem cache (no-store)", d: "Todo clique passa pela origem, sempre.",
          eixos: { lat: -2, cons: 2, disp: -1, custo: -1, oper: 0, dep: 0 },
          v: {
            base: ["nao", "Controle total, mas o cache da borda deixa de ajudar: todo clique do mundo vai até a origem, e fora da região o p99 fica longe dos 50 ms.", "p99"]
          } }
      ]
    },
    {
      id: "abuso", decisao: 7, confere: "Como impedir abuso", camada: "entrada", rotulo: "Contra abuso",
      opcoes: [
        { id: "waf-async", t: "WAF + checagem assíncrona", d: "Limite de criação por conta e por IP no AWS WAF, checagem de reputação depois de criar e desativação rápida.", ref: true,
          eixos: { lat: 2, cons: 0, disp: 1, custo: 1, oper: 0, dep: -1 },
          v: {
            base: ["atende", "O link nasce na hora e cai em segundos se a URL for ruim; o 302 com cache curto faz a desativação valer rápido para todos."],
            "c-anonimo": ["nao", "Com criação sem conta, um link de phishing funciona durante os segundos da checagem, tempo de sobra para um disparo em massa. Conta anônima pede checagem antes de criar.", "maliciosa"]
          } },
        { id: "sync", t: "Checagem síncrona de toda URL", d: "A criação espera a resposta do serviço de reputação antes de gravar.",
          eixos: { lat: -1, cons: 1, disp: -1, custo: 0, oper: 0, dep: -2 },
          v: {
            base: ["ressalva", "Mais seguro, mas toda criação fica lenta e para quando o serviço de reputação cai, inclusive para quem é confiável."]
          } },
        { id: "confianca", t: "Por nível de confiança", d: "Checagem antes de criar para contas novas ou anônimas; depois de criar para contas verificadas.",
          eixos: { lat: 1, cons: 1, disp: 0, custo: 0, oper: -1, dep: -1 },
          v: {
            base: ["atende", "Combina as duas coisas pelo risco de cada conta, como muitos serviços fazem; é um pouco mais de lógica para manter."],
            "c-anonimo": ["atende", "Conta anônima espera a checagem, conta verificada cria na hora: o risco fica onde está o abuso."]
          } },
        { id: "nada", t: "Sem limite, só denúncia", d: "Qualquer um cria quantos links quiser; links ruins caem quando alguém denuncia.",
          eixos: { lat: 2, cons: -1, disp: 0, custo: 2, oper: -2, dep: 0 },
          v: {
            base: ["nao", "Encurtadores são usados para esconder phishing: sem limite nem checagem, o domínio entra em listas de bloqueio e todos os links param de funcionar.", "maliciosa"]
          } }
      ]
    },
    {
      id: "codigo", decisao: 0, confere: "Como gerar o código", camada: "servico", rotulo: "Id do link",
      opcoes: [
        { id: "aleatorio", t: "Aleatório + escrita condicional", d: "Cada servidor sorteia 7 caracteres base62 e grava só se o código não existir; na colisão, sorteia de novo.", ref: true,
          eixos: { lat: 1, cons: 2, disp: 2, custo: 1, oper: 2, dep: 0 },
          v: {
            base: ["atende", "Sem coordenação entre servidores e sem como percorrer os links trocando uma letra. Com 6 bilhões de 3,5 trilhões em uso, colide em cerca de 0,17% das tentativas."],
            "c-curto": ["nao", "Sete caracteres não cabem no limite de 6, e com 6 caracteres aleatórios (cerca de 57 bilhões de códigos) os 6 bilhões de links ocupam mais de 10% do espaço: colisão vira rotina."]
          } },
        { id: "contador", t: "Contador com faixas por servidor", d: "Uma tabela de contador reserva faixas de mil ids para cada servidor; o número vira base62.",
          eixos: { lat: 1, cons: 2, disp: 0, custo: 1, oper: 0, dep: 0 },
          v: {
            base: ["nao", "Os códigos saem em sequência: trocando uma letra, qualquer pessoa percorre os links de todo mundo.", "adivinhar"],
            "c-curto": ["atende", "Zero colisão e o código mais curto possível; embaralhe o número com uma permutação reversível para ele não sair em sequência."]
          } },
        { id: "hash", t: "Hash da URL truncado", d: "O código é o começo do MD5 da URL longa; a mesma URL gera sempre o mesmo código.",
          eixos: { lat: 1, cons: 0, disp: 2, custo: 1, oper: 1, dep: 0 },
          v: {
            base: ["ressalva", "Precisa da mesma escrita condicional, porque o truncamento colide; e a mesma URL vira um link só, então dois usuários que querem estatísticas separadas dividem o contador."],
            "c-curto": ["nao", "Truncar o hash em 6 caracteres colide tanto quanto o sorteio e ainda junta usuários diferentes no mesmo link."]
          } }
      ]
    },
    {
      id: "banco", decisao: 1, confere: "Onde guardar", camada: "dados", rotulo: "Banco dos links",
      opcoes: [
        { id: "dynamo", t: "DynamoDB sob demanda + TTL", d: "Tabela com chave pelo código, cobrança por requisição e TTL para a expiração.", ref: true,
          eixos: { lat: 2, cons: 1, disp: 2, custo: 1, oper: 2, dep: -1 },
          v: {
            base: ["atende", "O acesso é sempre por chave exata, com latência de um dígito de milissegundos em qualquer volume e sem servidor para dimensionar. O TTL apaga os expirados, mas pode levar dias: confira a expiração na leitura."],
            "c-pequeno": ["ressalva", "Funciona, mas vira mais uma tecnologia para operar quando o PostgreSQL que você já tem dá conta do volume."],
            "c-global": ["nao", "Os links fora do cache ainda vão até uma região só: de outro continente, o p99 passa dos 50 ms.", "p99"]
          } },
        { id: "dynamo-global", t: "DynamoDB com tabelas globais", d: "A mesma tabela replicada em duas regiões, com o Route 53 mandando cada origem para a região mais próxima.",
          eixos: { lat: 2, cons: 0, disp: 2, custo: -1, oper: 1, dep: -2 },
          v: {
            base: ["ressalva", "Aguenta a queda de uma região, mas dobra escrita e armazenamento antes de a latência fora do cache ser um problema. A réplica entre regiões é assíncrona."],
            "c-global": ["atende", "Cada região lê a própria réplica e o Route 53 manda a origem para a mais próxima: o link fora do cache também fica perto de quem clica."]
          } },
        { id: "aurora", t: "Aurora PostgreSQL com índice único", d: "Banco relacional com o código como chave única e réplicas de leitura.",
          eixos: { lat: 1, cons: 2, disp: 1, custo: -1, oper: -1, dep: 0 },
          v: {
            base: ["ressalva", "Funciona com índice único, mas você dimensiona instâncias e réplicas para 40 mil leituras por segundo no pico sem precisar das consultas ricas que justificariam o relacional."],
            "c-pequeno": ["atende", "Com volume pequeno e um PostgreSQL já em produção, um índice único resolve e você não opera nada novo."],
            "c-global": ["nao", "Numa região só, o link fora do cache continua longe de quem está em outro continente.", "p99"]
          } },
        { id: "redis", t: "Só ElastiCache (Redis)", d: "Os links vivem só num cluster em memória.",
          eixos: { lat: 2, cons: -1, disp: -1, custo: -2, oper: -1, dep: 0 },
          v: {
            base: ["nao", "Guardar 3 TB por 5 anos em memória custa caro, e um cache não é o lugar do único registro de um link: uma falha sem persistência perde dados.", "guardar"]
          } }
      ]
    },
    {
      id: "cliques", decisao: 4, confere: "Estatística de cliques", camada: "assincrono", rotulo: "Contar cliques",
      opcoes: [
        { id: "logs", t: "Fora do caminho: logs no S3 + Athena", d: "Logs do CloudFront no S3 consultados no Athena; logs em tempo real para o Kinesis quando houver painel ao vivo.", ref: true,
          eixos: { lat: 2, cons: 0, disp: 2, custo: 1, oper: 1, dep: -1 },
          v: {
            base: ["atende", "Os logs registram cada requisição, inclusive as que o cache respondeu e a origem nem viu, e agregar depois não toca a latência do redirecionamento."]
          } },
        { id: "contador-dynamo", t: "Incremento no DynamoDB a cada clique", d: "O serviço soma 1 num contador por link antes de responder.",
          eixos: { lat: -1, cons: 1, disp: -1, custo: -2, oper: 0, dep: -1 },
          v: {
            base: ["nao", "Põe uma escrita no caminho crítico, cria partição quente no link viral e não vê os cliques respondidos pelo cache.", "p99"]
          } },
        { id: "origem", t: "Contar na origem, em lote", d: "O serviço conta em memória e grava os totais a cada minuto.",
          eixos: { lat: 0, cons: -1, disp: 0, custo: 0, oper: -1, dep: 0 },
          v: {
            base: ["nao", "Perde todos os cliques servidos pelo cache e pela borda, que são a maioria.", "stats"]
          } },
        { id: "borda-codigo", t: "Contar na borda com Lambda@Edge", d: "Uma função na borda registra cada clique.",
          eixos: { lat: -1, cons: 0, disp: 1, custo: -2, oper: -1, dep: -1 },
          v: {
            base: ["ressalva", "Vê todos os cliques, mas paga uma invocação por clique e ainda precisa gravar em algum lugar: caro para o que os logs já dão."]
          } }
      ]
    },
    {
      id: "quentes", decisao: 5, confere: "Como saber quais links são quentes", camada: "assincrono", rotulo: "Links quentes",
      opcoes: [
        { id: "tempo-real", t: "Logs em tempo real → contagem → promoção", d: "Kinesis recebe os logs em tempo real, um consumidor agrega por minuto e um job promove ao KeyValueStore acima de 100 cliques por minuto e despromove abaixo de 30.", ref: true,
          eixos: { lat: 1, cons: 1, disp: 1, custo: -1, oper: -1, dep: -1 },
          v: {
            base: ["atende", "Os logs veem todo clique, respondido pela function, pelo cache ou pela origem; os dois limites evitam que um link perto da linha entre e saia o tempo todo."],
            "c-so-cache": ["nao", "Sem painel ao vivo e sem KeyValueStore, o pipeline (Kinesis, consumidor, tabela de contadores, job) é custo e operação sem nada que o use."]
          } },
        { id: "contador-origem", t: "Contador na origem decide", d: "A origem conta os pedidos e o job promove quem passa do limite.",
          eixos: { lat: 0, cons: -2, disp: 0, custo: 0, oper: 0, dep: 0 },
          v: {
            base: ["nao", "Quando o link vai para a borda, a origem deixa de ver os cliques: o contador congela e o job despromove um link que continua quente."]
          } },
        { id: "function-conta", t: "A CloudFront Function conta no KeyValueStore", d: "A própria function soma os cliques no KeyValueStore.",
          eixos: { lat: 0, cons: -2, disp: 0, custo: 0, oper: 0, dep: -1 },
          v: {
            base: ["nao", "A CloudFront Function só lê o KeyValueStore: não grava e não faz chamada de rede. Não há como contar ali."]
          } },
        { id: "so-cache", t: "Não contar: o cache já mantém os quentes", d: "Nenhum pipeline; os links quentes são os que ficam no cache do CloudFront.",
          eixos: { lat: 1, cons: 0, disp: 1, custo: 2, oper: 2, dep: 0 },
          v: {
            base: ["ressalva", "Funciona enquanto não há campanhas nem painel ao vivo; aqui há, e sem contagem nada promove links ao KeyValueStore."],
            "c-so-cache": ["atende", "Sem painel e sem campanhas, os links quentes já são os que ficam no cache: não monte o pipeline."]
          } }
      ]
    },
    {
      id: "contagem", decisao: 6, confere: "Contar a partir de logs", camada: "assincrono", rotulo: "Precisão",
      opcoes: [
        { id: "misto", t: "100% onde importa, amostragem no resto", d: "Links de clientes pagantes num caminho com 100% dos logs em tempo real; links gratuitos com 5% a 10%.", ref: true,
          eixos: { lat: 2, cons: 0, disp: 1, custo: 1, oper: 0, dep: -1 },
          v: {
            base: ["atende", "Quase exato para o painel e para a promoção, deduplicando pelo x-edge-request-id; a amostragem barateia o volume gratuito e o caminho dos pagantes registra tudo."],
            "c-cobranca": ["nao", "O log em tempo real é entregue pelo menos uma vez e com melhor esforço, e um crawler aparece igual a uma pessoa: serve para painel, não para fatura.", "stats"]
          } },
        { id: "tudo-100", t: "100% dos logs em tempo real para tudo", d: "Todo clique, pago ou gratuito, vai para o Kinesis.",
          eixos: { lat: 2, cons: 1, disp: 1, custo: -2, oper: 0, dep: -1 },
          v: {
            base: ["ressalva", "Mais preciso nos links pequenos, mas paga Kinesis por todo clique gratuito, onde 5% a 10% bastam."],
            "c-cobranca": ["nao", "Mesmo com 100%, o Kinesis entrega pelo menos uma vez e o log em tempo real é de melhor esforço: não é número de fatura.", "stats"]
          } },
        { id: "amostra-10", t: "10% de amostragem para tudo", d: "Cada evento recebido vale 10 cliques, para qualquer link.",
          eixos: { lat: 2, cons: -1, disp: 1, custo: 2, oper: 1, dep: -1 },
          v: {
            base: ["nao", "Um link com 20 cliques por minuto gera uns 2 eventos e a estimativa vira chute, e é no painel do cliente pagante que o erro aparece.", "stats"]
          } },
        { id: "s3-oficial", t: "Números oficiais do S3, reconciliados por dia", d: "Logs padrão no S3 com filtro de bots e reconciliação diária; o tempo real fica para o painel e a promoção.",
          eixos: { lat: 2, cons: 2, disp: 1, custo: 1, oper: -1, dep: -1 },
          v: {
            base: ["ressalva", "Exato e barato, mas chega com horas de atraso; sem cobrança por clique, é trabalho de reconciliação que ninguém usa."],
            "c-cobranca": ["atende", "Completo e mais barato que o Kinesis, com reconciliação diária e filtro de bots: a fatura sai daqui, e o tempo real continua para o painel e a promoção."]
          } }
      ]
    }
  ],

  cartas: [
    { id: "c-curto", de: 0, afeta: ["codigo"], t: "O marketing quer códigos de no máximo 6 caracteres, e tudo bem se der para adivinhar o próximo link." },
    { id: "c-global", de: 3, afeta: ["banco"], t: "Metade de quem clica está na Ásia e na Europa, e o p99 abaixo de 50 ms vale também para os links que não estão no cache." },
    { id: "c-so-cache", de: 5, afeta: ["borda", "quentes"], t: "Não vai ter painel ao vivo nem campanha de cliente pagante, e o orçamento é apertado." },
    { id: "c-anonimo", de: 7, afeta: ["abuso"], t: "Qualquer pessoa vai poder criar link sem conta." },
    { id: "c-cobranca", de: 6, afeta: ["contagem"], t: "Os clientes pagantes vão passar a ser cobrados por clique." },
    { id: "c-pequeno", de: 1, afeta: ["banco"], t: "O volume real é de poucos milhares de links por dia, e a empresa já opera um PostgreSQL." },
    { id: "c-301", de: 2, afeta: ["http"], t: "Os links são do domínio da própria empresa, o destino nunca muda e ninguém olha estatística." }
  ],

  campanha: ["c-curto", "c-global", "c-so-cache", "c-anonimo"],

  falhas: [
    { id: "colisao", de: 0, regras: [],
      padrao: { r: "aguenta", m: "A escrita condicional (ou o contador) impede que um código grave por cima de outro; o serviço tenta de novo e o cliente não percebe." } },
    { id: "regiao", de: 1,
      regras: [
        { se: { banco: ["dynamo-global"] }, r: "aguenta", m: "A tabela global e o Route 53 mandam a origem para a outra região, e o cache da borda nem percebe." },
        { se: { borda: ["cdn-kvs", "cdn"] }, r: "perda", m: "O cache do CloudFront continua respondendo os links quentes (e o KeyValueStore, os promovidos); os outros param até a região voltar." }
      ],
      padrao: { r: "cai", m: "Sem cache na borda e com uma região só, todo redirecionamento para até a região voltar." } },
    { id: "campanha", de: 2,
      regras: [
        { se: { borda: ["regiao"] }, r: "perda", m: "Sem CDN, o pico inteiro chega à origem num link só: a latência sobe para todo mundo e a origem precisa escalar no susto." },
        { se: { http: ["r302-sem"] }, r: "perda", m: "Com no-store, o cache não guarda nada: o pico inteiro chega à origem e a latência sobe para todo mundo." },
        { se: { cliques: ["contador-dynamo"] }, r: "perda", m: "O cache segura o redirecionamento, mas cada pedido que chega à origem incrementa a mesma chave: partição quente no DynamoDB, e os cliques do cache nem entram na conta." }
      ],
      padrao: { r: "aguenta", m: "O cache absorve; a origem recebe uma requisição a cada poucos minutos por ponto de presença." } },
    { id: "maliciosa", de: 3,
      regras: [
        { se: { abuso: ["nada"] }, r: "cai", m: "Sem checagem, a URL só aparece por denúncia, e até lá o domínio já entrou em listas de bloqueio." },
        { se: { http: ["r301"] }, r: "perda", m: "Desativar no banco não adianta para quem já clicou: o navegador guardou o 301 e continua indo para o phishing." },
        { se: { borda: ["cdn-kvs"] }, r: "aguenta", m: "Desativação no banco e DeleteKey no KeyValueStore valem em segundos; o 302 com cache curto limita a janela do resto." }
      ],
      padrao: { r: "aguenta", m: "Desativação no banco e invalidação no CloudFront; o 302 com cache curto limita a janela." } },
    { id: "viral", de: 4,
      regras: [
        { se: { borda: ["regiao"] }, r: "perda", m: "Sem CDN, todo o pico do link viral vai para a origem, e a latência sobe para todos os links." },
        { se: { borda: ["cdn-kvs"], quentes: ["contador-origem"] }, r: "perda", m: "O link vai para a borda e o contador da origem congela: o job despromove um link que continua quente, e a carga volta para a origem." }
      ],
      padrao: { r: "aguenta", m: "O primeiro minuto passa pelo cache do CloudFront e pela origem; quem segura a pancada inicial é o cache." } },
    { id: "pipeline", de: 5,
      regras: [
        { se: { quentes: ["so-cache"] }, r: "aguenta", m: "Não há pipeline para parar: os links quentes continuam sendo os que ficam no cache." },
        { se: { quentes: ["tempo-real"] }, r: "aguenta", m: "Os links promovidos continuam na borda: o job não despromove sem dados, porque ausência de contagem não é tráfego zero." }
      ],
      padrao: { r: "perda", m: "A contagem para e o painel fica parado; o redirecionamento segue normal." } }
  ],

  estimativas: [
    { id: "pico", de: 1, p: "Quantos redirecionamentos por segundo no pico?", ref: 40000, un: "por segundo",
      premissas: ["100 milhões de links novos por mês.", "Cada link é aberto, em média, 100 vezes para cada criação.", "O pico é 10 vezes a média."],
      conta: ["100 milhões de links novos por mês ÷ 2,6 milhões de segundos ≈ 40 links por segundo.", "100 leituras por escrita: cerca de 4 mil redirecionamentos por segundo na média.", "Pico de 10 vezes a média: cerca de 40 mil por segundo."] },
    { id: "espaco", de: 2, p: "Quanto espaço os links ocupam em 5 anos, em TB?", ref: 3, un: "TB",
      premissas: ["100 milhões de links novos por mês, guardados por 5 anos.", "Cada link ocupa uns 500 bytes: código, URL longa, dono e datas."],
      conta: ["100 milhões por mês × 12 meses × 5 anos = 6 bilhões de links.", "Cerca de 500 bytes por link (código, URL longa, dono e datas).", "6 bilhões × 500 bytes ≈ 3 TB."] }
  ],

  selos: [
    { id: "estimativa", quando: "estimativas-todas-boas", t: "Conta de padaria", d: "Acertou todas as estimativas dentro de um fator 2." },
    { id: "de-primeira", quando: "desenho-de-primeira", t: "De primeira", d: "Ganhou a estrela de desenho sem trocar nenhuma escolha depois de confirmar." },
    { id: "sobreviveu", quando: "sobreviveu", t: "Sobreviveu ao caos", d: "O desenho passou por todas as falhas sem perda nem queda." },
    { id: "minimo", quando: "minimo", t: "Mudança mínima", d: "Resolveu cada carta da campanha mudando uma lacuna só." },
    { id: "codigo", quando: "codigo-de-primeira", t: "Compilou de primeira", d: "Passou em todos os testes na primeira execução." }
  ],

  desafios: [
    {
      id: "encurtador-criar-link",
      peca: "servico",
      titulo: "Criar o link sem sobrescrever ninguém",
      funcao: "criarLink",
      cenarios: "../casos/encurtador-desafio.js",
      enunciado: [
        "Escreva `criarLink(url, deps)`: sorteie um código de 7 caracteres do alfabeto base62, grave com `deps.tabela.putSeNaoExiste(codigo, url)` e devolva o código.",
        "`putSeNaoExiste` funciona como o PutItem com `attribute_not_exists`: grava só se o código ainda não existe e devolve `false` quando existe. Na colisão, sorteie outro código.",
        "Use `deps.aleatorio()` no lugar de `Math.random`: ele devolve um número em [0, 1) e é controlado pelos testes. Depois de 5 tentativas com colisão, desista lançando um erro."
      ],
      inicial: `// deps.tabela.putSeNaoExiste(codigo, url) grava só se o código não existe; devolve false na colisão.
// deps.aleatorio() devolve um número em [0, 1), como Math.random, mas controlado pelos testes.

const ALFABETO = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const TAMANHO = 7;
const MAX_TENTATIVAS = 5;

interface Tabela {
  putSeNaoExiste(codigo: string, url: string): Promise<boolean>;
  get(codigo: string): Promise<string | undefined>;
}

interface Deps {
  tabela: Tabela;
  aleatorio(): number;
}

export function gerarCodigo(aleatorio: () => number): string {
  // Sorteie TAMANHO caracteres do ALFABETO usando aleatorio().
  return "";
}

export async function criarLink(url: string, deps: Deps): Promise<string> {
  // Grave com putSeNaoExiste e sorteie de novo na colisão, até MAX_TENTATIVAS.
  const codigo = gerarCodigo(deps.aleatorio);
  await deps.tabela.putSeNaoExiste(codigo, url);
  return codigo;
}
`
    }
  ]
};
