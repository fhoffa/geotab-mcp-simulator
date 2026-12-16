# Standalone Altitude API walkthrough

Direct entry: `/#altitude` (for GitHub Pages, append `#altitude` to the repository's site URL). This graph is intentionally not linked from the main simulator's dialogs, scenario picker, `scenarios/` pages or `sitemap.xml`. It is unlisted, not private: every asset is public.

This is a separate, **prerecorded** API lesson built on approved historical Geotab Altitude aggregates — **not an MCP connector or a live AI service**. No live API calls, connected accounts or credentials are used. Never enter credentials here.

## Data scope

Every number lives in `SAMPLE_DATA.altitude` (`data/sample-data.js`) and is copied from two reviewed public-candidate fixtures; nodes and translations build their text, charts and cards from that block, so a value changes in one place.

| Fixture | SHA-256 | Used by |
|---|---|---|
| `weekday-replay.public-candidate.json` | `fee8a68a33152e95536e2631cfd498d431f9584cac1131056362d5b71068c204` | rush-hour follow-up |
| `matched-replay.noaa.public-candidate.json` | `9ab1b385f7182b02abac117373e9507bf03bd05ccd49489649d6aad7f02dc38e` | headline rain story |

- **Road:** a 0.35-mile northeastbound (inbound) stretch of I-280 (John F Foran Freeway) near Ocean Avenue, San Francisco. The map pin is a schematic locator at `37.727, -122.447`, not surveyed geometry.
- **Rush-hour follow-up (weekdays):** dated hourly rows, Mon–Fri, Jan. 6–Feb. 16, 2025, excluding Jan. 20 (Martin Luther King Jr. Day) → 29 weekdays × 12 daytime hours (07:00–18:00 starts, winter Pacific) = 348 rows, 29/29 usable rows per hour. Each hour's metrics are averaged with equal weight per dated row.
- **Headline rain story:** the Altitude request is the fixture's display request (`daysOfWeek: []`, 07:00–18:59, p85 only), across all 7 days of the week, 414 daytime hours with ≥ 20 sampled passes, matched to [NOAA NCEI Global Hourly / ISD](https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database) observations at SFO (station 724940-23234, ~8.6 miles south). An hour with ≥ 0.5 mm is paired with the nearest dry same-weekday, same-hour within 14 days, requiring 0.0 mm (not trace) for that hour and the two before it; Jan. 20 is excluded as a dry control → 21 pairs across 6 wet dates and 4 clusters. Station reports at HH:56 UTC are aligned to the Pacific hour end; winter PST alignment is supported by a ±1 hour sensitivity check, DST behavior is unverified.
- **Allowed in the repo/UI:** the public road name and schematic locator, reviewed aggregate counts/means/average hourly p50 and p85, sanitized single-row excerpts (`2025-01-31T08:00:00` weekday example, `2025-01-31T10:00:00` wet example hour), the `<example-segment-id>` placeholder, the 21-pair NOAA aggregates and the Jan. 24/31 example pair.
- **Never in the repo/UI/screenshots:** real segment or encoded zone IDs, `isPurchased`, posted speed limits, `travelSpeedPctOverSpeedLimit`, returned road geometry, account/customer/vehicle/person identifiers, credentials, job IDs, operational URLs, pagination tokens, raw captures, the private matching input or the full NOAA station series. `scripts/check-altitude.js` enforces this allowlist.

## What it teaches

The page opens with an off-the-chat welcome card (an `intro` event) asking **"Does rain slow down a San Francisco freeway?"**, with a prerecorded disclosure and an invitation; the first question waits as the only chip. The answer arrives in three clicks: pin the road → find the rainy hours at SFO and match each to a dry same-weekday, same-hour (one Jan. 24 vs. Jan. 31 example on a timeline) → reveal that **across 21 matched pairs, rainy hours ran 10.94 mph slower and took 8.89 s longer to cross (p85 +12.62 s).** The reader then asks what else slows this stretch—which leads to the weekday rush-hour follow-up (one deceiving Friday morning, then **8–9 a.m. slowest at 39.68 mph while 9–10 a.m. has 39% more sampled passes**)—or jumps straight to limitations.

- Plain English in chat bubbles; API mechanics (`segmentsDirectional`, `aggregationPeriodFrom`, `AA1`, `FM-15`) stay inside expandable tool cards.
- Every visual carries one unit — passes and seconds are never on the same axis.
- Required guardrails stay visible in EN, es-419 and es-ES: sampled passes ≠ total traffic; average hourly p85 ≠ pooled percentile; schematic locator; SFO is an ~8.6 mi station proxy; descriptive, not causal; winter PST / unverified DST; Altitude + NOAA + OpenStreetMap attribution.
- Multi-day averages obey Jensen's inequality: mean crossing time ≥ length ÷ mean speed × 3600 (e.g. 40.81 s vs. 31.75 s at 8 a.m.). Only single dated rows satisfy `d / v × 3600 ≈ t`.
- Rain leads: `altitude → altitude-locate → altitude-weather → altitude-weather-result`. The rush-hour follow-up (`altitude-hours → altitude-contrast → altitude-profile`) is weather-free, and matching same weekday + same hour keeps the commute from passing for a rain effect.

```mermaid
flowchart TD
  A[altitude] --> L[altitude-locate] --> W[altitude-weather] --> R[altitude-weather-result ★]
  R --> H[altitude-hours] --> C[altitude-contrast] --> P[altitude-profile]
  R --> X[altitude-limits]
  C --> X
  P --> X
  X --> N[altitude-next]
```

## API mechanics shown

- Geography job: `POST /api/v2/zones/segments` with `asOfDate`, one coordinate, `isMetric:false`, a 0.15-mile `radius`, `excludeServiceRoads:true` and major `roadTypes`; the result excerpt keeps only the placeholder segment `code`.
- Traffic job: `POST /api/v2/traffic/speed-trend` with `aggregationUnit:"hour"`, `daysOfWeek:[2,3,4,5,6]`, `percentiles:[50,85]` and one directional segment. Dated hourly rows, not a pooled "typical day."
- Poll `GET /api/v2/jobs/{id}` until done, then retrieve the result URL; follow result pagination, including the `Link` header with `rel="next"`. Job IDs shown are placeholders.

## Public mechanic references

- [Start road-segment jobs](https://altitudehelp.geotab.com/api-guide/zones/createroadsegmentsjob)
- [Read road-segment results](https://altitudehelp.geotab.com/api-guide/zones/getroadsegments)
- [Start dated speed-trend jobs](https://altitudehelp.geotab.com/api-guide/traffic/createspeedtrendjob)
- [Read speed-trend results](https://altitudehelp.geotab.com/api-guide/traffic/getspeedtrend)
- [NOAA Integrated Surface Database (Global Hourly)](https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database) — station observations; no NOAA endorsement implied.
- [ISD format documentation](https://www.ncei.noaa.gov/pub/data/noaa/isd-format-document.pdf) — `AA1` precipitation groups, condition and quality codes.
- [NCEI Data Access service documentation](https://www.ncei.noaa.gov/support/access-data-service-api-user-documentation) — the `GET /access/services/data/v1` request shown in the tool card.

## Locator map

`assets/map-sf-altitude.webp` is a static Produced Work drawn for this simulator from public [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) data, available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It is **not** an OSM/CARTO raster-tile download. Streets, park/water polygons and coastline came from a bounded, read-only [Overpass](https://overpass-api.de/) geometry extract (OSM base `2026-11-25T20:42:08Z`); styling, sparse labels and WebP rendering were authored locally. No service is contacted when viewing the map. Visible attribution and a copyright link accompany it in every locale.

The fixed extent is west/east `-122.523/-122.403`, south/north `37.711/37.785`; Web Mercator (EPSG:3857), normalized into a `1024 × 800` image. The single pin is placed from its public locator coordinate using longitude horizontally and `ln(tan(π/4 + latitude·π/360))` vertically. The approximate 2 km scale uses ground width at the extent's center latitude (Earth radius 6,378,137 m).

To reproduce the public source extract, submit this query to Overpass (the date pins the source state). Keep OpenStreetMap attribution and the ODbL notice when reusing its data or the rendered map:

```text
[out:json][timeout:45][date:"2026-11-25T20:42:08Z"];
(
  way[highway~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified)(_link)?$"](37.711,-122.523,37.785,-122.403);
  way[leisure=park](37.711,-122.523,37.785,-122.403);
  way[natural~"^(water|coastline)$"](37.711,-122.523,37.785,-122.403);
);
out geom;
```

## Routing and maintenance

`?n=` takes precedence over the hash, as in the main app. `?n=hub#altitude` is therefore still the main simulator. Use a clean base URL with `#altitude`. All Altitude node IDs have the `altitude` prefix. Subsequent Altitude choices write hash links, remove `n` and retain an explicit `lang`; main simulator query routing is unchanged. Cross-mode Back/Forward or hash navigation reloads into the correct graph; an unknown `#altitude-…` hash restarts the walkthrough.

The main graph, its locales and its map stay separate. English source is `window.ALTITUDE_CONVERSATIONS`; numbers are `SAMPLE_DATA.altitude`; Spanish display overlays are namespaced under each locale's `.altitude`. Number-bearing Spanish strings come from `window.ALTITUDE_ES_TEXT(dec)` in `es-419.js`, which `es-ES.js` reuses with a decimal comma.

Run `node scripts/check-graph.js` to validate **both** graphs, locales and the Altitude data contracts (`scripts/check-altitude.js`). After Altitude edits, run `node scripts/check-graph.js --altitude --fix-map` and `node scripts/check-graph.js --stamp-i18n`. Plain `--fix-map` continues to update only the main map, so the unchanged CI fails if this committed map is stale.

## Nodes (9)

| id | title | database | leads to |
|---|---|---|---|
| `altitude` | A real Altitude walkthrough, not MCP | — | `altitude-locate` |
| `altitude-locate` | Pin one short stretch and one direction | — | `altitude-weather` |
| `altitude-hours` | Why one morning can fool you | — | `altitude-contrast` |
| `altitude-contrast` | Slowest hour ≠ most sampled passes | — | `altitude-profile`, `altitude-limits` |
| `altitude-profile` | The full 12-hour weekday pattern | — | `altitude-limits` |
| `altitude-weather` | Matching rainy hours to dry ones | — | `altitude-weather-result` |
| `altitude-weather-result` | 21 matched pairs: slower when SFO recorded precipitation | — | `altitude-hours`, `altitude-limits` |
| `altitude-limits` | What this does—and does not—prove | — | `altitude-next` |
| `altitude-next` | Try it on another road or direction | — | restart |
