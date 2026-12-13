#!/usr/bin/env python3
"""Fonte da trilha "Go para o time" do /plano (spec 002).

O conteúdo fica aqui, legível, e é injetado em ESTUDO.trilhas no plano/index.html,
logo depois da trilha "seguranca". Uso:

    python3 specs/002-go-para-o-time/tools/trilha_go.py --injetar plano/index.html
    python3 specs/002-go-para-o-time/tools/trilha_go.py --json   # só imprime a trilha
"""
import json
import sys

LGO = "O'Reilly · Learning Go, 2nd Edition"
CIG = "O'Reilly · Concurrency in Go"
EFFGO = "O'Reilly · Efficient Go"
URL_LGO = "https://www.oreilly.com/library/view/learning-go-2nd/9781098139285/"
URL_CIG = "https://www.oreilly.com/library/view/concurrency-in-go/9781491941294/"
URL_EFFGO = "https://www.oreilly.com/library/view/efficient-go/9781098105709/"
REPO_BENCH = "https://github.com/PauloLoboNeto/java_vt-vs-golang"
DECK = "https://claude.ai/artifact/XS6uNGVmZdds3bbB5MPtDe"

# Minutos estimados de cada leitura (o validador soma com 10 min por passo).
MINUTOS = {}


def leitura(chave, tipo, titulo, url, foco, rotulo, livro, original, minutos):
    MINUTOS[chave] = minutos
    return [chave, tipo, titulo, url, foco, rotulo, livro, original]


def lgo(cap, titulo, foco, minutos=30):
    return leitura("go:lgo:%d" % cap, "lgo", titulo, URL_LGO + "ch%02d.html" % cap, foco,
                   "Bodner, cap. %d · %s" % (cap, titulo), LGO, False, minutos)


def cig(cap, titulo, foco, minutos=25):
    return leitura("go:cig:%d" % cap, "cig", titulo, URL_CIG + "ch%02d.html" % cap, foco,
                   "Cox-Buday, cap. %d · %s" % (cap, titulo), CIG, False, minutos)


def effgo(cap, titulo, foco, minutos=30):
    return leitura("go:effgo:%d" % cap, "effgo", titulo, URL_EFFGO + "ch%02d.html" % cap, foco,
                   "Płotka, cap. %d · %s" % (cap, titulo), EFFGO, False, minutos)


def site(chave, titulo, url, foco, rotulo, onde, minutos, original=False):
    return leitura("go:" + chave, "site", titulo, url, foco, rotulo, onde, original, minutos)


def ensaio(t, contexto, passos, meca, pronto):
    return {"tipo": "ensaio", "t": t, "contexto": contexto, "passos": passos, "meca": meca, "pronto": pronto}


NUMEROS = (
    "VUs     Alvo          req/s (ideal)     p99 extra    pico        CPU-s/1.000\n"
    "1.000   Go            200,0 (200)       2,0 ms       46 MiB      0,137\n"
    "1.000   Java JVM      199,9 (200)       8,2 ms       450 MiB     0,694\n"
    "1.000   Java Native   199,9 (200)       76,0 ms      297 MiB     0,489\n"
    "5.000   Go            999,8 (1.000)     2,0 ms       207 MiB     0,077\n"
    "5.000   Java JVM      994,1 (1.000)     278,5 ms     973 MiB     0,495\n"
    "5.000   Java Native   866,6 (1.000)     2.506,7 ms   961 MiB     0,736\n"
    "10.000  Go            1.999,6 (2.000)   2,1 ms       407 MiB     0,060\n"
    "10.000  Java JVM      0: 100% de erros, OutOfMemoryError\n"
    "10.000  Java Native   0: 100% de erros, morto por falta de memória\n"
    "\n"
    "Trilha otimizada, 10.000 VUs\n"
    "Go otimizado     1.999,5 req/s   2,2 ms       343 MiB     0,059\n"
    "JVM otimizada    1.992,5 req/s   88,2 ms      953 MiB     0,317   (2,8x a memória, 5,4x a CPU)\n"
    "Native otimizado 1.650,3 req/s   3.376,7 ms   889 MiB     0,429   (82,5% do ideal)\n"
    "\n"
    "Pronto para tráfego: Go 122 ms · Native 164 ms · JVM 2.319 ms (1.156 ms com AOT Cache)"
)

