#!/usr/bin/env bash
# Regenera os dois arquivos deste diretório. Rode só quando for atualizar uma versão;
# o site não tem build e serve os arquivos gerados que estão commitados.
set -euo pipefail
cd "$(dirname "$0")"
TMP=$(mktemp -d)
cp codemirror.entry.js sucrase.entry.js "$TMP"/
( cd "$TMP" && npm init -y >/dev/null && npm install --silent \
    esbuild@0.24.2 sucrase@3.35.0 codemirror@6.0.1 @codemirror/lang-javascript@6.2.2 \
    @codemirror/state@6.7.6 @codemirror/view@6.44.2 @codemirror/language @codemirror/commands \
  && npx esbuild codemirror.entry.js --bundle --format=esm --minify --outfile=codemirror.js \
  && npx esbuild sucrase.entry.js --bundle --format=esm --minify --platform=browser --outfile=sucrase.js )
echo "Gerados em $TMP. Copie para cá mantendo o comentário de licença do topo de cada arquivo."
