#!/usr/bin/env node
/*
 * build-pages.js — writes a static, crawlable HTML page for every question in
 * the conversation graph, plus an index of them, and rewrites sitemap.xml.
 *
 * Why: the simulator renders its conversations with JavaScript from
 * data/conversations.js, so a search-engine crawler that reads index.html sees
 * one landing screen and none of the ~120 scripted answers. These pages expose
 * the same English content as plain HTML — one URL per question — each with a
 * "Play this in the simulator" link back into the app (?n=<node id>).
 *
 * The output is machine-written from the graph, like docs/CONVERSATION-MAP.md's
 * node table: never edit scenarios/*.html by hand. Pages of renamed or removed
 * nodes are kept as redirect stubs (see MOVED below), never deleted.
 *
 *   node scripts/build-pages.js           regenerate scenarios/ and sitemap.xml
 *   node scripts/build-pages.js --check   exit 1 if they are stale (CI)
 */
"use strict";

var fs = require("fs");
var path = require("path");

var ROOT = path.join(__dirname, "..");
var SITE = "https://fhoffa.github.io/geotab-mcp-simulator/";
var OUT_DIR = path.join(ROOT, "scenarios");
var CHECK = process.argv.indexOf("--check") !== -1;

global.window = {};
require(path.join(ROOT, "data", "sample-data.js"));
require(path.join(ROOT, "data", "conversations.js"));
var GRAPH = global.window.CONVERSATIONS;
var NODES = GRAPH.nodes;

