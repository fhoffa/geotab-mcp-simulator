/*
 * app.js — the conversation engine.
 *
 * Walks the graph in data/conversations.js: plays each node's events with
 * typing/tool delays, then offers the node's choices. No dependencies, no build.
 */
(function () {
  "use strict";

  // Query links retain precedence over hashes, including mixed-mode URLs.
  var ALTITUDE_MODE = /^altitude(?:-|$)/.test(idFromUrl());
  var GRAPH = ALTITUDE_MODE ? window.ALTITUDE_CONVERSATIONS : window.CONVERSATIONS;
  var NODES = GRAPH.nodes;

  // ----------------------------------------------------------------- locale
  // The head script in index.html picks window.SIM_LANG and loads the matching
  // overlay(s) from data/i18n/, which register in window.SIM_I18N. English lives
  // in the graph and in UI_EN below; an overlay only swaps display strings —
  // node ids, tools, args and results are never translated. es-ES is a sparse
  // layer over es-419 (just the strings that read differently in Spain).
  var LANG_KEY = "geotab-mcp-sim-lang";
  var LANG = window.SIM_LANG || "en";
  var LOCALE = mergeLocales(LANG === "es-ES" ? ["es-419", "es-ES"] : LANG === "es-419" ? ["es-419"] : []);
  var UI_EN = {
    "conn.off": "Not connected",
    "conn.geotab": "Connected · Geotab",
    "conn.carto": "Connected · Geotab + CARTO",
    "conn.motherduck": "Connected · Geotab + MotherDuck",
    "conn.multi": "Connected · Seven systems",
    "speed.xfast": "xfast",
    "speed.realistic": "realistic",
    "game.off": "off",
    "chat.you": "you",
    "chat.database": "database · {db}",
    "tool.calling": "Calling {name}…",
    "tool.aria": "Tool call {name} — show request and response",
    "tool.action": "action",
    "tool.done": "done",
    "tool.request": "Request",
    "tool.response": "Response",
    "tool.hint": "☝ That's an <strong>MCP tool call</strong> — the assistant using the Model Context Protocol to work with a connected system. Click the card to see the exact request and response. With real connectors, these calls run live against the systems you authorize.",
    "confirm.head": "✅ Done — here's what changed in MyGeotab",
    "confirm.simulated": " (simulated)",
    "endcard.foot": "Same connector works in Microsoft Copilot, ChatGPT, Cursor, Windsurf, and other MCP clients · geotab.com",
    "endcard.cta": "Try this with your own fleet →",
    "warehouse.title": "Warehouse",
    "warehouse.sample": "Sample rows",
    "warehouse.rows": "rows",
    "warehouse.row": "row",
    "warehouse.noRows": "0 rows",
    "warehouse.show": "Show MotherDuck warehouse state",
    "warehouse.hide": "Hide MotherDuck warehouse state",
    "warehouse.table": "{n} table",
    "warehouse.tables": "{n} tables",
    "warehouse.empty": "empty",
    "warehouse.updated": "Updated",
    "warehouse.pointer": "Open the **MotherDuck** panel at the top to explore your bronze/silver/gold tables and schemas.",
    "chart.aria": "Chart: ",
    "map.aria": "Map. ",
    "map.zone": "Zone: {label}",
    "map.markers": "Markers: {labels}",
    "map.street": "Street map",
    "map.disclosure": "Illustrative overlay on © OpenStreetMap contributors, © CARTO basemap · not live tracking",
    "media.disclosure": "Illustrative reconstruction · AI-generated, not a live MCP capture",
    "media.fallback": "Clip not found — see media/README.md to generate and drop it in.",
    "progress.fleet": "🚚 Fleet grown to <strong>{fleet}</strong> vehicles",
    "progress.points": "{points} pts · {done}/{total} scenarios explored",
    "progress.full": "🏆 Full 50-vehicle fleet unlocked — ready to run a real one? Use \"Connect real account\" above.",
    "progress.summary": "🚚 {fleet} vehicles · {points} pts · {done}/{total} scenarios",
    "tray.hint": "Choose a suggested prompt to continue the simulator:",
    "chip.start": "Start here",
    "chip.explored": "explored",
  };
  var ALTITUDE_UI = {
    "meta.title": "Altitude — API Walkthrough",
    "hdr.sub": "Prerecorded API walkthrough · not live",
    "hdr.connect": "Altitude API guide",
    "conn.off": "Recorded example · not connected",
    "conn.geotab": "Recorded API steps · not connected",
    "empty.kicker": "Prerecorded Altitude walkthrough",
    "empty.title": "Explore an aggregate traffic question.",
    "empty.body": "Choose prompts to replay historical aggregate results using documented API requests.",
    "footer.note": "<strong>Prerecorded API walkthrough.</strong> Historical aggregate traffic data: Geotab Altitude. Optional station observations: NOAA NCEI Global Hourly / ISD (no endorsement implied). Basemap © OpenStreetMap contributors (ODbL). No live API connection or credentials. This separate API lesson is not an MCP connector.",
    "tool.calling": "Showing {name}…",
    "tool.aria": "Recorded API step {name} — show example request and response",
    "tool.hint": "These are <strong>recorded API examples</strong>, not live calls. Expand a card to inspect the documented request shape and selected response fields. Real jobs require authorized API access, polling and pagination.",
    "settings.playbackBody": "Choose how fast the recorded API conversation plays back.",
    "speed.realisticCopy": "Slower prerecorded playback, not a latency guarantee. Click the transcript to fast-forward.",
    "endcard.foot": "Prerecorded aggregate-data workflow · not a live connection",
    "endcard.cta": "Read the Altitude API guide →",
  };
  if (ALTITUDE_MODE) {
    // Core locales first; Altitude English, then its locale layers take priority.
    LOCALE.ui = Object.assign({}, LOCALE.ui, ALTITUDE_UI);
    (LANG === "es-ES" ? ["es-419", "es-ES"] : LANG === "es-419" ? ["es-419"] : []).forEach(function (lang) {
      var alt = ((window.SIM_I18N || {})[lang] || {}).altitude || {};
      Object.assign(LOCALE.ui, alt.ui || {});
    });
  }
  // Look up a UI string: the active locale first, then English. {name} slots are
  // filled from vars.
  function tr(key, vars) {
    var s = LOCALE.ui[key] != null ? LOCALE.ui[key] : UI_EN[key] != null ? UI_EN[key] : key;
    return vars ? s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? String(vars[k]) : m; }) : s;
  }
  function mergeLocales(names) {
    var out = { ui: {}, nodes: {} };
    var all = window.SIM_I18N || {};
    names.forEach(function (name) {
      var loc = all[name];
      if (!loc) return;
      Object.assign(out.ui, loc.ui || {});
      var nodeLocale = ALTITUDE_MODE ? (loc.altitude || {}) : loc;
      Object.keys(nodeLocale.nodes || {}).forEach(function (id) {
        var over = nodeLocale.nodes[id], base = out.nodes[id] || { events: [], choices: [] };
        out.nodes[id] = {
          events: mergeSlots(base.events, over.events),
          choices: mergeSlots(base.choices, over.choices),
        };
      });
    });
    return out;
  }
  // Positional merge: a later layer overrides whole fields, slot by slot.
  function mergeSlots(base, over) {
    var out = (base || []).slice();
    (over || []).forEach(function (o, i) {
      if (o) out[i] = Object.assign({}, out[i] || {}, o);
    });
    return out;
  }
  // Swap translated display strings into the graph. Events are cloned first —
  // the same event object can be shared by several nodes.
  function localizeGraph() {
    Object.keys(LOCALE.nodes).forEach(function (id) {
      var node = NODES[id], loc = LOCALE.nodes[id];
      if (!node) return;
      loc.events.forEach(function (o, i) {
        if (!o || !node.events || !node.events[i]) return;
        var ev = node.events[i] = JSON.parse(JSON.stringify(node.events[i]));
        Object.keys(o).forEach(function (k) {
          var v = o[k];
          if (v == null) return;
          if (k === "bars" || k === "pins" || k === "rows" || k === "series") {
            v.forEach(function (label, j) { if (label != null && ev[k] && ev[k][j]) ev[k][j].label = label; });
          } else if (k === "fields" || k === "items") {
            v.forEach(function (item, j) {
              if (item == null || !ev[k] || !ev[k][j]) return;
              if (typeof item === "string") ev[k][j].label = item;
              else Object.assign(ev[k][j], item);
            });
          } else if (k === "zone") {
            if (ev.zone) ev.zone.label = v;
          } else if (k === "stages") {
            v.forEach(function (st, j) {
              var dst = ev.stages && ev.stages[j];
              if (!st || !dst) return;
              if (st.name != null) dst.name = st.name;
              (st.notes || []).forEach(function (note, m) { if (note != null && dst.tables && dst.tables[m]) dst.tables[m].note = note; });
            });
          } else if (Array.isArray(v) && Array.isArray(ev[k])) {
            ev[k] = v.map(function (x, j) { return x != null ? x : ev[k][j]; });
          } else {
            ev[k] = v;
          }
        });
      });
      loc.choices.forEach(function (o, i) {
        var c = node.choices && node.choices[i];
        if (!o || !c) return;
        c = node.choices[i] = Object.assign({}, c);
        ["group", "label", "say"].forEach(function (k) { if (o[k] != null) c[k] = o[k]; });
      });
    });
  }
  // Static page copy: data-i18n="key" replaces innerHTML (overlay strings are
  // repo-authored, like the English markup they replace); data-i18n-attr=
  // "attr:key;attr:key" translates attributes.
  function translatePage() {
    var ui = LOCALE.ui;
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"), function (el) {
      var s = ui[el.getAttribute("data-i18n")];
      if (s != null) el.innerHTML = s;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-attr]"), function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var bits = pair.split(":"), s = ui[(bits[1] || "").trim()];
        if (s != null) el.setAttribute(bits[0].trim(), s);
      });
    });
  }
  function setLang(lang) {
    try { if (window.localStorage) window.localStorage.setItem(LANG_KEY, lang); } catch (_) {}
    var params = new URLSearchParams(location.search);
    if (lang === "en") params.delete("lang");
    else params.set("lang", lang);
    // From the welcome screen, come back to the welcome screen, not to the
    // node playing behind it.
    if (!landingOverlay.classList.contains("hidden")) params.delete("n");
    var qs = params.toString();
    location.href = location.pathname + (qs ? "?" + qs : "") + location.hash;
  }

  var chatEl = document.getElementById("chat");
  var emptyStateEl = document.getElementById("emptyState");
  var trayEl = document.getElementById("tray");
  var motherduckPane = document.getElementById("motherduckPane");
  var motherduckPaneToggle = document.getElementById("motherduckPaneToggle");
  var motherduckPaneTitle = document.getElementById("motherduckPaneTitle");
  var motherduckPaneSubtitle = document.getElementById("motherduckPaneSubtitle");
  var motherduckPaneSummary = document.getElementById("motherduckPaneSummary");
  var motherduckPaneBody = document.getElementById("motherduckPaneBody");
  var connEl = document.getElementById("connStatus");
  var restartBtn = document.getElementById("restartBtn");
  var landingOverlay = document.getElementById("landingOverlay");
  var startSimBtn = document.getElementById("startSimBtn");
  var startWarehouseBtn = document.getElementById("startWarehouseBtn");
  var tryRealOverlay = document.getElementById("tryRealOverlay");
  var tryRealBtn = document.getElementById("tryRealBtn");
  var tryRealBtnLanding = document.getElementById("tryRealBtnLanding");
  var tryRealClose = document.getElementById("tryRealClose");
  var settingsBtn = document.getElementById("settingsBtn");
  var settingsOverlay = document.getElementById("settingsOverlay");
  var settingsClose = document.getElementById("settingsClose");
  var speedModeLabel = document.getElementById("speedModeLabel");
  var speedOptionBtns = Array.prototype.slice.call(document.querySelectorAll(".speed-option"));
  var aboutBtn = document.getElementById("aboutBtn");
  var aboutOverlay = document.getElementById("aboutOverlay");
  var aboutClose = document.getElementById("aboutClose");

  // timing profiles (ms). xfast preserves the current demo pace; realistic uses
  // measured connector timings. API read timing comes from adjusted connector
  // round-trip estimates. Data agent (AskDataAgent) timing was measured live on
  // Geotab demo databases in Dec 2026 by bracketing calls with clock
  // readings and cross-checking the signed URL's X-Goog-Date: a single-table
  // question or small raw pull (top-5 speeding, trips, events) took ≈ 10–12 s;
  // a multi-join one (`heavy: true`: safety score, fuel by type, the 12-month
  // ROI row) ≈ 18–26 s; a one-day raw export (`bulk: true`, 161k GPS or 66k
  // StatusData rows as one signed CSV) ≈ 23–27 s. The tool call times out at
  // 60 s; a timed-out call carries measuredMs: 60000.
  // Tool events can still opt into exact recorded timing with measuredMs /
  // durationMs / latencyMs.
  var SPEED_KEY = "geotabMcpSimulatorSpeed";
  var SPEEDS = {
    xfast: {
      label: "speed.xfast",
      base: { tool: 360, think: 380, system: 300, gap: 200 },
      toolWrite: 260,
      toolWeb: 340,
      thinkWord: 14,
      thinkMin: 450,
      thinkMax: 1700,
      stream: { chunk: 6, tick: 40 },
      user: { chunk: 2, tick: 24 },
    },
    realistic: {
      label: "speed.realistic",
      base: { tool: 1200, think: 800, system: 300, gap: 400 },
      toolApiReadMedium: 2200,
      toolWrite: 2800,
      toolAgentSimple: 10000,
      toolAgentHeavy: 20000,
      toolAgentBulk: 25000,
      toolWeb: 2500,
      thinkWord: 50,
      thinkMin: 500,
      thinkMax: 3000,
      stream: { chunk: 20, tick: 50 },
      user: { chunk: 15, tick: 40 },
    },
  };
  var speedMode = readSpeedMode();
  var skip = false;
  var playToken = 0; // invalidates an in-flight playback when we jump elsewhere
  var warehousePointerShown = false; // chat pointer to the pane: show once, then update silently
  var currentNodeId = null; // last id written to the ?n= URL param by playNode
  var previousNodeId = null; // the node before it, for the "resume" action
  var REAL_ACCOUNT_HASH = "connect-real"; // shareable deep link straight to the "connect real account" overlay
  // Generic preamble before any "chapter" starts. When a deep link lands mid-flow,
  // we rebuild the lead-up transcript but trim everything up to and including the
  // last of these — so a warehouse link opens at warehouse-intro, not at "connect".
  var ENTRY_NODES = { connect: 1, authorize: 1, hub: 1 };
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // -------------------------------------------------------- fleet progress game
  // EXPERIMENTAL, off by default — the simulator stays a plain simulator unless
  // the user turns this on in Settings. When on: exploring scenarios "grows" your
  // simulated fleet from a small 5-vehicle operation toward the full 50-vehicle
  // demo fleet, plus points for every distinct node you reach. All local
  // (localStorage) — nothing leaves the browser. Restart keeps progress; Settings
  // has the toggle and the reset.
  var GAME_KEY = "geotab-mcp-sim-game";
  var gameMode = readGameMode();
  function readGameMode() {
    try {
      return window.localStorage && window.localStorage.getItem(GAME_KEY) === "on" ? "on" : "off";
    } catch (_) { return "off"; }
  }
  function gameOn() { return !ALTITUDE_MODE && gameMode === "on"; }
  function setGameMode(mode) {
    gameMode = mode === "on" ? "on" : "off";
    try { if (window.localStorage) window.localStorage.setItem(GAME_KEY, gameMode); } catch (_) {}
  }

  var PROGRESS_KEY = "geotab-mcp-sim-progress";
  var FLEET_BASE = 5;
  var FLEET_PER_SCENARIO = 2;
  var FLEET_MAX = 50;
  var PTS_SCENARIO = 25;
  var PTS_NODE = 5;

  var progress = readProgress();
  function readProgress() {
    try {
      var raw = window.localStorage && window.localStorage.getItem(PROGRESS_KEY);
      var p = raw ? JSON.parse(raw) : null;
      return p && typeof p === "object" && p.nodes ? p : { nodes: {} };
    } catch (_) { return { nodes: {} }; }
  }
  function writeProgress() {
    try { if (window.localStorage) window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (_) {}
  }
  function scenarioTargets() {
    var t = {};
    (((NODES.hub || {}).choices) || []).forEach(function (c) { if (c.next) t[c.next] = true; });
    return t;
  }
  function progressStats() {
    var targets = scenarioTargets();
    var scenarios = 0, others = 0;
    Object.keys(progress.nodes).forEach(function (id) {
      if (ENTRY_NODES[id]) return; // connect/authorize/hub don't score
      if (targets[id]) scenarios++;
      else others++;
    });
    var fleet = Math.min(FLEET_MAX, FLEET_BASE + FLEET_PER_SCENARIO * scenarios);
    return {
      scenarios: scenarios,
      totalScenarios: Object.keys(targets).length,
      points: PTS_SCENARIO * scenarios + PTS_NODE * others,
      fleet: fleet,
      full: fleet >= FLEET_MAX,
    };
  }
  function recordVisit(id) {
    if (!gameOn()) return;
    if (ENTRY_NODES[id] || progress.nodes[id]) return;
    progress.nodes[id] = 1;
    writeProgress();
  }
  function resetProgress() {
    progress = { nodes: {} };
    writeProgress();
  }

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function jitter(ms) { return Math.round(ms * (0.85 + Math.random() * 0.3)); } // +/-15%, feels less robotic
  function wordCount(text) { return ((text || "").trim().match(/\S+/g) || []).length; }
  function hasSpeedMode(mode) {
    return Object.prototype.hasOwnProperty.call(SPEEDS, mode);
  }
  function timing() { return hasSpeedMode(speedMode) ? SPEEDS[speedMode] : SPEEDS.xfast; }
  function readSpeedMode() {
    try {
      var stored = window.localStorage && window.localStorage.getItem(SPEED_KEY);
      return hasSpeedMode(stored) ? stored : "xfast";
    } catch (_) {
      return "xfast";
    }
  }
  function writeSpeedMode(mode) {
    try { if (window.localStorage) window.localStorage.setItem(SPEED_KEY, mode); } catch (_) {}
  }
  function explicitMeasuredDelay(ev) {
    var ms = ev.measuredMs || ev.durationMs || ev.latencyMs;
    return typeof ms === "number" && isFinite(ms) && ms > 0 ? ms : null;
  }
  function isDataAgentTool(ev) { return ev && ev.name === "AskDataAgent"; }
  // a multi-join question (flagged heavy, or shaped like one) runs ≈ 18–26 s
  function isDataAgentHeavy(ev) {
    if (ev.heavy) return true;
    var prompt = ((ev.args && ev.args.prompt) || "").toLowerCase();
    return prompt.length > 160 || /rank|score|quarter|month|12 months|severe|school|downtime|fuel|idle/.test(prompt);
  }
  function isMediumApiRead(ev) {
    if (!ev || ev.server !== "geotab" || ev.write || isDataAgentTool(ev)) return false;
    if (ev.name === "GetCountOf" || ev.name === "GetHosRuleSets" || ev.name === "authenticate") return false;
    if (ev.name === "Get") {
      var typeName = ev.args && ev.args.typeName;
      return typeName !== "Device" && typeName !== "User" && typeName !== "Zone";
    }
    return ev.name === "DecodeVins" || ev.name === "GetPostedRoadSpeedsForDevice" ||
      ev.name === "SearchMedia" || ev.name === "ExecuteMultiCall";
  }
  function isExternalIntegration(ev) {
    return ev && (ev.server === "gmail" || ev.server === "google-calendar" || ev.server === "salesforce");
  }
  function updateSpeedUi() {
    if (speedModeLabel) speedModeLabel.textContent = tr(timing().label);
    speedOptionBtns.forEach(function (btn) {
      var active = btn.getAttribute("data-speed") === speedMode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
  }
  function setSpeedMode(mode) {
    if (!hasSpeedMode(mode)) mode = "xfast";
    speedMode = mode;
    writeSpeedMode(mode);
    updateSpeedUi();
  }

  // Conversation size (Settings): zooms the transcript and the choice tray via
  // --content-zoom (see styles.css) for screen sharing and stage demos. Browser
  // zoom would blow up the header too; this leaves it compact.
  var SIZE_KEY = "geotab-mcp-sim-size";
  var SIZES = ["100", "125", "150", "200"];
  var sizeModeLabel = document.getElementById("sizeModeLabel");
  var sizeOptionBtns = Array.prototype.slice.call(document.querySelectorAll(".size-option"));
  var sizeMode = readSizeMode();
  function readSizeMode() {
    try {
      var stored = window.localStorage && window.localStorage.getItem(SIZE_KEY);
      return SIZES.indexOf(stored) >= 0 ? stored : "100";
    } catch (_) { return "100"; }
  }
  function applySizeMode() {
    document.documentElement.style.setProperty("--content-zoom", String(Number(sizeMode) / 100));
    if (sizeModeLabel) sizeModeLabel.textContent = sizeMode + "%";
    sizeOptionBtns.forEach(function (btn) {
      var active = btn.getAttribute("data-size") === sizeMode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
  }
  function setSizeMode(mode) {
    sizeMode = SIZES.indexOf(mode) >= 0 ? mode : "100";
    try { if (window.localStorage) window.localStorage.setItem(SIZE_KEY, sizeMode); } catch (_) {}
    applySizeMode();
  }

  // "thinking" pause before the assistant starts streaming a reply — longer answers
  // get a longer beat, like the model taking more time to plan them.
  function thinkDelay(text) {
    var t = timing();
    return jitter(clamp(t.base.think + wordCount(text) * t.thinkWord, t.thinkMin, t.thinkMax));
  }
  // round-trip latency for a tool call. In realistic mode, use measured buckets:
  // small API reads ≈1.2s, medium reads ≈2.2s, writes ≈2.8s, data agent ≈10s
  // (multi-join ≈20s, bulk CSV exports ≈25s, a timeout 60s).
  function toolDelay(ev) {
    var t = timing();
    var measured = speedMode === "realistic" ? explicitMeasuredDelay(ev) : null;
    if (measured != null) return jitter(clamp(measured, 450, 120000));
    if (speedMode === "realistic") {
      if (isDataAgentTool(ev)) return jitter(ev.bulk ? t.toolAgentBulk : isDataAgentHeavy(ev) ? t.toolAgentHeavy : t.toolAgentSimple);
      if (ev.server === "web") return jitter(t.toolWeb);
      if (ev.write || isExternalIntegration(ev)) return jitter(t.toolWrite);
      if (ev.server === "carto") return jitter(t.toolApiReadMedium);
      if (isMediumApiRead(ev)) return jitter(t.toolApiReadMedium);
      return jitter(t.base.tool);
    }
    var d = t.base.tool;
    if (ev.write) d += t.toolWrite;
    if (ev.server === "web") d += t.toolWeb;
    if (ev.server === "motherduck" || ev.server === "carto") d += 220;
    return jitter(d);
  }
  function timedDelay(kind) { return jitter(timing().base[kind]); }

  /* ----------------------------------------------------------- integrity */
  function checkGraph() {
    var problems = [];
    Object.keys(NODES).forEach(function (id) {
      var n = NODES[id];
      (n.choices || []).forEach(function (c) {
        if (c.next && !NODES[c.next]) problems.push(id + " → missing node '" + c.next + "'");
      });
      if (n.next && !NODES[n.next]) problems.push(id + " → missing node '" + n.next + "'");
    });
    if (problems.length) console.error("[graph] broken links:\n" + problems.join("\n"));
    else console.info("[graph] ok — " + Object.keys(NODES).length + " nodes, all links resolve.");
  }

  /* --------------------------------------------------------- tiny markdown */
  function escapeHtml(s) {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function safeHref(url) {
    // only allow http(s) links; escapeHtml() already neutralized quotes, but a
    // javascript:/data: URL would still execute without this scheme check.
    return /^https?:\/\//i.test(url) ? url : "#";
  }
  function inline(s) {
    return s
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, text, url) {
        return '<a href="' + safeHref(url) + '" target="_blank" rel="noopener">' + text + "</a>";
      });
  }
  function renderMarkdown(text) {
    var lines = escapeHtml(text).split("\n");
    var html = "";
    var i = 0;
    function flushList(tag, items) {
      html += "<" + tag + ">" + items.map(function (it) { return "<li>" + inline(it) + "</li>"; }).join("") + "</" + tag + ">";
    }
    while (i < lines.length) {
      var line = lines[i];
      if (/^\s*$/.test(line)) { i++; continue; }
      var h = line.match(/^(#{1,3})\s+(.*)$/);
      if (h) { var lvl = h[1].length; html += "<h" + lvl + ">" + inline(h[2]) + "</h" + lvl + ">"; i++; continue; }
      // Lines are HTML-escaped before parsing, so a quote starts with &gt;.
      if (/^&gt;(?:\s|$)/.test(line)) {
        var quote = [];
        while (i < lines.length && /^&gt;(?:\s|$)/.test(lines[i])) { quote.push(lines[i].replace(/^&gt;\s?/, "")); i++; }
        html += "<blockquote>" + inline(quote.join(" ")) + "</blockquote>";
        continue;
      }
      if (/^-\s+/.test(line)) {
        var ul = [];
        while (i < lines.length && /^-\s+/.test(lines[i])) { ul.push(lines[i].replace(/^-\s+/, "")); i++; }
        flushList("ul", ul);
        continue;
      }
      if (/^\d+\.\s+/.test(line)) {
        var ol = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { ol.push(lines[i].replace(/^\d+\.\s+/, "")); i++; }
        flushList("ol", ol);
        continue;
      }
      var para = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,3}\s|>\s?|-\s+|\d+\.\s+)/.test(lines[i])) {
        para.push(lines[i]); i++;
      }
      html += "<p>" + para.map(inline).join("<br>") + "</p>";
    }
    return html;
  }

  /* --------------------------------------------------------------- helpers */
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function scrollDown() {
    // A welcome card alone in the transcript is read from its top: don't jump past its title.
    if (chatEl.children.length === 1 && chatEl.firstElementChild.classList.contains("flow-intro")) {
      chatEl.scrollTo({ top: 0 }); window.scrollTo({ top: 0 });
      return;
    }
    // smooth while playing normally so motion tracks content arriving; snap
    // instantly once the user fast-forwards (or asks for reduced motion)
    var behavior = skip || reduceMotion ? "auto" : "smooth";
    chatEl.scrollTo({ top: chatEl.scrollHeight, behavior: behavior });
    window.scrollTo({ top: document.body.scrollHeight, behavior: behavior });
  }
  function wait(ms) {
    // playNode() already re-checks playToken after every wait(), and the click
    // handler flips `skip` synchronously — so a single short poll loop is enough
    // to fast-forward mid-wait without a second timer.
    return new Promise(function (res) {
      var elapsed = 0;
      var step = 40;
      var iv = setInterval(function () {
        elapsed += step;
        if (skip || elapsed >= ms) { clearInterval(iv); res(); }
      }, step);
    });
  }

  /* ----------------------------------------------------------- renderers */
  function addBubbleShell(role) {
    var row = el("div", "row " + role);
    row.appendChild(el("div", "avatar " + role, role === "user" ? tr("chat.you") : ""));
    var b = el("div", "bubble");
    var prose = el("div", "prose");
    b.appendChild(prose);
    row.appendChild(b);
    chatEl.appendChild(row);
    scrollDown();
    return prose;
  }

  function addBubble(role, text) {
    var prose = addBubbleShell(role);
    prose.innerHTML = renderMarkdown(text);
    scrollDown();
  }

  // reveals text in growing chunks, checking playToken/skip between each so a
  // restart or fast-forward can cut it short. `caret` shows a blinking cursor
  // mid-reveal (for the user "typing"); without it the chunk is re-parsed as
  // markdown each tick (for assistant streamed replies).
  async function revealText(prose, text, myToken, opts) {
    // hold screen-reader announcements until the message settles — otherwise the
    // per-tick innerHTML rewrites spam the #chat aria-live region with fragments.
    chatEl.setAttribute("aria-busy", "true");
    for (var i = opts.chunk; i < text.length; i += opts.chunk) {
      if (myToken !== playToken) { chatEl.setAttribute("aria-busy", "false"); return false; }
      if (skip) break;
      var shown = text.slice(0, i);
      prose.innerHTML = opts.caret ? escapeHtml(shown) + '<span class="caret"></span>' : renderMarkdown(shown);
      scrollDown();
      await wait(opts.jitterTick ? jitter(opts.tick) : opts.tick);
    }
    if (myToken !== playToken) { chatEl.setAttribute("aria-busy", "false"); return false; }
    prose.innerHTML = renderMarkdown(text);
    chatEl.setAttribute("aria-busy", "false"); // settled — now it's announced once
    scrollDown();
    return true;
  }

  function streamProse(prose, text, myToken) {
    var t = timing().stream;
    return revealText(prose, text, myToken, { chunk: t.chunk, tick: t.tick });
  }

  // human-ish typing cadence: a couple of characters at a time, irregular
  // pacing, cursor blinking at the end of what's been "typed" so far.
  // The bubble is pinned to its max allowed width (the same cap CSS gives
  // .row.user .bubble) up front, like a roomy text box, so it doesn't grow
  // narrow-to-wide as characters are typed; it shrinks back to fit the
  // final text once typing finishes.
  function typeUserText(prose, text, myToken) {
    var bubble = prose.parentElement;
    // A percentage (not a measured px width) so it stays right under the
    // Conversation size zoom.
    bubble.style.width = "80%"; // matches .row.user .bubble's max-width: 80%
    var t = timing().user;
    return revealText(prose, text, myToken, { chunk: t.chunk, tick: t.tick, jitterTick: true, caret: true }).then(function (ok) {
      bubble.style.width = "";
      return ok;
    });
  }

  // Off-the-chat welcome card (Altitude start): framing, not a chat bubble.
  function addIntro(ev) {
    var card = el("section", "flow-intro");
    card.setAttribute("aria-label", ev.title || "");
    if (ev.kicker) card.appendChild(el("p", "flow-intro-kicker", escapeHtml(ev.kicker)));
    if (ev.title) card.appendChild(el("h2", "flow-intro-title", escapeHtml(ev.title)));
    if (ev.body) card.appendChild(el("p", "flow-intro-body", escapeHtml(ev.body)));
    if (ev.points && ev.points.length) {
      var list = el("ul", "flow-intro-points");
      ev.points.forEach(function (p) { list.appendChild(el("li", null, renderMarkdown(p))); });
      card.appendChild(list);
    }
    if (ev.note) card.appendChild(el("p", "flow-intro-note", escapeHtml(ev.note)));
    if (ev.invite) card.appendChild(el("p", "flow-intro-invite", '<span aria-hidden="true">↓</span> ' + escapeHtml(ev.invite)));
    chatEl.appendChild(card);
    scrollDown();
  }

  function addSystem(text) {
    var line = el("div", "system-line");
    line.appendChild(el("div", "prose", renderMarkdown(text)));
    chatEl.appendChild(line);
    scrollDown();
  }

  function addDbBadge(db) {
    var wrap = el("div", "row assistant");
    wrap.appendChild(el("div", "avatar assistant", ""));
    var b = el("div", "bubble");
    b.appendChild(el("span", "db-badge", tr("chat.database", { db: db })));
    wrap.appendChild(b);
    chatEl.appendChild(wrap);
    scrollDown();
    return b; // subsequent tool cards append into this bubble
  }

  function showToolPending(ev, container) {
    var row = el("div", "tool-pending");
    row.setAttribute("data-server", ev.server || "geotab");
    row.appendChild(el("span", "tool-dot pending"));
    row.appendChild(el("span", "tool-pending-label", tr("tool.calling", { name: (ev.server || "geotab") + "." + ev.name })));
    (container || chatEl).appendChild(row);
    scrollDown();
    return row;
  }

  // One-time teaching beat: the first tool card a visitor sees is the heart of
  // the whole demo (this *is* MCP), so explain it once, then stay quiet.
  var toolHintShown = false;

  function addToolCard(ev, container) {
    var card = el("div", "tool-card");
    card.setAttribute("data-server", ev.server || "geotab");

    var head = el("button", "tool-head");
    head.type = "button";
    head.setAttribute("aria-expanded", ev.openByDefault ? "true" : "false");
    head.setAttribute("aria-label", tr("tool.aria", { name: (ev.server || "geotab") + "." + ev.name }));
    head.appendChild(el("span", "tool-dot"));
    head.appendChild(el("span", "tool-server", ev.server || "geotab"));
    head.appendChild(el("span", "tool-name", ev.name));
    if (ev.write) head.appendChild(el("span", "tool-badge", tr("tool.action")));
    var sum = el("span", "tool-summary", "→ " + escapeHtml(ev.summary || tr("tool.done")));
    head.appendChild(sum);
    head.appendChild(el("span", "tool-caret", "▶"));

    var body = el("div", "tool-body");
    body.appendChild(el("div", "lbl", tr("tool.request")));
    body.appendChild(el("pre", null, escapeHtml(JSON.stringify(ev.args || {}, null, 2))));
    if (ev.result != null) {
      body.appendChild(el("div", "lbl", tr("tool.response")));
      body.appendChild(el("pre", null, escapeHtml(ev.result)));
    }

    head.addEventListener("click", function () {
      var open = card.classList.toggle("open");
      head.setAttribute("aria-expanded", open ? "true" : "false");
    });
    card.appendChild(head);
    card.appendChild(body);
    if (ev.openByDefault) card.classList.add("open");
    (container || chatEl).appendChild(card);
    if (!toolHintShown) {
      toolHintShown = true;
      (container || chatEl).appendChild(el(
        "div",
        "tool-hint",
        tr("tool.hint")
      ));
    }
    scrollDown();
  }

  function addConfirmCard(ev) {
    var c = el("div", "confirm-card");
    c.appendChild(el("div", "cf-head", tr("confirm.head") + (ev.simulated !== false ? tr("confirm.simulated") : "")));
    var list = el("ul", "cf-list");
    (ev.changes || []).forEach(function (line) { list.appendChild(el("li", null, escapeHtml(line))); });
    c.appendChild(list);
    chatEl.appendChild(c);
    scrollDown();
  }

  function addEndcard(lines) {
    var c = el("div", "endcard");
    c.appendChild(el("div", "ec-1", escapeHtml(lines[0] || "")));
    if (lines[1]) c.appendChild(el("div", "ec-2", escapeHtml(lines[1])));
    c.appendChild(el("div", "ec-foot", tr("endcard.foot")));
    // turn the moment of impact into a next step: jump to the "connect for real" guide
    var cta = el("button", "ec-cta", tr("endcard.cta"));
    cta.type = "button";
    cta.addEventListener("click", openTryReal);
    c.appendChild(cta);
    chatEl.appendChild(c);
    scrollDown();
  }

  function renderWarehouseSample(t) {
    var rows = t.sample || []; // from SAMPLE_DATA.warehouse.samples; none when nothing in the flow builds the table
    if (!rows.length) return null;
    var details = el("details", "warehouse-sample");
    details.appendChild(el("summary", "warehouse-sample-toggle", tr("warehouse.sample")));
    var scroll = el("div", "warehouse-sample-scroll");
    // One grid for header + every data cell, so columns share tracks and always
    // line up (separate per-row grids size their columns independently and drift).
    var grid = el("div", "warehouse-sample-grid");
    var cols = Object.keys(rows[0] || {});
    grid.style.setProperty("--warehouse-sample-cols", cols.length);
    cols.forEach(function (c) { grid.appendChild(el("span", "warehouse-sample-cell warehouse-sample-head", escapeHtml(c))); });
    rows.forEach(function (r) {
      cols.forEach(function (c) { grid.appendChild(el("span", "warehouse-sample-cell", escapeHtml(String(r[c] == null ? "" : r[c])))); });
    });
    scroll.appendChild(grid);
    details.appendChild(scroll);
    return details;
  }

  // Row counts are authored as "698,323 rows" / "1 row"; only the word is localized.
  function localRows(s) {
    return String(s).replace(/\brows\b/g, tr("warehouse.rows")).replace(/\brow\b/g, tr("warehouse.row"));
  }

  function renderWarehouseBody(ev, body) {
    // The pane is a warehouse catalog, nothing more: each schema (bronze/silver/
    // gold) with its tables, row counts and a sample. Process telemetry (refresh
    // metrics, watermarks, load deltas) belongs in the chat, not here.
    body.innerHTML = "";

    var stages = el("div", "warehouse-stages");
    (ev.stages || []).forEach(function (stage) {
      var stageEl = el("div", "warehouse-stage warehouse-stage-" + (stage.kind || "default"));
      var title = el("div", "warehouse-stage-title");
      title.appendChild(el("span", "warehouse-stage-dot"));
      title.appendChild(el("strong", null, escapeHtml(stage.name || "Stage")));
      stageEl.appendChild(title);
      var tableList = el("div", "warehouse-tables");
      (stage.tables || []).forEach(function (t) {
        var row = el("div", "warehouse-table-row");
        row.appendChild(el("code", null, escapeHtml(t.name || "table")));
        row.appendChild(el("span", "warehouse-row-count", escapeHtml(t.rows ? localRows(t.rows) : tr("warehouse.noRows"))));
        if (t.note) row.appendChild(el("span", "warehouse-table-note", escapeHtml(t.note)));
        var sample = renderWarehouseSample(t);
        if (sample) row.appendChild(sample);
        tableList.appendChild(row);
      });
      stageEl.appendChild(tableList);
      stages.appendChild(stageEl);
    });
    body.appendChild(stages);

    if (ev.note) body.appendChild(el("div", "warehouse-note", escapeHtml(ev.note)));
  }

  function setMotherduckPaneOpen(open) {
    if (!motherduckPane || !motherduckPaneToggle) return;
    motherduckPane.classList.toggle("collapsed", !open);
    motherduckPaneToggle.setAttribute("aria-expanded", open ? "true" : "false");
    motherduckPaneToggle.setAttribute("aria-label", tr(open ? "warehouse.hide" : "warehouse.show"));
  }

  function addWarehousePane(ev) {
    if (!motherduckPane || !motherduckPaneBody) return;
    var tableCount = (ev.stages || []).reduce(function (n, stage) { return n + ((stage.tables || []).length); }, 0);
    var summary = ev.summary || (tableCount ? tr(tableCount === 1 ? "warehouse.table" : "warehouse.tables", { n: tableCount }) : tr("warehouse.empty"));

    motherduckPane.classList.remove("hidden");
    if (motherduckPaneTitle) motherduckPaneTitle.textContent = ev.title === "MotherDuck" || !ev.title ? tr("warehouse.title") : ev.title;
    if (motherduckPaneSubtitle) motherduckPaneSubtitle.textContent = ev.compactSubtitle || ev.subtitle || tr("warehouse.updated");
    if (motherduckPaneSummary) motherduckPaneSummary.textContent = summary;
    renderWarehouseBody(ev, motherduckPaneBody);

    // The pane is persistent and collapsed by default (clearChat sets that), but
    // we preserve whatever state the user chose — if they opened it, it stays open
    // as the conversation advances instead of snapping shut on every step.
    setMotherduckPaneOpen(!motherduckPane.classList.contains("collapsed"));
    // Point to the panel once — and save it for when it's actually worth opening:
    // the first time there are real bronze/silver/gold schemas to explore, not the
    // naive single-table step.
    var hasLayers = (ev.stages || []).some(function (s) {
      return s.kind === "bronze" || s.kind === "silver" || s.kind === "gold";
    });
    if (!warehousePointerShown && hasLayers) {
      addSystem(tr("warehouse.pointer"));
      warehousePointerShown = true;
    }
  }

  // A chart with `columns` + `rows` is a heatmap: one row per item, one column per
  // measure, each cell shaded against the other rows on that same measure (so
  // measures in different units can sit side by side). A real <table>, so screen
  // readers get the numbers.
  function fmtCount(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, LANG === "es-ES" ? "." : ",");
  }
  function addHeatmap(ev) {
    var card = el("div", "chart-card");
    var table = document.createElement("table");
    table.className = "heat-table";
    if (ev.title) {
      var cap = document.createElement("caption");
      cap.className = "chart-title";
      cap.textContent = ev.title;
      table.appendChild(cap);
    }
    var maxes = ev.columns.map(function (_, j) {
      return ev.rows.reduce(function (m, r) { return Math.max(m, r.values[j] || 0); }, 0) || 1;
    });
    var head = document.createElement("tr");
    head.appendChild(document.createElement("th"));
    ev.columns.forEach(function (c) {
      var th = document.createElement("th");
      th.setAttribute("scope", "col");
      th.textContent = c;
      head.appendChild(th);
    });
    table.appendChild(head);
    ev.rows.forEach(function (r) {
      var tr = document.createElement("tr");
      var th = document.createElement("th");
      th.setAttribute("scope", "row");
      th.textContent = r.label;
      tr.appendChild(th);
      r.values.forEach(function (v, j) {
        var td = document.createElement("td");
        // five steps of one hue, lightest = lowest of the rows on this measure
        td.className = "heat-" + Math.min(5, 1 + Math.floor(((v || 0) / maxes[j]) * 5));
        td.textContent = fmtCount(v);
        td.title = r.label + " · " + ev.columns[j] + ": " + fmtCount(v);
        tr.appendChild(td);
      });
      table.appendChild(tr);
    });
    card.appendChild(table);
    if (ev.note) card.appendChild(el("div", "chart-note", escapeHtml(ev.note)));
    chatEl.appendChild(card);
    scrollDown();
  }

  // Altitude: localized numbers; non-integers always show two decimals (51.20, 40,81).
  function chartValue(value) {
    if (!ALTITUDE_MODE) return String(value);
    var n = Number(value), digits = Number.isInteger(n) ? 0 : 2;
    return n.toLocaleString(LANG, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  function addChart(ev) {
    if (ev.rows && ev.columns) return addHeatmap(ev);
    var max = ev.max || (ev.bars || []).reduce(function (m, b) { return Math.max(m, b.value || 0); }, 0) || 1;
    var card = el("div", "chart-card");
    // text alternative so the bar chart isn't invisible to screen readers
    card.setAttribute("role", "img");
    card.setAttribute("aria-label",
      (ev.title ? ev.title + ": " : tr("chart.aria")) +
      (ev.bars || []).map(function (b) { return b.label + " " + chartValue(b.value); }).join(", ") +
      (ev.note ? ". " + ev.note : ""));
    if (ev.title) card.appendChild(el("div", "chart-title", escapeHtml(ev.title)));
    (ev.bars || []).forEach(function (b) {
      var row = el("div", "chart-row");
      row.appendChild(el("span", "chart-label", escapeHtml(b.label)));
      var track = el("span", "chart-track");
      var fill = el("span", "chart-fill");
      fill.style.width = Math.round(((b.value || 0) / max) * 100) + "%";
      if (b.color && /^#[0-9a-f]{6}$/i.test(b.color)) fill.style.background = b.color;
      fill.appendChild(el("span", "chart-val", chartValue(b.value)));
      track.appendChild(fill);
      row.appendChild(track);
      card.appendChild(row);
    });
    if (ev.note) card.appendChild(el("div", "chart-note", escapeHtml(ev.note)));
    chatEl.appendChild(card);
    scrollDown();
  }

  function addHourCard(ev) {
    var card = el("section", "altitude-hour-card" + (ev.layout === "single" ? " is-single" : ""));
    card.setAttribute("aria-label", ev.ariaLabel || ev.title || "");
    if (ev.kicker) card.appendChild(el("div", "altitude-card-kicker", escapeHtml(ev.kicker)));
    if (ev.title) card.appendChild(el("div", "altitude-card-title", escapeHtml(ev.title)));
    var grid = el("dl", "altitude-hour-grid");
    (ev.fields || []).forEach(function (field) {
      var item = el("div", "altitude-hour-field");
      item.appendChild(el("dt", null, escapeHtml(field.label)));
      item.appendChild(el("dd", null, escapeHtml(field.value)));
      grid.appendChild(item);
    });
    card.appendChild(grid);
    if (ev.note) card.appendChild(el("div", "altitude-card-note", escapeHtml(ev.note)));
    chatEl.appendChild(card);
    scrollDown();
  }

  // Two aligned rows (wet / matched dry). ev.guard lists the dry day's hours,
  // oldest first; the last one is the matched hour on both rows. Matched cells
  // and dry checks show the recorded depth; wet-row earlier hours are unused.
  function addTimeline(ev) {
    var card = el("section", "altitude-timeline-card");
    card.setAttribute("aria-label", ev.ariaLabel || ev.title || "");
    if (ev.title) card.appendChild(el("div", "altitude-card-title", escapeHtml(ev.title)));
    if (ev.summary) card.appendChild(el("div", "altitude-timeline-summary", escapeHtml(ev.summary)));
    var guard = ev.guard || [];
    function mm(x) { return Number(x).toLocaleString(LANG, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " mm"; }
    [{ kind: "wet", date: ev.wetDate, label: ev.wetLabel }, { kind: "dry", date: ev.dryDate, label: ev.dryLabel }].forEach(function (rowData) {
      var row = el("div", "altitude-timeline-row altitude-timeline-" + rowData.kind);
      var head = el("div", "altitude-timeline-head");
      var weekday = new Date(rowData.date + "T12:00:00").toLocaleDateString(LANG, { weekday: "long" });
      head.appendChild(el("strong", null, escapeHtml(rowData.label)));
      head.appendChild(el("span", null, escapeHtml(weekday + " · " + rowData.date)));
      row.appendChild(head);
      var track = el("div", "altitude-timeline-track");
      guard.forEach(function (h, i) {
        var matched = i === guard.length - 1;
        var isGuard = rowData.kind === "dry" && !matched;
        var cell = el("div", "altitude-timeline-cell" + (matched ? " is-match" : isGuard ? " is-guard" : " is-empty"));
        cell.appendChild(el("span", "altitude-timeline-time", escapeHtml(h.interval)));
        cell.appendChild(el("span", "altitude-timeline-role", escapeHtml(matched ? ev.matchedLabel : isGuard ? ev.guardLabel : ev.notUsedLabel)));
        if (matched || isGuard) {
          var depth = mm(rowData.kind === "wet" ? ev.wetMm : h.mm);
          cell.appendChild(el("span", "altitude-timeline-weather", escapeHtml(matched ? depth + " · " + ev.endsLabel + " " + (ev.hourEnd || h.end) : depth)));
        }
        track.appendChild(cell);
      });
      row.appendChild(track);
      card.appendChild(row);
    });
    if (ev.note) card.appendChild(el("div", "altitude-card-note", escapeHtml(ev.note)));
    chatEl.appendChild(card);
    scrollDown();
  }

  // Two series on one shared axis: ev.series = [{label, color}, {label, color}],
  // ev.items = [{label, values: [a, b]}]. One unit per plot, never mixed.
  function addDotplot(ev) {
    var series = (ev.series || []).slice(0, 2);
    var values = [];
    (ev.items || []).forEach(function (item) { values.push.apply(values, item.values || []); });
    var max = ev.max || Math.max.apply(Math, values.concat([1]));
    function color(c) { return /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#64748b"; }
    var card = el("section", "altitude-dotplot-card");
    card.setAttribute("role", "img");
    card.setAttribute("aria-label", ev.ariaLabel || ((ev.title || "") + ". " + (ev.items || []).map(function (item) {
      return item.label + ": " + series.map(function (s, k) { return s.label + " " + chartValue(item.values[k]); }).join(", ") + " " + ev.unit;
    }).join(". ")));
    if (ev.title) card.appendChild(el("div", "altitude-card-title", escapeHtml(ev.title)));
    var legend = el("div", "altitude-dotplot-legend");
    legend.innerHTML = series.map(function (s) {
      return '<span><i style="background:' + color(s.color) + '"></i>' + escapeHtml(s.label) + '</span>';
    }).join("");
    card.appendChild(legend);
    (ev.items || []).forEach(function (item) {
      var row = el("div", "altitude-dotplot-row");
      row.appendChild(el("div", "altitude-dotplot-label", escapeHtml(item.label)));
      var track = el("div", "altitude-dotplot-track");
      series.forEach(function (s, k) {
        var v = (item.values || [])[k];
        var dot = el("span", "altitude-dot altitude-dot-" + (k === 0 ? "a" : "b"), escapeHtml(chartValue(v)));
        dot.style.left = (v / max * 100) + "%";
        dot.style.background = color(s.color);
        track.appendChild(dot);
      });
      row.appendChild(track);
      card.appendChild(row);
    });
    var axis = el("div", "altitude-dotplot-axis");
    axis.innerHTML = "<span>0</span><span>" + escapeHtml(chartValue(max) + " " + ev.unit) + "</span>";
    card.appendChild(axis);
    if (ev.note) card.appendChild(el("div", "altitude-card-note", escapeHtml(ev.note)));
    chatEl.appendChild(card);
    scrollDown();
  }


  function svgPathFromPoints(points) {
    return "M" + points.map(function (pt) { return pt[0] + " " + pt[1]; }).join(" L");
  }

  function drawMapAreas(canvas, areas) {
    if (!areas || !areas.length) return;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "map-area-svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    areas.forEach(function (a) {
      var shape;
      if (a.d) {
        shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
        shape.setAttribute("d", a.d);
      } else if (a.points && a.points.length) {
        shape = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        shape.setAttribute("points", a.points.map(function (pt) { return pt[0] + "," + pt[1]; }).join(" "));
      } else {
        shape = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        shape.setAttribute("x", a.x || 0);
        shape.setAttribute("y", a.y || 0);
        shape.setAttribute("width", a.w || 8);
        shape.setAttribute("height", a.h || 6);
        if (a.rx != null) shape.setAttribute("rx", a.rx);
      }
      shape.setAttribute("class", "map-area map-area-" + (a.kind || "block"));
      if (a.rotate) shape.setAttribute("transform", "rotate(" + a.rotate + " " + ((a.x || 0) + (a.w || 0) / 2) + " " + ((a.y || 0) + (a.h || 0) / 2) + ")");
      svg.appendChild(shape);
    });
    canvas.appendChild(svg);
  }

  function drawMapRoads(canvas, roads) {
    if (!roads || !roads.length) return;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "map-road-svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    roads.forEach(function (r) {
      var d = r.d || (r.points && r.points.length ? svgPathFromPoints(r.points) : null);
      if (!d) return;
      var kind = r.kind || "local";
      var casing = document.createElementNS("http://www.w3.org/2000/svg", "path");
      casing.setAttribute("class", "map-road-casing map-road-casing-" + kind);
      casing.setAttribute("d", d);
      svg.appendChild(casing);

      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("class", "map-road map-road-" + kind);
      path.setAttribute("d", d);
      svg.appendChild(path);

      if (r.label) {
        var txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
        var x = r.labelX != null ? r.labelX : 50;
        var y = r.labelY != null ? r.labelY : 50;
        txt.setAttribute("class", "map-road-label");
        txt.setAttribute("x", x);
        txt.setAttribute("y", y);
        if (r.labelRotate) txt.setAttribute("transform", "rotate(" + r.labelRotate + " " + x + " " + y + ")");
        txt.textContent = r.label;
        svg.appendChild(txt);
      }
    });
    canvas.appendChild(svg);
  }

  function drawMapIntersections(canvas, intersections) {
    if (!intersections || !intersections.length) return;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "map-intersection-svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    intersections.forEach(function (i) {
      var c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("class", "map-intersection map-intersection-" + (i.kind || "major"));
      c.setAttribute("cx", i.x || 0);
      c.setAttribute("cy", i.y || 0);
      c.setAttribute("r", i.r || 1.1);
      svg.appendChild(c);
    });
    canvas.appendChild(svg);
  }

  function addMap(ev) {
    var card = el("div", "map-card");
    var labeledPins = (ev.pins || []).filter(function (p) { return p.label; });
    // text alternative — the SVG zone + pins convey data screen readers can't see
    card.setAttribute("role", "img");
    card.setAttribute("aria-label",
      (ev.title ? ev.title + ". " : tr("map.aria")) +
      (ev.zone && ev.zone.label ? tr("map.zone", { label: ev.zone.label }) + ". " : "") +
      (ev.summary ? ev.summary + ". " : "") +
      (labeledPins.length ? tr("map.markers", { labels: labeledPins.map(function (p) { return p.label; }).join(", ") }) + "." : ""));
    if (ev.title) card.appendChild(el("div", "map-title", escapeHtml(ev.title)));
    var canvas = el("div", "map-canvas" + (ev.mapStyle ? " map-canvas-" + ev.mapStyle : ""));
    // a pre-rendered map image (e.g. a CARTO result) instead of a street basemap
    if (ev.image) canvas.style.backgroundImage = 'url("' + ev.image + '")';
    var chrome = el("div", "map-chrome", "<span>" + escapeHtml(ev.layerLabel || tr("map.street")) + '</span><span class="map-zoom">＋ −</span>');
    chrome.setAttribute("aria-hidden", "true");
    canvas.appendChild(chrome);
    drawMapAreas(canvas, ev.areas || []);
    if (ev.zone && ev.zone.points && ev.zone.points.length) {
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "map-zone-svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("preserveAspectRatio", "none");
      var poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      poly.setAttribute("class", "map-zone-shape");
      poly.setAttribute("points", ev.zone.points.map(function (pt) { return pt[0] + "," + pt[1]; }).join(" "));
      svg.appendChild(poly);
      canvas.appendChild(svg);
    }
    drawMapRoads(canvas, ev.roads || []);
    drawMapIntersections(canvas, ev.intersections || []);
    if (ev.zone && ev.zone.label) {
      var zoneTag = el("div", "map-zone-label", escapeHtml(ev.zone.label));
      zoneTag.style.left = (ev.zone.labelX != null ? ev.zone.labelX : 50) + "%";
      zoneTag.style.top = (ev.zone.labelY != null ? ev.zone.labelY : 50) + "%";
      canvas.appendChild(zoneTag);
    }
    (ev.pins || []).forEach(function (p) {
      var pin = el("div", "map-pin map-pin-" + (p.status || "free") + (p.compact ? " map-pin-compact" : "") + (p.flip ? " map-pin-flip" : ""));
      pin.style.left = (p.x || 0) + "%";
      pin.style.top = (p.y || 0) + "%";
      if (p.title || p.label) pin.setAttribute("title", p.title || p.label);
      pin.appendChild(el("span", "map-dot"));
      if (p.label) {
        var tagHtml = escapeHtml(p.label || "") + (p.value != null ? ' <span class="map-tag-val">· ' + escapeHtml(String(p.value)) + "mi</span>" : "");
        pin.appendChild(el("span", "map-tag", tagHtml));
      }
      canvas.appendChild(pin);
    });
    card.appendChild(canvas);
    var scale = el("div", "map-scale", escapeHtml(ev.scale || "200 m"));
    if (ev.scaleWidth) scale.style.width = ev.scaleWidth;
    scale.setAttribute("aria-hidden", "true");
    canvas.appendChild(scale);
    if (ev.summary) card.appendChild(el("div", "map-summary", escapeHtml(ev.summary)));
    card.appendChild(el("div", "map-disclosure", escapeHtml(ev.disclosure || tr("map.disclosure"))));
    chatEl.appendChild(card);
    scrollDown();
  }

  function addMedia(ev) {
    var card = el("div", "media-card");
    if (ev.illustrative) {
      card.appendChild(
        el("div", "media-disclosure", tr("media.disclosure"))
      );
    }
    // Default to the fallback: a <video> with a missing/bad source doesn't reliably fire
    // an "error" event (no-source resource selection often just leaves networkState at
    // NETWORK_NO_SOURCE), so fail toward the safe state and only swap in the video once
    // it actually has data.
    var fallback = el(
      "div",
      "media-fallback show",
      escapeHtml(ev.fallbackText || tr("media.fallback"))
    );
    var vid = document.createElement("video");
    vid.className = "media-video hidden";
    vid.controls = true;
    vid.preload = "metadata";
    if (ev.poster) vid.poster = ev.poster;
    vid.src = ev.src;
    vid.addEventListener("loadeddata", function () {
      vid.classList.remove("hidden");
      fallback.classList.remove("show");
    });

    card.appendChild(vid);
    card.appendChild(fallback);
    if (ev.caption) card.appendChild(el("div", "media-caption", escapeHtml(ev.caption)));
    chatEl.appendChild(card);
    scrollDown();
  }

  function addSlide(ev) {
    var figure = el("figure", "slide-card");
    var img = document.createElement("img");
    img.className = "slide-image";
    img.src = ev.src;
    img.alt = ev.alt || "";
    img.loading = "eager";
    figure.appendChild(img);
    if (ev.caption) figure.appendChild(el("figcaption", "slide-caption", escapeHtml(ev.caption)));
    chatEl.appendChild(figure);
    scrollDown();
  }


  function showTyping() {
    var row = el("div", "row assistant typing-row");
    row.appendChild(el("div", "avatar assistant", ""));
    var b = el("div", "bubble");
    b.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';
    row.appendChild(b);
    chatEl.appendChild(row);
    scrollDown();
    return row;
  }

  /* --------------------------------------------------------- play a node */
  function setConn(connected) {
    if (ALTITUDE_MODE) { connEl.textContent = tr("conn.geotab"); connEl.className = "conn-pill conn-off"; return; }
    if (connected) { connEl.textContent = tr("conn.geotab"); connEl.className = "conn-pill conn-on"; }
    else { connEl.textContent = tr("conn.off"); connEl.className = "conn-pill conn-off"; }
  }

  // Per-node URL for Cloudflare Web Analytics SPA tracking. The beacon hooks
  // history.pushState + popstate (replaceState and #hash routing are NOT tracked),
  // so each step needs a distinct History-API URL. We use a ?n= query param, not a
  // path, so GitHub Pages still serves index.html on reload/back.
  function idFromUrl() {
    var n = null;
    try { n = new URLSearchParams(location.search).get("n"); } catch (e) {}
    return n || (location.hash || "").replace(/^#/, ""); // legacy #hash deep links
  }
  function writeNodeUrl(id, mode) {
    if (mode === "none" || !history.pushState) return; // "none": URL came from history already
    // keep an explicit ?lang= so a copied link opens in the same language
    var lang = new URLSearchParams(location.search).get("lang");
    var url = ALTITUDE_MODE
      ? location.pathname + (lang ? "?lang=" + encodeURIComponent(lang) : "") + "#" + encodeURIComponent(id)
      : location.pathname + "?" + (lang ? "lang=" + encodeURIComponent(lang) + "&" : "") + "n=" + encodeURIComponent(id);
    // push = a counted, user-initiated step; replace = silent (boot / auto-advance)
    if (mode === "push") history.pushState({ n: id }, "", url);
    else history.replaceState({ n: id }, "", url);
  }

  async function playNode(id, navMode) {
    var node = NODES[id];
    if (!node) return;
    var myToken = ++playToken;
    skip = false;
    trayEl.innerHTML = "";
    if (emptyStateEl) { emptyStateEl.remove(); emptyStateEl = null; }
    setConn(id !== "connect");
    if (node.mode === "carto") connEl.textContent = tr("conn.carto");
    if (node.mode === "multi") connEl.textContent = tr("conn.multi");
    if (node.mode === "warehouse") {
      connEl.textContent = tr("conn.motherduck");
    } else if (motherduckPane) {
      // Left the warehouse path — drop the MotherDuck pane so it's clear we're
      // back on the live fleet (Geotab only), not still working in MotherDuck.
      motherduckPane.classList.add("hidden", "collapsed");
    }
    if (id !== currentNodeId) previousNodeId = currentNodeId;
    currentNodeId = id;
    writeNodeUrl(id, navMode || "replace");
    recordVisit(id);

    var toolContainer = null;

    for (var k = 0; k < (node.events || []).length; k++) {
      if (myToken !== playToken) return; // superseded
      var ev = node.events[k];
      if (ev.type === "tool") {
        if (ev.server === "geotab" && node.db && !toolContainer) toolContainer = addDbBadge(node.db);
        var toolTarget = ev.server === "geotab" && toolContainer ? toolContainer : null;
        var pending = showToolPending(ev, toolTarget);
        await wait(toolDelay(ev));
        pending.remove();
        if (myToken !== playToken) return;
        addToolCard(ev, toolTarget);
      } else if (ev.type === "assistant") {
        toolContainer = null; // next run of tool calls gets its own badge, in order
        var typer = showTyping();
        await wait(thinkDelay(ev.text));
        typer.remove();
        if (myToken !== playToken) return;
        var prose = addBubbleShell("assistant");
        if (!(await streamProse(prose, ev.text, myToken))) return;
      } else if (ev.type === "intro") {
        toolContainer = null;
        addIntro(ev);
      } else if (ev.type === "system") {
        toolContainer = null;
        await wait(timedDelay("system"));
        if (myToken !== playToken) return;
        addSystem(ev.text);
      } else if (ev.type === "warehouse") {
        toolContainer = null;
        await wait(timedDelay("tool"));
        if (myToken !== playToken) return;
        addWarehousePane(ev);
      } else if (ev.type === "chart") {
        toolContainer = null;
        await wait(timedDelay("tool"));
        if (myToken !== playToken) return;
        addChart(ev);
      } else if (ev.type === "hour-card") {
        toolContainer = null;
        await wait(timedDelay("tool"));
        if (myToken !== playToken) return;
        addHourCard(ev);
      } else if (ev.type === "timeline") {
        toolContainer = null;
        await wait(timedDelay("tool"));
        if (myToken !== playToken) return;
        addTimeline(ev);
      } else if (ev.type === "dotplot") {
        toolContainer = null;
        await wait(timedDelay("tool"));
        if (myToken !== playToken) return;
        addDotplot(ev);
      } else if (ev.type === "map") {
        toolContainer = null;
        await wait(timedDelay("tool"));
        if (myToken !== playToken) return;
        addMap(ev);
      } else if (ev.type === "confirm") {
        toolContainer = null;
        await wait(timedDelay("tool"));
        if (myToken !== playToken) return;
        addConfirmCard(ev);
      } else if (ev.type === "endcard") {
        toolContainer = null;
        await wait(timedDelay("gap"));
        if (myToken !== playToken) return;
        addEndcard(ev.lines || []);
      } else if (ev.type === "media") {
        toolContainer = null;
        await wait(timedDelay("tool"));
        if (myToken !== playToken) return;
        addMedia(ev);
      } else if (ev.type === "slide") {
        toolContainer = null;
        await wait(timedDelay("tool"));
        if (myToken !== playToken) return;
        addSlide(ev);
      }
      await wait(timedDelay("gap"));
    }
    if (myToken !== playToken) return;

    if (node.choices && node.choices.length) renderChoices(node.choices);
    else if (node.next) { await wait(timedDelay("gap")); if (myToken === playToken) playNode(node.next, "replace"); }
  }

  // "resume" (a side question like "what should I double-check?") brings back the
  // previous node's choices, minus the one that led here, so the conversation goes on
  function resumeChoices() {
    var prev = previousNodeId && NODES[previousNodeId];
    return ((prev && prev.choices) || []).filter(function (c) { return c.next !== currentNodeId && c.action !== "resume"; });
  }
  function renderChoices(choices) {
    choices = choices.filter(function (c) { return c.action !== "resume" || resumeChoices().length; });
    trayEl.innerHTML = "";
    var atHub = currentNodeId === "hub" && gameOn();
    if (atHub) {
      var st = progressStats();
      // only once there's something to show — a first-timer's hub stays clean
      if (st.scenarios > 0) {
        var pct = st.totalScenarios ? Math.round((st.scenarios / st.totalScenarios) * 100) : 0;
        var strip = el("div", "progress-strip");
        strip.innerHTML =
          '<span>' + tr("progress.fleet", { fleet: st.fleet }) + "</span>" +
          "<span>" + tr("progress.points", { points: st.points, done: st.scenarios, total: st.totalScenarios }) + "</span>" +
          '<span class="progress-track" aria-hidden="true"><span class="progress-fill" style="width:' + pct + '%"></span></span>' +
          (st.full
            ? '<span class="progress-full">' + escapeHtml(tr("progress.full")) + "</span>"
            : "");
        trayEl.appendChild(strip);
      }
    }
    trayEl.appendChild(el("div", "tray-hint", tr("tray.hint")));
    var lastGroup = null;
    choices.forEach(function (c, idx) {
      if (c.group && c.group !== lastGroup) {
        trayEl.appendChild(el("div", "tray-group", escapeHtml(c.group)));
        lastGroup = c.group;
      }
      var primary = c.recommended || (idx === 0 && (c.next || c.action === "resume"));
      var done = atHub && c.next && progress.nodes[c.next];
      var btn = el("button", "chip" + (primary ? " primary" : "") + (c.action && c.action !== "resume" ? " subtle" : "") + (done ? " done" : ""));
      btn.type = "button";
      btn.innerHTML =
        (c.recommended ? '<span class="chip-badge">' + tr("chip.start") + "</span>" : "") +
        escapeHtml(c.label) +
        (done ? ' <span class="chip-check" aria-label="' + tr("chip.explored") + '">✓</span>' : "");
      btn.addEventListener("click", function () { onChoice(c); });
      trayEl.appendChild(btn);
    });
    trayEl.scrollTop = 0;
    scrollDown();
  }

  async function onChoice(c) {
    if (c.action === "restart") { restart(); return; }
    if (c.action === "video") { openAbout(); return; }
    var myToken = playToken; // still the node whose choices are showing
    trayEl.innerHTML = ""; // one shot — no double-clicking another chip mid-type
    if (c.say || c.label) {
      var prose = addBubbleShell("user");
      if (!(await typeUserText(prose, c.say || c.label, myToken))) return;
    }
    if (myToken !== playToken) return;
    if (c.action === "resume") { renderChoices(resumeChoices()); return; }
    if (c.next) playNode(c.next, "push"); // user-initiated step → new history entry + analytics pageview
  }

  // Shortest route start→target through the graph, as [{id, say}] where `say` is
  // the user question that led INTO each node (null for the start / auto-advance
  // edges). Used to rebuild the lead-up transcript for a deep link. Returns null
  // if the node is unreachable.
  function pathTo(targetId) {
    var start = GRAPH.start;
    if (targetId === start) return [{ id: start, say: null }];
    var prev = {}, edge = {}, q = [start];
    prev[start] = "";
    while (q.length) {
      var cur = q.shift();
      if (cur === targetId) break;
      var node = NODES[cur];
      if (!node) continue;
      var outs = [];
      (node.choices || []).forEach(function (c) { if (c.next) outs.push({ to: c.next, say: c.say || c.label || null }); });
      if (node.next) outs.push({ to: node.next, say: null });
      outs.forEach(function (o) {
        if (NODES[o.to] && !(o.to in prev)) { prev[o.to] = cur; edge[o.to] = o.say; q.push(o.to); }
      });
    }
    if (!(targetId in prev)) return null;
    var chain = [];
    for (var n = targetId; n !== ""; n = prev[n]) chain.unshift({ id: n, say: edge[n] || null });
    return chain;
  }

  // Render one node's events into the transcript with no waits/typing — used to
  // reconstruct prior context instantly. Mirrors playNode's event loop (incl. the
  // per-run Geotab db badge grouping) but calls the settled renderers directly.
  function renderNodeInstant(id) {
    var node = NODES[id];
    if (!node) return;
    var toolContainer = null;
    (node.events || []).forEach(function (ev) {
      if (ev.type === "tool") {
        if (ev.server === "geotab" && node.db && !toolContainer) toolContainer = addDbBadge(node.db);
        addToolCard(ev, ev.server === "geotab" && toolContainer ? toolContainer : null);
        return;
      }
      toolContainer = null;
      if (ev.type === "assistant") addBubble("assistant", ev.text);
      else if (ev.type === "system") addSystem(ev.text);
      else if (ev.type === "intro") addIntro(ev);
      else if (ev.type === "warehouse") addWarehousePane(ev);
      else if (ev.type === "chart") addChart(ev);
      else if (ev.type === "hour-card") addHourCard(ev);
      else if (ev.type === "timeline") addTimeline(ev);
      else if (ev.type === "dotplot") addDotplot(ev);
      else if (ev.type === "map") addMap(ev);
      else if (ev.type === "confirm") addConfirmCard(ev);
      else if (ev.type === "endcard") addEndcard(ev.lines || []);
      else if (ev.type === "media") addMedia(ev);
      else if (ev.type === "slide") addSlide(ev);
    });
  }

  // Arrive at a node from outside the normal forward flow (a deep link, or
  // back/forward). Rebuild the chapter's lead-up transcript instantly, then play
  // the target node live so it animates in and shows its choices. The chapter
  // starts just after the last ENTRY_NODES step, so a mid-warehouse link opens at
  // warehouse-intro (with its framing question) rather than at "connect".
  function jumpToNode(id, finalMode) {
    playToken++;
    clearChat();
    var chain = pathTo(id);
    if (!chain) { playNode(id, finalMode); return; } // unreachable — just play it
    var start = 0;
    for (var i = 0; i < chain.length - 1; i++) { if (ENTRY_NODES[chain[i].id]) start = i + 1; }
    if (start > chain.length - 1) { playNode(id, finalMode); return; }
    currentNodeId = chain.length > 1 ? chain[chain.length - 2].id : null;
    for (var j = start; j < chain.length; j++) {
      if (chain[j].say) addBubble("user", chain[j].say);
      if (j < chain.length - 1) renderNodeInstant(chain[j].id);
      else playNode(id, finalMode);
    }
  }

  // --- modal focus management: move focus in on open, trap Tab inside the
  // panel, and restore focus to the trigger on close (a11y for the dialogs).
  var lastFocused = null;
  function focusables(overlay) {
    return Array.prototype.slice.call(
      overlay.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(function (e) { return !e.disabled && e.offsetParent !== null; });
  }
  function openOverlay(overlay, trigger) {
    lastFocused = trigger || document.activeElement;
    overlay.classList.remove("hidden");
    var f = focusables(overlay);
    (f[0] || overlay).focus();
  }
  function closeOverlay(overlay) {
    if (overlay.classList.contains("hidden")) return;
    overlay.classList.add("hidden");
    if (overlay === settingsOverlay && settingsBtn) settingsBtn.setAttribute("aria-expanded", "false");
    var target =
      lastFocused && typeof lastFocused.focus === "function" && lastFocused.offsetParent !== null
        ? lastFocused
        : tryRealBtn; // visible fallback if the original trigger is now hidden (e.g. landing CTA)
    target.focus();
  }
  // the visible (non-hidden) overlay, if any — for Escape + tab-trap targeting
  function activeOverlay() {
    var all = [landingOverlay, settingsOverlay, tryRealOverlay, aboutOverlay];
    for (var i = 0; i < all.length; i++) if (!all[i].classList.contains("hidden")) return all[i];
    return null;
  }

  function closeLanding() { closeOverlay(landingOverlay); }
  function openSettings() {
    if (settingsBtn) settingsBtn.setAttribute("aria-expanded", "true");
    openOverlay(settingsOverlay, settingsBtn);
  }
  function closeSettings() { closeOverlay(settingsOverlay); }
  function openTryReal() {
    if (ALTITUDE_MODE) { window.open("https://altitudehelp.geotab.com/api-guide", "_blank", "noopener,noreferrer"); return; }
    var trigger = document.activeElement;
    closeLanding();
    openOverlay(tryRealOverlay, trigger);
  }
  function closeTryReal() {
    closeOverlay(tryRealOverlay);
    // a deep link (?n=connect-real) shouldn't stick around in the address bar once dismissed
    if (idFromUrl() === REAL_ACCOUNT_HASH && currentNodeId) {
      writeNodeUrl(currentNodeId, "replace");
    }
  }
  var aboutVideoFrame = document.getElementById("aboutVideoFrame");
  function openAbout() {
    if (aboutVideoFrame && !aboutVideoFrame.src) aboutVideoFrame.src = aboutVideoFrame.dataset.src;
    openOverlay(aboutOverlay);
  }
  function closeAbout() {
    closeOverlay(aboutOverlay);
    // Closing only hides the overlay via CSS — clear the iframe src too, otherwise a
    // playing video keeps running invisibly in the background. removeAttribute (not
    // src = "") so a later read of .src comes back empty instead of resolving to this
    // page's own URL, which would stop openAbout() from ever re-embedding the video.
    if (aboutVideoFrame) aboutVideoFrame.removeAttribute("src");
  }

  /* ------------------------------------------------------------- controls */
  function clearChat() {
    chatEl.innerHTML = "";
    trayEl.innerHTML = "";
    warehousePointerShown = false;
    if (motherduckPane) motherduckPane.classList.add("hidden", "collapsed");
  }
  function restart() { playToken++; clearChat(); playNode(GRAPH.start); }

  restartBtn.addEventListener("click", restart);
  startSimBtn.addEventListener("click", closeLanding);
  if (startWarehouseBtn) startWarehouseBtn.addEventListener("click", function () { closeLanding(); playToken++; clearChat(); playNode("warehouse-intro", "push"); });
  if (motherduckPaneToggle) motherduckPaneToggle.addEventListener("click", function () { setMotherduckPaneOpen(motherduckPane.classList.contains("collapsed")); });
  settingsBtn.addEventListener("click", function () { updateProgressUi(); openSettings(); });
  settingsClose.addEventListener("click", closeSettings);
  settingsOverlay.addEventListener("click", function (e) { if (e.target === settingsOverlay) closeSettings(); });
  speedOptionBtns.forEach(function (btn) {
    btn.addEventListener("click", function () { setSpeedMode(btn.getAttribute("data-speed")); });
  });
  sizeOptionBtns.forEach(function (btn) {
    btn.addEventListener("click", function () { setSizeMode(btn.getAttribute("data-size")); });
  });
  var progressSummaryEl = document.getElementById("progressSummary");
  var progressResetBtn = document.getElementById("progressResetBtn");
  var gameOptionBtns = Array.prototype.slice.call(document.querySelectorAll(".game-option"));
  function updateProgressUi() {
    gameOptionBtns.forEach(function (btn) {
      var active = btn.getAttribute("data-game") === gameMode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    if (!progressSummaryEl) return;
    if (!gameOn()) { progressSummaryEl.textContent = tr("game.off"); return; }
    var st = progressStats();
    progressSummaryEl.textContent = tr("progress.summary", { fleet: st.fleet, points: st.points, done: st.scenarios, total: st.totalScenarios });
  }
  function redrawHubTray() {
    if (currentNodeId === "hub") renderChoices((NODES.hub && NODES.hub.choices) || []);
  }
  gameOptionBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setGameMode(btn.getAttribute("data-game"));
      updateProgressUi();
      redrawHubTray(); // strip + checkmarks follow the toggle immediately
    });
  });
  if (progressResetBtn) progressResetBtn.addEventListener("click", function () {
    resetProgress();
    updateProgressUi();
    redrawHubTray();
  });
  tryRealBtn.addEventListener("click", openTryReal);
  tryRealBtnLanding.addEventListener("click", openTryReal);
  tryRealClose.addEventListener("click", closeTryReal);
  tryRealOverlay.addEventListener("click", function (e) { if (e.target === tryRealOverlay) closeTryReal(); });
  aboutBtn.addEventListener("click", openAbout);
  aboutClose.addEventListener("click", closeAbout);
  aboutOverlay.addEventListener("click", function (e) { if (e.target === aboutOverlay) closeAbout(); });
  document.addEventListener("keydown", function (e) {
    var open = activeOverlay();
    if (!open) return;
    if (e.key === "Escape") {
      if (open === aboutOverlay) closeAbout(); else closeOverlay(open);
      return;
    }
    if (e.key === "Tab") {
      // keep focus inside the open dialog
      var f = focusables(open);
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // click anywhere while it's playing to fast-forward — not just the chat column,
  // so a click in the desktop margins during a long paragraph still skips. Ignore
  // clicks on interactive controls (choices, links, card/pane toggles, settings).
  document.addEventListener("click", function (e) {
    if (e.target.closest("button, a, input, textarea, select, label, summary, .tool-head, .motherduck-pane, .overlay")) return;
    skip = true;
  });

  // Back/forward: ?n= URLs are History-API entries (pushed on each user-chosen
  // step), so a popstate replays that node fresh. "none" mode = don't re-write the
  // URL (it already reflects where we are).
  function navigateFromUrl() {
    var id = idFromUrl();
    if (/^altitude(?:-|$)/.test(id) !== ALTITUDE_MODE) { location.reload(); return; }
    if (id === REAL_ACCOUNT_HASH) { openTryReal(); return; }
    closeTryReal();
    if (id === currentNodeId) return; // popstate + hashchange can describe one move
    if (NODES[id]) { closeLanding(); jumpToNode(id, "none"); }
    else if (ALTITUDE_MODE) { jumpToNode(GRAPH.start, "replace"); }
  }
  window.addEventListener("popstate", navigateFromUrl);
  window.addEventListener("hashchange", navigateFromUrl);

  /* ---------------------------------------------------------------- boot */
  // Localize before anything reads the graph (pathTo replays c.say || c.label).
  localizeGraph();
  translatePage();
  if (ALTITUDE_MODE) {
    document.querySelector(".brand-text strong").textContent = "Altitude by Geotab";
    document.title = tr("meta.title");
    document.documentElement.classList.add("altitude-ready");
  }
  ["langSelect", "langSelectLanding"].forEach(function (id) {
    var sel = document.getElementById(id);
    if (!sel) return;
    sel.value = LANG;
    sel.addEventListener("change", function () { setLang(sel.value); });
  });
  document.documentElement.classList.remove("i18n-pending");
  updateSpeedUi();
  applySizeMode();
  checkGraph();
  var bootId = idFromUrl();
  var hasNode = !!NODES[bootId];
  if (hasNode || ALTITUDE_MODE) closeLanding();
  // Deep link to a mid-flow node → rebuild its lead-up context; otherwise start fresh.
  if (hasNode && bootId !== GRAPH.start) jumpToNode(bootId, "replace");
  else playNode(GRAPH.start, "replace");
  if (bootId === REAL_ACCOUNT_HASH) {
    openTryReal();
    // playNode rewrote ?n= to the underlying node; put the deep link back so
    // refreshing or copying the URL while the overlay is open returns here.
    writeNodeUrl(REAL_ACCOUNT_HASH, "replace");
  }
})();
