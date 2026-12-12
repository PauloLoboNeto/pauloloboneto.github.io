# Contrato: o formato de uma trilha que o motor do /plano consome

O motor (`renderTrilha`, `trPainel`, `trCard`, `trAmbiente`, `trExemplos`, `revElegiveis`) lê `ESTUDO.trilhas[<id>]`. Uma trilha nova funciona sem código novo se respeitar este formato. Este ciclo acrescenta dois pontos opcionais, marcados como **novo**.

## Trilha

```text
{
  id, nome, pref, quando, titulo, sub,
  intro: [texto],
  rot?: { prod?, tpasso?, p40?, leit?, leituras?, livros?, orig? },
  tempos?: [["10", rótulo, nome], ["40", rótulo, nome], ["120", rótulo, nome]],
  tempoTxt?: texto,
  nasce?: número            ← novo: dias até o primeiro cartão (padrão 7)
  lab?: { intro, blocos: [[título, texto]] },
  mods: [Módulo]
}
```

## Módulo

```text
{
  id, g, t, q, prod, conceitos,
  dentro?: [texto],
  exemplos?: [{ t, txt?, cod?: [[rótulo, código]] }],
      rótulo começando por "Vulnerável" ou "Errado" → bloco vermelho      ← novo: "Errado"
      rótulo começando por "Corrigido" ou "Certo"   → bloco verde         ← novo: "Certo"
  resolver?: [texto],
  leituras: [[chave, tipo, título, url, foco, rótulo, livro, original]],
  perguntas?: [texto],
  pratica: { tipo: "lab" | "voz" | "exercicio" | "apres", t, contexto, cmd?, passos: [texto], meca, pronto: [texto] }
}
```

## Integração com as abas

Uma trilha só aparece na barra quando existe o link `<a href="#<id>" id="tab-<id>" role="tab">` e o id está nas duas listas de abas (`render()` e a leitura do `location.hash`). O motor cuida do resto.

## Garantias

- Sem `nasce`, os cartões nascem em 7 dias, como antes.
- Os rótulos "Vulnerável" e "Corrigido" continuam com as mesmas cores.