/* ------------------------------------------------------------ text helpers */
// Same tiny markdown dialect as app.js's renderMarkdown(), kept in step by hand.
function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
function safeHref(url) {
  return /^https?:\/\//i.test(url) ? url : "#";
}
function inline(s) {
  return s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, text, url) {
      return '<a href="' + safeHref(url) + '" rel="noopener">' + text + "</a>";
    });
}
function md(text) {
  var lines = esc(text).split("\n");
  var html = "";
  var i = 0;
  function list(tag, items) {
    html += "<" + tag + ">" + items.map(function (it) { return "<li>" + inline(it) + "</li>"; }).join("") + "</" + tag + ">\n";
  }
  while (i < lines.length) {
    var line = lines[i];
    if (/^\s*$/.test(line)) { i++; continue; }
    // in-answer headings drop two levels: the page's h1/h2 sit above them
    var h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) { var lvl = Math.min(h[1].length + 2, 6); html += "<h" + lvl + ">" + inline(h[2]) + "</h" + lvl + ">\n"; i++; continue; }
    if (/^&gt;(?:\s|$)/.test(line)) {
      var quote = [];
      while (i < lines.length && /^&gt;(?:\s|$)/.test(lines[i])) { quote.push(lines[i].replace(/^&gt;\s?/, "")); i++; }
      html += "<blockquote>" + inline(quote.join(" ")) + "</blockquote>\n";
      continue;
    }
    if (/^-\s+/.test(line)) {
      var ul = [];
      while (i < lines.length && /^-\s+/.test(lines[i])) { ul.push(lines[i].replace(/^-\s+/, "")); i++; }
      list("ul", ul);
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      var ol = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { ol.push(lines[i].replace(/^\d+\.\s+/, "")); i++; }
      list("ol", ol);
      continue;
    }
    var para = [];
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,3}\s|&gt;(?:\s|$)|-\s+|\d+\.\s+)/.test(lines[i])) {
      para.push(lines[i]); i++;
    }
    html += "<p>" + para.map(inline).join("<br>") + "</p>\n";
  }
  return html;
}
// plain text for <meta name="description">
function plain(text) {
  return String(text)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
function clip(s, n) {
  if (s.length <= n) return s;
  return s.slice(0, n).replace(/\s+\S*$/, "") + "…";
}
// strip a leading emoji/symbol from a choice label ("🚦 Who are…" → "Who are…")
function bare(label) {
  return String(label || "").replace(/^[^\p{L}\p{N}"“(]+/u, "").trim();
}
function pretty(v) {
  if (typeof v === "string") {
    try { return JSON.stringify(JSON.parse(v), null, 2); } catch (e) { return v; }
  }
  return JSON.stringify(v, null, 2);
}
function pageFile(id) { return id + ".html"; }
function relAsset(src) {
  // event src paths are relative to the site root; pages live one level down
  return /^https?:\/\//.test(src) ? src : "../" + src;
}

/* ------------------------------------------------------- graph → questions */
// A page per node that a choice reaches with a question (`say`). The first
// question found (in graph order) titles the page; nodes reached only via an
// auto-advance `next` are folded into their predecessor's page.
var asked = {};   // node id → [say, …]
var labelOf = {}; // node id → shortest choice label leading to it
Object.keys(NODES).forEach(function (id) {
  (NODES[id].choices || []).forEach(function (c) {
    if (!c.next || !c.say) return;
    (asked[c.next] = asked[c.next] || []);
    if (asked[c.next].indexOf(c.say) === -1) asked[c.next].push(c.say);
    var b = bare(c.label);
    if (!labelOf[c.next] || b.length < labelOf[c.next].length) labelOf[c.next] = b;
  });
});
var pageIds = Object.keys(NODES).filter(function (id) { return asked[id]; });
// the hub is "pick a question": its page would duplicate the index
var pageCount = pageIds.length - (asked.hub ? 1 : 0);
var hasPage = {};
pageIds.forEach(function (id) { hasPage[id] = true; });

// the node's own events, then those of any auto-advance chain without a page
function chain(id) {
  var out = [NODES[id]];
  var seen = {}; seen[id] = 1;
  var n = NODES[id];
  while (n.next && NODES[n.next] && !hasPage[n.next] && !seen[n.next]) {
    seen[n.next] = 1;
    n = NODES[n.next];
    out.push(n);
  }
  return out;
}

/* ----------------------------------------------------------- event → HTML */
function renderEvent(ev) {
  switch (ev.type) {
    case "assistant":
      return '<div class="assistant">\n' + md(ev.text) + "</div>\n";
    case "system":
      return '<div class="system">' + md(ev.text) + "</div>\n";
    case "intro":
      return '<section class="intro">\n<p>' + esc(ev.kicker || "") + "</p>\n<h2>" + esc(ev.title || "") + "</h2>\n" + md(ev.body || "") +
        "<ul>\n" + (ev.points || []).map(function (p) { return "<li>" + md(p) + "</li>\n"; }).join("") + "</ul>\n" +
        md(ev.note || "") + md(ev.invite || "") + "</section>\n";
    case "tool": {
      var h = '<details class="tool"' + (ev.write ? ' data-write="1"' : "") + ">\n<summary>" +
        (ev.write ? "Action" : "Tool call") + ": <code>" + esc(ev.server + "." + ev.name) + "</code>" +
        (ev.summary ? " — " + esc(ev.summary) : "") + "</summary>\n";
      if (ev.args !== undefined) h += "<p>Arguments</p>\n<pre>" + esc(pretty(ev.args)) + "</pre>\n";
      if (ev.result !== undefined) {
        var r = pretty(ev.result);
        if (r.length > 2000) r = r.slice(0, 2000) + "\n… (truncated)";
        h += "<p>Result</p>\n<pre>" + esc(r) + "</pre>\n";
      }
      return h + "</details>\n";
    }
    case "chart": {
      var t = '<figure class="chart">\n';
      if (ev.title) t += "<figcaption>" + esc(ev.title) + "</figcaption>\n";
      t += "<table>\n";
      if (ev.columns && ev.rows) {
        // heatmap: rows of { label, values[] } against the column headers
        t += "<thead><tr><th></th>" + ev.columns.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead>\n<tbody>\n";
        ev.rows.forEach(function (row) {
          t += "<tr><th>" + esc(row.label) + "</th>" + (row.values || []).map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>\n";
        });
      } else {
        t += "<tbody>\n";
        (ev.bars || []).forEach(function (b) {
          t += "<tr><th>" + esc(b.label) + "</th><td>" + esc(b.display != null ? b.display : b.value) + "</td></tr>\n";
        });
      }
      t += "</tbody>\n</table>\n";
      if (ev.note) t += "<p class=\"note\">" + inline(esc(ev.note)) + "</p>\n";
      return t + "</figure>\n";
    }
    case "confirm":
      return '<div class="confirm"><p><strong>Changes applied</strong></p>\n<ul>' +
        (ev.changes || []).map(function (c) { return "<li>" + inline(esc(c)) + "</li>"; }).join("") + "</ul></div>\n";
    case "map": {
      var m = '<figure class="map">\n';
      if (ev.image) m += '<img src="' + esc(relAsset(ev.image)) + '" alt="' + esc(ev.title || "Map") + '" loading="lazy">\n';
      m += "<figcaption>" + esc(ev.title || "Map") + (ev.summary ? " — " + esc(plain(ev.summary)) : "") + "</figcaption>\n";
      if (ev.disclosure) m += '<p class="note">' + esc(plain(ev.disclosure)) + "</p>\n";
      return m + "</figure>\n";
    }
    case "media":
      return '<figure class="media">' +
        (ev.poster && fs.existsSync(path.join(ROOT, ev.poster)) ? '<img src="' + esc(relAsset(ev.poster)) + '" alt="' + esc(plain(ev.caption || "Video still")) + '" loading="lazy">' : "") +
        "<figcaption>" + esc(plain(ev.caption || "")) + "</figcaption></figure>\n";
    case "slide":
      return '<figure class="slide"><img src="' + esc(relAsset(ev.src)) + '" alt="' + esc(ev.alt || "") + '" loading="lazy"></figure>\n';
    case "warehouse": {
      var w = '<div class="warehouse"><p><strong>' + esc(ev.title || "Warehouse") + "</strong>" +
        (ev.subtitle ? " — " + esc(plain(ev.subtitle)) : "") + "</p>\n";
      if (ev.metrics && ev.metrics.length) {
        w += "<dl>" + ev.metrics.map(function (x) { return "<dt>" + esc(x.label) + "</dt><dd>" + esc(x.value) + "</dd>"; }).join("") + "</dl>\n";
      }
      if (ev.note) w += '<p class="note">' + esc(plain(ev.note)) + "</p>\n";
      return w + "</div>\n";
    }
    case "endcard":
      return '<div class="endcard">' + (ev.lines || []).map(function (l) { return "<p>" + esc(l) + "</p>"; }).join("") + "</div>\n";
    default:
      // a new event type must be taught here too, or its content would silently
      // vanish from the static pages (check-graph.js gates the same list)
      throw new Error("build-pages: no static rendering for event type '" + ev.type + "' — add a case to renderEvent()");
  }
}

/* ---------------------------------------------------------------- layout */
function layout(o) {
  return (
    "<!DOCTYPE html>\n" +
    '<html lang="en">\n<head>\n' +
    '<meta charset="UTF-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    "<title>" + esc(o.title) + "</title>\n" +
    '<meta name="description" content="' + esc(o.description) + '">\n' +
    '<link rel="canonical" href="' + o.url + '">\n' +
    '<meta property="og:type" content="article">\n' +
    '<meta property="og:site_name" content="Geotab MCP — Experience Simulator">\n' +
    '<meta property="og:title" content="' + esc(o.title) + '">\n' +
    '<meta property="og:description" content="' + esc(o.description) + '">\n' +
    '<meta property="og:url" content="' + o.url + '">\n' +
    '<meta property="og:image" content="' + SITE + 'assets/og-image.png">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<link rel="icon" type="image/png" href="../assets/geotab-mark.png">\n' +
    '<link rel="stylesheet" href="pages.css">\n' +
    '<script type="application/ld+json">' + JSON.stringify(o.jsonld) + "</script>\n" +
    "</head>\n<body>\n" +
    '<header class="top"><a class="brand" href="../">Geotab MCP — Experience Simulator</a>' +
    '<nav><a href="./">All questions</a> <a class="cta" href="../">Try the simulator</a></nav></header>\n' +
    "<main>\n" + o.body + "</main>\n" +
    '<footer><p>An unofficial, guided simulator of the <a href="https://developers.geotab.com/ai/mcp/mygeotab/">Geotab MCP connector</a>. ' +
    "Answers are pre-recorded from Geotab demo fleets (" + esc(Object.keys(GRAPH.meta.databases).join(", ")) + "); driver names are fictional. " +
    '<a href="https://github.com/fhoffa/geotab-mcp-simulator">Source on GitHub</a>.</p>' +
    "<p>Generated from the simulator's conversation data — " + pageCount + " questions in all.</p></footer>\n" +
    "</body>\n</html>\n"
  );
}
function crumbs(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(function (it, i) {
      return { "@type": "ListItem", position: i + 1, name: it[0], item: it[1] };
    }),
  };
}

/* ------------------------------------------------------------ per-question */
function buildPage(id) {
  var nodes = chain(id);
  var says = asked[id];
  var question = says[0];
  var url = SITE + "scenarios/" + pageFile(id);
  var firstText = "";
  nodes.some(function (n) {
    return (n.events || []).some(function (e) {
      if (e.type === "assistant") { firstText = plain(e.text); return true; }
      return false;
    });
  });
  var tools = [];
  nodes.forEach(function (n) {
    (n.events || []).forEach(function (e) {
      if (e.type === "tool") {
        var t = e.server + "." + e.name;
        if (tools.indexOf(t) === -1) tools.push(t);
      }
    });
  });

  var body = '<p class="eyebrow">Question asked in the simulator</p>\n';
  body += "<h1>" + esc(question) + "</h1>\n";
  if (says.length > 1) {
    body += '<p class="also">Also asked as: ' + says.slice(1).map(function (s) { return "“" + esc(s) + "”"; }).join(" · ") + "</p>\n";
  }
  body += '<p><a class="cta" href="../?n=' + encodeURIComponent(id) + '">▶ Play this step in the simulator</a></p>\n';
  if (tools.length) {
    body += '<p class="tools">MCP tools used: ' + tools.map(function (t) { return "<code>" + esc(t) + "</code>"; }).join(", ") + "</p>\n";
  }
  body += "<h2>How the assistant answers</h2>\n";
  nodes.forEach(function (n) {
    (n.events || []).forEach(function (e) { body += renderEvent(e); });
  });

  var follow = [];
  nodes[nodes.length - 1].choices && nodes[nodes.length - 1].choices.forEach(function (c) {
    if (c.next && hasPage[c.next] && c.next !== id) follow.push(c);
  });
  if (follow.length) {
    body += "<h2>Follow-up questions</h2>\n<ul class=\"follow\">\n";
    follow.forEach(function (c) {
      body += '<li><a href="' + pageFile(c.next) + '">' + esc(c.say || bare(c.label)) + "</a></li>\n";
    });
    body += "</ul>\n";
  }

  var title = clip(question, 70) + " — Geotab MCP simulator";
  var description = clip(firstText || question, 155);
  return layout({
    title: title,
    description: description,
    url: url,
    body: body,
    jsonld: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          name: question,
          url: url,
          description: description,
          isPartOf: { "@type": "WebSite", name: "Geotab MCP — Experience Simulator", url: SITE },
          inLanguage: "en",
        },
        crumbs([["Geotab MCP simulator", SITE], ["All questions", SITE + "scenarios/"], [clip(question, 60), url]]),
      ],
    },
  });
}