MODS = [
    # ------------------------------------------------------------------ G-01
    {
        "id": "G-01", "g": "Abertura e benchmark · 0 a 9 min",
        "t": "Por que Go, e o que o benchmark mediu",
        "q": "Por que um time de BFFs deveria considerar Go, e o que exatamente o benchmark que você fez prova, e não prova?",
        "prod": "Os primeiros nove minutos decidem se a plateia confia no resto. O time precisa sair com três ideias: onde Go é a melhor escolha, quanto custou manter 10.000 requisições esperando I/O em cada plataforma e qual é o limite desse teste.",
        "conceitos": "Linguagem pequena e compilada; binário estático; concorrência na própria linguagem; carga limitada por espera de I/O; VUs (usuários virtuais) e vazão ideal; overhead de p99; memória de pico e CPU-s por 1.000 requisições; tempo até ficar pronto para tráfego; rodada padrão e trilha otimizada; o limite do cenário.",
        "dentro": [
            "Go nasceu no Google em 2007 para resolver problemas de engenharia de software em escala: compilação lenta, dependências confusas e código que cada time escrevia de um jeito. É o argumento do texto do Rob Pike desta leitura. As escolhas que saem disso são as que a apresentação mostra: linguagem pequena, um formato só (gofmt), um binário estático sem runtime para instalar e concorrência na própria linguagem. Por isso Go brilha em serviços de rede, CLIs e infraestrutura (Kubernetes, Docker e Terraform são escritos em Go), e não é a primeira escolha para dados e machine learning ou para interfaces gráficas.",
            "O benchmark mede o caso típico de um BFF: cada requisição chama uma API que responde em 5 s, e o handler não faz trabalho de CPU. Cada alvo roda sozinho com 2 vCPU e 1 GB, e o k6 sobe 1.000, 5.000 e 10.000 VUs sem pausa, então a vazão ideal é VUs ÷ 5 s: 200, 1.000 e 2.000 req/s. O overhead de p99 é o p99 menos os 5 s da API. Com 1.000 VUs os três alvos entregam o ideal, mas o custo já difere: o Go usa 46 MiB de pico e 0,137 CPU-s por 1.000 requisições; a JVM, 450 MiB e 0,694. Com 5.000, o Native Image cai para 866,6 req/s, por causa das pausas do Serial GC (47,8% do tempo em pausa nos diagnósticos). Com 10.000, as duas variantes Java esgotam 1 GB: a JVM com OutOfMemoryError e o Native morto pelo kernel; o Go entrega 1.999,6 req/s com 407 MiB.",
            "A trilha otimizada é o que torna a comparação justa. Com Jetty no lugar do Tomcat, G1, AOT Cache e heap em 70%, a JVM aguenta os 10.000 VUs (1.992,5 req/s), mas usa 953 MiB de pico contra 343 MiB do Go otimizado (2,8 vezes) e 0,317 CPU-s por 1.000 requisições contra 0,059 (5,4 vezes). No startup, o Go fica pronto em 122 ms, o Native em 164 ms e a JVM em 2.319 ms (1.156 ms com AOT Cache). E o limite precisa ser dito em voz alta: é só espera de I/O, sem TLS, banco ou serialização pesada, e os ajustes servem a este teste.",
        ],
        "exemplos": [
            {"t": "Os números que você precisa saber de cor", "txt": "Rodada 20261102-005118 (padrão) e 20261102-215054 (otimizada), mediana de 3 repetições, 2 vCPU e 1 GB por alvo.",
             "cod": [["A tabela", NUMEROS]]},
        ],
        "leituras": [
            leitura("go:pike-splash", "post", "Go at Google: Language Design in the Service of Software Engineering",
                    "https://go.dev/talks/2012/splash.article",
                    "os problemas que motivaram a linguagem (compilação, dependências, escala de times) e como cada escolha responde a eles",
                    "Rob Pike: Go at Google (2012)", "Texto de engenharia", False, 15),
            site("bench-readme", "java_vt-vs-golang", REPO_BENCH,
                 "o README: o cenário, os resultados da rodada padrão e a trilha otimizada, com a troca do Tomcat pelo Jetty",
                 "O repositório do benchmark", "GitHub · PauloLoboNeto", 15, original=True),
        ],
        "perguntas": [
            "Em que tipo de serviço Go costuma ser a melhor escolha, e em qual não é?",
            "Por que a vazão ideal com 5.000 VUs é 1.000 req/s, e o que o overhead de p99 mede?",
            "Com 10.000 VUs e 1 GB, o que aconteceu com cada alvo na rodada padrão?",
            "O que a trilha otimizada mudou no Java, e quanto ele ainda custou a mais que o Go?",
            "Qual é o limite do cenário do benchmark, e por que ele precisa ser dito na apresentação?",
        ],
        "pratica": ensaio(
            "Os nove minutos de abertura: por que Go e o benchmark (slides 1 a 7)",
            "Blocos 0–3 e 3–9 da agenda. O objetivo é a plateia confiar nos números e saber o limite deles.",
            [
                "Sem olhar os slides, diga em voz alta, em 2 minutos, onde Go brilha, onde não é a primeira escolha e por quê. Cronometre.",
                "Abra os slides 4 e 5 e explique a tabela da rodada padrão em 3 minutos, começando pela coluna de custo (memória e CPU), não pela vazão.",
                "Treine a resposta para \"então o Java não serve?\": use o slide 7 (trilha otimizada) e diga o limite do cenário em uma frase.",
            ],
            "As frases de abertura decoradas e a explicação do slide 5 em até 3 minutos.",
            ["Você diz os números de 10.000 VUs sem olhar", "Você explica a vazão ideal (VUs ÷ 5 s) e o overhead de p99", "Você diz o limite do cenário antes que perguntem"],
        ),
    },
    # ------------------------------------------------------------------ G-02
    {
        "id": "G-02", "g": "Go para quem vem de Java · 9 a 15 min",
        "t": "Struct, interface implícita e composição",
        "q": "Como um desenvolvedor Java traduz classe, herança, implements e null para Go sem levar os vícios junto?",
        "prod": "Boa parte do time vem de Java. Se entenderem struct, interface implícita e composição nos seis minutos do bloco, leem o resto do código da demo sozinhos; se não, cada slide seguinte vira tradução.",
        "conceitos": "Struct e métodos com receptor (valor ou ponteiro); visibilidade pela primeira letra; tags de struct no lugar de anotações; função construtora NovoX; valor zero no lugar de null; interface satisfeita implicitamente; interface pequena declarada por quem usa; embedding como composição, que não cria subtipo; aceite interfaces, devolva structs.",
        "dentro": [
            "Em Java, Perfil seria uma classe com campos privados, getters, setters e anotações do Jackson. No BFF da demo, é uma struct de três campos com tags json; o campo com letra maiúscula é público para quem está fora do pacote, e acabou. Métodos se declaram para o tipo com um receptor, como em func (s *Servico) Home(...): o receptor ponteiro deixa o método alterar a struct e evita copiá-la; o receptor valor trabalha numa cópia. Não há construtor: a convenção é uma função NovoServico que monta a struct. E o valor zero (string vazia, 0, false, nil) já é utilizável, o que tira o null do caminho na maior parte dos casos.",
            "A interface é a maior virada para quem vem de Java. PerfilBuscador está declarada em internal/bff, o pacote que a usa; PerfilAPI, em internal/downstream, só tem o método BuscarPerfil com a mesma assinatura, e isso basta: o compilador confere a satisfação pela forma, sem implements. Por isso a convenção é interface pequena (um ou dois métodos), no pacote de quem consome, e \"aceite interfaces, devolva structs\". O teste do serviço usa perfilFake, uma struct de poucas linhas, sem framework de mock.",
            "Não existe herança. O embedding (type ClienteVIP struct { Perfil; Limite float64 }) promove os campos e os métodos de Perfil, mas ClienteVIP não é um Perfil: uma função que pede Perfil não aceita ClienteVIP. Polimorfismo vem de interfaces. Seja justo com o Java moderno: o record (Java 16+) resolve boa parte do boilerplate de modelo; a diferença grande continua em herança e em quem declara a interface.",
        ],
        "exemplos": [
            {"t": "A interface do jeito Java e do jeito Go", "txt": "O vício mais comum de quem vem de Java é uma interface para cada struct, ao lado da implementação, com tudo o que ela faz.",
             "cod": [
                 ["Errado: interface gigante ao lado da implementação",
                  "// internal/downstream/perfil.go\n"
                  "type IPerfilService interface {\n"
                  "    BuscarPerfil(ctx context.Context, id string) (bff.Perfil, error)\n"
                  "    SalvarPerfil(ctx context.Context, p bff.Perfil) error\n"
                  "    ListarPerfis(ctx context.Context) ([]bff.Perfil, error)\n"
                  "    // ...e mais sete métodos que o serviço nunca usa\n"
                  "}\n"
                  "type PerfilServiceImpl struct{ /* ... */ }"],
                 ["Certo: interface pequena, no pacote de quem usa",
                  "// internal/bff/servico.go\n"
                  "type PerfilBuscador interface {\n"
                  "    BuscarPerfil(ctx context.Context, id string) (Perfil, error)\n"
                  "}\n"
                  "\n"
                  "// internal/bff/servico_test.go (simplificado): o fake satisfaz a interface sem declarar\n"
                  "type perfilFake struct {\n"
                  "    perfil Perfil\n"
                  "    err    error\n"
                  "}\n"
                  "func (f perfilFake) BuscarPerfil(ctx context.Context, id string) (Perfil, error) {\n"
                  "    return f.perfil, f.err\n"
                  "}"],
             ]},
        ],
        "leituras": [
            lgo(7, "Types, Methods, and Interfaces",
                "métodos e receptores, embedding como composição, interfaces implícitas e a regra de aceitar interfaces e devolver structs"),
        ],
        "perguntas": [
            "Qual a diferença entre um método com receptor ponteiro e um com receptor valor, e quando usar cada um?",
            "Por que a interface PerfilBuscador fica em internal/bff e não ao lado de PerfilAPI?",
            "ClienteVIP embute Perfil: uma função que recebe Perfil aceita ClienteVIP? Por quê?",
            "O que faz o papel do construtor e do null do Java no código da demo?",
        ],
        "pratica": ensaio(
            "Go para quem vem de Java (slides 8 a 11)",
            "Bloco 9–15 da agenda. Você mostra o código no editor, não só nos slides.",
            [
                "Abra internal/bff/modelo.go e internal/bff/servico.go e explique em voz alta, em 2 minutos, a struct, a tag json e o NovoServico, comparando com a classe Java do slide 9.",
                "Ensaie a pergunta \"onde está o implements?\": mostre PerfilBuscador em internal/bff, PerfilAPI em internal/downstream e o perfilFake no servico_test.go.",
                "Explique embedding com o exemplo do ClienteVIP sem olhar as notas, e diga em uma frase por que não é herança.",
            ],
            "O caminho no editor decorado: modelo.go, servico.go (topo), downstream/apis.go e servico_test.go.",
            ["Você faz o bloco em até 6 minutos", "Você explica a interface implícita sem usar a palavra implements"],
        ),
    },
    # ------------------------------------------------------------------ G-03
    {
        "id": "G-03", "g": "Tratamento de erros · 15 a 19 min",
        "t": "Erros como valores, e um lugar só decide o status",
        "q": "Como Go trata erro sem exceção, e como a demo transforma uma falha de dependência no status HTTP certo?",
        "prod": "É onde quem vem de Java mais estranha (\"if err != nil em todo lugar\"). O time precisa sair entendendo que o erro está na assinatura, que %w embrulha sem perder a causa e que um ErrorHandler central decide status e log.",
        "conceitos": "error como valor de retorno; erros sentinela (errors.New); embrulhar com fmt.Errorf e %w, inclusive dois %w (Go 1.20+); errors.Is e errors.As; tratar o erro uma vez só (ou loga, ou devolve); panic e recover só para o inesperado; o ErrorHandler do Fiber como o @ControllerAdvice; o detalhe no log, a mensagem curta na resposta.",
        "dentro": [
            "Em Go, uma função que pode falhar devolve error como último valor, e quem chama decide na hora com if err != nil. Não há exceção subindo escondida pelas camadas, como uma RuntimeException no Java, que não aparece na assinatura. A verbosidade é o preço de ver todo ponto de falha no código. A regra que evita o pior dos dois mundos é tratar o erro uma vez só: ou você loga, ou devolve com contexto, nunca os dois em toda camada.",
            "No getJSON de internal/downstream, cada falha ganha contexto sem perder a causa. Um 404 vira fmt.Errorf(\"GET %s: %w\", endereco, bff.ErrNaoEncontrado): a mensagem diz qual URL, e errors.Is(err, bff.ErrNaoEncontrado) continua verdadeiro lá em cima. Uma falha de rede usa dois %w, recurso do Go 1.20: fmt.Errorf(\"%w: chamando %s: %w\", bff.ErrDependencia, endereco, err). Se o err for o prazo estourado, o mesmo erro é, ao mesmo tempo, falha de dependência e context.DeadlineExceeded. errors.As serve quando você precisa do tipo concreto, como o *fiber.Error, que carrega o código HTTP.",
            "O handler do Fiber só faz return err; o TratarErro, registrado como ErrorHandler no fiber.Config, chama StatusDoErro e decide: prazo estourado é 504, não encontrado é 404, dependência é 502, um *fiber.Error usa o próprio código e o resto é 500. A ordem do switch importa, porque o timeout chega embrulhado junto com ErrDependencia e precisa virar 504. O log sai com o erro completo e o trace_id; a resposta leva só {\"erro\":\"Not Found\"}, porque o detalhe pode expor URLs internas.",
        ],
        "exemplos": [
            {"t": "Logar em toda camada contra embrulhar e decidir num lugar só",
             "cod": [
                 ["Errado: loga aqui, devolve outro erro e a causa some",
                  "resp, err := c.Do(req)\n"
                  "if err != nil {\n"
                  "    log.Printf(\"erro: %v\", err)       // loga aqui...\n"
                  "    return errors.New(\"falha na API\") // ...e devolve outro erro: errors.Is não acha mais nada\n"
                  "}"],
                 ["Certo: embrulha com %w e o ErrorHandler decide",
                  "resp, err := c.Do(req)\n"
                  "if err != nil {\n"
                  "    return fmt.Errorf(\"%w: chamando %s: %w\", bff.ErrDependencia, endereco, err)\n"
                  "}\n"
                  "\n"
                  "// internal/api/erros.go\n"
                  "switch {\n"
                  "case errors.Is(err, context.DeadlineExceeded):\n"
                  "    return fiber.StatusGatewayTimeout // 504 ganha do 502\n"
                  "case errors.Is(err, bff.ErrNaoEncontrado):\n"
                  "    return fiber.StatusNotFound\n"
                  "case errors.Is(err, bff.ErrDependencia):\n"
                  "    return fiber.StatusBadGateway\n"
                  "}"],
             ]},
        ],
        "leituras": [
            lgo(9, "Errors", "erros sentinela, embrulhar erros, errors.Is e errors.As, e quando usar panic e recover"),
        ],
        "perguntas": [
            "O que o %w faz que o %v não faz, e como o errors.Is depende disso?",
            "Por que o erro de timeout da demo vira 504 e não 502, mesmo embrulhado com ErrDependencia?",
            "Qual a diferença entre errors.Is e errors.As? Dê um exemplo da demo para cada.",
            "Por que a resposta para o cliente não leva a mensagem completa do erro?",
        ],
        "pratica": ensaio(
            "Tratamento de erros (slides 12 e 13)",
            "Bloco 15–19 da agenda, com um curl ao vivo.",
            [
                "Abra internal/downstream/apis.go e explique em 2 minutos os erros sentinela e o %w duplo, sem olhar o slide 12.",
                "Com make up e make logs abertos, rode curl -i localhost:8080/v1/clientes/x1/home e mostre a resposta curta e o log completo com trace_id.",
                "Treine a resposta para \"não fica verboso?\" em até 30 segundos e explique a ordem do switch do StatusDoErro.",
            ],
            "O curl do 404 com o log ao lado, e a frase sobre tratar o erro uma vez só.",
            ["Você mostra o 404 e o log sem procurar comando", "Você explica por que o timeout vira 504"],
        ),
    },
    # ------------------------------------------------------------------ G-04
    {
        "id": "G-04", "g": "Goroutines e concorrência · 19 a 27 min",
        "t": "Goroutines e o agendador: G, M e P",
        "q": "Por que esperar I/O custa tão pouco em Go, a ponto de 10.000 requisições paradas caberem em 407 MiB?",
        "prod": "É o argumento técnico que explica o benchmark. O time precisa sair sabendo o que é uma goroutine, quem a agenda e o que acontece quando ela espera a rede.",
        "conceitos": "Goroutine com pilha pequena que cresce; modelo G, M e P; GOMAXPROCS e o limite de CPU do container (Go 1.25+); fila local por P e roubo de trabalho; netpoller (epoll no Linux) estacionando goroutines em I/O; preempção assíncrona (Go 1.14+); as virtual threads do Java 21 como a mesma ideia.",
        "dentro": [
            "Uma goroutine começa com uma pilha de poucos KB que cresce quando precisa, e criar uma é barato, então dá para ter dezenas de milhares num processo. Quem as executa é o agendador do runtime, no modelo G, M e P: G é a goroutine, M é uma thread do sistema operacional e P é um processador lógico, a licença para rodar código Go. Existem GOMAXPROCS P's, cada um com uma fila local de goroutines prontas; quando a fila de um P esvazia, ele rouba trabalho de outro. Desde o Go 1.25, o GOMAXPROCS respeita o limite de CPU do container: com cpus: \"1.5\" no compose da demo, ele vale 2, mesmo numa máquina com mais núcleos.",
            "O que explica o benchmark é o netpoller. Quando uma goroutine lê de um socket que ainda não tem dados, o runtime não bloqueia a thread: registra o socket no epoll (no Linux), estaciona a goroutine e a thread segue com outra. Quando a resposta chega, a goroutine volta para uma fila e continua de onde parou. Por isso 10.000 requisições esperando os 5 s da API custaram 407 MiB e 0,06 CPU-s por 1.000 requisições na rodada padrão: eram milhares de goroutines paradas, quase sem uso de CPU.",
            "As virtual threads do Java 21 aplicam a mesma ideia à JVM. A diferença é de histórico: em Go isso é o padrão desde a primeira versão, e toda a biblioteca padrão foi escrita contando com isso. O agendador também é preemptivo desde o Go 1.14: uma goroutine presa num laço de CPU não segura o P para sempre.",
        ],
        "leituras": [
            cig(6, "Goroutines and the Go Runtime",
                "o roubo de trabalho e como o runtime distribui as goroutines pelas threads; o livro é de 2017, antes da preempção assíncrona"),
        ],
        "perguntas": [
            "O que são G, M e P, e quantos P existem no container da demo?",
            "O que acontece com a thread quando uma goroutine espera a resposta de uma API?",
            "Por que 10.000 requisições esperando 5 s custaram tão pouca CPU no Go?",
            "O que as virtual threads do Java 21 têm em comum com as goroutines, e o que muda?",
        ],
        "pratica": ensaio(
            "Goroutines (slide 14)",
            "Abertura do bloco 19–27. Um slide só, mas é o que liga a linguagem aos números do benchmark.",
            [
                "Desenhe à mão o modelo G, M e P com o netpoller e explique o desenho em voz alta em 2 minutos.",
                "Rode docker compose logs bff | grep gomaxprocs e explique o gomaxprocs 2 contra o num_cpu da sua máquina.",
                "Treine a ponte com o benchmark: em 30 segundos, ligue as goroutines estacionadas aos 407 MiB com 10.000 VUs.",
            ],
            "O desenho de G, M e P e a frase que liga o netpoller ao benchmark.",
            ["Você explica o modelo sem ler o slide", "Você sabe por que o GOMAXPROCS é 2 no container"],
        ),
    },
    # ------------------------------------------------------------------ G-05
    {
        "id": "G-05", "g": "Goroutines e concorrência · 19 a 27 min",
        "t": "Context, errgroup, channels e o detector de corrida (demo 1)",
        "q": "Como o serviço chama duas APIs em paralelo, com um prazo só, e cancela uma quando a outra falha?",
        "prod": "É a demo 1 e o coração do BFF. O time precisa sair sabendo usar context e errgroup no dia seguinte, e sabendo onde channel e mutex entram.",
        "conceitos": "context.WithTimeout e cancel; o ctx como primeiro parâmetro; errgroup.WithContext: o primeiro erro cancela o grupo; a relação de acontece-antes do Wait; channel e select (CSP: compartilhe memória comunicando); sync.Mutex e sync/atomic; vazamento de goroutine; go test -race.",
        "dentro": [
            "Servico.Home cria um prazo para a operação inteira com context.WithTimeout(ctx, s.timeout), 800 ms na demo, e o defer cancel() libera o timer. O errgroup.WithContext devolve um grupo e um gctx derivado; cada g.Go roda uma chamada numa goroutine. Quando uma devolve erro, o gctx é cancelado e a outra chamada, que respeita o contexto (a requisição é criada com http.NewRequestWithContext), para na hora. O g.Wait espera as duas e devolve o primeiro erro.",
            "perfil e ofertas são escritos dentro das goroutines e lidos depois do Wait, sem mutex. Isso é seguro porque o Wait cria uma relação de acontece-antes: tudo o que as goroutines fizeram está visível depois que ele retorna. Ler essas variáveis antes do Wait seria uma corrida de dados, e o go test -race acusa isso em tempo de execução. O teste do serviço prova os três comportamentos: monta a home, estoura o prazo e cancela a outra chamada quando uma falha, tudo com -race ligado.",
            "Channel é para dados fluindo entre goroutines, como no cmd/carga: vinte goroutines fazem requisições e mandam os resultados por um channel para uma única goroutine que agrega, sem mutex (\"não comunique compartilhando memória; compartilhe memória comunicando\"). Mutex é para estado compartilhado de verdade, como o cache da demo; atomic, para flags e contadores, como os botões da demo. E toda goroutine precisa de um jeito de terminar (ctx cancelado, channel fechado ou Wait); senão vira vazamento, e o go_goroutines sobe sem parar no dashboard.",
        ],
        "exemplos": [
            {"t": "Ler antes de esperar contra o errgroup com prazo",
             "cod": [
                 ["Errado: corrida de dados e erro ignorado",
                  "var perfil Perfil\n"
                  "go func() { perfil, _ = s.perfil.BuscarPerfil(ctx, id) }()\n"
                  "return montar(perfil) // lê antes de a goroutine terminar: o -race acusa"],
                 ["Certo: um prazo, o errgroup e a leitura depois do Wait",
                  "ctx, cancel := context.WithTimeout(ctx, s.timeout)\n"
                  "defer cancel()\n"
                  "g, gctx := errgroup.WithContext(ctx)\n"
                  "g.Go(func() error {\n"
                  "    var err error\n"
                  "    perfil, err = s.perfil.BuscarPerfil(gctx, id)\n"
                  "    return err\n"
                  "})\n"
                  "// ...o mesmo para as ofertas\n"
                  "if err := g.Wait(); err != nil {\n"
                  "    return Home{}, err\n"
                  "}"],
             ]},
        ],
        "leituras": [
            lgo(12, "Concurrency in Go", "quando usar concorrência, canais e select, os padrões e quando preferir mutex"),
            lgo(14, "The Context", "só a parte de cancelamento e prazos; pule a de valores no contexto", minutos=15),
        ],
        "perguntas": [
            "O que acontece com a chamada de ofertas quando a de perfil devolve erro dentro do errgroup?",
            "Por que dá para ler perfil e ofertas depois do Wait sem mutex?",
            "Quando usar channel, quando usar mutex e quando usar atomic? Dê um exemplo da demo para cada.",
            "O que é um vazamento de goroutine e onde ele aparece no dashboard?",
        ],
        "pratica": ensaio(
            "Concorrência e a demo 1 (slides 15 a 17)",
            "Bloco 19–27 da agenda, com a primeira demo ao vivo.",
            [
                "Explique o método Home de internal/bff/servico.go em 3 minutos, linha a linha, sem o slide 16.",
                "Rode a demo 1 inteira: o curl com %{time_total}, make apis-lentas, o 504 em cerca de 0,80 s e make apis-normais. Anote quanto tempo levou.",
                "Rode make teste e explique em 1 minuto o que o -race verificou.",
                "Treine a resposta para \"e se eu usar channel em vez de errgroup?\", usando o cmd/carga como exemplo.",
            ],
            "A demo 1 cronometrada em até 3 minutos, com o 504 aparecendo.",
            ["A demo 1 roda sem você procurar comando", "Você explica o cancelamento do errgroup sem olhar"],
        ),
    },
    # ------------------------------------------------------------------ G-06
    {
        "id": "G-06", "g": "Fiber · 27 a 31 min",
        "t": "Fiber por dentro: fasthttp, middleware e três cuidados",
        "q": "O que o Fiber faz de diferente do net/http, e que cuidados isso cobra de quem escreve o handler?",
        "prod": "Foi o servidor do benchmark, e é provável que o time o use. A plateia precisa sair com o modelo mental (Express sobre fasthttp) e os três cuidados que só viram bug sob carga.",
        "conceitos": "fasthttp e pools de objetos por requisição; o fiber.Ctx reaproveitado (valores válidos só dentro do handler); strings.Clone e Immutable: true; c.Context() e c.SetContext(); o Ctx nunca é cancelado; middleware em cadeia com c.Next(); ErrorHandler e recover; timeouts do servidor sem limite por padrão; o Fiber v3 pede Go 1.26 ou mais novo; o ServeMux da biblioteca padrão com método e curinga (Go 1.22+).",
        "dentro": [
            "O Fiber é um framework no estilo do Express construído sobre o fasthttp, não sobre o net/http. O fasthttp mantém pools de objetos de requisição e resposta e os reaproveita entre requisições, o que corta alocações: é o \"zero allocation\" da documentação. O preço é que o que o fiber.Ctx devolve (c.Params, c.Get, o corpo) aponta para memória que volta ao pool quando o handler termina. Por isso a primeira linha do handler da demo é id := strings.Clone(c.Params(\"id\")): o id vai para goroutines e pode ir para um cache. Guardar sem copiar é o bug clássico: depois, o valor guardado mostra o id de outra requisição. A alternativa é ligar Immutable: true no fiber.Config, que copia tudo e perde parte do ganho.",
            "O fiber.Ctx implementa context.Context, mas nunca é cancelado; o contexto de verdade é o c.Context(), que o middleware obs.Instrumentar troca com c.SetContext() para carregar o span do trace. Passe c.Context() adiante, nunca o c, e ponha prazo no serviço, porque o Fiber não cancela nada quando o cliente desiste. Os timeouts do servidor (ReadTimeout, WriteTimeout e IdleTimeout) começam em zero, que é sem limite; a demo configura os três.",
            "O resto lembra o Express e o Spring: fiber.New com a Config, app.Use(recoverer.New()) para um panic virar 500 em vez de derrubar o processo, e rotas com uma cadeia de handlers, em que cada middleware chama c.Next(). Na demo, a rota é app.Get(rota, obs.Instrumentar(...), handler.Home). O próprio benchmark tem um exemplo do cuidado com o pool: c.Send podia reter um buffer que voltava ao pool, e foi trocado por c.Response().SetBody(), que copia. O ServeMux da biblioteca padrão também roteia por método e curinga desde o Go 1.22, mas não entrou na medição.",
        ],
        "exemplos": [
            {"t": "Guardar o que o Ctx devolve contra copiar antes",
             "cod": [
                 ["Errado: guardar a string que aponta para o pool",
                  "func (h *Handler) Home(c fiber.Ctx) error {\n"
                  "    id := c.Params(\"id\")   // memória que volta ao pool no fim do handler\n"
                  "    h.recentes.Guardar(id) // depois, pode virar o id de outra requisição\n"
                  "    home, err := h.servico.Home(c, id) // e o c nunca é cancelado\n"
                  "    // ...\n"
                  "}"],
                 ["Certo: copiar e passar o c.Context()",
                  "func (h *Handler) Home(c fiber.Ctx) error {\n"
                  "    id := strings.Clone(c.Params(\"id\"))\n"
                  "    home, err := h.servico.Home(c.Context(), id) // o serviço põe o prazo\n"
                  "    if err != nil {\n"
                  "        return err // o ErrorHandler decide o status\n"
                  "    }\n"
                  "    return c.JSON(home)\n"
                  "}"],
             ]},
        ],
        "leituras": [
            site("fiber-docs", "Fiber: Zero Allocation e Ctx", "https://docs.gofiber.io/",
                 "a seção Zero Allocation (por que os valores do Ctx valem só dentro do handler e como copiá-los); depois, na página Ctx, Context e SetContext",
                 "Documentação do Fiber v3", "docs.gofiber.io", 15),
            site("bench-fiber", "java_vt-vs-golang: o alvo Go", REPO_BENCH + "/tree/main/go-fiber",
                 "o main.go: o handler, o cliente fasthttp e o comentário sobre c.Send e SetBody",
                 "O código Go do benchmark", "GitHub · PauloLoboNeto", 10, original=True),
        ],
        "perguntas": [
            "Por que guardar o resultado de c.Params sem copiar é um bug, e quando ele aparece?",
            "Por que o serviço recebe c.Context() e não o próprio c?",
            "Quais são os timeouts padrão do servidor no Fiber, e o que a demo configura?",
            "Como um middleware do Fiber passa a vez para o próximo, e onde fica o de observabilidade na demo?",
        ],
        "pratica": ensaio(
            "Fiber (slides 18 e 19)",
            "Bloco 27–31. Antes de começar o bloco, inicie make carga no terminal separado.",
            [
                "Abra cmd/bff/main.go e explique a montagem do app em 2 minutos: Config, recover, a rota com o middleware e o handler.",
                "Explique os três cuidados do slide 19 sem olhar, cada um com o exemplo do handler da demo.",
                "Treine a resposta para \"por que Fiber e não a biblioteca padrão?\": o benchmark mediu Fiber, o ServeMux não entrou na medição e vale medir os dois no nosso caso.",
            ],
            "Os três cuidados em uma frase cada, com o exemplo do handler.",
            ["Você lembra de iniciar a carga no começo do bloco", "Você explica o zero allocation sem jargão"],
        ),
    },
    # ------------------------------------------------------------------ G-07
    {
        "id": "G-07", "g": "Toolchain e dependências · 31 a 35 min",
        "t": "O que vem no comando go, e como o go.mod escolhe as versões",
        "q": "O que vem pronto no comando go, o que é instalado à parte, e como o go.mod escolhe a versão de cada dependência?",
        "prod": "O time vai trocar Maven ou Gradle por isto. Precisa sair sabendo o que é do go e o que é externo, e como go.mod, go.sum, a seleção de versão mínima e o proxy interno funcionam.",
        "conceitos": "go build (GOOS e GOARCH), go test (-race, -bench, -cover, -fuzz), go vet, gofmt, go fix, go mod, go work, go generate, go tool pprof e trace; govulncheck (do time do Go, instalado à parte), golangci-lint e dlv (comunidade); go.mod e go.sum; banco público de checksums; seleção de versão mínima (MVS); GOPROXY e GOPRIVATE; go mod vendor; diretiva tool (Go 1.24+); binário estático com CGO_ENABLED=0.",
        "dentro": [
            "O essencial vem num comando só. go build gera um binário estático (com CGO_ENABLED=0, sem libc) e compila para outra plataforma trocando GOOS e GOARCH. go test roda testes, benchmarks (-bench), cobertura (-cover), fuzzing (-fuzz) e o detector de corrida (-race). go vet acha bugs que compilam; gofmt encerra a discussão de estilo; go fix moderniza o código; go tool pprof e go tool trace leem os perfis. Fora do binário ficam o govulncheck, mantido pelo time do Go e instalado à parte (ele só avisa das vulnerabilidades que o seu código realmente chama), e o golangci-lint e o dlv, da comunidade.",
            "O go.mod lista o módulo, a versão do Go e as dependências com versão exata; o go.sum guarda o hash de cada módulo, conferido contra um banco público de checksums, para que todo mundo baixe exatamente os mesmos bytes. A grande diferença para o Maven é a seleção de versão mínima (MVS): para cada dependência, o Go usa a menor versão que atende a todos os requisitos do grafo, e não a mais nova publicada. Nada sobe sozinho; só sobe quando alguém pede com go get. Com isso o build é reproduzível sem um lockfile à parte.",
            "Na empresa, GOPROXY aponta para o proxy interno (Artifactory ou Nexus) e GOPRIVATE diz quais módulos são privados, para não consultá-los no proxy nem no banco de checksums públicos. go mod vendor copia as dependências para o repositório quando o build precisa ser offline. Desde o Go 1.24, a diretiva tool fixa ferramentas de desenvolvimento no go.mod, como o govulncheck, com a mesma versão para o time todo. O Dockerfile da demo usa tudo isso: copia go.mod e go.sum primeiro, para o go mod download ficar em cache, e gera uma imagem distroless.",
        ],
        "leituras": [
            lgo(10, "Modules, Packages, and Imports",
                "go.mod e go.sum, a seleção de versão mínima, os servidores proxy e os módulos privados", minutos=25),
        ],
        "perguntas": [
            "O que a seleção de versão mínima escolhe quando dois módulos pedem versões diferentes da mesma dependência?",
            "Para que serve o go.sum, e o que acontece se um byte de um módulo mudar?",
            "Para que servem GOPROXY e GOPRIVATE na rede da empresa?",
            "O que vem no comando go e o que é instalado à parte: gofmt, go vet, govulncheck, golangci-lint e dlv?",
        ],
        "pratica": ensaio(
            "Toolchain e dependências (slides 20 e 21)",
            "Bloco 31–35. Mostre saídas guardadas: não rode lint e vuln ao vivo.",
            [
                "Rode make lint e make vuln e guarde as saídas para mostrar na apresentação.",
                "Explique o go.mod do slide 21 em 2 minutos: módulo, versão do Go, require e tool.",
                "Explique a MVS com um exemplo: o módulo A pede x v1.2 e o B pede x v1.4; qual versão entra e por quê.",
            ],
            "As saídas de lint e vuln salvas e a explicação da MVS com o exemplo.",
            ["Você separa o que é do go e o que é externo sem errar", "Você explica a MVS em menos de um minuto"],
        ),
    },
    # ------------------------------------------------------------------ G-08
    {
        "id": "G-08", "g": "Observabilidade · 35 a 40 min",
        "t": "Logs, métricas e traces ligados pelo trace_id (demo 2)",
        "q": "Como um 404 vira uma linha de log, um ponto no gráfico e um trace com as duas chamadas lado a lado?",
        "prod": "É a demo 2. O time precisa ver que os três sinais se ligam pelo trace_id e que a regra de negócio não importa nenhuma biblioteca de observabilidade.",
        "conceitos": "Logs, métricas e traces; slog em JSON; trace_id e span_id no log; OpenTelemetry: span de servidor e de cliente; propagação W3C (cabeçalho traceparent); exportação OTLP para o Jaeger; histograma do Prometheus por rota e status; cardinalidade; métricas do runtime de graça; a porta interna de administração no papel do Actuator do Spring: health, /metrics, /info (debug.ReadBuildInfo) e /loglevel (slog.LevelVar).",
        "dentro": [
            "Os três sinais respondem perguntas diferentes: o log diz o que aconteceu, a métrica diz quanto e com que frequência, o trace diz onde o tempo foi gasto. O que os liga é o trace_id. Na demo, o middleware obs.Instrumentar, registrado na rota, lê o cabeçalho traceparent de quem chamou, abre o span do servidor e coloca o ctx com o span no c.Context(). Daí em diante, todo log feito com esse ctx sai com trace_id e span_id, porque o traceHandler de internal/obs/logger.go acrescenta os dois em cada registro do slog.",
            "As chamadas do serviço usam um cliente net/http com o transporte do otelhttp: cada chamada vira um span filho, e o traceparent vai no cabeçalho para as APIs de perfil e de ofertas, que também são instrumentadas. No Jaeger, o trace de uma requisição mostra o span do BFF e, abaixo dele, as duas chamadas lado a lado: é o errgroup visto de fora. Os spans saem em lote, por OTLP, para o Jaeger, e por isso aparecem alguns segundos depois.",
            "A única métrica escrita à mão é o histograma http_server_duracao_segundos, com rótulos de rota e status. A rota entra como padrão (GET /v1/clientes/:id/home), nunca com o id, para não criar uma série por cliente (explosão de cardinalidade). Todo o resto vem de graça no client do Prometheus: goroutines, heap, GC, CPU e GOMAXPROCS. Handler e serviço não importam OpenTelemetry nem Prometheus: trocar de ferramenta não mexe na regra de negócio.",
            "Quem vem do Spring vai perguntar pelo Actuator. Em Go não existe um: como não há um framework que cuide da aplicação inteira, cada peça é ligada à mão no main. Na demo, a porta interna 6060 (internal/obs/admin.go), fora do Service do Kubernetes, faz esse papel: /healthz e /readyz no lugar do health (o readyz vira 503 no graceful shutdown), /metrics no lugar do prometheus, /info no lugar do info (debug.ReadBuildInfo lê do próprio binário o módulo, a versão do Go e a do Fiber, e a versão vem do -ldflags -X), /loglevel no lugar do loggers (um slog.LevelVar compartilhado pelo logger, então make log-debug vale na hora, sem reiniciar) e o pprof no lugar do threaddump e do heapdump. O que não tem: env e configprops (a config vem de variáveis de ambiente) e shutdown (quem desliga é o SIGTERM do Kubernetes).",
        ],
        "exemplos": [
            {"t": "O rótulo da rota na métrica",
             "cod": [
                 ["Errado: a URL com o id vira uma série por cliente",
                  "duracaoHTTP.WithLabelValues(c.Path(), status) // /v1/clientes/42/home, /v1/clientes/43/home..."],
                 ["Certo: o padrão da rota",
                  "// cmd/bff/main.go\n"
                  "const rota = \"/v1/clientes/:id/home\"\n"
                  "app.Get(rota, obs.Instrumentar(\"bff\", \"GET \"+rota, api.StatusDoErro), handler.Home)\n"
                  "\n"
                  "// internal/obs/fiber.go: aqui, rota é \"GET /v1/clientes/:id/home\"\n"
                  "duracaoHTTP.WithLabelValues(rota, strconv.Itoa(status)).Observe(duracao.Seconds())"],
             ]},
        ],
        "leituras": [
            effgo(6, "Efficiency Observability", "logs, traces e métricas em Go, e o que cada sinal mostra sobre o comportamento do serviço"),
        ],
        "perguntas": [
            "Que pergunta cada sinal responde: log, métrica e trace?",
            "Como o trace_id chega à linha de log da demo?",
            "Por que a métrica usa o padrão da rota e não a URL com o id?",
            "Como o trace do BFF continua dentro da API de perfil?",
            "Quem vem do Spring pergunta pelo Actuator: o que faz esse papel na demo, e como o /loglevel troca o nível sem reiniciar?",
        ],
        "pratica": ensaio(
            "Observabilidade e a demo 2 (slides 22 e 23)",
            "Bloco 35–40, com a carga rodando desde o bloco de Fiber.",
            [
                "Com make logs aberto, rode curl -s localhost:8080/v1/clientes/x7/home, copie o trace_id e abra o trace no Jaeger. Cronometre: deve levar menos de 1 minuto.",
                "No Grafana, explique em 2 minutos os painéis de req/s por status, de latência e de GOMAXPROCS.",
                "Abra internal/obs/fiber.go e explique o middleware Instrumentar em 1 minuto.",
                "Mostre o \"Actuator\" da demo em 30 segundos: make info, make log-debug (aponte as linhas requisição atendida com trace_id no painel de logs) e make log-info. Depois treine a resposta para \"e o Actuator?\" usando a faixa do slide 23.",
            ],
            "A demo 2, do log ao trace, em menos de 1 minuto, e a resposta sobre o Actuator.",
            ["Você acha o trace pelo trace_id sem hesitar", "Você explica a cardinalidade com o exemplo da rota", "Você responde \"e o Actuator?\" sem olhar a tabela do README"],
        ),
    },
    # ------------------------------------------------------------------ G-09
    {
        "id": "G-09", "g": "CPU, memória e tuning · 40 a 46 min",
        "t": "Do dashboard ao pprof, e o que ajustar depois de medir (demo 3)",
        "q": "Como achar quem gasta CPU e memória num serviço Go, e o que ajustar depois de medir?",
        "prod": "É a demo 3, a mais impressionante e a mais arriscada. O time precisa sair com o caminho dashboard, pprof e código, e com a regra de medir antes de mexer.",
        "conceitos": "pprof: CPU, heap, goroutines e alocações; flame graph; go tool trace; alocação no heap; GC concorrente; GOGC; GOMEMLIMIT como limite macio, que não conserta vazamento; Green Tea GC (padrão desde o Go 1.26); GOMAXPROCS automático no container (1.25+); PGO com default.pgo; benchmarks com b.Loop; profiling contínuo.",
        "dentro": [
            "O caminho é sempre o mesmo: o dashboard mostra o sintoma, o pprof mostra onde e o código mostra o porquê. Na demo, make vazamento-on liga um cache sem limite que guarda 16 KiB por requisição; o painel de memória sobe em linha reta e o heap profile (make perfil-heap, View e Flame Graph) aponta GuardarNoCache. make cpu-on troca a montagem do layout por uma versão que concatena string dentro de um laço; a CPU sobe, o p95 piora e o perfil de CPU de 15 segundos aponta montarLayoutLento. O make bench mostra a mesma coisa em números.",
            "O GC do Go é concorrente: marca e varre enquanto o programa roda, com pausas curtas, e o custo dele cresce com a quantidade de alocação. O GOGC troca memória por CPU (quanto maior, menos ciclos e mais memória); o GOMEMLIMIT é um limite macio, e perto dele o GC trabalha mais para caber. Por isso a recomendação é 80% a 90% do limite do container (400 MiB num container de 512 MB na demo), e por isso ele não conserta vazamento: com o cache crescendo, o GC trabalha sem parar, a CPU sobe e o container acaba morto do mesmo jeito.",
            "O que vem automático hoje: o GOMAXPROCS respeita o limite de CPU do container desde o 1.25, e o Green Tea virou o coletor padrão no 1.26. O PGO usa um perfil de CPU de produção, salvo como default.pgo ao lado do main.go, para o compilador otimizar os caminhos quentes. Do benchmark vieram dois ajustes do Fiber: buffers de 2 KiB por conexão (o pico caiu de 407 para 343 MiB com 10.000 VUs, com o risco de rejeitar cabeçalhos maiores) e o limite de conexões por host do cliente fasthttp (o padrão de 512 viraria gargalo). O pprof é uma foto do momento; em produção, vale um profiling contínuo (Pyroscope ou o profiler do APM).",
        ],
        "exemplos": [
            {"t": "A montagem de layout da demo 3",
             "cod": [
                 ["Errado: string += dentro do laço",
                  "texto := \"\"\n"
                  "for i := 0; i < 400; i++ {\n"
                  "    texto += fmt.Sprintf(\"%s: R$ %.2f;\", o.Titulo, o.Valor) // copia tudo a cada volta\n"
                  "}"],
                 ["Certo: montar uma vez, com a capacidade certa",
                  "comps := make([]Componente, 0, len(ofertas)+1)\n"
                  "for _, o := range ofertas {\n"
                  "    comps = append(comps, Componente{\n"
                  "        Tipo:  \"card-oferta\",\n"
                  "        Texto: fmt.Sprintf(\"%s: R$ %.2f\", o.Titulo, o.Valor),\n"
                  "    })\n"
                  "}"],
             ]},
        ],
        "leituras": [
            effgo(9, "Data-Driven Bottleneck Analysis", "os perfis de CPU e de memória com pprof e como ler um flame graph"),
            site("gc-guide", "A Guide to the Go Garbage Collector", "https://go.dev/doc/gc-guide",
                 "as seções sobre o GOGC e sobre o limite de memória", "Documentação do Go · Guia do GC", "go.dev", 15),
        ],
        "perguntas": [
            "Qual o caminho do sintoma até a linha de código na demo de memória?",
            "Por que o GOMEMLIMIT não resolve um vazamento, e o que você vê no dashboard quando ele está perto do limite?",
            "Por que string += dentro de um laço é lento, e como o make bench mostra isso?",
            "Como o PGO usa um perfil de produção?",
            "Que dois ajustes do Fiber vieram do benchmark, e qual o risco do primeiro?",
        ],
        "pratica": ensaio(
            "CPU, memória e a demo 3 (slides 24 e 25)",
            "Bloco 40–46: a demo mais longa. Não deixe o vazamento ligado mais de 90 segundos.",
            [
                "Rode o caso de memória completo: make vazamento-on, o painel subindo, make perfil-heap no flame graph e make vazamento-off limpar. Cronometre: até 3 minutos.",
                "Rode o caso de CPU: make cpu-on, make perfil-cpu, mostre montarLayoutLento e faça make cpu-off, em até 2 minutos.",
                "Explique a tabela de tuning do slide 25 em 1 minuto, começando por \"medir antes de mexer\".",
            ],
            "A demo 3 inteira em até 5 minutos, com os dois flame graphs.",
            ["Você nunca deixa o vazamento passar de 90 segundos", "Você explica o GOMEMLIMIT sem dizer que ele resolve vazamento"],
        ),
    },
    # ------------------------------------------------------------------ G-10
    {
        "id": "G-10", "g": "Boas e más práticas · 46 a 50 min",
        "t": "Boas e más práticas, e as perguntas difíceis",
        "q": "Que regras o time deve seguir desde o primeiro dia, que vícios evitar, e como responder às perguntas que vão aparecer?",
        "prod": "É o fechamento do conteúdo e o aquecimento para as perguntas. O time leva uma lista curta para a revisão de código; você leva respostas curtas para os dez minutos finais.",
        "conceitos": "ctx como primeiro parâmetro e prazo em toda chamada externa; erro com %w tratado uma vez; interface pequena; handler fino; aceite interfaces, devolva structs; toda goroutine com saída; gofmt, vet, lint e -race no CI; configuração por ambiente; logs estruturados. Más práticas: ignorar erro, panic como fluxo, goroutine sem saída, guardar valor do Ctx, cache sem limite, string += em laço, http.DefaultClient e interface gigante.",
        "dentro": [
            "Quase toda boa prática da lista já apareceu na demo: o serviço recebe ctx como primeiro parâmetro e põe prazo; o erro é embrulhado com %w e tratado num lugar só; as interfaces têm um método e moram com quem as usa; o handler é fino e a regra de negócio não conhece o Fiber; toda goroutine termina pelo ctx ou pelo errgroup; a configuração vem de variáveis de ambiente; os logs são JSON com trace_id; o pprof e as métricas ficam na porta interna. Para o time, o que vale é transformar isso em pipeline (gofmt, go vet, golangci-lint e go test -race) e em revisão de código que olhe prazo, goroutines e erros.",
            "As más práticas também têm lugar na demo, e é isso que as torna memoráveis: ignorar erro com _ = apaga a falha; panic como controle de fluxo derruba o processo sem o recover; goroutine sem saída faz o go_goroutines subir; guardar valor do fiber.Ctx troca dados entre requisições; cache sem limite é o GuardarNoCache; string += em laço é o montarLayoutLento; http.DefaultClient não tem timeout e pendura a chamada; e a interface gigante ao lado da implementação é o vício mais comum de quem vem de Java.",
            "As perguntas que mais aparecem já têm resposta curta no README da demo: por que Fiber e não a biblioteca padrão (o benchmark mediu Fiber; vale medir os dois); injeção de dependência (construtor e struct, sem container); banco (database/sql ou pgx, com sqlc); a verbosidade dos erros (é o preço de ver toda falha); generics (desde o 1.18, com métodos genéricos no 1.27); migração de templates (text/template ou html/template, medindo antes e depois); virtual threads (no benchmark ajustado, o Java aguentou com 2,8 vezes a memória e 5,4 vezes a CPU); testes sem framework de mock (fakes que satisfazem a interface); e o Actuator (a porta 6060, com health, métricas, /info, /loglevel e pprof).",
        ],
        "leituras": [
            site("effective-go", "Effective Go", "https://go.dev/doc/effective_go",
                 "as seções sobre interfaces, erros e concorrência", "Documentação do Go · Effective Go", "go.dev", 20),
            site("code-review", "Go Code Review Comments", "https://go.dev/wiki/CodeReviewComments",
                 "a lista inteira: é a base de um checklist de revisão para o time", "Go Wiki · Code Review Comments", "go.dev", 15),
        ],
        "perguntas": [
            "Cite cinco boas práticas que aparecem na demo e onde cada uma está.",
            "Por que http.DefaultClient é uma má prática num BFF?",
            "Como você responde \"por que Fiber e não a biblioteca padrão?\" em 30 segundos?",
            "Como você responde \"o Java com virtual threads não resolve?\" usando o benchmark?",
        ],
        "pratica": ensaio(
            "Boas e más práticas e as perguntas (slides 26 a 29)",
            "Bloco 46–50 e os dez minutos de perguntas.",
            [
                "Rode make bench e guarde a saída para o slide 27.",
                "Leia em voz alta a tabela de perguntas do README e responda cada uma em até 30 segundos, sem ler a resposta.",
                "Escreva três perguntas difíceis que o seu time faria e prepare a resposta de cada uma.",
            ],
            "A saída do make bench e as respostas curtas ensaiadas.",
            ["Você responde as perguntas do README sem ler", "Você tem resposta para três perguntas do seu time"],
        ),
    },
    # ------------------------------------------------------------------ G-11
    {
        "id": "G-11", "g": "Ensaio geral · quinta-feira",
        "t": "O ensaio geral: 60 minutos cronometrados",
        "q": "A apresentação inteira cabe em 60 minutos, com as três demos funcionando e um plano B pronto?",
        "prod": "É o ensaio da quinta-feira. Sem ele, a sexta é a primeira vez em que as partes se encontram.",
        "conceitos": "Agenda de 60 minutos (50 de conteúdo e 10 de perguntas); três demos; cronometrar bloco a bloco; o que cortar se atrasar; preparação da véspera; plano B com prints; ambiente de apresentação (fonte, abas e terminais).",
        "dentro": [
            "A agenda tem onze blocos: por que Go (0–3), o benchmark (3–9), Go para quem vem de Java (9–15), erros (15–19), goroutines e concorrência com a demo 1 (19–27), Fiber (27–31, quando a carga começa), toolchain e dependências (31–35), observabilidade com a demo 2 (35–40), CPU, memória e tuning com a demo 3 (40–46), boas e más práticas (46–50) e perguntas (50–60). Os blocos com demo são os que estouram: ensaie com o relógio na mão e anote o minuto real em que cada bloco termina.",
            "Se atrasar, corte nesta ordem: o caso de CPU da demo 3 (fica só o de memória), a tabela de ferramentas de concorrência (slide 15) e o detalhe da trilha otimizada (fica só a frase do 2,8 vezes a memória e 5,4 vezes a CPU). Nunca corte o limite do cenário do benchmark nem os três cuidados do Fiber.",
            "Na véspera: make setup, make teste, make up e um ensaio das três demos com make carga; as saídas de make lint, make vuln e make bench salvas; prints de cada tela (Grafana com carga e com vazamento, o trace no Jaeger, os dois flame graphs, o log JSON); fonte de 18 pt ou mais, tema claro e notificações desligadas; abas na ordem slides, editor, Grafana e Jaeger; terminal com dois painéis e um terceiro só para a carga. Se o Docker não subir, o plano B roda apis-fake, bff e carga com go run e usa os prints.",
        ],
        "leituras": [
            site("deck", "Go na prática: do código à produção", DECK,
                 "as notas do apresentador de todos os slides, em ordem", "O deck da apresentação", "claude.ai", 20, original=True),
        ],
        "pratica": ensaio(
            "O ensaio geral, na quinta-feira",
            "A apresentação inteira, cronometrada, com as três demos e a carga rodando. Faça num horário em que ninguém interrompa.",
            [
                "Prepare a véspera: make setup, make teste, make up, as saídas de lint, vuln e bench salvas e os prints do plano B.",
                "Ensaie de 0 a 27 minutos (abertura, benchmark, Java, erros e concorrência com a demo 1), anotando o minuto real de cada bloco.",
                "Ensaie de 27 a 50 minutos (Fiber com a carga, toolchain, observabilidade com a demo 2, CPU e memória com a demo 3, práticas), anotando o minuto real.",
                "Compare os minutos reais com a agenda, decida o que cortar e faça uma rodada de 10 minutos de perguntas difíceis em voz alta.",
            ],
            "A agenda com os minutos reais de cada bloco e a lista do que cortar.",
            ["A apresentação cabe em 60 minutos, com margem de 3", "As três demos rodaram sem você procurar comando", "Os prints do plano B estão salvos"],
        ),
    },
]

