# Leslie's CHIEF Deployment Plan

## Recommended live stack

- Frontend + functions: Cloudflare Pages
- Auth + database: Supabase
- AI runs: OpenAI API

This choice is based on official docs showing:
- Cloudflare Pages supports static sites, Pages Functions, and dashboard-managed variables/secrets
- Supabase provides Auth, database, and row-level access control

Sources:
- [Cloudflare Pages Functions get started](https://developers.cloudflare.com/pages/functions/get-started/)
- [Cloudflare Pages Wrangler configuration](https://developers.cloudflare.com/pages/functions/wrangler-configuration/)
- [Cloudflare Pages bindings and environment variables](https://developers.cloudflare.com/pages/functions/bindings/)
- [Cloudflare Workers secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Supabase tables](https://supabase.com/docs/guides/database/tables)

## What is already scaffolded

- [wrangler.jsonc](C:/Users/lesli/OneDrive/Documents/New%20project/wrangler.jsonc)
- [package.json](C:/Users/lesli/OneDrive/Documents/New%20project/package.json)
- Cloudflare Pages Functions routes in [functions/api](C:/Users/lesli/OneDrive/Documents/New%20project/functions/api)
- Shared backend logic in [netlify/functions](C:/Users/lesli/OneDrive/Documents/New%20project/netlify/functions)
- Shared agent registry in [shared/agent-registry.mjs](C:/Users/lesli/OneDrive/Documents/New%20project/shared/agent-registry.mjs)
- Supabase starter schema in [supabase/schema.sql](C:/Users/lesli/OneDrive/Documents/New%20project/supabase/schema.sql)
- Environment template in [.env.example](C:/Users/lesli/OneDrive/Documents/New%20project/.env.example)

## Exact go-live steps

1. Create a Supabase project.
2. Run the SQL from [supabase/schema.sql](C:/Users/lesli/OneDrive/Documents/New%20project/supabase/schema.sql).
3. Create a Cloudflare Pages project from this folder or Git repo.
4. Add the environment variables from [.env.example](C:/Users/lesli/OneDrive/Documents/New%20project/.env.example) in Cloudflare Pages.
   Use your real values:
   - `SUPABASE_URL=https://cwwirjnkhucezuicgrsn.supabase.co`
   - `SUPABASE_ANON_KEY=<your anon key>`
   - `SUPABASE_SERVICE_ROLE_KEY=<private, do not share in chat>`
   - `OPENAI_API_KEY=<private, do not share in chat>`
5. Publish the site.
6. Test:
   - `/start.html`
   - `/index.html`
   - `/admin.html`
   - `/api/snapshot`
   - `/api/agent-run`
   - `/api/etsy-review`

## What still needs your accounts

- Cloudflare account / Pages project
- Supabase project
- OpenAI API key

## What I can do next

1. Wire the Cloudflare deployment to your real Supabase project
2. Add login protection
3. Replace mock agent snapshots with live agent data
4. Add real scheduled agent runs and approval workflows
