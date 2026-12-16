#!/usr/bin/env node
"use strict";
// Offline contracts for the standalone Altitude walkthrough. No credentials,
// live queries or private fixtures: the expected numbers below are the reviewed
// public-candidate fixture values (see SAMPLE_DATA.altitude's header).
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");

function load(withLocales) {
  const ctx = vm.createContext({ window: {} });
  ["data/sample-data.js", "data/conversations.js"].forEach(f => vm.runInContext(read(f), ctx));
  if (withLocales) {
    ctx.window.SIM_I18N = {};
    ["es-419", "es-ES"].forEach(lang => vm.runInContext(read("data/i18n/" + lang + ".js"), ctx));
  }
  return ctx.window;
}
const W = load(true);
const main = W.CONVERSATIONS, graph = W.ALTITUDE_CONVERSATIONS, d = W.SAMPLE_DATA.altitude, N = d.noaa;
const ids = Object.keys(graph.nodes);
const node = id => graph.nodes[id];
const events = id => node(id).events;
const allEvents = ids.flatMap(id => node(id).events || []);
const tools = allEvents.filter(e => e.type === "tool");
// vm-context objects have another realm's prototypes; compare plain copies.
const plain = x => JSON.parse(JSON.stringify(x));
const deq = (a, b, msg) => assert.deepStrictEqual(plain(a), plain(b), msg);
const close = (a, b, tol, msg) => assert(Math.abs(a - b) < tol, `${msg}: ${a} vs ${b}`);

