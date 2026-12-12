# Quickstart: validar a trilha "Go para o time"

## Pré-requisitos

- Python 3 e Node 18+ com Playwright e um Chromium disponíveis.
- O repositório do benchmark clonado ao lado (para conferir os números): `java_vt-vs-golang`.

## 1. Gerar e validar o conteúdo

```bash
python3 specs/002-go-para-o-time/tools/trilha_go.py --injetar plano/index.html
python3 specs/002-go-para-o-time/tools/valida_trilha.py plano/index.html
```

Esperado: "11 módulos", nenhuma falha de estrutura, tempo total estimado de até 12 horas e todos os números do benchmark conferidos.

## 2. Servir o site e rodar o teste de ponta a ponta

```bash
python3 -m http.server 8765 &
node specs/002-go-para-o-time/tools/e2e_trilha.js http://localhost:8765/plano/
```

O teste confere:

1. A aba "Go" existe e `#go` abre a trilha com 11 módulos e o G-01 como atual.
2. Os três tempos mostram, nesta ordem, os cartões, a próxima leitura e o próximo passo.
3. Marcar uma leitura e um passo persiste depois de recarregar.
4. Com o G-01 concluído ontem (estado simulado), a aba Cartões mostra o primeiro cartão `go:G-01:0` vencido e o filtro "Go".
5. Um módulo de Concorrência concluído ontem não gera cartão vencido (continua em 7 dias).
6. Todas as abas abrem sem erro no console, em 390 px de largura.

## 3. Conferir no celular depois do merge

Abra https://pauloloboneto.github.io/plano/#go, recarregue uma vez para o service worker trocar de versão e confira a aba offline.
