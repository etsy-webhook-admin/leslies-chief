# Leslie's CHIEF Agent Autonomy Blueprint

## Goal

Each agent should be able to:

- read shared business data
- generate an updated summary or action queue
- write new tasks, metrics, or review items
- surface the result in the dashboard without manual copy/paste

## Shared backend model

Each autonomous agent writes to the same backend tables:

- `agent_runs`: every AI run and its status
- `agent_tasks`: outstanding actions and follow-ups
- `agent_metrics`: top status signals and business KPIs
- `etsy_queue`: listings awaiting approval or revision
- `system_snapshots`: optional cached dashboard payloads

## Agent-by-agent live inputs

### SlushGPT

- QR lead form submissions
- TidyCal bookings
- open event dates

### Mr. YellowGPT

- inventory counts
- restock dates
- QR product requests

### Mr. AtlasGPT

- account notes
- next-step follow-ups
- quote stage

### PennyGPT

- income records
- expense records
- weekly cash flow snapshot

### EtsyGPT

- trend prompt output
- listing drafts
- approval decisions

## Runtime pattern

1. Scheduled function runs
2. Function pulls latest data for the target agent
3. Function calls OpenAI with agent-specific instructions
4. Output is written to Supabase
5. Dashboard fetches the updated snapshot from `/api/snapshot`

## What is scaffolded already

- hourly heartbeat function: [netlify/functions/agent-heartbeat.mjs](C:/Users/lesli/OneDrive/Documents/New%20project/netlify/functions/agent-heartbeat.mjs)
- run endpoint: [netlify/functions/agent-run.mjs](C:/Users/lesli/OneDrive/Documents/New%20project/netlify/functions/agent-run.mjs)
- Etsy review endpoint: [netlify/functions/etsy-review.mjs](C:/Users/lesli/OneDrive/Documents/New%20project/netlify/functions/etsy-review.mjs)
- snapshot endpoint: [netlify/functions/chief-snapshot.mjs](C:/Users/lesli/OneDrive/Documents/New%20project/netlify/functions/chief-snapshot.mjs)

## Best next implementation order

1. EtsyGPT real backend
2. SlushGPT lead automation
3. PennyGPT cash dashboard
4. Mr. YellowGPT stock intelligence
5. Mr. AtlasGPT follow-up engine
