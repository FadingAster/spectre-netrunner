/* Renderizador Markdown mínimo, sem dependências, para os documentos do
   projeto. Cobre o subconjunto usado em docs/: títulos, parágrafos, listas,
   tabelas (com alinhamento), blocos de código, citações, regras, negrito,
   itálico, código inline, links e URLs soltas. Todo texto é escapado; links
   só aceitam http(s), âncoras e caminhos relativos.
   Blocos ```mermaid são exibidos como código-fonte rotulado (fallback
   textual); o GitHub os renderiza graficamente ao abrir o .md no repositório. */
(function (root) {
  "use strict";

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function slug(s) {
    return String(s)
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase().replace(/<[^>]+>/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "secao";
  }

  function safeHref(href) {
    if (/^(https?:)?\/\//i.test(href)) return /^https?:/i.test(href) ? href : null;
    if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return null; // javascript:, data:, etc.
    return href;
  }

  // Texto inline: código entre crases primeiro, depois links, URLs e ênfase.
  function inline(src, opt) {
    var parts = String(src).split(/(`[^`]+`)/);
    var out = "";
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (i % 2 === 1) { out += "<code>" + esc(p.slice(1, -1)) + "</code>"; continue; }
      var t = esc(p);
      t = t.replace(/(!?)\[([^\]]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<]*[^\s<.,;:)])/g, function (m, img, txt, href, bare) {
        var raw = (href || bare).replace(/&amp;/g, "&");
        var h = opt && opt.linkFix ? opt.linkFix(raw) : raw;
        h = safeHref(h);
        if (!h) return txt || m;
        var ext = /^https?:/i.test(h) ? ' target="_blank" rel="noopener noreferrer"' : "";
        // ![texto](arquivo): só imagens do próprio repositório; clicar abre o arquivo
        if (img && !ext) return '<a href="' + esc(h) + '"><img src="' + esc(h) + '" alt="' + txt + '" loading="lazy" style="max-width:100%;height:auto"></a>';
        return (img || "") + '<a href="' + esc(h) + '"' + ext + ">" + (txt || bare) + "</a>";
      });
      t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      t = t.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?![*\w])/g, "$1<em>$2</em>");
      out += t;
    }
    return out;
  }

  function splitRow(line) {
    var s = line.trim();
    if (s.charAt(0) === "|") s = s.slice(1);
    if (s.charAt(s.length - 1) === "|") s = s.slice(0, -1);
    // não divide em | dentro de crases
    var cells = [], cur = "", inCode = false;
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c === "`") inCode = !inCode;
      if (c === "|" && !inCode && s.charAt(i - 1) !== "\\") { cells.push(cur.trim()); cur = ""; continue; }
      cur += c;
    }
    cells.push(cur.trim());
    return cells;
  }

  var RE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
  var RE_UL = /^\s*[-*+]\s+(.*)$/;
  var RE_OL = /^\s*(\d+)[.)]\s+(.*)$/;
  var RE_H = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
  var RE_FENCE = /^\s*(```|~~~)\s*([\w-]*)\s*$/;
  var RE_HR = /^\s*([-*_])(\s*\1){2,}\s*$/;

  function isBlockStart(line, next) {
    return RE_H.test(line) || RE_FENCE.test(line) || RE_UL.test(line) || RE_OL.test(line) ||
      /^\s*>/.test(line) || RE_HR.test(line) || (/^\s*\|/.test(line) && next !== undefined && RE_SEP.test(next));
  }

  function render(md, opt) {
    opt = opt || {};
    var lines = String(md).replace(/\r\n?/g, "\n").split("\n");
    var html = [], i = 0, ids = {};
    var headings = [];

    function uid(base) {
      var id = base, n = 1;
      while (ids[id]) id = base + "-" + (++n);
      ids[id] = true;
      return id;
    }

    while (i < lines.length) {
      var line = lines[i];

      if (/^\s*$/.test(line)) { i++; continue; }

      var f = line.match(RE_FENCE);
      if (f) {
        var lang = f[2].toLowerCase(), buf = [];
        i++;
        while (i < lines.length && !RE_FENCE.test(lines[i])) { buf.push(lines[i]); i++; }
        i++; // fecha o bloco
        var code = esc(buf.join("\n"));
        if (lang === "mermaid") {
          html.push('<figure class="md-mermaid"><figcaption>DIAGRAMA MERMAID — código-fonte (fallback textual; o GitHub renderiza o gráfico ao abrir o .md)</figcaption><pre><code class="language-mermaid">' + code + "</code></pre></figure>");
        } else {
          html.push("<pre><code" + (lang ? ' class="language-' + esc(lang) + '"' : "") + ">" + code + "</code></pre>");
        }
        continue;
      }

      var h = line.match(RE_H);
      if (h) {
        var level = h[1].length, text = inline(h[2], opt), id = uid(slug(h[2]));
        headings.push({ level: level, id: id, text: h[2] });
        html.push("<h" + level + ' id="' + id + '">' + text + "</h" + level + ">");
        i++; continue;
      }

      if (RE_HR.test(line)) { html.push("<hr>"); i++; continue; }

      if (/^\s*\|/.test(line) && i + 1 < lines.length && RE_SEP.test(lines[i + 1])) {
        var head = splitRow(line), aligns = splitRow(lines[i + 1]).map(function (c) {
          return /^:-+:$/.test(c) ? "center" : /-:$/.test(c) ? "right" : "";
        });
        i += 2;
        var rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
        var t = ['<div class="tbl" tabindex="0"><table><thead><tr>'];
        head.forEach(function (c, k) { t.push("<th" + (aligns[k] === "right" ? ' class="num"' : aligns[k] ? ' style="text-align:' + aligns[k] + '"' : "") + ">" + inline(c, opt) + "</th>"); });
        t.push("</tr></thead><tbody>");
        rows.forEach(function (r) {
          t.push("<tr>");
          for (var k = 0; k < head.length; k++) {
            var cell = r[k] === undefined ? "" : r[k];
            t.push("<td" + (aligns[k] === "right" ? ' class="num"' : aligns[k] ? ' style="text-align:' + aligns[k] + '"' : "") + ">" + inline(cell, opt) + "</td>");
          }
          t.push("</tr>");
        });
        t.push("</tbody></table></div>");
        html.push(t.join(""));
        continue;
      }

      if (/^\s*>/.test(line)) {
        var q = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
        html.push("<blockquote>" + render(q.join("\n"), opt).html + "</blockquote>");
        continue;
      }

      var ul = RE_UL.test(line), ol = !ul && RE_OL.test(line);
      if (ul || ol) {
        var re = ul ? RE_UL : RE_OL, items = [];
        var start = ol ? parseInt(line.match(RE_OL)[1], 10) : 1;
        while (i < lines.length) {
          var m = lines[i].match(re);
          if (m) { items.push(ul ? m[1] : m[2]); i++; continue; }
          // continuação indentada do item anterior
          if (items.length && /^\s{2,}\S/.test(lines[i]) && !RE_UL.test(lines[i]) && !RE_OL.test(lines[i])) {
            items[items.length - 1] += " " + lines[i].trim(); i++; continue;
          }
          break;
        }
        var tag = ul ? "ul" : "ol";
        html.push("<" + tag + (ol && start !== 1 ? ' start="' + start + '"' : "") + ">" +
          items.map(function (it) { return "<li>" + inline(it, opt) + "</li>"; }).join("") + "</" + tag + ">");
        continue;
      }

      var para = [line.trim()];
      i++;
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !isBlockStart(lines[i], lines[i + 1])) { para.push(lines[i].trim()); i++; }
      html.push("<p>" + inline(para.join(" "), opt) + "</p>");
    }

    return { html: html.join("\n"), headings: headings };
  }

  root.NRMarkdown = { render: render, inline: inline, escape: esc, slug: slug };
})(typeof window !== "undefined" ? window : globalThis);
