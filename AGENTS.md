# AGENTS.md

## Project overview

This repository is a static, zero-build simulator for the Geotab MCP connector experience. It is plain HTML/CSS/JavaScript with no package manager or build step.

Key files:
- `index.html` — app shell
- `styles.css` — visual styling
- `app.js` — simulator runtime and conversation engine
- `data/sample-data.js` — explicit sample-data store (`window.SAMPLE_DATA`); source of truth for the safety/maintenance/ops/agentic numbers & drivers. Must load before `conversations.js`.
- `data/conversations.js` — source of truth for scripted conversation nodes; grounds charts/results on the sample-data store via `bars()` / `D`
- `data/i18n/es-419.js` — Latin American Spanish overlay (`window.SIM_I18N["es-419"]`): UI strings plus a positional translation of every node's display text. Must translate everything.
- `data/i18n/es-ES.js` — sparse Spain-Spanish layer merged over es-419 (only the fields whose wording differs)
- `scripts/check-graph.js` — graph integrity checker (loads both data files and both translation overlays)
- `docs/CONVERSATION-MAP.md` — human-readable graph map
- `scripts/build-pages.js` — writes `scenarios/*.html` (one static, crawlable page per question, plus an index) and `sitemap.xml` from the graph. Machine-written: never edit those by hand; CI regenerates them on PRs from this repo, or run `node scripts/build-pages.js` locally after changing `data/conversations.js`. `scenarios/pages.css` is hand-maintained.

## Development expectations

- Keep the app dependency-free unless there is a strong reason to add tooling.
- Preserve the static-site/GitHub Pages deployment model: `main` branch, repository root.
- Prefer data-driven scenario changes in `data/conversations.js`; avoid hardcoding scenario content in `app.js`.
- When editing conversation flows, keep node ids, `next`, and `choices[].next` references valid.
- Node ids are public URLs (`scenarios/<id>.html`, `?n=<id>`) that search engines index. Avoid renaming them; when you must, add the old → new id to `MOVED` in `scripts/build-pages.js` so the old page redirects to the new one. A removed node's page becomes a redirect stub automatically; don't delete stubs.
- A new event type needs a case in `renderEvent()` in `scripts/build-pages.js` as well as in `check-graph.js`; the page build fails until it has one.
- Treat the simulator’s demo fleet data as public demo data only; do not add real customer data, private notes, secrets, tokens, or credentials.
- Keep the UI provider-neutral: Claude can be recommended as the clearest starting MCP client when alternatives stay visible, but the simulator itself should use Geotab/simulator language, a distinct palette/icon/type system, and copy that avoids claiming to be or imitating any chatbot brand.
- Skills framing: this repo does **not** ship official/installable skills. `skills/geotab-weekly-review/SKILL.md` is a worked example serving one lesson — *have conversations first, then package the ones you repeat into skills relevant to your own fleet*. Never present it as an artifact to install as-is. Ready-to-follow shared skills (e.g. the MotherDuck warehouse skill) live in the companion `github.com/fhoffa/geotab-vibe-guide`.

### Design principle — enriching incomplete demo data

This is a **demo of what a real fleet manager would experience**, not a literal
mirror of the demo databases. The demo DBs are sometimes thin or unrealistic
(e.g. `demo_fh_vegas4`'s VINs are all the same placeholder; `demo_fh4` has only a
handful of distinct VINs). When that thinness would *break the illusion* of a
real fleet, it is **acceptable — and intended — to enrich the data toward a more
realistic experience** (e.g. presenting 50 distinct VINs for a 50-vehicle fleet
instead of the literal repeated placeholders).

Guardrails so enrichment stays honest:
- Keep **tool names, arguments, and response shapes real** — enrich the *values*,
  not the API surface.
- Don't contradict a *finding the simulator teaches* (e.g. the fleet-wide
  speeding result, the Demo-08 fault outlier). Enrichment fills realism gaps; it
  must not undercut a teaching beat.
- For a capability the demo genuinely can't produce a real result for (no camera
  media, no map tiles), label it **illustrative** the way `media`/`map` events
  already do, rather than passing it off as a live capture.
- Illustrative maps should still feel like fleet software: use a layered basemap
  (blocks/parks/water or lots), dual-stroke roads, sparse real street labels,
  anchored markers, and a scale/control chrome. When static basemap imagery is
  used, keep map data attribution visible. Avoid empty pastel sketches, square
  grids, or floating pins that make the map feel fake.

In short: enrich for realism, disclose when something is illustrative, and never
fabricate the *mechanics* (tools/args) — only the *texture* (plausible values).

**Where enriched values live:** keep them in `data/sample-data.js`
(`window.SAMPLE_DATA`), not hardcoded inline, so a number changes in one place
and every node that quotes it stays consistent. Build a node's chart `bars`
(and, where practical, its tool `result`) from `D` / `bars()` in
`conversations.js`. The `facts` block in the store is real demo data; everything
else is realistic and fictional — **driver names are fictional, no real PII**.

### Translations (es-419 / es-ES)

The English in `data/conversations.js` and `app.js`'s `UI_EN` table is the source;
the overlays in `data/i18n/` replace display text by position (`null` slots keep
the English). Rules:

- Translate prose, choice labels/says, chart titles and bar labels, map/media
  captions, UI strings. **Never** translate tool names, args, results, inline
  code, link targets, or vehicle/driver/rule names.
- Use the tú register in both variants. Follow MyGeotab's Spanish UI terminology
  (reglas, excepciones, frenado brusco, ralentí, zonas, códigos de falla).
- es-ES is sparse: a field present there replaces the whole es-419 field (arrays
  such as `bars`/`stages` must be complete). Spain number format (`4.912`,
  `18,2`) applies in es-ES outside code and links.
- Workflow: edit the English → `check-graph` flags the node as stale in each
  overlay that has it → update es-419 (and the es-ES entry, if any) → run
  `node scripts/check-graph.js --stamp-i18n`. New UI strings need a `UI_EN`
  entry in `app.js` and an es-419 entry. Overlay nodes must keep the
  `  "id": {` line format so stamping can find them.

## Verification

Before finishing changes, run:

```bash
node scripts/check-graph.js
```

The check also fails if `docs/CONVERSATION-MAP.md` has drifted from the graph
(node count or missing ids). The node table there is machine-written — CI
regenerates and commits it on PRs from this repo; locally run
`node scripts/check-graph.js --fix-map` after adding/removing nodes. The map's
Mermaid diagram and prose stay hand-curated.

For UI-affecting changes, also run a local static server and smoke-test the main simulator path:

```bash
python3 -m http.server 8000
```

## Review guidelines

When reviewing pull requests for this repo, focus on P0/P1 issues:

- Broken simulator flow: missing node references, unreachable core scenarios, or JavaScript errors that prevent the app from loading.
- Privacy/data leakage: real PII, customer fleet data, credentials, tokens, internal notes, or non-demo identifiers committed into the repo.
- Static deployment regressions: changes that require a build step, server runtime, or dependencies without updating the deployment model.
- Accessibility/usability regressions in the landing overlay, choice tray, conversation controls, or “Connect your real account” flow.
- Brand-confusion regressions: copy, styling, role names, or empty states that make the simulator look like, sound like, or claim to be a specific AI provider instead of a neutral chatbot simulator.
- Content grounding issues where the simulator claims live/demo data support that is not represented in `data/conversations.js` or docs.

Minor copy edits, stylistic preferences, and low-risk refactors should generally be suggestions, not blocking review findings.
