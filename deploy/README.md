# Deploying the API (Railway)

Railway project **a2b** (environment `production`). Railway has deprecated
`railway.json` config files, so these settings live on the services
themselves; this file records them.

| Service | Source | Settings |
| --- | --- | --- |
| `api` | GitHub `Sithabo/a2b`, root `Dockerfile` | Pre-deploy `node ace migration:run --force` · health check `GET /` (60 s) · restart on failure (5) · volume at `/app/apps/api/storage` · public domain on port 3333 |
| `escrow-cron` | same repo and image | Start `node ace escrow:expire` · cron `*/5 * * * *` · never restart |
| `Postgres` | Railway template | — |

Both app services redeploy only when `apps/api/**`, `packages/core/**`,
`Dockerfile` or `package-lock.json` change.

## Variables

`api` holds the real values; `escrow-cron` references them (`${{api.APP_KEY}}` …),
so a secret is only ever set in one place.

- Database: `DB_HOST`/`DB_PORT`/`DB_USER`/`DB_PASSWORD`/`DB_DATABASE` reference
  `${{Postgres.PG…}}`
- `NODE_ENV=production`, `TRUSTED_PROXY_HOPS=1` (Railway's edge proxy),
  `RAILWAY_RUN_UID=0` (lets the container write to the volume)
- `APP_KEY`, `PAYMENT_WEBHOOK_SECRET`: random, generated at setup
- Sign-in: `OTP_DRIVER`, `SMS_DRIVER`, `TWILIO_*`, `OTP_REVIEW_NUMBERS`,
  `OTP_TESTER_PHONES` (see `apps/api/.env.example`)
- `PAYMENT_DRIVER=mock` for the TestFlight beta

## Common tasks

```bash
railway logs --service api                       # live API logs
railway variable set KEY=value --service api     # change a setting (redeploys)
railway ssh --service api                        # shell in the running container
```
