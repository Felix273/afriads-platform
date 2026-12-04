# Cloudflare Pages Deployment

## Recommended layout

- Frontend: Cloudflare Pages, built from `frontend/`.
- API: the existing Express service on Render, defined in `render.yaml`.
- Database: the existing PostgreSQL/Neon database.

Keep the API on a Node host for this deployment. The backend starts an Express server with `app.listen()` and uses PostgreSQL and Redis clients; moving it to Workers would require a runtime and dependency migration.

## Create the Pages project

In Cloudflare, open **Workers & Pages**, create a Pages application, and connect this Git repository. Use:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | `frontend` |
| Build command | `npm run build` |
| Build output directory | `build` |

The frontend is a Create React App single-page application. Pages serves `index.html` for unmatched paths when there is no top-level `404.html`, so routes such as `/login` can load directly.

## Configure the API URL

In the Pages project, add this build variable for Production and Preview deployments:

```text
REACT_APP_API_URL=https://<your-render-service>.onrender.com/api
```

Replace the hostname with the actual Render service URL. Create React App embeds this value during the build, so redeploy after changing it. Do not put database credentials, JWT secrets, or payment secrets in Pages; those belong only in the backend environment.

## Configure backend CORS

The backend accepts origins from the comma-separated `ALLOWED_ORIGINS` environment variable. Add the exact Pages production origin, for example:

```text
https://<your-project>.pages.dev
```

If using a custom frontend domain, add that exact origin too, such as `https://ads.example.com`. Preserve the existing origins in `render.yaml` or the Render service settings; do not replace them with `*` because the API enables credentialed CORS. Redeploy the backend after changing the value.

For Preview deployments, allow only the stable preview origin(s) that need API access. Avoid broadly permitting arbitrary preview origins.

## Custom domain

Add the chosen frontend domain under the Pages project's **Custom domains** settings. Prefer a dedicated subdomain if the apex domain already serves another site. After Cloudflare verifies DNS and provisions HTTPS, add that exact HTTPS origin to the backend's `ALLOWED_ORIGINS`.

## Deployment checks

After deploying both sides:

1. Open the Pages URL and confirm the homepage renders.
2. Load `/login` directly and confirm the SPA route renders.
3. Check `https://<your-render-service>.onrender.com/health` for the API health response.
4. Check `https://<your-render-service>.onrender.com/api/test-db` for database connectivity.
5. In browser developer tools, confirm frontend API requests use the Render URL and that the browser accepts the API's CORS response.

The campaign-plan database migration is `backend/migrations/004_add_campaign_plan.sql`. Apply it to each target database before deploying backend code that writes `campaign_plan`.

## Git deployment note

Cloudflare's Git integration builds commits pushed to the connected repository; uncommitted local changes are not included. Review and push the intended changes before relying on the production deployment.