// --------------------------------------------------------- (a) fixture parity
assert.strictEqual(d.fictional, undefined, "Real-data walkthrough must not carry the retired fictional flag");
assert.strictEqual(d.lengthMiles, 0.35);
assert.strictEqual(d.road, "I-280");
assert.strictEqual(d.cardinal, "NE");
deq(Array.from(d.daysOfWeek), [2, 3, 4, 5, 6]);
deq(Array.from(d.excludedDates, x => x.date), ["2025-01-20"]);
assert.strictEqual((Date.parse(d.dateTo) - Date.parse(d.dateFrom)) / 86400000 + 1, d.calendarDays);
assert.strictEqual(d.calendarDays, 42);
// Count weekdays in the window minus the holiday: 30 − 1 = 29.
let weekdays = 0;
for (let t = Date.parse(d.dateFrom + "T12:00:00Z"); t <= Date.parse(d.dateTo + "T12:00:00Z"); t += 86400000) {
  const day = new Date(t).getUTCDay(), iso = new Date(t).toISOString().slice(0, 10);
  if (day >= 1 && day <= 5 && !d.excludedDates.some(x => x.date === iso)) weekdays++;
}
assert.strictEqual(weekdays, 29);
assert.strictEqual(d.weekdays, 29);
assert.strictEqual(d.datedRows, d.weekdays * d.daytimeHours);
assert.strictEqual(d.datedRows, 348);
const TABLE_A = [
  ["07:00–08:00", 46.17, 51.20, 25.73, 23.60, 32.33],
  ["08:00–09:00", 48.93, 39.68, 40.81, 39.55, 55.02],
  ["09:00–10:00", 67.83, 56.06, 23.27, 21.66, 28.99],
  ["10:00–11:00", 48.59, 60.30, 20.93, 20.62, 23.42],
  ["11:00–12:00", 45.79, 61.09, 20.65, 20.40, 22.86],
  ["12:00–13:00", 49.83, 60.75, 20.75, 20.50, 23.03],
  ["13:00–14:00", 50.21, 60.50, 20.84, 20.56, 23.12],
  ["14:00–15:00", 51.24, 59.55, 21.19, 21.08, 23.60],
  ["15:00–16:00", 49.86, 58.11, 22.11, 21.20, 25.08],
  ["16:00–17:00", 56.31, 57.29, 22.03, 21.91, 24.56],
  ["17:00–18:00", 30.72, 56.89, 22.17, 21.89, 24.70],
  ["18:00–19:00", 24.10, 55.62, 22.86, 22.35, 25.82],
];
assert.strictEqual(d.hourlyBins.length, 12);
d.hourlyBins.forEach((b, i) => {
  deq([b.hour, b.passes, b.speed, b.crossing, b.p50, b.p85], TABLE_A[i], "Table A row " + i);
  assert.strictEqual(b.rows, d.weekdays, "every daytime bin has 29/29 usable rows");
});
const slowest = d.hourlyBins.reduce((a, b) => b.speed < a.speed ? b : a);
const busiest = d.hourlyBins.reduce((a, b) => b.passes > a.passes ? b : a);
assert.strictEqual(slowest.hour, "08:00–09:00");
assert.strictEqual(d.hourlyBins.reduce((a, b) => b.crossing > a.crossing ? b : a).hour, "08:00–09:00");
assert.strictEqual(busiest.hour, "09:00–10:00");
assert.strictEqual(d.slowestHour, slowest.hour);
assert.strictEqual(d.busiestHour, busiest.hour);
const sortedPasses = d.hourlyBins.map(b => b.passes).sort((a, b) => b - a);
assert.strictEqual(sortedPasses[1], 56.31, "16:00 is the #2 sampled-passes hour");
assert.strictEqual(Math.round((busiest.passes / slowest.passes - 1) * 1000) / 10, 38.6);
close(busiest.speed - slowest.speed, 16.38, 1e-9, "9 a.m. vs 8 a.m. speed gain");
const ex = d.datedResponseExcerpt;
deq(JSON.parse(JSON.stringify(ex)), {
  aggregationPeriodFrom: "2025-01-31T08:00:00", corridorDirection: 1, cardinalDirection: "NE",
  corridorLength: 0.35, observedCount: 60, travelSpeedAvg: 55.66, travelTimeAvg: 22.64, p50: 22.12, p85: 25.54,
});
// NOAA Table B.
assert.strictEqual(N.station, "72494023234");
assert.strictEqual(N.distanceMiles, 8.6);
deq([N.stationHours, N.usableHours, N.usablePct, N.missingHours, N.traceHours, N.wetDaytimeHours], [1008, 955, 94.74, 53, 61, 29]);
deq([N.eligibleTrafficHours, N.minPasses, N.eligibleWetHours, N.pairs, N.wetDates, N.clusters], [414, 20, 26, 21, 6, 4]);
deq(JSON.parse(JSON.stringify([N.dry, N.wet])), [{ speed: 58.25, crossing: 22.13, p85: 26.06 }, { speed: 47.31, crossing: 31.02, p85: 38.68 }]);
close(N.wet.speed - N.dry.speed, N.diff.speed, 1e-9, "NOAA speed diff");
close(N.wet.crossing - N.dry.crossing, N.diff.crossing, 1e-9, "NOAA crossing diff");
close(N.wet.p85 - N.dry.p85, N.diff.p85, 1e-9, "NOAA p85 diff");
close(N.diff.speed / N.dry.speed * 100, N.diff.speedPct, 0.05, "speed %");
close(N.diff.crossing / N.dry.crossing * 100, N.diff.crossingPct, 0.05, "crossing %");
close(N.diff.p85 / N.dry.p85 * 100, N.diff.p85Pct, 0.05, "p85 %");
deq(N.sensitivity.map(x => [x.shift, x.pairs, x.speed]), [[-1, 20, -8.39], [0, 21, -10.94], [1, 20, -7.25]]);
assert.strictEqual(N.sensitivity.find(x => x.shift === 0).speed, N.diff.speed);
// Haversine locator ↔ SFO ≈ 8.65 mi (shown as 8.6).
const hav = (a, b, c, e) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((e - b) * r / 2) ** 2; return 3958.8 * 2 * Math.asin(Math.sqrt(x)); };
close(hav(d.latitude, d.longitude, N.stationLatitude, N.stationLongitude), 8.65, 0.01, "locator → SFO miles");
// Jan. 24 vs Jan. 31 timeline pair.
const X = N.example;
deq([X.wet.date, X.dry.date, X.interval, X.hourEnd], ["2025-01-31", "2025-01-24", "10:00–11:00", "11:00"]);
assert.strictEqual((Date.parse(X.wet.date) - Date.parse(X.dry.date)) / 86400000, 7);
assert.strictEqual(new Date(X.wet.date + "T12:00:00Z").getUTCDay(), 5, "Friday pair");
deq([X.wet.mm, X.wet.passes, X.wet.speed, X.wet.crossing, X.wet.p85], [0.8, 54, 56.89, 22.15, 24.61]);
deq([X.dry.mm, X.dry.passes, X.dry.speed, X.dry.crossing, X.dry.p85], [0, 44, 61.59, 20.46, 23.15]);
deq(Array.from(X.guard, g => [g.interval, g.end, g.mm]), [["08:00–09:00", "09:00", 0], ["09:00–10:00", "10:00", 0], ["10:00–11:00", "11:00", 0]]);
assert.strictEqual(X.guard.length, N.dryGuardHours + 1);

