# Quickstart: validar o Lab de System Design

## Pré-requisitos

- Node 22 ou mais novo.
- Google Chrome instalado (os testes de ponta a ponta usam o Chrome do sistema).
- Na pasta `lab/`, uma vez: `npm install` (instala só o `playwright-core`, que não vai para o git).

## Rodar o site localmente

```sh
python3 -m http.server 8080   # na raiz do repositório
```

Abrir `http://localhost:8080/lab/` e `http://localhost:8080/plano/`.

## Testes automáticos

```sh
cd lab
npm test        # node --test: motor, conteúdo do Encurtador, link, mescla com o /plano, desafio
npm run e2e     # playwright-core: fluxo completo em 320 px, 390 px e 1280 px, claro e escuro
```

Resultado esperado: todos os testes passam; o e2e salva capturas em `lab/tests/capturas/` (fora do git).

## Cenários manuais (equivalem às histórias da spec)

1. **Desenho (história 1)**: abrir `/lab/` num celular → Encurtador → responder às estimativas → preencher as 8 lacunas com as opções de referência → ganhar a estrela 1. Trocar "Onde guardar?" por uma opção com veredito "não atende" e ver qual requisito falhou.
2. **Cartas e falhas (história 2)**: seguir a campanha; na carta do código curto, a lacuna "Id do link" fica marcada; trocar para o contador com faixas; seguir até as falhas; ganhar a estrela 2. No modo livre, alternar entre "Sem carta" e cada carta.
3. **Código (história 3)**: tocar no selo de código do serviço de encurtamento; rodar o código inicial (falha com mensagens úteis); colar a solução de referência de `lab/tests/solucoes/encurtador-ok.ts` (passa); trocar por `while (true) {}` (interrompido em até 5 s, página responde).
4. **Progresso e link (história 4)**: recarregar a página e ver estrelas, XP e selos; tocar em "Compartilhar", abrir o link numa janela anônima e ver o mesmo desenho em modo de leitura.
5. **/plano (história 5)**: com o Encurtador concluído no lab, abrir `/plano/` → aba Backend → case 1 mostra "Desenhei sozinho ✓". Com o /plano aberto em outra aba antes de concluir, a marca aparece sem recarregar e continua lá depois de marcar qualquer outra coisa no /plano.
6. **/plano sem regressão**: a aba Backend lista os 12 cases; a revisão mostra a mesma contagem de cartões de antes; desligar a rede depois da primeira visita e recarregar o /plano: abre com os cases.
