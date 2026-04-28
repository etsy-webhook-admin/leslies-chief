# Leslie's CHIEF

`Leslie's CHIEF` is a local dashboard and command center designed to centralize your business automations, AI agent roles, approval workflows, and daily high-ROI actions.

## What this version already does

- Shows a working homepage with the major AI roles you listed.
- Gives EtsyGPT a real review gate where you can approve, reject, and comment before publishing.
- Displays a prioritized automation roadmap so you know what to build first.
- Surfaces daily and weekly automations.
- Lists fast actions you can do in under 1-2 hours to make money or reduce manual work.
- Saves your Etsy review decisions and quick-win checkoffs in the browser.

## Open the dashboard

Fastest option for future use:

- Double-click [Launch Leslie's CHIEF.bat](C:/Users/lesli/OneDrive/Documents/New%20project/Launch%20Leslie's%20CHIEF.bat)

That launcher:

- starts the local dashboard server if it is not already running
- reuses the existing server if it is already running
- opens your browser automatically
- serves the dashboard on your local network so your phone can open it on the same Wi-Fi

Manual fallback if needed:

Use the bundled Python runtime from this workspace:

```powershell
C:\Users\lesli\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe -m http.server 8000
```

Then open:

- [http://localhost:8000](http://localhost:8000)

## Phone access

After launching with the batch file, the launcher now prints a second URL such as:

- `http://192.168.1.25:8000`

Open that address on your phone while your phone and computer are on the same Wi-Fi network.

## Anywhere access

This dashboard is now phone-friendly and LAN-accessible. For true access from anywhere outside your home or office network, the safest next step is one of these:

1. Deploy the static dashboard to Cloudflare Pages or Netlify
2. Put it behind a secure tunnel such as Cloudflare Tunnel
3. Add authentication before exposing sensitive personal modules

I have not exposed it publicly on the internet yet because doing that safely should include authentication and a deliberate hosting choice.

## Deployment-ready files

The project now includes a deployment/autonomy scaffold:

- [wrangler.jsonc](C:/Users/lesli/OneDrive/Documents/New%20project/wrangler.jsonc)
- [package.json](C:/Users/lesli/OneDrive/Documents/New%20project/package.json)
- [functions/api](C:/Users/lesli/OneDrive/Documents/New%20project/functions/api)
- [netlify/functions](C:/Users/lesli/OneDrive/Documents/New%20project/netlify/functions)
- [shared/agent-registry.mjs](C:/Users/lesli/OneDrive/Documents/New%20project/shared/agent-registry.mjs)
- [supabase/schema.sql](C:/Users/lesli/OneDrive/Documents/New%20project/supabase/schema.sql)
- [.env.example](C:/Users/lesli/OneDrive/Documents/New%20project/.env.example)
- [DEPLOYMENT.md](C:/Users/lesli/OneDrive/Documents/New%20project/DEPLOYMENT.md)
- [AGENTS_AUTONOMY.md](C:/Users/lesli/OneDrive/Documents/New%20project/AGENTS_AUTONOMY.md)
- [DIRECT_DEPLOY.md](C:/Users/lesli/OneDrive/Documents/New%20project/DIRECT_DEPLOY.md)
- [deploy-cloudflare.ps1](C:/Users/lesli/OneDrive/Documents/New%20project/deploy-cloudflare.ps1)
- [Deploy Leslie's CHIEF Live.bat](C:/Users/lesli/OneDrive/Documents/New%20project/Deploy%20Leslie's%20CHIEF%20Live.bat)

## Best build order

This is the recommended implementation order for highest ROI and lowest effort:

1. EtsyGPT approval pipeline
2. SlushGPT lead capture and follow-up
3. PennyGPT cash flow scoreboard
4. Mr. YellowGPT vending inventory logic
5. Mr. AtlasGPT sales follow-up assistant

## Exact tools to connect next

- `CHIEF dashboard`: this local app
- `Forms + QR capture`: Tally, Google Forms, or Jotform
- `Database`: Airtable or Google Sheets
- `Automation`: Make.com or Zapier
- `AI generation`: OpenAI API
- `Etsy listing storage`: Airtable base with one record per product
- `Calendar/booking`: TidyCal
- `Alerts`: Gmail + text via Twilio or Zapier email/SMS tools

## Beginner-friendly automation setup

### 1. EtsyGPT daily listing machine

Goal: produce listing opportunities every day and only publish what you approve.

Workflow:

1. Trigger every morning in Make.com.
2. Pull trend prompts from a saved category list:
   - Mom life
   - Kids/family
   - BOSS
   - Humor
   - Digital products
   - POD
   - 420 Friendly
   - Seasonal
   - Christian graphics
3. Send prompt to OpenAI:
   - SCOUT top 10 opportunities
   - JUDGE and rank top 3
   - BUILDER product briefs
   - CLOSER full Etsy listing copy
   - PUBLISHER packaging checklist
4. Save results into Airtable or a JSON file feeding this dashboard.
5. Review inside CHIEF.
6. Approve or reject.
7. After approval, move the approved record to your Etsy upload workflow.

Minimum fields to store:

- `idea_name`
- `rank_score`
- `kill_test_scale`
- `design_direction`
- `visual_preview`
- `asset_checklist`
- `seo_title`
- `description`
- `tags`
- `category`
- `attributes`
- `status`
- `review_comment`

### 2. SlushGPT booking automation

Goal: fill machine dates faster with less back-and-forth.

Workflow:

1. Put a QR code on flyers, HOA posts, and community spots.
2. QR opens a short lead form:
   - Name
   - Event date
   - HOA/neighborhood
   - Guest count
   - Phone
   - Email
3. Form sends to Airtable or Google Sheets.
4. Make.com watches new entries.
5. Automation sends:
   - instant confirmation email
   - text follow-up
   - booking link to TidyCal
6. CHIEF homepage shows:
   - new leads today
   - hot leads needing follow-up
   - booked vs available machines

### 3. Mr. YellowGPT vending optimization

Goal: know what sells, what to remove, and what to restock.

Workflow:

1. Make one simple restock form with:
   - product
   - quantity added
   - quantity remaining
   - date
2. Add one QR sign for product requests.
3. Store entries in Airtable/Google Sheets.
4. Weekly AI prompt summarizes:
   - best sellers
   - dead stock
   - customer request ideas
   - refill priorities
5. CHIEF shows a simple scorecard.

### 4. Mr. AtlasGPT follow-up assistant

Goal: reduce mental load after sales meetings and keep the pipeline moving.

Workflow:

1. After each visit, capture quick notes in a form or voice note.
2. Automation sends notes to OpenAI to produce:
   - account summary
   - equipment need
   - risk/opportunity
   - next-step email draft
   - follow-up due date
3. Save the output in Airtable or Sheets.
4. Show overdue follow-ups in CHIEF.

### 5. PennyGPT finance layer

Goal: see where cash is coming from and where it is leaking.

Workflow:

1. Create one simple table with:
   - date
   - business line
   - income
   - expense
   - notes
2. Update it daily or automate from exports later.
3. Weekly AI summary should answer:
   - which business line made the most money
   - where expenses jumped
   - current short-term cash position
   - next best focus area

## What to improve next in this codebase

- Replace demo data in [data/chief-data.js](C:/Users/lesli/OneDrive/Documents/New%20project/data/chief-data.js) with real Airtable or API-fed data.
- Add a dedicated page for each agent.
- Add authentication if you want sensitive personal modules inside the same dashboard.
- Add a publish-ready Etsy export panel.
- Add charts for leads, cash flow, and vending performance.

## Fast wins to do today

1. Launch the local dashboard and review the Etsy queue.
2. Print or post your slushie booking QR code in HOA channels.
3. Create one vending request QR sign.
4. Start a single cash flow sheet for all income lines.
5. Standardize one Atlas follow-up template.

## Important note

This version is a working dashboard and system blueprint. It does not yet connect to Etsy, TidyCal, Airtable, or OpenAI automatically because those integrations need your actual accounts, API keys, and preferred tools. The dashboard is structured so we can wire those in next.