/* ------------------------------------------------------------------- index */
function buildIndex() {
  var listed = {};
  var body = '<p class="eyebrow">Geotab MCP — Experience Simulator</p>\n';
  body += "<h1>Every question you can ask the Geotab MCP simulator</h1>\n";
  body +=
    "<p>The simulator shows what happens when an AI assistant connects to a MyGeotab fleet through Geotab's official " +
    "MCP (Model Context Protocol) server: it reads live fleet data, calls MCP tools, and takes actions in plain English. " +
    "Below are all " + pageCount + " questions in the simulator, each with the assistant's full answer, the MCP tool calls " +
    "behind it, and the follow-ups it offers.</p>\n";
  body += '<p><a class="cta" href="../">▶ Open the interactive simulator</a></p>\n';

  // the hub's groups first, in the order the simulator presents them
  var groups = [];
  var byGroup = {};
  (NODES.hub.choices || []).forEach(function (c) {
    if (!c.next || !hasPage[c.next]) return;
    var g = c.group || "More";
    if (!byGroup[g]) { byGroup[g] = []; groups.push(g); }
    byGroup[g].push(c);
  });
  groups.forEach(function (g) {
    body += "<h2>" + esc(g.replace(/^[^\p{L}\p{N}]+/u, "")) + "</h2>\n<ul class=\"follow\">\n";
    byGroup[g].forEach(function (c) {
      listed[c.next] = 1;
      body += '<li><a href="' + pageFile(c.next) + '">' + esc(c.say || bare(c.label)) + "</a></li>\n";
    });
    body += "</ul>\n";
  });
  var rest = pageIds.filter(function (id) { return !listed[id] && id !== "hub"; });
  if (rest.length) {
    body += "<h2>Follow-up questions</h2>\n<ul class=\"follow\">\n";
    rest.forEach(function (id) {
      body += '<li><a href="' + pageFile(id) + '">' + esc(asked[id][0]) + "</a></li>\n";
    });
    body += "</ul>\n";
  }
  var url = SITE + "scenarios/";
  return layout({
    title: "All questions — Geotab MCP Experience Simulator",
    description: "Every question in the Geotab MCP simulator, with the AI assistant's answer and the MCP tool calls behind it: safety, maintenance, dispatch, ROI, MotherDuck and more.",
    url: url,
    body: body,
    jsonld: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: "Every question you can ask the Geotab MCP simulator",
          url: url,
          isPartOf: { "@type": "WebSite", name: "Geotab MCP — Experience Simulator", url: SITE },
          inLanguage: "en",
        },
        crumbs([["Geotab MCP simulator", SITE], ["All questions", url]]),
      ],
    },
  });
}