// --------------------------------------------- (b) crossing-time arithmetic
// A single dated row satisfies d / v × 3600 ≈ t. Multi-day averages do not
// (Jensen): mean crossing ≥ d / mean speed × 3600.
const single = (v, t, msg) => close(d.lengthMiles / v * 3600, t, 0.05, msg);
single(ex.travelSpeedAvg, ex.travelTimeAvg, "Jan. 31 08:00 row");
single(X.wet.speed, X.wet.crossing, "Jan. 31 10:00 row");
single(X.dry.speed, X.dry.crossing, "Jan. 24 10:00 row");
const jensen = (v, t, msg) => assert(t >= d.lengthMiles / v * 3600 - 0.05, `${msg}: mean crossing ${t} < d/v`);
d.hourlyBins.forEach(b => jensen(b.speed, b.crossing, "bin " + b.hour));
jensen(N.dry.speed, N.dry.crossing, "NOAA dry");
jensen(N.wet.speed, N.wet.crossing, "NOAA wet");
close(d.lengthMiles / slowest.speed * 3600, 31.75, 0.01, "08:00 d/v");
d.hourlyBins.forEach(b => assert(b.p85 >= b.p50 && b.p85 >= b.crossing - 2, "p85 ordering " + b.hour));

// --------------------------------------------- (c) privacy / scope allowlist
const material = JSON.stringify({ graph, d }) + read("data/i18n/es-419.js").split("Altitude: unlisted")[1] + read("data/i18n/es-ES.js").split("Altitude: sparse")[1];
const placeholders = new Set(material.match(/<example-[a-z-]+>/g));
deq([...placeholders].filter(p => !/^<example-job-[a-z-]+>$/.test(p)), ["<example-segment-id>"], "Only <example-segment-id> may stand in for a segment");
[/isPurchased"?\s*:/, /travelSpeedPctOverSpeedLimit/, /speedLimitAvg/, /Open-?Meteo/i, /modeled rain/i, /lluvia modelada/i,
  /fictional/i, /ficticio/i, /"geometry"\s*:/, /"vehicleCount"/, /(?:git|jira|datahub)\.geotab\.com/, /docs\.google\.com/,
  /\/home\//, /\/workspace\//, /its_\d{10,}/, /glpat-/, /PRIVATE KEY/, /pageToken|nextPageToken/, /1fPJbrYw9iLGdTgHLbB/,
].forEach(re => assert(!re.test(material), "Forbidden in the Altitude walkthrough: " + re));
// Any segmentId/code anywhere must be the placeholder; job ids are placeholders.
(material.match(/"(?:segmentId|code)":\s*"[^"]*"/g) || []).forEach(m => assert(m.endsWith('"<example-segment-id>"'), "Real-looking segment id: " + m));
tools.forEach(e => {
  if (e.args && e.args.id) assert(/^<example-job-[a-z-]+>$/.test(e.args.id), "Job ids must be placeholders");
});
assert(fs.statSync(path.join(root, "assets/map-sf-altitude.webp")).size < 300000);
// NOAA: only a handful of selected observations, never the station series.
const noaaTool = tools.find(e => e.server === "web");
assert(noaaTool.result.length < 4000, "NOAA excerpt must stay small");
const noaaBody = JSON.parse(noaaTool.result.split("\n").filter(l => !l.startsWith("//")).join("\n"));
deq(noaaBody.stationObservation, { hourEnd: "2025-01-31T11:00:00-08:00", precipitationMm: 0.8, trace: false, conditionCode: "9", qualityCode: "5", sourceTimestampUtc: "2025-01-31T18:56:00Z", sourceField: "AA1" });
deq(noaaBody.stationDryChecks.map(c => [c.hourEnd, c.precipitationMm, c.trace, c.sourceTimestampUtc]), [
  ["2025-01-24T09:00:00-08:00", 0, false, "2025-01-24T16:56:00Z"],
  ["2025-01-24T10:00:00-08:00", 0, false, "2025-01-24T17:56:00Z"],
  ["2025-01-24T11:00:00-08:00", 0, false, "2025-01-24T18:56:00Z"]]);

// ------------------------------------------------ graph shape and storyboard
assert.strictEqual(graph.start, "altitude");
deq(ids, ["altitude", "altitude-locate", "altitude-hours", "altitude-contrast", "altitude-profile",
  "altitude-weather", "altitude-weather-result", "altitude-limits", "altitude-next"]);
const nexts = id => (node(id).choices || []).map(c => c.next || c.action);
deq(nexts("altitude"), ["altitude-locate"]);
deq(nexts("altitude-locate"), ["altitude-weather"]);
deq(nexts("altitude-hours"), ["altitude-contrast"]);
deq(nexts("altitude-contrast"), ["altitude-profile", "altitude-limits"]);
deq(nexts("altitude-profile"), ["altitude-limits"]);
deq(nexts("altitude-weather"), ["altitude-weather-result"]);
deq(nexts("altitude-weather-result"), ["altitude-hours", "altitude-limits"]);
deq(nexts("altitude-limits"), ["altitude-next"]);
deq(nexts("altitude-next"), ["restart"]);
// Rain is the headline: the rain payoff is 3 clicks from the welcome card.
let at = "altitude";
for (let i = 0; i < 3; i++) at = node(at).choices[0].next;
assert.strictEqual(at, "altitude-weather-result");
// NOAA appears only where rain is matched; the rush-hour follow-up stays weather-free.
deq(ids.filter(id => events(id).some(e => e.server === "web")), ["altitude-weather"]);
["altitude-hours", "altitude-contrast", "altitude-profile"].forEach(id =>
  assert(!/NOAA|SFO|precipitation/.test(JSON.stringify(events(id))), id + " stays weather-free"));

const intro = events("altitude");
// The start is an off-the-chat welcome card, then the first question as a chip.
assert.strictEqual(intro.length, 1);
assert.strictEqual(intro[0].type, "intro", "Altitude opens with a welcome card, not a chat bubble");
["kicker", "title", "body", "note", "invite"].forEach(k => assert(typeof intro[0][k] === "string" && intro[0][k], "intro." + k));
assert.strictEqual(intro[0].points.length, 3);
assert.strictEqual(intro[0].title, "Does rain slow down a San Francisco freeway?");
["historical aggregate traffic data", "Geotab Altitude API", "Jan. 6–Feb. 16, 2025", "0.35-mile", "I-280", "NOAA", "San Francisco International Airport (SFO)"].forEach(s => assert(intro[0].body.includes(s), s));
["Prerecorded", "no live API calls", "not an MCP connector"].forEach(s => assert(intro[0].note.includes(s), s));
assert(/first question/.test(intro[0].invite));
assert.strictEqual(node("altitude").choices.length, 1, "The welcome invites exactly one first question");
assert(!allEvents.some(e => e.type === "system"), "No system bubble at the start any more");

// Locate: one pin, schematic, OSM attribution, segment lookup lifecycle.
const map = events("altitude-locate").find(e => e.type === "map");
assert.strictEqual(map.mapStyle, "altitude-locator");
assert.strictEqual(map.image, "assets/map-sf-altitude.webp");
assert.strictEqual(map.pins.length, 1);
assert.strictEqual(map.title, "Schematic locator · I-280 northeastbound near Ocean Avenue");
assert(map.summary.includes("not surveyed segment geometry") && map.disclosure.includes("OpenStreetMap") && map.disclosure.includes("ODbL"));
const F = d.locator, merc = lat => Math.asinh(Math.tan(lat * Math.PI / 180)), pin = map.pins[0];
close(pin.x / 100 * (F.east - F.west) + F.west, d.longitude, 1e-9, "pin x");
close(merc(F.north) - pin.y / 100 * (merc(F.north) - merc(F.south)), merc(d.latitude), 1e-9, "pin y");
const geo = tools.find(e => e.name === "POST /api/v2/zones/segments");
deq(plain(geo.args), { asOfDate: "2025-02-16", isMetric: false, radius: 0.15, excludeServiceRoads: true,
  roadTypes: ["motorway", "trunk", "primary", "secondary", "tertiary"], coordinates: [{ latitude: 37.727, longitude: -122.447 }] });
assert.strictEqual(geo.args.asOfDate, "2025-02-16");
assert.strictEqual(geo.args.isMetric, false);
assert.strictEqual(geo.args.coordinates.length, 1);
// Every accepted job has a matching status and result step.
const api = tools.filter(e => e.server === "altitude-api");
assert.strictEqual(api.length, 9);
for (let i = 0; i < api.length; i += 3) {
  assert(api[i].name.startsWith("POST /api/v2/"));
  assert.strictEqual(api[i + 1].name, "GET /api/v2/jobs/{id}");
  assert.strictEqual(api[i + 2].name, api[i].name.replace("POST ", "GET ") + "/{id}");
  assert(api[i + 2].summary.includes("selected fields"));
  assert(/omissions are intentional, not a full response/.test(api[i + 2].result));
}
tools.forEach(e => assert(/^Prerecorded /.test(e.summary), "Tool summaries say prerecorded"));

// Hours: exact request payload, dated row, hour card, teaching hook.
const nodeTools = id => events(id).filter(e => e.type === "tool");
const post = nodeTools("altitude-hours").find(e => e.name === "POST /api/v2/traffic/speed-trend");
deq(JSON.parse(JSON.stringify(post.args)), {
  aggregationUnit: "hour", dateFrom: "2025-01-06", dateTo: "2025-02-16", timeFrom: "00:00:00", timeTo: "23:59:59.999",
  daysOfWeek: [2, 3, 4, 5, 6], isDirectional: true, isMetric: false, percentiles: [50, 85],
  segmentsDirectional: [{ segmentId: "<example-segment-id>", direction: 1 }],
});
const rowResult = nodeTools("altitude-hours").find(e => e.name === "GET /api/v2/traffic/speed-trend/{id}");
assert(rowResult.result.startsWith("// Selected fields from a dated API result row; omissions are intentional, not a full response."));
const row = JSON.parse(rowResult.result.split("\n").slice(1).join("\n"))[0];
assert.strictEqual(row.aggregationPeriodFrom, ex.aggregationPeriodFrom);
deq([row.observedCount, row.travelSpeedAvg, row.travelTimeAvg, row.corridorLength], [60, 55.66, 22.64, 0.35]);
deq(row.travelTimePercentiles, [{ percentile: 50, value: 22.12 }, { percentile: 85, value: 25.54 }]);
const hourText = events("altitude-hours")[0].text;
["Jan. 6 to Feb. 16, 2025", "Jan. 20 (Martin Luther King Jr. Day)", "29 weekdays", "348 daytime hours"].forEach(s => assert(hourText.includes(s), s));
const hourCard = events("altitude-hours").find(e => e.type === "hour-card");
assert.strictEqual(hourCard.title, "Friday, Jan. 31, 2025 · 08:00–09:00 PST");
deq(Array.from(hourCard.fields, f => f.value), [
  "I-280 near Ocean Ave · Northeastbound (NE)", "0.35 miles", "60", "55.66 mph", "22.64 seconds", "22.12 s / 25.54 s"]);
assert(hourCard.note.includes("not the 29-weekday average") && hourCard.note.includes("not total road traffic"));
assert(events("altitude-hours")[5].text.includes("55.66 mph") && events("altitude-hours")[5].text.includes("one Friday morning"));

// Contrast: the payoff, one unit per visual.
const contrast = events("altitude-contrast");
assert(contrast[0].text.startsWith("**No—the slowest hour and the most-sampled hour are not the same.**"));
["39.68 mph", "40.81 s", "55.02 s", "39% more sampled passes", "67.83", "48.93", "56.06 mph", "23.27 s"].forEach(s => assert(contrast[0].text.includes(s), s));
const dot = contrast.find(e => e.type === "dotplot");
assert.strictEqual(dot.unit, "seconds");
assert.strictEqual(dot.max, 60);
deq(Array.from(dot.series, s => s.color), [d.colors.highlight, d.colors.base]);
deq(Array.from(dot.items, i => Array.from(i.values)), [[40.81, 23.27], [55.02, 28.99]]);
assert(dot.note.includes("not a pooled percentile") && dot.note.includes("Geotab Altitude"));
const passChart = contrast.find(e => e.type === "chart");
assert(/\(passes\)$/.test(passChart.title));
deq(Array.from(passChart.bars, b => b.value), [48.93, 67.83]);
assert(passChart.note.includes("not total road traffic or unique vehicles"));
assert(contrast[3].text.includes("55 seconds") && /congest/.test(contrast[3].text));
// Profile: both 12-bar charts.
const charts = events("altitude-profile").filter(e => e.type === "chart");
assert.strictEqual(charts.length, 2);
deq(Array.from(charts[0].bars, b => b.value), TABLE_A.map(r => r[3]));
deq(Array.from(charts[1].bars, b => b.value), TABLE_A.map(r => r[1]));
deq([charts[0].max, charts[1].max], [50, 80]);
deq(charts[0].bars.filter(b => b.color === d.colors.highlight).map(b => b.label), ["08:00–09:00"]);
deq(charts[1].bars.filter(b => b.color === d.colors.highlight).map(b => b.label), ["09:00–10:00"]);
assert(events("altitude-profile")[0].text.includes("20.7–22.9 seconds") && events("altitude-profile")[0].text.includes("~56–61 mph"));
assert(charts[0].note.includes("39.68 mph (08:00) to 61.09 mph (11:00)"));
assert(charts[1].note.includes("never treated as zero") && charts[1].note.includes("29/29"));
allEvents.filter(e => e.type === "chart" || e.type === "dotplot").forEach(e => {
  assert(/\((?:seconds|passes|mph)\)$/.test(e.title), "One explicit unit per visual: " + e.title);
});

// Weather branch.
const weather = events("altitude-weather");
["San Francisco International Airport (SFO)", "8.6 miles south", "every day of the week", "weekdays and weekends", "414 daytime hours", "0.5 mm",
  "same-weekday, same-hour", "0.0 mm (not trace)", "Martin Luther King Jr. Day"].forEach(s => assert(weather[0].text.includes(s), s));
// The rain traffic request is fixture 8B's displayRequest, verbatim; its row is the wet example hour.
const rainPost = nodeTools("altitude-weather").find(e => e.name === "POST /api/v2/traffic/speed-trend");
deq(plain(rainPost.args), {
  aggregationUnit: "hour", dateFrom: "2025-01-06", dateTo: "2025-02-16", timeFrom: "07:00:00", timeTo: "18:59:59.999",
  daysOfWeek: [], isDirectional: true, isMetric: false, percentiles: [85],
  segmentsDirectional: [{ segmentId: "<example-segment-id>", direction: 1 }],
});
const rainRowResult = nodeTools("altitude-weather").find(e => e.name === "GET /api/v2/traffic/speed-trend/{id}");
const rainRow = JSON.parse(rainRowResult.result.split("\n").filter(l => !l.startsWith("//")).join("\n"))[0];
deq(plain(rainRow), { aggregationPeriodFrom: "2025-01-31T10:00:00", corridorDirection: 1, cardinalDirection: "NE", corridorLength: 0.35,
  observedCount: 54, travelSpeedAvg: 56.89, travelTimeAvg: 22.15, travelTimePercentiles: [{ percentile: 85, value: 24.61 }] });
// Weather first (which hours were wet), then the traffic request whose row is that wet hour.
deq(nodeTools("altitude-weather").map(e => e.server), ["web", "altitude-api", "altitude-api", "altitude-api"]);
assert(!/\bYes\b/.test(events("altitude-weather-result")[0].text.split("\n")[0]), "Payoff states the association, not a causal yes");
assert.strictEqual(noaaTool.name, "GET /access/services/data/v1");
assert(noaaTool.result.includes("host www.ncei.noaa.gov"));
deq(JSON.parse(JSON.stringify(noaaTool.args)), { dataset: "global-hourly", stations: "72494023234", startDate: "2025-01-06", endDate: "2025-02-17", format: "json" });
const timeline = weather.find(e => e.type === "timeline");
assert.strictEqual(timeline.title, "Same Friday hour, one week apart (one example pair)");
deq([timeline.wetDate, timeline.dryDate, timeline.wetMm, timeline.hourEnd], ["2025-01-31", "2025-01-24", 0.8, "11:00"]);
assert.strictEqual(timeline.guard, X.guard);
["0.8 mm on Jan. 31", "56.89 mph", "22.15 s", "54 passes", "0.0 mm on Jan. 24", "61.59 mph", "20.46 s", "44 passes"].forEach(s => assert(timeline.summary.includes(s), s));
["one example pair", "not the 21-pair average", "HH:56 UTC", "DST behavior is unverified", "8.6 miles"].forEach(s => assert((timeline.note + timeline.title).includes(s), s));
const result = events("altitude-weather-result");
assert(result[0].text.startsWith("**Hours with rain at SFO ran noticeably slower on this stretch.**"));
["21 matched hour pairs", "6 wet dates", "4 precipitation clusters", "10.94 mph slower", "8.89 seconds longer", "12.62 seconds"].forEach(s => assert(result[0].text.includes(s), s));
const wetDot = result.find(e => e.type === "dotplot");
deq(Array.from(wetDot.items, i => Array.from(i.values)), [[22.13, 31.02], [26.06, 38.68]]);
deq(Array.from(wetDot.series, s => s.color), [d.colors.base, d.colors.highlight]);
const speedChart = result.find(e => e.type === "chart");
deq(Array.from(speedChart.bars, b => b.value), [58.25, 47.31]);
["Descriptive only", "does not prove", "station proxy", "−8.39 / −10.94 / −7.25 mph", "NOAA NCEI Global Hourly / ISD", "No NOAA endorsement implied"].forEach(s => assert(speedChart.note.includes(s), s));

// Limits + next.
const takeaway = events("altitude-limits").find(e => e.type === "hour-card");
assert.strictEqual(takeaway.layout, "single");
deq(Array.from(takeaway.fields, f => f.label), ["What it shows", "What it does not prove", "What to verify next"]);
["40.81 s", "55.02 s", "67.83", "56.06 mph", "10.94 mph slower", "8.89 s longer"].forEach(s => assert(takeaway.fields[0].value.includes(s), s));
["unique vehicles", "causation by rain", "speeding-over-limit"].forEach(s => assert(takeaway.fields[1].value.includes(s), s));
assert(takeaway.fields[2].value.includes("daylight-saving (DST)"));
["Geotab Altitude", "NOAA NCEI", "OpenStreetMap", "never identifies individual drivers"].forEach(s => assert(takeaway.note.includes(s), s));
const setup = events("altitude-next")[0].text;
["southwestbound", "Altitude API setup guide", "protected backend or secret store", "never paste credentials", "does not connect an account"].forEach(s => assert(setup.includes(s), s));
assert(setup.includes("https://altitudehelp.geotab.com/api-guide/getting-started/before-you-begin#Getting-Altitude-Credentials"));

// API jargon stays in tool cards, not the conversation prose.
const prose = allEvents.map(e => e.text || "").join("\n");
assert(!/segmentsDirectional|aggregationPeriodFrom|AA1|FM-15|travelTimeAvg|observedCount/.test(prose), "API jargon belongs in tool cards");
assert(tools.some(e => JSON.stringify(e).includes("segmentsDirectional")));

// ------------------------------- (d) caveats and attribution in every locale
const UI_SRC = read("app.js").match(/var ALTITUDE_UI = (\{[\s\S]*?\n {2}\});/)[1];
const ALTITUDE_UI = Function("return " + UI_SRC)();
assert(!/fictional|Illustrative simulation/i.test(JSON.stringify(ALTITUDE_UI)), "Retire fictional/illustrative UI copy");
assert(/Prerecorded API walkthrough/.test(ALTITUDE_UI["footer.note"]));
["Geotab Altitude", "NOAA NCEI", "OpenStreetMap"].forEach(s => assert(ALTITUDE_UI["footer.note"].includes(s), "EN footer: " + s));
const es = W.SIM_I18N["es-419"].altitude, esES = W.SIM_I18N["es-ES"].altitude;
["Geotab Altitude", "NOAA NCEI", "OpenStreetMap"].forEach(s => assert(es.ui["footer.note"].includes(s), "es-419 footer: " + s));
function localized(lang) {
  // Merge as the app does: es-419 over English, then es-ES over that.
  const layers = lang === "es-ES" ? [es, esES] : [es];
  const out = {};
  ids.forEach(id => {
    const evs = events(id).map(e => Object.assign({}, e));
    layers.forEach(L => ((L.nodes[id] || {}).events || []).forEach((o, i) => { if (o) evs[i] = Object.assign(evs[i], o); }));
    out[id] = evs;
  });
  return out;
}
const CAVEATS = {
  "es-419": ["Pasadas muestreadas ≠ tráfico total", "no es un percentil combinado", "Ubicación esquemática", "~8.6 millas", "no prueba", "no está verificado", "Geotab Altitude", "NOAA NCEI", "OpenStreetMap", "Día de Martin Luther King Jr."],
  "es-ES": ["Pasadas muestreadas ≠ tráfico total", "no es un percentil combinado", "Ubicación esquemática", "~8,6 millas", "no prueba", "no está verificado", "Geotab Altitude", "NOAA NCEI", "OpenStreetMap", "Día de Martin Luther King Jr."],
};
const flat = x => JSON.stringify(x, (k, v) => v);
Object.keys(CAVEATS).forEach(lang => {
  const txt = flat(localized(lang)).replace(/\\n/g, " ");
  CAVEATS[lang].forEach(s => assert(txt.includes(s), `${lang} caveat missing: ${s}`));
});
// Spanish keeps the exact numbers; Spain uses decimal commas outside code/links.
const e419 = localized("es-419"), eES = localized("es-ES");
["39.68 mph", "40.81 s", "55.02 s", "67.83", "56.06 mph"].forEach(s => assert(e419["altitude-contrast"][0].text.includes(s), "es-419 " + s));
["39,68 mph", "40,81 s", "55,02 s", "67,83", "56,06 mph"].forEach(s => assert(eES["altitude-contrast"][0].text.includes(s), "es-ES " + s));
["10,94 mph", "8,89 segundos", "12,62 segundos"].forEach(s => assert(eES["altitude-weather-result"][0].text.includes(s), "es-ES " + s));
["0,8 mm", "0,0 mm", "8,6 millas"].forEach(s => assert(flat(eES["altitude-weather"]).includes(s), "es-ES " + s));
["22,13", "31,02", "26,06", "38,68"].forEach(s => assert(flat(eES["altitude-weather-result"]).includes(s), "es-ES " + s));
// Prose and notes carry no point-decimals in es-ES (dates, coordinates and links aside).
Object.keys(eES).forEach(id => eES[id].forEach(e => ["text", "note", "summary", "ariaLabel"].forEach(k => {
  if (typeof e[k] !== "string" || !/[áéíóúñ]/.test(e[k])) return; // only translated strings
  const bare = e[k].replace(/\]\([^)]*\)/g, "").replace(/\d{2}:\d{2}|\d{4}-\d{2}-\d{2}/g, "");
  assert(!/\d\.\d/.test(bare), `es-ES ${id}.${k} uses a decimal point: ${bare.match(/.{0,20}\d\.\d.{0,10}/)}`);
})));
assert.strictEqual(eES["altitude-hours"][4].fields[1].value, "0,35 millas");
assert.strictEqual(eES["altitude-hours"][4].fields[3].value, "55,66 mph");
assert.strictEqual(e419["altitude-hours"][4].fields[3].value, "55.66 mph");
deq(eES["altitude-limits"][1].fields.map(f => f.label), e419["altitude-limits"][1].fields.map(f => f.label));
assert(eES["altitude-limits"][1].fields[0].value.includes("40,81 s"));
assert(eES.altitude[0].body.includes("0,35 millas") && e419.altitude[0].body.includes("0.35 millas"), "intro body decimals per locale");
assert.strictEqual(e419.altitude[0].points.length, 3);
// Tool names, args, results and the placeholder are never translated.
[es, esES].forEach(L => Object.values(L.nodes).forEach(n => (n.events || []).forEach(o => {
  if (o) ["name", "args", "result"].forEach(k => assert(!(k in o), "Never translate tool " + k));
})));

