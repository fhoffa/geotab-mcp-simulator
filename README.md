# Geotab MCP — Experience Simulator

**🔗 [Try it live](https://fhoffa.github.io/geotab-mcp-simulator/)**

<a href="https://youtube.com/watch?v=7uMXqWfxlC0" target="_blank" rel="noopener">
  <img src="https://img.youtube.com/vi/7uMXqWfxlC0/hqdefault.jpg" alt="▶ Watch the demo video — the Geotab MCP connector in action" width="480">
</a>

**🎥 [Watch the demo video](https://youtube.com/watch?v=7uMXqWfxlC0)** — connecting AI assistants to live Geotab fleet data via MCP.

A guided, **zero-setup** chatbot simulator for the **Geotab MCP connector** —
*without* installing anything, connecting a real fleet, or authenticating.

It's a **simulator**: you don't type freely. At each step it offers a few
realistic questions, then plays back a pre-recorded answer — including the **MCP
tool calls firing** on screen. Every number and vehicle name in those answers was
pulled from the **live Geotab MCP demo databases** on 18–19 Jun 2026, so the
experience is grounded in real data.

> **This is a demo, not the real connector.** In real use the Geotab MCP
> connector follows your MyGeotab permissions and can surface personal data
> (driver names, locations). Review your privacy obligations before connecting a
> production fleet.

## MCP in 30 seconds

**MCP — the Model Context Protocol — is an open standard that lets AI
assistants securely call external tools and data sources.** Geotab publishes an
[official MCP server](https://www.geotab.com/geotab-mcp-connector/) for
MyGeotab. That means any MCP-capable assistant — Claude, Microsoft Copilot,
ChatGPT, and others — can read your live fleet data and take real actions
(create zones, rules, alerts) from a plain-English conversation. No dashboards,
no report builder, no export/import loop.

This simulator shows what that feels like *before* you connect anything real.
More on the protocol itself: [modelcontextprotocol.io](https://modelcontextprotocol.io).

## What you can try

Connect the (simulated) connector, then pick from **~24 scenarios across six
themes** (plus a warehouse-building path — full map in
[docs/CONVERSATION-MAP.md](docs/CONVERSATION-MAP.md)):

- **⭐ Start here** — the Monday morning review (a week's fleet brief in one ask),
  your top-3 safety risks with fixes, "where is my fleet leaking money?" (an ROI
  case built live), and a guided **MotherDuck warehouse** build from MCP calls.
- **🛟 Safety** — riskiest drivers, harsh braking by driver, school-zone speeding,
  a "why are speeding alerts up?" diagnosis (a capped raw query vs the **Geotab data agent**),
  and settling a disputed flag with posted road speeds.
- **🔧 Maintenance** — triage the shop's worklist, overdue service, fault codes by
  severity, unplanned downtime, a root-cause dig on one repeat offender, and a
  cross-tool chain: fault → email the garage → book service (Geotab + Gmail + Calendar).
- **🚀 Operations** — fuel economy by vehicle type, idle-time hotspots,
  EV-replacement candidates, "what's actually in my fleet?" (VIN decode), and
  reacting to Valencia's low-emission zone with live web rules.
- **🧠 Automate & share** — package the weekly review as a reusable **skill**,
  knock out 5 fleet chores (write-actions) in one ask, draft coaching notes.
- **🚚 Cross-tool & exec** — "who's closest and free right now?" dispatch, settle
  a late-delivery dispute against a Salesforce case, a board snapshot across
  two fleets, and **Geotab + CARTO**: infer hubs from parked vehicles, profile
  their neighborhoods and 15-minute drive reach, then decide who the next hub
  should serve: the most residents, higher-income areas or shops (and see how the
  right dataset gets found), or your own customers pulled from a CRM, with the
  white space where you could sell more. Each branch ends on a shareable map,
  all from plain-English prompts, with no SQL written by hand.

## Get started with your real fleet

When you're done playing, the real thing takes three steps — the in-app
**"Connect real account"** overlay walks through them with screenshots:

1. **Get a MyGeotab database.** Fastest: register a **free demo database** at
   [my.geotab.com/registration.html](https://my.geotab.com/registration.html) —
   anonymized data, same shape as this simulator, safe to explore. For
   production access, ask your Geotab account rep or fleet admin.
2. **Add the connector to your AI assistant.** The quickest way: find
   **MyGeotab MCP** in your assistant's directory, with more directories on the way.
   - **Claude:** open the
     [MyGeotab MCP listing](https://claude.ai/directory/mygeotab-mcp-prod?open_in_browser=1)
     and click **Connect to Claude**
     ([walkthrough](https://www.linkedin.com/feed/update/urn:li:activity:7498420900682153984/)).
   - **ChatGPT:** [**Plugins**](https://chatgpt.com/plugins) → search "Geotab" → **Install plugin**
     ([walkthrough](https://www.linkedin.com/feed/update/urn:li:activity:7508970838931435520/)).
   - **Any other client** (Microsoft Copilot, etc.): add a custom/remote MCP
     connector pointing at Geotab's official server URL,
     `https://mcp.geotab.com/mygeotab`. In Claude that's **Settings → Connectors →
     Add custom connector**.

   Either way, you sign in with your MyGeotab credentials once. Official walkthrough:
   [Getting started with MyGeotab MCP](https://support.geotab.com/help/mygeotab/access-and-administration/mygeotab-mcp/getting-started-with-mygeotab-mcp).
3. **Know what you're exposing.** The connector inherits your MyGeotab
   permissions, so the assistant can see anything you can — including personal
   data. Review your privacy/DPA obligations before connecting production data,
   and prefer vehicle/asset-level questions over person-level ones.

**The skill lesson.** This project deliberately doesn't ship "official" skills.
The pattern it teaches is: **have the conversations first, then package the ones
you find yourself repeating into skills relevant to *your* fleet.**
[`skills/geotab-weekly-review/SKILL.md`](skills/geotab-weekly-review/SKILL.md)
stays here as a worked example of what that looks like — it encodes real Geotab
data quirks (the all-time trip counter, per-driver HOS, pagination caps that
fake "outliers") and a strict no-PII default. Ready-to-follow shared skills —
like the MotherDuck warehouse skill the simulator's warehouse path follows —
live in the companion [geotab-vibe-guide](https://github.com/fhoffa/geotab-vibe-guide).

## Run it locally

It's plain static files — no build, no dependencies.

```bash
# from the repo root
python3 -m http.server 8000
# then open http://localhost:8000
```

(Opening `index.html` directly via `file://` also works, because the data is
loaded as a plain script — but a tiny server is the cleaner path.)

## Deploy (GitHub Pages)

1. Push to GitHub.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch**, pick `main` / root.
3. It goes live at `https://<user>.github.io/<repo>/`. No CI or build step needed.

## How it works

```
index.html      app shell (header, chat, choice tray, footer)
styles.css      neutral chatbot theme
app.js          the conversation engine (no dependencies)
data/
  sample-data.js     the explicit sample-data store — THE source of truth for
                     the safety/maintenance/ops/agentic numbers (window.SAMPLE_DATA)
  conversations.js   the conversation graph; charts & results ground on the store
  i18n/
    es-419.js        Latin American Spanish overlay (every node + UI string)
    es-ES.js         sparse Spain-Spanish layer on top of es-419
docs/
  CONVERSATION-MAP.md  a Mermaid diagram of the same graph, for reading on GitHub
```

`data/sample-data.js` holds the dataset the newer scenarios are grounded on —
the driver roster, safety scorecard, fault triage, fuel/idle/downtime figures,
etc. — so a number changes in one place and every conversation that quotes it
follows. `conversations.js` builds those nodes' charts (and some tool results)
from `window.SAMPLE_DATA` via a small `bars()` helper. Load order matters:
`sample-data.js` must come before `conversations.js` in `index.html`.

The whole experience is **data-driven**. `data/conversations.js` defines a graph
of *nodes*; `app.js` just walks it — playing each node's `events` (assistant prose,
system lines, tool-call cards, end cards) with typing delays, then offering the
node's `choices`.

## Extending the graph (adding a bifurcation)

All content lives in `data/conversations.js`. To add a new branch:

1. **Add a node** to `nodes`, e.g.:

   ```js
   "ep2-coach": {
     id: "ep2-coach",
     title: "Ep2 · Draft a coaching note",
     db: "demo_vegas",
     events: [
       { type: "tool", server: "geotab", name: "Get",
         args: { database: "demo_vegas", typeName: "Device", search: { id: "b1" } },
         summary: "Demo - 01", result: '{ "name": "Demo - 01" }' },
       { type: "assistant", text: "Here's a short, fact-based coaching note for **Demo - 01**…" },
       { type: "endcard", lines: ["Geotab MCP Connector", "From insight to action."] }
     ],
     choices: [
       { label: "⚡ Try another", say: "Show me something else.", next: "hub" },
       { label: "↻ Restart", action: "restart" }
     ]
   }
   ```

2. **Point a choice at it** from an existing node (e.g. add to `ep2-answer.choices`):

   ```js
   { label: "📝 Draft a coaching note", say: "Draft a coaching note for that driver.", next: "ep2-coach" }
   ```

That's it — reload and the new branch appears. On load, `app.js` logs a
graph-integrity check to the console and flags any choice or `next` that
points at a missing node.

### Node reference (quick)

| field | meaning |
|---|---|
| `id` | unique node id |
| `title` | node label |
| `db` | optional database badge for the node |
| `events[]` | ordered: `assistant` (markdown), `system`, `endcard` (`lines[]`), or `tool` |
| `tool` event | `server`, `name`, `args`, `summary`, `result`, optional `write: true` |
| `choices[]` | `{ label, say?, next?, action? }` — `action` is `"restart"` |
| `next` | auto-advance to a node when there are no `choices` |

## Languages

The simulator runs in **English**, **Latin American Spanish** (`es-419`) and
**Spain Spanish** (`es-ES`). Pick one from the selector in the header or on the
landing screen, or link straight to it with `?lang=es-419` / `?lang=es-ES`
(`?lang=en` for English). Without a choice it follows the browser language, and
the pick is remembered.

Translations are overlays, not copies of the graph: `data/i18n/<lang>.js` swaps
display text (assistant prose, choice labels, chart titles, UI strings) into the
English nodes by position. Tool names, arguments and results stay exactly as the
real connector returns them, as do vehicle, driver and rule names. Wording follows
MyGeotab's own Spanish UI (*reglas*, *excepciones*, *frenado brusco*, *ralentí*,
*zonas*). `es-ES` only holds what differs in Spain (*informe*, *conducción*,
*furgoneta*, *avería*, *coste*, `4.912` / `18,2`) and falls through to `es-419`
for everything else. The demo video and its narration stay in English.

Each overlay node is stamped with a hash of the English it translates, so
`node scripts/check-graph.js` fails when an English node changes and its
translation goes stale. Update the translation, then run
`node scripts/check-graph.js --stamp-i18n`.

## Grounding & data notes

The simulator shows two generic demo databases, `demo_vegas` (Las Vegas, 50
vehicles) and `demo_spain` (Spain, Galicia + Valencia, 50 vehicles). The names are
deliberately not real Geotab databases: users don't need them, and it leaves the
simulator free to show data and insights more realistic than a sparse demo
account can. What stays faithful to the platform is the *calls*. In Dec 2026
every data-agent question in the simulator was re-run live on Geotab's demo
databases: the SQL shown is
what the agent wrote (or follows its tables and patterns), the timings are
measured, and scenarios were reworked where the platform can't do what they
showed. Maintenance now reads the engines' own service counters, because
configured reminders aren't reachable. Braking severity is asked separately,
after a combined question timed out. Rated mpg and fuel price are supplied by
the assistant and labelled as such. The scenario *numbers* are illustrative and
are illustrative and are not kept in sync with any live database. A few real quirks
are baked in faithfully: trip activity is summarized rather than counted (the raw
counter is an all-time total), HOS is treated as a per-driver spot-check, and a
"clean week" with zero faults is presented as a finding, not padded out.

The newer **Safety / Maintenance / Operations / Agentic** scenarios go a step
further. Their structure is anchored to the real demo data (fleet sizes, vehicle
mix, the fleet-wide speeding pattern, the Sprinter fault cluster), but the demo
databases are sparse — no assigned drivers, only speeding exceptions, only
GO-device faults. To show what a **fully-instrumented customer** actually sees,
those scenarios are filled out with **realistic, fictional data grounded in
genuine Geotab capabilities** (Driver ID, Safety Center scorecards, maintenance
reminders, fault-lamp severity, fuel/idle reports) — all kept in
`data/sample-data.js`. **Driver names are fictional**, and write-actions point at
test mailboxes / sandbox records.

No secrets, tokens, or real personal data are included — vehicles use generic
"Demo - NN" names and any driver names are invented. Internal production notes
are intentionally **not** part of this repo.
