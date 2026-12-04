# Cloudflare Workers Static Assets Deployment

## Deployed layout

- Frontend: Cloudflare Worker static assets, built from `frontend/`.
- API: the existing Express service on Render.
- Database: the existing PostgreSQL/Neon database.

The frontend is live at `https://afriads-platform.eregaefelix8.workers.dev`. Keep the API on a Node host: it starts Express with `app.listen()` and uses PostgreSQL and Redis clients.

## Build and deploy

From `frontend/`, build the static React bundle with its production API URL and deploy the configured Worker:

```bash
REACT_APP_API_URL=https://afriads-backend.onrender.com/api npm run deploy
```

`REACT_APP_API_URL` is embedded into the Create React App bundle at build time. Do not put database credentials, JWT secrets, or payment secrets in this frontend variable or bundle.

The static assets configuration is in `frontend/wrangler.jsonc`. The Worker serves the React single-page application; direct paths such as `/login` should return the app shell.

## Backend CORS

The Render backend must allow the exact frontend origin. `render.yaml` now includes:

```text
https://afriads-platform.eregaefelix8.workers.dev
```

Preserve existing origins when adding a custom frontend domain. The backend uses credentialed CORS, so do not replace the allowlist with `*`. Preview deployments need their own explicitly allowed origin if they call the API.

## Custom domain

Add a custom domain to the Worker from Cloudflare's Workers **Settings**. Prefer a dedicated subdomain if the apex domain already serves another site. Add that exact HTTPS origin to Render's `ALLOWED_ORIGINS` after DNS and HTTPS are active.

## Verify the deployment

1. Open the Worker URL and confirm the homepage renders.
2. Load `/login` directly and confirm the SPA route renders.
3. Check `https://afriads-backend.onrender.com/health` and `/api/test-db` for API and database health.
4. Confirm browser API requests use `https://afriads-backend.onrender.com/api` and succeed through CORS.

The campaign-plan database migration is `backend/migrations/004_add_campaign_plan.sql`. It has been applied to the currently configured Neon database; apply it to any other target database before deploying backend code that writes `campaign_plan`.

## Future Git deployments

The initial deployment was uploaded from the local build and is not connected to Git auto-deploys. Configure Workers Builds for this repository with `frontend/` as the root directory and `REACT_APP_API_URL=https://afriads-backend.onrender.com/api` as a build variable. Redeploy after changing that variable.