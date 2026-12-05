// Painel do desafio de código: editor (CodeMirror sob demanda, com recuo para <textarea>) e execução
// num Worker de módulo encerrado aos 5 segundos. O elemento é persistente: o app o recoloca no quadro
// a cada renderização, sem perder o estado do editor. Contrato: contracts/desafio-runner.md

export const LIMITE_MS = 5000;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export class Desafio {
  constructor({ desafio, codigo, aoSalvar, aoResultado }) {
    this.d = desafio;
    this.aoSalvar = aoSalvar;
    this.aoResultado = aoResultado;
    this.view = null;
    this.ta = null;
    this.rodando = false;
    this.salvarTimer = null;
    this.el = document.createElement("section");
    this.el.className = "desafio";
    this.el.setAttribute("aria-label", "Desafio de código: " + desafio.titulo);
    this.el.innerHTML =
      '<h3 class="desafio-t">' + esc(desafio.titulo) + "</h3>" +
      '<div class="desafio-enun">' + desafio.enunciado.map((p) => "<p>" + esc(p).replace(/`([^`]+)`/g, "<code>$1</code>") + "</p>").join("") + "</div>" +
      '<p class="sr-only" id="dica-editor">Editor de código em TypeScript. Tab indenta; Esc e depois Tab saem do editor.</p>' +
      '<div class="desafio-editor" data-editor></div>' +
      '<div class="acoes"><button type="button" class="btn primario" data-r="rodar">Rodar os testes</button>' +
      '<button type="button" class="btn" data-r="reset">Voltar ao código inicial</button></div>' +
      '<div class="desafio-res" aria-live="polite"></div>';
    this.el.querySelector('[data-r="rodar"]').addEventListener("click", () => this.rodar());
    this.el.querySelector('[data-r="reset"]').addEventListener("click", () => this.reiniciar());
    this.pronto = this.montarEditor(codigo);
  }

  async montarEditor(codigo) {
    const host = this.el.querySelector("[data-editor]");
    try {
      const cm = await import("../vendor/codemirror.js");
      const { tags: t } = cm;
      const cores = cm.HighlightStyle.define([
        { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword, t.definitionKeyword], color: "var(--info-text)" },
        { tag: [t.string, t.special(t.string)], color: "var(--success-text)" },
        { tag: [t.number, t.bool, t.null], color: "var(--warn-text)" },
        { tag: [t.comment, t.lineComment, t.blockComment], color: "var(--text3)", fontStyle: "italic" },
        { tag: [t.typeName, t.className], color: "var(--danger-text)" },
        { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "var(--text)", fontWeight: "500" }
      ]);
      const tema = cm.EditorView.theme({
        "&": { fontSize: "13px", backgroundColor: "var(--bg)", color: "var(--text)" },
        ".cm-content": { fontFamily: "'JetBrains Mono', monospace", caretColor: "var(--text)" },
        ".cm-gutters": { backgroundColor: "var(--bg2)", color: "var(--text3)", border: "none" },
        ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "var(--bg2)" },
        "&.cm-focused .cm-cursor": { borderLeftColor: "var(--text)" },
        "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "var(--info-bg)" },
        ".cm-tooltip": { backgroundColor: "var(--bg)", border: "0.5px solid var(--border2)" }
      });
      this.view = new cm.EditorView({
        doc: codigo,
        parent: host,
        extensions: [
          cm.basicSetup,
          cm.keymap.of([cm.indentWithTab]),
          cm.javascript({ typescript: true }),
          cm.syntaxHighlighting(cores),
          tema,
          cm.EditorView.lineWrapping,
          cm.EditorView.contentAttributes.of({ "aria-label": "Código do desafio", "aria-describedby": "dica-editor" }),
          cm.EditorView.updateListener.of((u) => {
            if (u.docChanged) this.mudou();
          })
        ]
      });
    } catch (e) {
      this.ta = document.createElement("textarea");
      this.ta.value = codigo;
      this.ta.spellcheck = false;
      this.ta.setAttribute("autocapitalize", "off");
      this.ta.setAttribute("autocomplete", "off");
      this.ta.setAttribute("aria-label", "Código do desafio");
      this.ta.addEventListener("input", () => this.mudou());
      host.appendChild(this.ta);
    }
  }

  texto() {
    if (this.view) return this.view.state.doc.toString();
    if (this.ta) return this.ta.value;
    return "";
  }

  definir(txt) {
    if (this.view) this.view.dispatch({ changes: { from: 0, to: this.view.state.doc.length, insert: txt } });
    else if (this.ta) this.ta.value = txt;
    this.mudou(true);
  }

  mudou(agora) {
    clearTimeout(this.salvarTimer);
    const salvar = () => this.aoSalvar(this.texto());
    if (agora) salvar();
    else this.salvarTimer = setTimeout(salvar, 400);
  }

  reiniciar() {
    this.definir(this.d.inicial);
    this.el.querySelector(".desafio-res").innerHTML = '<p class="resumo">Código inicial de volta.</p>';
  }

  // Chamado depois de o app recolocar o elemento no DOM.
  reanexado() {
    if (this.view) this.view.requestMeasure();
  }

  async rodar() {
    if (this.rodando) return;
    await this.pronto;
    this.mudou(true);
    this.rodando = true;
    const btn = this.el.querySelector('[data-r="rodar"]');
    const res = this.el.querySelector(".desafio-res");
    btn.textContent = "Rodando…";
    res.innerHTML = '<p class="resumo">Rodando os testes…</p>';
    let w;
    try {
      w = new Worker(new URL("./runner-worker.js", import.meta.url), { type: "module" });
    } catch (e) {
      this.fim({ tipo: "erro", fase: "carregar", msg: "Este navegador não roda os testes (Worker de módulo indisponível)." });
      return;
    }
    let feito = false;
    const terminar = (r) => {
      if (feito) return;
      feito = true;
      clearTimeout(relogio);
      w.terminate();
      this.fim(r);
    };
    const relogio = setTimeout(() => terminar({ tipo: "tempo" }), LIMITE_MS);
    w.onmessage = (e) => terminar(e.data);
    w.onerror = (e) => {
      if (e && e.preventDefault) e.preventDefault();
      terminar({ tipo: "erro", fase: "carregar", msg: "Os testes não iniciaram. Recarregue a página e tente de novo." });
    };
    w.postMessage({ tipo: "rodar", desafio: this.d.id, cenarios: this.d.cenarios, funcao: this.d.funcao, codigo: this.texto() });
  }

  fim(r) {
    this.rodando = false;
    this.el.querySelector('[data-r="rodar"]').textContent = "Rodar os testes";
    const res = this.el.querySelector(".desafio-res");
    if (r.tipo === "tempo") {
      res.innerHTML =
        '<p class="aviso aviso-erro"><span>A execução passou de 5 segundos e foi interrompida. Procure um laço que não termina ou uma promessa que nunca resolve.</span></p>';
    } else if (r.tipo === "erro") {
      res.innerHTML = '<p class="aviso aviso-erro"><span>' + esc(r.msg) + "</span></p>";
    } else {
      const ok = r.cenarios.filter((c) => c.ok).length;
      res.innerHTML =
        '<p class="resumo">' + (r.ok ? "Todos os testes passaram" : ok + " de " + r.cenarios.length + " testes passaram") + " · " + r.ms + " ms</p><ul>" +
        r.cenarios.map((c) => '<li class="' + (c.ok ? "ok" : "falhou") + '">' + esc(c.t) + (c.ok ? "" : '<span class="msg">' + esc(c.msg) + "</span>") + "</li>").join("") +
        "</ul>";
    }
    this.aoResultado(r);
  }
}