TRILHA = {
    "id": "go",
    "nome": "Go",
    "pref": "go",
    "quando": "Trilha de preparação · apresentação de Go para os times · sexta, 18/12",
    "titulo": "Go para o time: a apresentação de sexta",
    "sub": "Os blocos da apresentação de 60 minutos sobre Go para júnior, pleno e sênior: o benchmark que você fez, Go para quem vem de Java, erros, goroutines e concorrência, Fiber, toolchain e dependências, observabilidade, CPU e memória, boas e más práticas e o ensaio geral. Cada módulo explica o bloco por baixo dos panos, aponta a leitura certa e fecha com o ensaio daquele trecho. Sem datas: o módulo atual espera onde parou.",
    "intro": [
        "Cada módulo é um bloco da apresentação. \"Por baixo dos panos\" explica o que você vai mostrar, com o mesmo BFF da demo (Fiber v3, duas APIs em paralelo, Prometheus, Grafana e Jaeger) e os números do benchmark java_vt-vs-golang. \"Na apresentação\" diz o que a plateia precisa levar. A prática é o ensaio do bloco: os slides, os comandos e o tempo.",
        "Ritmo sugerido para terminar o estudo na quarta: domingo, G-01 a G-03; segunda, G-04 e G-05; terça, G-06 e G-07; quarta, G-08 a G-10. Na quinta, o G-11, o ensaio geral. Na sexta, só os cartões de manhã. Nada disso é obrigatório: se um dia não der, o módulo atual espera.",
        "As leituras são da sua biblioteca da O'Reilly, em inglês (Bodner, Cox-Buday e Płotka), e de fontes primárias: a documentação do Go e do Fiber, o texto do Rob Pike e o repositório do benchmark. Cada leitura diz o trecho em que focar, para caber em cerca de 30 minutos.",
        "Nesta trilha, as perguntas de um módulo concluído viram cartões já no dia seguinte, um por dia (nas outras trilhas, em uma semana): assim a revisão espaçada começa antes da sexta.",
    ],
    "rot": {"prod": "Na apresentação", "tpasso": "10 a 15 minutos", "p40": "Próxima leitura · cerca de 30 min",
            "amb": "A demo: o ambiente dos ensaios", "ambs": "monte uma vez, use em todos",
            "ex": "Exemplos"},
    "tempos": [["10", "10 min", "Cartões"], ["40", "30 min", "Ler e estudar"], ["120", "10 a 15 min", "Ensaiar o bloco"]],
    "tempoTxt": "Escolha e o plano mostra só o que cabe: os cartões em 10 minutos, a próxima leitura em 30 e o próximo passo do ensaio em 10 a 15.",
    "nasce": 1,
    "lab": {
        "intro": "Todos os ensaios usam o repositório da demo, github.com/PauloLoboNeto/golang-bff, clonado no seu computador. Monte uma vez; entre um ensaio e outro, volte ao estado limpo. O README do projeto tem o roteiro minuto a minuto e as perguntas mais comuns.",
        "blocos": [
            ["Preparar, uma vez",
             "git clone https://github.com/PauloLoboNeto/golang-bff.git\n"
             "cd golang-bff\n"
             "make setup     # baixa as dependências (o go.sum já está no repositório)\n"
             "go build ./...\n"
             "make teste     # go test -race ./...\n"
             "make up        # BFF, APIs falsas, Prometheus, Grafana e Jaeger"],
            ["Endereços",
             "BFF ........ http://localhost:8080/v1/clientes/42/home\n"
             "Grafana .... http://localhost:3000\n"
             "Jaeger ..... http://localhost:16686\n"
             "Prometheus . http://localhost:9090/targets\n"
             "pprof ...... http://localhost:6060/debug/pprof/\n"
             "Info ....... http://localhost:6060/info"],
            ["Durante os ensaios",
             "make logs           # logs JSON do BFF, num painel\n"
             "make info           # demo 2: o /actuator/info da demo\n"
             "make log-debug      # demo 2: log de debug sem reiniciar\n"
             "make log-info\n"
             "make carga          # 15 minutos de tráfego, noutro terminal\n"
             "make apis-lentas    # demo 1: o 504\n"
             "make apis-normais\n"
             "make vazamento-on   # demo 3: memória\n"
             "make perfil-heap\n"
             "make vazamento-off limpar\n"
             "make cpu-on         # demo 3: CPU\n"
             "make perfil-cpu\n"
             "make cpu-off\n"
             "make bench          # o número da má prática do slide 27"],
            ["Voltar ao estado limpo",
             "make vazamento-off cpu-off limpar\n"
             "make apis-normais\n"
             "make down && make up   # se algo ficou estranho"],
        ],
    },
    "mods": MODS,
}


