#!/usr/bin/env python3
"""Valida a trilha "Go para o time" injetada no plano/index.html (spec 002).

    python3 specs/002-go-para-o-time/tools/valida_trilha.py plano/index.html [caminho/do/java_vt-vs-golang]

Confere o formato do contrato (contracts/trilha.md), os limites da spec (perguntas,
passos, tempo de estudo) e cada número do benchmark contra os relatórios do repositório.
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trilha_go  # noqa: E402  (para os minutos estimados de cada leitura)

ERROS = []


def erro(msg):
    ERROS.append(msg)


def carregar(caminho):
    for linha in open(caminho, encoding="utf-8"):
        if linha.strip().startswith("var ESTUDO = "):
            return json.loads(linha.strip()[len("var ESTUDO = "):].rstrip(";"))
    raise SystemExit("ESTUDO não encontrado em " + caminho)


def valida_formato(estudo):
    tr = estudo["trilhas"]
    ids = list(tr.keys())
    if "go" not in tr:
        raise SystemExit("trilha go ausente")
    if ids.index("go") != ids.index("seguranca") + 1:
        erro("a trilha go deve vir logo depois da seguranca: %s" % ids)
    prefs = [t["pref"] for t in tr.values()]
    if len(set(prefs)) != len(prefs):
        erro("prefixos repetidos: %s" % prefs)
    for outra in ids:
        if outra != "go" and "nasce" in tr[outra]:
            erro("a trilha %s não deveria ter nasce" % outra)
    T = tr["go"]
    for k in ["id", "nome", "pref", "quando", "titulo", "sub", "intro", "rot", "tempos", "tempoTxt", "nasce", "lab", "mods"]:
        if k not in T:
            erro("trilha sem o campo " + k)
    if T.get("nasce") != 1:
        erro("nasce deveria ser 1")
    if [t[0] for t in T["tempos"]] != ["10", "40", "120"]:
        erro("chaves de tempo erradas")
    mods = T["mods"]
    if [m["id"] for m in mods] != ["G-%02d" % i for i in range(1, 12)]:
        erro("ids dos módulos fora de ordem: %s" % [m["id"] for m in mods])
    chaves = set()
    for m in mods:
        for k in ["id", "g", "t", "q", "prod", "conceitos", "dentro", "leituras", "pratica"]:
            if not m.get(k):
                erro("%s sem %s" % (m["id"], k))
        if not 2 <= len(m["dentro"]) <= 4:
            erro("%s: dentro com %d parágrafos" % (m["id"], len(m["dentro"])))
        if not m["leituras"]:
            erro("%s sem leitura" % m["id"])
        for l in m["leituras"]:
            if len(l) != 8:
                erro("%s: leitura com %d campos" % (m["id"], len(l)))
            if l[0] in chaves:
                erro("chave de leitura repetida: " + l[0])
            chaves.add(l[0])
            if not l[3].startswith("https://"):
                erro("url sem https: " + l[3])
            if l[0] not in trilha_go.MINUTOS:
                erro("leitura sem minutos estimados: " + l[0])
        n = len(m.get("perguntas") or [])
        if m["id"] != "G-11" and not 3 <= n <= 5:
            erro("%s: %d perguntas" % (m["id"], n))
        p = m["pratica"]
        if p.get("tipo") != "ensaio":
            erro("%s: prática não é do tipo ensaio" % m["id"])
        for k in ["t", "contexto", "passos", "meca", "pronto"]:
            if not p.get(k):
                erro("%s: prática sem %s" % (m["id"], k))
        if len(p["passos"]) > 4:
            erro("%s: %d passos" % (m["id"], len(p["passos"])))
        for e in m.get("exemplos") or []:
            for rot, cod in e.get("cod") or []:
                if not cod.strip():
                    erro("%s: exemplo vazio" % m["id"])
    return T


def valida_tempo(T):
    estudo = 0
    for m in T["mods"]:
        leit = sum(trilha_go.MINUTOS[l[0]] for l in m["leituras"])
        if m["id"] == "G-11":
            passos = [30, 30, 25, 15][: len(m["pratica"]["passos"])]
            total = leit + sum(passos)
            print("  G-11 (ensaio geral): %d min" % total)
            if total > 120:
                erro("G-11 passa de 2 horas: %d min" % total)
        else:
            estudo += leit + 10 * len(m["pratica"]["passos"])
    print("  G-01 a G-10: %d min (%.1f h)" % (estudo, estudo / 60))
    if estudo > 660:
        erro("G-01 a G-10 passam de 11 horas: %d min" % estudo)


def numeros_do_relatorio(repo, rodada):
    txt = open(os.path.join(repo, "results", rodada, "report.md"), encoding="utf-8").read()
    return set(re.findall(r"\d[\d.]*,\d+|\d{1,3}(?:\.\d{3})+|\b\d+\b", txt))


# (rodada, valor no relatório, como aparece na trilha)
CITADOS = [
    ("20261102-005118", "449,9", "450 MiB"), ("20261102-005118", "46,4", "46 MiB"),
    ("20261102-005118", "0,137", "0,137"), ("20261102-005118", "0,694", "0,694"),
    ("20261102-005118", "297,0", "297 MiB"), ("20261102-005118", "0,489", "0,489"),
    ("20261102-005118", "207,2", "207 MiB"), ("20261102-005118", "0,077", "0,077"),
    ("20261102-005118", "972,8", "973 MiB"), ("20261102-005118", "0,495", "0,495"),
    ("20261102-005118", "960,8", "961 MiB"), ("20261102-005118", "0,736", "0,736"),
    ("20261102-005118", "407,3", "407 MiB"), ("20261102-005118", "0,060", "0,060"),
    ("20261102-005118", "866,6", "866,6"), ("20261102-005118", "999,8", "999,8"),
    ("20261102-005118", "994,1", "994,1"), ("20261102-005118", "1.999,6", "1.999,6"),
    ("20261102-005118", "278,5", "278,5 ms"), ("20261102-005118", "2.506,7", "2.506,7 ms"),
    ("20261102-005118", "76,0", "76,0 ms"), ("20261102-005118", "8,2", "8,2 ms"),
    ("20261102-005118", "122", "122 ms"), ("20261102-005118", "164", "164 ms"),
    ("20261102-005118", "2.319", "2.319 ms"),
    ("20261102-215054", "1.999,5", "1.999,5"), ("20261102-215054", "343,4", "343 MiB"),
    ("20261102-215054", "0,059", "0,059"), ("20261102-215054", "1.992,5", "1.992,5"),
    ("20261102-215054", "953,4", "953 MiB"), ("20261102-215054", "0,317", "0,317"),
    ("20261102-215054", "1.650,3", "1.650,3"), ("20261102-215054", "889,4", "889 MiB"),
    ("20261102-215054", "0,429", "0,429"), ("20261102-215054", "88,2", "88,2 ms"),
    ("20261102-215054", "3.376,7", "3.376,7 ms"), ("20261102-215054", "1.156", "1.156 ms"),
]


def valida_benchmark(T, repo):
    texto = json.dumps(T, ensure_ascii=False)
    cache = {}
    for rodada, valor, mostrado in CITADOS:
        if rodada not in cache:
            cache[rodada] = numeros_do_relatorio(repo, rodada)
        if valor not in cache[rodada]:
            erro("%s não aparece no relatório %s" % (valor, rodada))
        num = float(valor.replace(".", "").replace(",", "."))
        base = mostrado.split(" ")[0]
        mostrado_num = float(base.replace(".", "").replace(",", "."))
        casas = len(base.split(",")[1]) if "," in base else 0
        if round(num, casas) != mostrado_num:
            erro("%s arredondado para %s" % (valor, mostrado))
        if mostrado not in texto and base not in texto:
            erro("%s citado na tabela de conferência, mas não aparece na trilha" % mostrado)
    # Razões derivadas: 953,4 / 343,4 e 0,317 / 0,059
    if round(953.4 / 343.4, 1) != 2.8 or round(0.317 / 0.059, 1) != 5.4:
        erro("razões 2,8x e 5,4x não batem")
    if round(1650.3 / 2000 * 100, 1) != 82.5:
        erro("82,5% não bate")
    print("  %d números do benchmark conferidos" % len(CITADOS))


if __name__ == "__main__":
    caminho = sys.argv[1]
    repo = sys.argv[2] if len(sys.argv) > 2 else "/home/claude/pauloloboneto/java_vt-vs-golang"
    estudo = carregar(caminho)
    T = valida_formato(estudo)
    print("trilha go: %d módulos, %d leituras, %d perguntas, %d passos" % (
        len(T["mods"]), sum(len(m["leituras"]) for m in T["mods"]),
        sum(len(m.get("perguntas") or []) for m in T["mods"]),
        sum(len(m["pratica"]["passos"]) for m in T["mods"])))
    valida_tempo(T)
    valida_benchmark(T, repo)
    if ERROS:
        print("FALHAS:")
        for e in ERROS:
            print("  - " + e)
        sys.exit(1)
    print("OK")