function buildSitemap() {
  var urls = [SITE, SITE + "warehouse.html", SITE + "scenarios/"].concat(
    pageIds.filter(function (id) { return id !== "hub"; }).map(function (id) { return SITE + "scenarios/" + pageFile(id); })
  );
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(function (u) { return "  <url><loc>" + u + "</loc></url>\n"; }).join("") +
    "</urlset>\n"
  );
}

/* -------------------------------------------------------- retired pages */
// A page's URL is its node id, and search engines remember URLs. When a node is
// renamed or removed, its old page is not deleted: it becomes a small redirect
// stub (noindex, left out of the sitemap) so the old link keeps working.
// For a rename, map the old id to the new one here so the stub points at the
// new page instead of the index:
var MOVED = {
  // "old-node-id": "new-node-id",
};
function buildStub(oldId) {
  var target = MOVED[oldId] && hasPage[MOVED[oldId]] && MOVED[oldId] !== "hub" ? pageFile(MOVED[oldId]) : "./";
  var abs = SITE + "scenarios/" + (target === "./" ? "" : target);
  return (
    "<!DOCTYPE html>\n" +
    '<html lang="en">\n<head>\n' +
    '<meta charset="UTF-8">\n' +
    "<!-- build-pages: retired page for node '" + oldId + "' -->\n" +
    "<title>Moved — Geotab MCP simulator</title>\n" +
    '<meta name="robots" content="noindex, follow">\n' +
    '<link rel="canonical" href="' + abs + '">\n' +
    '<meta http-equiv="refresh" content="0; url=' + target + '">\n' +
    "</head>\n<body>\n" +
    '<p>This question has moved. <a href="' + target + '">Continue to the Geotab MCP simulator questions</a>.</p>\n' +
    "</body>\n</html>\n"
  );
}

