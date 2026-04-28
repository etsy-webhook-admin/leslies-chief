# Direct Deploy To Cloudflare Pages

This avoids the Git clone problem and publishes Leslie's CHIEF directly from your local folder.

## Before you deploy

In Cloudflare Pages project `leslies-chief`, add these first under `Settings` -> `Variables and Secrets`:

### Variables

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

### Secrets

- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`

## Easiest deploy option

Double-click:

- [Deploy Leslie's CHIEF Live.bat](C:/Users/lesli/OneDrive/Documents/New%20project/Deploy%20Leslie's%20CHIEF%20Live.bat)

That runs:

- [deploy-cloudflare.ps1](C:/Users/lesli/OneDrive/Documents/New%20project/deploy-cloudflare.ps1)

It will ask you to type `DEPLOY` before it runs the final publish command.

## What the final command is

```powershell
npx wrangler pages deploy . --project-name leslies-chief
```

## What to expect

If Wrangler is not installed yet, `npx` may download it first.

When deploy succeeds, Cloudflare will give you a live URL. Then test:

- `/start.html`
- `/index.html`
- `/admin.html`
- `/api/snapshot`

## If deploy fails

Common causes:

- Cloudflare project name mismatch
- missing environment variables or secrets
- Wrangler login not completed yet
- no permission to publish to the Cloudflare account