// ------------------------------------------------- (e) main graph isolation
Object.keys(main.nodes).forEach(id => {
  assert(!/^altitude/.test(id));
  const n = main.nodes[id];
  [n.next, ...(n.choices || []).map(c => c.next)].filter(Boolean).forEach(to => assert(main.nodes[to], "Main dialog exposes another graph"));
});
ids.forEach(id => {
  assert(/^altitude(?:-|$)/.test(id) && !main.nodes[id]);
  const n = node(id);
  assert(!n.db, "Altitude must not display a MyGeotab database badge");
  [n.next, ...(n.choices || []).map(c => c.next)].filter(Boolean).forEach(to => assert(graph.nodes[to], "Altitude exits into the MCP graph"));
});
assert(!/altitude/.test(read("sitemap.xml")), "#altitude stays out of sitemap.xml");
fs.readdirSync(path.join(root, "scenarios")).forEach(f => assert(!/^altitude/.test(f), "#altitude stays out of scenarios/: " + f));
assert(/^altitude\(\?:-\|\$\)/.test((read("index.html").match(/\/\^(altitude\(\?:-\|\$\))\//) || [])[1] || ""), "index.html keeps the .altitude-demo boot snippet");
assert(!/map-canvas-altitude-speed-map/.test(read("styles.css")), "Retired speed-map CSS removed");
assert(/\.altitude-dot \{[^}]*min-width: 40px;[^}]*width: auto;[^}]*padding: 0 6px;/.test(read("styles.css")), "Dot pills fit 5-character decimals");

// Deep links replay earlier steps through renderNodeInstant: it must know every Altitude event type.
const instant = read("app.js").match(/function renderNodeInstant\(id\) \{[\s\S]*?\n  \}\n/)[0];
[...new Set(allEvents.map(e => e.type))].filter(t => t !== "tool").forEach(t =>
  assert(instant.includes('ev.type === "' + t + '"'), "renderNodeInstant drops '" + t + "' cards from deep-link context"));

// Dates must not depend on the visitor's time zone (UTC+14 and UTC−12 shift naive parses by a day).
["Pacific/Kiritimati", "Etc/GMT+12"].forEach(tz => {
  const probe = "const vm=require('vm'),fs=require('fs'),p=require('path');const c=vm.createContext({window:{}});" +
    "['data/sample-data.js','data/conversations.js'].forEach(f=>vm.runInContext(fs.readFileSync(p.join(" + JSON.stringify(root) + ",f),'utf8'),c));" +
    "const n=c.window.ALTITUDE_CONVERSATIONS.nodes;process.stdout.write(JSON.stringify([n.altitude.events[0].body,n['altitude-hours'].events[4].title]));";
  const [intro, title] = JSON.parse(require("child_process").execFileSync(process.execPath, ["-e", probe], { env: Object.assign({}, process.env, { TZ: tz }) }).toString());
  assert(intro.includes("Jan. 6–Feb. 16, 2025"), tz + " shifts the date range: " + intro);
  assert.strictEqual(title, "Friday, Jan. 31, 2025 · 08:00–09:00 PST", tz + " shifts the hour-card date");
});

console.log("[check-altitude] fixture parity, crossing-time math, privacy allowlist, locale caveats and graph isolation passed.");