/* ------------------------------------------------------------------ write */
// the hub is "pick a question" — its page would duplicate the index
var files = {};
pageIds.forEach(function (id) { if (id !== "hub") files[path.join(OUT_DIR, pageFile(id))] = buildPage(id); });
files[path.join(OUT_DIR, "index.html")] = buildIndex();
files[path.join(ROOT, "sitemap.xml")] = buildSitemap();
// hub links from other pages point at the index instead
Object.keys(files).forEach(function (f) {
  files[f] = files[f].replace(/href="hub\.html"/g, 'href="./"');
});

// any page already on disk that the graph no longer produces → redirect stub
if (fs.existsSync(OUT_DIR)) {
  fs.readdirSync(OUT_DIR).forEach(function (name) {
    var f = path.join(OUT_DIR, name);
    if (/\.html$/.test(name) && !files[f]) files[f] = buildStub(name.replace(/\.html$/, ""));
  });
}
Object.keys(MOVED).forEach(function (oldId) {
  if (!hasPage[MOVED[oldId]]) console.warn("[build-pages] MOVED['" + oldId + "'] → '" + MOVED[oldId] + "' has no page; its stub points at the index.");
});

var stale = [];
var generated = {};
Object.keys(files).forEach(function (f) {
  generated[f] = 1;
  var cur = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
  if (cur !== files[f]) stale.push(path.relative(ROOT, f));
});

if (CHECK) {
  if (stale.length) {
    console.error("[build-pages] stale — run `node scripts/build-pages.js`:\n  " + stale.join("\n  "));
    process.exit(1);
  }
  console.log("[build-pages] ok — " + (Object.keys(files).length - 1) + " pages current.");
  process.exit(0);
}

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR);
Object.keys(files).forEach(function (f) { fs.writeFileSync(f, files[f]); });
console.log("[build-pages] wrote " + (Object.keys(files).length - 1) + " pages and sitemap.xml (" + stale.length + " changed).");
