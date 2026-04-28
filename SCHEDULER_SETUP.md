# EtsyGPT Daily Scheduler

This project now includes a separate Cloudflare Worker for automatic EtsyGPT runs.

Why it is separate:
- Your dashboard is deployed as a Cloudflare Pages site.
- Cloudflare's official cron trigger support is attached to a Worker with a `scheduled()` handler and `triggers.crons`.

Files:
- `workers/etsy-scheduler.mjs`
- `wrangler.scheduler.jsonc`

Current default schedule:
- `0 15 * * *`
- That means 15:00 UTC every day
- In Pacific Time, that is usually 8:00 AM PST or 7:00 AM PDT depending on daylight saving time

Required secrets on the scheduler worker:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`

Deploy command:
```powershell
cd "C:\Users\lesli\OneDrive\Documents\New project"
npx.cmd wrangler deploy --config wrangler.scheduler.jsonc
```

After deploy:
1. Open Cloudflare dashboard
2. Find worker `leslies-chief-etsy-scheduler`
3. Add the same secrets there
4. Confirm the cron trigger exists under the worker settings

What it does:
- Runs the same Etsy pipeline job as the `Run EtsyGPT` button
- Stores the refreshed listings into `etsy_queue`
- Stores batch summary into `system_snapshots`
- Your live dashboard then reads those updates from Supabase without needing a redeploy