def injetar(caminho):
    linhas = open(caminho, encoding="utf-8").read().split("\n")
    idx = next(i for i, l in enumerate(linhas) if l.strip().startswith("var ESTUDO = "))
    pre = linhas[idx][: linhas[idx].index("var ESTUDO = ")]
    estudo = json.loads(linhas[idx].strip()[len("var ESTUDO = "):].rstrip(";"))
    trilhas = estudo["trilhas"]
    novas = {}
    for k, v in trilhas.items():
        if k == "go":
            continue
        novas[k] = v
        if k == "seguranca":
            novas["go"] = TRILHA
    if "go" not in novas:
        novas["go"] = TRILHA
    estudo["trilhas"] = novas
    # O arquivo original escapa só "</" (para não fechar o <script>); o resto fica igual.
    texto = json.dumps(estudo, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    linhas[idx] = pre + "var ESTUDO = " + texto + ";"
    open(caminho, "w", encoding="utf-8").write("\n".join(linhas))
    print("trilha go injetada em %s (%d módulos)" % (caminho, len(MODS)))


if __name__ == "__main__":
    if "--injetar" in sys.argv:
        injetar(sys.argv[sys.argv.index("--injetar") + 1])
    else:
        print(json.dumps(TRILHA, ensure_ascii=False, indent=2))
