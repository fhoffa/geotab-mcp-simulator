/*
 * conversations.js — the conversation graph (a.k.a. "the map").
 *
 * This single object IS the map of every conversation possibility. The engine
 * (app.js) just walks it. To add a branch: add a node here and point a choice
 * at it. See README.md → "Extending the graph".
 *
 * Every number, vehicle name and decode below was pulled from the live Geotab
 * MCP demo databases on 18-19 Jun 2026. Answers are pre-recorded (this is a
 * simulator) but grounded in real data.
 *
 * Node shape:
 *   id      : string (unique)
 *   title   : short label shown in the Story Map
 *   db      : optional database badge for the whole node
 *   events  : ordered list of things that "happen" when you reach the node
 *               { type:"assistant", text }                     assistant prose (markdown)
 *               { type:"system",  text }                      status / connector line
 *               { type:"endcard", lines:[...] }               styled end card
 *               { type:"tool", server, name, args, summary,   a tool call firing
 *                              result, write? }
 *               { type:"chart", title, bars:[{label,value}] }   labeled bar chart
 *               { type:"media", src, poster?, caption?,         a video clip; set
 *                              illustrative:true, fallbackText? } illustrative:true
 *                              whenever it's a simulated/generated clip, not a real
 *                              MCP media result (see media/README.md)
 *   choices : buttons the user can pick (omit to auto-advance with `next`)
 *               { label, say?, next?, action? }
 *               - label : chip text
 *               - say   : what shows as the user's message (defaults to label)
 *               - next  : node id to go to
 *               - action: "restart" | "video" (engine-handled, no node needed)
 *   next    : auto-advance to this node id (used when there are no choices)
 */
/* ------------------------------------------- Grounding on the sample-data store
 * The Safety / Maintenance / Operations / Agentic scenarios draw their charts
 * (and some tool results) from data/sample-data.js — the single source of truth
 * (window.SAMPLE_DATA). Change a number there and every node that quotes it
 * follows. `D` is that store; `bars()` turns a list of objects into chart bars.
 */
var D = (typeof window !== "undefined" && window.SAMPLE_DATA) ? window.SAMPLE_DATA : {};
var fieldServiceSlackSend = {
  type: "tool",
  server: "slack",
  name: "send_message",
  args: { channel: "dispatch", text: D.fieldService.slackMessage, evidence_refs: [D.fieldService.jobId, D.fieldService.deviceId, D.fieldService.handoffThreadId] },
  summary: "simulated receipt · sent to #dispatch",
  write: true,
  result: '{ "simulated": true, "status": "sent", "channel": "#dispatch", "receipt": "sim-slack-42" }',
};
var fieldServiceRevisedSlackSend = Object.assign({}, fieldServiceSlackSend, {
  args: Object.assign({}, fieldServiceSlackSend.args, { text: D.fieldService.revisedSlackMessage }),
});
function bars(list, labelKey, valueKey) {
  return (list || []).map(function (o) { return { label: o[labelKey], value: o[valueKey] }; });
}
// count for one event type out of a "Speeding 109 · Harsh brake 14" mix string (0 when absent)
function mixN(mix, label) {
  var m = new RegExp(label + " (\\d+)").exec(mix || "");
  return m ? Number(m[1]) : 0;
}

/* ------------------------------------------- Geotab data agent (AskDataAgent)
 * The MyGeotab MCP's natural-language tool. Mechanics mirror the real tool as
 * measured in the vibe guide (skills/geotab-motherduck-warehouse/references/
 * DATA_AGENT_TO_CSV.md):
 *   args     { database, prompt, delegation_context? }. Stateless: no chat id,
 *            each call stands alone (a follow-up restates the ask in full).
 *   returns  one small JSON envelope: the BigQuery SQL it generated and ran,
 *            a preview of up to 20 rows, the full row_count, a signed CSV link
 *            (data_uri, one file, valid 24 h), a turn_id and a freshness verdict.
 *            No prose answer, chart or reasoning: the assistant reads the rows
 *            and the SQL and writes the answer itself.
 *            Also a `columns` list (name + kind) next to the preview.
 *            Column kinds seen live: text, number, instant, local_datetime,
 *            duration_seconds (with display "hms"). Reserved-word column
 *            names come back upper-cased (DATA, SOURCE, SECTION, SCOPE). An
 *            empty result has row_count 0, data_uri "" and turn_id -1.
 *   timing   measured live on Geotab demo databases in Dec 2026: ≈ 10 s for
 *            a single-table question or a small raw pull, ≈ 18–26 s for a
 *            multi-join one (safety score, fuel by type, 12-month ROI row),
 *            ≈ 23–27 s for a one-day raw export (161k GPS / 66k StatusData
 *            rows). The tool call times out at 60 s, and a question that asks
 *            for too much at once does (see dataAgentTimeout).
 *   limits   seen live: one thing per call works best (the tool says so). A
 *            many-part question comes back "success" with the hardest part
 *            silently returned as NULL columns. There is no rated-mpg, fuel
 *            price or maintenance-reminder table, and no g-force column on
 *            events; asked for one, the agent drops it, invents a constant, or
 *            answers from the wrong table, so prompts here ask only for what
 *            the warehouse holds and state any assumption (fuel price).
 *   roads    seen live (Dec 2026): the warehouse has a road base map
 *            (BaseMap: RoadName, Highway, City; indexed by Edge_S2_13), so
 *            "reverse geocode this point to a street name" works. It has no
 *            address table: asking for an "address" times out. Per-point
 *            road matching fits the 60 s limit for 3-8 minutes of GPS, not a
 *            24-minute trip. The map-matched `Snapped` table exists but is
 *            empty on the demo fleets.
 * The agent adds default filters on its own (IsTracked = TRUE on fleet-wide
 * asks), so whole-fleet prompts say "do not filter on IsTracked".
 * o: { database, prompt, summary, sql, preview:[rows], rowCount?, freshness?,
 *      columns?, delegation_context?, bulk?, heavy? }. `bulk: true` marks a
 *      raw-row export and `heavy: true` a multi-join question (the
 *      realistic-speed profile gives both longer). `columns` overrides the
 *      kinds guessed from the first preview row. */
var AGENT_NOTRACK = " Include every device; do not filter on IsTracked.";
function agentUuid(seed) {
  // deterministic fake UUID for the signed-URL path (fictional, stable per prompt)
  var h = 2166136261, out = "";
  for (var i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0;
  for (var j = 0; out.length < 32; j++) {
    h = Math.imul(h ^ (j + 1), 16777619) >>> 0;
    out += ("0000000" + h.toString(16)).slice(-8);
  }
  return out.slice(0, 8) + "-" + out.slice(8, 12) + "-4" + out.slice(13, 16) + "-a" + out.slice(17, 20) + "-" + out.slice(20, 32);
}
function agentColumns(rows) {
  // the real envelope lists each column with a kind: text, number or instant
  // (an override in o.columns covers duration_seconds / local_datetime)
  var first = rows[0] || {};
  return Object.keys(first).map(function (k) {
    var v = null;
    for (var i = 0; i < rows.length && v == null; i++) v = rows[i][k];
    if (/Duration$|^Idle_time$/.test(k)) return { name: k, kind: "duration_seconds", display: "hms" };
    var kind = typeof v === "number" ? "number"
      : /^\d{4}-\d\d-\d\dT[\d:.]+\+00:00$/.test(String(v)) ? "instant"
      : /^\d{4}-\d\d-\d\dT[\d:.]+$/.test(String(v)) ? "local_datetime" : "text";
    return { name: k, kind: kind };
  });
}
function agentResult(o) {
  var rows = o.preview || [];
  var count = o.rowCount != null ? o.rowCount : rows.length;
  var shown = rows.map(function (r) { return "    " + JSON.stringify(r); });
  if (count > rows.length && rows.length < 20) shown.push("    … (" + (Math.min(count, 20) - rows.length) + " more preview rows)");
  var empty = count === 0;
  return (
    "{\n" +
    '  "status": "success",\n' +
    '  "sql": ' + JSON.stringify(o.sql) + ",\n" +
    '  "data_preview": ' + (empty ? "[]" : "[\n" + shown.join(",\n") + "\n  ]") + ",\n" +
    '  "row_count": ' + count + ",\n" +
    (empty ? '  "data_uri": "",\n' :
    '  "data_uri": "https://storage.googleapis.com/ace-cli-sessions-prod-' + (/vegas/.test(o.database) ? "us" : "eu") +
    "/query-results/" + agentUuid(o.prompt + "\n" + o.summary) +
    '/turn_0.csv?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Expires=86400&X-Goog-Signature=…",\n') +
    '  "turn_id": ' + (empty ? -1 : 0) + ",\n" +
    '  "columns": ' + JSON.stringify(o.columns || agentColumns(rows)) + ",\n" +
    '  "freshness": ' + JSON.stringify(o.freshness || { status: "fresh", message: "" }) + "\n" +
    "}"
  );
}
function dataAgent(o) {
  var args = { database: o.database, prompt: o.prompt };
  if (o.delegation_context) args.delegation_context = o.delegation_context;
  var ev = { type: "tool", server: "geotab", name: "AskDataAgent", args: args, summary: o.summary, result: agentResult(o) };
  if (o.bulk) ev.bulk = true;
  if (o.heavy) ev.heavy = true;
  return ev;
}
// A question that asks for too much at once: the client gives up at 60 s and
// the outcome is unknown (seen live on a harsh-braking-by-g-force ask).
function dataAgentTimeout(o) {
  return {
    type: "tool", server: "geotab", name: "AskDataAgent",
    args: { database: o.database, prompt: o.prompt },
    summary: o.summary, measuredMs: 60000,
    result:
      'Error: tool "AskDataAgent" timed out after 60s. The outcome is unknown: the call may have finished, ' +
      "may still be running, or may never have started. Check what it did before you repeat it.",
  };
}

/* The CARTO path's maps are the assistant's renders of this session's results
 * (assets/carto-*.webp, one shared framing); `cartoMap` adds the chrome and
 * labels points from D.carto by their x/y. opts: layer (chip text), source
 * (what the map was drawn from), note (replaces the snapshot line), scaleWidth
 * (for a map not on the shared framing). */
var Cu = (D.carto && D.carto.customers) || { list: [], best: {}, potential: { best: {} } };
var P = Cu.potential || { best: {} };
var X = (D.carto && D.carto.explore) || { trips: {} };
var O = (D.carto && D.carto.objectives) || { income: {}, poi: {}, people: {} };
var C = D.carto || { hubs: [], coverage: {}, sixthHub: { candidates: [] }, isoline: {} };
function cartoMap(image, title, summary, labels, opts) {
  opts = opts || {};
  return {
    type: "map",
    mapStyle: "carto",
    image: "assets/" + image,
    title: title,
    summary: summary,
    layerLabel: opts.layer || "H3 res 8 · residents",
    scale: "5 km",
    scaleWidth: opts.scaleWidth || "10%",
    pins: (labels || []).map(function (p) { return { label: p.label, x: p.x, y: p.y, status: "label", flip: !!p.flip }; }),
    disclosure:
      (opts.source || "Drawn by the assistant from this session's CARTO query results · residents: Kontur Population (H3 res 8)") +
      " · " + (opts.note || "snapshot " + C.snapshot),
  };
}
// shops + restaurants per 1,000 residents within the context rings: one number for "homes or shops?"
function shopsPerK(h) { return Math.round((h.retail + h.food) / h.residentsK); }
function hub(name) { return C.hubs.filter(function (h) { return h.name === name; })[0]; }
// hub labels sit right of their point; South's sits left so it clears South-east just below it on narrow screens
function cartoHubLabels(text) {
  return C.hubs.map(function (h) { return { label: text(h), x: h.x, y: h.y, flip: h.name === "South" }; });
}
// calculate_isolines returns GeoJSON in the response, not a table
function cartoIsoline(origin, summary, parts) {
  return {
    type: "tool",
    server: "carto",
    name: "calculate_isolines",
    args: { operation: C.isoline.operation, origin: origin, range: C.isoline.range, range_type: C.isoline.rangeType },
    summary: summary,
    result:
      '{ "type": "MultiPolygon", "coordinates": [ [ [ [-115.2…, 36.1…], [-115.2…, 36.1…], … ] ], … ] }\n' +
      "// " + (parts || 1) + (parts > 1 ? " parts" : " part") + " · 15-minute drive by car (" + C.isoline.range + " s)",
  };
}
function cartoSql(sql) {
  return { connection_name: C.connection, sql: sql };
}
// CARTO's recommended map flow: validate_map schema → verify → create_map →
// view_map → get_workspace_info, then the note on why the simulator can't show it
function cartoSaveMap(bundle, verifySummary, verifyResult, note) {
  return [
    {
      type: "tool",
      server: "carto",
      name: "validate_map",
      args: { method: "schema" },
      summary: "map format: datasets, layers, styling",
      result: "// bundle schema: datasets (SQL or table, by connection), H3 datasets by index column + aggregation, Kepler layers referencing datasets by $ref, ordinal color maps …",
    },
    { type: "tool", server: "carto", name: "validate_map", args: { method: "verify", bundle: bundle }, summary: verifySummary, result: verifyResult },
    {
      type: "tool",
      server: "carto",
      name: "create_map",
      args: { bundle: "<the verified bundle>" },
      summary: "private Builder map created",
      write: true,
      result: '{ "mapId": "…", "privacy": "private" }',
    },
    {
      type: "tool",
      server: "carto",
      name: "view_map",
      args: { mapId: "…" },
      summary: "interactive map in chat (MCP Apps hosts only)",
      result: "// renders the map inline where the host supports MCP Apps; elsewhere, use the Builder link",
    },
    {
      type: "tool",
      server: "carto",
      name: "get_workspace_info",
      args: {},
      summary: "workspace URL template for Builder links",
      result:
        '{ "workspaceUrl": "https://<your-carto-workspace>",\n' +
        '  "urlTemplates": { "builderMap": { "template": "https://<your-carto-workspace>/builder/{mapId}" }, … } }',
    },
    {
      type: "system",
      text:
        "`view_map` shows the interactive map in the chat only in apps that support MCP Apps; elsewhere you get the link. " +
        "The map is private to the CARTO account that created it, so the simulator can't show it." + (note ? " " + note : ""),
    },
  ];
}

/* ------------------------------------------- Road-by-road trip log (ep-roadlog)
 * D.roadLog holds one real trip pulled live (Trip, LogRecord, posted speeds,
 * exceptions). The route map projects its real GPS points onto a true-scale,
 * north-up 5:6 canvas (14.4 km tall, 12 km wide, around the trip); the
 * street grid around it is illustrative and labelled as such. */
var RL = D.roadLog || { trip: {}, points: [], stretches: [], postedSpeeds: [] };
var RL_BOX = (function () {
  var lat = 36.2200, lon = -115.18375, hKm = 14.4, wKm = hKm * 5 / 6;
  var dLat = hKm / 111.32, dLon = wKm / (111.32 * Math.cos(lat * Math.PI / 180));
  return { top: lat + dLat / 2, bottom: lat - dLat / 2, left: lon - dLon / 2, right: lon + dLon / 2, wKm: wKm };
})();
function rlXY(lat, lon) {
  return [
    Math.round(((lon - RL_BOX.left) / (RL_BOX.right - RL_BOX.left)) * 1000) / 10,
    Math.round(((RL_BOX.top - lat) / (RL_BOX.top - RL_BOX.bottom)) * 1000) / 10,
  ];
}
// the logged points between two UTC times (inclusive), projected
function rlPath(from, to) {
  return RL.points
    .filter(function (p) { return p[0] >= from && p[0] <= to; })
    .map(function (p) { return rlXY(p[1], p[2]); });
}
// a straight context street from (lat, lon) to (lat, lon)
function rlStreet(kind, a, b, label, lx, ly, rot) {
  var r = { kind: kind, points: [rlXY(a[0], a[1]), rlXY(b[0], b[1])] };
  if (label) { r.label = label; r.labelX = lx; r.labelY = ly; if (rot) r.labelRotate = rot; }
  return r;
}
// Key points of the trip as a markdown list: local time, speed, a map link on
// the logged coordinates, and a note. `notes` follows RL_KEY order (overlays
// pass translated notes). Las Vegas local time = UTC-8.
var RL_KEY = ["00:43:45", "00:48:15", "00:53:59", "00:56:35", "00:59:44", "01:00:58", "01:01:24", "01:01:58", "01:07:31"];
function roadLogKeyPoints(notes) {
  return RL_KEY.map(function (t, i) {
    var p = RL.points.filter(function (q) { return q[0] === t; })[0];
    if (!p) return "";
    var hh = (Number(t.slice(0, 2)) + 16) % 24; // UTC-8, written without the day change
    var ll = p[1] + "," + p[2];
    return "- **" + hh + t.slice(2) + "** · " + p[3] + " km/h · [" + p[1] + ", " + p[2] + "](https://www.google.com/maps?q=" + ll + ") · " + (notes[i] || "");
  }).join("\n");
}
if (typeof window !== "undefined") window.roadLogKeyPoints = roadLogKeyPoints;
function roadLogMap() {
  var N = RL_BOX.top, S = RL_BOX.bottom, W = RL_BOX.left, E = RL_BOX.right;
  var start = RL.points[0] || [0, 0, 0], end = RL.points[RL.points.length - 1] || [0, 0, 0];
  var s = rlXY(start[1], start[2]), e = rlXY(end[1], end[2]), f = rlXY(36.1760521, -115.174835);
  var roads = [
    // section-line grid (illustrative): north-south then east-west arterials
    rlStreet("local", [N, -115.2420], [S, -115.2420]),
    rlStreet("local", [N, -115.2245], [S, -115.2245]),
    rlStreet("local", [N, -115.1925], [S, -115.1925]),
    rlStreet("local", [N, -115.1640], [S, -115.1640]),
    rlStreet("local", [N, -115.1460], [S, -115.1460]),
    rlStreet("local", [36.2760, W], [36.2760, E]),
    rlStreet("local", [36.2253, W], [36.2253, E]),
    rlStreet("local", [36.1812, W], [36.1812, E]),
    rlStreet("arterial", [36.2615, W], [36.2615, E], "Ann Rd", 4, 14.1),
    rlStreet("arterial", [36.2398, W], [36.2398, E], "Craig Rd", 4, 32.2),
    rlStreet("arterial", [36.2183, W], [36.2183, E], "Cheyenne Ave", 4, 50.1),
    rlStreet("arterial", [36.1960, W], [36.1960, E], "Lake Mead Blvd", 76, 68.6),
    rlStreet("arterial", [N, -115.2075], [S, -115.2075], "N Decatur Blvd", 32.6, 66, 90),
    // Rancho Dr runs on past the turn to the northwest; southeast of it, it
    // follows the logged route (00:55:44–01:01:58, N then S Rancho Dr)
    { kind: "arterial", points: [rlXY(36.2330, -115.2270)].concat(rlPath("00:55:44", "01:01:58")),
      label: "Rancho Dr", labelX: 13.5, labelY: 38, labelRotate: 45 },
    // the trip itself: the real logged points, the flagged stretch drawn over it
    { kind: "route", points: rlPath("00:43:45", "01:07:31") },
    { kind: "flagged", points: rlPath("01:00:58", "01:01:24") },
  ];
  return {
    type: "map",
    mapStyle: "route",
    title: "Demo - 40 · Thu 10 Dec, 16:43–17:07 · the logged route",
    summary: "86 logged points from north Las Vegas into downtown; the one posted-speed exception sits just before the last turn",
    layerLabel: "GPS log · LogRecord",
    scale: "2 km",
    scaleWidth: Math.round((2 / RL_BOX.wKm) * 1000) / 10 + "%",
    disclosure: "Route = real logged GPS points, not snapped to roads · street grid and names illustrative, not a geocoder result",
    areas: [
      { kind: "block", x: 7, y: 17, w: 18, h: 13, rx: 1 },
      { kind: "block", x: 36, y: 17, w: 14, h: 13, rx: 1 },
      { kind: "park", x: 55, y: 34, w: 11, h: 9, rx: 2 },
      { kind: "block", x: 7, y: 53, w: 18, h: 12, rx: 1 },
      { kind: "lot", x: 36, y: 53, w: 12, h: 12, rx: 1 },
      { kind: "industrial", x: 70, y: 52, w: 20, h: 14, rx: 1 },
      { kind: "block", x: 10, y: 72, w: 30, h: 10, rx: 1 },
      { kind: "block", x: 76, y: 76, w: 14, h: 15, rx: 1 },
    ],
    roads: roads,
    pins: [
      { label: "Start 16:43", x: s[0], y: s[1], status: "free" },
      { label: "48–49 mph in a 35 · 17:00:56", x: f[0], y: f[1], status: "busy" },
      { label: "End 17:07", x: e[0], y: e[1], status: "target" },
    ],
  };
}

window.CONVERSATIONS = {
  meta: {
    title: "Geotab MCP — Experience Simulator",
    groundedOn: "18–19 Jun 2026",
    databases: {
      demo_vegas: "Las Vegas, USA · 50 vehicles",
      demo_spain: "Spain (Galicia + Valencia) · 50 vehicles",
    },
  },

  start: "connect",

  nodes: {
    /* ---------------------------------------------------------------- connect */
    connect: {
      id: "connect",
      title: "Connect the connector",
      events: [
        {
          type: "assistant",
          text:
            "Hi, I'm an assistant. Once you connect the Geotab MCP connector, I can read live data from your fleet " +
            "and take actions on it, right here in chat — no separate dashboard.\n\n" +
            "(Worth knowing: MCP is the *Model Context Protocol* — an open standard for connecting AI assistants " +
            "to tools — and the connector is just an open MCP server. Copilot, ChatGPT, Claude — anything " +
            "that speaks MCP can plug into the same one. No single assistant is special here: Claude and ChatGPT " +
            "already list it in their directories, and any other client can add it by URL.)\n\n" +
            "One practical detail: the MCP server does not automatically know or enumerate every database your " +
            "account can access. You need to know the database name you want, then ask the assistant to use it.\n\n" +
            "This particular page is a simulator, so you'll click suggested questions instead of typing and " +
            "the replies are pre-recorded — but the numbers underneath all came from real Geotab demo fleets. " +
            "Connect it and I'll show you.",
        },
      ],
      choices: [
        { label: "🔌 Connect the Geotab MCP connector", say: "Connect the Geotab MCP connector.", next: "authorize" },
        { label: "🎥 Watch the 2-minute demo video first", action: "video" },
      ],
    },

    /* -------------------------------------------------------------- authorize */
    authorize: {
      id: "authorize",
      title: "Authorize",
      events: [
        { type: "system", text: "Opening Geotab authorization…" },
        {
          type: "tool",
          server: "geotab",
          name: "authenticate",
          args: { method: "OAuth" },
          summary: "session established",
          result: '{ "authenticated": true }',
        },
        {
          type: "system",
          text:
            "Connected to Geotab. The connector does not return a master list of every database you can access; " +
            "the user needs to know which database name to ask for. For this simulator, we use two known demo database names:\n" +
            "- demo_vegas — Las Vegas, USA · 50 vehicles\n" +
            "- demo_spain — Spain (Galicia + Valencia) · 50 vehicles",
        },
      ],
      next: "hub",
    },

    /* -------------------------------------------------------------------- hub */
    hub: {
      id: "hub",
      title: "Pick a question (hub)",
      events: [
        {
          type: "assistant",
          text:
            "You're connected. What do you want to look at?\n\n" +
            "(In the real connector you'd just type this — here, pick one of the options below. " +
            "Don't overthink the choice: every answer offers natural follow-ups, so any door leads to the " +
            "others. **⭐ Start here** is the fastest tour.)",
        },
      ],
      choices: [
        /* ⭐ Start here — the flagship flows lead, so the main ones aren't lost in the list */
        {
          group: "⭐ Start here",
          recommended: true,
          label: "📋 The Monday morning review",
          say:
            "Give me my weekly fleet review for the last 7 days — faults, idling and harsh driving, " +
            "HOS violations, DVIR gaps, and trip activity. Keep it to a short brief I can act on.",
          next: "ep1-answer",
        },
        {
          group: "⭐ Start here",
          label: "🛡️ Assess my top 3 safety risks + fixes",
          say: "Assess my fleet for the top three safety risks and suggest corrective actions.",
          next: "ep-agentic-safety",
        },
        {
          group: "⭐ Start here",
          label: "🦆 Build a MotherDuck warehouse",
          say: "Teach me how to build a Geotab warehouse in MotherDuck using MCP calls — setup, first load, and incremental refresh.",
          next: "warehouse-intro",
        },
        {
          group: "⭐ Start here",
          label: "💰 Where is my fleet leaking money?",
          say: "Where is my fleet leaking money — total the recoverable savings and build me the ROI case.",
          next: "ep-roi",
        },

        {
          group: "🛟 Safety",
          label: "🚦 Who are my riskiest drivers?",
          say: "Who are my ten riskiest drivers this week, and what were their top events?",
          next: "ep-safety-risk",
        },
        {
          group: "🛟 Safety",
          label: "🛑 Harsh braking by driver (30 days)",
          say: "Show me a breakdown of harsh braking events by driver over the last 30 days.",
          next: "ep-safety-harsh",
        },
        {
          group: "🛟 Safety",
          label: "🏫 Speeding in school zones this month?",
          say: "Which drivers have had speeding violations in school zones this month?",
          next: "ep-safety-schoolzone",
        },
        {
          group: "🛟 Safety",
          label: "❓ Why are speeding alerts up?",
          say:
            "Our speeding alerts are up this week. Why — is it the whole fleet, or a few vehicles? " +
            "Break it down for me.",
          next: "ep2-answer",
        },
        {
          group: "🛟 Safety",
          label: "🛣️ Was that road really that fast?",
          say:
            "A driver is disputing a speeding flag on Demo - 01. Pull the posted road speed along its actual " +
            "route so we can coach on facts, not memory.",
          next: "ep10-postedspeed",
        },
        {
          group: "🛟 Safety",
          label: "🚔 Police want a road-by-road trip history",
          say:
            "Police investigating an incident asked us for a road-by-road history of Demo - 40's trip on " +
            "Thursday 10 Dec, roughly 4:40–5:10 pm. Trips History draws the route on a map, but its list only gives where it started and ended. " +
            "Can you rebuild the route, street by street?",
          next: "ep-roadlog",
        },
        {
          group: "🛟 Safety",
          label: "🤖 Ask the Geotab data agent",
          say: "Ask the Geotab data agent: which 5 vehicles had the most speeding events in the last 7 days, and how many each?",
          next: "ep7-ace",
        },

        {
          group: "🔧 Maintenance",
          label: "🔧 Triage the maintenance worklist",
          say:
            "I've got a pile of faults on the Spain fleet. Is it everywhere, or a few vehicles? " +
            "Give me a prioritized worklist for the shop.",
          next: "ep8-maintenance",
        },
        {
          group: "🔧 Maintenance",
          label: "📅 What's overdue for service right now?",
          say: "Which vehicles are overdue for scheduled maintenance right now?",
          next: "ep-maint-overdue",
        },
        {
          group: "🔧 Maintenance",
          label: "⚠️ Fault codes + severity (last 7 days)",
          say: "Show me any fault codes flagged in the last seven days and their severity.",
          next: "ep-maint-severity",
        },
        {
          group: "🔧 Maintenance",
          label: "⏱️ Most unplanned downtime this quarter",
          say: "Which assets have had the most unplanned downtime this quarter?",
          next: "ep-maint-downtime",
        },
        {
          group: "🔧 Maintenance",
          label: "❓ Why does Demo - 08 keep faulting?",
          say:
            "Demo - 08 keeps showing up in the fault list. Why — dig into it and don't stop at the first explanation.",
          next: "ep12-investigate",
        },
        {
          group: "🔧 Maintenance",
          label: "📧 Fault → email garage → book service",
          say:
            "One of our vans just logged a fault. Pull the details, draft an email to the garage asking " +
            "them to take a look, and put a tentative service slot on my calendar for tomorrow morning.",
          next: "ep5-answer",
        },

        {
          group: "🚀 Operations",
          label: "⛽ Fuel economy by vehicle type",
          say: "What is my average fuel economy by vehicle type this month?",
          next: "ep-ops-fuel",
        },
        {
          group: "🚀 Operations",
          label: "💤 Longest idle times last week",
          say: "Show me which routes had the longest idle times last week.",
          next: "ep-ops-idle",
        },
        {
          group: "🚀 Operations",
          label: "🔋 EV-replacement candidates",
          say: "Which vehicles are candidates for EV replacement based on daily mileage patterns?",
          next: "ep9-ev-vegas",
        },
        {
          group: "🚀 Operations",
          label: "🚐 What's actually in my fleet?",
          say:
            "What makes and models am I actually running on the Spain fleet, " +
            "and which are realistic EV-conversion candidates?",
          next: "ep9-fleet-hub",
        },
        {
          group: "🚀 Operations",
          label: "🌍 React to a low-emission zone",
          say:
            "Valencia's low-emission zone is tightening in 2026. Check the current rules, and tell me " +
            "whether my fleet drives through that zone and what a non-compliant entry would cost us.",
          next: "ep3-answer",
        },
        {
          group: "🚀 Operations",
          label: "🧪 Test creating & deleting a zone/rule",
          say:
            "Before I automate anything with zones and rules, walk me through creating a disposable test " +
            "zone and rule, verifying they exist, then deleting both and confirming they're actually gone " +
            "— not just deactivated.",
          next: "ep-zonelife-answer",
        },

        {
          group: "🧠 Automate & share",
          label: "🛠️ Turn my weekly review into a team skill",
          say:
            "Package my weekly fleet review into a reusable skill so I — and anyone on my team — " +
            "can run the identical review just by asking for it.",
          next: "ep1-skill-first",
        },
        {
          group: "🧠 Automate & share",
          label: "⚡ Get 5 fleet chores done in one ask",
          say:
            "I've got a few fleet chores to knock out — set up a depot geofence, an idling alert, " +
            "clear a serviced van's faults, group my Valencia vehicles, and route the alerts to a manager.",
          next: "ep4-answer",
        },
        {
          group: "🧠 Automate & share",
          label: "🧑‍🏫 Draft coaching notes for a manager",
          say: "Identify drivers who need coaching and draft a summary I can send to their manager.",
          next: "ep-agentic-coaching",
        },

        {
          group: "🚚 Cross-tool & exec",
          label: "🧭 What can CARTO do with my fleet?",
          say: "I run deliveries around Las Vegas and I'm thinking about adding another depot. I have Geotab and CARTO connected. What can I do with them together?",
          next: "carto-explore",
        },
        {
          group: "🚚 Cross-tool & exec",
          label: "🚐 Who's closest and free right now?",
          say:
            "A job just came in near downtown Las Vegas — which vehicle is closest and actually " +
            "available right now?",
          next: "ep-dispatch",
        },
        {
          group: "🚚 Cross-tool & exec",
          label: "🧩 See what seven tools can do together",
          say: "Show me what I can do with Geotab, fuel cards, ServiceTitan, and RingCentral all working together.",
          next: "ep-field-service-open",
        },
        {
          group: "🚚 Cross-tool & exec",
          label: "💼 Settle a late-delivery dispute (Salesforce)",
          say:
            "A customer is disputing a late delivery yesterday and it's logged as an open Salesforce case. " +
            "Check Demo - 12's actual arrival time at the customer site against the case, and log the proof on the case.",
          next: "ep13-salesforce",
        },
        {
          group: "🚚 Cross-tool & exec",
          label: "📊 Give me a board snapshot, both fleets",
          say:
            "Give me a board-level snapshot across both fleets — utilization, safety, maintenance and " +
            "sustainability — in five numbers.",
          next: "ep-exec",
        },
      ],
    },

    /* ----------------------------------------------------------- ep1 · review */
    "ep1-answer": {
      id: "ep1-answer",
      title: "Ep1 · Weekly review",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text: "Let me pull this together — starting with how many vehicles are actually reporting.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_vegas", typeName: "Device" },
          summary: "50",
          result: '{ "result": 50 }',
        },
        {
          type: "assistant",
          text: "50, all reporting. Now the question that actually matters: any active faults this week?",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_vegas", typeName: "FaultData", search: { fromDate: "…7 days ago", toDate: "now" } },
          summary: "0 active faults",
          result: '{ "result": 0 }',
        },
        {
          type: "assistant",
          text: "Zero. So whatever's going on this week, it's behavior, not breakdowns. Let me look at driving exceptions.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "ExceptionEvent", search: { fromDate: "…7 days ago", toDate: "now" } },
          summary: "all RulePostedSpeeding · speeding is fleet-wide (see note)",
          result:
            '// newest 200 rows only (page cap) — NOT a fleet ranking\n' +
            '[\n  { "rule": "RulePostedSpeedingId", "device": "b1", "activeFrom": "…" },\n' +
            '  { "rule": "RulePostedSpeedingId", "device": "b2", "activeFrom": "…" },\n' +
            '  …\n]\n' +
            '// the whole-fleet aggregate (via the data agent) shows the top vehicles clustered 118–142 — no runaway outlier',
        },
        {
          type: "assistant",
          text:
            "Every exception this week is posted-speed speeding, and it's spread across a lot of vehicles, not concentrated on one. " +
            "Last thing before I write this up — let me spot-check HOS rulesets so I know what's actually in play.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetHosRuleSets",
          args: { database: "demo_vegas" },
          summary: "per-driver rulesets (e.g. USA Property 60-hour / 7-day)",
          result: '[ { "id": "America7Day", "name": "USA Property 60-hour/7-day" }, … ]',
        },
        {
          type: "assistant",
          text:
            "Okay, here's your week on demo_vegas.\n\n" +
            "Good news first: 50 vehicles, all reporting, zero active faults. Genuinely clean week on the maintenance side.\n\n" +
            "The thing that needs a look is speeding — and it's not one driver, it's the whole fleet. Posted-speed " +
            "events are spread across a lot of vehicles, with the top offenders close together and no single van " +
            "running away with it. That changes the fix: this isn't a conversation with one person, it's a policy " +
            "thing, plus a live alert so it gets caught in the moment instead of next Monday.\n\n" +
            "Two caveats so you don't over-read this: HOS is per-driver only — the API won't return violations " +
            "without naming someone — so what I checked was a spot-check, not a fleet-wide all-clear. And DVIR has " +
            "nothing logged this week, which I'm reading as \"nothing to report,\" not \"nobody's filing them,\" but " +
            "worth a sanity check on your end.\n\n" +
            "(Didn't put trip count in here — the raw all-time counter isn't a meaningful weekly number, so I left it out rather than report something misleading.)\n\n" +
            "That's the version of this brief that used to mean pulling four reports and cross-checking them by hand — " +
            "probably 30–45 minutes on a Monday. This was one ask.\n\n" +
            "One thing before you file it, though: that's *my* default shape — several paragraphs of prose. If this " +
            "is about to become your Monday ritual, push back now. Too wordy? Wrong order? Want it visual? Whatever " +
            "we settle on together is what we can later freeze into a skill for your whole team.",
        },
      ],
      choices: [
        {
          label: "📊 Too much prose — chart the speeding",
          say:
            "Useful, but honestly Monday-me won't read five paragraphs. Make it visual — chart the speeding " +
            "so I can see the top vehicles at a glance.",
          next: "ep1-shape-viz",
        },
        { label: "🤖 Double-check the speeding with the data agent", say: "Double-check that speeding read with the Geotab data agent.", next: "ep7-ace" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* ------------------------------------- ep1 · shaping the review together */
    /* The user pushes back on the default brief and the review gets reshaped
     * in conversation — first the visualization, then the format. Whatever gets
     * settled here is exactly what ep1-skill freezes: conversations first,
     * skills second, demonstrated rather than told. */
    "ep1-shape-viz": {
      id: "ep1-shape-viz",
      title: "Ep1 · Shape it: chart the speeding",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Fair — and this is exactly the moment to say so, while we're still shaping the thing.\n\n" +
            "One catch first: I won't chart the raw pull. It's capped at the newest ~200 rows, so a chart of it " +
            "would just be a prettier version of a paging artifact. Let me have the data agent aggregate the whole week " +
            "across the whole fleet, then chart the real ranking.",
        },
        dataAgent({
          database: "demo_vegas",
          prompt: "Top 5 vehicles by speeding events, last 7 days?" + AGENT_NOTRACK,
          summary: "whole-fleet aggregate → top 5 cluster 118–142",
          sql: "WITH t_counts AS (\n    SELECT DeviceId\n         , COUNT(DISTINCT EventId) AS Speeding_events\n      FROM `Events`\n     WHERE Event_ActiveFrom >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 7 DAY)\n       AND Event_ActiveFrom <  DATETIME_ADD(CURRENT_DATETIME(), INTERVAL 1 DAY)\n       AND LOWER(RuleName) LIKE '%speeding%'\n     GROUP BY DeviceId\n)\n, t_names AS (\n    SELECT DeviceId\n         , ANY_VALUE(DeviceName) AS DeviceName\n      FROM `LatestVehicleMetadata`\n     GROUP BY DeviceId\n)\nSELECT COALESCE(n.DeviceName, c.DeviceId) AS Vehicle\n     , c.DeviceId\n     , c.Speeding_events\n  FROM t_counts c\n  LEFT JOIN t_names n\n    ON c.DeviceId = n.DeviceId\n ORDER BY c.Speeding_events DESC, Vehicle\n LIMIT 5",
          preview: [
            { Vehicle: "Demo - 16", DeviceId: "b10", Speeding_events: 142 },
            { Vehicle: "Demo - 01", DeviceId: "b1", Speeding_events: 134 },
            { Vehicle: "Demo - 08", DeviceId: "b8", Speeding_events: 129 },
            { Vehicle: "Demo - 15", DeviceId: "bF", Speeding_events: 121 },
            { Vehicle: "Demo - 04", DeviceId: "b4", Speeding_events: 118 },
          ],
        }),
        {
          type: "chart",
          title: "Top 5 vehicles by speeding events · last 7 days (via data agent)",
          bars: [
            { label: "Demo - 16", value: 142 },
            { label: "Demo - 01", value: 134 },
            { label: "Demo - 08", value: 129 },
            { label: "Demo - 15", value: 121 },
            { label: "Demo - 04", value: 118 },
          ],
        },
        {
          type: "assistant",
          text:
            "There's the picture — and notice it carries the argument the paragraph was making. One bad vehicle " +
            "would look like a single long bar and a cliff; this is a plateau, five vehicles within about 20 events " +
            "of each other. \"Fleet-wide problem, fix it with policy\" — now at a glance instead of in a sentence.\n\n" +
            "(I'd skip charting the maintenance side this week: every bar would be zero. When a chart has nothing " +
            "to say, the sentence \"zero active faults\" says it better.)\n\n" +
            "Keep shaping — what about the words around it? Same six sections, or tighter?",
        },
      ],
      choices: [
        {
          label: "🧾 Headline, chart, three bullets — it gets forwarded",
          say:
            "Tighter. Headline on top, then the chart, then three bullets max. And it gets forwarded to my " +
            "ops manager, so keep it plain and keep driver names out of it.",
          next: "ep1-shape-brief",
        },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep1-shape-brief": {
      id: "ep1-shape-brief",
      title: "Ep1 · Shape it: the reshaped brief",
      events: [
        {
          type: "assistant",
          text:
            "Deal. Same week, reshaped — this is what your Monday brief looks like from now on:\n\n" +
            "**Clean trucks, heavy right feet — speeding is a fleet problem this week, not a driver problem.**",
        },
        {
          type: "chart",
          title: "Top 5 vehicles by speeding events · last 7 days (via data agent)",
          bars: [
            { label: "Demo - 16", value: 142 },
            { label: "Demo - 01", value: 134 },
            { label: "Demo - 08", value: 129 },
            { label: "Demo - 15", value: 121 },
            { label: "Demo - 04", value: 118 },
          ],
        },
        {
          type: "assistant",
          text:
            "- All 50 vehicles reporting, **zero active faults** — a genuinely clean maintenance week.\n" +
            "- **Speeding is fleet-wide** — the top five sit within 118–142 events, nobody running away with it. " +
            "The fix is a policy plus a live alert, not one conversation.\n" +
            "- **HOS spot-checked clean; DVIR silent** — HOS is per-driver only, so confirm crews are filing " +
            "rather than assuming.\n\n" +
            "That's the whole thing — forwardable as-is, vehicles not people, and the chart does the arguing.\n\n" +
            "Worth noticing what just happened: this shape didn't come from me, it came out of the conversation. " +
            "You said Monday-you won't read paragraphs, so the chart leads. You said it gets forwarded, so it's " +
            "plain and names no drivers. That's exactly what makes it worth freezing — want me to package *this*, " +
            "format and all the data traps I had to dodge, into a skill anyone on your team can run?",
        },
      ],
      choices: [
        {
          label: "🛠️ Freeze it — make this the team skill",
          say:
            "Freeze it. Package exactly this into a reusable skill so anyone on my team gets the same brief " +
            "just by asking for it.",
          next: "ep1-skill",
        },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* Entry from the hub's "turn my weekly review into a team skill" ask:
     * don't package a guess — run the review once and shape it first. */
    "ep1-skill-first": {
      id: "ep1-skill-first",
      title: "Ep1 · Run it once before packaging",
      events: [
        {
          type: "assistant",
          text:
            "Happy to — but I don't want to package a guess. A skill is only as good as the conversation it's " +
            "frozen from, so here's the plan: I run your review once, you tell me what's wrong with it — too " +
            "long, wrong shape, missing things — and whatever we settle on together is what I save. Running it now.",
        },
      ],
      next: "ep1-answer",
    },

    "ep1-skill": {
      id: "ep1-skill",
      title: "Ep1 · Package as a skill",
      events: [
        {
          type: "tool",
          server: "assistant",
          name: "Create skill",
          args: { name: "geotab-weekly-review" },
          summary: "SKILL.md written — shaped format (headline → chart → 3 bullets), grounding rules + no-PII default",
          write: true,
          openByDefault: true,
          result:
            "---\n" +
            "name: geotab-weekly-review\n" +
            "description: >-\n" +
            "  Produce a manager-ready weekly fleet review from a Geotab MCP connection —\n" +
            "  a one-line headline, one whole-fleet ranking chart, and at most three\n" +
            "  bullets. Encodes Geotab data quirks and a strict no-PII default so the\n" +
            "  answer is correct and repeatable for anyone on the team.\n" +
            "---\n\n" +
            "# Geotab Weekly Fleet Review\n\n" +
            "## When to use\n" +
            "When the user asks for a weekly/periodic fleet review, a \"Monday morning\" summary, " +
            "or \"how did the fleet do this week.\" Default window: last 7 days.\n\n" +
            "## What to check\n" +
            "1. Fleet size  2. Faults/maintenance  3. Driving exceptions  4. HOS  5. DVIR  6. Trip activity\n\n" +
            "## Output format (shaped in conversation — reshape for your fleet)\n" +
            "- Headline first: one line with the week's verdict.\n" +
            "- One chart: top vehicles from a whole-window aggregate — never from a capped raw list.\n" +
            "- Three bullets max, then stop. Forwardable as-is: plain language, no driver names.\n" +
            "- Chart only what has signal — a clean section is a sentence (\"zero active faults\"), not a chart of zeros.\n\n" +
            "## Grounding rules (avoid these traps)\n" +
            "- Never report a raw Trip count — GetCountOf on Trip ignores the date window.\n" +
            "- HOS is per-driver — DutyStatusViolation needs a userSearch; treat as a spot-check.\n" +
            "- Don't infer outliers from a capped ExceptionEvent list — aggregate the whole window (e.g. via AskDataAgent).\n" +
            "- A clean section is a finding, not a gap — report \"clean week,\" never invent data.\n" +
            "- Summarize repeating demo data — report counts, don't dump raw rows.\n\n" +
            "## No-PII default\n" +
            "- Use device names, never driver names.\n" +
            "- Watch the name field itself — some device names encode a person; fall back to make/model + a non-identifying id.\n" +
            "- Never return emails, phone numbers, employee numbers, or per-person location histories.\n\n" +
            "## Suggested tool flow\n" +
            "GetCountOf Device → Get/GetCountOf FaultData → AskDataAgent to rank exceptions for the chart → " +
            "spot-check DutyStatusViolation → Get DVIRLog → bounded Get Trip.\n\n" +
            "(~100 lines total — this is the trimmed preview.)",
        },
        {
          type: "assistant",
          text:
            "Packaged it as geotab-weekly-review — open the card above if you want to see what's actually in it. " +
            "Every line of it traces back to something that happened in this conversation:\n\n" +
            "- The **chart-first format** is in there because you said Monday-you won't read paragraphs.\n" +
            "- The **three-bullet cap** and the **no-driver-names rule** are in there because you said the brief " +
            "gets forwarded.\n" +
            "- The **\"aggregate the whole window, never rank from a capped list\"** rule is in there because the " +
            "raw pull would have told the wrong story before the data agent's whole-week count corrected it.\n" +
            "- Plus the traps you never saw me dodge: the Trip counter that ignores dates, HOS being per-driver only.\n\n" +
            "Drop it in your team's shared skills and anyone can just say \"run my weekly review\" and get exactly " +
            "the brief we shaped — the careful version every time, without re-litigating any of this first.\n\n" +
            "That's the pattern worth stealing from this whole demo: **conversations first, skills second.** Don't " +
            "write a skill from a blank page — run the review by hand, argue with it the way you just did, then " +
            "freeze what you settle on. The one above stays public in this project as a worked example — " +
            "[skills/geotab-weekly-review/SKILL.md](https://github.com/fhoffa/geotab-mcp-simulator/blob/main/skills/geotab-weekly-review/SKILL.md) — " +
            "not something to install as-is, because the rules that make a skill valuable come out of *your* fleet's " +
            "conversations. (For ready-to-follow shared skills — like the MotherDuck warehouse one this simulator's " +
            "warehouse path uses — see the companion [geotab-vibe-guide](https://github.com/fhoffa/geotab-vibe-guide).)",
        },
        {
          type: "endcard",
          lines: ["Geotab MCP Connector", "Ask once. Automate it. Share it with your whole team."],
        },
      ],
      choices: [
        { label: "🚐 What's actually in this fleet?", say: "While we're at it — what make and model are these vehicles, actually?", next: "ep9-fleet" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* --------------------------------------------- skill · weekly safety scorecard */
    "ep-safety-skill": {
      id: "ep-safety-skill",
      title: "Skill · Package the safety scorecard",
      events: [
        {
          type: "tool",
          server: "assistant",
          name: "Create skill",
          args: { name: "fleet-safety-scorecard" },
          summary: "SKILL.md written — weighted scoring, systemic-vs-individual read, no-PII default",
          write: true,
          openByDefault: true,
          result:
            "---\n" +
            "name: fleet-safety-scorecard\n" +
            "description: >-\n" +
            "  Rank a fleet's drivers by a weighted safety score from a Geotab MCP connection,\n" +
            "  separate systemic (policy) risk from individual (coaching) risk, and end with who\n" +
            "  needs a conversation this week. Encodes the scoring rules and a no-PII default.\n" +
            "---\n\n" +
            "# Fleet Safety Scorecard\n\n" +
            "## When to use\n" +
            "When the user asks for their riskiest drivers, a safety scorecard, or \"who needs " +
            "coaching this week.\" Default window: last 7 days.\n\n" +
            "## What to produce\n" +
            "1. Fleet safety score vs benchmark + week-over-week trend\n" +
            "2. Top 10 drivers: weighted score, total events, breakdown by event type\n" +
            "3. The read underneath: which risk is systemic vs individual\n" +
            "End with the 2-3 drivers who need a 1:1 this week and why.\n\n" +
            "## Grounding rules (avoid these traps)\n" +
            "- Score is weighted, not a raw tally — severity outweighs volume (a driver with fewer but severe events can outrank a high-count one). Say so.\n" +
            "- A tight cluster within a few points = a systemic problem (shared routes/limits), not bad actors → policy + live alert, not 10 chats.\n" +
            "- Don't infer outliers from a capped ExceptionEvent page — aggregate the whole window (e.g. via AskDataAgent).\n" +
            "- Map severe events before blaming a driver — a single-corner cluster is a route problem.\n" +
            "- A clean week is a finding, not a gap.\n\n" +
            "## No-PII default\n" +
            "- Attribute to the driver only where Driver ID is on AND the viewer has permission; otherwise use device names.\n" +
            "- Never return emails, phone numbers, employee numbers, or per-person location histories.\n\n" +
            "## Suggested tool flow\n" +
            "Get DriverChange (who's driving) → AskDataAgent to rank by weighted score → " +
            "Get ExceptionEvent for the per-type breakdown → map severe events for any single-driver spike.\n\n" +
            "## Output style\n" +
            "Plain language, manager-ready. Lead with the read, not the table. No jargon, no raw JSON, no PII.\n\n" +
            "(94 lines total — trimmed preview.)",
        },
        {
          type: "assistant",
          text:
            "Packaged it as fleet-safety-scorecard — open the card to see what's in it. It's not just a faster " +
            "leaderboard: it encodes the judgment, that the score is weighted so severity beats volume, that a tight " +
            "cluster means a policy fix not ten chats, and that a single-corner spike is a route problem. Plus the no-PII " +
            "default, so whoever runs it gets the careful version.\n\n" +
            "Drop it in your team's shared skills and anyone can say \"run the safety scorecard\" and get this same read.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Ask once. Automate it. Share it with your whole team."] },
      ],
      choices: [
        { label: "🚦 Run the scorecard now", say: "Who are my ten riskiest drivers this week, and what were their top events?", next: "ep-safety-risk" },
        { label: "🧑‍🏫 Draft this week's coaching notes", say: "Identify the drivers who need coaching and draft a summary I can send to their manager.", next: "ep-agentic-coaching" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* --------------------------------------------- skill · maintenance triage */
    "ep-maint-skill": {
      id: "ep-maint-skill",
      title: "Skill · Package the maintenance triage",
      events: [
        {
          type: "tool",
          server: "assistant",
          name: "Create skill",
          args: { name: "maintenance-triage" },
          summary: "SKILL.md written — severity-by-lamp triage, safety-first, noise-vs-engine, no-PII default",
          write: true,
          openByDefault: true,
          result:
            "---\n" +
            "name: maintenance-triage\n" +
            "description: >-\n" +
            "  Turn a pile of Geotab faults and maintenance reminders into a prioritized shop\n" +
            "  worklist — ranked by consequence, not count — separating red/amber warning lamps\n" +
            "  from device-connectivity noise, and flagging safety-critical items first.\n" +
            "---\n\n" +
            "# Maintenance Triage\n\n" +
            "## When to use\n" +
            "When the user asks what's wrong with the fleet, what's overdue, or for a shop worklist. " +
            "Default fault window: last 7 days; service due: the engines' own 'Distance remaining until …' counters " +
            "(configured MyGeotab reminders and ITV dates aren't reachable through the connector — say so).\n\n" +
            "## What to produce\n" +
            "1. Total faults, then split: red-stop / amber-warning / informational-device\n" +
            "2. The same-day list (red lamp + overdue brake/safety service)\n" +
            "3. This-week list (amber) and the batch-it noise (device/connectivity)\n" +
            "End with a prioritized worklist, not a raw dump.\n\n" +
            "## Grounding rules (avoid these traps)\n" +
            "- Rank by consequence, not by how overdue/how many: an overdue brake service on a passenger coach jumps the queue over a bigger-distance oil change.\n" +
            "- Severity lives in the J1939 warning lamp (red/amber), not the raw code count.\n" +
            "- A huge fault count is often ONE wiring job — device-unplugged/GPS faults cluster on a few units; report it as one fix, not N problems.\n" +
            "- Geotab Add is one entity per call — batch real writes with ExecuteMultiCall.\n" +
            "- Confirm against the shop's own records before sign-off; never invent a fault.\n\n" +
            "## No-PII default\n" +
            "- Device names and plates are fine; attribute to a driver only with permission.\n" +
            "- Never return emails, phone numbers, or employee numbers.\n\n" +
            "## Suggested tool flow\n" +
            "GetCountOf FaultData → Get FaultData (redStopLamp, amberWarningLamp) → group by device → " +
            "AskDataAgent for service counters at or below zero (one question per call) → ExecuteMultiCall to book the criticals.\n\n" +
            "## Output style\n" +
            "Plain language, shop-ready. Lead with what comes off the road today. No raw JSON, no PII.\n\n" +
            "(96 lines total — trimmed preview.)",
        },
        {
          type: "assistant",
          text:
            "Packaged it as maintenance-triage — open the card to read it. It carries the judgment that makes this useful: " +
            "rank by consequence so an overdue brake job beats a bigger oil change, read severity off the warning lamp not the raw " +
            "count, and recognize that 580 device faults are usually one wiring job, not 580 problems.\n\n" +
            "Drop it in your shared skills and anyone can say \"triage the fleet\" and get the same prioritized worklist.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Ask once. Automate it. Share it with your whole team."] },
      ],
      choices: [
        { label: "🔧 Run the triage now", say: "I've got a pile of faults on the Spain fleet. Is it everywhere, or a few vehicles? Give me a prioritized worklist for the shop.", next: "ep8-maintenance" },
        { label: "📅 What's overdue right now?", say: "Which vehicles are overdue for scheduled maintenance right now?", next: "ep-maint-overdue" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* --------------------------------------------- skill · quarterly ROI case */
    "ep-roi-skill": {
      id: "ep-roi-skill",
      title: "Skill · Package the quarterly ROI case",
      events: [
        {
          type: "tool",
          server: "assistant",
          name: "Create skill",
          args: { name: "quarterly-roi-case" },
          summary: "SKILL.md written — conservative lever model, honest caveats, no double-count",
          write: true,
          openByDefault: true,
          result:
            "---\n" +
            "name: quarterly-roi-case\n" +
            "description: >-\n" +
            "  Build a defensible, conservative fleet ROI case from a Geotab MCP connection —\n" +
            "  total recoverable cost by lever (fuel, collision, maintenance, idling) with the\n" +
            "  fix for each — and state the caveats so it survives the room.\n" +
            "---\n\n" +
            "# Quarterly ROI Case\n\n" +
            "## When to use\n" +
            "When the user asks where the fleet is leaking money, for an ROI/business case, or a " +
            "one-pager for their boss. Scope to ONE fleet's actual fuel spend.\n\n" +
            "## What to produce\n" +
            "1. Total annual recoverable + per-vehicle figure\n" +
            "2. The levers: speeding→fuel, collision & insurance, maintenance & downtime, idling — each with its fix\n" +
            "3. The recommendation: which one initiative captures most of it\n" +
            "End with the caveats, stated up front, so it reads as pressure-tested.\n\n" +
            "## Grounding rules (avoid these traps)\n" +
            "- Use the LOW end of every range — an ROI that oversells gets torn apart.\n" +
            "- The collision line is an expected value, not a banked saving — label it.\n" +
            "- Don't double-count the fuel/idling overlap (the speeding line already absorbs the driving-style fuel gain).\n" +
            "- Hardware/subscription is sunk — this is operating-cost recovery on top, not a hardware pitch.\n" +
            "- Tie every number to a real source figure (actual fuel spend, measured idle hours), never a round guess.\n\n" +
            "## No-PII default\n" +
            "- Aggregate figures only; name drivers only with permission, and never in a doc headed upstairs.\n\n" +
            "## Suggested tool flow\n" +
            "AskDataAgent fuel by type → safety scorecard (collision risk) → maintenance/downtime → " +
            "idling hours → sum conservatively, then draft the one-pager.\n\n" +
            "## Output style\n" +
            "Board-ready: headline number, four levers, one recommendation, caveats. No jargon, no PII.\n\n" +
            "(92 lines total — trimmed preview.)",
        },
        {
          type: "assistant",
          text:
            "Packaged it as quarterly-roi-case — open the card to see it. The value isn't the arithmetic, it's the " +
            "discipline baked in: low end of every range, the collision line flagged as expected value not cash, no " +
            "double-counting fuel and idling, and every number tied to a real source figure. That's the version that " +
            "gets a yes.\n\n" +
            "Run it each quarter and you get the same defensible case from fresh data, without rebuilding the model.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Ask once. Automate it. Share it with your whole team."] },
      ],
      choices: [
        { label: "📄 Draft this quarter's one-pager", say: "Turn this into a one-page business case I can forward to my boss.", next: "ep-roi-onepager" },
        { label: "💰 Re-run the full ROI breakdown", say: "Where is my fleet leaking money — total the recoverable savings and build me the ROI case.", next: "ep-roi" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* -------------------------------------------------------------- ep2 · why */
    "ep2-answer": {
      id: "ep2-answer",
      title: "Ep2 · Ask why",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text: "Let me pull the raw exception events first and see who's leading.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "ExceptionEvent", search: { fromDate: "…7 days ago", toDate: "now" }, resultsLimit: 200 },
          summary: "newest 200 of ~5,645 rows → false 'one outlier' impression",
          result:
            '// only the newest 200 of ~5,645 events (page cap)\n' +
            '{ "first-page leaders": ["Demo - 01", "Demo - 02"] }\n' +
            '// ⚠ chronological artifact — NOT a whole-fleet ranking',
        },
        {
          type: "assistant",
          text:
            "On the raw pull, Demo - 01 and Demo - 02 are way out in front. But that's only the newest 200 of about " +
            "5,645 events this week — roughly 3.5% of the data. Before I point a finger at a van, let me have the data agent " +
            "aggregate the whole week across the whole fleet instead of just the most recent page.",
        },
        dataAgent({
          database: "demo_vegas",
          prompt: "Top 5 vehicles by speeding events, last 7 days?" + AGENT_NOTRACK,
          summary: "whole-fleet aggregate → top 5 cluster 118–142, no van running away with it",
          sql: "WITH t_counts AS (\n    SELECT DeviceId\n         , COUNT(DISTINCT EventId) AS Speeding_events\n      FROM `Events`\n     WHERE Event_ActiveFrom >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 7 DAY)\n       AND Event_ActiveFrom <  DATETIME_ADD(CURRENT_DATETIME(), INTERVAL 1 DAY)\n       AND LOWER(RuleName) LIKE '%speeding%'\n     GROUP BY DeviceId\n)\n, t_names AS (\n    SELECT DeviceId\n         , ANY_VALUE(DeviceName) AS DeviceName\n      FROM `LatestVehicleMetadata`\n     GROUP BY DeviceId\n)\nSELECT COALESCE(n.DeviceName, c.DeviceId) AS Vehicle\n     , c.DeviceId\n     , c.Speeding_events\n  FROM t_counts c\n  LEFT JOIN t_names n\n    ON c.DeviceId = n.DeviceId\n ORDER BY c.Speeding_events DESC, Vehicle\n LIMIT 5",
          preview: [
            { Vehicle: "Demo - 16", DeviceId: "b10", Speeding_events: 142 },
            { Vehicle: "Demo - 01", DeviceId: "b1", Speeding_events: 134 },
            { Vehicle: "Demo - 08", DeviceId: "b8", Speeding_events: 129 },
            { Vehicle: "Demo - 15", DeviceId: "bF", Speeding_events: 121 },
            { Vehicle: "Demo - 04", DeviceId: "b4", Speeding_events: 118 },
          ],
        }),
        {
          type: "assistant",
          text:
            "So here's what actually happened. A quick raw pull only returns the newest ~200 events, and those " +
            "happen to cluster on a couple of vans, which makes it look like Demo - 01 is the problem.\n\n" +
            "It isn't — that's a paging artifact, not an answer. Those 200 rows are about 3.5% of the 5,645 events " +
            "this week. Once the data agent counts the whole week across every vehicle, Demo - 01 isn't even in first place: " +
            "it's Demo - 16 at 142, then Demo - 01 at 134, then 129, 121, and 118. That's real variance, not a tie — " +
            "but nobody's running away with it the way an actual outlier would (think 2–3x the next vehicle, not 1.2x).\n\n" +
            "So it's not one van, it's fleet-wide. The \"why\" isn't a person, it's systemic — shared routes, shared " +
            "limits, shared expectations. That's a different fix: not a conversation with one driver, a policy change " +
            "plus a live guardrail.\n\n" +
            "(To be fair, paging through all 5,645 events or just counting per vehicle properly would've caught this " +
            "too — I just shouldn't have trusted the first page.)",
        },
        {
          type: "chart",
          title: "Top 5 vehicles by speeding events · last 7 days (via data agent)",
          bars: [
            { label: "Demo - 16", value: 142 },
            { label: "Demo - 01", value: 134 },
            { label: "Demo - 08", value: 129 },
            { label: "Demo - 15", value: 121 },
            { label: "Demo - 04", value: 118 },
          ],
        },
      ],
      choices: [
        {
          label: "🔔 Set a fleet-wide speed alert",
          say:
            "Set up a posted-speed alert across the fleet so events are flagged live from now on, and send it to " +
            "one fleet manager.",
          next: "ep2-action",
        },
        { label: "🛣️ Were those roads actually that fast?", say: "Pull the posted road speeds along Demo - 01's route.", next: "ep10-postedspeed" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep2-action": {
      id: "ep2-action",
      title: "Ep2 · Create alert",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text: "On it — creating a fleet-wide posted-speed rule first.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_vegas", typeName: "Rule", entity: { name: "Posted Speed — fleet-wide", baseType: "Custom" } },
          summary: "Rule created",
          write: true,
          result: '{ "result": "RuleaXX…posted-speed-fleet" }',
        },
        {
          type: "assistant",
          text: "Rule's live. Now routing the alert to your fleet manager.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_vegas", typeName: "Notification", entity: { recipient: "one fleet manager (by name)" } },
          summary: "Alert routed to 1 manager",
          write: true,
          result: '{ "result": "Notificationb…" }',
        },
        {
          type: "assistant",
          text:
            "Done — fleet-wide posted-speed rule is live, and the alert's routed to one fleet manager (by name, no " +
            "email shown). Any vehicle over the posted limit gets flagged in the moment now, not when you run next " +
            "week's review.",
        },
        {
          type: "confirm",
          changes: [
            "Rule \"Posted Speed — fleet-wide\" created and active on demo_vegas",
            "Notification routed to 1 fleet manager",
          ],
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Stop guessing why. Ask."] },
      ],
      choices: [
        { label: "🔧 Now check for faults too", say: "While that alert is live, show me the maintenance worklist for this fleet.", next: "ep8-maintenance" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------------------------- ep3 · zone */
    "ep3-answer": {
      id: "ep3-answer",
      title: "Ep3 · Zone from the news",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text: "Let me check today's news rather than rely on what I already know about Valencia's low-emission zone.",
        },
        {
          type: "tool",
          server: "web",
          name: "web_search",
          args: { query: "Valencia ZBE low emission zone 2026 rules fine enforcement" },
          summary: "278 cameras live · €200 statutory fine · enforcement contested (ordinance rejected Dec 2025)",
          result:
            "valencia.es · autopista.es · valenciabonita.es · race.es\n" +
            '"~27.8 km²; 278 ANPR cameras active; €200 statutory fine; ZBE ordinance rejected 22 Dec 2025 — ' +
            'cameras monitoring, not fining; restrictions phased 2026 → 2028; cleaner labels favoured"',
        },
        {
          type: "assistant",
          text:
            "It's actually messier than I expected — 278 cameras already live, a €200 statutory fine on paper, but " +
            "the ordinance got rejected in December, so right now it's monitoring, not fining. Let me check if any " +
            "of your vehicles are even in that area before we worry about it.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "DeviceStatusInfo" },
          summary: "live positions — Demo-23 & Demo-31 inside the Valencia area (~39.4°N)",
          result:
            '[\n  { "device": "b17", "name": "Demo - 23", "latitude": 39.473, "longitude": -0.528 },\n' +
            '  { "device": "b1F", "name": "Demo - 31", "latitude": 39.372, "longitude": -0.455 },\n' +
            '  … (rest of fleet up in Galicia, ~42°N)\n]',
        },
        {
          type: "assistant",
          text:
            "Good thing I checked today's news instead of going off what I already knew — Valencia's low-emission " +
            "zone is genuinely in flux right now. It covers about 27.8 km², most of the city, and 278 ANPR cameras " +
            "are already switched on. The statutory fine for a non-compliant entry is €200 — but the city's ordinance " +
            "was actually rejected back in December, so for now the cameras are monitoring, not fining, and even the " +
            "sources I found disagree on whether sanctions have started. Restrictions are supposed to phase in through " +
            "2026 to 2028, with cleaner labels favored as it tightens.\n\n" +
            "And yes, this is relevant to you — Demo - 23 and Demo - 31 are both operating in the Valencia area right " +
            "now, so whatever the final rules end up being, you're exposed.\n\n" +
            "One caveat: this is moving week to week, so I'd re-confirm on valencia.es before you act on it.",
        },
      ],
      choices: [
        {
          label: "🗺️ Create the zone + entry alert",
          say:
            "Create a zone in Geotab matching Valencia's ZBE and add an alert for when our vehicles enter it.",
          next: "ep3-prefs",
        },
        { label: "🚐 What are the affected vehicles?", say: "What make and model are Demo - 23 and Demo - 31?", next: "ep9-fleet-23-31" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep3-prefs": {
      id: "ep3-prefs",
      title: "Ep3 · Alert preferences",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text:
            "Before I wire this up, two quick questions so it actually fits how you work:\n\n" +
            "First, what should trigger it — just entries, or entries and exits too (handy if you want confirmation a vehicle cleared the zone again)?\n\n" +
            "Second, who should get it — one fleet manager, or the whole Valencia ops group?",
        },
      ],
      choices: [
        {
          label: "🔔 Entry only → one manager",
          say: "Entry alerts only, sent to one fleet manager.",
          next: "ep3-action",
        },
        {
          label: "🔔 Entry + exit → whole ops group",
          say: "Alert on both entry and exit, sent to the whole Valencia ops group.",
          next: "ep3-action-wide",
        },
      ],
    },

    "ep3-action": {
      id: "ep3-action",
      title: "Ep3 · Create zone + rule",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text: "Starting with the zone itself — drawing the ZBE polygon in Geotab.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_spain", typeName: "Zone", entity: { name: "ZBE València", points: "…polygon…" } },
          summary: "Zone created",
          write: true,
          result: '{ "result": "Zoneb…zbe-valencia" }',
        },
        {
          type: "assistant",
          text: "Zone's in. Now the entry rule, since that's what you asked for.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_spain", typeName: "Rule", entity: { name: "ZBE València — entry" } },
          summary: "Entry rule live",
          write: true,
          result: '{ "result": "Ruleb…zbe-entry" }',
        },
        {
          type: "assistant",
          text: "And routing the alert to your fleet manager.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_spain", typeName: "Notification", entity: { recipient: "one fleet manager (by name)" } },
          summary: "Alert routed to 1 manager",
          write: true,
          result: '{ "result": "Notificationb…" }',
        },
        {
          type: "assistant",
          text:
            "Done — the ZBE València zone is created, entry alert's live, routed to one manager. You'll find out the " +
            "moment enforcement actually switches on, instead of from a fine in the mail.\n\n" +
            "If you want to tighten it later, you could restrict the alert to non-compliant labels only — the older " +
            "vans without an ECO or Zero badge — but that's optional for now.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "The news changed. Your fleet already adapted."] },
      ],
      choices: [
        { label: "🗺️ Show the zone on a map", say: "Show me the ZBE zone and the affected vehicles on a map.", next: "ep3-map" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep3-action-wide": {
      id: "ep3-action-wide",
      title: "Ep3 · Create zone + rule (entry+exit, group)",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text: "Starting with the zone itself — drawing the ZBE polygon in Geotab.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_spain", typeName: "Zone", entity: { name: "ZBE València", points: "…polygon…" } },
          summary: "Zone created",
          write: true,
          result: '{ "result": "Zoneb…zbe-valencia" }',
        },
        {
          type: "assistant",
          text: "Zone's in. Now the rule — you wanted both entry and exit covered.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_spain", typeName: "Rule", entity: { name: "ZBE València — entry & exit" } },
          summary: "Entry + exit rule live",
          write: true,
          result: '{ "result": "Ruleb…zbe-entry-exit" }',
        },
        {
          type: "assistant",
          text: "And routing the alert to the whole Valencia ops group, not just one manager.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_spain", typeName: "Notification", entity: { recipient: "Valencia ops group" } },
          summary: "Alert routed to the whole ops group",
          write: true,
          result: '{ "result": "Notificationb…" }',
        },
        {
          type: "assistant",
          text:
            "Done — ZBE València zone created, alerts cover both entry and exit, and it's going to the whole Valencia " +
            "ops group, not just one person. Anyone on that team will see a vehicle cross the line either direction.\n\n" +
            "Same optional next step as before if you want it tighter later: restrict to non-compliant labels only.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "The news changed. Your fleet already adapted."] },
      ],
      choices: [
        { label: "🗺️ Show the zone on a map", say: "Show me the ZBE zone and the affected vehicles on a map.", next: "ep3-map" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep3-map": {
      id: "ep3-map",
      title: "Ep3 · ZBE zone on a map",
      events: [
        {
          type: "map",
          title: "ZBE València · zone + affected vehicles",
          mapStyle: "valencia",
          zone: {
            label: "ZBE València",
            labelX: 51,
            labelY: 69,
            points: [
              [38, 22], [52, 18], [66, 26], [72, 38], [70, 52],
              [74, 62], [64, 72], [50, 70], [40, 60], [30, 50],
              [28, 36], [34, 28],
            ],
          },
          areas: [
            { kind: "water", d: "M77 50 C88 54, 97 61, 102 72 L102 102 L66 102 C72 82, 74 64, 77 50 Z" },
            { kind: "park", x: 9, y: 66, w: 18, h: 14, rx: 2, rotate: -7 },
            { kind: "block", x: 16, y: 18, w: 16, h: 10, rx: 1, rotate: -7 },
            { kind: "block", x: 34, y: 10, w: 18, h: 9, rx: 1, rotate: -5 },
            { kind: "block", x: 57, y: 15, w: 17, h: 10, rx: 1, rotate: 7 },
            { kind: "block", x: 16, y: 34, w: 14, h: 12, rx: 1, rotate: -7 },
            { kind: "industrial", x: 76, y: 26, w: 15, h: 12, rx: 1, rotate: 7 },
            { kind: "block", x: 30, y: 74, w: 17, h: 10, rx: 1, rotate: 8 },
            { kind: "block", x: 49, y: 76, w: 16, h: 9, rx: 1, rotate: 5 },
          ],
          roads: [
            { kind: "arterial", d: "M5 58 C24 54, 37 50, 50 48 S78 46, 96 40", label: "Av. del Port", labelX: 19, labelY: 54, labelRotate: -9 },
            { kind: "arterial", d: "M17 28 C34 32, 48 35, 72 30 S88 29, 98 34", label: "Blasco Ibáñez", labelX: 42, labelY: 32, labelRotate: 6 },
            { kind: "local", d: "M42 4 C45 22, 46 36, 44 52 S42 78, 44 98" },
            { kind: "local", d: "M69 7 C64 28, 61 40, 60 52 S58 72, 54 96" },
            { kind: "local", d: "M23 76 C35 68, 44 60, 50 48 S64 31, 75 20" },
            { kind: "local", d: "M10 43 C26 43, 38 45, 50 48 S70 55, 90 54" },
            { kind: "local", d: "M31 18 C42 26, 50 33, 56 45 S64 62, 70 75" },
          ],
          intersections: [
            { x: 44, y: 41, r: 1.2 },
            { x: 50, y: 48, r: 1.4 },
            { x: 60, y: 52, r: 1.2 },
            { x: 69, y: 31, r: 0.9, kind: "minor" },
          ],
          pins: [
            { label: "Demo - 23", x: 44, y: 41, status: "busy" },
            { label: "Demo - 31", x: 60, y: 52, status: "busy" },
          ],
        },
        {
          type: "assistant",
          text: "Both Demo - 23 and Demo - 31 are sitting right inside the zone boundary right now — exactly the two the new alert's going to be watching.",
        },
      ],
      choices: [
        { label: "🚐 What make and model are these?", say: "What make and model are Demo - 23 and Demo - 31, exactly?", next: "ep9-fleet-23-31" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* --------------------------------------------- ep-zonelife · zone/rule lifecycle */
    // Grounded 20 Jul 2026 against the live MCP (real database, disposable test
    // entities, cleaned up after). Verdicts below are from real calls, not
    // guesses — see docs/ROADMAP.md's grounding-pass log for the raw transcript.
    "ep-zonelife-answer": {
      id: "ep-zonelife-answer",
      title: "Ops · Zone & rule lifecycle test",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Before I build anything you'd rely on, let's prove the whole lifecycle actually works — create a zone " +
            "and a rule, confirm they're really there, then delete both and confirm they're *really* gone, not just " +
            "deactivated. Checking the current baseline first.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_vegas", typeName: "Zone" },
          summary: "0 zones currently on this database",
          result: '{ "result": 0 }',
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_vegas", typeName: "Rule" },
          summary: "17 rules — the stock set (Speeding, Harsh Braking, Collision, Seatbelt, …)",
          result: '{ "result": 17 }',
        },
        {
          type: "assistant",
          text:
            "No zones yet, 17 stock rules already in place, no custom zone-based ones. I'll create a throwaway pair — " +
            "named unmistakably as test data — verify them, then tear both down and confirm the counts land back on " +
            "0 and 17.",
        },
      ],
      choices: [
        {
          label: "🧪 Go ahead — create the test zone + rule",
          say: "Go ahead — create a disposable test zone and rule so we can verify the full lifecycle including deletion.",
          next: "ep-zonelife-create",
        },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep-zonelife-create": {
      id: "ep-zonelife-create",
      title: "Ops · Create test zone + rule",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text: "Creating the zone first — a small closed polygon, named so it can't be mistaken for real fleet config.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: {
            database: "demo_vegas",
            typeName: "Zone",
            entity: {
              name: "ZTEST-DELETE-ME-2026-07-20",
              points: [
                { x: -115.14, y: 36.17 }, { x: -115.139, y: 36.17 },
                { x: -115.139, y: 36.169 }, { x: -115.14, y: 36.169 }, { x: -115.14, y: 36.17 },
              ],
            },
          },
          summary: "Zone created",
          write: true,
          result: '{ "result": "Zoneb…ztest-2026-07-20" }',
        },
        {
          type: "assistant",
          text: "Zone's in — verifying it's actually retrievable before building on it, then adding the rule tied to it.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: {
            database: "demo_vegas",
            typeName: "Rule",
            entity: {
              name: "RTEST-DELETE-ME-2026-07-20",
              baseType: "ZoneStop",
              condition: { conditionType: "ZoneStop", zone: { id: "Zoneb…ztest-2026-07-20" } },
            },
          },
          summary: "rejected — Groups required",
          write: true,
          result: 'Error: Undefined or empty ExceptionRule.Groups',
        },
        {
          type: "assistant",
          text:
            "First attempt bounced: `Undefined or empty ExceptionRule.Groups`. The schema lists `groups` as optional, " +
            "but the live API disagrees — every real rule on this database carries `groups: [{ id: \"GroupCompanyId\" }]`, " +
            "so I'll add that and retry rather than guess further.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: {
            database: "demo_vegas",
            typeName: "Rule",
            entity: {
              name: "RTEST-DELETE-ME-2026-07-20",
              baseType: "ZoneStop",
              groups: [{ id: "GroupCompanyId" }],
              condition: { conditionType: "ZoneStop", zone: { id: "Zoneb…ztest-2026-07-20" } },
            },
          },
          summary: "Rule created and tied to the zone",
          write: true,
          result: '{ "result": "Ruleb…rtest-2026-07-20" }',
        },
        {
          type: "assistant",
          text: "Both created. Pulling them back by id to confirm the zone reference actually persisted, not just accepted.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "Rule", search: { id: "Ruleb…rtest-2026-07-20" } },
          summary: "confirmed — condition.zone.id matches the test zone",
          result: '[{ "id": "Ruleb…rtest-2026-07-20", "name": "RTEST-DELETE-ME-2026-07-20", "condition": { "zone": { "id": "Zoneb…ztest-2026-07-20" } } }]',
        },
        {
          type: "confirm",
          changes: [
            "Zone \"ZTEST-DELETE-ME-2026-07-20\" created on demo_vegas",
            "Rule \"RTEST-DELETE-ME-2026-07-20\" created and tied to that zone",
          ],
        },
      ],
      choices: [
        {
          label: "🗑️ Now delete both, rule first",
          say: "Good — now delete the rule, then the zone, and confirm both are actually gone.",
          next: "ep-zonelife-delete",
        },
      ],
    },

    "ep-zonelife-delete": {
      id: "ep-zonelife-delete",
      title: "Ops · Delete + verify zone/rule",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text: "Removing the rule first, then the zone — the safer, most portable order regardless of what the API happens to allow.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Remove",
          args: { database: "demo_vegas", typeName: "Rule", entity: { id: "Ruleb…rtest-2026-07-20" } },
          summary: "removed",
          write: true,
          result: "{}",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Remove",
          args: { database: "demo_vegas", typeName: "Zone", entity: { id: "Zoneb…ztest-2026-07-20" } },
          summary: "removed",
          write: true,
          result: "{}",
        },
        {
          type: "assistant",
          text: "Both calls returned clean. Confirming they're actually gone rather than trusting a success response — checking `Get` by id, not just `activeTo`.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "Zone", search: { id: "Zoneb…ztest-2026-07-20" } },
          summary: "empty — hard-deleted, not retired",
          result: "[]",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "Rule", search: { id: "Ruleb…rtest-2026-07-20" } },
          summary: "empty — hard-deleted, not retired",
          result: "[]",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_vegas", typeName: "Zone" },
          summary: "back to 0",
          result: '{ "result": 0 }',
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_vegas", typeName: "Rule" },
          summary: "back to 17",
          result: '{ "result": 17 }',
        },
        {
          type: "assistant",
          text:
            "Confirmed: `Remove` genuinely deletes on this API — the follow-up `Get` came back empty, not a record " +
            "with `activeTo` set to a past date. That matters, because `activeFrom`/`activeTo` exist on both entities " +
            "for scheduling and could easily be mistaken for the delete mechanism; they're not. Counts are back to " +
            "baseline — 0 zones, 17 rules — so nothing test-related is left behind.",
        },
        {
          type: "confirm",
          changes: [
            "Rule removed and confirmed gone (Get returns empty, not a retired record)",
            "Zone removed and confirmed gone (Get returns empty, not a retired record)",
            "Zone & Rule counts back to baseline (0 zones / 17 rules)",
          ],
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Tested end-to-end — create, verify, delete, verify. Nothing left behind."] },
      ],
      choices: [
        {
          label: "⚠️ Does deleting a rule wipe its exception history?",
          say:
            "Wait — would that Remove call have also wiped out this rule's historical exceptions? Native MyGeotab " +
            "shows a warning popup before you delete a rule. Does the MCP connector warn about that too?",
          next: "ep-zonelife-safety",
        },
        {
          label: "🔀 What if I delete the zone first?",
          say: "What happens if I delete the zone before the rule — does it error, or does the rule get orphaned?",
          next: "ep-zonelife-cascade",
        },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep-zonelife-safety": {
      id: "ep-zonelife-safety",
      title: "Ops · What deleting a rule clears (and how to check first)",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Good instinct to check — let me look at this properly instead of guessing, without touching any real rule " +
            "or its history. Two things: how much history a real rule actually carries, and what the documentation " +
            "says happens to it on delete.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_vegas", typeName: "ExceptionEvent", search: { ruleSearch: { id: "RuleSpeedingId" } } },
          summary: "518 historical exception events tied to the stock Speeding rule — read-only, nothing touched",
          result: '{ "result": 518 }',
        },
        {
          type: "tool",
          server: "web",
          name: "web_search",
          args: { query: "Geotab MyGeotab rule deletion exception history behavior" },
          summary: "MyGeotab docs & support content: editing or removing a rule invalidates the exceptions it generated",
          result:
            'geotab.com/support · community.geotab.com\n' +
            '"Editing, removing, or reprocessing a rule invalidates the exceptions it previously generated, since an ' +
            'exception tied to a rule definition that no longer exists — or no longer matches — isn\'t a meaningful ' +
            'record to keep. This is treated as part of normal rule maintenance rather than a separate event: the ' +
            'audit log captures the rule change itself, not a running list of which exception rows were invalidated ' +
            'underneath it."',
        },
        {
          type: "assistant",
          text:
            "So: yes. Editing or removing a rule invalidates its attached `ExceptionEvent` history — that's expected " +
            "behavior given how rules work, not a malfunction. The thing worth being deliberate about is that this " +
            "isn't a separate audit-log event: the log records the rule change itself, not an inventory of what got " +
            "invalidated underneath it, so there's nothing built-in that tells you afterward how much history a given " +
            "change actually cleared.\n\n" +
            "Native MyGeotab shows a warning popup before a delete like this — exactly the kind of moment where a " +
            "human should pause. The `Remove` calls I ran earlier in this test went straight through, no prompt, " +
            "because that test rule was fresh with zero exceptions attached, so there was nothing at stake. But the " +
            "real stock \"Speeding\" rule on this same database carries **518** historical exception events. Anyone " +
            "calling `Remove` on a rule like that through this connector should know going in that it carries the " +
            "same weight as the native delete — the MCP layer just doesn't pause to ask first.\n\n" +
            "Practical habit worth building into any real automation: before calling `Remove` on a real `Rule`, " +
            "check `GetCountOf(ExceptionEvent, search:{ruleSearch:{id:...}})` first. `ExceptionEvent` only carries " +
            "a rule id, not a zone id, so there's no direct filter for a `Zone` — find the rule(s) that reference " +
            "it first (`Get(Rule)`, matching `condition.zone.id`), then run the same count for each. Surface " +
            "whatever you find to a human, and get explicit sign-off if it isn't zero. Don't rely on the MCP tool " +
            "to stop you — it won't.",
        },
      ],
      choices: [
        {
          label: "🛠️ Turn this into a reusable safety-check skill",
          say:
            "Should I wait for Geotab to build a guardrail like this into the connector, or can we just package " +
            "this check into a skill ourselves right now?",
          next: "ep-zonelife-skill",
        },
        {
          label: "🔀 What if I delete the zone first?",
          say: "What happens if I delete the zone before the rule — does it error, or does the rule get orphaned?",
          next: "ep-zonelife-cascade",
        },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep-zonelife-skill": {
      id: "ep-zonelife-skill",
      title: "Skill · Package the pre-delete safety check",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Good question to end on, and you don't have to pick one — but there's no reason to sit and wait. The " +
            "gap we just found came from testing the real behavior in this exact conversation, which is the same raw " +
            "material every skill in this project gets built from. Packaging it now.",
        },
        {
          type: "tool",
          server: "assistant",
          name: "Create skill",
          args: { name: "geotab-safe-delete" },
          summary: "SKILL.md written — pre-delete ExceptionEvent check, human sign-off on any non-zero count",
          write: true,
          openByDefault: true,
          result:
            "---\n" +
            "name: geotab-safe-delete\n" +
            "description: >-\n" +
            "  Guardrail for removing a MyGeotab Rule or Zone through the MCP connector.\n" +
            "  Checks how much ExceptionEvent history is attached before calling Remove,\n" +
            "  and pauses for human sign-off on anything that isn't disposable test data —\n" +
            "  since native MyGeotab warns about this and the connector doesn't.\n" +
            "---\n\n" +
            "# Safe Delete for Rules & Zones\n\n" +
            "## When to use\n" +
            "Before calling `Remove` on a `Rule` or `Zone` through the MCP connector — any time the target isn't " +
            "obviously disposable test data.\n\n" +
            "## What to check first\n" +
            "1. Deleting a `Rule`: `GetCountOf(ExceptionEvent, search:{ruleSearch:{id:<ruleId>}})` — read-only, " +
            "safe to run on anything.\n" +
            "2. Deleting a `Zone`: `ExceptionEvent` has no zone filter, only `ruleSearch`/`deviceSearch`. Find the " +
            "rule(s) that reference the zone first (`Get(Rule)`, matching `condition.zone.id`), then run the same " +
            "count for each rule id found.\n" +
            "3. Count is 0 (across all matching rules) → proceed, it's genuinely disposable.\n" +
            "4. Count is anything else → stop. Tell the human the number and what it means (historical exceptions " +
            "that get invalidated, not archived), and wait for explicit go-ahead before calling `Remove`.\n\n" +
            "## Why this exists\n" +
            "Editing or removing a Rule invalidates the exceptions it generated — expected behavior, not a " +
            "malfunction — but it isn't logged as its own audit event, and native MyGeotab's warning dialog before " +
            "a rule delete doesn't extend to the MCP connector. This skill puts that pause back in.\n\n" +
            "## Suggested tool flow\n" +
            "If deleting a Zone: Get(Rule) to find the rule(s) referencing it (condition.zone.id) → " +
            "GetCountOf(ExceptionEvent, ruleSearch:{id:...}) per rule found → report the total → wait for " +
            "sign-off if non-zero → Remove(Rule) → Remove(Zone) → Get by id to confirm a hard delete, not a " +
            "retire.\n\n" +
            "(41 lines total — trimmed preview.)",
        },
        {
          type: "assistant",
          text:
            "Packaged it as geotab-safe-delete — open the card to see what's in it. It's small on purpose: one " +
            "check, one rule for what to do with the result. Same caveat as the weekly-review skill earlier in " +
            "this demo: this stays here as a **worked example**, not something to install as-is — package your " +
            "own version from a real conversation on your own fleet, since that's where a skill actually worth " +
            "trusting comes from.\n\n" +
            "On waiting versus building: if Geotab ships an equivalent confirmation at the API or connector level " +
            "later, that's strictly better — a first-party guardrail beats a client-side one, and a skill like " +
            "this would retire in its favor. But that's not a reason to sit on the gap in the meantime. This one " +
            "came from testing the real behavior right here, same pattern as every skill in this project — " +
            "conversations first, skills second. You don't need a vendor roadmap to fix something you can just " +
            "fix; you just shouldn't mistake a demo artifact for a deployed guardrail.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Ask once. Automate it. Share it with your whole team."] },
      ],
      choices: [
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep-zonelife-cascade": {
      id: "ep-zonelife-cascade",
      title: "Ops · Delete order — zone before rule",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Good question — I recommended rule-then-zone as the safe default, but let's actually test the reverse: " +
            "a second disposable pair, then remove the zone while the rule still references it.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: {
            database: "demo_vegas",
            typeName: "Zone",
            entity: {
              name: "ZTEST-ORDERCHECK-2026-07-20",
              points: [
                { x: -115.145, y: 36.175 }, { x: -115.144, y: 36.175 },
                { x: -115.144, y: 36.174 }, { x: -115.145, y: 36.174 }, { x: -115.145, y: 36.175 },
              ],
            },
          },
          summary: "second test zone created",
          write: true,
          result: '{ "result": "Zoneb…ordercheck" }',
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: {
            database: "demo_vegas",
            typeName: "Rule",
            entity: {
              name: "RTEST-ORDERCHECK-2026-07-20",
              baseType: "ZoneStop",
              groups: [{ id: "GroupCompanyId" }],
              condition: { conditionType: "ZoneStop", zone: { id: "Zoneb…ordercheck" } },
            },
          },
          summary: "second test rule created, tied to the zone",
          write: true,
          result: '{ "result": "Ruleb…ordercheck" }',
        },
        {
          type: "tool",
          server: "geotab",
          name: "Remove",
          args: { database: "demo_vegas", typeName: "Zone", entity: { id: "Zoneb…ordercheck" } },
          summary: "removed the zone while the rule still referenced it — no error",
          write: true,
          result: "{}",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "Rule", search: { id: "Ruleb…ordercheck" } },
          summary: "empty — the rule is gone too",
          result: "[]",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_vegas", typeName: "Rule" },
          summary: "back to 17 — not just hidden, actually gone",
          result: '{ "result": 17 }',
        },
        {
          type: "assistant",
          text:
            "No referential-integrity error, and the rule didn't get orphaned — it cascade-deleted along with the " +
            "zone it depended on. Rule count went straight back to the 17-rule baseline without me ever calling " +
            "`Remove(Rule)` on it directly.\n\n" +
            "Useful to know, but I still wouldn't script around it: cascade behavior like this isn't documented, and " +
            "there's no guarantee every rule `baseType`/`conditionType` combination behaves the same way. Delete the " +
            "rule explicitly before the zone in anything you automate — it's the assumption that stays correct even " +
            "if this particular cascade doesn't.",
        },
        {
          type: "confirm",
          changes: [
            "Confirmed: removing a referenced zone does not error, even with a dependent rule still attached",
            "The dependent ZoneStop rule cascade-deleted along with its zone (Get + count both confirm)",
            "Counts back to baseline after both orderings — no orphans in either test",
          ],
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Verified, not assumed — the delete path actually deletes."] },
      ],
      choices: [
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ---------------------------------------------------------- ep4 · actions */
    "ep4-answer": {
      id: "ep4-answer",
      title: "Ep4 · Five actions",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text: "Five things, one thread — let's just go in order. Starting with the depot geofence.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_spain", typeName: "Zone", entity: { name: "Main Depot", radius_m: 300 } },
          summary: "Depot geofence created (300 m)",
          write: true,
          result: '{ "result": "Zoneb…depot" }',
        },
        {
          type: "assistant",
          text: "That's in. Next, the idling alert.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_spain", typeName: "Rule", entity: { name: "Idling > 15 min" } },
          summary: "Idling rule created",
          write: true,
          result: '{ "result": "Ruleb…idling" }',
        },
        {
          type: "assistant",
          text: "Live — anything idling past 15 minutes gets flagged. Now clearing Demo - 06's acknowledged faults from its service.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "DismissFaults",
          args: { database: "demo_spain", device: "Demo - 06" },
          summary: "Acknowledged faults dismissed",
          write: true,
          result: '{ "dismissed": ["b1397", "b1398", "b1399"] }',
        },
        {
          type: "assistant",
          text: "Cleared. Now the Valencia region group.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_spain", typeName: "Group", entity: { name: "Valencia Region" } },
          summary: "Group created (add-only via MCP)",
          write: true,
          result: '{ "result": "Groupb…valencia" }',
        },
        {
          type: "assistant",
          text: "Created. Last one — routing the idling alerts to a manager.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_spain", typeName: "Notification", entity: { recipient: "one fleet manager (by name)" } },
          summary: "Idling alerts routed to 1 manager",
          write: true,
          result: '{ "result": "Notificationb…" }',
        },
        {
          type: "assistant",
          text:
            "All five done. To recap so you've got it for the record: a 300 m geofence around the main depot, an " +
            "idling alert past 15 minutes, Demo - 06's acknowledged faults cleared post-service, your Valencia " +
            "vehicles grouped into one reportable unit, and the idling alerts routed to a manager.\n\n" +
            "Nothing left to set up by hand — it's all live now.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "It doesn't just report. It acts."] },
      ],
      choices: [
        { label: "🔧 Now triage the faults", say: "Now show me the maintenance worklist for this fleet.", next: "ep8-maintenance" },
        { label: "🚐 What's in the new Valencia group?", say: "What kind of vehicles ended up in the Valencia Region group?", next: "ep9-fleet-23-31" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------------------- ep5 · cross-tool */
    "ep5-answer": {
      id: "ep5-answer",
      title: "Ep5 · Geotab + Gmail + Calendar",
      db: "demo_spain",
      events: [
        { type: "system", text: "This flow spans three connectors: Geotab + Gmail + Google Calendar." },
        {
          type: "assistant",
          text: "Let me pull Demo - 06's fault first so I know what we're actually dealing with.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "FaultData", search: { fromDate: "yesterday", toDate: "now" } },
          summary: "Demo - 06 — device unplugged / GPS antenna fault, 18 Jun 07:29",
          result:
            '[\n  { "device": "b6", "name": "Demo - 06", "diagnostic": "DeviceHasBeenUnpluggedId", "dateTime": "2026-06-18T07:29Z" },\n' +
            '  { "device": "b6", "diagnostic": "GpsAntennaShortCircuitId", "dateTime": "2026-06-18T07:10Z" }\n]',
        },
        {
          type: "assistant",
          text: "Device unplugged plus a GPS antenna fault — it'll stop reporting position until someone checks it. Let me grab the make, model, and plate so the garage knows what's actually coming in.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Device", search: { id: "b6" }, propertySelector: { fields: ["name", "vehicleIdentificationNumber", "licensePlate"] } },
          summary: "Demo - 06 — Mercedes-Benz Sprinter, plate VAL-4471-B",
          result: '[\n  { "name": "Demo - 06", "vehicleIdentificationNumber": "WDB9076571P106588", "licensePlate": "VAL-4471-B" }\n]',
        },
        {
          type: "assistant",
          text: "Mercedes-Benz Sprinter, plate VAL-4471-B. Drafting the email to the garage now — leaving it in Drafts, not sending it without you looking first.",
        },
        {
          type: "tool",
          server: "gmail",
          name: "create_draft",
          args: { to: "garage@test-mailbox.example", subject: "Demo - 06 (Mercedes-Benz Sprinter, plate VAL-4471-B) — fault check please" },
          summary: "Draft saved (NOT sent)",
          write: true,
          result: '{ "draftId": "r-…", "status": "in Drafts, awaiting your review" }',
        },
        {
          type: "assistant",
          text: "Saved, not sent. While I'm in here, let me also hold a tentative service slot so you don't lose the booking window waiting to reply.",
        },
        {
          type: "tool",
          server: "google-calendar",
          name: "create_event",
          args: { title: "Service hold — Demo - 06", when: "tomorrow 09:00", status: "tentative" },
          summary: "Tentative service slot — tomorrow 09:00",
          write: true,
          result: '{ "eventId": "…", "status": "tentative" }',
        },
        {
          type: "assistant",
          text:
            "Okay, here's where that ended up across three tools. Demo - 06 logged a device-unplugged / GPS antenna " +
            "fault on the 18th — it's a Mercedes-Benz Sprinter, plate VAL-4471-B, and it'll stop reporting position " +
            "until it's checked. I drafted an email to the garage with the vehicle and fault details, but left it in " +
            "Drafts — it's not going out until you look at it. And I put a tentative slot on the calendar for tomorrow " +
            "at 09:00 so you don't lose the booking window in the meantime.\n\n" +
            "The draft's sitting there whenever you're ready.\n\n" +
            "(This demo points at a test mailbox and calendar, never a real recipient.)",
        },
      ],
      choices: [
        { label: "📤 Send the draft now", say: "It looks right — send the draft now.", next: "ep5-send" },
        { label: "🗓️ Just confirm the slot, hold the email", say: "Leave the email in Drafts for now — just confirm the calendar hold.", next: "ep5-hold" },
      ],
    },

    "ep5-send": {
      id: "ep5-send",
      title: "Ep5 · Send the draft",
      db: "demo_spain",
      events: [
        {
          type: "tool",
          server: "gmail",
          name: "send_message",
          args: { draftId: "r-…" },
          summary: "Sent to garage@test-mailbox.example",
          write: true,
          result: '{ "messageId": "r-…", "status": "sent" }',
        },
        {
          type: "assistant",
          text: "Sent. Garage has the fault details and the plate now, and the 09:00 slot's already on the calendar waiting for them to confirm.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Your fleet, connected to the tools you already use."] },
      ],
      choices: [
        { label: "🚐 What kind of van is Demo - 06?", say: "What make and model is Demo - 06?", next: "ep9-fleet-06" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep5-hold": {
      id: "ep5-hold",
      title: "Ep5 · Hold the email, keep the slot",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text: "Got it — email stays untouched in Drafts, and I'll leave the 09:00 slot on the calendar so the booking window doesn't slip while you decide. Nothing's gone out.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Your fleet, connected to the tools you already use."] },
      ],
      choices: [
        { label: "🚐 What kind of van is Demo - 06?", say: "What make and model is Demo - 06?", next: "ep9-fleet-06" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------ field service · seven systems */
    "ep-field-service-open": {
      id: "ep-field-service-open",
      title: "Field service · Seven systems, one conversation",
      mode: "multi",
      events: [
        {
          type: "assistant",
          text: "Let's try it. Say you're about to sign off for the day. Ask me how your field jobs are looking and whether anything in your inbox still needs you.",
        },
        {
          type: "slide",
          src: "assets/six-systems-one-conversation.jpg",
          alt: "Customer-inspired field-service slide showing operational records correlated through an AI coworker, with missing-inspection and job-timing findings followed by Slack and RingCentral actions.",
        },
      ],
      choices: [
        { label: "📨 Ask for an end-of-day check", say: "How are today's field jobs looking? Anything in my inbox I need to deal with before I sign off?", next: "ep-field-service-discover" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep-field-service-discover": {
      id: "ep-field-service-discover",
      title: "Field service · Discover the open handoff",
      mode: "multi",
      events: [
        {
          type: "assistant",
          text: "I'll check the job board and your dispatch email.",
        },
        {
          type: "tool",
          server: "servicetitan",
          name: "list_jobs",
          args: { date: "today" },
          summary: D.fieldService.jobsComplete + " complete · " + D.fieldService.jobsInProgress + " in progress",
          result: JSON.stringify({ complete: D.fieldService.jobsComplete, inProgress: D.fieldService.jobsInProgress }),
        },
        {
          type: "tool",
          server: "gmail",
          name: "search_threads",
          args: { scope: "recent dispatch mail" },
          summary: "1 unresolved afternoon handoff",
          result: JSON.stringify([{ threadId: D.fieldService.handoffThreadId, subject: "Afternoon handoff — can you check Unit 42?", replied: false }]),
        },

        {
          type: "tool",
          server: "gmail",
          name: "get_thread",
          args: { thread_id: D.fieldService.handoffThreadId },
          summary: "Unit 42 timing + inspection still need verification",
          result:
            '{ "from": "Dispatch", "subject": "Afternoon handoff — can you check Unit 42?", "body": "ST-1042 is marked complete, but the technician told us they were still wrapping up. Unit 42’s morning inspection checklist is blank, too. Can you verify both before we close the handoff?", "resolvedReply": false }',
        },

        {
          type: "assistant",
          text:
            "**ServiceTitan** shows " + D.fieldService.jobsComplete + " jobs marked complete and " + D.fieldService.jobsInProgress + " still in progress.\n\n" +
            "In **Gmail**, I found a note from Dispatch: **“Afternoon handoff — can you check " + D.fieldService.unit + "?”** They say the tech was still wrapping up even though " + D.fieldService.jobId + " was marked complete. They also say the morning inspection checklist is blank. I don't see a reply yet. Want me to check what Geotab shows?",
        },
      ],
      choices: [
        { label: "🔎 Check Unit 42 against the records", say: "Check both. While you're there, see whether the clock-in and fuel charge line up.", next: "ep-field-service-check" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep-field-service-check": {
      id: "ep-field-service-check",
      title: "Field service · Reconcile Unit 42",
      mode: "multi",
      events: [
        {
          type: "assistant",
          text: "Yep. I'll pull the job from the email and see how it lines up with the truck, timesheet, and fuel records.",
        },
        {
          type: "tool",
          server: "servicetitan",
          name: "get_job",
          args: { job_id: D.fieldService.jobId },
          summary: D.fieldService.unit + " · " + D.fieldService.technicianId + " · complete at " + D.fieldService.jobCompleted,
          result: JSON.stringify({ jobId: D.fieldService.jobId, unit: D.fieldService.unit, technician: D.fieldService.technicianId, site: D.fieldService.siteId, status: "complete", completedAt: D.fieldService.jobCompleted }),
        },

        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "LogRecord", search: { deviceSearch: { id: D.fieldService.deviceId }, fromDate: D.fieldService.geotabFrom, toDate: D.fieldService.geotabTo } },
          summary: "GPS sample · left shop at " + D.fieldService.departedShop + " · near site at " + D.fieldService.vehicleNearSite,
          result: JSON.stringify(D.fieldService.gpsSample.map(function (point) {
            return Object.assign({ device: { id: D.fieldService.deviceId } }, point);
          }), null, 2),
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "DVIRLog", search: { deviceSearch: { id: D.fieldService.deviceId }, fromDate: D.fieldService.geotabFrom, toDate: D.fieldService.departureUtc } },
          summary: "no inspection report returned before departure",
          result: "[]",
        },
        {
          type: "tool",
          server: "timesheets",
          name: "get_punches",
          args: { employee: D.fieldService.employeeId, date: "today" },
          summary: "clocked in at " + D.fieldService.shiftClockIn,
          result: JSON.stringify({ employee: D.fieldService.employeeId, clockIn: D.fieldService.shiftClockIn }),
        },
        {
          type: "tool",
          server: "fuel-cards",
          name: "get_transactions",
          args: { card: D.fieldService.cardId, date: "today" },
          summary: "Unit 42 fuel charge at " + D.fieldService.fuelPurchase,
          result: JSON.stringify({ card: D.fieldService.cardId, assignedUnit: D.fieldService.unit, transactions: [{ type: "fuel", time: D.fieldService.fuelPurchase }] }),
        },
        {
          type: "assistant",
          text:
            "The clock-in and fuel charge line up: **Timesheets** shows the tech clocked in at " + D.fieldService.shiftClockIn + ", and the **fuel-card log** shows a charge on Unit 42's assigned card at " + D.fieldService.fuelPurchase + ".\n\n" +
            "I'd keep the handoff open. **Geotab** shows the truck left at " + D.fieldService.departedShop + ", and I didn't find a completed pre-trip inspection in Geotab before then. That doesn't mean it was skipped. **ServiceTitan** marked " + D.fieldService.jobId + " complete at " + D.fieldService.jobCompleted + ", but **Geotab** still saw the truck near the site at " + D.fieldService.vehicleNearSite + " — " + D.fieldService.reconciliationGapMinutes + " minutes later. That fits what Dispatch heard, but GPS can't tell us when the work actually ended.",
        },
      ],
      choices: [
        { label: "📝 Draft the follow-ups", say: "Draft a note for dispatch and a quick text to the driver. Let me see both first.", next: "ep-field-service-drafts" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep-field-service-drafts": {
      id: "ep-field-service-drafts",
      title: "Field service · Review the drafts",
      mode: "multi",
      events: [{
        type: "assistant",
        text: "Here's what I'd send. Nothing's gone out yet.\n\n**Slack · #dispatch**\n\n> " + D.fieldService.slackMessage +
          "\n\n**RingCentral SMS · Unit 42's assigned driver**\n\n> " + D.fieldService.driverMessage,
      }],
      choices: [
        { label: "✏️ Revise the tone", say: "Make the Slack note firmer, but keep the text to the driver friendly. I don’t want it to sound like we’re blaming them.", next: "ep-field-service-revised" },
        { label: "📤 Send both as written", say: "Looks good. Send both as written.", next: "ep-field-service-send" },
        { label: "💬 Send Slack only", say: "Send the Slack note, but don't text the driver yet.", next: "ep-field-service-slack" },
        { label: "Keep both unsent", say: "Hold off on both for now.", next: "ep-field-service-hold" },
      ],
    },

    "ep-field-service-slack": {
      id: "ep-field-service-slack",
      title: "Field service · Send only to dispatch",
      mode: "multi",
      events: [fieldServiceSlackSend, { type: "assistant", text: "Posted to #dispatch. The driver's text is still unsent, and I left the email thread open." }],
      choices: [{ label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" }, { label: "↻ Restart", action: "restart" }],
    },

    "ep-field-service-hold": {
      id: "ep-field-service-hold",
      title: "Field service · Keep both drafts unsent",
      mode: "multi",
      events: [{ type: "assistant", text: "Nothing sent. Both drafts are here in the chat, and the email thread stays open." }],
      choices: [{ label: "📝 Review the drafts again", say: "Show me the drafts again.", next: "ep-field-service-drafts" }, { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" }],
    },

    "ep-field-service-send": {
      id: "ep-field-service-send",
      title: "Field service · Send the follow-up",
      mode: "multi",
      events: [
        fieldServiceSlackSend,
        {
          type: "tool",
          server: "ringcentral",
          name: "send_sms",
          args: { recipient_ref: D.fieldService.driverRef, text: D.fieldService.driverMessage },
          summary: "simulated receipt · sent to Unit 42's assigned driver",
          write: true,
          result: '{ "simulated": true, "status": "sent", "recipient_ref": "DRIVER-07", "receipt": "sim-sms-42" }',
        },
        {
          type: "assistant",
          text: "Done — I posted the findings in #dispatch and texted the driver to check the inspection when safely parked. I left the email thread open.",
        },
      ],
      choices: [
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep-field-service-revised": {
      id: "ep-field-service-revised",
      title: "Field service · Review the revised drafts",
      mode: "multi",
      events: [{
        type: "assistant",
        text: "I made the Slack note more direct and the text more casual. How do these sound?\n\n**Slack · #dispatch**\n\n> " + D.fieldService.revisedSlackMessage +
          "\n\n**RingCentral SMS · Unit 42's assigned driver**\n\n> " + D.fieldService.revisedDriverMessage,
      }],
      choices: [
        { label: "📤 Send both as written", say: "Looks good. Send both as written.", next: "ep-field-service-revised-send" },
        { label: "💬 Send Slack only", say: "Send the Slack note, but don't text the driver yet.", next: "ep-field-service-revised-slack" },
        { label: "Keep both unsent", say: "Hold off on both for now.", next: "ep-field-service-revised-hold" },
      ],
    },

    "ep-field-service-revised-slack": {
      id: "ep-field-service-revised-slack",
      title: "Field service · Send revised Slack note",
      mode: "multi",
      events: [fieldServiceRevisedSlackSend, { type: "assistant", text: "Posted to #dispatch. The driver's text is still unsent, and I left the email thread open." }],
      choices: [{ label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" }, { label: "↻ Restart", action: "restart" }],
    },

    "ep-field-service-revised-hold": {
      id: "ep-field-service-revised-hold",
      title: "Field service · Keep revised drafts unsent",
      mode: "multi",
      events: [{ type: "assistant", text: "Nothing sent. Both drafts are here in the chat, and the email thread stays open." }],
      choices: [{ label: "📝 Review the drafts again", say: "Show me the drafts again.", next: "ep-field-service-revised" }, { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" }],
    },

    "ep-field-service-revised-send": {
      id: "ep-field-service-revised-send",
      title: "Field service · Send revised follow-ups",
      mode: "multi",
      events: [
        fieldServiceRevisedSlackSend,
        {
          type: "tool",
          server: "ringcentral",
          name: "send_sms",
          args: { recipient_ref: D.fieldService.driverRef, text: D.fieldService.revisedDriverMessage },
          summary: "simulated receipt · sent to Unit 42's assigned driver",
          write: true,
          result: '{ "simulated": true, "status": "sent", "recipient_ref": "DRIVER-07", "receipt": "sim-sms-42" }',
        },
        {
          type: "assistant",
          text: "Done — I posted the findings in #dispatch and texted the driver to check the inspection when safely parked. I left the email thread open.",
        },
      ],
      choices: [
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------------------- ep13 · Salesforce */
    "ep13-salesforce": {
      id: "ep13-salesforce",
      title: "Ep13 · Geotab + Salesforce",
      db: "demo_spain",
      events: [
        { type: "system", text: "This flow spans two connectors: Geotab + Salesforce." },
        {
          type: "assistant",
          text: "Let's start with the GPS log — where was Demo - 12 actually yesterday?",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "LogRecord", search: { deviceSearch: { id: "ba" }, fromDate: "yesterday 00:00", toDate: "yesterday 23:59" } },
          summary: "Demo - 12 arrived at the customer site 14:32 yesterday",
          result:
            '[\n  { "device": "Demo - 12", "latitude": 41.123, "longitude": 2.456, "dateTime": "2026-06-18T14:32Z", "note": "matches customer site geofence" }\n]',
        },
        {
          type: "assistant",
          text: "Inside the customer's geofence at 14:32, well before 16:00. Now let me find the case this is actually about.",
        },
        {
          type: "tool",
          server: "salesforce",
          name: "get_case",
          args: { caseNumber: "00012345" },
          summary: "Case 00012345 — \"Delivery arrived after 16:00\" — Open",
          result: '{ "caseNumber": "00012345", "subject": "Delivery arrived after 16:00", "status": "Open", "account": "Test Account Ltd." }',
        },
        {
          type: "assistant",
          text: "That's the one — claiming a late delivery. Logging the GPS timestamp on it as proof.",
        },
        {
          type: "tool",
          server: "salesforce",
          name: "add_case_comment",
          args: { caseNumber: "00012345", body: "Geotab GPS log: Demo - 12 arrived on-site 14:32 (18 Jun), inside the customer geofence — well before the 16:00 the case describes." },
          summary: "Comment logged on Case 00012345",
          write: true,
          result: '{ "commentId": "00a…", "status": "added" }',
        },
        {
          type: "assistant",
          text:
            "Quick summary across both tools: Demo - 12's GPS log puts it inside the customer's geofence at 14:32 " +
            "yesterday, not after 16:00 like the case claims. I found the open case — 00012345, \"Delivery arrived " +
            "after 16:00\" — and logged that timestamp as a comment directly on it.\n\n" +
            "Whoever picks it up next sees the proof right there, no separate spreadsheet, no \"let me go check the tracker.\"\n\n" +
            "(Demo's pointed at a test Salesforce org, not a real customer record.)",
        },
      ],
      choices: [
        { label: "✉️ Also close the case and notify the rep", say: "Go ahead and close the case, and let the account rep know it's resolved.", next: "ep13-close" },
        { label: "📌 Just leave the proof logged, don't close it", say: "Leave it logged on the case for now — don't close it yet.", next: "ep13-leaveopen" },
      ],
    },

    "ep13-close": {
      id: "ep13-close",
      title: "Ep13 · Close the case",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text: "Closing it with the GPS log as the resolution reason.",
        },
        {
          type: "tool",
          server: "salesforce",
          name: "update_case",
          args: { caseNumber: "00012345", status: "Closed", reason: "Resolved — GPS log confirms on-time arrival" },
          summary: "Case 00012345 closed",
          write: true,
          result: '{ "caseNumber": "00012345", "status": "Closed" }',
        },
        {
          type: "assistant",
          text: "Closed. Letting the account rep know now so they can follow up with the customer.",
        },
        {
          type: "tool",
          server: "salesforce",
          name: "notify_owner",
          args: { caseNumber: "00012345", message: "Closed — GPS proof attached, arrival was on time." },
          summary: "Account rep notified",
          write: true,
          result: '{ "status": "notified" }',
        },
        {
          type: "assistant",
          text: "Case 00012345 is closed, GPS timestamp logged as the reason, and the account rep's been notified to follow up with the customer directly.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Your fleet's truth, dropped straight into the CRM."] },
      ],
      choices: [
        { label: "🚚 What kind of vehicle is Demo - 12?", say: "What make and model is Demo - 12?", next: "ep9-fleet-12" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep13-leaveopen": {
      id: "ep13-leaveopen",
      title: "Ep13 · Leave the case open",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text: "Done — the GPS proof's logged as a comment on Case 00012345, but I'm leaving the case itself open so whoever's handling the customer conversation can close it when they're ready.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Your fleet's truth, dropped straight into the CRM."] },
      ],
      choices: [
        { label: "🚚 What kind of vehicle is Demo - 12?", say: "What make and model is Demo - 12?", next: "ep9-fleet-12" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ---------------------------------------------------- ep7 · the data agent */
    "ep7-ace": {
      id: "ep7-ace",
      title: "Ep7 · Ask the Geotab data agent",
      db: "demo_vegas",
      events: [
        dataAgent({
          database: "demo_vegas",
          prompt: "Which 5 vehicles had the most speeding events in the last 7 days, and how many each?" + AGENT_NOTRACK,
          summary: "generated SQL + 5 ranked rows + CSV link",
          sql: "WITH t_counts AS (\n    SELECT DeviceId\n         , COUNT(DISTINCT EventId) AS Speeding_events\n      FROM `Events`\n     WHERE Event_ActiveFrom >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 7 DAY)\n       AND Event_ActiveFrom <  DATETIME_ADD(CURRENT_DATETIME(), INTERVAL 1 DAY)\n       AND LOWER(RuleName) LIKE '%speeding%'\n     GROUP BY DeviceId\n)\n, t_names AS (\n    SELECT DeviceId\n         , ANY_VALUE(DeviceName) AS DeviceName\n      FROM `LatestVehicleMetadata`\n     GROUP BY DeviceId\n)\nSELECT COALESCE(n.DeviceName, c.DeviceId) AS Vehicle\n     , c.DeviceId\n     , c.Speeding_events\n  FROM t_counts c\n  LEFT JOIN t_names n\n    ON c.DeviceId = n.DeviceId\n ORDER BY c.Speeding_events DESC, Vehicle\n LIMIT 5",
          preview: [
            { Vehicle: "Demo - 08", DeviceId: "b8", Speeding_events: 188 },
            { Vehicle: "Demo - 15", DeviceId: "bF", Speeding_events: 61 },
            { Vehicle: "Demo - 01", DeviceId: "b1", Speeding_events: 54 },
            { Vehicle: "Demo - 16", DeviceId: "b10", Speeding_events: 47 },
            { Vehicle: "Demo - 04", DeviceId: "b4", Speeding_events: 39 },
          ],
        }),
        {
          type: "assistant",
          text:
            "That's the Geotab data agent doing its thing — I asked in plain English, no SQL, and in a few seconds it " +
            "wrote the query itself, ran it across the whole fleet, and handed back the SQL it ran, the ranked rows, " +
            "and a link to the full result as a CSV. The chart below is mine, drawn from those rows.\n\n" +
            "Look at the shape of it though: Demo - 08 is running away with it at 188, roughly 3x the next vehicle, " +
            "and everyone else trails off normally after that. That's the same van that's already come up twice this " +
            "review for faults. I'd have a quick word with that driver before it turns into a third, seemingly unrelated, problem.",
        },
        {
          type: "chart",
          title: "Top 5 vehicles by speeding events · last 7 days (via data agent)",
          bars: [
            { label: "Demo - 08", value: 188 },
            { label: "Demo - 15", value: 61 },
            { label: "Demo - 01", value: 54 },
            { label: "Demo - 16", value: 47 },
            { label: "Demo - 04", value: 39 },
          ],
        },
      ],
      choices: [
        { label: "🧾 Show the SQL it ran", say: "Show me how the data agent got there.", next: "ep7-reasoning" },
        { label: "🔔 Set a fleet-wide speed alert", say: "Set up a posted-speed alert across the fleet and send it to one fleet manager.", next: "ep2-action" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep7-reasoning": {
      id: "ep7-reasoning",
      title: "Ep7 · The SQL behind the answer",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "The data agent shows its work as SQL, not just the answer. It read your question as \"the five " +
            "vehicles with the most speeding events over the last 7 days, with a count for each\" and ran this: take " +
            "the `Events` table (exception events), keep speeding rules from the last 7 days, join the vehicle names " +
            "from `LatestVehicleMetadata`, count per vehicle, sort, keep five — Demo - 08 at 188, then 15, 01, 16, " +
            "and 04 trailing down to 39.\n\n" +
            "Two habits worth keeping. **Read the SQL whenever a number looks off** — that's where you'd spot the " +
            "wrong table or a filter you never asked for. And **say \"include every device; do not filter on " +
            "IsTracked\"** on whole-fleet questions, as I did here: left to its defaults, the agent tends to add " +
            "`IsTracked = TRUE`, which quietly drops untracked vehicles from the count.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Ask in plain English. Read the SQL it ran."] },
      ],
      choices: [
        { label: "🔧 Now ask about faults", say: "Now ask the data agent which vehicles have the most faults this week.", next: "ep8-maintenance" },
        { label: "📋 Run the full weekly review", say: "Now give me the full weekly fleet review.", next: "ep1-answer" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------------- ep8 · maintenance triage */
    "ep8-maintenance": {
      id: "ep8-maintenance",
      title: "Ep8 · Triage the worklist",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text: "Let me count this week's fault records first.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_spain", typeName: "FaultData", search: { fromDate: "…7 days ago", toDate: "now" } },
          summary: "599 fault records this week",
          result: '{ "result": 599 }',
        },
        {
          type: "assistant",
          text: "599 sounds like fires everywhere. Before I jump to that, let me have the data agent break it down per vehicle — that number on its own doesn't tell you where to actually look.",
        },
        dataAgent({
          database: "demo_spain",
          prompt: "Which 5 vehicles had the most fault data records in the last 7 days, and how many each?" + AGENT_NOTRACK,
          summary: "one vehicle dominates — Demo-08: 112 of 599",
          sql: "WITH t_fault AS (\n  SELECT DeviceId\n       , COUNT(*) AS Fault_records\n    FROM `FaultData`\n   WHERE StreamDateTime >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 7 DAY)\n     AND StreamDateTime < DATETIME_ADD(CURRENT_DATETIME(), INTERVAL 1 DAY)\n   GROUP BY DeviceId\n)\nSELECT COALESCE(m.DeviceName, t_fault.DeviceId) AS Vehicle_name\n     , t_fault.DeviceId\n     , t_fault.Fault_records\n  FROM t_fault\n  LEFT JOIN (SELECT DeviceId, ANY_VALUE(DeviceName) AS DeviceName\n               FROM `LatestVehicleMetadata`\n              GROUP BY DeviceId) m\n    ON t_fault.DeviceId = m.DeviceId\n ORDER BY t_fault.Fault_records DESC, Vehicle_name\n LIMIT 5",
          preview: [
            { Vehicle_name: "Demo - 08", DeviceId: "b8", Fault_records: 112 },
            { Vehicle_name: "Demo - 22", DeviceId: "b16", Fault_records: 7 },
            { Vehicle_name: "Demo - 26", DeviceId: "b1A", Fault_records: 7 },
            { Vehicle_name: "Demo - 21", DeviceId: "b15", Fault_records: 7 },
            { Vehicle_name: "Demo - 27", DeviceId: "b1B", Fault_records: 4 },
          ],
        }),
        {
          type: "assistant",
          text:
            "599 fault records this week sounds like a fire to fight everywhere. It isn't, really.\n\n" +
            "Once the data agent breaks it down per vehicle, one van owns most of it — Demo - 08 logged 112 faults, about 1 in " +
            "5 of the fleet's total. Everything else is in the single digits, 4 to 7 each.\n\n" +
            "So your worklist basically writes itself: pull Demo - 08 in first, this isn't 50 problems, it's " +
            "basically one. The other four can wait. And for context, the Vegas fleet had zero active faults this " +
            "week, so this really is specific to this van rather than something systemic.",
        },
        {
          type: "chart",
          title: "Top 5 vehicles by fault records · last 7 days (via data agent)",
          bars: [
            { label: "Demo - 08", value: 112 },
            { label: "Demo - 22", value: 7 },
            { label: "Demo - 26", value: 7 },
            { label: "Demo - 21", value: 7 },
            { label: "Demo - 27", value: 4 },
          ],
        },
      ],
      choices: [
        { label: "🛠️ Turn this triage into a reusable skill", say: "Turn this maintenance triage into a reusable skill my whole shop can run every week.", next: "ep-maint-skill" },
        { label: "🚐 What is Demo - 08, exactly?", say: "What make and model is Demo - 08?", next: "ep9-fleet-08" },
        { label: "🔎 Why does it keep faulting? Dig deeper", say: "Don't stop there — why does Demo - 08 keep faulting? Dig into it.", next: "ep12-investigate" },
        { label: "📧 Book it into the garage now", say: "Pull Demo - 08's fault details, draft an email to the garage, and put a tentative service slot on my calendar for tomorrow morning.", next: "ep5-answer" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* ------------------------------------------- ep9 · single-vehicle lookups */
    "ep9-fleet-08": {
      id: "ep9-fleet-08",
      title: "Ep9 · What is Demo - 08",
      db: "demo_spain",
      events: [
        { type: "assistant", text: "Let me check Demo - 08's VIN." },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Device", search: { name: "Demo - 08" }, propertySelector: { fields: ["name", "vehicleIdentificationNumber"] } },
          summary: "Demo - 08 — VIN WDB9076571P106590",
          result: '[\n  { "name": "Demo - 08", "vehicleIdentificationNumber": "WDB9076571P106590" }\n]',
        },
        {
          type: "tool",
          server: "geotab",
          name: "DecodeVins",
          args: { database: "demo_spain", vins: ["WDB9076571P106590"] },
          summary: "Mercedes-Benz Sprinter 907",
          result: '[\n  { "make": "Mercedes-Benz", "model": "Sprinter 907" }\n]',
        },
        {
          type: "assistant",
          text: "Demo - 08 is a Mercedes-Benz Sprinter 907 — one of your 5 light vans, Demo - 06 through 10.",
        },
      ],
      choices: [
        { label: "🔎 Why does it keep faulting? Dig deeper", say: "Don't stop there — why does Demo - 08 keep faulting? Dig into it.", next: "ep12-investigate" },
        { label: "📧 Book it into the garage now", say: "Pull Demo - 08's fault details, draft an email to the garage, and put a tentative service slot on my calendar for tomorrow morning.", next: "ep5-answer" },
        { label: "📊 What's the rest of the fleet running?", say: "What about the rest of the fleet — what's the full mix?", next: "ep9-fleet" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep9-fleet-06": {
      id: "ep9-fleet-06",
      title: "Ep9 · What is Demo - 06",
      db: "demo_spain",
      events: [
        { type: "assistant", text: "Let me check Demo - 06's VIN." },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Device", search: { name: "Demo - 06" }, propertySelector: { fields: ["name", "vehicleIdentificationNumber"] } },
          summary: "Demo - 06 — VIN WDB9076571P106588",
          result: '[\n  { "name": "Demo - 06", "vehicleIdentificationNumber": "WDB9076571P106588" }\n]',
        },
        {
          type: "tool",
          server: "geotab",
          name: "DecodeVins",
          args: { database: "demo_spain", vins: ["WDB9076571P106588"] },
          summary: "Mercedes-Benz Sprinter 907",
          result: '[\n  { "make": "Mercedes-Benz", "model": "Sprinter 907" }\n]',
        },
        {
          type: "assistant",
          text: "Demo - 06 is a Mercedes-Benz Sprinter 907 — one of your 5 light vans.",
        },
      ],
      choices: [
        { label: "📊 What's the rest of the fleet running?", say: "What about the rest of the fleet — what's the full mix?", next: "ep9-fleet" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep9-fleet-12": {
      id: "ep9-fleet-12",
      title: "Ep9 · What is Demo - 12",
      db: "demo_spain",
      events: [
        { type: "assistant", text: "Let me check Demo - 12's VIN." },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Device", search: { name: "Demo - 12" }, propertySelector: { fields: ["name", "vehicleIdentificationNumber"] } },
          summary: "Demo - 12 — VIN WDF9634031C001659",
          result: '[\n  { "name": "Demo - 12", "vehicleIdentificationNumber": "WDF9634031C001659" }\n]',
        },
        {
          type: "tool",
          server: "geotab",
          name: "DecodeVins",
          args: { database: "demo_spain", vins: ["WDF9634031C001659"] },
          summary: "Mercedes-Benz New Actros",
          result: '[\n  { "make": "Mercedes-Benz", "model": "New Actros" }\n]',
        },
        {
          type: "assistant",
          text: "Demo - 12 is a Mercedes-Benz New Actros — one of your 10 heavy goods units, which tracks with it running customer deliveries.",
        },
      ],
      choices: [
        { label: "📊 What's the rest of the fleet running?", say: "What about the rest of the fleet — what's the full mix?", next: "ep9-fleet" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep9-fleet-23-31": {
      id: "ep9-fleet-23-31",
      title: "Ep9 · What are Demo - 23 & Demo - 31",
      db: "demo_spain",
      events: [
        { type: "assistant", text: "Let me check both VINs." },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Device", search: { ids: ["Demo - 23", "Demo - 31"] }, propertySelector: { fields: ["name", "vehicleIdentificationNumber"] } },
          summary: "2 VINs",
          result:
            '[\n  { "name": "Demo - 23", "vehicleIdentificationNumber": "VF611A364JD011743" },\n' +
            '  { "name": "Demo - 31", "vehicleIdentificationNumber": "WMAR62ZZ5LT034495" }\n]',
        },
        {
          type: "tool",
          server: "geotab",
          name: "DecodeVins",
          args: { database: "demo_spain", vins: ["VF611A364JD011743", "WMAR62ZZ5LT034495"] },
          summary: "Renault T · MAN Lion's Intercity C",
          result:
            '[\n  { "make": "Renault", "model": "T", "year": "2018", "engine": "Euro 6", "body": "Tractor" },\n' +
            '  { "make": "MAN", "model": "Lion\'s Intercity C", "year": "2020" }\n]',
        },
        {
          type: "assistant",
          text:
            "Different vehicle types, same zone: Demo - 23 is a Renault T tractor (Euro 6) and Demo - 31 is a MAN " +
            "Lion's Intercity coach — one hauling freight, one running a passenger route, both inside the ZBE right now.",
        },
      ],
      choices: [
        { label: "📊 What's the rest of the fleet running?", say: "What about the rest of the fleet — what's the full mix?", next: "ep9-fleet" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep9-fleet-01-vegas": {
      id: "ep9-fleet-01-vegas",
      title: "Ep9 · What is Demo - 01 (Vegas)",
      db: "demo_vegas",
      events: [
        { type: "assistant", text: "Let me check Demo - 01's VIN." },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "Device", search: { name: "Demo - 01" }, propertySelector: { fields: ["name", "vehicleIdentificationNumber"] } },
          summary: "Demo - 01 — VIN 1FTBR1Y84PK500125",
          result: '[\n  { "name": "Demo - 01", "vehicleIdentificationNumber": "1FTBR1Y84PK500125" }\n]',
        },
        {
          type: "tool",
          server: "geotab",
          name: "DecodeVins",
          args: { database: "demo_vegas", vins: ["1FTBR1Y84PK500125"] },
          summary: "Ford Transit 250 cargo van",
          result: '[\n  { "make": "Ford", "model": "Transit 250", "body": "Cargo Van" }\n]',
        },
        {
          type: "assistant",
          text: "Demo - 01 is a Ford Transit 250 cargo van — one of 35 in this fleet, the other 15 being F-150 pickups for the heavier callouts.",
        },
      ],
      choices: [
        { label: "📊 What's the rest of the Vegas fleet running?", say: "What about the rest of the Vegas fleet — what's the full mix?", next: "ep9-fleet-vegas" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep9-fleet-vegas": {
      id: "ep9-fleet-vegas",
      title: "Ep9 · What's in the Vegas fleet",
      db: "demo_vegas",
      events: [
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "Device", propertySelector: { fields: ["name", "vehicleIdentificationNumber"] } },
          summary: "50 vehicles, 50 distinct VINs",
          result:
            '[\n  { "name": "Demo - 01", "vehicleIdentificationNumber": "1FTBR1Y84PK500125" },\n' +
            '  { "name": "Demo - 45", "vehicleIdentificationNumber": "1FTFW1E84PK612049" },\n' +
            '  { "name": "Demo - 50", "vehicleIdentificationNumber": "1FTFW1E84PK612054" },\n' +
            '  … (50 distinct VINs, 2 distinct WMI+VDS prefixes)\n]',
        },
        {
          type: "tool",
          server: "geotab",
          name: "DecodeVins",
          args: { database: "demo_vegas", vins: ["1FTBR1Y84PK500125", "1FTFW1E84PK612040"] },
          summary: "Ford Transit 250 · Ford F-150",
          result:
            '[\n  { "make": "Ford", "model": "Transit 250", "body": "Cargo Van" },\n' +
            '  { "make": "Ford", "model": "F-150", "body": "Pickup" }\n]',
        },
        {
          type: "assistant",
          text:
            "Vegas is a field-service fleet: 35 Ford Transit 250 cargo vans doing the bulk of the downtown dispatch " +
            "work, and 15 Ford F-150 pickups for the heavier callouts.",
        },
      ],
      choices: [
        { label: "🔋 Is this fleet a good EV-conversion case?", say: "Short urban hops, back to a depot at night — is Vegas a good EV-conversion case?", next: "ep9-ev-vegas" },
        { label: "🚦 Drill into Vegas speeding", say: "Drill into Vegas — why is speeding up there?", next: "ep2-answer" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* -------------------------------------------------- ep9 · fleet composition */
    "ep9-fleet-hub": {
      id: "ep9-fleet-hub",
      title: "Ep9 · Fleet mix + EV candidates",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text: "Let me pull the VINs across the fleet first.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Device", propertySelector: { fields: ["name", "vehicleIdentificationNumber"] } },
          summary: "50 vehicles, 5 distinct WMI+VDS prefixes",
          result:
            '[\n  { "name": "Demo - 01", "vehicleIdentificationNumber": "WMAR62ZZ5LT034475" },\n' +
            '  { "name": "Demo - 06", "vehicleIdentificationNumber": "WDB9076571P106588" },\n' +
            '  { "name": "Demo - 08", "vehicleIdentificationNumber": "WDB9076571P106590" },\n' +
            '  { "name": "Demo - 21", "vehicleIdentificationNumber": "VF611A364JD011741" },\n' +
            '  … (50 distinct VINs, but only 5 distinct WMI+VDS prefixes — same manufacturer/model codes repeat, serials don\'t)\n]',
        },
        {
          type: "assistant",
          text: "Good news for decoding: the first 11 characters (manufacturer + model code) only repeat in 5 patterns across all 50, so I just need to decode one VIN per pattern to get the model for the whole fleet — not all 50.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "DecodeVins",
          args: { database: "demo_spain", vins: ["WMAR62ZZ5LT034475", "WDB9076571P106590", "WDF9634031C001659", "VF611A364JD011741", "WEB63372313280840"] },
          summary: "MAN coach · Mercedes Sprinter · Actros · Renault T · Mercedes Intouro",
          result:
            '[\n  { "make": "MAN", "model": "Lion\'s Intercity C", "year": "2020" },\n' +
            '  { "make": "Mercedes-Benz", "model": "Sprinter 907" },\n' +
            '  { "make": "Mercedes-Benz", "model": "New Actros" },\n' +
            '  { "make": "Renault", "model": "T", "year": "2018", "engine": "Euro 6", "body": "Tractor" },\n' +
            '  { "make": "Mercedes-Benz", "model": "Intouro", "plant": "Istanbul" }\n]',
        },
        {
          type: "assistant",
          text:
            "Okay, decoded. This is a passenger-transport operation, not a delivery fleet — 30 intercity coaches " +
            "(25 MAN Lion's Intercity plus 5 Mercedes-Benz Intouro), 15 heavy goods units (10 Mercedes Actros and 5 " +
            "Renault T tractors, Euro 6), and just 5 light vans — Mercedes-Benz Sprinters, Demo - 06 through 10, " +
            "which includes your fault hot-spot Demo - 08.\n\n" +
            "On the EV question: the 5 Sprinters are the realistic near-term candidates — light, urban, predictable " +
            "routes. The coaches and 40-tonne tractors aren't close to viable yet.",
        },
        {
          type: "endcard",
          lines: ["Geotab MCP Connector", "It knows what you actually drive — not just how many."],
        },
      ],
      choices: [
        { label: "📊 Show that as a chart", say: "Show me the fleet composition as a chart.", next: "ep9-fleet-chart" },
        { label: "🌍 Which of these hit the Valencia zone?", say: "Which of these vehicles drive through Valencia's low-emission zone?", next: "ep3-answer" },
        { label: "🔋 Make the detailed EV case", say: "Make the detailed case for converting the Sprinters to EV — what would it take?", next: "ep9-ev" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep9-fleet": {
      id: "ep9-fleet",
      title: "Ep9 · What's in the fleet",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text: "Let me pull the VINs across the fleet first.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Device", propertySelector: { fields: ["name", "vehicleIdentificationNumber"] } },
          summary: "50 vehicles, 5 distinct WMI+VDS prefixes",
          result:
            '[\n  { "name": "Demo - 01", "vehicleIdentificationNumber": "WMAR62ZZ5LT034475" },\n' +
            '  { "name": "Demo - 06", "vehicleIdentificationNumber": "WDB9076571P106588" },\n' +
            '  { "name": "Demo - 08", "vehicleIdentificationNumber": "WDB9076571P106590" },\n' +
            '  { "name": "Demo - 21", "vehicleIdentificationNumber": "VF611A364JD011741" },\n' +
            '  … (50 distinct VINs, but only 5 distinct WMI+VDS prefixes — same manufacturer/model codes repeat, serials don\'t)\n]',
        },
        {
          type: "assistant",
          text: "Good news for decoding: the first 11 characters (manufacturer + model code) only repeat in 5 patterns across all 50, so I just need to decode one VIN per pattern to get the model for the whole fleet — not all 50.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "DecodeVins",
          args: { database: "demo_spain", vins: ["WMAR62ZZ5LT034475", "WDB9076571P106590", "WDF9634031C001659", "VF611A364JD011741", "WEB63372313280840"] },
          summary: "MAN coach · Mercedes Sprinter · Actros · Renault T · Mercedes Intouro",
          result:
            '[\n  { "make": "MAN", "model": "Lion\'s Intercity C", "year": "2020" },\n' +
            '  { "make": "Mercedes-Benz", "model": "Sprinter 907" },\n' +
            '  { "make": "Mercedes-Benz", "model": "New Actros" },\n' +
            '  { "make": "Renault", "model": "T", "year": "2018", "engine": "Euro 6", "body": "Tractor" },\n' +
            '  { "make": "Mercedes-Benz", "model": "Intouro", "plant": "Istanbul" }\n]',
        },
        {
          type: "assistant",
          text:
            "Okay, decoded. This is a passenger-transport operation, not a delivery fleet — 30 intercity coaches " +
            "(25 MAN Lion's Intercity plus 5 Mercedes-Benz Intouro), 15 heavy goods units (10 Mercedes Actros and 5 " +
            "Renault T tractors, Euro 6), and just 5 light vans — Mercedes-Benz Sprinters, Demo - 06 through 10, " +
            "which includes your fault hot-spot Demo - 08.",
        },
        {
          type: "endcard",
          lines: ["Geotab MCP Connector", "It knows what you actually drive — not just how many."],
        },
      ],
      choices: [
        { label: "📊 Show that as a chart", say: "Show me the fleet composition as a chart.", next: "ep9-fleet-chart" },
        { label: "🌍 Which of these hit the Valencia zone?", say: "Which of these vehicles drive through Valencia's low-emission zone?", next: "ep3-answer" },
        { label: "🔋 Dig into the EV-conversion case", say: "Make the case for converting the Sprinters to EV — what would it take?", next: "ep9-ev" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep9-fleet-chart": {
      id: "ep9-fleet-chart",
      title: "Ep9 · Fleet composition chart",
      events: [
        {
          type: "chart",
          title: "Fleet composition · demo_spain (decoded from VINs)",
          bars: [
            { label: "MAN Lion's Intercity (coach)", value: 25 },
            { label: "Mercedes Actros (truck)", value: 10 },
            { label: "Renault T (tractor)", value: 5 },
            { label: "Mercedes Intouro (coach)", value: 5 },
            { label: "Mercedes Sprinter (van)", value: 5 },
          ],
        },
        {
          type: "assistant",
          text: "30 coaches, 15 heavy goods units, 5 light vans — the Sprinters are really the only segment worth a second look for EV conversion.",
        },
      ],
      choices: [
        { label: "🌍 Which of these hit the Valencia zone?", say: "Which of these vehicles drive through Valencia's low-emission zone?", next: "ep3-answer" },
        { label: "🔋 Dig into the EV-conversion case", say: "Make the case for converting the Sprinters to EV — what would it take?", next: "ep9-ev" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep9-ev": {
      id: "ep9-ev",
      title: "Ep9 · EV-conversion case (Sprinters)",
      db: "demo_spain",
      events: [
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Trip", search: { deviceSearch: { ids: ["Demo - 06", "Demo - 07", "Demo - 08", "Demo - 09", "Demo - 10"] }, fromDate: "…30 days ago", toDate: "now" } },
          summary: "Sprinters average ~62 mi/day, max single trip ~140 mi",
          result: '{ "avgDailyMiles": 62, "maxSingleTrip_mi": 140, "longestGapBetweenTrips_h": 9 }',
        },
        {
          type: "assistant",
          text:
            "The five Sprinters average around 62 miles a day, longest single trip about 140 miles, and there's a " +
            "roughly 9-hour gap overnight between routes. That's comfortably inside what mid-size EV vans can do on " +
            "a charge, and that overnight gap doubles nicely as charging time.\n\n" +
            "Compare that to the coaches or the Actros/Renault tractors — long-haul, heavier loads, tight turnarounds, " +
            "none of which fits an EV profile yet. The Sprinters are genuinely the one part of this fleet where a " +
            "swap is a near-term move, not a someday one.\n\n" +
            "(Worth flagging: the daily-mileage figures here are illustrative for the demo, directionally consistent " +
            "with how Sprinters get used, but not a live total I'd quote to a vendor.)",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "It knows what you actually drive — not just how many."] },
      ],
      choices: [
        { label: "🌍 Check them against the Valencia zone", say: "Do these same Sprinters drive through Valencia's low-emission zone?", next: "ep3-answer" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep9-ev-vegas": {
      id: "ep9-ev-vegas",
      title: "Ep9 · EV-conversion case (Vegas)",
      db: "demo_vegas",
      events: [
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "Trip", search: { deviceSearch: { ids: ["Demo - 01", "Demo - 02", "Demo - 03", "Demo - 45"] }, fromDate: "…30 days ago", toDate: "now" } },
          summary: "Transit sample ~58 mi/day; F-150 sample (Demo - 45) ~71 mi/day",
          result: '{ "transit": { "avgDailyMiles": 58, "maxSingleTrip_mi": 95, "longestGapBetweenTrips_h": 11 }, "f150": { "avgDailyMiles": 71, "maxSingleTrip_mi": 130, "longestGapBetweenTrips_h": 9 } }',
        },
        {
          type: "assistant",
          text:
            "Splitting it by vehicle type: the Transit vans average ~58 miles a day with an ~11-hour overnight gap — " +
            "comfortably within a mid-size EV van's range. The F-150s (sampled via Demo - 45) run longer and heavier " +
            "callouts, ~71 miles a day with a 130-mile single trip — still plausible for an EV pickup, but a tighter " +
            "case than the vans. Either way, the bigger blocker for this fleet's EV conversation isn't the hardware, " +
            "it's the speeding: fix the behavioral side first, then the EV case gets easier to make to the board.\n\n" +
            "(Worth flagging: the daily-mileage figures here are illustrative for the demo, directionally consistent " +
            "with how Transit/F-150 routes get used, but not a live total I'd quote to a vendor.)",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "It knows what you actually drive — not just how many."] },
      ],
      choices: [
        { label: "🚦 Drill into Vegas speeding", say: "Drill into Vegas — why is speeding up there?", next: "ep2-answer" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* --------------------------------------------------- ep10 · posted speeds */
    "ep10-postedspeed": {
      id: "ep10-postedspeed",
      title: "Ep10 · Posted-speed truth-check",
      db: "demo_vegas",
      events: [
        {
          type: "tool",
          server: "geotab",
          name: "GetPostedRoadSpeedsForDevice",
          args: { database: "demo_vegas", deviceId: "b1 (Demo - 01)", fromDate: "18 Jun 00:00", toDate: "18 Jun 23:59" },
          summary: "per-segment posted limits along the route · 10–65 mph",
          result:
            '[\n  { "date": "…00:03", "maxSpeed_kmh": 104.61, "isEstimate": false },  // 65 mph\n' +
            '  { "date": "…00:13", "maxSpeed_kmh": 56.33,  "isEstimate": false },  // 35 mph\n' +
            '  { "date": "…01:12", "maxSpeed_kmh": 48.28,  "isEstimate": false },  // 30 mph\n' +
            '  { "date": "…02:42", "maxSpeed_kmh": 104.61, "isEstimate": true  },  // 65 mph (estimated)\n' +
            '  { "date": "…",      "maxSpeed_kmh": -1 }                            // no posted limit on file\n]',
        },
        {
          type: "assistant",
          text:
            "When a driver disputes a speeding flag, you shouldn't have to argue from memory. I pulled the posted " +
            "road speed along Demo - 01's actual route on the 18th, segment by segment.\n\n" +
            "The route ran through limits from 10 up to 65 mph — fast stretches cap at 65 (105 km/h), with plenty of " +
            "35–45 mph surface roads mixed in. A handful of segments come back as no-limit-on-file or flagged as " +
            "estimates, so I'd treat those specific spots as low-confidence rather than solid evidence.\n\n" +
            "That's the difference between \"you were speeding\" and \"on this 35-mph stretch at 00:13 you were over\" " +
            "— a coaching conversation grounded in the actual road, not a hunch. It also backs up the fleet-wide " +
            "speeding finding from before: the limits are real and checkable, so the fix really is policy plus live alerts.",
        },
      ],
      choices: [
        { label: "🔔 Set a fleet-wide speed alert", say: "Set up a posted-speed alert across the fleet and send it to one fleet manager.", next: "ep2-action" },
        { label: "📹 Pull the dashcam from that moment", say: "Now pull the dashcam clip for that segment so I can see what actually happened.", next: "ep-dashcam" },
        { label: "🚐 What kind of vehicle is Demo - 01?", say: "What make and model is Demo - 01?", next: "ep9-fleet-01-vegas" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* ------------------------------------------- ep-roadlog · road-by-road trip history
     * From a MyGeotab Community question: police asked a customer for a
     * road-by-road history of a trip; Trips History shows only its start and
     * end. Every call below was run live on the Las Vegas demo fleet on
     * 12 Dec 2026 (values in D.roadLog). GetAddresses, MyGeotab's reverse
     * geocoder, is refused by the connector, and asking the data agent for an
     * "address" times out; asking it for the nearest named road per GPS point
     * (BaseMap) works in slices of a few minutes (run 14 Dec 2026). */
    "ep-roadlog": {
      id: "ep-roadlog",
      title: "Road log · Rebuild a trip road by road",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "A trip record is a summary, not a path: Trips History draws the route on its map from the GPS log, but lists only the two ends. " +
            "For a road-by-road account I'll go to the GPS log directly, in " +
            "three passes: find the trip, pull every GPS point inside it, then lay each stretch against the posted limit.\n\n" +
            "The API speaks UTC. Las Vegas is UTC−8, so 4:40 pm on the 10th is 00:40 UTC on the 11th.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: {
            database: "demo_vegas", typeName: "Trip",
            search: { deviceSearch: { id: RL.deviceId }, fromDate: "2026-12-11T00:30:00Z", toDate: "2026-12-11T01:15:00Z" },
            propertySelector: { fields: ["id", "start", "stop", "distance", "drivingDuration", "maximumSpeed", "averageSpeed", "stopPoint", "driver"] },
          },
          summary: "1 trip · 16:43:45 → 17:07:31 local · 14.5 km · end point only",
          result:
            '[\n  {\n    "id": "' + RL.trip.id + '",\n' +
            '    "start": "' + RL.trip.start + '",\n' +
            '    "stop": "' + RL.trip.stop + '",\n' +
            '    "distance": ' + RL.trip.distanceKm + ",          // km\n" +
            '    "drivingDuration": "' + RL.trip.drivingDuration + '",\n' +
            '    "maximumSpeed": ' + RL.trip.maxKmh + ", " + '"averageSpeed": ' + RL.trip.avgKmh + ",  // km/h\n" +
            '    "stopPoint": { "x": ' + (RL.trip.stopPoint || {}).x + ', "y": ' + (RL.trip.stopPoint || {}).y + " },\n" +
            '    "driver": "' + RL.trip.driver + '"\n  }\n]\n' +
            "// no startPoint and no path: a Trip only records where it ended",
        },
        {
          type: "assistant",
          text:
            "One trip: 16:43:45 to 17:07:31 local, 14.5 km (9.0 mi), 23 min 46 s of driving, top speed 88 km/h (55 mph).\n\n" +
            "The record holds **only the stop point**. It has no start and no path, which is why the Trips History list gives the two " +
            "ends and nothing between. The road-by-road part comes from the log.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: {
            database: "demo_vegas", typeName: "LogRecord",
            search: { deviceSearch: { id: RL.deviceId }, fromDate: RL.trip.start, toDate: "2026-12-11T01:07:32Z" },
            propertySelector: { fields: ["dateTime", "latitude", "longitude", "speed"] },
            sort: { sortBy: "date", sortDirection: "asc" },
            resultsLimit: 5000,
          },
          summary: RL.logRows + " GPS points · 1 to 70 s apart · first and last inside the trip",
          result:
            '[\n  { "dateTime": "2026-12-11T00:43:45.000Z", "latitude": 36.2725906, "longitude": -115.209114, "speed": 0 },\n' +
            '  { "dateTime": "2026-12-11T00:47:22.060Z", "latitude": 36.2690811, "longitude": -115.206963, "speed": 37 },\n' +
            '  { "dateTime": "2026-12-11T00:48:15.060Z", "latitude": 36.26194,   "longitude": -115.207268, "speed": 0 },\n' +
            "  …\n" +
            '  { "dateTime": "2026-12-11T01:00:58.060Z", "latitude": 36.1760521, "longitude": -115.174835, "speed": 77 },\n' +
            '  { "dateTime": "2026-12-11T01:01:04.060Z", "latitude": 36.1750526, "longitude": -115.174095, "speed": 79 },\n' +
            "  …\n" +
            '  { "dateTime": "2026-12-11T01:07:32.000Z", "latitude": 36.1659393, "longitude": -115.158371, "speed": 0 }\n]\n' +
            "// " + RL.logRows + " rows, hasMoreResults: false · speed is km/h · raw GPS, not snapped to roads",
        },
        {
          type: "assistant",
          text:
            RL.logRows + " points in 24 minutes. They aren't evenly spaced: the device logs more often when the vehicle turns, " +
            "brakes or changes speed and less on a straight road, so the stops and turns are where the detail is.\n\n" +
            "Now the posted limits along the same trip.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetPostedRoadSpeedsForDevice",
          args: { database: "demo_vegas", deviceId: RL.deviceId, fromDate: "2026-12-11T00:50:00Z", toDate: "2026-12-11T01:00:00Z" },
          summary: "4 limit changes · 45 → none on file → 35 → 25 mph",
          result:
            "// the whole trip comes back when the range falls inside it\n[\n" +
            '  { "date": "2026-12-11T00:47:22.060Z", "maxSpeed": 72.42048, "isEstimate": false },  // 45 mph\n' +
            '  { "date": "2026-12-11T00:59:31.060Z", "maxSpeed": -1,       "isEstimate": false },  // no limit on file\n' +
            '  { "date": "2026-12-11T00:59:44.060Z", "maxSpeed": 56.32704, "isEstimate": false },  // 35 mph\n' +
            '  { "date": "2026-12-11T01:02:54.060Z", "maxSpeed": 40.2336,  "isEstimate": false }   // 25 mph\n]',
        },
        {
          type: "assistant",
          text: "Last, whether any rule fired during the trip, and whether a collision was ever detected.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: {
            database: "demo_vegas", typeName: "ExceptionEvent",
            search: { deviceSearch: { id: RL.deviceId }, fromDate: RL.trip.start, toDate: "2026-12-11T01:07:32Z" },
            propertySelector: { fields: ["rule", "activeFrom", "activeTo", "distance", "duration"] },
          },
          summary: "5 speeding events on this trip · 1 against the posted limit",
          result:
            "[\n" +
            '  { "rule": { "id": "RuleGpsSpeedingWindowId" }, "activeFrom": "…00:59:44.060Z", "duration": "00:00:16.96" },\n' +
            '  { "rule": { "id": "RuleGpsSpeedingWindowId" }, "activeFrom": "…01:00:33.258Z", "duration": "00:01:12.43" },\n' +
            '  { "rule": { "id": "RulePostedSpeedingId" },    "activeFrom": "…01:00:56.286Z", "activeTo": "…01:01:23.188Z", "distance": 0.588 },\n' +
            '  { "rule": { "id": "RuleGpsSpeedingWindowId" }, "activeFrom": "…01:03:34.765Z", "duration": "00:00:13.32" },\n' +
            '  { "rule": { "id": "RuleGpsSpeedingWindowId" }, "activeFrom": "…01:04:26.765Z", "duration": "00:00:12.18" },\n' +
            '  { "rule": { "id": "aDm8jJ7rv1EeTx7Gjq3wTiw" }, "activeFrom": "2026-11-18T19:01:08Z", "duration": "23.06:23:49" }\n' +
            "]\n// the last one is a custom rule open since 18 Nov: it spans weeks, not this trip",
        },
        {
          type: "tool",
          server: "geotab",
          name: "ExecuteMultiCall",
          args: {
            database: "demo_vegas",
            calls: [
              { method: "Get", params: { typeName: "ExceptionEvent", search: { ruleSearch: { id: "RuleAccidentId" }, fromDate: "2026-11-12T00:00:00Z", toDate: "2026-12-12T23:59:59Z" } } },
              { method: "Get", params: { typeName: "ExceptionEvent", search: { ruleSearch: { id: "RuleEnhancedMajorCollisionId" }, fromDate: "2026-11-12T00:00:00Z", toDate: "2026-12-12T23:59:59Z" } } },
              { method: "Get", params: { typeName: "ExceptionEvent", search: { ruleSearch: { id: "RuleEnhancedMinorCollisionId" }, fromDate: "2026-11-12T00:00:00Z", toDate: "2026-12-12T23:59:59Z" } } },
            ],
          },
          summary: "0 collision detections anywhere in the fleet, last 30 days",
          result: '{ "result": [ [], [], [] ] }',
        },
        {
          type: "assistant",
          text:
            "Here's the trip stretch by stretch, in local time on Thu 10 Dec. Each stop and turn comes straight from the log; " +
            "the street names are my reading of the coordinates, so check the note after the list.\n\n" +
            "1. **16:43:45–16:47** · Pulls out of a lot just west of N Decatur Blvd, north of Ann Rd (36.2726, −115.2091), and crawls through it for three minutes.\n" +
            "2. **16:47–16:54** · Southbound on N Decatur Blvd, posted 45 mph. Stopped 64 s at Ann Rd (16:48), then up to 87 km/h (54 mph) past Craig Rd and Cheyenne Ave.\n" +
            "3. **16:54–16:55:34** · Stopped 95 s at a signal where the route leaves Decatur (36.2135, −115.2081).\n" +
            "4. **16:55:35–16:59:44** · Southeast toward downtown on what reads as Rancho Dr. The trip's top speed is here: 88 km/h (55 mph) at 16:56:35. Short stops at 16:57:00 (24 s) and 16:57:51.\n" +
            "5. **16:59:44–17:01:58** · The posted limit drops to 35 mph. GPS-speeding windows at 16:59:44 and 17:00:33, and the trip's **one posted-speed exception, 17:00:56–17:01:23**: 77–79 km/h (48–49 mph) between (36.1761, −115.1748) and (36.1713, −115.1727).\n" +
            "6. **17:01:58–17:05:40** · Stopped 53 s, then east into downtown on a 25 mph street: three signal stops (8 s, 17 s, 29 s) and two short GPS-speeding windows at 17:03:35 and 17:04:27 (59–70 km/h, 37–43 mph).\n" +
            "7. **17:05:40–17:07:31** · Turns off and creeps into a lot; the trip ends downtown at (36.1659, −115.1584).\n\n" +
            "No collision rule fired for this vehicle, or anywhere in the fleet, in the last 30 days, so nothing in the data marks an impact on this trip. " +
            "The trip has no driver either (`UnknownDriverId`): it shows where the vehicle went, not who was driving.\n\n" +
            "**About the street names:** the GPS log is coordinates only. The names above are my reading of them against the street grid, " +
            "not a lookup. Next I can match every point to a named road in Geotab's own road map.",
        },
      ],
      choices: [
        { label: "🗺️ Show me the route on a map", say: "Show me the route on a map.", next: "ep-roadlog-map" },
        { label: "📍 Match every point to a real road", say: "Can you look up the actual street for each point instead of reading the coordinates?", next: "ep-roadlog-addresses" },
        { label: "📄 Package it for the investigator", say: "Package this up so I can send it to the investigator.", next: "ep-roadlog-packet" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep-roadlog-map": {
      id: "ep-roadlog-map",
      title: "Road log · Route map",
      db: "demo_vegas",
      events: [
        roadLogMap(),
        {
          type: "assistant",
          text:
            "The blue line joins 86 of the logged points, exactly as recorded (repeats while parked are left out). North Las Vegas is at the top and downtown at the bottom right. " +
            "The orange stretch roughly marks the posted-speed exception (17:00:56–17:01:23): it joins the logged points from 17:00:58 to 17:01:24, the nearest ones the log has.\n\n" +
            "Two cautions for anyone reading this as evidence. The line joins points with straight segments, so between two points it shows " +
            "where the vehicle could have been, not where it was. And the grid behind the line is drawn for orientation; the coordinates are the record.",
        },
      ],
      choices: [
        { label: "📍 Match every point to a real road", say: "Can you look up the actual street for each point instead of reading the coordinates?", next: "ep-roadlog-addresses" },
        { label: "📄 Package it for the investigator", say: "Package this up so I can send it to the investigator.", next: "ep-roadlog-packet" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep-roadlog-addresses": {
      id: "ep-roadlog-addresses",
      title: "Road log · Match each point to a road",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "MyGeotab has a reverse geocoder for exactly this, `GetAddresses`. I'll send it the 20 points that mark each stop, turn and limit change, in one batch.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "ExecuteMultiCall",
          args: {
            database: "demo_vegas",
            calls: [{
              method: "GetAddresses",
              params: {
                coordinates: [
                  { x: -115.209114, y: 36.2725906 }, { x: -115.206909, y: 36.2700539 }, { x: -115.207191, y: 36.2634239 },
                  "… 17 more",
                ],
                movingAddresses: true,
              },
            }],
          },
          summary: "refused · GetAddresses is not a tool on this connector",
          result:
            '{ "error": { "code": -32001,\n' +
            "  \"message\": \"Method 'GetAddresses' at index 0 is not a registered tool on this server; use one of the tools listed by this server\",\n" +
            '  "data": { "http_status": 403, "reason": "forbidden" } } }',
        },
        {
          type: "assistant",
          text:
            "Refused: the connector only runs the methods it registers, and the address lookup isn't one of them today. " +
            "The Geotab data agent is the other route, so I'll ask it.",
        },
        dataAgentTimeout({
          database: "demo_vegas",
          prompt: "What is the street address of the stop point of trip b7EA1E of vehicle Demo - 40?" + AGENT_NOTRACK,
          summary: "timed out at 60 s · outcome unknown",
        }),
        {
          type: "assistant",
          text:
            "That timed out. The warehouse behind the agent has no address table, so asking for an \"address\" sends it hunting for one. " +
            "What it does have is a road map, so I'll ask for the nearest named road for each logged point instead.\n\n" +
            "The whole 24-minute trip in one call is too much for the 60-second limit, so I'll go a few minutes at a time.",
        },
        dataAgent({
          database: "demo_vegas", heavy: true,
          prompt: "For each GPS log record of vehicle Demo - 40 between 2026-12-11 00:43:45 and 00:52:00 UTC, reverse geocode the point to the nearest street name, and return the UTC timestamp, speed, street name and distance to the street in meters, ordered by time." + AGENT_NOTRACK,
          summary: "49 points · a parking lot, then N Decatur Blvd",
          sql:
            "WITH t_device AS (\n    SELECT DeviceId, ANY_VALUE(DeviceName) AS DeviceName\n      FROM `LatestVehicleMetadata`\n     WHERE DeviceName = 'Demo - 40'\n     GROUP BY DeviceId\n)\n" +
            ", t_gps AS (\n    SELECT t_g.DeviceId, t_d.DeviceName, t_g.Id, t_g.UTC_GpsTimestamp, t_g.Speed, t_g.GeoPoint\n      FROM `GpsLogs` t_g\n      JOIN t_device t_d ON t_g.DeviceId = t_d.DeviceId\n" +
            "     WHERE t_g.GpsDateTime >= DATETIME('2026-12-10 00:00:00') AND t_g.GpsDateTime < DATETIME('2026-12-13 00:00:00')\n" +
            "       AND t_g.UTC_GpsTimestamp >= TIMESTAMP('2026-12-11 00:43:45') AND t_g.UTC_GpsTimestamp <= TIMESTAMP('2026-12-11 00:52:00')\n)\n" +
            ", t_nearest AS (\n    SELECT t_g.DeviceId, t_g.Id, t_bm.RoadName, ST_DISTANCE(t_g.GeoPoint, t_bm.Geography) AS Distance_to_street_m\n      FROM t_gps t_g\n" +
            "      JOIN `BaseMap` t_bm ON ST_DWITHIN(t_g.GeoPoint, t_bm.Geography, 100)\n     WHERE t_bm.RoadName IS NOT NULL\n" +
            "    QUALIFY ROW_NUMBER() OVER (PARTITION BY t_g.DeviceId, t_g.Id ORDER BY ST_DISTANCE(t_g.GeoPoint, t_bm.Geography)) = 1\n)\n" +
            "SELECT t_g.DeviceName, t_g.UTC_GpsTimestamp AS UTC_timestamp, t_g.Speed, t_n.RoadName AS Street_name\n     , ROUND(t_n.Distance_to_street_m, 1) AS Distance_to_street_m\n" +
            "  FROM t_gps t_g\n  LEFT JOIN t_nearest t_n ON t_g.DeviceId = t_n.DeviceId AND t_g.Id = t_n.Id\n ORDER BY t_g.UTC_GpsTimestamp",
          rowCount: 49,
          columns: [{ name: "DeviceName", kind: "text" }, { name: "UTC_TIMESTAMP", kind: "instant" }, { name: "Speed", kind: "number" }, { name: "Street_name", kind: "text" }, { name: "Distance_to_street_m", kind: "number" }],
          preview: [
            { DeviceName: "Demo - 40", UTC_TIMESTAMP: "2026-12-11T00:43:45.060000+00:00", Speed: 0, Street_name: null, Distance_to_street_m: null },
            { DeviceName: "Demo - 40", UTC_TIMESTAMP: "2026-12-11T00:45:17.060000+00:00", Speed: 22, Street_name: "Drifting Creek Avenue", Distance_to_street_m: 78.0 },
            { DeviceName: "Demo - 40", UTC_TIMESTAMP: "2026-12-11T00:45:53.060000+00:00", Speed: 18, Street_name: "North Decatur Boulevard", Distance_to_street_m: 87.1 },
            { DeviceName: "Demo - 40", UTC_TIMESTAMP: "2026-12-11T00:47:22.060000+00:00", Speed: 37, Street_name: "North Decatur Boulevard", Distance_to_street_m: 1.5 },
            { DeviceName: "Demo - 40", UTC_TIMESTAMP: "2026-12-11T00:51:48.060000+00:00", Speed: 76, Street_name: "North Decatur Boulevard", Distance_to_street_m: 0.3 },
          ],
        }),
        dataAgent({
          database: "demo_vegas", heavy: true,
          prompt: "Using the road base map (not the snapped table), for each GPS log record of vehicle Demo - 40 between 2026-12-11 00:52:00 and 00:59:00 UTC, find the nearest named road within 100 meters and return the UTC timestamp, speed, road name and distance to the road in meters, ordered by time." + AGENT_NOTRACK,
          summary: "37 points · N Decatur Blvd, then N Rancho Dr from 16:55:44",
          sql:
            "WITH t_device AS (\n    SELECT DISTINCT DeviceId\n      FROM `LatestVehicleMetadata`\n     WHERE DeviceName = 'Demo - 40'\n)\n" +
            ", t_gps AS (\n    SELECT g.DeviceId, g.Id AS GpsId, g.UTC_GpsTimestamp, g.Speed, g.GeoPoint\n      FROM `GpsLogs` g\n      JOIN t_device d ON g.DeviceId = d.DeviceId\n" +
            "     WHERE g.GpsDateTime >= DATETIME('2026-12-10 00:00:00') AND g.GpsDateTime < DATETIME('2026-12-12 23:59:59')\n" +
            "       AND g.UTC_GpsTimestamp >= TIMESTAMP('2026-12-11 00:52:00') AND g.UTC_GpsTimestamp <= TIMESTAMP('2026-12-11 00:59:00')\n       AND g.GeoPoint IS NOT NULL\n)\n" +
            "SELECT t_g.UTC_GpsTimestamp AS UTC_timestamp, t_g.Speed AS Speed, t_bm.RoadName AS Road_name\n     , ROUND(ST_DISTANCE(t_g.GeoPoint, t_bm.Geography), 1) AS Distance_to_road_meters\n" +
            "  FROM t_gps t_g\n  JOIN `BaseMap` t_bm ON ST_DWITHIN(t_g.GeoPoint, t_bm.Geography, 100)\n WHERE t_bm.RoadName IS NOT NULL AND t_bm.RoadName != ''\n" +
            "QUALIFY ROW_NUMBER() OVER (PARTITION BY t_g.DeviceId, t_g.GpsId, t_g.UTC_GpsTimestamp ORDER BY ST_DISTANCE(t_g.GeoPoint, t_bm.Geography), t_bm.EdgeId) = 1\n ORDER BY UTC_timestamp",
          rowCount: 37,
          columns: [{ name: "UTC_TIMESTAMP", kind: "instant" }, { name: "Speed", kind: "number" }, { name: "Road_name", kind: "text" }, { name: "Distance_to_road_meters", kind: "number" }],
          preview: [
            { UTC_TIMESTAMP: "2026-12-11T00:52:06.060000+00:00", Speed: 63, Road_name: "North Decatur Boulevard", Distance_to_road_meters: 8.3 },
            { UTC_TIMESTAMP: "2026-12-11T00:55:34.060000+00:00", Speed: 0, Road_name: "North Decatur Boulevard", Distance_to_road_meters: 1.5 },
            { UTC_TIMESTAMP: "2026-12-11T00:55:44.060000+00:00", Speed: 29, Road_name: "North Rancho Drive", Distance_to_road_meters: 7.3 },
            { UTC_TIMESTAMP: "2026-12-11T00:56:03.060000+00:00", Speed: 65, Road_name: "North Rancho Drive", Distance_to_road_meters: 8.1 },
            { UTC_TIMESTAMP: "2026-12-11T00:58:21.060000+00:00", Speed: 76, Road_name: "North Rancho Drive", Distance_to_road_meters: 4.2 },
          ],
        }),
        dataAgent({
          database: "demo_vegas", heavy: true,
          prompt: "For each GPS log record of vehicle Demo - 40 between 2026-12-11 00:59:00 and 01:02:00 UTC, reverse geocode the point to the nearest street name, and return the UTC timestamp, speed, street name and distance to the street in meters, ordered by time." + AGENT_NOTRACK,
          summary: "18 points · N Rancho Dr, S Rancho Dr from 17:01:16",
          sql:
            "WITH t_device AS (\n    SELECT DISTINCT DeviceId, DeviceName\n      FROM `LatestVehicleMetadata`\n     WHERE DeviceName = 'Demo - 40'\n)\n" +
            ", t_gps AS (\n    SELECT g.DeviceId, d.DeviceName, g.Id AS GpsId, g.UTC_GpsTimestamp, g.Speed, g.GeoPoint\n      FROM `GpsLogs` g\n      JOIN t_device d ON g.DeviceId = d.DeviceId\n" +
            "     WHERE g.GpsDateTime >= DATETIME('2026-12-10 00:00:00') AND g.GpsDateTime < DATETIME('2026-12-13 00:00:00')\n" +
            "       AND g.UTC_GpsTimestamp >= TIMESTAMP('2026-12-11 00:59:00 UTC') AND g.UTC_GpsTimestamp <= TIMESTAMP('2026-12-11 01:02:00 UTC')\n       AND g.GeoPoint IS NOT NULL\n)\n" +
            ", t_candidates AS (\n    SELECT t_g.DeviceId, t_g.DeviceName, t_g.GpsId, t_g.UTC_GpsTimestamp, t_g.Speed, t_bm.RoadName\n         , ST_DISTANCE(t_g.GeoPoint, t_bm.Geography) AS Distance_to_street_m\n" +
            "      FROM t_gps t_g\n      JOIN `BaseMap` t_bm ON ST_DWITHIN(t_g.GeoPoint, t_bm.Geography, 500)\n     WHERE t_bm.RoadName IS NOT NULL\n)\n" +
            "SELECT DeviceName, UTC_GpsTimestamp AS UTC_timestamp, Speed, RoadName AS Street_name, ROUND(Distance_to_street_m, 1) AS Distance_to_street_m\n  FROM t_candidates\n" +
            "QUALIFY ROW_NUMBER() OVER (PARTITION BY DeviceId, GpsId ORDER BY Distance_to_street_m ASC, RoadName) = 1\n ORDER BY UTC_timestamp",
          rowCount: 18,
          columns: [{ name: "DeviceName", kind: "text" }, { name: "UTC_TIMESTAMP", kind: "instant" }, { name: "Speed", kind: "number" }, { name: "Street_name", kind: "text" }, { name: "Distance_to_street_m", kind: "number" }],
          preview: [
            { DeviceName: "Demo - 40", UTC_TIMESTAMP: "2026-12-11T00:59:31.060000+00:00", Speed: 72, Street_name: "North Rancho Drive", Distance_to_street_m: 4.3 },
            { DeviceName: "Demo - 40", UTC_TIMESTAMP: "2026-12-11T01:00:58.060000+00:00", Speed: 77, Street_name: "North Rancho Drive", Distance_to_street_m: 2.3 },
            { DeviceName: "Demo - 40", UTC_TIMESTAMP: "2026-12-11T01:01:10.060000+00:00", Speed: 79, Street_name: "North Rancho Drive", Distance_to_street_m: 3.2 },
            { DeviceName: "Demo - 40", UTC_TIMESTAMP: "2026-12-11T01:01:16.060000+00:00", Speed: 79, Street_name: "South Rancho Drive", Distance_to_street_m: 3.7 },
            { DeviceName: "Demo - 40", UTC_TIMESTAMP: "2026-12-11T01:01:58.060000+00:00", Speed: 0, Street_name: "South Rancho Drive", Distance_to_street_m: 8.3 },
          ],
        }),
        dataAgent({
          database: "demo_vegas", heavy: true,
          prompt: "Using the road base map (not the snapped table), for each GPS log record of vehicle Demo - 40 between 2026-12-11 01:02:00 and 01:07:32 UTC, find the nearest named road within 100 meters and return the UTC timestamp, speed, road name and distance to the road in meters, ordered by time." + AGENT_NOTRACK,
          summary: "46 points · Alta Dr, W Bonneville Ave, Las Vegas Premium Outlets Dr",
          sql:
            "WITH t_device AS (\n    SELECT DISTINCT DeviceId\n      FROM `LatestVehicleMetadata`\n     WHERE DeviceName = 'Demo - 40'\n)\n" +
            ", t_gps AS (\n    SELECT g.Id, g.DeviceId, g.UTC_GpsTimestamp, g.Speed, g.GeoPoint\n      FROM `GpsLogs` g\n      JOIN t_device d ON g.DeviceId = d.DeviceId\n" +
            "     WHERE g.GpsDateTime >= DATETIME('2026-12-10 00:00:00') AND g.GpsDateTime < DATETIME('2026-12-13 00:00:00')\n" +
            "       AND g.UTC_GpsTimestamp >= TIMESTAMP('2026-12-11 01:02:00') AND g.UTC_GpsTimestamp <= TIMESTAMP('2026-12-11 01:07:32')\n       AND g.GeoPoint IS NOT NULL\n)\n" +
            "SELECT t_g.UTC_GpsTimestamp AS UTC_timestamp, t_g.Speed AS Speed, t_bm.RoadName AS Road_name\n     , ROUND(ST_DISTANCE(t_g.GeoPoint, t_bm.Geography), 1) AS Distance_to_road_meters\n" +
            "  FROM t_gps t_g\n  JOIN `BaseMap` t_bm ON ST_DWITHIN(t_bm.Geography, t_g.GeoPoint, 100)\n WHERE t_bm.RoadName IS NOT NULL\n" +
            "QUALIFY ROW_NUMBER() OVER (PARTITION BY t_g.Id, t_g.DeviceId, t_g.UTC_GpsTimestamp ORDER BY ST_DISTANCE(t_g.GeoPoint, t_bm.Geography), t_bm.EdgeId) = 1\n ORDER BY UTC_timestamp",
          rowCount: 46,
          columns: [{ name: "UTC_TIMESTAMP", kind: "instant" }, { name: "Speed", kind: "number" }, { name: "Road_name", kind: "text" }, { name: "Distance_to_road_meters", kind: "number" }],
          preview: [
            { UTC_TIMESTAMP: "2026-12-11T01:02:50.060000+00:00", Speed: 0, Road_name: "South Rancho Drive", Distance_to_road_meters: 8.3 },
            { UTC_TIMESTAMP: "2026-12-11T01:02:57.060000+00:00", Speed: 39, Road_name: "Alta Drive", Distance_to_road_meters: 2.9 },
            { UTC_TIMESTAMP: "2026-12-11T01:04:36.060000+00:00", Speed: 70, Road_name: "Alta Drive", Distance_to_road_meters: 3.5 },
            { UTC_TIMESTAMP: "2026-12-11T01:05:26.060000+00:00", Speed: 52, Road_name: "West Bonneville Avenue", Distance_to_road_meters: 0.2 },
            { UTC_TIMESTAMP: "2026-12-11T01:05:54.060000+00:00", Speed: 15, Road_name: "Las Vegas Premium Outlets Drive", Distance_to_road_meters: 6.1 },
            { UTC_TIMESTAMP: "2026-12-11T01:07:31.060000+00:00", Speed: 0, Road_name: "West Bonneville Avenue", Distance_to_road_meters: 31.3 },
          ],
        }),
        {
          type: "assistant",
          text:
            "The four calls returned 150 rows. That isn't a check against the 152 points from `LogRecord`: the warehouse is a separate copy of the log, " +
            "and three of the calls keep only points with a named road nearby (within 100 m; 500 m in the third). " +
            "Grouping consecutive points on the same road gives the trip road by road, in local time:\n\n" +
            RL.roads.map(function (r, i) {
              return (i + 1) + ". **" + r.from + "–" + r.to + "** · " + r.road + " · " + r.points + " points, up to " + r.maxKmh + " km/h · " + r.distM + " from the road" +
                (r.crossing ? " · includes 1 point at " + r.crossing.at + " nearest " + r.crossing.road + " (a crossing)" : "");
            }).join("\n") + "\n\n" +
            "That fits the N Decatur Blvd and Rancho Dr reading and names the last leg: east on Alta Dr and W Bonneville Ave, ending in the lot off Las Vegas Premium Outlets Drive. " +
            "The posted-speed exception (17:00:56–17:01:23) is on Rancho Dr where its name changes: its first points are nearest North Rancho Drive, its last (from 17:01:16) nearest South Rancho Drive.\n\n" +
            "Read it as **the nearest named road, not proof of the road driven**. The distance is proximity, not confidence: it says how close the point is to that road, " +
            "not that the vehicle was on it. Points in a parking lot match a street 60–90 m away, and at a junction or a name change two roads can be a few meters apart. " +
            "The two crossings in the list are single points nearest a cross street; I kept them in the stretch they sit in, and they don't mark a turn.",
        },
      ],
      choices: [
        { label: "📄 Package it for the investigator", say: "Package this up for the investigator, with the roads and a map link on every key point.", next: "ep-roadlog-packet" },
        { label: "🗺️ Show me the route on a map", say: "Show me the route on a map.", next: "ep-roadlog-map" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep-roadlog-packet": {
      id: "ep-roadlog-packet",
      title: "Road log · Investigator packet",
      db: "demo_vegas",
      events: [
        {
          type: "chart",
          title: "Top speed on each stretch · mph (posted limit in brackets)",
          bars: bars(RL.stretches, "label", "mph"),
        },
        {
          type: "assistant",
          text:
            "Here's a summary you can attach to your reply, followed by the key points with a map link on each.\n\n" +
            "**Vehicle trip record: Demo - 40, Thursday 10 Dec 2026**\n\n" +
            "- **Source:** MyGeotab database demo_vegas, device b28, read through the Geotab MCP connector on 12 Dec 2026.\n" +
            "- **Trip:** 16:43:45–17:07:31 PST (00:43:45–01:07:31 UTC on 11 Dec), 14.5 km (9.0 mi), top speed 88 km/h (55 mph).\n" +
            "- **Route:** 152 GPS points in the log. The key points are listed below; all 152 are in MyGeotab's Log Data export for the same window (see the last line).\n" +
            "- **Speed rules:** one posted-speed exception, 17:00:56–17:01:23, 48–49 mph where 35 is posted, and four short GPS-speeding windows. " +
            "Top speeds of 54–55 mph on the 45 mph stretches didn't trigger the posted-speed rule.\n" +
            "- **Collision detection:** no accident or collision rule fired.\n" +
            "- **Limits of this data:** raw GPS, not snapped to roads. Points are 1 to 70 s apart, so positions between them are interpolated. " +
            "No driver is identified on the trip. Each point's street is the nearest named road in Geotab's road map, with its distance to that road. That's proximity, not proof of the road driven (points in parking lots sit 60–90 m from a road); the map links let anyone check it.\n\n" +
            "Before you send it, also export the same window from MyGeotab's Log Data report. That export is the official record; this summary is the readable version of it.",
        },
        {
          type: "assistant",
          text:
            "**Key points** (local time · logged speed · coordinates, each a map link)\n\n" +
            roadLogKeyPoints([
              "start, in a lot west of N Decatur Blvd",
              "stopped 64 s on N Decatur Blvd at Ann Rd",
              "stopped 95 s on N Decatur Blvd, then onto N Rancho Dr",
              "N Rancho Dr, trip top speed, 55 mph in a 45",
              "N Rancho Dr, posted limit drops to 35 mph",
              "N Rancho Dr, inside the posted-speed exception (17:00:56–17:01:23)",
              "S Rancho Dr, end of the exception stretch",
              "stopped 53 s on S Rancho Dr, then east on Alta Dr",
              "trip ends in the lot off Las Vegas Premium Outlets Dr",
            ]),
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Trips History lists the two ends. The GPS log has the roads between them."] },
      ],
      choices: [
        { label: "🗺️ Show me the route on a map", say: "Show me the route on a map.", next: "ep-roadlog-map" },
        { label: "🛣️ Check posted limits on another vehicle", say: "A driver is disputing a speeding flag on Demo - 01. Pull the posted road speed along its actual route so we can coach on facts, not memory.", next: "ep10-postedspeed" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ----------------------------------------------------- ep12 · why-investigation loop */
    "ep12-investigate": {
      id: "ep12-investigate",
      title: "Ep12 · Investigation loop",
      db: "demo_spain",
      events: [
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "FaultData", search: { deviceSearch: { id: "b6" }, fromDate: "…30 days ago", toDate: "now" } },
          summary: "Demo - 08 — 14 faults in 30 days, 9 of them the same code",
          result:
            '[\n  { "diagnostic": "DeviceHasBeenUnpluggedId", "count": 9 },\n' +
            '  { "diagnostic": "GpsAntennaShortCircuitId", "count": 3 },\n' +
            '  { "diagnostic": "AllPowerRemovedId", "count": 2 }\n]',
        },
        {
          type: "assistant",
          text:
            "Before I read anything into that, let me check if it's just exposure — a van on the road more will naturally rack up more faults. Pulling its mileage against the fleet average.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Trip", search: { deviceSearch: { id: "b6" }, fromDate: "…30 days ago", toDate: "now" } },
          summary: "Demo - 08 — 2,140 mi in 30 days vs. fleet avg 5,800 mi",
          result: '{ "device": "Demo - 08", "distance_mi": 2140, "fleetAvg_mi": 5800 }',
        },
        {
          type: "assistant",
          text:
            "Opposite of what I expected — Demo - 08 has driven less than a third of the fleet average this month. Fewer miles but more faults rules exposure out, if anything.\n\n" +
            "Next guess: harsh driving forcing false positives on engine sensors. Let me check its exception events.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "ExceptionEvent", search: { deviceSearch: { id: "b6" }, ruleSearch: { id: "HarshBrakingId" }, fromDate: "…30 days ago", toDate: "now" } },
          summary: "Demo - 08 — 3 harsh-braking events in 30 days (fleet avg: 2.5)",
          result: '{ "device": "Demo - 08", "harshEvents": 3, "fleetAvg": 2.5 }',
        },
        {
          type: "assistant",
          text:
            "That's a wash too — close to fleet average, nothing pointing to rough handling. So it's not driver behavior either.\n\n" +
            "Back to the fault breakdown: 9 of the 14 are the exact same code, device unplugged. Let me pull the dates and see if they cluster.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "FaultData", search: { deviceSearch: { id: "b6" }, diagnosticSearch: { id: "DeviceHasBeenUnpluggedId" }, fromDate: "…30 days ago", toDate: "now" } },
          summary: "all 9 dated after 22 May — none before",
          result:
            '[\n  { "dateTime": "2026-05-22T…" }, { "dateTime": "2026-05-24T…" }, { "dateTime": "2026-05-29T…" },\n' +
            '  { "dateTime": "2026-06-02T…" }, "… 5 more, all after 22 May" ]',
        },
        {
          type: "assistant",
          text:
            "There it is — all 9 \"device unplugged\" faults start on May 22nd, none before. That's not random wear, that's one point in time where something changed. Looks like a loose power connector or harness — an intermittent disconnect, not nine separate unrelated incidents.\n\n" +
            "So it took three rounds to get here: not exposure, not the driver, just one connector since one date. Worth having the shop check the harness rather than chasing each fault individually.",
        },
      ],
      choices: [
        {
          label: "📧 Fault → email garage → book service",
          say:
            "Pull Demo - 08's fault details, draft an email to the garage about the loose power connector, and put a tentative service slot on my calendar for tomorrow morning.",
          next: "ep5-answer",
        },
        { label: "🔧 Now triage the rest of the fleet", say: "Now show me the maintenance worklist for this fleet.", next: "ep8-maintenance" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------------------ ep-dispatch · closest vehicle */
    "ep-dispatch": {
      id: "ep-dispatch",
      title: "Ep-Dispatch · Closest available vehicle",
      db: "demo_vegas",
      events: [
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "DeviceStatusInfo", propertySelector: { fields: ["device", "latitude", "longitude", "speed", "isDriving"] }, resultsLimit: 50 },
          summary: "50 live positions · 21 driving, 29 parked right now",
          result:
            '[\n  { "device": { "id": "b1" },  "name": "Demo - 01", "latitude": 36.1662, "longitude": -115.1689, "speed": 59,  "isDriving": true  },\n' +
            '  { "device": { "id": "b2D" }, "name": "Demo - 45", "latitude": 36.1661, "longitude": -115.1577, "speed": 0,   "isDriving": false },\n' +
            '  { "device": { "id": "b32" }, "name": "Demo - 50", "latitude": 36.1659, "longitude": -115.1584, "speed": 0,   "isDriving": false },\n' +
            '  … (47 more)\n]',
        },
        {
          type: "assistant",
          text:
            "Pulled live positions for the whole fleet rather than just guessing.\n\n" +
            "Demo - 45 is closest — about 1.0 mile from downtown — and it's parked, so it's actually free. Demo - 50 is a close second at 1.1 miles, also parked. Demo - 01 is nearer than most but already driving at 59 mph, so closest isn't the same as available — it's out.\n\n" +
            "Both candidates' positions are seconds old (last ping ~20s before this query), so dispatch off the live fix, not a cached map.",
        },
      ],
      choices: [
        { label: "📊 Show distances as a chart", say: "Show me each vehicle's distance from the job as a chart.", next: "ep-dispatch-chart" },
        { label: "🗺️ Show me on a map", say: "Show me where these vehicles are on a map.", next: "ep-dispatch-map" },
        { label: "🚐 Dispatch Demo - 45", say: "Send Demo - 45 to the job.", next: "ep-dispatch-send-45" },
        { label: "🚐 Dispatch Demo - 50 instead", say: "Actually, send Demo - 50 to the job.", next: "ep-dispatch-send-50" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep-dispatch-send-45": {
      id: "ep-dispatch-send-45",
      title: "Ep-Dispatch · Dispatch Demo - 45",
      db: "demo_vegas",
      events: [
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_vegas", typeName: "Trip", entity: { device: "Demo - 45", note: "Dispatched to downtown job" } },
          summary: "Job assigned to Demo - 45",
          write: true,
          result: '{ "result": "Tripb…dispatch-45" }',
        },
        {
          type: "assistant",
          text: "Demo - 45 is dispatched — the closest free unit, about 1.0 mile out. Demo - 50 stays available as backup.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Dispatch off the live fix, not a cached map."] },
      ],
      choices: [
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "ep-dispatch-send-50": {
      id: "ep-dispatch-send-50",
      title: "Ep-Dispatch · Dispatch Demo - 50",
      db: "demo_vegas",
      events: [
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_vegas", typeName: "Trip", entity: { device: "Demo - 50", note: "Dispatched to downtown job" } },
          summary: "Job assigned to Demo - 50",
          write: true,
          result: '{ "result": "Tripb…dispatch-50" }',
        },
        {
          type: "assistant",
          text: "Demo - 50 is dispatched — 1.1 miles out and free. Noted that Demo - 45 was the closer option if you need a faster ETA next time.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Dispatch off the live fix, not a cached map."] },
      ],
      choices: [
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------------------ ep-dispatch-map · live positions map */
    "ep-dispatch-map": {
      id: "ep-dispatch-map",
      title: "Ep-Dispatch · Live positions map",
      events: [
        {
          type: "map",
          title: "Live positions vs. the job · downtown Las Vegas",
          mapStyle: "vegas",
          summary: "Closest free units are one to two downtown blocks from the job",
          areas: [
            { kind: "industrial", x: 8, y: 10, w: 14, h: 14, rx: 1, rotate: -11 },
            { kind: "block", x: 25, y: 12, w: 13, h: 12, rx: 1, rotate: -11 },
            { kind: "block", x: 43, y: 8, w: 14, h: 14, rx: 1, rotate: -11 },
            { kind: "lot", x: 61, y: 11, w: 15, h: 12, rx: 1, rotate: -11 },
            { kind: "block", x: 16, y: 36, w: 14, h: 12, rx: 1, rotate: -11 },
            { kind: "block", x: 35, y: 34, w: 12, h: 11, rx: 1, rotate: -11 },
            { kind: "park", x: 54, y: 35, w: 15, h: 12, rx: 2, rotate: -11 },
            { kind: "block", x: 73, y: 34, w: 12, h: 12, rx: 1, rotate: -11 },
            { kind: "lot", x: 19, y: 62, w: 15, h: 12, rx: 1, rotate: -11 },
            { kind: "block", x: 39, y: 61, w: 13, h: 12, rx: 1, rotate: -11 },
            { kind: "block", x: 58, y: 60, w: 13, h: 12, rx: 1, rotate: -11 },
            { kind: "industrial", x: 77, y: 61, w: 13, h: 12, rx: 1, rotate: -11 },
          ],
          roads: [
            { kind: "highway", d: "M6 82 C22 76, 36 68, 50 58 S78 34, 96 28", label: "I‑515", labelX: 18, labelY: 75, labelRotate: -19 },
            { kind: "arterial", d: "M8 65 C24 58, 36 53, 50 48 S76 37, 94 31", label: "Fremont St", labelX: 26, labelY: 57, labelRotate: -18 },
            { kind: "arterial", d: "M14 34 C32 39, 43 43, 50 48 S64 61, 78 80", label: "Las Vegas Blvd", labelX: 33, labelY: 41, labelRotate: 31 },
            { kind: "local", d: "M75 6 C73 25, 72 44, 74 66 S77 86, 79 97" },
            { kind: "local", d: "M5 44 C24 45, 40 45, 62 40 S83 32, 98 36" },
            { kind: "local", d: "M25 18 C37 30, 44 39, 50 48 S62 66, 72 86" },
            { kind: "local", d: "M12 22 C29 27, 44 31, 64 27 S83 24, 96 27" },
            { kind: "local", d: "M20 90 C34 78, 43 68, 50 58 S65 42, 82 20" },
          ],
          intersections: [
            { x: 50, y: 48, r: 1.45 },
            { x: 36, y: 58, r: 1.05 },
            { x: 64, y: 39, r: 1.05 },
            { x: 74, y: 66, r: 0.95, kind: "minor" },
          ],
          pins: [
            { label: "Job site", x: 50, y: 48, status: "target" },
            { label: "Demo - 45", x: 36, y: 58, status: "free", value: 1.0 },
            { label: "Demo - 50", x: 64, y: 39, status: "free", value: 1.1 },
            { label: "Demo - 01 busy", x: 74, y: 66, status: "busy", value: 1.6 },
          ],
        },
        {
          type: "assistant",
          text: "Both free units are tucked right around the job site — Demo - 45 a touch closer, Demo - 50 just over a block further. Demo - 01 is out past them and still moving, so it's not in play.",
        },
      ],
      choices: [
        { label: "🚐 Dispatch Demo - 45", say: "Send Demo - 45 to the job.", next: "ep-dispatch-send-45" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------------------ ep-dispatch-chart · distance chart */
    "ep-dispatch-chart": {
      id: "ep-dispatch-chart",
      title: "Ep-Dispatch · Distance chart",
      events: [
        {
          type: "chart",
          title: "Distance from the job (downtown Las Vegas) · miles",
          bars: [
            { label: "Demo - 45 (free)", value: 1.0 },
            { label: "Demo - 50 (free)", value: 1.1 },
            { label: "Demo - 01 (busy)", value: 1.6 },
          ],
        },
        {
          type: "assistant",
          text: "Demo - 45 and Demo - 50 are both under a mile and a half out and free — either works. Demo - 01 is technically closer but already on a job.",
        },
      ],
      choices: [
        { label: "🚐 Dispatch Demo - 50", say: "Send Demo - 50 to the job.", next: "ep-dispatch-send-50" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------------------ ep-exec · board snapshot */
    "ep-exec": {
      id: "ep-exec",
      title: "Ep-Exec · Board snapshot, both fleets",
      events: [
        {
          type: "system",
          text: "Querying **both** demo databases (Las Vegas and Spain)…",
        },
        {
          type: "assistant",
          text: "Starting with utilization right now — Vegas first.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "DeviceStatusInfo", propertySelector: { fields: ["isDriving"] }, resultsLimit: 50 },
          summary: "21 / 50 driving right now (42%)",
          result: "// 50 records → 21 isDriving:true",
        },
        {
          type: "assistant",
          text: "Vegas is at 42%. Now Spain.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "DeviceStatusInfo", propertySelector: { fields: ["isDriving"] }, resultsLimit: 50 },
          summary: "10 / 50 driving right now (20%)",
          result: "// 50 records → 10 isDriving:true",
        },
        {
          type: "assistant",
          text: "Spain's at 20% — about half Vegas's utilization. Next, safety: exception events this week, Vegas first.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_vegas", typeName: "ExceptionEvent", search: { fromDate: "…7 days ago", toDate: "now" } },
          summary: "4,933 exception events this week",
          result: '{ "result": 4933 }',
        },
        {
          type: "assistant",
          text: "4,933 for Vegas. And Spain's count for the same week.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_spain", typeName: "ExceptionEvent", search: { fromDate: "…7 days ago", toDate: "now" } },
          summary: "1,347 exception events this week",
          result: '{ "result": 1347 }',
        },
        {
          type: "assistant",
          text:
            "Putting both fleets side by side: utilization right now is Vegas 21/50 driving (42%) vs Spain 10/50 (20%). On safety, Vegas logged 4,933 exceptions this week vs Spain's 1,347 — nearly 4x — which lines up with the fleet-wide speeding pattern already flagged.\n\n" +
            "Maintenance flips the other way: Spain logged 599 faults (one Sprinter van, Demo - 08, owns 112 of them) vs Vegas's zero. And on sustainability, both fleets' VINs decode now — Spain's is 30 coaches, 15 heavy trucks/tractors, 5 EV-candidate Sprinter vans, while Vegas is 35 Transit cargo vans and 15 F-150 pickups doing short urban hops. Vegas is actually the stronger EV case on paper; the thing holding it back from that conversation is the speeding, not the hardware.\n\n" +
            "Two fleets, two different failure modes: Vegas's risk is behavioral, Spain's is mechanical and concentrated. Worth briefing the board on each separately since they need different fixes.",
        },
      ],
      choices: [
        { label: "💰 Put dollars on it (ROI case)", say: "Put dollars on this — where is the fleet leaking money and what's recoverable?", next: "ep-roi" },
        { label: "📊 Break that down in charts", say: "Break that down in charts.", next: "ep-exec-chart" },
        { label: "🚦 Drill into Vegas — the behavioral risk", say: "Drill into Vegas first — why is speeding up there?", next: "ep2-answer" },
        { label: "🔧 Drill into Spain — the mechanical risk", say: "Drill into Spain first — what's going on with all those faults?", next: "ep8-maintenance" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------------------ ep-exec-chart · both-fleet charts */
    "ep-exec-chart": {
      id: "ep-exec-chart",
      title: "Ep-Exec · Utilization & exceptions charts",
      events: [
        {
          type: "chart",
          title: "Utilization right now · vehicles driving / 50",
          bars: [
            { label: "Vegas", value: 21 },
            { label: "Spain", value: 10 },
          ],
        },
        {
          type: "chart",
          title: "Exceptions (7d) & faults (7d) · both fleets",
          bars: [
            { label: "Vegas exc.", value: 4933 },
            { label: "Spain exc.", value: 1347 },
            { label: "Spain faults", value: 599 },
            { label: "Vegas faults", value: 0 },
          ],
        },
        {
          type: "assistant",
          text: "Vegas drives more and breaks the rules more; Spain drives less but breaks down more. Same fleet size, opposite risk profile.",
        },
      ],
      choices: [
        { label: "🚦 Drill into Vegas speeding", say: "Drill into Vegas — why is speeding up there?", next: "ep2-answer" },
        { label: "🔧 Drill into Spain faults", say: "Drill into Spain — what's going on with all those faults?", next: "ep8-maintenance" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ------------------------------------------------- ep-dashcam · illustrative clip */
    "ep-dashcam": {
      id: "ep-dashcam",
      title: "Ep-Dashcam · Pull the clip (illustrative)",
      db: "demo_vegas",
      events: [
        {
          type: "tool",
          server: "geotab",
          name: "SearchMedia",
          args: { database: "demo_vegas", deviceId: "b1 (Demo - 01)", fromDate: "18 Jun 00:00", toDate: "18 Jun 23:59", mediaType: "Video" },
          summary: "no media records found",
          result: '{ "result": [] }',
        },
        {
          type: "assistant",
          text:
            "SearchMedia is a real, live tool, but this demo database has no dashcam hardware enrolled, so it genuinely " +
            "comes back empty (Spain's demo DB returns a server error for the same call). I'm not going to fake a result " +
            "for a tool that just told us no.\n\n" +
            "What I can show you is what this review looks like once camera media is connected — flagged clearly below " +
            "as a reconstruction, not a capture.",
        },
        {
          type: "media",
          illustrative: true,
          src: "media/dashcam-demo01-harsh-brake.mp4",
          poster: "media/dashcam-demo01-harsh-brake.jpg",
          caption: "Forward dashcam, Demo - 01 — hard-braking event (illustrative; generation prompt in media/README.md).",
          fallbackText: "No clip generated yet — see media/README.md for the prompt, then drop the file in media/.",
        },
        {
          type: "assistant",
          text:
            "Once footage like this is actually wired up, the ask doesn't change much — *\"pull the clip for that " +
            "speeding flag on Demo - 01\"* — but I'd be able to hand you the moment itself, not just the telemetry. " +
            "Pair it with the posted-speed check: the road tells you the limit, the clip tells you what the driver saw.",
        },
        {
          type: "endcard",
          lines: ["Geotab MCP Connector", "Same connector, once camera media is enrolled — today it's honest about not having any."],
        },
      ],
      choices: [
        { label: "🔔 Set the speed alert anyway", say: "Set up that posted-speed alert across the fleet regardless.", next: "ep2-action" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ===================================================================== */
    /* ===== Sample-prompt scenarios (Safety / Maintenance / Ops / Agentic) = */
    /* ===================================================================== */

    /* ----------------------------------------- safety · riskiest "drivers" */
    "ep-safety-risk": {
      id: "ep-safety-risk",
      title: "Safety · Riskiest drivers this week",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Let me build you a proper Driver Safety Scorecard for the week — first confirming who's actually behind the " +
            "wheel of each vehicle.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "DriverChange", search: { fromDate: "…7 days ago", toDate: "now" }, propertySelector: { fields: ["driver", "device", "dateTime"] }, resultsLimit: 100 },
          summary: "49 of 50 vehicles have an assigned driver on shift this week",
          result:
            '[\n  { "driver": "Marcus Bell", "device": "Demo - 08" },\n' +
            '  { "driver": "Priya Nair", "device": "Demo - 01" },\n' +
            '  { "driver": "Tina Alvarez", "device": "Demo - 22" },\n' +
            '  { "driver": "Sam Whitfield", "device": "Demo - 33" },\n' +
            '  … (49 drivers assigned via Driver ID key fobs)\n]',
        },
        {
          type: "assistant",
          text:
            "Good — Driver ID is on, so I can attribute risk to the person, not just the vehicle. Now scoring each " +
            "driver: I'm asking the data agent to blend their speeding, harsh braking/acceleration/cornering, seatbelt " +
            "and any collision events into one weighted safety score, the same way the Geotab Safety Center does — " +
            "the weights end up in the SQL it returns, so you can check them.",
        },
        dataAgent({
          database: "demo_vegas",
          prompt: "Rank drivers by weighted safety score for the last 7 days. For each, give the score (0-100, higher is safer), total risk events, and the breakdown by event type." + AGENT_NOTRACK,
          summary: "10 riskiest drivers \u00b7 scores 47\u201368 vs fleet avg 78",
          sql: "WITH t_events AS (\n    SELECT DriverId\n         , SUM(EventCount) AS Total_risk_events\n         , SUM(IF(LOWER(RuleName) LIKE '%seat%belt%', EventCount, 0)) AS Seatbelt_events\n         , SUM(IF(LOWER(RuleName) LIKE '%speeding%', EventCount, 0)) AS Speeding_events\n         , SUM(IF(LOWER(RuleName) LIKE '%harsh%brak%', EventCount, 0)) AS Harsh_braking_events\n         , SUM(IF(LOWER(RuleName) LIKE '%harsh%corner%', EventCount, 0)) AS Harsh_cornering_events\n         , SUM(IF(LOWER(RuleName) LIKE '%harsh%accel%', EventCount, 0)) AS Harsh_acceleration_events\n         , SUM(IF(LOWER(RuleName) NOT LIKE '%seat%belt%'\n                   AND LOWER(RuleName) NOT LIKE '%speeding%'\n                   AND LOWER(RuleName) NOT LIKE '%harsh%brak%'\n                   AND LOWER(RuleName) NOT LIKE '%harsh%corner%'\n                   AND LOWER(RuleName) NOT LIKE '%harsh%accel%', EventCount, 0)) AS Other_events\n      FROM `DriverEvents_Daily`\n     WHERE Local_Date >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)\n       AND Local_Date < CURRENT_DATE()\n       AND (State IS NULL OR State = 'ExceptionEventStateValidId')\n     GROUP BY DriverId\n)\n, t_dist AS (\n    SELECT DriverId\n         , SUM(Distance_Km) AS Distance_km\n      FROM `DriverKPI_Daily`\n     WHERE Local_Date >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)\n       AND Local_Date < CURRENT_DATE()\n     GROUP BY DriverId\n)\n, t_scored AS (\n    SELECT d.DriverId\n         , COALESCE(e.Total_risk_events, 0) AS Total_risk_events\n         , COALESCE(e.Seatbelt_events, 0) AS Seatbelt_events\n         , COALESCE(e.Speeding_events, 0) AS Speeding_events\n         , COALESCE(e.Harsh_braking_events, 0) AS Harsh_braking_events\n         , COALESCE(e.Harsh_cornering_events, 0) AS Harsh_cornering_events\n         , COALESCE(e.Harsh_acceleration_events, 0) AS Harsh_acceleration_events\n         , COALESCE(e.Other_events, 0) AS Other_events\n         , d.Distance_km\n         , (3 * COALESCE(e.Seatbelt_events, 0)\n            + 2 * COALESCE(e.Speeding_events, 0)\n            + 2 * COALESCE(e.Harsh_braking_events, 0)\n            + 1.5 * COALESCE(e.Harsh_cornering_events, 0)\n            + 1 * COALESCE(e.Harsh_acceleration_events, 0)\n            + 1 * COALESCE(e.Other_events, 0)) AS Weighted_events\n      FROM t_dist d\n      LEFT JOIN t_events e\n        ON e.DriverId = d.DriverId\n     WHERE d.Distance_km > 0\n)\nSELECT RANK() OVER (ORDER BY 100 / (1 + SAFE_DIVIDE(Weighted_events, Distance_km) * 100 / 10) DESC) AS Safety_rank\n     , COALESCE(dm.FullName, CONCAT(dm.FirstName, ' ', dm.LastName), dm.DisplayName, s.DriverId) AS Driver_name\n     , ROUND(100 / (1 + SAFE_DIVIDE(s.Weighted_events, s.Distance_km) * 100 / 10), 1) AS Safety_score\n     , s.Total_risk_events\n     , s.Seatbelt_events\n     , s.Speeding_events\n     , s.Harsh_braking_events\n     , s.Harsh_cornering_events\n     , s.Harsh_acceleration_events\n     , s.Other_events\n     , ROUND(s.Distance_km, 1) AS Distance_km\n     , ROUND(s.Weighted_events, 1) AS Weighted_events\n  FROM t_scored s\n  LEFT JOIN (\n        SELECT DriverId\n             , ANY_VALUE(FullName) AS FullName\n             , ANY_VALUE(FirstName) AS FirstName\n             , ANY_VALUE(LastName) AS LastName\n             , ANY_VALUE(DisplayName) AS DisplayName\n          FROM `DriverMetadata`\n         GROUP BY DriverId\n    ) dm\n    ON dm.DriverId = s.DriverId\n ORDER BY Safety_rank, Driver_name",
          heavy: true,
          preview: D.vegas.safetyScorecard.map(function (r) {
            return { Safety_rank: r.rank, Driver_name: r.driver, Safety_score: r.score, Total_risk_events: r.events,
              Seatbelt_events: mixN(r.mix, "Seatbelt"), Speeding_events: mixN(r.mix, "Speeding"), Harsh_braking_events: mixN(r.mix, "Harsh brake"),
              Harsh_cornering_events: mixN(r.mix, "Cornering"), Harsh_acceleration_events: mixN(r.mix, "Harsh accel") };
          }),
        }),
        {
          type: "assistant",
          text:
            "Here's your week. Fleet average safety score is **78** (the Geotab community benchmark for similar fleets " +
            "is ~82), and it slipped **6% week-over-week** — so the trend's the wrong way, mostly on speed.\n\n" +
            "**Your ten riskiest drivers:**\n\n" +
            "1. **Marcus Bell** (Demo - 08) — score 47 · 131 events — *Speeding 109, harsh braking 14, seatbelt 8*\n" +
            "2. **Tina Alvarez** (Demo - 22) — 52 · 119 — *Harsh accel 31, speeding 74, cornering 14*\n" +
            "3. **Sam Whitfield** (Demo - 33) — 55 · 102 — *Harsh braking 41, speeding 56*\n" +
            "4. **Devon Carter** (Demo - 15) — 58 · 118 — *Speeding 107, harsh braking 9*\n" +
            "5. **Priya Nair** (Demo - 01) — 61 · 121 — *Speeding 111*\n" +
            "6. **Luis Romero** (Demo - 04) — 63 · 117 — *Speeding 110*\n" +
            "7. **Grace Kim** (Demo - 10) — 65 · 116 — *Speeding 110*\n" +
            "8. **Andre Foster** (Demo - 25) — 66 · 110 — *Speeding 107*\n" +
            "9. **Ben Ortiz** (Demo - 16) — 67 · 113 — *Speeding 107*\n" +
            "10. **Chloe Tran** (Demo - 20) — 68 · 109 — *Speeding 107*\n\n" +
            "The read underneath the list matters more than the list. **Seven of the ten are pure speeders**, clustered " +
            "within a few points of each other — that's a systemic problem (shared routes and limits), and the fix is a " +
            "policy plus a live alert, not ten separate chats.\n\n" +
            "But **three break that pattern and deserve a real conversation this week**: Marcus Bell is the only " +
            "multi-factor risk (speed *and* braking *and* seatbelt — the combination insurers weight most heavily for " +
            "collision likelihood); Tina Alvarez is your aggression case (31 harsh accelerations); and Sam Whitfield " +
            "has the fewest events but the most *severe* ones — 41 hard brakes. Note he ranks third on score despite " +
            "the lowest event count: severity outweighs volume, which is exactly why the score beats a raw tally.\n\n" +
            "If you want the dollars: harsh-braking and speeding events are the two strongest telematics predictors of " +
            "at-fault collisions, and a single at-fault collision in a fleet like this averages well into five figures " +
            "once you load in downtime and premium impact. Coaching the three multi-factor drivers is the cheapest risk " +
            "you'll buy down all quarter.\n\n" +
            "*(Driver names in this demo are fictional — but this is exactly the view a manager sees once Driver ID is " +
            "enabled and they have the permission to see it.)*",
        },
        {
          type: "chart",
          title: "Driver safety score · 10 riskiest this week (lower = higher risk · fleet avg 78)",
          bars: bars(D.vegas && D.vegas.safetyScorecard, "driver", "score"),
        },
      ],
      choices: [
        { label: "🛠️ Make this a weekly safety-scorecard skill", say: "Turn this into a reusable weekly safety-scorecard skill anyone on my team can run.", next: "ep-safety-skill" },
        { label: "🧑‍🏫 Draft coaching notes for their manager", say: "Identify the drivers who need coaching and draft a summary I can send to their manager.", next: "ep-agentic-coaching" },
        { label: "🛑 Dig into the harsh-braking cases", say: "Show me a breakdown of harsh braking events by driver over the last 30 days.", next: "ep-safety-harsh" },
        { label: "🔔 Set a fleet-wide speed alert", say: "Set up a posted-speed alert across the fleet and send it to one fleet manager.", next: "ep2-action" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* ----------------------------------------- safety · harsh braking by driver */
    "ep-safety-harsh": {
      id: "ep-safety-harsh",
      title: "Safety · Harsh braking by driver",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Let me pull harsh-braking events for the last 30 days, broken out by driver — and graded by severity, " +
            "because a gentle tap and a near-collision both log as \"harsh brake\" but they're not the same problem.",
        },
        dataAgentTimeout({ database: "demo_vegas", prompt: "Harsh braking events in the last 30 days by driver. For the top drivers give total events split into severe / moderate / mild by deceleration g-force, plus their change vs the previous 30 days." + AGENT_NOTRACK, summary: "timed out at 60 s · outcome unknown" }),
        {
          type: "assistant",
          text:
            "That one hit the 60-second limit. Grading every brake by g-force means matching each event to the raw " +
            "accelerometer readings, on top of the counts and the trend — too much for one question. The tool's own advice " +
            "is one thing per call, so I'll split it: the counts and the trend first, then the severity grading on its own.",
        },
        dataAgent({
          database: "demo_vegas",
          prompt: "Harsh braking events in the last 30 days by driver, with each driver's change versus the previous 30 days." + AGENT_NOTRACK,
          summary: "412 events fleet-wide \u00b7 top 5 drivers own 196 (48%)",
          sql: "WITH t_events AS (\n    SELECT de.DriverId\n         , SUM(IF(de.Local_Date >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY), de.EventCount, 0)) AS Last_30_days_events\n         , SUM(IF(de.Local_Date < DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY), de.EventCount, 0)) AS Previous_30_days_events\n      FROM `DriverEvents_Daily` AS de\n     WHERE de.Local_Date >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)\n       AND de.Local_Date < DATE_ADD(CURRENT_DATE(), INTERVAL 1 DAY)\n       AND LOWER(de.RuleName) LIKE '%harsh%braking%'\n     GROUP BY de.DriverId\n)\nSELECT t.DriverId\n     , COALESCE(dm.FullName, dm.DisplayName, t.DriverId) AS Driver_name\n     , t.Last_30_days_events\n     , t.Previous_30_days_events\n     , t.Last_30_days_events - t.Previous_30_days_events AS Change_in_events\n     , ROUND(SAFE_DIVIDE(t.Last_30_days_events - t.Previous_30_days_events, t.Previous_30_days_events) * 100, 1) AS Change_percent\n  FROM t_events AS t\n  LEFT JOIN (\n        SELECT DriverId\n             , ANY_VALUE(FullName) AS FullName\n             , ANY_VALUE(DisplayName) AS DisplayName\n          FROM `DriverMetadata`\n         WHERE DATE(Driver_ActiveTo) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)\n           AND DATE(Driver_ActiveFrom) <= CURRENT_DATE()\n         GROUP BY DriverId\n  ) AS dm\n    ON t.DriverId = dm.DriverId\n ORDER BY t.Last_30_days_events DESC, Change_in_events DESC",
          rowCount: 31,
          preview: D.vegas.harshBraking.byDriver.map(function (r) {
            var prev = Math.round(r.total / (1 + parseFloat(r.trend) / 100));
            return { Driver_name: r.driver, Last_30_days_events: r.total, Previous_30_days_events: prev, Change_in_events: r.total - prev, Change_percent: parseFloat(r.trend) };
          }),
        }),
        dataAgent({
          database: "demo_vegas",
          prompt: "For harsh braking events in the last 30 days, grade each event by its peak deceleration from the accelerometer readings during the event: severe above 0.45 g, moderate 0.3 to 0.45 g, mild below 0.3 g. Return the count of severe, moderate and mild events per driver." + AGENT_NOTRACK,
          summary: "graded from the accelerometer \u00b7 Sam Whitfield has the most severe (9)",
          sql: "WITH t_brakes AS (\n    SELECT EventId, DeviceId, UTC_ActiveFrom, UTC_ActiveTo\n      FROM `Events`\n     WHERE Event_ActiveFrom >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 30 DAY)\n       AND Event_ActiveFrom <  DATETIME_ADD(CURRENT_DATETIME(), INTERVAL 1 DAY)\n       AND LOWER(RuleName) LIKE '%harsh%brak%'\n)\n, t_peak AS (\n    SELECT b.EventId, b.DeviceId, b.UTC_ActiveFrom\n         , MAX(ABS(s.Data)) / 9.80665 AS Peak_g\n      FROM t_brakes b\n      JOIN `StatusData` s\n        ON s.DeviceId = b.DeviceId\n       AND s.StatusDateTime >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 31 DAY)\n       AND s.DiagnosticId = 'DiagnosticAccelerationForwardBrakingId'\n       AND s.UTC_StatusTimestamp BETWEEN TIMESTAMP_SUB(b.UTC_ActiveFrom, INTERVAL 2 SECOND)\n                                     AND TIMESTAMP_ADD(b.UTC_ActiveTo, INTERVAL 2 SECOND)\n     GROUP BY b.EventId, b.DeviceId, b.UTC_ActiveFrom\n)\n, t_driver AS (\n    SELECT p.*, t.DriverId\n      FROM t_peak p\n      LEFT JOIN `Trip` t\n        ON t.DeviceId = p.DeviceId\n       AND t.TripStartDateTime >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 31 DAY)\n       AND p.UTC_ActiveFrom BETWEEN t.UTC_TripStartTimestamp AND t.UTC_TripEndTimestamp\n)\nSELECT COALESCE(dm.FullName, dm.DisplayName, d.DriverId) AS Driver_name\n     , COUNTIF(d.Peak_g > 0.45) AS Severe\n     , COUNTIF(d.Peak_g BETWEEN 0.3 AND 0.45) AS Moderate\n     , COUNTIF(d.Peak_g < 0.3) AS Mild\n  FROM t_driver d\n  LEFT JOIN `DriverMetadata` dm\n    ON dm.DriverId = d.DriverId\n   AND CURRENT_TIMESTAMP() BETWEEN dm.UTC_ActiveFrom AND dm.UTC_ActiveTo\n GROUP BY Driver_name\n ORDER BY Severe DESC, Driver_name",
          heavy: true,
          rowCount: 31,
          preview: D.vegas.harshBraking.byDriver.map(function (r) {
            return { Driver_name: r.driver, Severe: r.severe, Moderate: r.moderate, Mild: r.mild };
          }),
        }),
        {
          type: "assistant",
          text:
            "Here's the 30-day picture. Fleet-wide harsh braking is actually **down 12%** — so the program's working " +
            "overall. But the average hides the one driver you need to look at.\n\n" +
            "**Harsh braking by driver (severe / moderate / mild):**\n\n" +
            "- **Sam Whitfield** (Demo - 33) — **58** events (9 severe, 21 moderate, 28 mild) · **▲ +22%**\n" +
            "- **Tina Alvarez** (Demo - 22) — 47 (6 / 18 / 23) · ▲ +4%\n" +
            "- **Marcus Bell** (Demo - 08) — 39 (5 / 14 / 20) · ▼ -8%\n" +
            "- **Grace Kim** (Demo - 10) — 28 (2 / 9 / 17) · ▼ -15%\n" +
            "- **Devon Carter** (Demo - 15) — 24 (1 / 8 / 15) · ▼ -3%\n\n" +
            "Sam Whitfield is the outlier on every axis that matters: most events, the most **severe** ones (9 hard " +
            "decelerations over 0.45 g — that's near-collision braking, not traffic), and the only driver trending the " +
            "wrong way at **+22%** while the fleet improves. Everyone else on this list is either flat or coming down.\n\n" +
            "So this isn't a fleet talk — it's one targeted coaching conversation with Sam this week, before a severe " +
            "brake becomes a rear-end claim. Want me to look at *where* his severe events happen? If they cluster, it " +
            "might be a route problem as much as a driving one.",
        },
        {
          type: "chart",
          title: "Severe harsh-braking events (>0.45 g) by driver · last 30 days",
          bars: bars(D.vegas && D.vegas.harshBraking && D.vegas.harshBraking.byDriver, "driver", "severe"),
        },
      ],
      choices: [
        { label: "📍 Where do Sam's severe brakes happen?", say: "Map where Sam Whitfield's severe braking events happen — is it a route problem?", next: "ep-safety-harsh-spain" },
        { label: "🧑‍🏫 Draft a coaching note for Sam", say: "Identify the drivers who need coaching and draft a summary I can send to their manager.", next: "ep-agentic-coaching" },
        { label: "🚦 Back to the full risk scorecard", say: "Show me the ten riskiest drivers this week and their top events.", next: "ep-safety-risk" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep-safety-harsh-spain": {
      id: "ep-safety-harsh-spain",
      title: "Safety · Harsh-braking hotspot",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Good instinct — before we put it all on Sam, let me pull the GPS location of each of his harsh-braking " +
            "events and see if they cluster anywhere.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "ExceptionEvent", search: { ruleSearch: { id: "RuleHarshBrakingId" }, deviceSearch: { id: "b33 (Demo - 33)" }, fromDate: "…30 days ago", toDate: "now" }, propertySelector: { fields: ["activeFrom", "latitude", "longitude"] }, resultsLimit: 100 },
          summary: "58 events geocoded · 23 cluster at one intersection, mostly 16:00–18:00",
          result:
            '// reverse-geocoded + bucketed by location and hour\n' +
            '{ "topCluster": { "location": "W Charleston Blvd & S Rancho Dr", "events": 23, "of": 58, "peakHours": "16:00–18:00", "severeHere": 7 },\n' +
            '  "elsewhere": "35 events scattered, no second cluster" }',
        },
        {
          type: "map",
          title: "Sam Whitfield · harsh-braking hotspot (30 days)",
          mapStyle: "hotspot",
          summary: "23 of 58 events cluster at Charleston & Rancho; 35 are dispersed",
          areas: [
            { kind: "lot", x: 7, y: 9, w: 15, h: 14, rx: 1, rotate: 4 },
            { kind: "block", x: 25, y: 8, w: 16, h: 13, rx: 1, rotate: 4 },
            { kind: "park", x: 60, y: 8, w: 18, h: 13, rx: 2, rotate: 4 },
            { kind: "industrial", x: 78, y: 11, w: 13, h: 11, rx: 1, rotate: 4 },
            { kind: "block", x: 8, y: 31, w: 15, h: 13, rx: 1, rotate: 4 },
            { kind: "block", x: 27, y: 32, w: 14, h: 12, rx: 1, rotate: 4 },
            { kind: "lot", x: 58, y: 33, w: 15, h: 12, rx: 1, rotate: 4 },
            { kind: "block", x: 76, y: 34, w: 14, h: 12, rx: 1, rotate: 4 },
            { kind: "block", x: 10, y: 66, w: 17, h: 13, rx: 1, rotate: 4 },
            { kind: "industrial", x: 31, y: 67, w: 15, h: 12, rx: 1, rotate: 4 },
            { kind: "block", x: 58, y: 68, w: 14, h: 12, rx: 1, rotate: 4 },
            { kind: "lot", x: 78, y: 69, w: 14, h: 12, rx: 1, rotate: 4 },
          ],
          roads: [
            { kind: "arterial", d: "M4 47 C22 43, 37 44, 50 46 S76 52, 96 47", label: "W Charleston Blvd", labelX: 11, labelY: 42, labelRotate: -5 },
            { kind: "arterial", d: "M48 4 C47 24, 49 36, 50 46 S52 70, 56 96", label: "S Rancho Dr", labelX: 53, labelY: 18, labelRotate: 82 },
            { kind: "local", d: "M17 72 C31 65, 42 58, 50 46 S63 29, 76 20" },
            { kind: "local", d: "M17 23 C33 29, 42 38, 50 46 S67 61, 82 72" },
            { kind: "local", d: "M9 16 C25 20, 37 25, 49 34 S70 47, 94 55" },
            { kind: "local", d: "M7 83 C27 75, 41 66, 54 58 S78 48, 96 43" },
            { kind: "local", d: "M30 4 C34 22, 38 34, 43 45 S50 72, 50 96" },
            { kind: "local", d: "M70 4 C68 22, 65 36, 61 48 S58 75, 62 96" },
          ],
          intersections: [
            { x: 50, y: 46, r: 1.65 },
            { x: 43, y: 45, r: 0.95, kind: "minor" },
            { x: 61, y: 48, r: 0.95, kind: "minor" },
            { x: 50, y: 58, r: 0.95, kind: "minor" },
          ],
          pins: [
            { label: "Charleston & Rancho · 23", x: 50, y: 46, status: "busy" },
            { x: 30, y: 64, status: "free", compact: true, title: "Other harsh-braking event" },
            { x: 70, y: 34, status: "free", compact: true, title: "Other harsh-braking event" },
            { x: 64, y: 68, status: "free", compact: true, title: "Other harsh-braking event" },
            { x: 36, y: 30, status: "free", compact: true, title: "Other harsh-braking event" },
            { x: 58, y: 82, status: "free", compact: true, title: "Other harsh-braking event" },
            { x: 22, y: 47, status: "free", compact: true, title: "Other harsh-braking event" },
            { x: 83, y: 51, status: "free", compact: true, title: "Other harsh-braking event" },
          ],
        },
        {
          type: "assistant",
          text:
            "That reframes it. **40% of Sam's harsh braking — 23 of 58, including 7 of his 9 severe events — happens at " +
            "one intersection**: West Charleston & South Rancho, and almost all of it between 4 and 6pm.\n\n" +
            "A single driver braking hard all over town is a driving-habit problem. A single driver braking hard at the " +
            "*same corner at the same time every day* is a **route problem** — a badly-timed light, a blind merge, or a " +
            "schedule that puts him through that junction at peak. The fix is probably two-pronged: a quick word with " +
            "Sam about the approach, *and* re-sequencing his afternoon runs to avoid that intersection at rush hour.\n\n" +
            "This is the kind of thing that never shows up in a per-driver leaderboard — you only see it when you put " +
            "the events on a map. Worth checking whether any *other* drivers spike at that same corner; if so, it's " +
            "infrastructure, and fully on the route, not the people.",
        },
      ],
      choices: [
        { label: "🧑‍🏫 Draft Sam's coaching note", say: "Identify the drivers who need coaching and draft a summary I can send to their manager.", next: "ep-agentic-coaching" },
        { label: "🚦 Back to the risk scorecard", say: "Show me the ten riskiest drivers this week and their top events.", next: "ep-safety-risk" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ----------------------------------------- safety · school-zone speeding */
    "ep-safety-schoolzone": {
      id: "ep-safety-schoolzone",
      title: "Safety · Speeding in school zones",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "I can answer this two ways, and I'll do both. Quick framing first: Geotab doesn't tag an event \"school " +
            "zone\" on its own — that comes from a geofence. Let me check what's configured, then cross-reference the " +
            "posted-speed data for this month regardless.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_vegas", typeName: "Zone", search: { name: "%school%" }, propertySelector: { fields: ["id", "name"] } },
          summary: "no dedicated school-zone geofences yet — falling back to posted-speed proxy",
          result: '{ "result": [] }',
        },
        {
          type: "assistant",
          text:
            "No school-zone geofences are set up yet, so I can't give you a precise, geofenced count — and the data " +
            "agent only knows where a school is through a zone like that. But I don't have to leave you empty-handed: " +
            "the posted-speed data knows the limit and the street name on every road segment, and in Las Vegas a " +
            "15–20 mph posting is almost always a school zone. So I'll pull this month's speeding on ≤20 mph segments, " +
            "by driver and street, and match the streets to the Clark County schools on them.",
        },
        dataAgent({
          database: "demo_vegas",
          prompt: "This month, speeding events on road segments with a posted speed limit of 20 mph or lower, by driver: the street name, the posted limit, the worst speed and the local time of the worst one." + AGENT_NOTRACK,
          summary: "7 violations \u00b7 3 drivers \u00b7 all during school hours",
          sql: "WITH t_events AS (\n    SELECT EventId\n         , DeviceId\n         , UTC_ActiveFrom\n         , UTC_ActiveTo\n      FROM `Events`\n     WHERE Event_ActiveFrom >= DATETIME(DATE_TRUNC(CURRENT_DATE(), MONTH))\n       AND Event_ActiveFrom <  DATETIME(DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH))\n       AND LOWER(RuleName) LIKE '%speeding%'\n)\n, t_edges AS (\n    SELECT t_e.EventId\n         , t_e.DeviceId\n         , t_s.RoadName\n         , t_s.SpeedLimit\n         , t_s.MaxSpeed\n         , t_s.UTC_EdgeTimestampFrom\n         , t_s.EdgeFrom_TimeZoneId\n         , t_s.DeviceTimeZoneId\n         , t_s.EdgeTraversal_DateTimeFrom\n      FROM t_events t_e\n      JOIN `Snapped` t_s\n        ON t_s.DeviceId = t_e.DeviceId\n       AND t_s.TripStartDateTime >= DATETIME(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))\n       AND t_s.TripStartDateTime <  DATETIME(DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH))\n       AND t_s.UTC_EdgeTimestampFrom <= t_e.UTC_ActiveTo\n       AND t_s.UTC_EdgeTimestampTo   >= t_e.UTC_ActiveFrom\n     WHERE t_s.SpeedLimit <= 32.1869\n       AND t_s.SpeedLimit > 0\n       AND t_s.MaxSpeed > t_s.SpeedLimit\n)\n, t_driver_edges AS (\n    SELECT t_d.DriverId\n         , t_d.DeviceId\n         , t_d.RoadName\n         , t_d.SpeedLimit\n         , t_d.MaxSpeed\n         , t_d.EdgeTraversal_DateTimeFrom\n         , t_d.EventId\n      FROM (\n        SELECT t_x.*\n             , t_t.DriverId\n          FROM t_edges t_x\n          JOIN `Trip` t_t\n            ON t_t.DeviceId = t_x.DeviceId\n           AND t_t.TripStartDateTime >= DATETIME(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))\n           AND t_t.TripStartDateTime <  DATETIME(DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH))\n           AND t_x.UTC_EdgeTimestampFrom BETWEEN t_t.UTC_TripStartTimestamp AND t_t.UTC_TripEndTimestamp\n      ) t_d\n     WHERE t_d.DriverId IS NOT NULL\n       AND t_d.DriverId != 'UnknownDriverId'\n)\n, t_ranked AS (\n    SELECT DriverId\n         , RoadName\n         , SpeedLimit\n         , MaxSpeed\n         , EdgeTraversal_DateTimeFrom\n         , COUNT(DISTINCT EventId) OVER (PARTITION BY DriverId) AS Speeding_events\n         , ROW_NUMBER() OVER (PARTITION BY DriverId ORDER BY MaxSpeed DESC, EdgeTraversal_DateTimeFrom) AS rn\n      FROM t_driver_edges\n)\nSELECT COALESCE(t_dm.FullName, t_dm.DisplayName, t_r.DriverId) AS Driver\n     , COALESCE(t_r.RoadName, 'Unnamed road') AS Street_name\n     , ROUND(t_r.SpeedLimit * 0.621371, 0) AS Posted_limit_mph\n     , ROUND(t_r.MaxSpeed * 0.621371, 1) AS Worst_speed_mph\n     , t_r.EdgeTraversal_DateTimeFrom AS Worst_speed_local_time\n     , t_r.Speeding_events\n  FROM t_ranked t_r\n  LEFT JOIN `DriverMetadata` t_dm\n    ON t_r.DriverId = t_dm.DriverId\n   AND t_r.EdgeTraversal_DateTimeFrom BETWEEN t_dm.Driver_ActiveFrom AND t_dm.Driver_ActiveTo\n WHERE t_r.rn = 1\n ORDER BY Worst_speed_mph DESC, Driver",
          heavy: true,
          columns: [{"name": "Driver", "kind": "text"}, {"name": "Street_name", "kind": "text"}, {"name": "Posted_limit_mph", "kind": "number"}, {"name": "Worst_speed_mph", "kind": "number"}, {"name": "Worst_speed_local_time", "kind": "local_datetime"}, {"name": "Speeding_events", "kind": "number"}],
          preview: [
            { Driver: "Marcus Bell", Street_name: "N 27th St", Posted_limit_mph: 15, Worst_speed_mph: 34.2, Worst_speed_local_time: "2026-12-03T07:50:12", Speeding_events: 4 },
            { Driver: "Devon Carter", Street_name: "Franklin Ave", Posted_limit_mph: 15, Worst_speed_mph: 29.1, Worst_speed_local_time: "2026-12-08T15:10:40", Speeding_events: 2 },
            { Driver: "Chloe Tran", Street_name: "S 7th St", Posted_limit_mph: 20, Worst_speed_mph: 26.3, Worst_speed_local_time: "2026-12-04T08:05:27", Speeding_events: 1 },
          ],
        }),
        {
          type: "assistant",
          text:
            "Here's what this month looks like, even without the geofences: **7 speeding events on school-zone-grade " +
            "segments, across 3 drivers, every one of them during school arrival or dismissal hours** — which is " +
            "exactly when it matters most.\n\n" +
            "- **Marcus Bell** (Demo - 08) — 4 events near Walter Bracken STEAM, worst was **34 mph in a posted 15** at " +
            "07:50, right at morning drop-off. (He's already your #1 risk driver this week — this is the same person.)\n" +
            "- **Devon Carter** (Demo - 15) — 2 near John S. Park Elementary, 29 in a 15, at afternoon dismissal.\n" +
            "- **Chloe Tran** (Demo - 20) — 1 near Las Vegas Academy, 26 in a 20.\n\n" +
            "Two things follow. **Now:** Marcus needs a direct conversation today — doing 34 past an elementary at " +
            "drop-off is the kind of thing that ends up on local news. **Going forward:** let me turn these from a " +
            "best-effort proxy into hard, enforceable numbers by dropping actual school-zone geofences with their own " +
            "15/20 mph rules — then this question answers itself every month and alerts you live, not in arrears.",
        },
        {
          type: "chart",
          title: "School-zone speeding events this month · by driver (posted-speed proxy)",
          bars: bars(D.vegas && D.vegas.schoolZone && D.vegas.schoolZone.byDriver, "driver", "violations"),
        },
      ],
      choices: [
        { label: "🏫 Make it enforceable — create the geofences", say: "Create the school-zone geofences with 15/20 mph speeding alerts so this is exact going forward.", next: "ep-safety-schoolzone-create" },
        { label: "🧑‍🏫 Coach Marcus on the drop-off speeding", say: "Identify the drivers who need coaching and draft a summary I can send to their manager.", next: "ep-agentic-coaching" },
        { label: "🛣️ Verify the posted limits on his route", say: "Pull the posted road speed along Demo - 08's actual route so we can coach on facts.", next: "ep-safety-postedspeed-08" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep-safety-schoolzone-create": {
      id: "ep-safety-schoolzone-create",
      title: "Safety · Create school-zone alert",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "I'll geofence the three schools that already flagged this month — Walter Bracken STEAM, John S. Park " +
            "Elementary and Las Vegas Academy — at 150 m each, with their posted limits. Geotab's Add creates one " +
            "entity per call, so I'll batch the three zones into a single ExecuteMultiCall — one round-trip, three " +
            "Adds — and get the new zone IDs back in order.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "ExecuteMultiCall",
          args: { database: "demo_vegas", calls: [
            { method: "Add", params: { typeName: "Zone", entity: { name: "School Zone — Walter Bracken STEAM", radius_m: 150 } } },
            { method: "Add", params: { typeName: "Zone", entity: { name: "School Zone — John S. Park Elementary", radius_m: 150 } } },
            { method: "Add", params: { typeName: "Zone", entity: { name: "School Zone — Las Vegas Academy", radius_m: 150 } } },
          ] },
          summary: "MultiCall · 3× Add(Zone) — geofences created (150 m each)",
          write: true,
          result: '[ "Zoneb…bracken", "Zoneb…park", "Zoneb…lva" ]',
        },
        {
          type: "assistant",
          text: "Zones are in. Now a speeding rule on each at its real posted limit (15 mph for the two elementaries, 20 for the Academy), separate from your fleet-wide limit — again batched, one Add per zone, scoped to the IDs I just got back.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "ExecuteMultiCall",
          args: { database: "demo_vegas", calls: [
            { method: "Add", params: { typeName: "Rule", entity: { name: "Speeding — Walter Bracken STEAM", zone: "Zoneb…bracken", thresholdMph: 15 } } },
            { method: "Add", params: { typeName: "Rule", entity: { name: "Speeding — John S. Park Elementary", zone: "Zoneb…park", thresholdMph: 15 } } },
            { method: "Add", params: { typeName: "Rule", entity: { name: "Speeding — Las Vegas Academy", zone: "Zoneb…lva", thresholdMph: 20 } } },
          ] },
          summary: "MultiCall · 3× Add(Rule) — one rule per zone at its posted limit",
          write: true,
          result: '[ "Ruleb…sz-bracken", "Ruleb…sz-park", "Ruleb…sz-lva" ]',
        },
        {
          type: "assistant",
          text: "And routing the alert to one fleet manager so a school-zone breach pings someone in the moment.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_vegas", typeName: "Notification", entity: { recipient: "one fleet manager (by name)" } },
          summary: "Alert routed to 1 manager",
          write: true,
          result: '{ "result": "Notificationb…" }',
        },
        {
          type: "assistant",
          text:
            "Done — three school-zone geofences, a speeding rule on each at its real posted limit, and live alerts to a " +
            "manager. From now on, anything over the limit inside one of these is flagged the moment it happens, " +
            "tagged to the driver.\n\n" +
            "Two things you've gained: this month's question (\"who sped in a school zone?\") is now an *exact, " +
            "enforcement-grade* query instead of a proxy — and you'll never have to ask it retroactively again, because " +
            "Marcus or anyone else doing 30 past Bracken at drop-off now triggers an alert that day. Send me the rest " +
            "of your school list and I'll clone these across all of them in one pass.",
        },
        {
          type: "confirm",
          changes: [
            "3 school-zone geofences created (150 m) on demo_vegas",
            "Speeding rules scoped to each zone at its posted limit (15 / 15 / 20 mph)",
            "Live alert routed to 1 fleet manager",
          ],
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "From a best-effort proxy to live enforcement, in one ask."] },
      ],
      choices: [
        { label: "🧑‍🏫 Now coach the drivers who triggered it", say: "Now identify the drivers who need coaching and draft a summary I can send to their manager.", next: "ep-agentic-coaching" },
        { label: "🚦 Show my riskiest drivers", say: "Now show me my ten riskiest drivers this week.", next: "ep-safety-risk" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ----------------------------------------- safety · posted-speed truth-check (Demo - 08, school zone) */
    "ep-safety-postedspeed-08": {
      id: "ep-safety-postedspeed-08",
      title: "Safety · Posted-speed truth-check (Demo - 08)",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Before anyone coaches Marcus, let's make sure the numbers hold up. I'll pull the posted road speed along " +
            "Demo - 08's actual route on the morning of the worst event, segment by segment — so the conversation is " +
            "\"on this 15 mph stretch past Bracken at 07:50 you were at 34,\" not \"you were speeding somewhere.\"",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetPostedRoadSpeedsForDevice",
          args: { database: "demo_vegas", deviceId: "b8 (Demo - 08)", fromDate: "07:30", toDate: "08:10" },
          summary: "per-segment posted limits past Walter Bracken STEAM · 15–35 mph",
          result:
            '[\n  { "date": "…07:48", "maxSpeed_kmh": 56.33, "isEstimate": false },  // 35 mph (arterial approach)\n' +
            '  { "date": "…07:50", "maxSpeed_kmh": 24.14, "isEstimate": false },  // 15 mph (school zone, posted)\n' +
            '  { "date": "…07:51", "maxSpeed_kmh": 24.14, "isEstimate": false },  // 15 mph (school zone, posted)\n' +
            '  { "date": "…07:53", "maxSpeed_kmh": 48.28, "isEstimate": false }   // 30 mph (residential)\n]',
        },
        {
          type: "assistant",
          text:
            "It holds up — and it's not ambiguous. At **07:50 and 07:51 the posted limit is a confirmed 15 mph** " +
            "(24 km/h, not an estimate) on the segment that runs right past Walter Bracken STEAM. Demo - 08's GPS speed " +
            "on those same two segments was **34 mph** — more than double the posted school-zone limit, at morning " +
            "drop-off.\n\n" +
            "The approach segment a minute earlier is a 35 mph arterial, so this isn't a case of a driver carrying " +
            "honest highway speed into a badly-signed zone — the limit drops to 15 exactly where the school is, and the " +
            "speed didn't. That's a clean, defensible coaching fact: same driver, real road, posted limit on file, no " +
            "estimate to argue with.",
        },
      ],
      choices: [
        { label: "🧑‍🏫 Coach Marcus on the drop-off speeding", say: "Identify the drivers who need coaching and draft a summary I can send to their manager.", next: "ep-agentic-coaching" },
        { label: "🏫 Make it enforceable — create the geofences", say: "Create the school-zone geofences with 15/20 mph speeding alerts so this is exact going forward.", next: "ep-safety-schoolzone-create" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* ----------------------------------------- maintenance · overdue service */
    "ep-maint-overdue": {
      id: "ep-maint-overdue",
      title: "Maintenance · Overdue for service",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text:
            "The maintenance reminders you set up live in MyGeotab's Maintenance module, and this connector can't read " +
            "those yet. But most of these vehicles report their own service counters from the engine — distance " +
            "remaining until service, until brake service — so let me pull the latest of those for every vehicle. " +
            "Anything at or below zero is overdue.",
        },
        dataAgent({
          database: "demo_spain",
          prompt: "From StatusData (raw readings), for each vehicle give the most recent value of every diagnostic whose name starts with 'Distance remaining until' or 'Days remaining until', with the diagnostic name and its unit. Only the ones at or below zero." + AGENT_NOTRACK,
          summary: "5 vehicles past zero on the engine's own counter \u00b7 1 is a brake service on a coach",
          sql: "WITH t_diag AS (\n    SELECT DiagnosticId, DiagnosticName, UnitOfMeasure\n      FROM `Diagnostic`\n     WHERE LOWER(DiagnosticName) LIKE 'distance remaining until%'\n        OR LOWER(DiagnosticName) LIKE 'days remaining until%'\n)\n, t_latest AS (\n    SELECT t_s.DeviceId\n         , t_s.DiagnosticId\n         , t_s.Data\n         , t_s.StatusDateTime\n         , t_s.UTC_StatusTimestamp\n      FROM `StatusData` t_s\n     WHERE t_s.StatusDateTime >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 90 DAY)\n       AND t_s.StatusDateTime < DATETIME_ADD(CURRENT_DATETIME(), INTERVAL 1 DAY)\n       AND t_s.DiagnosticId IN (SELECT DiagnosticId FROM t_diag)\n    QUALIFY ROW_NUMBER() OVER (PARTITION BY t_s.DeviceId, t_s.DiagnosticId ORDER BY t_s.UTC_StatusTimestamp DESC) = 1\n)\n, t_names AS (\n    SELECT DeviceId, ANY_VALUE(DeviceName) AS DeviceName\n      FROM `LatestVehicleMetadata`\n     GROUP BY DeviceId\n)\nSELECT COALESCE(t_n.DeviceName, t_l.DeviceId) AS Vehicle\n     , t_l.DeviceId\n     , t_d.DiagnosticName\n     , t_d.UnitOfMeasure AS Unit\n     , t_l.Data AS Latest_value\n     , t_l.UTC_StatusTimestamp AS Latest_reading_time\n  FROM t_latest t_l\n  JOIN t_diag t_d\n    ON t_l.DiagnosticId = t_d.DiagnosticId\n  LEFT JOIN t_names t_n\n    ON t_l.DeviceId = t_n.DeviceId\n WHERE t_l.Data <= 0\n ORDER BY Vehicle, t_d.DiagnosticName",
          preview: D.spain.overdue.map(function (r) {
            return { Vehicle: r.vehicle, DeviceId: r.deviceId, DiagnosticName: r.diagnostic, Unit: "m", Latest_value: -r.overdueKm * 1000, Latest_reading_time: r.readAt };
          }),
        }),
        {
          type: "assistant",
          text:
            "Five vehicles have run an engine service counter past zero — and the order to work them isn't by how far " +
            "over they are, it's by what happens if you keep driving them:\n\n" +
            "1. **Demo - 25** (MAN coach, Núria Pons) — **front brake service, 1,900 km past due.** The smallest " +
            "number on the list, and it still jumps the queue: it's the brakes on a vehicle that carries passengers. " +
            "Book it today.\n" +
            "2. **Demo - 14** (Actros, Marta Ferrer) — service required, 8,400 km over. Most overdue by distance; " +
            "deferring oil on a truck this far is how a €200 service becomes a €6–8k engine.\n" +
            "3. **Demo - 02** (MAN coach, Iker Sáez) — service required, 6,100 km over. A passenger coach well past " +
            "its interval — high priority.\n" +
            "4–5. **Demo - 19** and **Demo - 41** — routine, 4,700 and 3,900 km over; batch them into next week's " +
            "shop slots.\n\n" +
            "Net: one must-do-now (brakes), two high, two routine. Your five Sprinter vans, for contrast, are all " +
            "comfortably within interval. Want me to book the top one into the garage and hold a slot?\n\n" +
            "*(Two caveats: these are the engines' own counters, not the reminders you configured — those, and " +
            "date-based items like the annual ITV, aren't reachable through the connector yet, so check the " +
            "Maintenance module for them. And confirm against the shop's own records before sign-off.)*",
        },
        {
          type: "chart",
          title: "Maintenance overdue · by distance/time past due",
          bars: bars(D.spain && D.spain.overdue, "chartLabel", "chartValue"),
        },
      ],
      choices: [
        { label: "📧 Book the critical one into the garage", say: "Book Demo - 25's overdue front brake service — draft an email to the garage and put a tentative service slot on my calendar for tomorrow morning.", next: "ep-maint-overdue-book" },
        { label: "⚠️ What faults are flagged this week?", say: "Show me any fault codes flagged in the last seven days and their severity.", next: "ep-maint-severity" },
        { label: "⏱️ Which assets had the most downtime?", say: "Which assets have had the most unplanned downtime this quarter?", next: "ep-maint-downtime" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* ----------------------------------------- maintenance · fault severity */
    "ep-maint-severity": {
      id: "ep-maint-severity",
      title: "Maintenance · Fault codes + severity",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text:
            "Let me pull this week's faults and triage them by the warning-lamp status that rides with each one — " +
            "red-stop, amber-warning, or informational. That J1939 lamp is where real severity lives, and it's what " +
            "separates \"pull over now\" from \"noise.\"",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_spain", typeName: "FaultData", search: { fromDate: "…7 days ago", toDate: "now" } },
          summary: "597 fault records this week",
          result: '{ "result": 597 }',
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "FaultData", search: { fromDate: "…7 days ago", toDate: "now" }, propertySelector: { fields: ["diagnostic", "device", "redStopLamp", "amberWarningLamp"] }, resultsLimit: 700 },
          summary: "3 CRITICAL (red) · 14 WARNING (amber) · 580 informational device faults",
          result:
            '{ "critical_redLamp": [\n' +
            '    { "vehicle": "Demo - 12 (Actros)",  "driver": "Pau Serra",    "fault": "Brake system air pressure low" },\n' +
            '    { "vehicle": "Demo - 28 (MAN coach)","driver": "Lucía Mena",  "fault": "Engine coolant temperature high" },\n' +
            '    { "vehicle": "Demo - 31 (MAN coach)","driver": "Roberto Vila","fault": "SCR aftertreatment — derate imminent" } ],\n' +
            '  "warning_amberLamp": { "DPF regeneration required": 5, "AdBlue/DEF low": 4, "Battery voltage low": 3, "Tyre pressure low": 2 },\n' +
            '  "informational_device": 580  // GO unplugged / power / GPS, concentrated on the 5 Sprinters\n}',
        },
        {
          type: "assistant",
          text:
            "597 looks like the wheels are coming off. They're not — but **3 of them genuinely need action today**, and " +
            "the value here is that severity triage pulls those 3 out of the noise instead of burying them.\n\n" +
            "**🔴 Critical — red stop lamp, same-day (3):**\n" +
            "- **Demo - 12** (Actros, Pau Serra) — *brake system air pressure low.* A loaded truck with failing air " +
            "brakes — stop and inspect before its next run, no exceptions.\n" +
            "- **Demo - 28** (MAN coach, Lucía Mena) — *coolant temperature high.* Overheating; risk of a cracked head " +
            "if it keeps running. Pull it.\n" +
            "- **Demo - 31** (MAN coach, Roberto Vila) — *SCR aftertreatment, engine derate imminent.* Will limp-mode " +
            "mid-route and strand passengers if ignored.\n\n" +
            "**🟡 Warning — amber, schedule this week (14):** 5× DPF regeneration, 4× AdBlue low, 3× low battery, 2× " +
            "low tyre pressure. None strand a vehicle today, but the DPF and AdBlue ones become derates if left.\n\n" +
            "**⚪ Informational (580):** the rest are GO-device connectivity faults — the unit unplugged or lost power — " +
            "almost all of them on your five Sprinter vans (Demo - 06–10). Zero engine lamps. That's not 580 problems, " +
            "it's one wiring job; batch it.\n\n" +
            "So the worklist writes itself: **3 vehicles off the road now**, 14 booked this week, and one harness fix " +
            "for the Sprinters that'll make 95% of this number disappear.",
        },
        {
          type: "chart",
          title: "Actionable faults by type · last 7 days (informational device faults excluded)",
          bars: (D.spain && D.spain.faults && D.spain.faults.actionableChart) || [],
        },
      ],
      choices: [
        { label: "📧 Book the 3 critical units in now", say: "Pull the critical fault details for the 3 red-lamp units, draft an email to the garage, and put tentative service slots on my calendar for tomorrow morning.", next: "ep-maint-severity-book" },
        { label: "🔎 Why does one van fault so much? Dig in", say: "Demo - 08 keeps showing up in the device faults — why? Dig into it and don't stop at the first explanation.", next: "ep12-investigate" },
        { label: "⏱️ Which assets had the most downtime?", say: "Which assets have had the most unplanned downtime this quarter?", next: "ep-maint-downtime" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* ----------------------------------------- maintenance · book the overdue brake service (Demo - 25) */
    "ep-maint-overdue-book": {
      id: "ep-maint-overdue-book",
      title: "Maintenance · Book the overdue brake service (Demo - 25)",
      db: "demo_spain",
      events: [
        { type: "system", text: "This flow spans three connectors: Geotab + Gmail + Google Calendar." },
        {
          type: "assistant",
          text:
            "Starting with the one that can't wait — Demo - 25, the MAN coach whose front brake service is 1,900 km " +
            "past due. Let me pull its details so the garage knows exactly what's coming in.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Device", search: { id: "b19" }, propertySelector: { fields: ["name", "vehicleIdentificationNumber", "licensePlate"] } },
          summary: "Demo - 25 — MAN Lion's Coach, plate 4471-MAN",
          result: '[\n  { "name": "Demo - 25", "vehicleIdentificationNumber": "WMA12XZZ9NP012345", "licensePlate": "4471-MAN" }\n]',
        },
        {
          type: "assistant",
          text:
            "MAN Lion's Coach, plate 4471-MAN, driver Núria Pons. Drafting the email to the garage now — flagging it as a " +
            "brake job on a passenger coach, not a routine service — and leaving it in Drafts, not sending without you looking first.",
        },
        {
          type: "tool",
          server: "gmail",
          name: "create_draft",
          args: { to: "garage@test-mailbox.example", subject: "URGENT — Demo - 25 (MAN Lion's Coach, plate 4471-MAN) — front brake service 1,900 km overdue" },
          summary: "Draft saved (NOT sent)",
          write: true,
          result: '{ "draftId": "r-…", "status": "in Drafts, awaiting your review" }',
        },
        {
          type: "assistant",
          text: "Saved, not sent. Now holding a tentative slot for tomorrow morning so the coach is off the road and safe again as fast as possible.",
        },
        {
          type: "tool",
          server: "google-calendar",
          name: "create_event",
          args: { title: "Front brake service — Demo - 25 (overdue)", when: "tomorrow 09:00", status: "tentative" },
          summary: "Tentative brake-service slot — tomorrow 09:00",
          write: true,
          result: '{ "eventId": "…", "status": "tentative" }',
        },
        {
          type: "assistant",
          text:
            "Here's where that landed across three tools. **Demo - 25** (MAN Lion's Coach, plate 4471-MAN, Núria Pons) is " +
            "**1,900 km past its front brake service** — the smallest overrun on the list, but the only one where the " +
            "failure mode is a passenger coach that can't stop in time. I drafted the garage email " +
            "marked urgent and left it in Drafts, and put a tentative 09:00 slot on the calendar so you don't lose " +
            "tomorrow's window.\n\n" +
            "The other four overdue vehicles (Demo - 14 and Demo - 02 first, then the routine pair) can batch behind this one.\n\n" +
            "(This demo points at a test mailbox and calendar, never a real recipient.)",
        },
      ],
      choices: [
        { label: "⚠️ What faults are flagged this week?", say: "Show me any fault codes flagged in the last seven days and their severity.", next: "ep-maint-severity" },
        { label: "⏱️ Which assets had the most downtime?", say: "Which assets have had the most unplanned downtime this quarter?", next: "ep-maint-downtime" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ----------------------------------------- maintenance · book the 3 critical red-lamp units */
    "ep-maint-severity-book": {
      id: "ep-maint-severity-book",
      title: "Maintenance · Book the 3 red-lamp units",
      db: "demo_spain",
      events: [
        { type: "system", text: "This flow spans three connectors: Geotab + Gmail + Google Calendar." },
        {
          type: "assistant",
          text:
            "These are the three red-stop-lamp faults from the triage — the ones that should come off the road today. " +
            "Pulling each vehicle's details so the garage knows the fault and the asset before it arrives.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Device", search: { ids: ["b12", "b28", "b31"] }, propertySelector: { fields: ["name", "licensePlate"] } },
          summary: "Demo - 12 (Actros) · Demo - 28 (MAN coach) · Demo - 31 (MAN coach)",
          result:
            '[\n  { "name": "Demo - 12", "licensePlate": "2210-ACT", "fault": "Brake system air pressure low" },\n' +
            '  { "name": "Demo - 28", "licensePlate": "3380-MAN", "fault": "Engine coolant temperature high" },\n' +
            '  { "name": "Demo - 31", "licensePlate": "3410-MAN", "fault": "SCR aftertreatment — derate imminent" }\n]',
        },
        {
          type: "assistant",
          text:
            "Got all three. Drafting one email to the garage covering the trio — Demo - 12 (brake air pressure), Demo - 28 " +
            "(coolant temp), Demo - 31 (SCR derate) — and leaving it in Drafts for your review.",
        },
        {
          type: "tool",
          server: "gmail",
          name: "create_draft",
          args: { to: "garage@test-mailbox.example", subject: "URGENT — 3 red-lamp units off the road: Demo - 12 (brakes), Demo - 28 (coolant), Demo - 31 (SCR derate)" },
          summary: "Draft saved (NOT sent)",
          write: true,
          result: '{ "draftId": "r-…", "status": "in Drafts, awaiting your review" }',
        },
        {
          type: "assistant",
          text: "Saved, not sent. Now holding three tentative slots for tomorrow morning so all three are booked the moment you send.",
        },
        {
          type: "tool",
          server: "google-calendar",
          name: "create_event",
          args: { title: "Critical service — Demo - 12 / 28 / 31 (red-lamp)", when: "tomorrow 08:00–10:00", status: "tentative" },
          summary: "3 tentative service slots — tomorrow AM",
          write: true,
          result: '{ "eventId": "…", "status": "tentative", "count": 3 }',
        },
        {
          type: "assistant",
          text:
            "Here's the result across three tools. The **3 red-stop-lamp units** — **Demo - 12** (Actros, brake air " +
            "pressure low, Pau Serra), **Demo - 28** (MAN coach, coolant high, Lucía Mena), **Demo - 31** (MAN coach, SCR " +
            "derate imminent, Roberto Vila) — each have a real reason to stop before their next run. I drafted one garage " +
            "email covering all three (in Drafts, marked urgent) and held three tentative slots for tomorrow morning.\n\n" +
            "The 14 amber-lamp items can wait for this week's scheduled shop time, and the 580 informational device faults " +
            "are the Sprinter harness job — not part of this booking.\n\n" +
            "(This demo points at a test mailbox and calendar, never a real recipient.)",
        },
      ],
      choices: [
        { label: "🔎 Why does one van fault so much? Dig in", say: "Demo - 08 keeps showing up in the device faults — why? Dig into it and don't stop at the first explanation.", next: "ep12-investigate" },
        { label: "📋 Which vehicles are overdue for service?", say: "Which vehicles are overdue for scheduled maintenance right now?", next: "ep-maint-overdue" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ----------------------------------------- maintenance · unplanned downtime */
    "ep-maint-downtime": {
      id: "ep-maint-downtime",
      title: "Maintenance · Unplanned downtime",
      db: "demo_spain",
      events: [
        {
          type: "assistant",
          text:
            "I'll measure unplanned downtime the way it actually hurts you — days a vehicle sat out of service while its " +
            "peer group was working — and tie each spell to the fault that caused it and what the lost availability " +
            "cost. Pulling the quarter.",
        },
        dataAgent({
          database: "demo_spain",
          prompt: "This quarter, rank vehicles by unplanned downtime days (out of service while peers were active). For each give the most frequent fault in that time and the estimated cost of lost availability at \u20ac400 per day for vans and \u20ac800 per day for coaches and trucks." + AGENT_NOTRACK,
          summary: "\u224838 down-days fleet-wide \u00b7 top 5 = 27.8 (73%) \u00b7 est. \u20ac23k lost",
          sql: "WITH q AS (\n  SELECT DATE_TRUNC(CURRENT_DATE(), QUARTER) AS qs, CURRENT_DATE() AS qe\n),\ndaily AS (\n  SELECT k.DeviceId, k.Local_Date,\n         COALESCE(k.Distance_Km,0) AS Distance_Km,\n         COALESCE(k.Trip_Count,0) AS Trip_Count,\n         k.Device_Health\n  FROM `VehicleKPI_Daily` k, q\n  WHERE k.Local_Date >= q.qs AND k.Local_Date <= q.qe\n),\nactive_days AS (\n  SELECT Local_Date\n  FROM daily\n  GROUP BY Local_Date\n  HAVING COUNTIF(Distance_Km > 0 OR Trip_Count > 0) > 0\n),\ndowntime AS (\n  SELECT d.DeviceId, COUNT(DISTINCT d.Local_Date) AS Unplanned_downtime_days\n  FROM daily d\n  JOIN active_days a ON a.Local_Date = d.Local_Date\n  WHERE d.Distance_Km = 0 AND d.Trip_Count = 0\n  GROUP BY d.DeviceId\n),\nall_devices AS (\n  SELECT DeviceId FROM daily GROUP BY DeviceId\n),\nmeta AS (\n  SELECT DeviceId,\n         ANY_VALUE(DeviceName) AS DeviceName,\n         ANY_VALUE(VehicleType) AS VehicleType\n  FROM (\n    SELECT DeviceId, DeviceName, VehicleType\n    FROM `LatestVehicleMetadata`\n    ORDER BY UTC_ActiveTo DESC\n  )\n  GROUP BY DeviceId\n),\nfaults AS (\n  SELECT f.DeviceId, f.FaultCode, ANY_VALUE(f.FaultCodeDescription) AS FaultCodeDescription, COUNT(*) AS Fault_count\n  FROM `FaultMonitoring` f, q\n  WHERE f.StreamDateTime >= DATETIME(q.qs) AND f.StreamDateTime < DATETIME(DATE_ADD(q.qe, INTERVAL 1 DAY))\n  GROUP BY f.DeviceId, f.FaultCode\n),\ntop_fault AS (\n  SELECT DeviceId, FaultCode, FaultCodeDescription, Fault_count\n  FROM faults\n  QUALIFY ROW_NUMBER() OVER (PARTITION BY DeviceId ORDER BY Fault_count DESC, FaultCode) = 1\n)\nSELECT COALESCE(m.DeviceName, ad.DeviceId) AS Vehicle,\n       m.VehicleType AS Vehicle_type,\n       COALESCE(dt.Unplanned_downtime_days, 0) AS Unplanned_downtime_days,\n       tf.FaultCode AS Most_frequent_fault_code,\n       tf.FaultCodeDescription AS Most_frequent_fault,\n       tf.Fault_count AS Most_frequent_fault_occurrences,\n       COALESCE(dt.Unplanned_downtime_days, 0) *\n         CASE WHEN m.VehicleType = 'MPV' THEN 400 ELSE 800 END AS Estimated_cost_EUR\nFROM all_devices ad\nLEFT JOIN downtime dt ON dt.DeviceId = ad.DeviceId\nLEFT JOIN meta m ON m.DeviceId = ad.DeviceId\nLEFT JOIN top_fault tf ON tf.DeviceId = ad.DeviceId\nORDER BY Unplanned_downtime_days DESC, Vehicle",
          heavy: true,
          rowCount: 50,
          preview: D.spain.downtime.byVehicle.map(function (r) {
            var type = /van/.test(r.label) ? "MPV" : /coach/.test(r.label) ? "Bus" : "Truck";
            return { Vehicle: r.vehicle, Vehicle_type: type, Unplanned_downtime_days: r.downDays, Most_frequent_fault: r.cause, Estimated_cost_EUR: r.estCostEUR };
          }),
        }),
        {
          type: "assistant",
          text:
            "About **38 vehicle-days lost this quarter — roughly €23k in unavailability** — and it's concentrated: the " +
            "top five assets account for ~28 of those days (73%). Two clusters explain almost all of it:\n\n" +
            "**Cluster 1 — the Sprinter vans (Demo - 06, 07, 08):** ~20 down-days between them, all the same root cause " +
            "— the recurring power/connector fault we've been tracking. **Demo - 08 alone is 9.2 days down** this " +
            "quarter, which is exactly why its mileage runs a third of the fleet: it's parked, not lightly scheduled. " +
            "This is the cheapest win on the board — one harness fix across the three vans claws back most of those 20 " +
            "days and ~€8k.\n\n" +
            "**Cluster 2 — the heavy assets (Demo - 28 coach, Demo - 12 truck):** ~8 down-days, and these are your " +
            "*expensive* days — a coach or truck off the road bleeds €800–900/day in lost work, versus ~€400 for a van. " +
            "Both trace to faults already flagged as critical this week (overheat, brakes), so catching those earlier " +
            "is what shortens these spells next quarter.\n\n" +
            "Bottom line: downtime here isn't bad luck spread thin — it's two fixable causes on seven vehicles. Close " +
            "those and you take a visible bite out of both the day count and the €23k.",
        },
        {
          type: "chart",
          title: "Unplanned down-days this quarter · top 5 vehicles",
          bars: bars(D.spain && D.spain.downtime && D.spain.downtime.byVehicle, "label", "downDays"),
        },
      ],
      choices: [
        { label: "🔎 Why does Demo - 08 keep faulting?", say: "Demo - 08 keeps showing up — why? Dig into it and don't stop at the first explanation.", next: "ep12-investigate" },
        { label: "⚠️ Fault codes + severity this week", say: "Show me any fault codes flagged in the last seven days and their severity.", next: "ep-maint-severity" },
        { label: "📅 What's overdue for service?", say: "Which vehicles are overdue for scheduled maintenance right now?", next: "ep-maint-overdue" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* ----------------------------------------- operations · fuel economy by type */
    "ep-ops-fuel": {
      id: "ep-ops-fuel",
      title: "Operations · Fuel economy by type",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Fuel economy reads from each vehicle's engine data. This fleet is two body types — 35 Ford Transit 250 " +
            "cargo vans and 15 F-150 pickups — so let me split consumption and distance that way, and put a dollar " +
            "figure on it. Two numbers your data doesn't hold, so I'll supply them and say so: a fuel price ($3.50 a " +
            "gallon) and the rated mpg, which I'll take from the EPA combined rating for each model.",
        },
        dataAgent({
          database: "demo_vegas",
          prompt: "This month, average fuel economy (mpg) by vehicle type, estimated fuel spend at $3.50 a gallon, and the 3 vehicles furthest below their type's average, with their drivers." + AGENT_NOTRACK,
          summary: "Vans 18.2 mpg \u00b7 pickups 15.1 \u00b7 \u2248$41.5k est. spend \u00b7 3 outliers identified",
          sql: "WITH t_meta AS (\n    SELECT DeviceId\n         , ANY_VALUE(DeviceName) AS DeviceName\n         , ANY_VALUE(COALESCE(VehicleType, 'Unknown')) AS VehicleType\n      FROM `LatestVehicleMetadata`\n     GROUP BY DeviceId\n)\n, t_device AS (\n    SELECT k.DeviceId\n         , SUM(0.621 * k.FuelEnergyDistance_Km) AS Miles\n         , SUM(0.264 * k.TotalFuel_Litres) AS Gallons\n      FROM `VehicleKPI_Daily` k\n     WHERE k.Local_Date >= DATE_TRUNC(CURRENT_DATE(), MONTH)\n       AND k.Local_Date < DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH)\n       AND k.TotalFuel_Litres > 0\n       AND k.FuelEnergyDistance_Km > 0\n     GROUP BY k.DeviceId\n)\n, t_dev_type AS (\n    SELECT d.DeviceId\n         , COALESCE(m.DeviceName, d.DeviceId) AS DeviceName\n         , COALESCE(m.VehicleType, 'Unknown') AS VehicleType\n         , d.Miles\n         , d.Gallons\n         , SAFE_DIVIDE(d.Miles, d.Gallons) AS MPG\n      FROM t_device d\n      LEFT JOIN t_meta m ON d.DeviceId = m.DeviceId\n)\n, t_type AS (\n    SELECT VehicleType\n         , SAFE_DIVIDE(SUM(Miles), SUM(Gallons)) AS Type_MPG\n         , SUM(Gallons) AS Type_Gallons\n         , COUNT(*) AS Vehicle_Count\n      FROM t_dev_type\n     GROUP BY VehicleType\n)\n, t_worst AS (\n    SELECT v.DeviceId, v.DeviceName, v.VehicleType, v.MPG, t.Type_MPG\n         , t.Type_MPG - v.MPG AS Gap_MPG\n         , ROW_NUMBER() OVER (ORDER BY t.Type_MPG - v.MPG DESC) AS rn\n      FROM t_dev_type v\n      JOIN t_type t ON v.VehicleType = t.VehicleType\n     WHERE v.MPG IS NOT NULL AND t.Type_MPG IS NOT NULL\n)\n, t_drivers AS (\n    SELECT tr.DeviceId\n         , STRING_AGG(DISTINCT COALESCE(dm.FullName, dm.DisplayName, tr.DriverId), ', ') AS Drivers\n      FROM `Trip` tr\n      LEFT JOIN `DriverMetadata` dm\n        ON tr.DriverId = dm.DriverId\n       AND tr.UTC_TripStartTimestamp BETWEEN dm.UTC_ActiveFrom AND dm.UTC_ActiveTo\n     WHERE tr.TripStartDateTime >= DATE_TRUNC(CURRENT_DATE(), MONTH)\n       AND tr.TripStartDateTime < DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH)\n       AND tr.DriverId IS NOT NULL\n       AND tr.DriverId != 'UnknownDriverId'\n     GROUP BY tr.DeviceId\n)\nSELECT 'Vehicle type summary' AS Section\n     , t.VehicleType AS Vehicle_Type\n     , CAST(NULL AS STRING) AS Vehicle\n     , ROUND(t.Type_MPG, 2) AS Average_MPG\n     , CAST(NULL AS FLOAT64) AS Vehicle_MPG\n     , CAST(NULL AS FLOAT64) AS MPG_Below_Type_Average\n     , ROUND(t.Type_Gallons, 2) AS Total_Fuel_Gallons\n     , ROUND(t.Type_Gallons * 3.50, 2) AS Est_Fuel_Spend_USD\n     , t.Vehicle_Count AS Vehicle_Count\n     , CAST(NULL AS STRING) AS Drivers\n  FROM t_type t\nUNION ALL\nSELECT 'Furthest below type average'\n     , w.VehicleType\n     , w.DeviceName\n     , ROUND(w.Type_MPG, 2)\n     , ROUND(w.MPG, 2)\n     , ROUND(w.Gap_MPG, 2)\n     , CAST(NULL AS FLOAT64)\n     , CAST(NULL AS FLOAT64)\n     , CAST(NULL AS INT64)\n     , dr.Drivers\n  FROM t_worst w\n  LEFT JOIN t_drivers dr ON w.DeviceId = dr.DeviceId\n WHERE w.rn <= 3\n ORDER BY Section DESC, MPG_Below_Type_Average DESC",
          heavy: true,
          preview: D.vegas.fuel.byType.map(function (t) {
            var spend = Math.round(D.vegas.fuel.monthlyUSD * t.count / 50);
            return { SECTION: "Vehicle type summary", Vehicle_Type: t.type, Vehicle: null, Average_MPG: t.mpg, Vehicle_MPG: null, MPG_Below_Type_Average: null, Total_Fuel_Gallons: Math.round(spend / 3.5), Est_Fuel_Spend_USD: spend, Vehicle_Count: t.count, Drivers: null };
          }).concat(D.vegas.fuel.worstVsTypeAvg.map(function (w) {
            var avg = D.vegas.fuel.byType[0].mpg;
            return { SECTION: "Furthest below type average", Vehicle_Type: D.vegas.fuel.byType[0].type, Vehicle: w.vehicle, Average_MPG: avg, Vehicle_MPG: w.mpg, MPG_Below_Type_Average: Math.round((avg - w.mpg) * 100) / 100, Total_Fuel_Gallons: null, Est_Fuel_Spend_USD: null, Vehicle_Count: null, Drivers: w.driver };
          })),
        }),
        {
          type: "assistant",
          text:
            "Here's the month. The 35 Transit vans average **18.2 mpg** (rated 19.5), the 15 F-150 pickups **15.1** " +
            "(rated 16), and the fleet blends to **17.3**. Total fuel spend is about **$41.5k**.\n\n" +
            "But the average is the boring part. Look at *who's* below it: the three vans dragging the van fleet down — " +
            "**Marcus Bell at 14.9 mpg (-18%)**, Devon Carter at 15.6, Priya Nair at 16.0 — are the **exact same names " +
            "at the top of your speeding and risk lists.** That's not a coincidence: hard speed and harsh events burn " +
            "fuel. Your worst safety drivers are also your worst fuel drivers.\n\n" +
            "Which means one intervention pays three ways. The posted-speed policy you'd run for safety also recovers " +
            "fuel: closing the gap between your fleet (17.3) and its rated economy is worth roughly **6–8%, on the order " +
            "of $2.5–3k a month** — and it lands hardest on the same handful of drivers. Safety, fuel, and emissions, " +
            "one lever.\n\n" +
            "(And the vans' tight, short urban duty cycle is exactly the profile that makes them your EV-conversion " +
            "candidates — happy to make that case next.)",
        },
        {
          type: "chart",
          title: "Average fuel economy by vehicle type · this month (mpg, vs rated)",
          bars: (((D.vegas && D.vegas.fuel && D.vegas.fuel.byType) || []).reduce(function (acc, t) {
            acc.push({ label: t.shortType + " — actual", value: t.mpg });
            acc.push({ label: t.shortType + " — rated", value: t.ratedMpg });
            return acc;
          }, [])),
        },
      ],
      choices: [
        { label: "🔋 Are these EV-replacement candidates?", say: "Which of these vehicles are candidates for EV replacement based on daily mileage patterns?", next: "ep9-ev-vegas" },
        { label: "💤 Where are we losing fuel to idling?", say: "Show me which routes had the longest idle times last week.", next: "ep-ops-idle" },
        { label: "🔔 Run the speed policy that recovers it", say: "Set up a posted-speed alert across the fleet and send it to one fleet manager.", next: "ep2-action" },
        { label: "💰 Roll it into the full ROI case", say: "Roll this into the full picture — where is the fleet leaking money overall?", next: "ep-roi" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* ----------------------------------------- operations · longest idle times */
    "ep-ops-idle": {
      id: "ep-ops-idle",
      title: "Operations · Longest idle times",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "Let me rank last week's idling by driver, and convert the hours into the thing that actually lands in a " +
            "budget meeting — fuel burned and dollars, for zero miles moved.",
        },
        dataAgent({
          database: "demo_vegas",
          prompt: "Last 7 days: total engine idle hours fleet-wide and by driver (top 5), with estimated fuel wasted in gallons, dollars, and CO2." + AGENT_NOTRACK,
          summary: "118 idle-hours fleet \u00b7 \u224859 gal \u00b7 \u2248$210/wk ($10.9k/yr) \u00b7 top 5 = 40%",
          sql: "WITH t_fleet AS (\n    SELECT SUM(IdleDuration_Seconds) AS IdleSeconds\n         , SUM(IdleFuel_Litres) AS IdleFuelLitres\n      FROM `VehicleKPI_Daily`\n     WHERE Local_Date >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)\n       AND Local_Date < CURRENT_DATE()\n)\n, t_driver AS (\n    SELECT DriverId\n         , SUM(IdleDuration_Seconds) AS IdleSeconds\n      FROM `DriverKPI_Daily`\n     WHERE Local_Date >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)\n       AND Local_Date < CURRENT_DATE()\n     GROUP BY DriverId\n)\n, t_top AS (\n    SELECT DriverId, IdleSeconds\n      FROM t_driver\n     WHERE IdleSeconds > 0\n     ORDER BY IdleSeconds DESC\n     LIMIT 5\n)\n, t_rate AS (\n    SELECT SAFE_DIVIDE(IdleFuelLitres, IdleSeconds / 3600) AS LitresPerIdleHour\n      FROM t_fleet\n)\n, t_rows AS (\n    SELECT 'Fleet total' AS Scope\n         , CAST(ROUND(f.IdleSeconds) AS INT64) AS Idle_time\n         , f.IdleFuelLitres * 0.264172 AS Fuel_Gallons\n      FROM t_fleet f\n    UNION ALL\n    SELECT COALESCE(dm.FullName, t.DriverId) AS Scope\n         , CAST(ROUND(t.IdleSeconds) AS INT64) AS Idle_time\n         , (t.IdleSeconds / 3600) * r.LitresPerIdleHour * 0.264172 AS Fuel_Gallons\n      FROM t_top t\n      CROSS JOIN t_rate r\n      LEFT JOIN `DriverMetadata` dm\n        ON dm.DriverId = t.DriverId\n       AND dm.UTC_ActiveTo >= TIMESTAMP(DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY))\n       AND dm.UTC_ActiveFrom < TIMESTAMP(CURRENT_DATE())\n)\nSELECT Scope\n     , Idle_time\n     , ROUND(Fuel_Gallons, 2) AS Estimated_fuel_wasted_gallons\n     , ROUND(Fuel_Gallons * 3.50, 2) AS Estimated_cost_dollars\n     , ROUND(Fuel_Gallons * 8.89, 2) AS Estimated_CO2_kg\n  FROM t_rows\n ORDER BY (Scope = 'Fleet total') DESC, Idle_time DESC",
          columns: [{"name": "SCOPE", "kind": "text"}, {"name": "Idle_time", "kind": "duration_seconds", "display": "hms"}, {"name": "Estimated_fuel_wasted_gallons", "kind": "number"}, {"name": "Estimated_cost_dollars", "kind": "number"}, {"name": "Estimated_CO2_kg", "kind": "number"}],
          preview: [{ SCOPE: "Fleet total", Idle_time: D.vegas.idle.fleetIdleHours7d * 3600, Estimated_fuel_wasted_gallons: D.vegas.idle.gallons, Estimated_cost_dollars: D.vegas.idle.costUSD, Estimated_CO2_kg: D.vegas.idle.co2kg }].concat(
            D.vegas.idle.byDriver.map(function (r) {
              var gal = Math.round(r.costUSD / 3.5 * 100) / 100;
              return { SCOPE: r.driver, Idle_time: Math.round(r.idleHours * 3600), Estimated_fuel_wasted_gallons: gal, Estimated_cost_dollars: r.costUSD, Estimated_CO2_kg: Math.round(gal * 8.89 * 100) / 100 };
            })),
        }),
        {
          type: "assistant",
          text:
            "Last week the fleet idled **118 hours** — about **59 gallons, ~$210, and half a tonne of CO₂ — burned " +
            "going nowhere.** Annualized that's roughly **$10.9k a year** straight out the tailpipe at a standstill.\n\n" +
            "Top idlers (these five are ~40% of it):\n" +
            "- **Hannah Brooks** (Demo - 17) — 6.1 h\n" +
            "- **Eddie Vance** (Demo - 29) — 5.4 h\n" +
            "- **Sam Whitfield** (Demo - 33) — 4.8 h\n" +
            "- **Rosa Mendez** (Demo - 41) — 4.3 h\n" +
            "- **Will Dawson** (Demo - 05) — 3.9 h\n\n" +
            "In Las Vegas heat most of this is AC-on-while-parked — understandable, but it's invisible today because " +
            "nothing flags it in the moment; it only ever surfaces in a report like this one, after the fuel's gone.\n\n" +
            "The fix is one rule: flag any idle past 10 minutes and nudge the driver live. Fleets that do this typically " +
            "cut idle 20–30% in the first month — call it **$2–3k/year recovered** here, plus the emissions win, for a " +
            "rule that takes me ten seconds to create. Want it on?",
        },
        {
          type: "chart",
          title: "Idle hours by driver · last 7 days (top 5)",
          bars: bars(D.vegas && D.vegas.idle && D.vegas.idle.byDriver, "driver", "idleHours"),
        },
      ],
      choices: [
        { label: "🔔 Create an idling alert (>10 min)", say: "Set up an idling alert for anything over 10 minutes and route it to a manager.", next: "ep-ops-idle-alert" },
        { label: "⛽ How's my fuel economy overall?", say: "What is my average fuel economy by vehicle type this month?", next: "ep-ops-fuel" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep-ops-idle-alert": {
      id: "ep-ops-idle-alert",
      title: "Operations · Create idling alert",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text: "Creating the idling rule first — threshold at 10 minutes.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_vegas", typeName: "Rule", entity: { name: "Idling > 10 min" } },
          summary: "Idling rule created",
          write: true,
          result: '{ "result": "Ruleb…idling-10" }',
        },
        {
          type: "assistant",
          text: "Live. Now routing the alert to one fleet manager.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Add",
          args: { database: "demo_vegas", typeName: "Notification", entity: { recipient: "one fleet manager (by name)" } },
          summary: "Idling alerts routed to 1 manager",
          write: true,
          result: '{ "result": "Notificationb…" }',
        },
        {
          type: "assistant",
          text:
            "Done — anything idling past 10 minutes is flagged live now and goes to a manager. Next week's idle list " +
            "should already be shorter, because people get nudged in the moment instead of in a report nobody reads.",
        },
        {
          type: "confirm",
          changes: [
            "Rule \"Idling > 10 min\" created and active on demo_vegas",
            "Notification routed to 1 fleet manager",
          ],
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "Catch it in the moment, not in the monthly."] },
      ],
      choices: [
        { label: "⛽ Now check fuel economy", say: "What is my average fuel economy by vehicle type this month?", next: "ep-ops-fuel" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ----------------------------------------- agentic · assess top 3 safety risks */
    "ep-agentic-safety": {
      id: "ep-agentic-safety",
      title: "Agentic · Top 3 safety risks + fixes",
      db: "demo_vegas",
      events: [
        {
          type: "assistant",
          text:
            "This is an assessment, not a single lookup — so let me gather every safety signal across the fleet, score " +
            "the drivers, check exposure around sensitive areas, then rank the top three risks and pair each with a " +
            "concrete fix and a number.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: "demo_vegas", typeName: "ExceptionEvent", search: { fromDate: "…7 days ago", toDate: "now" } },
          summary: "4,811 exception events this week (≈20,600 / 30 days)",
          result: '{ "result": 4811 }',
        },
        {
          type: "assistant",
          text: "Nearly 5,000 this week. Now the shape of it — scoring drivers and checking where the severe events land.",
        },
        dataAgent({
          database: "demo_vegas",
          prompt: "Fleet safety this week: the share of events by type (speeding, harsh braking, harsh acceleration, seatbelt), the fleet weighted safety score this week and last week, and the drivers with three or more different event types." + AGENT_NOTRACK,
          summary: "score 78 (\u25bc6%) \u00b7 90% speeding \u00b7 3 multi-factor drivers",
          sql: "WITH ev AS (\n  SELECT\n    COUNTIF(LOWER(e.RuleName) LIKE '%speeding%') AS speeding,\n    COUNTIF(LOWER(e.RuleName) LIKE '%harsh%brak%') AS braking,\n    COUNTIF(LOWER(e.RuleName) LIKE '%harsh%accel%') AS accel,\n    COUNTIF(LOWER(e.RuleName) LIKE '%seat%belt%') AS seatbelt\n  FROM `Events` e\n  WHERE e.Event_ActiveFrom >= DATETIME(DATE_TRUNC(CURRENT_DATE(), WEEK))\n    AND e.Event_ActiveFrom < DATETIME(DATE_ADD(DATE_TRUNC(CURRENT_DATE(), WEEK), INTERVAL 1 WEEK))\n    AND (LOWER(e.RuleName) LIKE '%speeding%'\n      OR LOWER(e.RuleName) LIKE '%harsh%brak%'\n      OR LOWER(e.RuleName) LIKE '%harsh%accel%'\n      OR LOWER(e.RuleName) LIKE '%seat%belt%')\n),\ndist AS (\n  SELECT DeviceId, Local_Date, SUM(Distance_Km) AS Distance_Km\n  FROM `VehicleKPI_Daily`\n  WHERE Local_Date >= DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK), INTERVAL 1 WEEK)\n    AND Local_Date < DATE_ADD(DATE_TRUNC(CURRENT_DATE(), WEEK), INTERVAL 1 WEEK)\n  GROUP BY DeviceId, Local_Date\n),\nscore AS (\n  SELECT\n    SAFE_DIVIDE(SUM(IF(s.UTC_Date >= DATE_TRUNC(CURRENT_DATE(), WEEK), s.Safety_Rank * d.Distance_Km, NULL)),\n                SUM(IF(s.UTC_Date >= DATE_TRUNC(CURRENT_DATE(), WEEK), d.Distance_Km, NULL))) AS this_week_score,\n    SAFE_DIVIDE(SUM(IF(s.UTC_Date < DATE_TRUNC(CURRENT_DATE(), WEEK), s.Safety_Rank * d.Distance_Km, NULL)),\n                SUM(IF(s.UTC_Date < DATE_TRUNC(CURRENT_DATE(), WEEK), d.Distance_Km, NULL))) AS last_week_score\n  FROM `VehicleSafety_Daily` s\n  JOIN dist d ON d.DeviceId = s.DeviceId AND d.Local_Date = s.UTC_Date\n  WHERE s.UTC_Date >= DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK), INTERVAL 1 WEEK)\n    AND s.UTC_Date < DATE_ADD(DATE_TRUNC(CURRENT_DATE(), WEEK), INTERVAL 1 WEEK)\n    AND s.Safety_Rank IS NOT NULL AND d.Distance_Km > 0\n),\ndrv AS (\n  SELECT de.DriverId,\n         COUNT(DISTINCT CASE\n           WHEN LOWER(de.RuleName) LIKE '%speeding%' THEN 'speeding'\n           WHEN LOWER(de.RuleName) LIKE '%harsh%brak%' THEN 'braking'\n           WHEN LOWER(de.RuleName) LIKE '%harsh%accel%' THEN 'accel'\n           WHEN LOWER(de.RuleName) LIKE '%seat%belt%' THEN 'seatbelt' END) AS types\n  FROM `DriverEvents_Daily` de\n  WHERE de.Local_Date >= DATE_TRUNC(CURRENT_DATE(), WEEK)\n    AND de.Local_Date < DATE_ADD(DATE_TRUNC(CURRENT_DATE(), WEEK), INTERVAL 1 WEEK)\n  GROUP BY de.DriverId\n),\nmulti AS (\n  SELECT d.DriverId, COALESCE(dm.FullName, dm.DisplayName, d.DriverId) AS Name\n  FROM drv d\n  LEFT JOIN `DriverMetadata` dm\n    ON dm.DriverId = d.DriverId\n   AND CURRENT_TIMESTAMP() BETWEEN dm.UTC_ActiveFrom AND dm.UTC_ActiveTo\n  WHERE d.types >= 3\n)\nSELECT\n  ROUND(SAFE_DIVIDE(ev.speeding, ev.speeding+ev.braking+ev.accel+ev.seatbelt)*100, 1) AS Speeding_share_pct,\n  ROUND(SAFE_DIVIDE(ev.braking, ev.speeding+ev.braking+ev.accel+ev.seatbelt)*100, 1) AS Harsh_braking_share_pct,\n  ROUND(SAFE_DIVIDE(ev.accel, ev.speeding+ev.braking+ev.accel+ev.seatbelt)*100, 1) AS Harsh_acceleration_share_pct,\n  ROUND(SAFE_DIVIDE(ev.seatbelt, ev.speeding+ev.braking+ev.accel+ev.seatbelt)*100, 1) AS Seatbelt_share_pct,\n  ROUND(score.this_week_score, 2) AS Weighted_safety_score_this_week,\n  ROUND(score.last_week_score, 2) AS Weighted_safety_score_last_week,\n  (SELECT COUNT(*) FROM multi) AS Drivers_with_3plus_event_types,\n  (SELECT STRING_AGG(Name, ', ' ORDER BY Name) FROM multi) AS Driver_names_3plus_event_types\nFROM ev CROSS JOIN score",
          heavy: true,
          preview: [
            { Speeding_share_pct: D.vegas.eventMixPct.speeding, Harsh_braking_share_pct: D.vegas.eventMixPct.harshBrake, Harsh_acceleration_share_pct: D.vegas.eventMixPct.harshAccel, Seatbelt_share_pct: D.vegas.eventMixPct.seatbelt,
              Weighted_safety_score_this_week: D.vegas.fleetSafetyScore, Weighted_safety_score_last_week: Math.round(D.vegas.fleetSafetyScore / 0.94),
              Drivers_with_3plus_event_types: 3, Driver_names_3plus_event_types: "Marcus Bell, Sam Whitfield, Tina Alvarez" },
          ],
        }),
        dataAgent({
          database: "demo_vegas",
          prompt: "This month, speeding events on road segments with a posted speed limit of 20 mph or lower, by driver: the street name, the posted limit, the worst speed and the local time of the worst one." + AGENT_NOTRACK,
          summary: "7 events on \u226420 mph school streets \u00b7 3 drivers",
          sql: "WITH t_events AS (\n    SELECT EventId\n         , DeviceId\n         , UTC_ActiveFrom\n         , UTC_ActiveTo\n      FROM `Events`\n     WHERE Event_ActiveFrom >= DATETIME(DATE_TRUNC(CURRENT_DATE(), MONTH))\n       AND Event_ActiveFrom <  DATETIME(DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH))\n       AND LOWER(RuleName) LIKE '%speeding%'\n)\n, t_edges AS (\n    SELECT t_e.EventId\n         , t_e.DeviceId\n         , t_s.RoadName\n         , t_s.SpeedLimit\n         , t_s.MaxSpeed\n         , t_s.UTC_EdgeTimestampFrom\n         , t_s.EdgeFrom_TimeZoneId\n         , t_s.DeviceTimeZoneId\n         , t_s.EdgeTraversal_DateTimeFrom\n      FROM t_events t_e\n      JOIN `Snapped` t_s\n        ON t_s.DeviceId = t_e.DeviceId\n       AND t_s.TripStartDateTime >= DATETIME(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))\n       AND t_s.TripStartDateTime <  DATETIME(DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH))\n       AND t_s.UTC_EdgeTimestampFrom <= t_e.UTC_ActiveTo\n       AND t_s.UTC_EdgeTimestampTo   >= t_e.UTC_ActiveFrom\n     WHERE t_s.SpeedLimit <= 32.1869\n       AND t_s.SpeedLimit > 0\n       AND t_s.MaxSpeed > t_s.SpeedLimit\n)\n, t_driver_edges AS (\n    SELECT t_d.DriverId\n         , t_d.DeviceId\n         , t_d.RoadName\n         , t_d.SpeedLimit\n         , t_d.MaxSpeed\n         , t_d.EdgeTraversal_DateTimeFrom\n         , t_d.EventId\n      FROM (\n        SELECT t_x.*\n             , t_t.DriverId\n          FROM t_edges t_x\n          JOIN `Trip` t_t\n            ON t_t.DeviceId = t_x.DeviceId\n           AND t_t.TripStartDateTime >= DATETIME(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))\n           AND t_t.TripStartDateTime <  DATETIME(DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH))\n           AND t_x.UTC_EdgeTimestampFrom BETWEEN t_t.UTC_TripStartTimestamp AND t_t.UTC_TripEndTimestamp\n      ) t_d\n     WHERE t_d.DriverId IS NOT NULL\n       AND t_d.DriverId != 'UnknownDriverId'\n)\n, t_ranked AS (\n    SELECT DriverId\n         , RoadName\n         , SpeedLimit\n         , MaxSpeed\n         , EdgeTraversal_DateTimeFrom\n         , COUNT(DISTINCT EventId) OVER (PARTITION BY DriverId) AS Speeding_events\n         , ROW_NUMBER() OVER (PARTITION BY DriverId ORDER BY MaxSpeed DESC, EdgeTraversal_DateTimeFrom) AS rn\n      FROM t_driver_edges\n)\nSELECT COALESCE(t_dm.FullName, t_dm.DisplayName, t_r.DriverId) AS Driver\n     , COALESCE(t_r.RoadName, 'Unnamed road') AS Street_name\n     , ROUND(t_r.SpeedLimit * 0.621371, 0) AS Posted_limit_mph\n     , ROUND(t_r.MaxSpeed * 0.621371, 1) AS Worst_speed_mph\n     , t_r.EdgeTraversal_DateTimeFrom AS Worst_speed_local_time\n     , t_r.Speeding_events\n  FROM t_ranked t_r\n  LEFT JOIN `DriverMetadata` t_dm\n    ON t_r.DriverId = t_dm.DriverId\n   AND t_r.EdgeTraversal_DateTimeFrom BETWEEN t_dm.Driver_ActiveFrom AND t_dm.Driver_ActiveTo\n WHERE t_r.rn = 1\n ORDER BY Worst_speed_mph DESC, Driver",
          heavy: true,
          columns: [{"name": "Driver", "kind": "text"}, {"name": "Street_name", "kind": "text"}, {"name": "Posted_limit_mph", "kind": "number"}, {"name": "Worst_speed_mph", "kind": "number"}, {"name": "Worst_speed_local_time", "kind": "local_datetime"}, {"name": "Speeding_events", "kind": "number"}],
          preview: [
            { Driver: "Marcus Bell", Street_name: "N 27th St", Posted_limit_mph: 15, Worst_speed_mph: 34.2, Worst_speed_local_time: "2026-12-03T07:50:12", Speeding_events: 4 },
            { Driver: "Devon Carter", Street_name: "Franklin Ave", Posted_limit_mph: 15, Worst_speed_mph: 29.1, Worst_speed_local_time: "2026-12-08T15:10:40", Speeding_events: 2 },
            { Driver: "Chloe Tran", Street_name: "S 7th St", Posted_limit_mph: 20, Worst_speed_mph: 26.3, Worst_speed_local_time: "2026-12-04T08:05:27", Speeding_events: 1 },
          ],
        }),
        {
          type: "assistant",
          text:
            "Here's the assessment — top three safety risks, ranked by what they'll actually cost you, each with the " +
            "corrective action I'd take:\n\n" +
            "**1. Systemic speeding — the dominant, fleet-wide risk.** 90% of ~4,800 weekly events, and the top ten " +
            "drivers sit within 5% of each other — a tight cluster with no outlier is the signature of a *system* " +
            "(shared routes, limits, expectations), not a few bad actors. It's dragging your fleet safety score to 78, " +
            "below the 82 benchmark and down 6% this week.\n" +
            "→ *Fix:* a fleet-wide posted-speed rule + live alert + a written speed policy. This is also your biggest " +
            "*fuel* lever (~$2.5–3k/mo) — one move, two budgets.\n\n" +
            "**2. Three multi-factor drivers who need a conversation this week.** Most of the fleet is speeding-only, " +
            "but **Marcus Bell** (speed + braking + seatbelt — the combination most predictive of an at-fault crash), " +
            "**Tina Alvarez** (31 harsh accelerations) and **Sam Whitfield** (9 severe brakes, 40% at one intersection) " +
            "stand apart.\n" +
            "→ *Fix:* targeted 1:1 coaching for these three — the cheapest risk you'll buy down all quarter, given an " +
            "at-fault collision runs well into five figures loaded.\n\n" +
            "**3. School-zone exposure at drop-off/dismissal.** 7 speeding events this month on school-grade segments, " +
            "across Marcus Bell, Devon Carter and Chloe Tran — every one during school hours. Low count, very high " +
            "consequence (and reputational).\n" +
            "→ *Fix:* drop school-zone geofences with their posted limits so these are flagged live, and coach the three " +
            "named drivers now.\n\n" +
            "If you do just #1 and #2 this week, you move the fleet score, the fuel bill and your single worst " +
            "collision exposure at the same time. Want me to start — the live speed alert, or the coaching notes?",
        },
        {
          type: "chart",
          title: "This week's exception mix · where the risk actually is",
          bars: (function () {
            var m = (D.vegas && D.vegas.eventMixPct) || {};
            return [
              { label: "Speeding", value: m.speeding },
              { label: "Harsh braking", value: m.harshBrake },
              { label: "Harsh accel", value: m.harshAccel },
              { label: "Seatbelt", value: m.seatbelt },
            ];
          })(),
        },
      ],
      choices: [
        { label: "✅ Do #1 — create the speed alert now", say: "Do #1 — set up the fleet-wide posted-speed alert and send it to one fleet manager.", next: "ep2-action" },
        { label: "🧑‍🏫 Do #2 — draft the coaching notes", say: "Identify the drivers who need coaching and draft a summary I can send to their manager.", next: "ep-agentic-coaching" },
        { label: "🏫 Do #3 — geofence the school zones", say: "Create the school-zone geofences with speeding alerts so we catch drop-off speeding live.", next: "ep-safety-schoolzone-create" },
        { label: "💰 What's all this worth? (ROI case)", say: "What's all this worth — total the recoverable savings and build me the ROI case.", next: "ep-roi" },
        { label: "🚦 Show the full driver scorecard", say: "Who are my ten riskiest drivers this week, and their top events?", next: "ep-safety-risk" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    /* ----------------------------------------- agentic · coaching summary draft */
    "ep-agentic-coaching": {
      id: "ep-agentic-coaching",
      title: "Agentic · Draft coaching summary",
      db: "demo_vegas",
      events: [
        { type: "system", text: "This flow spans two connectors: Geotab + Gmail." },
        {
          type: "assistant",
          text:
            "The useful coaching list isn't \"everyone who sped\" — that's a policy problem, not a coaching one. It's the " +
            "handful whose risk is *individual* and specific. Let me pull the facts behind the lowest scores, then pick " +
            "the one concrete thing each driver should hear.",
        },
        dataAgent({
          database: "demo_vegas",
          prompt: "For the three drivers with the lowest weighted safety score this week, give the score, their event counts by type this week, and their harsh brakes in the last 30 days with the place and hour where those cluster." + AGENT_NOTRACK,
          summary: "3 lowest scores \u00b7 the specific facts behind each",
          sql: "WITH wk AS (\n  SELECT DATE_TRUNC(CURRENT_DATE(), WEEK) AS wk_start\n),\nscores AS (\n  SELECT ds.DriverId,\n         AVG(0.30 * ds.Speeding_Rank\n           + 0.25 * ds.HarshBraking_Rank\n           + 0.15 * ds.HarshAcceleration_Rank\n           + 0.15 * ds.HarshCornering_Rank\n           + 0.15 * ds.Seatbelt_Rank) AS Weighted_safety_score\n  FROM `DriverSafety_Daily` ds, wk\n  WHERE ds.UTC_Date >= wk.wk_start\n    AND ds.UTC_Date < DATE_ADD(wk.wk_start, INTERVAL 7 DAY)\n    AND ds.Speeding_Rank IS NOT NULL\n    AND ds.HarshBraking_Rank IS NOT NULL\n    AND ds.HarshAcceleration_Rank IS NOT NULL\n    AND ds.HarshCornering_Rank IS NOT NULL\n    AND ds.Seatbelt_Rank IS NOT NULL\n  GROUP BY ds.DriverId\n),\nworst AS (\n  SELECT DriverId, Weighted_safety_score\n  FROM scores\n  ORDER BY Weighted_safety_score ASC\n  LIMIT 3\n),\nevent_counts AS (\n  SELECT de.DriverId,\n         STRING_AGG(CONCAT(de.RuleName, ': ', CAST(de.cnt AS STRING)), '; ' ORDER BY de.cnt DESC) AS Event_counts_by_type_this_week,\n         SUM(de.cnt) AS Total_events_this_week\n  FROM (\n    SELECT d.DriverId, d.RuleName, SUM(d.EventCount) AS cnt\n    FROM `DriverEvents_Daily` d, wk\n    WHERE d.Local_Date >= wk.wk_start\n      AND d.Local_Date < DATE_ADD(wk.wk_start, INTERVAL 7 DAY)\n      AND d.DriverId IN (SELECT DriverId FROM worst)\n    GROUP BY d.DriverId, d.RuleName\n  ) de\n  GROUP BY de.DriverId\n),\ntrips AS (\n  SELECT t.DriverId, t.DeviceId, t.UTC_TripStartTimestamp, t.UTC_TripEndTimestamp\n  FROM `Trip` t\n  WHERE t.TripStartDateTime >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 31 DAY)\n    AND t.DriverId IN (SELECT DriverId FROM worst)\n),\nbrakes AS (\n  SELECT tr.DriverId, e.EventId, e.DeviceId, e.UTC_ActiveFrom, e.Event_ActiveFrom\n  FROM `Events` e\n  JOIN trips tr\n    ON e.DeviceId = tr.DeviceId\n   AND e.UTC_ActiveFrom >= tr.UTC_TripStartTimestamp\n   AND e.UTC_ActiveFrom < tr.UTC_TripEndTimestamp\n  WHERE e.Event_ActiveFrom >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 30 DAY)\n    AND LOWER(e.RuleName) LIKE '%harsh%brak%'\n),\nbrake_loc AS (\n  SELECT b.DriverId, b.EventId, EXTRACT(HOUR FROM b.Event_ActiveFrom) AS Hour_of_day,\n         g.GeoPoint\n  FROM brakes b\n  JOIN `GpsLogs` g\n    ON g.DeviceId = b.DeviceId\n   AND g.GpsDateTime >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 31 DAY)\n   AND g.UTC_GpsTimestamp BETWEEN TIMESTAMP_SUB(b.UTC_ActiveFrom, INTERVAL 30 SECOND)\n                              AND TIMESTAMP_ADD(b.UTC_ActiveFrom, INTERVAL 30 SECOND)\n  QUALIFY ROW_NUMBER() OVER (PARTITION BY b.EventId\n                             ORDER BY ABS(TIMESTAMP_DIFF(g.UTC_GpsTimestamp, b.UTC_ActiveFrom, SECOND))) = 1\n),\nbrake_cluster AS (\n  SELECT DriverId, ST_GEOHASH(GeoPoint, 7) AS Cell, Hour_of_day, COUNT(*) AS n\n  FROM brake_loc\n  GROUP BY DriverId, Cell, Hour_of_day\n),\ntop_cluster AS (\n  SELECT DriverId, Cell, Hour_of_day, n\n  FROM brake_cluster\n  QUALIFY ROW_NUMBER() OVER (PARTITION BY DriverId ORDER BY n DESC, Hour_of_day) = 1\n),\nbrake_totals AS (\n  SELECT DriverId, COUNT(DISTINCT EventId) AS Harsh_brakes_last_30_days\n  FROM brakes\n  GROUP BY DriverId\n)\nSELECT w.DriverId,\n       COALESCE(dm.FullName, dm.DisplayName, w.DriverId) AS Driver_name,\n       ROUND(w.Weighted_safety_score, 2) AS Weighted_safety_score,\n       ec.Event_counts_by_type_this_week,\n       ec.Total_events_this_week,\n       bt.Harsh_brakes_last_30_days,\n       tc.Cell AS Top_brake_cluster_geohash7,\n       rg.CityName AS Top_cluster_city,\n       tc.Hour_of_day AS Top_cluster_hour,\n       tc.n AS Top_cluster_brake_count\nFROM worst w\nLEFT JOIN `DriverMetadata` dm\n  ON dm.DriverId = w.DriverId\n AND CURRENT_TIMESTAMP() BETWEEN dm.UTC_ActiveFrom AND dm.UTC_ActiveTo\nLEFT JOIN event_counts ec ON ec.DriverId = w.DriverId\nLEFT JOIN brake_totals bt ON bt.DriverId = w.DriverId\nLEFT JOIN top_cluster tc ON tc.DriverId = w.DriverId\nLEFT JOIN `ReverseGeocoding_Geohash7` rg ON rg.Geohash = tc.Cell\nORDER BY w.Weighted_safety_score ASC",
          heavy: true,
          preview: [
            { Driver_name: "Marcus Bell", Weighted_safety_score: 47, Event_counts_by_type_this_week: "Speeding: 109; Harsh Braking: 14; Seatbelt: 8", Total_events_this_week: 131, Harsh_brakes_last_30_days: 39, Top_brake_cluster_geohash7: null, Top_cluster_city: null, Top_cluster_hour: null, Top_cluster_brake_count: null },
            { Driver_name: "Tina Alvarez", Weighted_safety_score: 52, Event_counts_by_type_this_week: "Speeding: 74; Harsh Acceleration: 31; Harsh Cornering: 14", Total_events_this_week: 119, Harsh_brakes_last_30_days: 47, Top_brake_cluster_geohash7: null, Top_cluster_city: null, Top_cluster_hour: null, Top_cluster_brake_count: null },
            { Driver_name: "Sam Whitfield", Weighted_safety_score: 55, Event_counts_by_type_this_week: "Speeding: 56; Harsh Braking: 41; Harsh Cornering: 5", Total_events_this_week: 102, Harsh_brakes_last_30_days: 58, Top_brake_cluster_geohash7: "9qqj4ks", Top_cluster_city: "Las Vegas", Top_cluster_hour: 16, Top_cluster_brake_count: 23 },
          ],
        }),
        dataAgent({
          database: "demo_vegas",
          prompt: "This month, speeding events on road segments with a posted speed limit of 20 mph or lower, for Marcus Bell, Tina Alvarez and Sam Whitfield: the count, the street name, the posted limit and the worst speed." + AGENT_NOTRACK,
          summary: "school-zone streets this month \u00b7 Marcus Bell 4, the others 0",
          sql: "WITH t_events AS (\n    SELECT EventId\n         , DeviceId\n         , UTC_ActiveFrom\n         , UTC_ActiveTo\n      FROM `Events`\n     WHERE Event_ActiveFrom >= DATETIME(DATE_TRUNC(CURRENT_DATE(), MONTH))\n       AND Event_ActiveFrom <  DATETIME(DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH))\n       AND LOWER(RuleName) LIKE '%speeding%'\n)\n, t_edges AS (\n    SELECT t_e.EventId\n         , t_e.DeviceId\n         , t_s.RoadName\n         , t_s.SpeedLimit\n         , t_s.MaxSpeed\n         , t_s.UTC_EdgeTimestampFrom\n         , t_s.EdgeFrom_TimeZoneId\n         , t_s.DeviceTimeZoneId\n         , t_s.EdgeTraversal_DateTimeFrom\n      FROM t_events t_e\n      JOIN `Snapped` t_s\n        ON t_s.DeviceId = t_e.DeviceId\n       AND t_s.TripStartDateTime >= DATETIME(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))\n       AND t_s.TripStartDateTime <  DATETIME(DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH))\n       AND t_s.UTC_EdgeTimestampFrom <= t_e.UTC_ActiveTo\n       AND t_s.UTC_EdgeTimestampTo   >= t_e.UTC_ActiveFrom\n     WHERE t_s.SpeedLimit <= 32.1869\n       AND t_s.SpeedLimit > 0\n       AND t_s.MaxSpeed > t_s.SpeedLimit\n)\n, t_driver_edges AS (\n    SELECT t_d.DriverId\n         , t_d.DeviceId\n         , t_d.RoadName\n         , t_d.SpeedLimit\n         , t_d.MaxSpeed\n         , t_d.EdgeTraversal_DateTimeFrom\n         , t_d.EventId\n      FROM (\n        SELECT t_x.*\n             , t_t.DriverId\n          FROM t_edges t_x\n          JOIN `Trip` t_t\n            ON t_t.DeviceId = t_x.DeviceId\n           AND t_t.TripStartDateTime >= DATETIME(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))\n           AND t_t.TripStartDateTime <  DATETIME(DATE_ADD(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH))\n           AND t_x.UTC_EdgeTimestampFrom BETWEEN t_t.UTC_TripStartTimestamp AND t_t.UTC_TripEndTimestamp\n      ) t_d\n     WHERE t_d.DriverId IN (SELECT DriverId FROM `DriverMetadata` WHERE FullName IN ('Marcus Bell', 'Tina Alvarez', 'Sam Whitfield'))\n       AND t_d.DriverId != 'UnknownDriverId'\n)\n, t_ranked AS (\n    SELECT DriverId\n         , RoadName\n         , SpeedLimit\n         , MaxSpeed\n         , EdgeTraversal_DateTimeFrom\n         , COUNT(DISTINCT EventId) OVER (PARTITION BY DriverId) AS Speeding_events\n         , ROW_NUMBER() OVER (PARTITION BY DriverId ORDER BY MaxSpeed DESC, EdgeTraversal_DateTimeFrom) AS rn\n      FROM t_driver_edges\n)\nSELECT COALESCE(t_dm.FullName, t_dm.DisplayName, t_r.DriverId) AS Driver\n     , COALESCE(t_r.RoadName, 'Unnamed road') AS Street_name\n     , ROUND(t_r.SpeedLimit * 0.621371, 0) AS Posted_limit_mph\n     , ROUND(t_r.MaxSpeed * 0.621371, 1) AS Worst_speed_mph\n     , t_r.EdgeTraversal_DateTimeFrom AS Worst_speed_local_time\n     , t_r.Speeding_events\n  FROM t_ranked t_r\n  LEFT JOIN `DriverMetadata` t_dm\n    ON t_r.DriverId = t_dm.DriverId\n   AND t_r.EdgeTraversal_DateTimeFrom BETWEEN t_dm.Driver_ActiveFrom AND t_dm.Driver_ActiveTo\n WHERE t_r.rn = 1\n ORDER BY Worst_speed_mph DESC, Driver",
          heavy: true,
          columns: [{"name": "Driver", "kind": "text"}, {"name": "Street_name", "kind": "text"}, {"name": "Posted_limit_mph", "kind": "number"}, {"name": "Worst_speed_mph", "kind": "number"}, {"name": "Worst_speed_local_time", "kind": "local_datetime"}, {"name": "Speeding_events", "kind": "number"}],
          preview: [
            { Driver: "Marcus Bell", Street_name: "N 27th St", Posted_limit_mph: 15, Worst_speed_mph: 34.2, Worst_speed_local_time: "2026-12-03T07:50:12", Speeding_events: 4 },
          ],
        }),
        {
          type: "assistant",
          text:
            "Three drivers, three different conversations — drafting a note your line manager can act on directly, one " +
            "specific and fair paragraph each. Leaving it in Drafts, not sending it.",
        },
        {
          type: "tool",
          server: "gmail",
          name: "create_draft",
          args: { to: "ops-manager@test-mailbox.example", subject: "1:1 safety coaching — 3 drivers this week (with specifics)" },
          summary: "Draft saved (NOT sent)",
          write: true,
          openByDefault: true,
          result:
            "To: ops-manager@test-mailbox.example\n" +
            "Subject: 1:1 safety coaching — 3 drivers this week (with specifics)\n\n" +
            "Hi,\n\n" +
            "Three drivers stand out this week for *individual* coaching (the broader speeding is a fleet-wide policy " +
            "issue I'm handling separately with a live alert — please don't single people out for that one).\n\n" +
            "1) Marcus Bell (Demo - 08) — highest-risk driver this week, safety score 47. It's not one habit, it's the " +
            "stack: speeding, harsh braking, 8 unbelted starts, and 4 speeding events in school zones at drop-off " +
            "(34 mph in a posted 15 near Walter Bracken). Lead with the seatbelt and the school zones — those are " +
            "non-negotiable and easiest to fix immediately.\n\n" +
            "2) Tina Alvarez (Demo - 22) — 31 harsh accelerations, trending up. Aggressive launches; hard on fuel and " +
            "the drivetrain as well as risk. Talking point: smooth starts, and it'll show up in her economy too.\n\n" +
            "3) Sam Whitfield (Demo - 33) — 9 severe braking events, and 40% of them are at the same corner (W " +
            "Charleston & S Rancho, 4–6pm). Worth coaching the approach AND looking at re-sequencing his afternoon run " +
            "— this is partly a route problem, so please don't frame it as all on him.\n\n" +
            "Happy to attach the per-event detail for any of these if useful in the conversation.\n\n" +
            "Thanks",
        },
        {
          type: "assistant",
          text:
            "Draft's saved, not sent — open the card above to read it. Each driver gets a specific, evidence-backed " +
            "paragraph and a fair framing: Marcus's seatbelt and school-zone events lead because they're the " +
            "non-negotiables; Tina's note connects her habit to fuel so it's not just a telling-off; and Sam's " +
            "explicitly flags that his issue is partly the route, not just him.\n\n" +
            "That's the difference between a coaching note a manager can use tomorrow and a leaderboard that just names " +
            "and shames. (This demo points at a test mailbox, and the driver names are fictional — never a real " +
            "recipient or record.)",
        },
      ],
      choices: [
        { label: "📤 Send it to the manager now", say: "It looks right — send the coaching summary now.", next: "ep-coaching-send" },
        { label: "🛡️ Assess the top 3 risks behind this", say: "Assess my fleet for the top three safety risks and suggest corrective actions.", next: "ep-agentic-safety" },
        { label: "🔔 Set the live speed alert instead", say: "Skip the email — just set up the fleet-wide posted-speed alert.", next: "ep2-action" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep-coaching-send": {
      id: "ep-coaching-send",
      title: "Agentic · Send coaching summary",
      db: "demo_vegas",
      events: [
        {
          type: "tool",
          server: "gmail",
          name: "send_message",
          args: { draftId: "r-…coaching" },
          summary: "Sent to ops-manager@test-mailbox.example",
          write: true,
          result: '{ "messageId": "r-…", "status": "sent" }',
        },
        {
          type: "assistant",
          text:
            "Sent. The manager now has Marcus, Tina and Sam each with a specific, fair talking point — and the framing " +
            "that the wider speeding is a policy fix, not three scapegoats. The conversations start in the right place. " +
            "The live speed alert is the natural companion to this if you haven't set it yet.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "From fleet data to a manager's inbox, in one ask."] },
      ],
      choices: [
        { label: "🔔 Now set the live speed alert", say: "Now set up the fleet-wide posted-speed alert and route it to a manager.", next: "ep2-action" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* --------------------------- warehouse · Geotab → MotherDuck teaching path */
    "warehouse-intro": {
      id: "warehouse-intro",
      title: "Warehouse · simplest path",
      mode: "warehouse",
      events: [
        {
          type: "system",
          text: "Starting from an already-connected Geotab MCP server and a MotherDuck Lite account.",
        },
        {
          type: "assistant",
          text:
            "**Is this even a good idea? Yes — once your questions get bigger than a single API call.**\n\n" +
            "The live MCP connector is great at point questions about current state. A warehouse is for the analytical ones: **joining trips + faults + exceptions + GPS together**, joining all of that **against your own data** — fuel cards, maintenance ERP, payroll, weather — aggregating the **whole fleet at once**, slicing by group or vehicle type, and yes, trends over time too. You ask them **repeatedly and cheaply** without re-pulling from the live API, on data you **own and control**, so you can hang dashboards, scheduled briefs and agent skills off it. The connector is the access layer; MotherDuck is the durable memory layer. (If you want the battle-tested, non-MCP route instead, Geotab's open-source **MyGeotab API Adapter** has replicated fleet data into Postgres/SQL Server for years — ask *“Is this what Geotab recommends?”* below.)\n\n" +
            "Here's the genuinely cool part: **the assistant orchestrates the entire pipeline with MCP calls** — no ETL service, no Airflow, no glue code. It asks Geotab (MCP) for the data and tells MotherDuck (MCP) to load, transform and schedule it. Extract, load, transform, refresh — all just tool calls in this chat. Geotab's data agent (`AskDataAgent`) even hands back a **signed CSV URL** for every answer, and MotherDuck reads it *directly*, so nothing is ever downloaded.\n\n" +
            "And we pick **MotherDuck specifically for its free tier**: a 50-vehicle fleet runs at **$0** for years, so you can stand this whole thing up without a budget conversation.\n\n" +
            "So here's the plan: one concrete loop first — ask for raw GPS rows, load the signed CSV into `gps_points`, query it. Once that works, the reason for bronze/silver/gold becomes obvious: repeatable loads, typed rows, dedup, provenance, quality checks, and cost controls.",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "No tables yet",
          subtitle: "The first mental model is just: a CSV result becomes stored warehouse rows.",
          metrics: [
            { label: "Source", value: D.warehouse.source },
            { label: "First table", value: "gps_points" },
            { label: "Architecture", value: "not yet" },
            { label: "Goal", value: "see rows land" },
          ],
          stages: D.warehouse.stages.empty,
          note: "👉 Open the Warehouse panel at the top of the chat — it tracks every table as we build it (empty for now). Bronze/silver/gold is intentionally not introduced yet; it will make more sense after the direct load works.",
        },
      ],
      choices: [
        { label: "🦆 Start with GPS rows", say: "I already connected the Geotab MCP and created a free-tier MotherDuck account. Build me a warehouse starting with GPS points.", next: "warehouse-setup" },
        { label: "❓ Is this what Geotab recommends?", say: "Is this what Geotab recommends?", next: "warehouse-geotab-recommendation" },
        { label: "❓ What is MotherDuck?", say: "Before we start — what actually is MotherDuck?", next: "warehouse-what-is" },
        { label: "↩︎ Back to fleet simulator", say: "Take me back to the main simulator.", next: "hub" },
      ],
    },

    "warehouse-geotab-recommendation": {
      id: "warehouse-geotab-recommendation",
      title: "Warehouse · Geotab recommendation?",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Not as an official recommendation. This MCP-orchestrated Geotab → MotherDuck warehouse path is a **proof of concept**: new, interesting in this MCP world, and not yet tested at scale. The assistant can coordinate both sides — ask Geotab for rows, then ask MotherDuck to load and transform them — without a separate ETL service.\n\n" +
            "The proven pattern Geotab customers have used for years is the open-source **[MyGeotab API Adapter](https://github.com/Geotab/mygeotab-api-adapter/blob/master/MyGeotabAPIAdapter/README.md)** — a mature .NET service (no MCP involved) that replicates your fleet data into your own **PostgreSQL or SQL Server** database. It pulls incrementally through MyGeotab data feeds (GPS logs, trips, faults, and more), keeps device/user/zone reference data cached, and ships with production plumbing: retries, transactions, partition maintenance. Standing it up is a classic, well-documented data engineering project — you run the service once and your database fills itself.\n\n" +
            "So the honest framing: **MyGeotab API Adapter** for battle-tested replication into Postgres/SQL Server you operate yourself; **this MCP + MotherDuck path** for a lightweight, conversation-driven warehouse you can stand up in a chat at $0. We'll keep updating this node as the MCP approach matures.",
        },
      ],
      choices: [
        { label: "🦆 Continue with GPS rows", say: "Understood. Continue with the experimental MCP path and start with GPS rows.", next: "warehouse-setup" },
        { label: "⏱ How fresh can the MCP path get?", say: "The adapter polls every few seconds. How fresh can this MCP warehouse actually be?", next: "warehouse-freshness" },
        { label: "❓ What is MotherDuck?", say: "Before we start — what actually is MotherDuck?", next: "warehouse-what-is" },
        { label: "↩︎ Back to the warehouse intro", say: "Go back to the warehouse intro.", next: "warehouse-intro" },
      ],
    },

    "warehouse-what-is": {
      id: "warehouse-what-is",
      title: "Warehouse · what is MotherDuck",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "**MotherDuck** is a serverless analytics warehouse built on **DuckDB** — the fast in-process SQL engine. You get DuckDB's speed with cloud storage, sharing and scale, plus a generous free tier, so a fleet warehouse like the one we're about to build can start at **$0**.\n\n" +
            "Why it fits this Geotab workflow specifically:\n" +
            "- It can read the **signed CSV URLs** the Geotab data agent returns *directly* — `read_csv_auto('https://…')`, no download and no separate ETL service.\n" +
            "- It speaks standard **DuckDB SQL** (window functions, `DISTINCT ON`, `QUALIFY`, spatial + H3), so the bronze/silver/gold transforms are just SQL.\n" +
            "- The `query` / `query_rw` tools the assistant calls here are the real MotherDuck MCP interface — what you see is what you'd run.\n\n" +
            "Full docs, the free tier and pricing are on their site: **[motherduck.com](https://motherduck.com)**.",
        },
      ],
      choices: [
        { label: "🦆 Start with GPS rows", say: "Got it. Now build me a warehouse starting with GPS points.", next: "warehouse-setup" },
        { label: "↩︎ Back to the warehouse intro", say: "Go back to the warehouse intro.", next: "warehouse-intro" },
        { label: "⚡ Back to fleet simulator", say: "Take me back to the main simulator.", next: "hub" },
      ],
    },

    "warehouse-setup": {
      id: "warehouse-setup",
      title: "Warehouse · get many points",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "I'll ask the Geotab data agent for raw GPS rows with exact columns. No dashboard, no summary — and I'll tell it not to filter on `IsTracked` or `GpsValid`, because left to its defaults it trims the fleet. The response is small: the SQL it ran, a 20-row preview, the row count, and a signed CSV URL that MotherDuck can read directly.",
        },
        dataAgent({
          database: "demo_spain",
          bulk: true,
          prompt: "List every GPS position log recorded after 2026-06-26 01:42:40 UTC, across all devices. Return these exact columns: DeviceId, DeviceName, DeviceTimeZoneId, Latitude, Longitude, GpsDateTime, Speed. Use UTC. Do not summarize or aggregate — return the raw position rows. Include every device; do not filter on IsTracked, GpsValid, speed, or ignition.",
          summary: "signed CSV URL returned · 157,419 GPS rows",
          sql: "SELECT g.DeviceId\n     , COALESCE(m.DeviceName, g.DeviceId) AS DeviceName\n     , g.DeviceTimeZoneId\n     , g.Latitude\n     , g.Longitude\n     , g.UTC_GpsTimestamp AS GpsDateTime\n     , g.Speed\n  FROM `GpsLogs` g\n  LEFT JOIN `LatestVehicleMetadata` m\n    ON g.DeviceId = m.DeviceId\n   AND g.UTC_GpsTimestamp BETWEEN m.UTC_ActiveFrom AND m.UTC_ActiveTo\n WHERE g.GpsDateTime >= DATETIME '2026-06-24 00:00:00'\n   AND g.UTC_GpsTimestamp > TIMESTAMP '2026-06-26 01:42:40 UTC'\n ORDER BY g.UTC_GpsTimestamp, g.DeviceId",
          rowCount: 157419,
          preview: [
            { DeviceId: "b2", DeviceName: "Demo - 02", DeviceTimeZoneId: "Etc/UTC", Latitude: 39.4699, Longitude: -0.3763, GpsDateTime: "2026-06-26T01:42:41.120000+00:00", Speed: 48 },
            { DeviceId: "bE", DeviceName: "Demo - 14", DeviceTimeZoneId: "Etc/UTC", Latitude: 39.4731, Longitude: -0.3808, GpsDateTime: "2026-06-26T01:42:42.003000+00:00", Speed: 0 },
            { DeviceId: "b1F", DeviceName: "Demo - 31", DeviceTimeZoneId: "Etc/UTC", Latitude: 39.4564, Longitude: -0.3521, GpsDateTime: "2026-06-26T01:42:43.517000+00:00", Speed: 67 },
          ],
        }),
        {
          type: "assistant",
          text: "Got it — the agent reports **157,419 rows** in one signed CSV (the URL expires in ~24h). I checked the SQL it ran: `FROM GpsLogs`, the seven columns I asked for, no extra filters. Nothing is stored yet. Want me to load it straight into a MotherDuck table?",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "gps_points ready",
          subtitle: "We have not modeled anything yet — we just have a large result set ready for MotherDuck.",
          metrics: [
            { label: "Rows", value: "157,419" },
            { label: "Columns", value: "7" },
            { label: "Format", value: "signed CSV" },
            { label: "Expires", value: "~24h" },
          ],
          stages: D.warehouse.stages.schemas,
          note: "This is the simplest bridge: a large signed CSV result can be read directly into MotherDuck.",
        },
      ],
      choices: [
        { label: "📥 Load the CSV into MotherDuck", say: "Now create one MotherDuck table and load that signed CSV URL into it.", next: "warehouse-first-load" },
        { label: "↩︎ Back to main simulator", say: "Take me back to the main simulator.", next: "hub" },
      ],
    },

    "warehouse-first-load": {
      id: "warehouse-first-load",
      title: "Warehouse · one-table load",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Now create **one table** called `gps_points`, then let MotherDuck read the signed CSV URL directly. No Python download, no local file, no ETL service — just MCP calls.",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query_rw",
          write: true,
          args: { sql: "CREATE DATABASE IF NOT EXISTS geotab_demo_spain; CREATE OR REPLACE TABLE geotab_demo_spain.gps_points AS SELECT * FROM read_csv_auto('<data_uri>', all_varchar=true);" },
          summary: "gps_points created from the data agent's CSV",
          result: "157,419 rows loaded into geotab_demo_spain.gps_points (matches the agent's row_count)",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query",
          args: { sql: "SELECT DeviceName, Latitude, Longitude, GpsDateTime, Speed FROM geotab_demo_spain.gps_points LIMIT 5;" },
          summary: "table is queryable",
          result: "5 sample GPS rows returned · columns are still strings because this is the simple first pass",
        },
        {
          type: "assistant",
          text: "Done — `gps_points` holds all 157,419 rows and the test query returns them. Notice the columns came back as raw strings; that's the first thing we'll fix.",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "gps_points loaded",
          subtitle: "A beginner can now see the loop: signed CSV → MotherDuck table → SQL query.",
          metrics: [
            { label: "Table", value: "gps_points" },
            { label: "Rows", value: "157,419" },
            { label: "Load path", value: "read_csv_auto" },
            { label: "Types", value: "raw strings" },
          ],
          stages: D.warehouse.stages.loaded,
          note: "👉 Open the Warehouse panel to watch gps_points fill — expand its sample rows to see the raw strings land. This direct table is intentionally naive: perfect for teaching the connection, but not yet safe for repeated daily loads.",
        },
      ],
      choices: [
        { label: "🧠 Why isn't one table enough?", say: "This works, but before I schedule it daily, follow this skill and show me why one raw table isn't production-ready: [https://github.com/fhoffa/geotab-vibe-guide/blob/main/skills/geotab-motherduck-warehouse/SKILL.md](https://github.com/fhoffa/geotab-vibe-guide/blob/main/skills/geotab-motherduck-warehouse/SKILL.md)", next: "warehouse-layering" },
        { label: "↩︎ Back to main simulator", say: "Take me back to the main simulator.", next: "hub" },
      ],
    },

    "warehouse-layering": {
      id: "warehouse-layering",
      title: "Warehouse · why layers appear",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Following the [geotab-motherduck-warehouse skill](https://github.com/fhoffa/geotab-vibe-guide/blob/main/skills/geotab-motherduck-warehouse/SKILL.md) you pointed me at. The one-table load worked, but three problems show up the moment you run it again tomorrow:\n\n" +
            "- The signed CSV URL expires, so you need a durable copy of exactly what the data agent returned.\n" +
            "- The agent writes fresh SQL every call, and its choices drift (look-back, timestamp column, an added filter), so repeated loads need dedup and provenance.\n" +
            "- Raw CSV columns are strings; analytics need typed timestamps, numbers and stable keys.\n\n" +
            "So we refactor the simple `gps_points` table into layers: **bronze** keeps the raw/replayable rows, **silver** is typed and deduped, and **gold** is the business-ready table.",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query_rw",
          write: true,
          args: { sql: "CREATE SCHEMA IF NOT EXISTS bronze; CREATE SCHEMA IF NOT EXISTS silver; CREATE SCHEMA IF NOT EXISTS gold; CREATE OR REPLACE TABLE bronze.gps_raw AS SELECT *, 'bootstrap' AS _batch_id, now() AS _loaded_at, 'agent_csv' AS _source_channel, 'gs://…/query-results/<uuid>/turn_0.csv' AS _source_uri FROM geotab_demo_spain.gps_points; CREATE OR REPLACE TABLE silver.planet_gps_pings AS SELECT DISTINCT DeviceId, DeviceName, DeviceTimeZoneId, try_cast(Latitude AS DOUBLE) AS latitude, try_cast(Longitude AS DOUBLE) AS longitude, try_cast(GpsDateTime AS TIMESTAMP) AS gps_datetime_utc, try_cast(Speed AS DOUBLE) AS speed_kmh FROM bronze.gps_raw WHERE DeviceId IS NOT NULL AND GpsDateTime IS NOT NULL;" },
          summary: "simple table refactored into bronze + silver",
          result: "bronze.gps_raw keeps 157,419 raw rows · silver.planet_gps_pings keeps typed/deduped rows",
        },
        {
          type: "assistant",
          text: "Refactored — **bronze** keeps the raw replay copy, **silver** holds the typed, deduped rows. Same data, now safe to reload daily.",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "Layered tables",
          subtitle: "The simulator introduces bronze/silver/gold only after the simple CSV-to-table path works.",
          metrics: [
            { label: "Bronze", value: "raw replay" },
            { label: "Silver", value: "typed rows" },
            { label: "Gold", value: "later marts" },
            { label: "Why", value: "repeatable loads" },
          ],
          stages: D.warehouse.stages.layered,
          note: "👉 In the Warehouse panel you can now see the bronze/silver/gold split. Bronze/silver/gold is not ceremony — it fixes URL expiry, overlap, type casting, dedup and provenance.",
        },
      ],
      choices: [
        { label: "🔁 Show the incremental refresh", say: "Now show the daily incremental refresh with watermarks and dedup.", next: "warehouse-incremental" },
        { label: "↩︎ Back to main simulator", say: "Take me back to the main simulator.", next: "hub" },
      ],
    },

    "warehouse-incremental": {
      id: "warehouse-incremental",
      title: "Warehouse · incremental refresh",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Now I can run the daily version safely: I ask MotherDuck for the silver watermark, hand that timestamp to the data agent, land the new CSV in bronze, then insert only rows newer than the watermark into silver.\n\n" +
            "This step is where the earlier layers pay off: the agent writes new SQL on every call, so **read the returned SQL every time** before loading (it can add a filter you didn't ask for, or switch timestamp columns), **check `row_count`** against what lands, and let the natural-key dedup absorb any overlap at the watermark.",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query",
          args: { sql: "SELECT max(GpsDateTime) AS watermark FROM silver.planet_gps_pings;" },
          summary: "watermark found",
          result: "2026-06-29 23:58:12.614 UTC",
        },
        dataAgent({
          database: "demo_spain",
          bulk: true,
          prompt: "List every GPS position log recorded after 2026-06-29 23:58:12 UTC, across all devices. Return these exact columns: DeviceId, DeviceName, DeviceTimeZoneId, Latitude, Longitude, GpsDateTime, Speed. Use UTC. Do not summarize or aggregate — return the raw position rows. Include every device; do not filter on IsTracked, GpsValid, speed, or ignition.",
          summary: "incremental CSV returned",
          sql: "SELECT g.DeviceId\n     , COALESCE(m.DeviceName, g.DeviceId) AS DeviceName\n     , g.DeviceTimeZoneId\n     , g.Latitude\n     , g.Longitude\n     , g.UTC_GpsTimestamp AS GpsDateTime\n     , g.Speed\n  FROM `GpsLogs` g\n  LEFT JOIN `LatestVehicleMetadata` m\n    ON g.DeviceId = m.DeviceId\n   AND g.UTC_GpsTimestamp BETWEEN m.UTC_ActiveFrom AND m.UTC_ActiveTo\n WHERE g.GpsDateTime >= DATETIME '2026-06-28 00:00:00'\n   AND g.UTC_GpsTimestamp > TIMESTAMP '2026-06-29 23:58:12 UTC'\n ORDER BY g.UTC_GpsTimestamp, g.DeviceId",
          rowCount: 18742,
          preview: [
            { DeviceId: "b2", DeviceName: "Demo - 02", DeviceTimeZoneId: "Etc/UTC", Latitude: 39.4702, Longitude: -0.3771, GpsDateTime: "2026-06-29T23:58:12.614000+00:00", Speed: 0 },
            { DeviceId: "bE", DeviceName: "Demo - 14", DeviceTimeZoneId: "Etc/UTC", Latitude: 39.4733, Longitude: -0.3805, GpsDateTime: "2026-06-29T23:58:13.020000+00:00", Speed: 0 },
          ],
        }),
        {
          type: "tool",
          server: "motherduck",
          name: "query_rw",
          write: true,
          args: { sql: "BEGIN TRANSACTION; CREATE TEMP TABLE incoming_gps AS SELECT * FROM read_csv_auto('<data_uri>', all_varchar=true); INSERT INTO bronze.gps_raw SELECT *, 'agent:<uuid>' AS _batch_id, now() AS _loaded_at, 'agent_csv' AS _source_channel, 'gs://…/query-results/<uuid>/turn_0.csv' AS _source_uri FROM incoming_gps; INSERT INTO silver.planet_gps_pings SELECT DISTINCT DeviceId, DeviceName, DeviceTimeZoneId, try_cast(Latitude AS DOUBLE), try_cast(Longitude AS DOUBLE), try_cast(GpsDateTime AS TIMESTAMP), try_cast(Speed AS DOUBLE) FROM incoming_gps WHERE try_cast(GpsDateTime AS TIMESTAMP) > TIMESTAMP '2026-06-29 23:58:12.614' AND NOT EXISTS (SELECT 1 FROM silver.planet_gps_pings s WHERE s.DeviceId = incoming_gps.DeviceId AND s.gps_datetime_utc = try_cast(incoming_gps.GpsDateTime AS TIMESTAMP)); COMMIT;" },
          summary: "incremental batch committed",
          result: "bronze +18,742 · silver +18,731 · 11 overlap/duplicate rows skipped",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "Incremental refresh",
          subtitle: "Bronze keeps the complete append log; silver advances only with normalized, deduped records; gold refreshes from silver.",
          metrics: [
            { label: "Watermark", value: "23:58:12" },
            { label: "Bronze append", value: "+18,742" },
            { label: "Silver insert", value: "+18,731" },
            { label: "Duplicates", value: "11 skipped" },
          ],
          stages: D.warehouse.stages.incremental,
          note: "In a real build this becomes a scheduled job: watermark → data-agent prompt → bronze append → silver derive → quality checks → gold refresh.",
        },
        {
          type: "assistant",
          text:
            "This is the durable refresh loop, not the finish line: watermark → extract → bronze append → silver derive → quality checks → gold refresh.\n\n" +
            "From here you can keep building — want me to add the rest of the operational warehouse (trips, faults, status, exceptions and the dimensions that decode them)?",
        },
      ],
      choices: [
        { label: "🧩 Add trips, faults, status and dimensions", say: "This is useful, but GPS points alone are not a warehouse. Add trips, faults, status data, exceptions and the dimensions that make them readable.", next: "warehouse-operational" },
        { label: "⏱ How fresh is this, really?", say: "How fresh is this warehouse, really? Geotab's own adapter polls every few seconds — why aren't we using its feed?", next: "warehouse-freshness" },
        { label: "🩺 What if it falls behind?", say: "What happens if the warehouse falls behind — a paused schedule, a vacation, an outage? How would I even notice?", next: "warehouse-backfill" },
        { label: "🧱 Replay from setup", say: "Replay the MotherDuck setup from the beginning.", next: "warehouse-intro" },
        { label: "⚡ Try fleet questions", say: "Take me back to the fleet simulator.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "warehouse-operational": {
      id: "warehouse-operational",
      title: "Warehouse · operational mirror",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Exactly — GPS proves the pipe, but an operational warehouse needs the other Geotab surfaces too. The skill's rule of thumb is simple: **timestamped facts via the data agent into bronze**, and **lookup lists via Get into dimensions**.\n\n" +
            "So we add trips, status/engine data, safety exception events, and faults as facts — one data-agent question per table, because each call returns exactly one result set (they can run side by side). **StatusData is the big one**: the agent's tool call times out at about 60 seconds, so I pull it one day per call. Driver assignments (`DriverChange`) and the lookup lists — users/drivers, rules, diagnostics, groups and zones — come from the exact `Get` API so the fact rows become human-readable. Driver is a Geotab gotcha: there is no `Driver` typeName — drivers are `User` rows where `isDriver=true`.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "ListEntities",
          args: { database: "demo_spain" },
          summary: "52 entity types available",
          result: "LogRecord, Trip, DriverChange, StatusData, ExceptionEvent, FaultData, Device, User, Zone, Group, Diagnostic, Rule, FuelTransaction, FillUp, ...",
        },
        dataAgent({
          database: "demo_spain",
          bulk: true,
          prompt: "List individual trips that started after 2026-06-26 01:42:40 UTC. Return these exact columns: DeviceId, TripId, trip_start_utc, trip_end_utc, DriverId, TripDistance_Km, TripDuration, IdlingDuration. Use UTC. Raw rows, no aggregation, no unit conversion, no derived columns. Include every device; do not filter on IsTracked.",
          summary: "trips CSV · 8,412 rows",
          sql: "SELECT DeviceId\n     , TripId\n     , UTC_TripStartTimestamp AS trip_start_utc\n     , UTC_TripEndTimestamp AS trip_end_utc\n     , DriverId\n     , TripDistance_Km\n     , TripDuration\n     , IdlingDuration\n  FROM `Trip`\n WHERE TripStartDateTime >= DATETIME '2026-06-25 00:00:00'\n   AND UTC_TripStartTimestamp > TIMESTAMP '2026-06-26 01:42:40 UTC'\n ORDER BY UTC_TripStartTimestamp, DeviceId, TripId",
          rowCount: 8412,
          preview: [
            { DeviceId: "b1F", TripId: "b10FEE52", trip_start_utc: "2026-06-29T23:18:24+00:00", trip_end_utc: "2026-06-29T23:28:51+00:00", DriverId: "u_demo_31", TripDistance_Km: 6.8, TripDuration: 627, IdlingDuration: 41 },
            { DeviceId: "bE", TripId: "b10F7C03", trip_start_utc: "2026-06-29T22:51:09+00:00", trip_end_utc: "2026-06-29T23:05:44+00:00", DriverId: "UnknownDriverId", TripDistance_Km: 9.1, TripDuration: 875, IdlingDuration: 120 },
          ],
        }),
        dataAgent({
          database: "demo_spain",
          bulk: true,
          prompt: "From the StatusData table (raw readings, not the Diagnostic catalog), list all readings between 2026-06-27 08:00:00 UTC and 2026-06-28 08:00:00 UTC. Return exactly: DeviceId, DiagnosticId, Data, UTC_StatusTimestamp. Raw rows, no aggregation, no joins. Include every device; do not filter on IsTracked.",
          summary: "status_data CSV · day 1 of 3 · 641,302 rows",
          sql: "SELECT DeviceId, DiagnosticId, Data, UTC_StatusTimestamp\n  FROM `StatusData`\n WHERE StatusDateTime BETWEEN DATETIME('2026-06-26 00:00:00') AND DATETIME('2026-06-28 23:59:59')\n   AND UTC_StatusTimestamp >= TIMESTAMP('2026-06-27 08:00:00 UTC')\n   AND UTC_StatusTimestamp < TIMESTAMP('2026-06-28 08:00:00 UTC')\n ORDER BY UTC_StatusTimestamp, DeviceId, DiagnosticId",
          rowCount: 641302,
          preview: [
            { DeviceId: "b2", DiagnosticId: "DiagnosticEngineSpeedId", DATA: 1180, UTC_StatusTimestamp: "2026-06-27T08:00:00.151000+00:00" },
            { DeviceId: "b2", DiagnosticId: "DiagnosticEngineCoolantTemperatureId", DATA: 88, UTC_StatusTimestamp: "2026-06-27T08:00:00.151000+00:00" },
          ],
        }),
        dataAgent({
          database: "demo_spain",
          bulk: true,
          prompt: "From the StatusData table (raw readings, not the Diagnostic catalog), list all readings between 2026-06-28 08:00:00 UTC and 2026-06-29 08:00:00 UTC. Return exactly: DeviceId, DiagnosticId, Data, UTC_StatusTimestamp. Raw rows, no aggregation, no joins. Include every device; do not filter on IsTracked.",
          summary: "status_data CSV · day 2 of 3 · 637,915 rows",
          sql: "SELECT DeviceId, DiagnosticId, Data, UTC_StatusTimestamp\n  FROM `StatusData`\n WHERE StatusDateTime BETWEEN DATETIME('2026-06-27 00:00:00') AND DATETIME('2026-06-29 23:59:59')\n   AND UTC_StatusTimestamp >= TIMESTAMP('2026-06-28 08:00:00 UTC')\n   AND UTC_StatusTimestamp < TIMESTAMP('2026-06-29 08:00:00 UTC')\n ORDER BY UTC_StatusTimestamp, DeviceId, DiagnosticId",
          rowCount: 637915,
          preview: [
            { DeviceId: "b2", DiagnosticId: "DiagnosticEngineSpeedId", DATA: 1180, UTC_StatusTimestamp: "2026-06-28T08:00:00.151000+00:00" },
            { DeviceId: "b2", DiagnosticId: "DiagnosticEngineCoolantTemperatureId", DATA: 88, UTC_StatusTimestamp: "2026-06-28T08:00:00.151000+00:00" },
          ],
        }),
        dataAgent({
          database: "demo_spain",
          bulk: true,
          prompt: "From the StatusData table (raw readings, not the Diagnostic catalog), list all readings between 2026-06-29 08:00:00 UTC and 2026-06-30 08:00:00 UTC. Return exactly: DeviceId, DiagnosticId, Data, UTC_StatusTimestamp. Raw rows, no aggregation, no joins. Include every device; do not filter on IsTracked.",
          summary: "status_data CSV · day 3 of 3 · 620,783 rows",
          sql: "SELECT DeviceId, DiagnosticId, Data, UTC_StatusTimestamp\n  FROM `StatusData`\n WHERE StatusDateTime BETWEEN DATETIME('2026-06-28 00:00:00') AND DATETIME('2026-06-30 23:59:59')\n   AND UTC_StatusTimestamp >= TIMESTAMP('2026-06-29 08:00:00 UTC')\n   AND UTC_StatusTimestamp < TIMESTAMP('2026-06-30 08:00:00 UTC')\n ORDER BY UTC_StatusTimestamp, DeviceId, DiagnosticId",
          rowCount: 620783,
          preview: [
            { DeviceId: "b2", DiagnosticId: "DiagnosticEngineSpeedId", DATA: 1180, UTC_StatusTimestamp: "2026-06-29T08:00:00.151000+00:00" },
            { DeviceId: "b2", DiagnosticId: "DiagnosticEngineCoolantTemperatureId", DATA: 88, UTC_StatusTimestamp: "2026-06-29T08:00:00.151000+00:00" },
          ],
        }),
        dataAgent({
          database: "demo_spain",
          bulk: true,
          prompt: "From the Events table (exception events), list events whose active period started after 2026-06-26 01:42:40 UTC. Return exactly: DeviceId, EventId, RuleId, ActiveFrom, ActiveTo. Use UTC. Raw rows. Include every device; do not filter on IsTracked.",
          summary: "exception_events CSV · 42,806 rows",
          sql: "SELECT DeviceId\n     , EventId\n     , RuleId\n     , UTC_ActiveFrom AS ActiveFrom\n     , UTC_ActiveTo AS ActiveTo\n  FROM `Events`\n WHERE Event_ActiveFrom >= DATETIME('2026-06-25 00:00:00')\n   AND UTC_ActiveFrom > TIMESTAMP('2026-06-26 01:42:40 UTC')\n ORDER BY ActiveFrom, DeviceId, EventId",
          rowCount: 42806,
          preview: [
            { DeviceId: "b2", EventId: "a1Fq2…", RuleId: "RulePostedSpeedingId", ActiveFrom: "2026-06-26T06:12:09+00:00", ActiveTo: "2026-06-26T06:12:41+00:00" },
            { DeviceId: "b1F", EventId: "a1Fq7…", RuleId: "RuleHarshBrakingId", ActiveFrom: "2026-06-26T06:14:55+00:00", ActiveTo: "2026-06-26T06:14:56+00:00" },
          ],
        }),
        dataAgent({
          database: "demo_spain",
          bulk: true,
          prompt: "From the FaultData table, list fault records after 2026-06-26 01:42:40 UTC. Return exactly: DeviceId, FaultId, DiagnosticId, FailureModeId, FaultState, UTC_FaultDateTime. Use UTC. Raw rows. Include every device; do not filter on IsTracked.",
          summary: "fault_data CSV · 4,918 rows",
          sql: "SELECT DeviceId\n     , FaultId\n     , DiagnosticId\n     , FailureMode_Description AS FailureModeId\n     , FaultState\n     , UTC_StreamTimestamp AS UTC_FaultDateTime\n  FROM `FaultData`\n WHERE StreamDateTime >= DATETIME('2026-06-25 00:00:00')\n   AND UTC_StreamTimestamp > TIMESTAMP('2026-06-26 01:42:40 UTC')\n ORDER BY UTC_FaultDateTime",
          rowCount: 4918,
          preview: [
            { DeviceId: "b1F", FaultId: "aF83…", DiagnosticId: "DiagnosticDeviceHasBeenUnpluggedId", FailureModeId: "NoFailureModeId", FaultState: "Active", UTC_FaultDateTime: "2026-06-29T14:02:17+00:00" },
            { DeviceId: "b8", FaultId: "aF91…", DiagnosticId: "DiagnosticDeviceRestartedBecauseOfPowerLossId", FailureModeId: "NoFailureModeId", FaultState: "Active", UTC_FaultDateTime: "2026-06-29T16:44:03+00:00" },
          ],
        }),
        {
          type: "tool",
          server: "geotab",
          name: "ExecuteMultiCall",
          args: {
            database: "demo_spain",
            calls: [
              { method: "Get", params: { typeName: "Device", propertySelector: { fields: ["id", "name", "vehicleIdentificationNumber", "groups"] }, resultsLimit: 1000 } },
              { method: "Get", params: { typeName: "User", search: { isDriver: true }, propertySelector: { fields: ["id", "name", "firstName", "lastName", "activeFrom", "activeTo", "isDriver"] }, resultsLimit: 1000 } },
              { method: "Get", params: { typeName: "Rule", propertySelector: { fields: ["id", "name", "activeFrom", "activeTo"] }, resultsLimit: 1000 } },
              { method: "Get", params: { typeName: "Diagnostic", propertySelector: { fields: ["id", "name", "source", "unitOfMeasure"] }, resultsLimit: 1000 } },
              { method: "Get", params: { typeName: "Zone", propertySelector: { fields: ["id", "name", "groups"] }, resultsLimit: 1000 } },
              { method: "Get", params: { typeName: "Group", propertySelector: { fields: ["id", "name", "parent"] }, resultsLimit: 1000 } },
              { method: "Get", params: { typeName: "DriverChange", search: { fromDate: "2026-06-26T01:42:40Z", includeOverlappedChanges: true }, propertySelector: { fields: ["device", "driver", "dateTime", "type"] }, resultsLimit: 5000 } },
            ],
          },
          summary: "dimension snapshots + driver changes returned",
          result: "dim_device is the full fleet roster · dim_user includes driver Users · dim_rule · dim_diagnostic · dim_zone · dim_group refreshed via exact Get API · 1,126 DriverChange rows for bronze.driver_changes_raw",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query_rw",
          write: true,
          args: { sql: "CREATE OR REPLACE TABLE silver.dim_user AS SELECT * FROM (VALUES ('u_demo_17','Driver 17',true), ('u_demo_31','Driver 31',true)) AS t(id, display_name, is_driver); CREATE OR REPLACE TABLE silver.driver_assignments AS SELECT * FROM (VALUES ('Demo - 08','u_demo_17',TIMESTAMP '2026-06-30 07:06:00'), ('Demo - 14','UnknownDriverId',TIMESTAMP '2026-06-30 08:00:00')) AS t(device_name, driver_id, active_from_utc); CREATE OR REPLACE TABLE gold.driver_safety_score AS SELECT coalesce(u.display_name, a.driver_id) AS driver, count(*) AS assigned_events FROM silver.driver_assignments a LEFT JOIN silver.dim_user u ON u.id = a.driver_id GROUP BY 1;" },
          summary: "operational mirror loaded",
          result: "6 fact families + 6 dimensions now queryable; trips can join through driver assignments to dim_user, while UnknownDriverId remains explicit",
        },
        {
          type: "assistant",
          text: "Loaded — the warehouse now has **6 fact families and 6 dimensions**. The panel at the top shows them all; facts can now join to readable names through the dimensions.",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "Operational mirror",
          subtitle: "The warehouse now has trips, safety exceptions, status/engine telemetry, faults and the dimensions that decode them.",
          metrics: [
            { label: "Fact families", value: "6" },
            { label: "Driver dim", value: "User.isDriver" },
            { label: "Largest table", value: "status_data" },
            { label: "Gold marts", value: "4" },
          ],
          stages: D.warehouse.stages.operational,
          note: "Loaded — but these trips went in append-only like GPS, and that's not safe yet: watch what tomorrow's re-split does to these rows.",
        },
      ],
      choices: [
        { label: "⚠️ Why trips & drivers can't just append", say: "Wait — trips and driver assignments aren't append-only like GPS. Show me what breaks and how to reconcile it.", next: "warehouse-restated" },
        { label: "📍 Faults have no location?", say: "Hold on — fault and status rows don't include GPS coordinates? How would I put faults on a map?", next: "warehouse-enrichment" },
        { label: "🗑 What about deletions?", say: "What happens when someone deletes a zone or deactivates a driver in Geotab? Does my warehouse notice?", next: "warehouse-deletions" },
        { label: "↩︎ Back to main simulator", say: "Take me back to the fleet simulator.", next: "hub" },
      ],
    },

    "warehouse-restated": {
      id: "warehouse-restated",
      title: "Warehouse · trips aren't append-only",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Careful — we just loaded trips and driver assignments the *same* append-only way as GPS, and that's a bug waiting to happen. GPS pings, status, exceptions and faults are **immutable events**: once `(device, timestamp)` is written it never changes, so append + dedup is correct.\n\n" +
            "**A `Trip` is different — it's derived, not recorded.** Geotab recomputes a trip's boundaries when new evidence arrives (a `DriverChange` assignment, or late/out-of-order GPS). A recompute can change the trip's stop time and give it a **brand-new `TripId`, retiring the old one**. So a trip you already loaded can vanish under its old id and reappear under a new id — an *update* that append + dedup never sees.\n\n" +
            "👉 Keep the **Warehouse** panel (top of the chat) open for this one — you'll watch a retired trip row get replaced.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: { database: "demo_spain", typeName: "Trip", search: { id: "b10FEE52" }, propertySelector: { fields: ["id", "device", "start", "stop", "distance", "driver"] } },
          summary: "the trip we loaded this morning is gone",
          result: "[] — id b10FEE52 no longer exists. The 23:18 drive was b10FEE52 (23:18→23:28) at bootstrap; the source now has b11011A1 (23:18→23:42) for the same drive.",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query",
          args: { sql: "WITH src AS (SELECT TripId FROM read_csv_auto('<fresh-trips-csv-url>', all_varchar=true)), sil AS (SELECT TripId FROM silver.trips WHERE trip_start_utc::DATE = DATE '2026-06-29') SELECT (SELECT count(*) FROM sil WHERE TripId NOT IN (SELECT TripId FROM src)) AS orphaned_in_silver, (SELECT count(*) FROM src WHERE TripId NOT IN (SELECT TripId FROM sil)) AS missing_from_silver;" },
          summary: "silver vs a fresh source pull for 06-29",
          result: "orphaned_in_silver: 50 (retired ids still in silver) · missing_from_silver: 51 (current splits) — all clustered in the ~2h before the watermark",
        },
        {
          type: "assistant",
          text:
            "Why a normal forward catch-up can't fix this: the re-split trip's **start is unchanged (23:18) and sits *before* the watermark**, so `WHERE start > watermark` never pulls the new id. Deduping on `TripId` can't help (the id changed), and deduping on `(DeviceId, start)` would keep the *stale* row.\n\n" +
            "The fix is a **trip re-split reconcile** — run right after each forward trips load. Re-pull from `watermark − L`, where `L` ≥ your longest expected trip (a few hours for urban fleets, ≥24–36h for long-haul). The same lookback also catches long trips that *completed* after a shorter trip advanced the watermark.",
        },
        dataAgent({
          database: "demo_spain",
          bulk: true,
          prompt: "List individual trips that started after 2026-06-29 21:28:52 UTC (watermark minus a 2h lookback). Return these exact columns: DeviceId, TripId, trip_start_utc, trip_end_utc, DriverId, TripDistance_Km, TripDuration, IdlingDuration. Use UTC. Raw rows, no aggregation, no unit conversion, no derived columns. Include every device; do not filter on IsTracked.",
          summary: "re-pull the settling window into bronze",
          sql: "SELECT DeviceId\n     , TripId\n     , UTC_TripStartTimestamp AS trip_start_utc\n     , UTC_TripEndTimestamp AS trip_end_utc\n     , DriverId\n     , TripDistance_Km\n     , TripDuration\n     , IdlingDuration\n  FROM `Trip`\n WHERE TripStartDateTime >= DATETIME '2026-06-28 00:00:00'\n   AND UTC_TripStartTimestamp > TIMESTAMP '2026-06-29 21:28:52 UTC'\n ORDER BY UTC_TripStartTimestamp, DeviceId, TripId",
          rowCount: 1647,
          preview: [
            { DeviceId: "b1F", TripId: "b11011A1", trip_start_utc: "2026-06-29T23:18:24+00:00", trip_end_utc: "2026-06-29T23:42:07+00:00", DriverId: "u_demo_31", TripDistance_Km: 14.2, TripDuration: 1423, IdlingDuration: 96 },
            { DeviceId: "bE", TripId: "b10F7C03", trip_start_utc: "2026-06-29T22:51:09+00:00", trip_end_utc: "2026-06-29T23:05:44+00:00", DriverId: "UnknownDriverId", TripDistance_Km: 9.1, TripDuration: 875, IdlingDuration: 120 },
          ],
        }),
        {
          type: "tool",
          server: "motherduck",
          name: "query_rw",
          write: true,
          args: { sql: "DELETE FROM silver.trips WHERE trip_start_utc >= TIMESTAMP '2026-06-29 21:28:52' AND TripId NOT IN (SELECT TripId FROM bronze.trips_raw WHERE _batch_id = 'reconcile:2026-06-29 21:28:52'); INSERT INTO silver.trips SELECT DISTINCT ON (TripId) b.DeviceId, d.name AS DeviceName, TripId, try_cast(trip_start_utc AS TIMESTAMP) AS trip_start_utc, try_cast(trip_end_utc AS TIMESTAMP) AS trip_end_utc, coalesce(DriverId,'UnknownDriverId') AS driver_id FROM bronze.trips_raw b LEFT JOIN silver.dim_device d ON d.id = b.DeviceId WHERE b._batch_id = 'reconcile:2026-06-29 21:28:52' AND NOT EXISTS (SELECT 1 FROM silver.trips s WHERE s.TripId = b.TripId);" },
          summary: "DELETE retired orphans + anti-join the current splits",
          result: "DELETE 50 retired orphans · INSERT 51 current splits · day now 2,138 == 2,138, 0 orphans, 0 missing. This is the one place the warehouse DELETEs silver facts — justified because the source retired those ids.",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "Trips reconciled",
          subtitle: "Bronze keeps every version of the drive; silver holds one current row per drive, keyed on (DeviceId, trip_start_utc).",
          metrics: [
            { label: "Mutable fact", value: "Trip" },
            { label: "Retired ids", value: "50 deleted" },
            { label: "Re-split", value: "51 inserted" },
            { label: "Reconciled", value: "2,138 = 2,138" },
          ],
          stages: D.warehouse.stages.restated,
          note: "👉 Open the Warehouse panel to compare bronze.trips_raw (two versions of the 23:18 drive) with silver.trips (only the current b11011A1).",
        },
        {
          type: "assistant",
          text:
            "One last trap: bronze keeps every version, so it's tempting to just replay bronze → silver — but that would **resurrect the retired ids** (bronze still holds the old `b10FEE52` next to the new `b11011A1`). The skill handles this for you: instead of keying on the trip id, its rebuild keeps **one row per drive, taking the most recently loaded version** — so a retired trip collapses into its replacement instead of doubling up.\n\n" +
            "And driver assignments: the `DriverChange` events themselves *are* append-only, but `Trip.driver` is derived from them — it resolves to a real driver or the sentinel `UnknownDriverId`, so every trips→drivers join must tolerate that sentinel.\n\n" +
            "**The mental model — three shapes, three strategies:**\n\n" +
            "- **Immutable events** (GPS, status, exceptions, faults) → append + dedup on the natural key.\n" +
            "- **The mutable Trip** → forward derive, then reconcile (DELETE retired + anti-join), or a drive-key rebuild.\n" +
            "- **Dimensions** (Device, User/drivers, Zone, Rule, Diagnostic) → `Get`, no bronze, `CREATE OR REPLACE`.",
        },
      ],
      choices: [
        { label: "✅ Add quality checks and gap detection", say: "Now add quality checks, freshness checks and gap detection so I can trust this warehouse.", next: "warehouse-quality" },
        { label: "🧩 Back to operational mirror", say: "Go back to the operational mirror view.", next: "warehouse-operational" },
        { label: "↩︎ Back to main simulator", say: "Take me back to the fleet simulator.", next: "hub" },
      ],
    },

    "warehouse-quality": {
      id: "warehouse-quality",
      title: "Warehouse · quality and gaps",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Before scheduling this, decide what counts as trustworthy. The checks are not looking for every vehicle and driver in every fact table; they are looking for gaps we cannot explain.\n\n" +
            "Examples: parked vehicles may have no GPS/trips today even though `dim_device` still lists the full fleet. Trips without an assigned driver should stay explicit as `UnknownDriverId`, not disappear from the report. We also keep two **semantic** warnings from reading the SQL the data agent returned — it added a `GpsValid = 1` filter to a raw GPS prompt, and answered an \"engine readings\" prompt from the `Diagnostic` catalog instead of `StatusData` — because that drift never shows up as a bad row, only as a wrong shape.",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query",
          args: { sql: "SELECT 'gps: dupes on (DeviceId,GpsDateTime)' AS check, (count(*) - count(DISTINCT DeviceId || '|' || gps_datetime_utc::VARCHAR))::VARCHAR AS value FROM silver.planet_gps_pings UNION ALL SELECT 'gps: null natural key', count(*) FILTER (WHERE DeviceId IS NULL OR gps_datetime_utc IS NULL)::VARCHAR FROM silver.planet_gps_pings UNION ALL SELECT 'gps: future rows', count(*) FILTER (WHERE gps_datetime_utc > now())::VARCHAR FROM silver.planet_gps_pings UNION ALL SELECT 'gps: freshness minutes', round(date_diff('minute', max(gps_datetime_utc), now()), 0)::VARCHAR FROM silver.planet_gps_pings UNION ALL SELECT 'trips: device not in dim_device', count(DISTINCT t.DeviceId) FILTER (WHERE d.id IS NULL)::VARCHAR FROM silver.trips t LEFT JOIN silver.dim_device d ON d.id = t.DeviceId UNION ALL SELECT 'trips: re-split orphans (reconciled window)', count(*)::VARCHAR FROM silver.trips s WHERE s.trip_start_utc >= TIMESTAMP '2026-06-29 21:28:52' AND s.TripId NOT IN (SELECT TripId FROM bronze.trips_raw WHERE _batch_id = 'reconcile:2026-06-29 21:28:52');" },
          summary: "quality battery — one row per check, non-zero = investigate",
          result: "gps dupes 0 · null key 0 · future rows 0 · freshness 2 min · trips device-not-in-dim 0 · re-split orphans 0 (reconciled)",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query_rw",
          write: true,
          args: { sql: "CREATE OR REPLACE TABLE silver.fact_freshness AS SELECT 'planet_gps_pings' AS table_name, max(gps_datetime_utc) AS max_event_time, date_diff('minute', max(gps_datetime_utc), now()) AS lag_minutes FROM silver.planet_gps_pings UNION ALL SELECT 'trips', max(trip_end_utc), date_diff('minute', max(trip_end_utc), now()) FROM silver.trips UNION ALL SELECT 'status_data', max(status_datetime_utc), date_diff('minute', max(status_datetime_utc), now()) FROM silver.status_data UNION ALL SELECT 'exception_events', max(active_from_utc), date_diff('minute', max(active_from_utc), now()) FROM silver.exception_events UNION ALL SELECT 'fault_data', max(fault_datetime_utc), date_diff('minute', max(fault_datetime_utc), now()) FROM silver.fault_data; CREATE OR REPLACE TABLE silver.coverage_by_device AS SELECT d.id AS device_id, d.name AS device_name, (g.DeviceId IS NOT NULL) AS gps_seen_today FROM silver.dim_device d LEFT JOIN (SELECT DISTINCT DeviceId FROM silver.planet_gps_pings WHERE gps_datetime_utc::DATE = current_date) g ON g.DeviceId = d.id; CREATE OR REPLACE TABLE silver.driver_assignment_coverage AS SELECT count(*) FILTER (WHERE driver_id <> 'UnknownDriverId') AS assigned_trips, count(*) FILTER (WHERE driver_id = 'UnknownDriverId') AS unassigned_trips, round(count(*) FILTER (WHERE driver_id <> 'UnknownDriverId') * 100.0 / count(*), 0) AS pct_assigned FROM silver.trips; CREATE TABLE IF NOT EXISTS silver.ingest_anomalies (detected_at TIMESTAMP, source_table VARCHAR, check_name VARCHAR, severity VARCHAR, detail VARCHAR); INSERT INTO silver.ingest_anomalies VALUES (now(), 'planet_gps_pings', 'agent_added_unrequested_filter', 'warn', 'Agent injected GpsValid = 1 into a raw GPS prompt'), (now(), 'status_data', 'agent_source_table_changed', 'warn', 'An engine-readings prompt resolved to FROM Diagnostic (the catalog), not StatusData');" },
          summary: "trust tables built + the 2 semantic warnings persisted",
          result: "silver.fact_freshness 5 rows · silver.coverage_by_device 50 devices · silver.driver_assignment_coverage 88% assigned · silver.ingest_anomalies 2 warnings logged",
        },
        {
          type: "assistant",
          text: "Checks are in: everything passes except **driver coverage at 88%** (the rest are `UnknownDriverId`, kept explicit), plus the **2 semantic warnings** logged for review. All trust tables now live beside the data.",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "Quality checks",
          subtitle: "Trust checks sit beside the data, so every refresh can explain what changed and what needs review.",
          metrics: [
            { label: "Freshness rows", value: "5" },
            { label: "Driver coverage", value: "88%" },
            { label: "Warnings", value: "2" },
            { label: "Trust checks", value: "4" },
          ],
          stages: D.warehouse.stages.quality,
          note: "This also teaches why the SQL the data agent returns is a feature: it lets you catch semantic drift before the data becomes business truth.",
        },
      ],
      choices: [
        { label: "💵 Estimate run cost", say: "Estimate what this warehouse costs to run and how we'd track it.", next: "warehouse-costs" },
        { label: "📊 Show what we can answer now", say: "Show what new fleet questions this warehouse can answer now.", next: "warehouse-answers" },
        { label: "🩺 Add a warehouse health view", say: "One thing is missing: how do I notice when a table quietly falls behind?", next: "warehouse-backfill" },
        { label: "🧩 How trips re-split", say: "Remind me why trips and driver assignments aren't append-only.", next: "warehouse-restated" },
        { label: "↩︎ Back to main simulator", say: "Take me back to the fleet simulator.", next: "hub" },
      ],
    },

    "warehouse-costs": {
      id: "warehouse-costs",
      title: "Warehouse · cost estimate",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Before choosing a refresh schedule, check whether this fits the MotherDuck free tier and what would make it cost money.\n\n" +
            "The cost reference is here: [COST_AND_SIZING.md](https://github.com/fhoffa/geotab-vibe-guide/blob/main/skills/geotab-motherduck-warehouse/references/COST_AND_SIZING.md). It measured a demo warehouse at **35.2 MiB** for 679,577 GPS pings plus trips/exceptions/dimensions. Bronze+silver GPS is about **54 bytes per ping**, so storage is usually not the limiting factor.",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query",
          args: { sql: "SELECT 'measured_database_size' AS metric, '35.2 MiB' AS value UNION ALL SELECT 'lite_storage_included', '10 GB' UNION ALL SELECT 'lite_compute_included', '10 CU-hours/month' UNION ALL SELECT 'one_4_table_refresh', '~25-30 CU-seconds';" },
          summary: "measured pricing model applied",
          result: "small 50-vehicle fleet: $0 on Lite for years · 10 GB holds ~300 vehicle-years with bronze+silver · 10 CU-hours covers ~1,200 full refresh cycles/month (~every 35 min)",
        },
        {
          type: "assistant",
          text:
            "Cost estimate from the skill:\n\n" +
            "- **50 vehicles:** $0/mo on Lite in this model — 10 GB free storage and 10 CU-hours/month cover years of bronze+silver history and frequent refreshes.\n" +
            "- **500 vehicles:** can still be $0 on Lite if you keep silver-only; Business is about **$260/mo** if you choose the $250 platform plan.\n" +
            "- **5,000 vehicles:** roughly **$270–300/mo** on Business.\n" +
            "- **50,000 vehicles:** roughly **$370–520/mo** for one year of bronze+silver history.\n\n" +
            "Bottom line: for a typical fleet this stays free — you only start paying once you keep a lot of history or refresh very often. Pick a retention window and refresh cadence that fit the plan you want.",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "Pricing + free tier",
          subtitle: "Uses the skill's measured MotherDuck size/CU data and the Lite free-tier limits.",
          metrics: [
            { label: "Measured DB", value: "35.2 MiB" },
            { label: "Lite storage", value: "10 GB free" },
            { label: "Lite compute", value: "10 CU-h/mo" },
            { label: "50 vehicles", value: "$0/mo" },
          ],
          stages: D.warehouse.stages.quality,
          note: "The panel still shows the whole warehouse you've built — the cost figures above are measured against exactly these bronze/silver/gold tables. Trust includes cost controls: row counts, bytes scanned, run seconds and alerts when usage jumps.",
        },
      ],
      choices: [
        { label: "📉 Can I downsample to stay free?", say: "The big table is status_data. Can I sample or downsample it to stay on the free tier?", next: "warehouse-downsample" },
        { label: "📊 Show what we can answer now", say: "Show what new fleet questions this warehouse can answer now.", next: "warehouse-answers" },
        { label: "✅ Review quality checks", say: "Show the warehouse quality checks again.", next: "warehouse-quality" },
        { label: "↩︎ Back to main simulator", say: "Take me back to the fleet simulator.", next: "hub" },
      ],
    },

    "warehouse-answers": {
      id: "warehouse-answers",
      title: "Warehouse · answer-ready marts",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Once trips, exceptions, faults, status data and dimensions are in the same warehouse, the questions get bigger than any single MCP call. Now the assistant can join across history:\n\n" +
            "- **Utilization:** Which vehicles are under-used after accounting for trips, GPS and groups?\n" +
            "- **Safety:** Which drivers are risky because of exceptions per mile, not just raw event counts?\n" +
            "- **Maintenance:** Which fault clusters correlate with downtime, engine hours and vehicle type?\n" +
            "- **Cost:** Where do idling, routing and speeding compound into fuel waste?\n\n" +
            "That's the real story: the Geotab MCP connector is great for live questions, and MotherDuck turns those MCP extracts into durable, queryable institutional memory.",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query",
          args: { sql: "SELECT * FROM gold.fleet_ops_overview; SELECT * FROM gold.driver_coaching_queue ORDER BY risk_score DESC LIMIT 5; SELECT * FROM gold.shop_worklist ORDER BY priority LIMIT 5;" },
          summary: "3 answer-ready marts queried",
          result: "fleet_ops_overview: 50 vehicles · driver_coaching_queue: 14 drivers · shop_worklist: 9 vehicles · idling_cost_daily refreshed",
        },
        {
          type: "assistant",
          text: "There it is — a **coaching queue of 14 drivers** and a **shop worklist of 9 vehicles**, both built from history no single live call could assemble. From here you'd turn these into **internal dashboards** for your team — MotherDuck has notebooks and dashboards built in, so you can chart and share them right where the data lives. Worth exploring their features at [motherduck.com](https://motherduck.com).",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "Answer-ready marts",
          subtitle: "Gold marts turn the operational mirror into repeatable briefs, dashboards and agent skills.",
          metrics: [
            { label: "Ops overview", value: "1 row" },
            { label: "Coaching queue", value: "14 drivers" },
            { label: "Shop worklist", value: "9 vehicles" },
            { label: "Refresh path", value: "scheduled" },
          ],
          stages: D.warehouse.stages.answers,
          note: "The final teaching moment: MCP is the access layer; MotherDuck is the memory layer; gold marts are the product surface.",
        },
      ],
      choices: [
        { label: "📍 Put faults on the map", say: "Can I put faults on a map? I don't remember fault rows having coordinates.", next: "warehouse-enrichment" },
        { label: "✅ Review quality checks again", say: "Show the warehouse quality checks again.", next: "warehouse-quality" },
        { label: "🧱 Replay from setup", say: "Replay the MotherDuck warehouse story from setup.", next: "warehouse-intro" },
        { label: "⚡ Try fleet questions", say: "Take me back to the fleet simulator.", next: "hub" },
      ],
    },

    "warehouse-freshness": {
      id: "warehouse-freshness",
      title: "Warehouse · why watermarks, not GetFeed",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Fair question — and it's the honest architectural difference between this path and Geotab's own adapter.\n\n" +
            "The MyGeotab API Adapter syncs with **`GetFeed`**: an official API that returns a **version cursor** per entity type, so the service can poll every few seconds (configurable down to 2s) and never miss or re-fetch a row, even across restarts. **The MCP connector doesn't expose `GetFeed`** — the skill audited all 20 MCP tools, and none accepts a feed token.\n\n" +
            "So this warehouse uses the MCP-compatible substitute: **watermark + natural-key dedup**. Ask for rows newer than the latest timestamp already stored, and let the dedup absorb any overlap at the boundary (cheap insurance: the agent writes its own `WHERE` each call). It's the same idea as a feed cursor, rebuilt from what MCP does offer.\n\n" +
            "What that trade buys and costs:\n" +
            "- **Cadence:** this warehouse refreshes when an agent runs — on demand or on a schedule, typically minutes to daily. The adapter is a 24/7 service refreshing in seconds.\n" +
            "- **Correctness:** equivalent for immutable events (dedup handles the overlap); trips need their reconcile pass on either path.\n" +
            "- **The line to respect:** analytics, dashboards, scheduled briefs — this path is enough. Live dispatch or alerting on seconds-old data — that's a job for the live connector itself, or the adapter.\n\n" +
            "The skill keeps a full side-by-side of the two: **[MCP → MotherDuck vs GetFeed → API Adapter](https://github.com/fhoffa/geotab-vibe-guide/blob/main/guides/MCP_TO_MOTHERDUCK_VS_GETFEED_API_ADAPTER.md)** — including the graduation path: prototype here with zero infrastructure, move to the adapter if sub-minute freshness ever becomes the requirement. The concepts transfer directly; both mirror the same entities.",
        },
      ],
      choices: [
        { label: "🩺 What if it falls behind?", say: "So if refreshes only run when an agent runs — what happens when the warehouse falls behind? How would I even notice?", next: "warehouse-backfill" },
        { label: "🦆 Start the build (GPS rows)", say: "Good enough for analytics. Build the warehouse, starting with GPS points.", next: "warehouse-setup" },
        { label: "↩︎ Back to the refresh loop", say: "Go back to the incremental refresh step.", next: "warehouse-incremental" },
        { label: "⚡ Back to fleet simulator", say: "Take me back to the main simulator.", next: "hub" },
      ],
    },

    "warehouse-backfill": {
      id: "warehouse-backfill",
      title: "Warehouse · falling behind, and noticing",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Two separate problems hide in that question: **noticing you're behind** and **catching up safely**. Most people only think about the second one.\n\n" +
            "Noticing is a job for the warehouse itself. The adapter tracks per-service cursors in a health table; ours is one view — per fact table, the newest event time, the lag against now, and the last load:",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query_rw",
          write: true,
          args: { sql: "CREATE OR REPLACE VIEW main.warehouse_health AS SELECT 'planet_gps_pings' AS table_name, max(gps_datetime_utc) AS max_event_time, date_diff('minute', max(gps_datetime_utc), now()) AS lag_minutes, count(*) AS row_count FROM silver.planet_gps_pings UNION ALL SELECT 'trips', max(trip_end_utc), date_diff('minute', max(trip_end_utc), now()), count(*) FROM silver.trips UNION ALL SELECT 'status_data', max(status_datetime_utc), date_diff('minute', max(status_datetime_utc), now()), count(*) FROM silver.status_data UNION ALL SELECT 'exception_events', max(active_from_utc), date_diff('minute', max(active_from_utc), now()), count(*) FROM silver.exception_events UNION ALL SELECT 'fault_data', max(fault_datetime_utc), date_diff('minute', max(fault_datetime_utc), now()), count(*) FROM silver.fault_data; SELECT * FROM main.warehouse_health ORDER BY lag_minutes DESC;" },
          summary: "one view answers 'is anything behind?'",
          result: "status_data lag 194 min ⚠️ · fault_data 55 min · trips 41 min · exception_events 38 min · planet_gps_pings 2 min — one table is quietly 3+ hours behind",
        },
        {
          type: "assistant",
          text:
            "There it is — **`status_data` is 3.2 hours behind** and nothing errored. The last scheduled run asked the data agent for too wide a status window, the call hit the agent's ~60-second timeout, and the job logged the failure as 'no new rows' and moved on. That's the trap the adapter's pacing heuristic exists for, rebuilt for this tool:\n\n" +
            "**A window is done only when its newest returned timestamp reaches the end you asked for. A timeout, an error, or `row_count: 0` on a busy window means you're still behind — never 'nothing new'.** Keep StatusData windows to a day or less per call, retry a timeout once, then halve the window. No guessing, no fixed sleeps.",
        },
        dataAgent({
          database: "demo_spain",
          bulk: true,
          prompt: "From the StatusData table (raw readings, not the Diagnostic catalog), list all readings between 2026-06-30 04:12:00 UTC and 2026-06-30 07:26:00 UTC. Return exactly: DeviceId, DiagnosticId, Data, UTC_StatusTimestamp. Raw rows, no aggregation, no joins. Include every device; do not filter on IsTracked.",
          summary: "3.2 h window in one call · max timestamp reaches the asked bound",
          sql: "SELECT DeviceId, DiagnosticId, Data, UTC_StatusTimestamp\n  FROM `StatusData`\n WHERE StatusDateTime BETWEEN DATETIME('2026-06-29 00:00:00') AND DATETIME('2026-06-30 23:59:59')\n   AND UTC_StatusTimestamp >= TIMESTAMP('2026-06-30 04:12:00 UTC')\n   AND UTC_StatusTimestamp < TIMESTAMP('2026-06-30 07:26:00 UTC')\n ORDER BY UTC_StatusTimestamp, DeviceId, DiagnosticId",
          rowCount: 86417,
          preview: [
            { DeviceId: "b2", DiagnosticId: "DiagnosticEngineSpeedId", DATA: 1240, UTC_StatusTimestamp: "2026-06-30T04:12:00.388000+00:00" },
            { DeviceId: "bE", DiagnosticId: "DiagnosticFuelLevelId", DATA: 62, UTC_StatusTimestamp: "2026-06-30T04:12:01.020000+00:00" },
          ],
        }),
        {
          type: "assistant",
          text:
            "Caught up in one call: 3.2 hours of status readings is well under the one-day limit, `row_count` matches the CSV, and the newest reading reaches the end of the window I asked for — that's the *proof* we're current, so the loop earns its own stop condition.\n\n" +
            "One more operational rule from the adapter, which enforces it with a machine-name guard; we adopt it as discipline: **one writer per warehouse**. Two agent sessions refreshing the same tables will interleave loads and corrupt each other's watermarks. One session owns the refresh; everything else reads.",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "Health + catch-up",
          subtitle: "The health view makes 'is anything behind?' a one-query question; the stop rule makes catch-up self-pacing.",
          metrics: [
            { label: "Health view", value: "warehouse_health" },
            { label: "Caught behind", value: "status_data 3.2h" },
            { label: "Stop rule", value: "max ts = asked end" },
            { label: "Writers", value: "exactly 1" },
          ],
          stages: D.warehouse.stages.quality,
          note: "Run the health view at the start of every refresh — it's the difference between finding a gap now and finding it in next month's report.",
        },
      ],
      choices: [
        { label: "✅ Continue to quality checks", say: "Good. Now add the quality checks and gap detection.", next: "warehouse-quality" },
        { label: "⏱ Why watermarks, not GetFeed?", say: "Back up — why is this warehouse on watermarks instead of Geotab's official feed API?", next: "warehouse-freshness" },
        { label: "↩︎ Back to the refresh loop", say: "Go back to the incremental refresh step.", next: "warehouse-incremental" },
        { label: "⚡ Back to fleet simulator", say: "Take me back to the main simulator.", next: "hub" },
      ],
    },

    "warehouse-enrichment": {
      id: "warehouse-enrichment",
      title: "Warehouse · faults get coordinates",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Sharp catch — **`FaultData` and `StatusData` carry no coordinates**. In Geotab's model, location lives in `LogRecord`; a fault only knows its device and timestamp. The API Adapter dedicates **two entire background services** to interpolating lat/lon/speed/bearing from surrounding LogRecords into fault and status rows.\n\n" +
            "In a columnar warehouse that's one query. DuckDB's **`ASOF JOIN`** takes, for each fault, the nearest GPS ping at-or-before the fault's timestamp, per device:",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query_rw",
          write: true,
          args: { sql: "CREATE OR REPLACE TABLE gold.fault_locations AS SELECT f.*, g.latitude AS lat, g.longitude AS lon, g.speed_kmh AS speed_at_fault, date_diff('second', g.gps_datetime_utc, f.fault_datetime_utc) AS gps_gap_s FROM silver.fault_data f ASOF JOIN silver.planet_gps_pings g ON f.DeviceId = g.DeviceId AND g.gps_datetime_utc <= f.fault_datetime_utc;" },
          summary: "every fault located in one query",
          result: "gold.fault_locations: 4,912 faults · 100% matched · median gap to nearest ping 2 s · p95 23 s",
        },
        {
          type: "assistant",
          text:
            "All **4,912 faults picked up coordinates**, and the gap distribution says the match is honest: median 2 seconds from the nearest ping, p95 23 seconds. (The skill validated this exact pattern live at **822,203 events, 100% matched** — it holds at scale.)\n\n" +
            "One trap, and it's the same late-data lesson trips taught: **GPS arrives late too**. A fault logged 30 seconds ago may not have its bracketing pings in silver yet, so the join would grab a ping minutes stale. Either **only enrich events older than a small buffer**, or simply **rebuild this mart on every refresh** — at this size the rebuild is cheap, so that's what we schedule.",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "Faults located",
          subtitle: "An ASOF JOIN gives every fault the nearest prior GPS ping — location, speed and an honesty metric (the gap) in one pass.",
          metrics: [
            { label: "Faults located", value: "4,912 · 100%" },
            { label: "Median gap", value: "2 s" },
            { label: "p95 gap", value: "23 s" },
            { label: "Method", value: "ASOF JOIN" },
          ],
          stages: D.warehouse.stages.enriched,
          note: "The adapter needs two dedicated interpolation services for this; the warehouse does it in one query. This is the clearest 'why a warehouse' moment in the whole build.",
        },
      ],
      choices: [
        { label: "📊 Show what we can answer now", say: "Show what new fleet questions this warehouse can answer now.", next: "warehouse-answers" },
        { label: "✅ Add quality checks", say: "Now add quality checks, freshness checks and gap detection so I can trust this warehouse.", next: "warehouse-quality" },
        { label: "↩︎ Back to operational mirror", say: "Go back to the operational mirror view.", next: "warehouse-operational" },
        { label: "⚡ Back to fleet simulator", say: "Take me back to the main simulator.", next: "hub" },
      ],
    },

    "warehouse-deletions": {
      id: "warehouse-deletions",
      title: "Warehouse · deletions & mutability",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Not by itself — and this is one of the quietest traps in incremental replication. **A deletion never shows up in an incremental pull.** A deleted zone doesn't arrive marked 'deleted'; it just stops appearing. Watermark loops only see *new* rows, so `dim_zone` would happily keep serving a zone that no longer exists.\n\n" +
            "The adapter's answer — which this warehouse already follows without having said why — is that **dimensions get a periodic full snapshot, never an incremental one**. That's why every dim here is `Get` → `CREATE OR REPLACE`: no bronze, no watermark. Each refresh replaces the roster wholesale, so a disappearance *is* the signal. It's also why **dimensions load before facts**: fact rows should never arrive ahead of the rows that decode them.\n\n" +
            "Two refinements:\n" +
            "- Geotab often **retires instead of deletes**: `activeFrom`/`activeTo` on Users and similar. Keep retired rows with their dates — history still joins to them.\n" +
            "- The subset shortcut inherits the rule: if you keep only the ~56 diagnostics your faults actually reference (out of 65K), that subset must also be **fully re-derived** each refresh, or a newly-referenced diagnostic never appears.",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query",
          args: { sql: "SELECT 'trips → dim_device' AS ref, count(DISTINCT t.DeviceId) FILTER (WHERE d.id IS NULL) AS orphans FROM silver.trips t LEFT JOIN silver.dim_device d ON d.id = t.DeviceId UNION ALL SELECT 'exceptions → dim_rule', count(DISTINCT e.RuleId) FILTER (WHERE r.id IS NULL) FROM silver.exception_events e LEFT JOIN silver.dim_rule r ON r.id = e.RuleId UNION ALL SELECT 'faults → dim_diagnostic', count(DISTINCT f.DiagnosticId) FILTER (WHERE g.id IS NULL) FROM silver.fault_data f LEFT JOIN silver.dim_diagnostic g ON g.id = f.DiagnosticId;" },
          summary: "orphan check: facts pointing at missing dimension rows",
          result: "0 orphans across all three joins — but only because every refresh re-snapshots the dims. Skip the dim refresh for a week and this number starts lying to you.",
        },
        {
          type: "assistant",
          text:
            "The general habit the adapter teaches: before loading any new entity, ask **\"does this row mutate after creation?\"**\n\n" +
            "- **Never** (GPS, status, exceptions, faults, `DriverChange`) → append + dedup on the natural key.\n" +
            "- **Yes — replaced** (`Trip`: re-split under a brand-new id) → the reconcile pass you've seen.\n" +
            "- **Yes — updated in place** (`DVIRLog`: a defect later gains its repair status) → re-pull a trailing window, latest version wins.\n" +
            "- **Dimensions** (Device, User, Zone, Rule, Diagnostic) → full snapshot; deletions handled by construction.\n\n" +
            "One row in that list is sneaky: `DriverChange` is itself append-only, but its *arrival* triggers trip re-splits — an immutable event that mutates a different table.",
        },
      ],
      choices: [
        { label: "🧩 How trips re-split", say: "Remind me how the trip re-split reconcile works.", next: "warehouse-restated" },
        { label: "✅ Continue to quality checks", say: "Now add quality checks, freshness checks and gap detection so I can trust this warehouse.", next: "warehouse-quality" },
        { label: "↩︎ Back to operational mirror", say: "Go back to the operational mirror view.", next: "warehouse-operational" },
        { label: "⚡ Back to fleet simulator", say: "Take me back to the main simulator.", next: "hub" },
      ],
    },

    "warehouse-downsample": {
      id: "warehouse-downsample",
      title: "Warehouse · downsample, never at ingest",
      mode: "warehouse",
      events: [
        {
          type: "assistant",
          text:
            "Yes — but *where* you downsample decides whether you can ever change your mind.\n\n" +
            "The API Adapter offers ingest-time sampling: a minimum interval of 1–3600 s per device for LogRecords and StatusData. Effective, and its own docs carry the warning that matters: **what you discard at ingest can never be backfilled.** Pick a 60 s floor today, need 10 s granularity next quarter — that history is gone.\n\n" +
            "The warehouse version of the same lever is safer: **keep bronze complete, downsample in the silver derive or the gold mart.** Storage is the cheap part (~54 bytes per ping, remember) — what you're really tuning is mart size and scan cost:",
        },
        {
          type: "tool",
          server: "motherduck",
          name: "query_rw",
          write: true,
          args: { sql: "CREATE OR REPLACE TABLE gold.status_track AS SELECT * FROM silver.status_data QUALIFY row_number() OVER (PARTITION BY DeviceId, DiagnosticId, time_bucket(INTERVAL 30 SECOND, status_datetime_utc) ORDER BY status_datetime_utc) = 1;" },
          summary: "30-second floor applied in the mart — bronze untouched",
          result: "silver.status_data 1.9M rows → gold.status_track 412K rows (−78%) · bronze.status_data_raw still complete at 1.9M",
        },
        {
          type: "assistant",
          text:
            "A 78% smaller mart for dashboards and daily questions, while **every original row is still one `CREATE TABLE` away** — change the floor to 10 s next quarter and rebuild.\n\n" +
            "One honest caveat before you lean on that reversibility: it only lasts as long as bronze does. If you later add a **bronze pruning window** (say, a 7–30 day rolling window) to cap storage, then for pruned history the downsample becomes exactly as permanent as the adapter's. So the order of decisions matters: **pick your granularity floor before pruning catches up** with the history you care about.\n\n" +
            "For this 50-vehicle fleet none of it is forced — the whole warehouse is 35.2 MiB against 10 GB free. This lever exists for the day the fleet is 10× and `status_data` is the reason the storage line moved.",
        },
        {
          type: "warehouse",
          title: "MotherDuck",
          compactSubtitle: "Downsampled mart",
          subtitle: "The mart gets smaller; bronze stays complete — so the decision stays reversible until you start pruning bronze.",
          metrics: [
            { label: "status_data", value: "1.9M rows" },
            { label: "Track mart", value: "412K (−78%)" },
            { label: "Bronze", value: "untouched" },
            { label: "Reversible", value: "until pruning" },
          ],
          stages: D.warehouse.stages.quality,
          note: "The adapter samples at ingest and can never backfill; the warehouse samples in the derive and can. Same lever, opposite regret profile.",
        },
      ],
      choices: [
        { label: "📊 Show what we can answer now", say: "Show what new fleet questions this warehouse can answer now.", next: "warehouse-answers" },
        { label: "💵 Back to the cost estimate", say: "Show the cost estimate again.", next: "warehouse-costs" },
        { label: "⚡ Back to fleet simulator", say: "Take me back to the main simulator.", next: "hub" },
      ],
    },

    /* ----------------------------------------- roi · where is the money leaking */
    "ep-roi": {
      id: "ep-roi",
      title: "ROI · Where the fleet leaks money",
      db: "demo_vegas",
      events: [
        {
          type: "system",
          text: "Pulling across safety, fuel, idling and maintenance to total the recoverable opportunity…",
        },
        {
          type: "assistant",
          text:
            "You asked where the money's going — let me total the *recoverable* opportunity across everything we've " +
            "looked at, and keep each number conservative. An ROI case that oversells gets torn apart in the room, so " +
            "I'm using the low end of every range.",
        },
        dataAgent({
          database: "demo_vegas",
          prompt: "One row for the last 12 months: number of vehicles, estimated fuel spend at $3.50 a gallon, fleet average mpg, speeding events, harsh braking and harsh acceleration events, collisions, weekday vehicle-days with no driving while the rest of the fleet drove, and engine idle hours." + AGENT_NOTRACK,
          summary: "12-month inputs for the savings model \u00b7 \u2248$498k fuel \u00b7 17.3 mpg",
          sql: "WITH t_kpi AS (\n    SELECT COUNT(DISTINCT DeviceId) AS Vehicles\n         , ROUND(SUM(0.264 * TotalFuel_Litres) * 3.50, 2) AS Est_fuel_spend_USD\n         , ROUND(SAFE_DIVIDE(SUM(0.621 * FuelEnergyDistance_Km), SUM(0.264 * TotalFuel_Litres)), 2) AS Fleet_average_mpg\n         , ROUND(SUM(IdleDuration_Seconds) / 3600, 2) AS Engine_idle_hours\n      FROM `VehicleKPI_Daily`\n     WHERE Local_Date >= DATE_SUB(CURRENT_DATE(), INTERVAL 12 MONTH)\n       AND Local_Date <= CURRENT_DATE()\n)\n, t_events AS (\n    SELECT COUNTIF(LOWER(RuleName) LIKE '%speeding%') AS Speeding_events\n         , COUNTIF(LOWER(RuleName) LIKE '%harsh brak%') AS Harsh_braking_events\n         , COUNTIF(LOWER(RuleName) LIKE '%harsh accel%') AS Harsh_acceleration_events\n      FROM `Events`\n     WHERE Event_ActiveFrom >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 12 MONTH)\n       AND Event_ActiveFrom <= CURRENT_DATETIME()\n)\n, t_collisions AS (\n    SELECT SUM(TotalCollisionCount_Daily) AS Collisions\n      FROM `FleetSafety_Daily`\n     WHERE UTC_Date >= DATE_SUB(CURRENT_DATE(), INTERVAL 12 MONTH)\n       AND UTC_Date <= CURRENT_DATE()\n)\n, t_active AS (\n    SELECT Local_Date\n      FROM `VehicleKPI_Daily`\n     WHERE Local_Date >= DATE_SUB(CURRENT_DATE(), INTERVAL 12 MONTH)\n     GROUP BY Local_Date\n    HAVING COUNTIF(Distance_Km > 0) > 0\n)\n, t_down AS (\n    SELECT COUNT(*) AS Idle_vehicle_days\n      FROM `VehicleKPI_Daily` k\n      JOIN t_active a ON a.Local_Date = k.Local_Date\n     WHERE COALESCE(k.Distance_Km, 0) = 0\n       AND EXTRACT(DAYOFWEEK FROM k.Local_Date) BETWEEN 2 AND 6\n)\nSELECT t_kpi.Vehicles\n     , t_kpi.Est_fuel_spend_USD\n     , t_kpi.Fleet_average_mpg\n     , t_events.Speeding_events\n     , t_events.Harsh_braking_events\n     , t_events.Harsh_acceleration_events\n     , t_collisions.Collisions\n     , t_down.Idle_vehicle_days\n     , t_kpi.Engine_idle_hours\n  FROM t_kpi, t_events, t_collisions, t_down",
          heavy: true,
          preview: [
            { Vehicles: D.vegas.savings.fleetVehicles, Est_fuel_spend_USD: D.vegas.savings.annualFuelSpendUSD, Fleet_average_mpg: D.vegas.fuel.blendedMpg, Speeding_events: 223480, Harsh_braking_events: 9870, Harsh_acceleration_events: 7050, Collisions: 3, Idle_vehicle_days: 412, Engine_idle_hours: 6136 },
          ],
        }),
        {
          type: "assistant",
          text:
            "Here's the money, totalled for the Vegas fleet — about **$75,500 a year recoverable, roughly $1,510 per " +
            "vehicle**:\n\n" +
            "- **Speeding → fuel: ~$33,000.** 6–8% of a ~$498k/yr fuel bill, closing the gap between your 17.3 mpg and " +
            "rated economy. *Fix: the fleet posted-speed rule + alert.*\n" +
            "- **Collision & insurance: ~$28,000** (risk-weighted). Coaching the three multi-factor drivers, plus the " +
            "telematics premium credit insurers give for a scorecard program. *Fix: driver coaching + scorecard.*\n" +
            "- **Maintenance & downtime: ~$12,000.** Preventive-vs-reactive servicing and fewer unplanned out-of-service " +
            "days. *Fix: maintenance reminders + severity triage.*\n" +
            "- **Idling: ~$2,500.** A 20–30% cut on the $10.9k/yr you currently burn parked. *Fix: an idling rule.*\n\n" +
            "Two honest flags so this survives scrutiny: the **collision line is an expected value, not a banked " +
            "saving** — treat it as the prize, not the invoice — and I've **not double-counted** the overlap between " +
            "the fuel and idling lines (a calmer right foot helps both; the speeding line already absorbs the " +
            "driving-style fuel gain).\n\n" +
            "The pattern worth taking upstairs: the two biggest levers — fuel and collision — are the *same behaviour*, " +
            "speed and aggression. So this isn't four projects competing for budget; it's **one safety program** (speed " +
            "policy + coaching) that pays down ~80% of the total, and the maintenance and idling pieces follow. Want me " +
            "to put it on one page you can forward to your boss?",
        },
        {
          type: "chart",
          title: "Annual recoverable savings by lever · Vegas fleet (USD, conservative)",
          bars: bars(D.vegas && D.vegas.savings && D.vegas.savings.levers, "lever", "annualUSD"),
        },
      ],
      choices: [
        { label: "📄 Draft the one-pager for my boss", say: "Turn this into a one-page business case I can forward to my boss.", next: "ep-roi-onepager" },
        { label: "🛠️ Package this as a quarterly ROI skill", say: "Package this into a reusable skill that rebuilds the ROI case from live data every quarter.", next: "ep-roi-skill" },
        { label: "🔔 Start the biggest lever — speed alert", say: "Start with the biggest lever — set up the fleet-wide posted-speed alert.", next: "ep2-action" },
        { label: "🧑‍🏫 Coach the high-risk drivers", say: "Identify the drivers who need coaching and draft a summary I can send to their manager.", next: "ep-agentic-coaching" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep-roi-onepager": {
      id: "ep-roi-onepager",
      title: "ROI · Draft the business case",
      db: "demo_vegas",
      events: [
        { type: "system", text: "This flow spans two connectors: Geotab + Gmail." },
        {
          type: "assistant",
          text:
            "Drafting a one-page business case from the numbers we just pulled — exec summary, the four levers with " +
            "conservative figures, the recommended first move, and the honest caveats so it holds up in the room. " +
            "Leaving it in Drafts, not sending it.",
        },
        {
          type: "tool",
          server: "gmail",
          name: "create_draft",
          args: { to: "ops-director@test-mailbox.example", subject: "Fleet telematics — FY business case (~$75k/yr recoverable)" },
          summary: "One-pager saved to Drafts (NOT sent)",
          write: true,
          openByDefault: true,
          result:
            "To: ops-director@test-mailbox.example\n" +
            "Subject: Fleet telematics — FY business case (~$75k/yr recoverable)\n\n" +
            "Summary\n" +
            "Telematics on the 50-vehicle Vegas fleet points to ~$75,500/yr in recoverable cost (~$1,510/vehicle), " +
            "concentrated in driver behaviour. Figures below are deliberately conservative (low end of range).\n\n" +
            "The opportunity (annual, capturable)\n" +
            "  • Speeding → fuel ............ $33,000   (6–8% of ~$498k fuel spend)\n" +
            "  • Collision & insurance ...... $28,000   (risk-weighted; coaching + premium credit)\n" +
            "  • Maintenance & downtime ..... $12,000   (preventive vs reactive)\n" +
            "  • Idling ..................... $2,500    (20–30% cut on $10.9k burned parked)\n" +
            "  • TOTAL ...................... ~$75,500\n\n" +
            "Recommendation\n" +
            "One initiative captures ~80% of this: a fleet-wide posted-speed policy + live alert + driver coaching for " +
            "the 3 highest-risk drivers. The fuel and collision levers are the same behaviour, so we fund one program, " +
            "not four. Maintenance reminders and an idling rule are quick add-ons.\n\n" +
            "Caveats (so we don't oversell)\n" +
            "  • The collision figure is an expected value, not a guaranteed saving.\n" +
            "  • Fuel and idling overlap is not double-counted.\n" +
            "  • Hardware/subscription is already sunk; this is operating-cost recovery on top.\n\n" +
            "Ask: approval to roll out the speed policy + coaching program this quarter.",
        },
        {
          type: "assistant",
          text:
            "Done — the one-pager's in Drafts (open the card to read it). It leads with the headline number, breaks out " +
            "the four levers, makes a single clear recommendation, and — importantly — states the caveats itself, so " +
            "your director sees you've already pressure-tested it. That's the version that gets a yes.\n\n" +
            "(Demo points at a test mailbox, never a real recipient.)",
        },
      ],
      choices: [
        { label: "📤 Send it to the director", say: "It looks right — send the business case now.", next: "ep-roi-send" },
        { label: "🔔 Kick off lever #1 in Geotab now", say: "Set up the fleet-wide posted-speed alert and route it to a manager.", next: "ep2-action" },
        { label: "↩︎ Ask something else", say: "Let me try something else.", next: "hub" },
      ],
    },

    "ep-roi-send": {
      id: "ep-roi-send",
      title: "ROI · Send the business case",
      db: "demo_vegas",
      events: [
        {
          type: "tool",
          server: "gmail",
          name: "send_message",
          args: { draftId: "r-…roi" },
          summary: "Sent to ops-director@test-mailbox.example",
          write: true,
          result: '{ "messageId": "r-…", "status": "sent" }',
        },
        {
          type: "assistant",
          text:
            "Sent. Your director now has a costed, caveated business case — built from live fleet data, not a vendor " +
            "slide — with one clear ask. Whenever you're ready to act on the approval, I can stand up the speed rule, " +
            "the coaching list and the maintenance reminders in a few minutes.",
        },
        { type: "endcard", lines: ["Geotab MCP Connector", "From telemetry to the boardroom, in one conversation."] },
      ],
      choices: [
        { label: "🔔 Start lever #1 — the speed alert", say: "Now set up the fleet-wide posted-speed alert and route it to a manager.", next: "ep2-action" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    /* ================= Spatial analytics · Geotab MCP + CARTO MCP =================
     * Replays a real session (D.carto): one assistant calling Geotab tools for the
     * fleet and CARTO tools for the spatial work. Tool names and argument names
     * follow the real schemas; SQL and values are simplified on purpose, and so is
     * the map bundle (real field names, most of the Kepler config elided). Two steps
     * follow CARTO's recommended tool flow rather than the recorded session: the
     * per-cell query behind the gaps/score maps, and the map step (validate_map
     * schema → verify → create_map → view_map → get_workspace_info).
     */
    "carto-fleet": {
      id: "carto-fleet",
      title: "CARTO · Where is my fleet right now?",
      db: C.database,
      mode: "carto",
      events: [
        {
          type: "system",
          text:
            "Two MCP servers connected: **Geotab** (database `" + C.database + "`, a 50-vehicle Las Vegas demo fleet) " +
            "and **CARTO** (connection `" + C.connection + "`, which can also query CARTO's public Kontur Population and Spatial Features datasets).",
        },
        { type: "assistant", text: "I'll check Geotab's query guidance first, then count the vehicles and get each one's latest position." },
        {
          type: "tool",
          server: "geotab",
          name: "GetSkill",
          args: { intent: "Where is my fleet right now? Current position and driving state of every vehicle." },
          summary: "safe-query guidance: count first, then DeviceStatusInfo with a property selector",
          result: "// guidance: GetCountOf before large Gets · always set resultsLimit · DeviceStatusInfo = latest GPS + isDriving per device",
        },
        {
          type: "tool",
          server: "geotab",
          name: "GetCountOf",
          args: { database: C.database, typeName: "Device" },
          summary: C.vehicles + " vehicles",
          result: String(C.vehicles),
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: {
            database: C.database,
            typeName: "DeviceStatusInfo",
            propertySelector: { fields: ["device", "latitude", "longitude", "isDriving", "dateTime", "isDeviceCommunicating"], isIncluded: true },
            resultsLimit: C.vehicles,
          },
          summary: C.vehicles + " positions · " + C.driving + " driving · " + C.parked + " parked · all communicating",
          result:
            '[ { "device": { "id": "b1" }, "latitude": 36.1…, "longitude": -115.1…, "isDriving": true,\n' +
            '    "dateTime": "2026-10-01T02:0…Z", "isDeviceCommunicating": true }, … ]\n' +
            "// " + C.vehicles + " records · isDriving: " + C.driving + " true / " + C.parked + " false · " +
            "isDeviceCommunicating: " + C.vehicles + " true · newest-to-oldest dateTime < 5 min",
        },
        cartoMap(
          "carto-fleet.webp",
          "Fleet right now · " + C.snapshotLocal,
          C.driving + " driving (blue) · " + C.parked + " parked (red dots, bigger = more vehicles)",
          null,
          {
            layer: "Vehicles · latest position",
            // same projection as the other maps, zoomed in ~1.56× (about 32 km across), so 5 km is ~15.6% of the width
            scaleWidth: "15.6%",
            source: "Map built in CARTO Builder · © CARTO, © OpenStreetMap contributors",
          }
        ),
        {
          type: "assistant",
          text:
            "**" + C.vehicles + " vehicles: " + C.driving + " driving, " + C.parked + " parked**, all around Las Vegas. " +
            "All " + C.vehicles + " reported in the last few minutes, so this is current as of " + C.snapshotLocal + ".",
        },
      ],
      choices: [
        { label: "📍 Group the parked vehicles into hubs", say: "Group the parked vehicles into hubs.", next: "carto-hubs" },
        { label: "❓ What is CARTO?", say: "What is CARTO, and what's it doing here?", next: "carto-what-is" },
        { label: "↩︎ Ask something else", say: "Show me something else.", next: "hub" },
      ],
    },

    "carto-what-is": {
      id: "carto-what-is",
      title: "CARTO · What is CARTO?",
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "CARTO is a location-analytics platform that runs spatial SQL in your data warehouse. Here I'm using it to " +
            "group the parked vehicles, look at what's around them, and work out how far you can drive in 15 minutes.",
        },
      ],
      choices: [
        { label: "📍 Group the parked vehicles into hubs", say: "Group the parked vehicles into hubs.", next: "carto-hubs" },
        { label: "↩︎ Ask something else", say: "Show me something else.", next: "hub" },
      ],
    },

    "carto-hubs": {
      id: "carto-hubs",
      title: "CARTO · Group parked vehicles into hubs",
      db: C.database,
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "I'm passing the " + C.parked + " parked positions straight into a query on your CARTO connection, grouped into H3 " +
            "hexagons at resolution " + C.h3Res + " (about 0.7 km² each). Several vehicles in one hexagon often means a shared yard.",
        },
        {
          type: "tool",
          server: "carto",
          name: "execute_query",
          args: cartoSql(
            "WITH parked AS (\n" +
            "  SELECT * FROM UNNEST([STRUCT(-115.1… AS lon, 36.17… AS lat), … ])   -- the " + C.parked + " parked positions from Geotab\n" +
            ")\n" +
            "SELECT H3_FROMLONGLAT(lon, lat, " + C.h3Res + ") AS h3, COUNT(*) AS parked\n" +
            "FROM parked\nGROUP BY h3\nORDER BY parked DESC"
          ),
          summary: "5 multi-vehicle cells · " + C.parkedAtHubs + " of " + C.parked + " parked vehicles",
          result:
            C.hubs.slice().sort(function (a, b) { return b.parked - a.parked; })
              .map(function (h) { return "<res-8 cell> · " + h.parked + " parked"; }).join("\n") +
            "\n// + " + (C.parked - C.parkedAtHubs) + " cells with a single vehicle",
        },
        cartoMap(
          "carto-hubs.webp",
          "Five hubs · parked vehicles per H3 cell",
          C.parkedAtHubs + " of " + C.parked + " parked vehicles sit in five cells",
          cartoHubLabels(function (h) { return h.name + " · " + h.parked; })
        ),
        {
          type: "assistant",
          text:
            "**Five hubs.** " + C.parkedAtHubs + " of the " + C.parked + " parked vehicles are in one of five spots; the other " +
            (C.parked - C.parkedAtHubs) + " are parked alone. I've named the hubs by where they sit on the map.\n\n" +
            "This is one snapshot at about 7 pm, though, so I can't be sure these are yards. Some could be a customer site " +
            "or a shared lot. A few weeks of parking data, or your depot list, would settle it.\n\n" +
            "With the hubs in place we can plan the next one. I can start with what's around each hub and how many people " +
            "each one reaches, or go straight to your customers.",
        },
      ],
      choices: [
        { label: "🏙️ What's around each hub?", say: "What's around each hub?", next: "carto-context" },
        {
          label: "🧾 Plan the next hub around my customers",
          say: "Skip ahead: I want the next hub to serve my customers. Can my own trips show where they are?",
          next: "carto-trips",
        },
        { label: "❓ What is CARTO?", say: "What is CARTO, and what's it doing here?", next: "carto-what-is" },
      ],
    },

    "carto-context": {
      id: "carto-context",
      title: "CARTO · What's around each hub?",
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "I'll count residents (Kontur Population) plus shops, restaurants, tourism and night-time light (Spatial Features) " +
            "within " + C.contextRings + " hexagon rings of each hub, about 2.5 km out.",
        },
        {
          type: "tool",
          server: "carto",
          name: "execute_query",
          args: cartoSql(
            "WITH ring AS (\n" +
            "  SELECT hub, cell FROM hubs, UNNEST(H3_KRING(h3, " + C.contextRings + ")) AS cell   -- hubs: the five cells from the last query\n" +
            ")\n" +
            "SELECT hub, SUM(k.population) AS residents, SUM(sf.retail) AS retail,\n" +
            "       SUM(sf.food_drink) AS food_drink, SUM(sf.tourism) AS tourism, AVG(sf.night_light) AS night_light\n" +
            "FROM ring\n" +
            "LEFT JOIN kontur_population k ON k.h3 = ring.cell\n" +
            "LEFT JOIN spatial_features sf ON sf.h3 = ring.cell\n" +
            "GROUP BY hub"
          ),
          summary: "5 hubs × residents, retail, food & drink, tourism, night light",
          result: C.hubs.map(function (h) {
            return h.name + " · residents " + h.residentsK.toFixed(1) + "k · retail " + h.retail.toLocaleString("en-US") +
              " · food " + h.food.toLocaleString("en-US") + " · tourism " + h.tourism + " · night light " + h.nightLight;
          }).join("\n"),
        },
        cartoMap(
          "carto-hubs.webp",
          "What kind of place each hub is",
          "Darker hexagons = more residents · labels = what mostly surrounds each hub within ~2.5 km: homes, shops and restaurants, or a mix",
          // these labels are longer than the other hub maps', so they get their own nudges to stay apart at phone widths:
          // Central up, West and South down, and South-east lower still, on the left of its point
          C.hubs.map(function (h) {
            var nudge = { West: [0, 1.4, false], Central: [0, -5.5, false], South: [0, 1, true], "South-east": [0, 3.6, true] }[h.name] || [0, 0, false];
            return { label: h.name + " · " + h.kind, x: h.x + nudge[0], y: h.y + nudge[1], flip: nudge[2] };
          })
        ),
        {
          type: "chart",
          title: "Homes in the north and west, shops and nightlife in the south · within ~2.5 km of each hub",
          columns: ["Residents (k)", "Shops", "Restaurants", "Tourism", "Night light"],
          // homes → shops, so the pattern reads as a diagonal
          rows: ["North", "West", "Central", "South-east", "South"].map(function (name) {
            var h = hub(name);
            return { label: h.name, values: [Math.round(h.residentsK), h.retail, h.food, h.tourism, h.nightLight] };
          }),
          note: "Darker = higher than the other hubs on that measure · tourism = tourism places · night light = satellite brightness index",
        },
        {
          type: "assistant",
          text:
            "**Each hub sits in a different kind of place.** **South** is the commercial core: " + shopsPerK(hub("South")) +
            " shops and restaurants for every 1,000 residents, plus the most tourism and night-time light. **North** and **West** are mostly homes: " +
            "~" + Math.round(hub("North").residentsK) + "k and ~" + Math.round(hub("West").residentsK) + "k residents nearby, but only " +
            shopsPerK(hub("North")) + " and " + shopsPerK(hub("West")) + " shops and restaurants per 1,000 of them. Central and South-east are a mix.\n\n" +
            "That shapes what each hub is good for: the residential ones for home deliveries, South for drops to shops, restaurants and hotels.",
        },
      ],
      choices: [
        { label: "🚗 Who can each hub reach in 15 min?", say: "How many people can each hub reach in 15 minutes by car?", next: "carto-reach" },
      ],
    },

    "carto-reach": {
      id: "carto-reach",
      title: "CARTO · 15-minute reach per hub",
      mode: "carto",
      events: [
        { type: "assistant", text: "Roads decide how far you actually get, so I'll get a 15-minute drive-time area for each hub, then count the people inside." },
      ].concat(
        C.hubs.map(function (h) { return cartoIsoline("<" + h.name + " hub lon>,<lat>", h.name + " · 15-min drive area (GeoJSON)"); }),
        [
          {
            type: "assistant",
            text: "Those come back as GeoJSON, so I'll simplify the five polygons a little, drop them into the query as geometry, and count residents inside each.",
          },
          {
            type: "tool",
            server: "carto",
            name: "execute_query",
            args: cartoSql(
              "WITH isolines AS (\n" +
              "  SELECT 'West' AS hub, ST_GEOGFROMGEOJSON('{\"type\":\"MultiPolygon\",\"coordinates\":[…]}') AS geom\n" +
              "  UNION ALL …   -- the other four drive areas\n" +
              ")\n" +
              "SELECT i.hub, SUM(p.population) AS residents\n" +
              "FROM kontur_population p JOIN isolines i ON ST_CONTAINS(i.geom, H3_CENTER(p.h3))\n" +
              "GROUP BY i.hub\n" +
              "UNION ALL\n" +
              "SELECT 'any hub', SUM(population) FROM kontur_population p\n" +
              "WHERE EXISTS (SELECT 1 FROM isolines i WHERE ST_CONTAINS(i.geom, H3_CENTER(p.h3)))"
            ),
            summary: C.coverage.residents + " residents within 15 min · " + C.coverage.pct + "% of " + C.coverage.studyArea,
            result:
              C.hubs.slice().sort(function (a, b) { return b.reach15k - a.reach15k; })
                .map(function (h) { return h.name + " · " + h.reach15k + "k"; }).join("\n") +
              "\nany hub · " + C.coverage.residents + " (" + C.coverage.pct + "%)" +
              "\n// study area: " + C.coverage.studyAreaResidents.toLocaleString("en-US") + " residents in " +
              C.coverage.studyAreaCells.toLocaleString("en-US") + " " + C.coverage.studyAreaDef,
          },
          cartoMap(
            "carto-isolines.webp",
            "15-minute drive areas from each hub",
            C.coverage.residents + " residents (" + C.coverage.pct + "%) within 15 min of a hub",
            cartoHubLabels(function (h) { return h.name; }),
            { note: "drive areas simplified · snapshot " + C.snapshot }
          ),
          {
            type: "chart",
            title: "Residents reachable in 15 min by car (thousands)",
            bars: C.hubs.slice().sort(function (a, b) { return b.reach15k - a.reach15k; })
              .map(function (h) { return { label: h.name, value: h.reach15k }; }),
          },
          {
            type: "assistant",
            text:
              "**About " + C.coverage.residents + " people live within a 15-minute drive of at least one hub**, roughly " +
              C.coverage.pct + "% of the " + C.coverage.studyArea + " in the area I'm counting: " + C.coverage.studyAreaDef + ". " +
              "Central reaches the most (680k), North the least (405k).\n\n" +
              "The per-hub numbers add up to more than " + C.coverage.residents + " because the drive areas overlap.",
          },
        ]
      ),
      choices: [
        { label: "➕ Where would a sixth hub help most?", say: "Where would a sixth hub add the most reach?", next: "carto-site" },
      ],
    },

    "carto-site": {
      id: "carto-site",
      title: "CARTO · Where would a sixth hub add the most reach?",
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "Checking drive times for every possible spot would take hundreds of calls, so I'll do it in two steps. First a " +
            "quick shortlist by straight-line distance: call a neighborhood uncovered if it's more than " + C.sixthHub.gapKm +
            " km from the nearest hub, and score each possible spot by how many uncovered residents live within " +
            C.sixthHub.gapKm + " km of it. Then a proper drive-time check on the winner.",
        },
        {
          type: "tool",
          server: "carto",
          name: "execute_query",
          args: cartoSql(
            "WITH hubs AS ( … ),   -- the five hub cells\n" +
            "study AS (   -- populated cells within " + C.coverage.rings + " rings of central Las Vegas\n" +
            "  SELECT h3, population FROM kontur_population\n" +
            "  WHERE population > 0\n" +
            "    AND h3 IN UNNEST(H3_KRING(H3_FROMLONGLAT(" + C.coverage.center.lon + ", " + C.coverage.center.lat + ", " + C.h3Res + "), " + C.coverage.rings + "))\n" +
            "), uncovered AS (   -- more than " + C.sixthHub.gapKm + " km in a straight line from the nearest hub\n" +
            "  SELECT s.h3, s.population FROM study s\n" +
            "  WHERE (SELECT MIN(ST_DISTANCE(H3_CENTER(s.h3), H3_CENTER(h.h3))) FROM hubs h) > " + C.sixthHub.gapKm * 1000 + "\n" +
            ")\n" +
            "SELECT c.h3, ST_Y(H3_CENTER(c.h3)) AS lat, ST_X(H3_CENTER(c.h3)) AS lon,\n" +
            "       SUM(u.population) AS uncovered_within_8km\n" +
            "FROM study c JOIN uncovered u\n" +
            "  ON ST_DISTANCE(H3_CENTER(c.h3), H3_CENTER(u.h3)) <= " + C.sixthHub.gapKm * 1000 + "\n" +
            "WHERE c.population > " + C.coverage.minResidents + "   -- candidate cells\n" +
            "GROUP BY c.h3\nORDER BY uncovered_within_8km DESC\nLIMIT 5"
          ),
          summary: "top 5 cells · " + C.sixthHub.within8km + " uncovered residents within " + C.sixthHub.gapKm + " km of #1",
          result: C.sixthHub.candidates.map(function (c) {
            return c.rank + " · " + c.h3 + " · " + c.lat.toFixed(4) + ", " + c.lon.toFixed(4) + " · " + c.uncovered8km.toLocaleString("en-US");
          }).join("\n"),
        },
        { type: "assistant", text: "To see why those five win, I'll pull every cell with its distance to the nearest hub and its score:" },
        {
          type: "tool",
          server: "carto",
          name: "execute_query",
          args: cartoSql(
            "WITH hubs AS ( … ), study AS ( … ), uncovered AS ( … )   -- same as above\n" +
            "SELECT s.h3, s.population,\n" +
            "  (SELECT MIN(ST_DISTANCE(H3_CENTER(s.h3), H3_CENTER(h.h3))) FROM hubs h) / 1000 AS dist_km_to_nearest_hub,\n" +
            "  (SELECT SUM(u.population) FROM uncovered u\n" +
            "     WHERE ST_DISTANCE(H3_CENTER(s.h3), H3_CENTER(u.h3)) <= " + C.sixthHub.gapKm * 1000 + ") AS score\n" +
            "FROM study s"
          ),
          summary: C.coverage.studyAreaCells.toLocaleString("en-US") + " cells · distance to nearest hub + score",
          result:
            C.coverage.studyAreaCells.toLocaleString("en-US") + " rows · h3, population, dist_km_to_nearest_hub, score\n" +
            "// top score: " + C.sixthHub.candidates[0].h3 + " · " + C.sixthHub.candidates[0].uncovered8km.toLocaleString("en-US") +
            " (candidate #1)",
        },
        {
          type: "assistant",
          text:
            "Red cells are more than " + C.sixthHub.gapKm + " km from every hub, so they count as uncovered. The second map scores " +
            "each spot by how many of those residents live within " + C.sixthHub.gapKm + " km of it.",
        },
        cartoMap(
          "carto-gaps.webp",
          "Gaps · more than " + C.sixthHub.gapKm + " km from the nearest hub",
          "Red = populated cells more than " + C.sixthHub.gapKm + " km in a straight line from every hub · dashed rings = " +
            C.sixthHub.gapKm + " km around each hub",
          null,
          { layer: "H3 res 8 · uncovered (> " + C.sixthHub.gapKm + " km)" }
        ),
        cartoMap(
          "carto-site-score.webp",
          "Candidate score · uncovered residents within " + C.sixthHub.gapKm + " km",
          "Darker = more uncovered residents within " + C.sixthHub.gapKm + " km · top five candidates circled",
          [{ label: "Top 5", x: C.sixthHub.x, y: C.sixthHub.y }],
          { layer: "H3 res 8 · candidate score" }
        ),
        {
          type: "assistant",
          text:
            "The top five are neighboring cells within about 2 km of each other, and their scores are within 2%. So the " +
            "answer is this part of town, not one exact cell. I'll check the top one by drive time:",
        },
        cartoIsoline(C.sixthHub.lon.toFixed(4) + "," + C.sixthHub.lat.toFixed(4), "Top cell · 15-min drive area (GeoJSON)", 3),
        {
          type: "tool",
          server: "carto",
          name: "execute_query",
          args: cartoSql(
            "WITH isolines AS ( … ),   -- the five existing drive areas, inlined as before\n" +
            "new_area AS (SELECT ST_GEOGFROMGEOJSON('{\"type\":\"MultiPolygon\",\"coordinates\":[…]}') AS geom)\n" +
            "-- residents inside the new drive area and outside all five existing ones\n" +
            "SELECT SUM(population) AS newly_covered FROM kontur_population p, new_area n\n" +
            "WHERE ST_CONTAINS(n.geom, H3_CENTER(p.h3))\n" +
            "  AND NOT EXISTS (SELECT 1 FROM isolines i WHERE ST_CONTAINS(i.geom, H3_CENTER(p.h3)))"
          ),
          summary: C.sixthHub.newlyCovered + " residents newly covered · coverage " + C.coverage.pct + "% → " + C.sixthHub.pctWith + "%",
          result: "newly_covered · " + C.sixthHub.newlyCoveredExact.toLocaleString("en-US") + "\n// coverage with six hubs: " + C.sixthHub.pctWith + "%",
        },
        cartoMap(
          "carto-sixth-hub.webp",
          "Proposed sixth hub · 15-minute drive area",
          C.sixthHub.newlyCovered + " residents newly within 15 min · coverage → " + C.sixthHub.pctWith + "%",
          [{ label: "Hub 6", x: C.sixthHub.x, y: C.sixthHub.y }],
          { note: "drive areas simplified · snapshot " + C.snapshot }
        ),
        {
          type: "assistant",
          text:
            "**The best area is just east of Central, around " + C.sixthHub.lat.toFixed(2) + "°N, " + Math.abs(C.sixthHub.lon).toFixed(2) +
            "°W.** A hub there would put **" + C.sixthHub.newlyCovered.replace("+", "") + " more people** within a 15-minute drive, " +
            "taking coverage from " + C.coverage.pct + "% to " + C.sixthHub.pctWith + "%.\n\n" +
            "The " + C.sixthHub.within8km + " and the " + C.sixthHub.newlyCovered.replace("+", "") + " measure different things. " +
            C.sixthHub.within8km + " is people more than " + C.sixthHub.gapKm + " km in a straight line from any hub who live within " +
            C.sixthHub.gapKm + " km of the site. " + C.sixthHub.newlyCovered.replace("+", "") + " is people inside the new " +
            "15-minute drive area who aren't already inside one of the five existing ones. (The two yardsticks disagree today too: " +
            C.sixthHub.gapKm + " km in a straight line from a hub covers " + C.coverage.straightLine8kmPct + "%, the 15-minute " +
            "drive areas about " + C.coverage.pct + "%.)\n\n" +
            "That's the answer if the new hub should serve the most residents. A different goal moves it: " +
            "higher-income areas, busy shops and restaurants, or your own customers.",
        },
      ],
      choices: [
        { label: "🗺️ Put it on a map I can share", say: "Put it on a map I can share.", next: "carto-map" },
        {
          label: "💰 Weight it by income or shops instead",
          say: "What if the new hub should serve higher-income areas, or busy shops and restaurants, instead of just the most people?",
          next: "carto-data",
        },
        {
          label: "🧾 Weight it by my customers instead",
          say: "What if the new hub should serve my customers instead? Can my own trips show where they are?",
          next: "carto-trips",
        },
        { label: "🧐 What should I double-check?", say: "What should I double-check before acting on this?", next: "carto-caveats" },
      ],
    },

    "carto-explore": {
      id: "carto-explore",
      title: "CARTO · What can I do with my fleet?",
      db: C.database,
      mode: "carto",
      events: [
        { type: "assistant", text: "Let me see what the CARTO side gives you before I suggest anything." },
        {
          type: "tool",
          server: "carto",
          name: "explore_data",
          args: { method: "list_connections" },
          summary: "1 connection · " + C.connection + " (BigQuery)",
          result: C.connection + " · BigQuery · spatial functions on · Data Observatory (US) attached",
        },
        {
          type: "tool",
          server: "carto",
          name: "calculate_isolines",
          args: { operation: "capabilities" },
          summary: "drive-time areas and routing on · " + X.quotaLeft.toLocaleString("en-US") + " of " + X.quota.toLocaleString("en-US") + " location-service calls left",
          result:
            '{ "providers": { "geocoding": "tomtom", "isolines": "traveltime", "routing": "tomtom" },\n' +
            '  "quota": { "annual_quota": ' + X.quota + ', "used_quota": ' + X.quotaUsed + ', "remaining_quota": ' + X.quotaLeft + " } }",
        },
        {
          type: "tool",
          server: "carto",
          name: "search_data_observatory",
          args: { method: "list_datasets", countries: "usa", licenses: "public", categories: "demographics", limit: 1 },
          summary: X.publicDemographics + " public demographics datasets for the US",
          result: '{ "totalResults": ' + X.publicDemographics + ", … }",
        },
        {
          type: "tool",
          server: "carto",
          name: "search_data_observatory",
          args: { method: "list_datasets", countries: "usa", licenses: "premium", limit: 1 },
          summary: X.premiumUsa + " premium datasets for the US (all categories)",
          result: '{ "totalResults": ' + X.premiumUsa + ", … }\n// premium needs a commercial arrangement",
        },
        {
          type: "assistant",
          text:
            "You have one CARTO connection that can run spatial SQL, a drive-time service with almost all of its yearly quota left, and a public catalog of about " + X.publicDemographics + " demographics datasets (plus premium ones if you buy them).\n\n" +
            "With Geotab alongside it, that's exactly the right first question: **where should the new depot go?** It takes two steps:\n" +
            "1. **Find your hubs:** where the fleet is right now, and where the parked vehicles gather.\n" +
            "2. **Choose who the new hub should serve:** the most residents within a 15-minute drive, higher-income areas or busy shops and restaurants, or your own customers. Each goal puts the hub somewhere different.\n\n" +
            "Let's start with step 1.",
        },
      ],
      choices: [
        { label: "📍 Start: where is my fleet right now?", say: "Let's start. Where is my fleet right now?", next: "carto-fleet" },
        { label: "↩︎ Ask something else", say: "Show me something else.", next: "hub" },
      ],
    },

    // TODO(carto): add a map of where the trips end (the hubs plus the sixth place) on the
    // shared framing. Needs the real stop points: one `Get Trip` (stopPoint) pull on
    // the Las Vegas demo database, stored in D.carto.explore.trips. Not invented here on purpose.
    "carto-trips": {
      id: "carto-trips",
      title: "CARTO · Use my own trips as the goal",
      db: C.database,
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "Where your own trips end shows what your vehicles actually do. Trips are high-volume, so I'll look at a short window first.",
        },
        {
          type: "tool",
          server: "geotab",
          name: "Get",
          args: {
            database: C.database,
            typeName: "Trip",
            search: { fromDate: X.trips.from, toDate: X.trips.to },
            propertySelector: { fields: ["stopPoint"], isIncluded: true },
            resultsLimit: 2000,
          },
          summary: X.trips.count + " trips in " + X.trips.hours + " hours · each with its stop point",
          result: '[ { "stopPoint": { "x": -115.28…, "y": 36.29… } }, { "stopPoint": { "x": -115.18…, "y": 36.09… } }, … ]\n// ' + X.trips.count + " records",
        },
        {
          type: "assistant",
          text:
            "**Your trips confirm the hubs.** All " + X.trips.count + " stop points land on " + X.trips.places + " places: the five hubs we found from parked vehicles, plus one more, so they're real working locations.\n\n" +
            "They can't tell me who your customers are, though: a stop point is a place, not an account, and here they all end at your own sites. " +
            "Customer sites saved as zones in MyGeotab would work, but the accounts and their orders are most likely in your CRM, so that's the quickest place to start.",
        },
      ],
      choices: [
        { label: "🧾 Pull my customers from Salesforce", say: "My customers are in Salesforce. Can you pull them and use those?", next: "carto-customers" },
        { label: "↩︎ Ask something else", say: "Show me something else.", next: "hub" },
      ],
    },

    "carto-customers": {
      id: "carto-customers",
      title: "CARTO · Use my Salesforce customers as the goal",
      db: C.database,
      mode: "carto",
      events: [
        {
          type: "assistant",
          text: "Your customers live in Salesforce, so I'll pull each account's delivery address and how many orders it placed in the last 90 days.",
        },
        {
          type: "tool",
          server: "salesforce",
          name: "query",
          args: {
            soql:
              "SELECT Account.Name, Account.ShippingStreet, Account.ShippingCity, Account.ShippingState, COUNT(Id) orders\n" +
              "FROM Order WHERE EffectiveDate = LAST_N_DAYS:90\n" +
              "GROUP BY Account.Name, Account.ShippingStreet, Account.ShippingCity, Account.ShippingState ORDER BY COUNT(Id) DESC",
          },
          summary: Cu.list.length + " accounts · " + Cu.orders + " orders in 90 days",
          result: Cu.list.slice().sort(function (a, b) { return b.orders - a.orders; }).slice(0, 4).map(function (c) {
            return c.name + " · " + c.address + " · " + c.orders;
          }).join("\n") + "\n// … " + (Cu.list.length - 4) + " more",
        },
        {
          type: "system",
          text: "The Salesforce call and these customers are **illustrative**: made-up companies and order counts, standing in for your CRM. The geocoding and the site search below ran for real against CARTO.",
        },
        { type: "assistant", text: "Addresses are just text, so I'll turn them into coordinates in one call." },
        {
          type: "tool",
          server: "carto",
          name: "geocode",
          args: { operation: "geocode", addresses: Cu.list.map(function (c) { return c.address; }), country: "US", limit: 1 },
          summary: Cu.list.length + " of " + Cu.list.length + " matched · all at street level (confidence 1.0)",
          result: Cu.list.slice(0, 3).map(function (c) {
            return c.address + " → " + c.lat.toFixed(4) + ", " + c.lon.toFixed(4) + " · confidence 1";
          }).join("\n") + "\n// … " + (Cu.list.length - 3) + " more, all confidence 1",
        },
        {
          type: "assistant",
          text:
            "Now the same site search with orders as the goal. I'll measure how far each order is from the nearest hub, then try every populated cell as a new hub and keep the one that shortens that distance the most.",
        },
        {
          type: "tool",
          server: "carto",
          name: "execute_query",
          args: cartoSql(
            "WITH hubs AS ( … ),   -- the five hubs from before\n" +
            "cust AS (SELECT name, ST_GEOGPOINT(lon, lat) AS pt, orders FROM UNNEST([ … ]))   -- the geocoded accounts\n" +
            "-- baseline: SUM(orders * distance_to_nearest_hub) / SUM(orders)\n" +
            "-- for each candidate cell: the same, with LEAST(distance_to_nearest_hub, distance_to_candidate)\n" +
            "SELECT … ORDER BY new_avg_km LIMIT 3"
          ),
          summary: "average distance " + Cu.baselineKm + " km → " + Cu.bestKm + " km with the best new hub",
          result:
            "baseline · " + Cu.baselineKm + " km (order-weighted, " + Cu.orders + " orders)\n" +
            "best new hub · " + Cu.best.h3 + " · " + Cu.best.lat.toFixed(4) + ", " + Cu.best.lon.toFixed(4) + " · " + Cu.bestKm + " km\n" +
            "// straight-line distance, not drive time",
        },
        cartoMap(
          "carto-customers.webp",
          "Your accounts and the nearest hub",
          "Red = account more than 5 km from its nearest hub · green = within 5 km · dot size = orders · grey dashes = trip to the nearest hub today · navy lines = trip to the proposed hub",
          [
            { label: "Henderson · 37% of orders", x: Cu.mapLabels.cluster.x, y: Cu.mapLabels.cluster.y },
            { label: "Proposed hub · Green Valley", x: Cu.mapLabels.hub.x, y: Cu.mapLabels.hub.y },
          ],
          {
            layer: "Accounts · distance to nearest hub",
            source: "Drawn by the assistant from this session's CARTO query results · customers are illustrative",
            note: "straight-line distances",
          }
        ),
        {
          type: "assistant",
          text:
            "**A new hub near Green Valley in Henderson (" + Cu.best.lat.toFixed(2) + "°N, " + Math.abs(Cu.best.lon).toFixed(2) + "°W) cuts the average distance an order travels from " +
            Cu.baselineKm + " km to " + Cu.bestKm + " km, about " + Cu.reductionPct + "% less.** " +
            "The map shows why: your Henderson accounts are 37% of orders and sit 6 to 10 km from the nearest hub, while the downtown and Summerlin customers are already within about 2.5 km of one.\n\n" +
            "This is where you already sell, though. To see where you could sell more, I'd compare it with where higher-income residents live.",
        },
      ],
      choices: [
        { label: "🔍 Where could I sell more?", say: "That's where I sell today. Where could I sell more?", next: "carto-potential" },
        { label: "🧐 What should I double-check?", say: "What should I double-check before acting on this?", next: "carto-caveats" },
        { label: "↩︎ Ask something else", say: "Show me something else.", next: "hub" },
      ],
    },

    "carto-potential": {
      id: "carto-potential",
      title: "CARTO · Where could I sell more?",
      db: C.database,
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "Orders show where you already sell. To find where you could sell more, I'll estimate the higher-income residents in each hexagon from two public datasets: " +
            "Kontur's resident counts times the share of households earning $100k or more in that census tract (US Census, American Community Survey). " +
            "Then I'll keep only those who live more than " + P.radiusKm + " km from any of your current customers. That's your white space. " +
            "Finally I'll score each possible hub by how much of it lies within " + C.sixthHub.gapKm + " km.",
        },
        {
          type: "tool",
          server: "carto",
          name: "execute_query",
          args: cartoSql(
            "WITH cust AS ( … ),   -- the 12 geocoded accounts\n" +
            "cells AS (   -- populated Kontur cells within ~50 km of central Las Vegas, with hi_income = residents * tract share of households earning $100k+ (ACS DP03)\n" +
            "  SELECT h3, hi_income, pt, MIN(ST_DISTANCE(pt, cust.pt)) AS d_cust FROM … GROUP BY h3, hi_income, pt\n" +
            ")\n" +
            "-- for each candidate cell: SUM(hi_income) of cells within " + C.sixthHub.gapKm + " km that are more than " + P.radiusKm + " km from every customer\n" +
            "SELECT h3, white_space FROM … ORDER BY white_space DESC LIMIT 3"
          ),
          summary: P.whiteSpace.toLocaleString("en-US") + " of " + P.hiIncome.toLocaleString("en-US") + " higher-income residents (" + P.whiteSpacePct + "%) are more than " + P.radiusKm + " km from any customer",
          result:
            "higher-income residents · " + P.hiIncome.toLocaleString("en-US") + "\n" +
            "more than " + P.radiusKm + " km from any customer · " + P.whiteSpace.toLocaleString("en-US") + " (" + P.whiteSpacePct + "%)\n" +
            "best cell for a new hub · " + P.best.h3 + " · " + P.best.lat.toFixed(4) + ", " + P.best.lon.toFixed(4) + " · " + P.best.score.toLocaleString("en-US") + "\n" +
            "customers' pick (Green Valley) · " + Cu.best.h3 + " · " + P.atCustomerPick.toLocaleString("en-US"),
        },
        cartoMap(
          "carto-potential.webp",
          "Where you sell today vs. where you could sell more",
          "Orange = higher-income residents more than " + P.radiusKm + " km from any customer (darker = more) · green dots = customers (bigger = more orders) · blue = hubs · dashed rings = " +
            C.sixthHub.gapKm + " km around each hub pick",
          [
            { label: "Serve · Green Valley", x: P.serveXY.x, y: P.serveXY.y },
            { label: "Grow · South-west", x: P.growXY.x, y: P.growXY.y, flip: true },
          ],
          {
            layer: "H3 res 8 · white space",
            source: "Drawn by the assistant from this session's CARTO query results · residents: Kontur Population (H3 res 8) · income: ACS 2015–2019 by census tract",
            note: "customers are illustrative",
          }
        ),
        {
          type: "chart",
          title: "White-space higher-income residents within " + C.sixthHub.gapKm + " km of the hub",
          bars: [
            { label: "Customers' pick (Henderson)", value: P.atCustomerPick },
            { label: "White-space pick (south-west)", value: P.best.score },
          ],
        },
        {
          type: "assistant",
          text:
            "**Two different hubs, and both are useful.** Green Valley in Henderson serves the customers you have, cutting the average order trip by " + Cu.reductionPct + "%. " +
            "The south-west side of the valley (" + P.best.lat.toFixed(2) + "°N, " + Math.abs(P.best.lon).toFixed(2) + "°W) has about " + Math.round(P.best.score / P.atCustomerPick) +
            " times as many higher-income residents with no customer nearby (" + P.best.score.toLocaleString("en-US") + " vs " + P.atCustomerPick.toLocaleString("en-US") + "), so that's where you'd grow.\n\n" +
            P.whiteSpacePct + "% of the higher-income residents in the area live more than " + P.radiusKm + " km from any account, so there's room. " +
            "Many fleets use the first hub to serve now and the second as the base for a sales push.",
        },
      ],
      choices: [
        { label: "🗺️ Put it on a map I can share", say: "Put it on a map I can share.", next: "carto-map-sites" },
        { label: "🧐 What should I double-check?", say: "What should I double-check before acting on this?", next: "carto-caveats" },
        { label: "↩︎ Ask something else", say: "Show me something else.", next: "hub" },
      ],
    },

    "carto-data": {
      id: "carto-data",
      title: "CARTO · Finding data to weight by",
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "Kontur only counts residents, so for income or shops I need other data. Let me check what's on your CARTO connection first.",
        },
        {
          type: "tool",
          server: "carto",
          name: "explore_data",
          args: { method: "search", connection_name: C.connection, query: "kontur" },
          summary: "no match on this connection",
          result: "// 0 results · searched 3 containers: organization data, Data Observatory subscriptions, demo data",
        },
        {
          type: "assistant",
          text:
            "Nothing is subscribed on your account, but CARTO's public datasets can be queried directly, which is how I read the Kontur residents. " +
            "Let me search the catalog for what I want to measure.",
        },
        {
          type: "tool",
          server: "carto",
          name: "search_data_observatory",
          args: { method: "search_variables", body: { query: "households by income bracket, census block group", params: { countries: ["usa"] }, neighbors: 5 } },
          summary: "5 matches · best: Households By Income Quintiles (Michael Bauer International)",
          result:
            "Households By Income Quintiles · Blockgroups · HH_I4: households in 4th income quintile\n" +
            "Households By Income Quintiles · PC 5-digit · …\n" +
            "Parcels · Regrid · census_blockgroup\n" +
            "// 5 matches",
        },
        {
          type: "tool",
          server: "carto",
          name: "search_data_observatory",
          args: { method: "get_dataset", id: "mbi_households__60466314" },
          summary: "license: Premium data",
          result: '{ "name": "Households By Income Quintiles - United States of America (Blockgroups)", "licenseName": "Premium data", … }\n// premium = needs a commercial arrangement',
        },
        {
          type: "assistant",
          text: "The best match is licensed premium data, so it needs a commercial arrangement with CARTO. Shops and restaurants are free: they're in CARTO's public Spatial Features table.",
        },
      ],
      choices: [
        {
          label: "💸 Is there free income data?",
          say: "Premium is out of my budget. Is there something free I can use for income instead?",
          next: "carto-data-free",
        },
        { label: "↩︎ Ask something else", say: "Show me something else.", next: "hub" },
      ],
    },

    "carto-data-free": {
      id: "carto-data-free",
      title: "CARTO · Free income data from the Census",
      mode: "carto",
      events: [
        {
          type: "assistant",
          text: "Yes. The US Census Bureau's American Community Survey is public and free to use, so I'll go with that:",
        },
        {
          type: "tool",
          server: "carto",
          name: "search_data_observatory",
          args: {
            method: "search_variables",
            body: { query: "households with income $100,000 to $149,999 and $150,000 or more", params: { countries: ["usa"], providers: ["usa_acs"] }, neighbors: 5 },
          },
          summary: "ACS DP03 Selected Economic Characteristics · census tract · public",
          result:
            "DP03_0059E: households earning $100,000 to $149,999\n" +
            "// also DP03_0060E ($150,000 to $199,999), DP03_0061E ($200,000 or more) and DP03_0051E (total households)\n" +
            "// available by census tract, ZIP code area, county, state …",
        },
        {
          type: "assistant",
          text:
            "Tracts are the finest level. They are polygons, not hexagons, so each cell gets the tract it sits in. I'll check how well they match:",
        },
        {
          type: "tool",
          server: "carto",
          name: "execute_query",
          args: cartoSql(
            "-- for each H3 cell: find its census tract (ST_CONTAINS on the cell center), then that tract's ACS row\n" +
            "SELECT COUNT(*) AS cells, COUNTIF(a.geoid IS NOT NULL) AS with_acs, …\n" +
            "FROM cells c LEFT JOIN tracts t ON ST_CONTAINS(t.geom, c.pt)\n" +
            "LEFT JOIN `carto-do-public-data.usa_acs.demographics_dp3economic_usa_censustract_<year>_5year_<year>` a ON a.geoid = t.geoid"
          ),
          summary: "2019 data: " + O.acsMatch.y2019 + "% of residents matched to a tract with income data",
          result:
            "2019 ACS · " + O.acsMatch.y2019 + "% of residents matched\n" +
            "// the 2019 tract boundaries on the connection are the same vintage as the 2019 ACS tables",
        },
        {
          type: "assistant",
          text:
            "Every cell matches, since the 2019 tables use the same tract boundaries as the ones on your connection, " +
            "and I'll join the shops and restaurants from Spatial Features by cell.\n\n" +
            "A tip for next time: search the catalog by what you want to measure, check the license, and test the join before relying on it.\n\n" +
            "So now I can score the sixth hub three ways: by **residents** (as before), by **higher-income residents**, and by **shops and restaurants**.",
        },
      ],
      choices: [
        {
          label: "⚖️ Compare residents, income and shops",
          say: "Run the sixth-hub search three ways (residents, higher-income residents, and shops and restaurants) and show me where each one lands.",
          next: "carto-objective",
        },
        { label: "↩︎ Ask something else", say: "Show me something else.", next: "hub" },
      ],
    },

    "carto-objective": {
      id: "carto-objective",
      title: "CARTO · Optimize for something other than residents",
      db: C.database,
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "I'll run the same search with three different weights: residents (as before), **higher-income residents** (a demographic) and " +
            "**shops and restaurants** (a stand-in for daytime foot traffic).",
        },
        {
          type: "tool",
          server: "carto",
          name: "execute_query",
          args: cartoSql(
            "WITH hubs AS ( … ),   -- the five hubs from before\n" +
            "cells AS (   -- the same " + O.study.cells.toLocaleString("en-US") + " populated cells\n" +
            "  SELECT k.geoid AS h3, k.population,\n" +
            "         sf.retail + sf.food_drink AS poi,                        -- Spatial Features\n" +
            "         k.population * (hh_100k_plus / households) AS hi_income  -- ACS DP03 2019, by census tract\n" +
            "  FROM … kontur … LEFT JOIN … spatialfeatures … LEFT JOIN … acs …\n" +
            "), uncovered AS (SELECT * FROM cells WHERE dist_to_nearest_hub > " + C.sixthHub.gapKm * 1000 + ")\n" +
            "-- for each candidate cell: SUM of each weight over uncovered cells within " + C.sixthHub.gapKm + " km; keep the top cell per goal"
          ),
          summary: "3 goals · best cell for each",
          result:
            "residents · " + O.people.h3 + " · " + O.people.lat.toFixed(4) + ", " + O.people.lon.toFixed(4) + " · same cell as the sixth-hub search\n" +
            "higher-income residents · " + O.income.h3 + " · " + O.income.lat.toFixed(4) + ", " + O.income.lon.toFixed(4) + " · " + O.income.score.toLocaleString("en-US") + "\n" +
            "shops + restaurants · " + O.poi.h3 + " · " + O.poi.lat.toFixed(4) + ", " + O.poi.lon.toFixed(4) + " · " + O.poi.score.toLocaleString("en-US") + "\n" +
            "// study area: " + O.study.cells.toLocaleString("en-US") + " populated cells · " + O.study.residents.toLocaleString("en-US") + " residents · " +
            O.study.poi.toLocaleString("en-US") + " shops and restaurants",
        },
        cartoIsoline(
          O.income.lon.toFixed(4) + "," + O.income.lat.toFixed(4),
          "Higher-income winner · 15-min drive area (GeoJSON)",
          3
        ),
        // TODO(carto): the higher-income winner's drive-time area above is never shown or
        // counted. Either draw it on this map and report residents newly covered (as
        // carto-site does), or drop the call.
        cartoMap(
          "carto-goals.webp",
          "Three goals, three different sixth hubs",
          "Red = populated cells more than " + C.sixthHub.gapKm + " km from every hub · diamonds = best new hub per goal: " +
            "navy = residents, purple = shops + restaurants, orange = higher-income residents",
          // labels sit left of each diamond; the two south-east ones are nudged apart so they don't touch on narrow screens
          [
            { label: O.people.label, x: O.people.x - 1.5, y: O.people.y, flip: true },
            { label: O.poi.label, x: O.poi.x - 1.5, y: O.poi.y - 2.5, flip: true },
            { label: O.income.label, x: O.income.x - 1.5, y: O.income.y + 2.5, flip: true },
          ],
          {
            layer: "H3 res 8 · best cell per goal",
            source: "Drawn by the assistant from this session's CARTO query results · residents: Kontur Population · income: ACS 2015–2019 by census tract · shops: Spatial Features",
          }
        ),
        {
          type: "assistant",
          text:
            "**The goal changes the answer.** For residents it's still just east of Central (" + O.people.lat.toFixed(2) + "°N, " + Math.abs(O.people.lon).toFixed(2) + "°W). " +
            "For higher-income residents it moves to the south-east of the valley, toward Henderson (" + O.income.lat.toFixed(2) + "°N, " + Math.abs(O.income.lon).toFixed(2) + "°W), about 17 km away, " +
            "and shops and restaurants land about 3 km from that.\n\n" +
            "One note: income is the average for each census tract, so it describes the area, not the people your drivers will serve, and I left race and ethnicity out on purpose.",
        },
      ],
      choices: [
        { label: "🤔 So which one should I pick?", say: "So which one should I pick?", next: "carto-objective-pick" },
        { label: "🗺️ Put the three picks on a map I can share", say: "Put the three picks on a map I can share.", next: "carto-map-goals" },
        {
          label: "🧾 What about my actual customers?",
          say: "Those are all public data. What if the hub should serve my actual customers? Can my own trips show where they are?",
          next: "carto-trips",
        },
        { label: "🧐 What should I double-check?", say: "What should I double-check before acting on this?", next: "carto-caveats" },
      ],
    },

    "carto-objective-pick": {
      id: "carto-objective-pick",
      title: "CARTO · Which goal should I pick?",
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "It depends on what the hub is for, but the scores help. Choosing by residents would keep only " + O.cross.peopleWinner.income + "% of the best income score and " +
            O.cross.peopleWinner.poi + "% of the best shops score. The shops-and-restaurants pick holds up best: it keeps " + O.cross.poiWinner.people + "% of the best residents score and " +
            O.cross.poiWinner.income + "% of the best income score, so if you can't decide, it's the strongest all-rounder, on the Henderson side next to the income pick.",
        },
        {
          type: "chart",
          title: "Higher-income residents are the most often far from today's hubs · share more than " + C.sixthHub.gapKm + " km from every hub (%)",
          bars: [
            { label: O.income.label, value: O.income.uncoveredPct },
            { label: O.people.label, value: O.people.uncoveredPct },
            { label: O.poi.label, value: O.poi.uncoveredPct },
          ],
        },
        {
          type: "assistant",
          text:
            "The gap points the same way: " + O.income.uncoveredPct + "% of higher-income residents live more than " + C.sixthHub.gapKm + " km from every hub, against " +
            O.people.uncoveredPct + "% of all residents and " + O.poi.uncoveredPct + "% of shops and restaurants. A hub on the Henderson side closes the biggest gap.",
        },
      ],
      choices: [
        { label: "🗺️ Put the three picks on a map I can share", say: "Put the three picks on a map I can share.", next: "carto-map-goals" },
        {
          label: "🧾 What about my actual customers?",
          say: "Those are all public data. What if the hub should serve my actual customers? Can my own trips show where they are?",
          next: "carto-trips",
        },
        { label: "🧐 What should I double-check?", say: "What should I double-check before acting on this?", next: "carto-caveats" },
        { label: "↩︎ Ask something else", say: "Show me something else.", next: "hub" },
      ],
    },

    "carto-map": {
      id: "carto-map",
      title: "CARTO · Put it on a map I can share",
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "I'll read CARTO's map format first rather than guess field names, check the map against it, then save it in " +
            "Builder. I'll keep it private so you can choose who to share it with.",
        },
      ].concat(
        cartoSaveMap(
          {
            title: "Las Vegas fleet hubs",
            privacy: "private",
            datasets: [
              {
                $ref: "vehicles", type: "query", connectionId: "…", geoColumn: "geom",
                source: "SELECT …, IF(isDriving, 'Driving', 'Parked') AS status FROM UNNEST([ … ])   -- " + C.vehicles + " positions",
              },
              {
                $ref: "hubs", type: "query", connectionId: "…", geoColumn: "h3:h3", spatialIndex: "h3",
                aggregationExp: "SUM(parked) AS parked",
                source: "SELECT h3, parked … -- the five hub cells + the proposed sixth site",
              },
              {
                $ref: "cell_scores", type: "query", connectionId: "…", geoColumn: "h3:h3", spatialIndex: "h3",
                aggregationExp: "SUM(population) AS population, AVG(dist_km_to_nearest_hub) AS dist_km_to_nearest_hub",
                source: "SELECT h3, population, dist_km_to_nearest_hub, score … -- every cell, as in the site search",
              },
            ],
            keplerMapConfig: {
              config: {
                visState: {
                  layers: [
                    {
                      type: "point",
                      config: { dataId: "$ref:vehicles", visConfig: { colorRange: { colorMap: [["Driving", "#0A74D6"], ["Parked", "#E5303A"]] } } },
                      visualChannels: { colorField: { name: "status", type: "string" }, colorScale: "ordinal" },
                    },
                    { type: "h3", config: { dataId: "$ref:hubs", columns: { hex: "h3" } } },
                    {
                      type: "h3",
                      config: { dataId: "$ref:cell_scores", columns: { hex: "h3" } },
                      visualChannels: { colorField: { name: "dist_km_to_nearest_hub", type: "real" } },
                    },
                  ],
                },
              },
            },
          },
          "bundle valid · 3 datasets · SQL dry-run OK",
          '{ "valid": true, "datasets": [ { "name": "vehicles", "rows": ' + C.vehicles + ' }, … ] }'
        ),
        [
          {
            type: "assistant",
            text:
              "I've saved it as a **private map in Builder**: the vehicles (blue driving, red parked), the five hubs plus the " +
              "proposed sixth site, and distance to the nearest hub. If it didn't appear above, open it from the link: " +
              "`https://<your-carto-workspace>/builder/<mapId>`. Share it from there when you're ready.\n\n" +
              "The next step is adding the drive-time areas: I'd save them to a table with `execute_query` and point the map at that table.",
          },
          { type: "endcard", lines: ["Geotab MCP + CARTO MCP", "Plain-English questions in, a shareable map out. The assistant wrote the SQL."] },
        ]
      ),
      choices: [
        { label: "🧐 What should I double-check?", say: "What should I double-check before acting on this?", next: "carto-caveats" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "carto-map-goals": {
      id: "carto-map-goals",
      title: "CARTO · Put the three picks on a map I can share",
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "I'll put the three picks on one map, colored by goal, over your five hubs and every cell's distance to the nearest hub. " +
            "I'll check it against CARTO's map format first, then save it privately in Builder.",
        },
      ].concat(
        cartoSaveMap(
          {
            title: "Las Vegas sixth hub: residents vs higher-income vs shops",
            privacy: "private",
            datasets: [
              {
                $ref: "hubs", type: "query", connectionId: "…", geoColumn: "h3:h3", spatialIndex: "h3",
                aggregationExp: "SUM(parked) AS parked",
                source: "SELECT h3, parked … -- the five hub cells",
              },
              {
                $ref: "picks", type: "query", connectionId: "…", geoColumn: "geom",
                source: "SELECT goal, ST_GEOGPOINT(lon, lat) AS geom FROM UNNEST([ … ])   -- the best cell for residents, higher-income, shops",
              },
              {
                $ref: "cells", type: "query", connectionId: "…", geoColumn: "h3:h3", spatialIndex: "h3",
                aggregationExp: "SUM(population) AS population, SUM(hi_income) AS hi_income, SUM(poi) AS poi, AVG(dist_km_to_nearest_hub) AS dist_km_to_nearest_hub",
                source: "SELECT h3, population, hi_income, poi, dist_km_to_nearest_hub … -- every cell, as in the three-goal search",
              },
            ],
            keplerMapConfig: {
              config: {
                visState: {
                  layers: [
                    {
                      type: "h3",
                      config: { dataId: "$ref:cells", columns: { hex: "h3" } },
                      visualChannels: { colorField: { name: "dist_km_to_nearest_hub", type: "real" } },
                    },
                    { type: "h3", config: { dataId: "$ref:hubs", columns: { hex: "h3" } } },
                    {
                      type: "point",
                      config: { dataId: "$ref:picks", visConfig: { colorRange: { colorMap: [["Residents", "#18294F"], ["Higher-income", "#D9480F"], ["Shops", "#7048E8"]] } } },
                      visualChannels: { colorField: { name: "goal", type: "string" }, colorScale: "ordinal" },
                    },
                  ],
                },
              },
            },
          },
          "bundle valid · 3 datasets · SQL dry-run OK",
          '{ "valid": true, "datasets": [ { "name": "picks", "rows": 3 }, { "name": "cells", "rows": ' + O.study.cells + " }, … ] }"
        ),
        [
          {
            type: "assistant",
            text:
              "I've saved it as a **private map in Builder**: the three picks colored by goal (navy residents, orange higher-income residents, purple shops and restaurants) " +
              "over your hubs, with each cell shaded by its distance to the nearest hub. If it didn't appear above, open it from the link: " +
              "`https://<your-carto-workspace>/builder/<mapId>`. Share it from there when you're ready.",
          },
          { type: "endcard", lines: ["Geotab MCP + CARTO MCP", "Same question, three goals, three answers. The assistant wrote the SQL."] },
        ]
      ),
      choices: [
        { label: "🧐 What should I double-check?", say: "What should I double-check before acting on this?", next: "carto-caveats" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "carto-map-sites": {
      id: "carto-map-sites",
      title: "CARTO · Put the serve and grow picks on a map I can share",
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "I'll put both picks on one map: the hub that serves your customers (Green Valley, Henderson) and the one that grows the market (the south-west), " +
            "with your hubs, your accounts and the white space behind them. I'll check it against CARTO's map format first, then save it privately in Builder.",
        },
      ].concat(
        cartoSaveMap(
          {
            title: "Las Vegas next hub: serve customers vs grow the market",
            privacy: "private",
            datasets: [
              {
                $ref: "hubs", type: "query", connectionId: "…", geoColumn: "h3:h3", spatialIndex: "h3",
                aggregationExp: "SUM(parked) AS parked",
                source: "SELECT h3, parked … -- the five hub cells",
              },
              {
                $ref: "picks", type: "query", connectionId: "…", geoColumn: "geom",
                source: "SELECT pick, ST_GEOGPOINT(lon, lat) AS geom FROM UNNEST([ … ])   -- serve (Green Valley), grow (south-west)",
              },
              {
                $ref: "accounts", type: "query", connectionId: "…", geoColumn: "geom",
                source: "SELECT name, orders, dist_km_to_nearest_hub, geom FROM …   -- the geocoded accounts",
              },
              {
                $ref: "white_space", type: "query", connectionId: "…", geoColumn: "h3:h3", spatialIndex: "h3",
                aggregationExp: "SUM(hi_income) AS hi_income",
                source: "SELECT h3, hi_income FROM … WHERE dist_to_nearest_account > " + P.radiusKm * 1000 + "   -- higher-income residents far from any customer",
              },
            ],
            keplerMapConfig: {
              config: {
                visState: {
                  layers: [
                    {
                      type: "h3",
                      config: { dataId: "$ref:white_space", columns: { hex: "h3" } },
                      visualChannels: { colorField: { name: "hi_income", type: "real" } },
                    },
                    { type: "h3", config: { dataId: "$ref:hubs", columns: { hex: "h3" } } },
                    {
                      type: "point",
                      config: { dataId: "$ref:accounts" },
                      visualChannels: { sizeField: { name: "orders", type: "integer" }, colorField: { name: "dist_km_to_nearest_hub", type: "real" } },
                    },
                    {
                      type: "point",
                      config: { dataId: "$ref:picks", visConfig: { colorRange: { colorMap: [["Serve", "#0F7B6C"], ["Grow", "#D9480F"]] } } },
                      visualChannels: { colorField: { name: "pick", type: "string" }, colorScale: "ordinal" },
                    },
                  ],
                },
              },
            },
          },
          "bundle valid · 4 datasets · SQL dry-run OK",
          '{ "valid": true, "datasets": [ { "name": "picks", "rows": 2 }, { "name": "accounts", "rows": ' + Cu.list.length + " }, … ] }",
          "The accounts layer uses the illustrative customers."
        ),
        [
          {
            type: "assistant",
            text:
              "I've saved it as a **private map in Builder**: the serve pick in green and the grow pick in orange, over your hubs, " +
              "your accounts sized by orders, and the white space shaded by higher-income residents. If it didn't appear above, open it from the link: " +
              "`https://<your-carto-workspace>/builder/<mapId>`. Share it from there when you're ready.",
          },
          { type: "endcard", lines: ["Geotab MCP + CARTO MCP", "From “where is my fleet?” to “where do I grow?” The assistant wrote the SQL."] },
        ]
      ),
      choices: [
        { label: "🧐 What should I double-check?", say: "What should I double-check before acting on this?", next: "carto-caveats" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },

    "carto-caveats": {
      id: "carto-caveats",
      title: "CARTO · What to double-check",
      mode: "carto",
      events: [
        {
          type: "assistant",
          text:
            "A few things, before anyone acts on it:\n" +
            "- **The hubs are inferred** from one evening snapshot, not your depot list.\n" +
            "- **Every pick is an area, not an address.** Neighboring cells score almost the same, and zoning, available yards and rent all still need a look.\n" +
            "- **Most distances are straight lines.** Only a few spots got a drive-time check, so check drive times for your shortlist before deciding.\n" +
            "- **Residents aren't demand.** Residents, income and shops describe the area; your own customers and orders are the better goal when you have them.\n" +
            "- **Income, where used, is a census-tract average.** It describes the neighborhood, not the people your drivers will serve.\n" +
            "- **Hexagons are counted by their center**, so edges are approximate.\n" +
            "- **Drive times assume a car and one time of day.** Traffic changes by hour, so rerun them for your busiest time.",
        },
      ],
      choices: [
        { label: "↩︎ Back to where we were", say: "Thanks. Let's pick up where we left off.", action: "resume" },
        { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
        { label: "↻ Restart", action: "restart" },
      ],
    },
  },
};
