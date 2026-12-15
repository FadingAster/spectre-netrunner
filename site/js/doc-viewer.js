/* Visualizador de documentos: doc.html?f=<chave>. Carrega o Markdown do
   próprio repositório (lista de permissão em manifest.js) e o renderiza com
   md.js. Requer servidor HTTP (GitHub Pages ou `node scripts/serve.mjs`);
   aberto via file:// o navegador bloqueia fetch e uma mensagem orienta. */
(function () {
  "use strict";
  var DOCS = window.NR_DOCS || [];
  var byKey = {}, byPath = {};
  DOCS.forEach(function (d) { byKey[d.key] = d; byPath[d.path] = d; });

  var params = new URLSearchParams(location.search);
  var key = params.get("f") || "readme";
  var doc = byKey[key];
  var out = document.getElementById("doc");
  var list = document.getElementById("doc-list");
  var esc = window.NRMarkdown.escape;

  DOCS.forEach(function (d) {
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.href = "doc.html?f=" + encodeURIComponent(d.key);
    var num = /^\d\d/.test(d.key) ? d.key.slice(0, 2) : "··";
    a.innerHTML = '<span class="n">' + esc(num) + "</span><span>" + esc(d.title.replace(/^\d\d\s+—\s+/, "")) + "</span>";
    if (d === doc) { a.classList.add("active"); a.setAttribute("aria-current", "page"); }
    li.appendChild(a);
    list.appendChild(li);
  });

  function resolve(baseDir, href) {
    var parts = (baseDir ? baseDir + "/" + href : href).split("/"), outp = [];
    parts.forEach(function (p) {
      if (p === "" || p === ".") return;
      if (p === "..") outp.pop(); else outp.push(p);
    });
    return outp.join("/");
  }

  if (!doc) {
    out.innerHTML = '<div class="doc-error"><p><strong>Documento não encontrado.</strong></p><p>A chave <code>' + esc(key) + '</code> não está na lista de documentos. Escolha um documento no menu.</p></div>';
    document.title = "Documento não encontrado — Spectre / NETRUNNER";
    return;
  }

  var baseDir = doc.path.indexOf("/") >= 0 ? doc.path.slice(0, doc.path.lastIndexOf("/")) : "";
  document.title = doc.title + " — Spectre / NETRUNNER";

  function linkFix(href) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.charAt(0) === "#") return href;
    var hash = "", i = href.indexOf("#");
    if (i >= 0) { hash = href.slice(i); href = href.slice(0, i); }
    var target = resolve(baseDir, href);
    if (byPath[target]) return "doc.html?f=" + encodeURIComponent(byPath[target].key) + hash;
    return target + hash; // outro arquivo do repositório, relativo à raiz do site
  }

  fetch(doc.path, { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
    .then(function (text) {
      var res = window.NRMarkdown.render(text, { linkFix: linkFix });
      out.innerHTML =
        '<div class="doc-meta"><span>FONTE: <a href="' + esc(doc.path) + '">' + esc(doc.path) + "</a></span><span>RENDERIZAÇÃO LOCAL · SEM DEPENDÊNCIAS</span></div>" +
        '<article class="md">' + res.html + "</article>";
      if (location.hash) {
        var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (el) el.scrollIntoView();
      }
    })
    .catch(function (err) {
      out.innerHTML =
        '<div class="doc-error"><p><strong>Não foi possível carregar <code>' + esc(doc.path) + "</code></strong> (" + esc(err.message) + ").</p>" +
        "<p>Se você abriu este arquivo diretamente do disco (<code>file://</code>), o navegador bloqueia a leitura. Rode um servidor local na raiz do repositório:</p>" +
        "<pre><code>node scripts/serve.mjs</code></pre><p>e acesse <code>http://localhost:8000/doc.html?f=" + esc(doc.key) + "</code>. " +
        'Alternativa: abra o Markdown diretamente: <a href="' + esc(doc.path) + '">' + esc(doc.path) + "</a>.</p></div>";
    });
})();
