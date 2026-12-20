# Production readiness

## Environment

Use `.env.example` as the checklist. Never commit real credentials.

Required for the production app:

- `DATABASE_URL` and `DATABASE_URL_UNPOOLED`
- `AUTH_SECRET`
- `AUTH_URL` or the production origin
- `NEXT_PUBLIC_SITE_URL`
- `AWS_*` object-storage variables
- `CRON_SECRET`

Email variables are optional until an SMTP provider is selected.

## Database backups

Neon provides project/branch restore and snapshots. Before each migration:

1. Create a Neon snapshot or branch from production.
2. Run migrations with `DATABASE_URL_UNPOOLED`.
3. Verify the migration on the branch.
4. Apply it to production.
5. Keep the pre-migration snapshot until smoke tests pass.

For a local PostgreSQL dump, use Neon's direct URL and an explicit, secure command environment:

```powershell
pg_dump "$env:DATABASE_URL_UNPOOLED" --format=custom --file=kessala-backup.dump
```

Restore with:

```powershell
pg_restore --clean --if-exists --dbname="$env:DATABASE_URL_UNPOOLED" kessala-backup.dump
```

Test restores regularly on a branch or disposable database, never directly on production.

## Monitoring and recovery

- Review the audit log for admin, editorial, publishing and permission changes.
- Configure an external error monitor and uptime monitor before launch.
- Keep Neon restore procedures and SMTP credentials documented in the owner's password vault.
- Verify the cron endpoint and database connectivity after every deployment.

## Deployment

- Deploy through Vercel from the production branch.
- Set all environment variables in Vercel.
- Configure `NEXT_PUBLIC_SITE_URL` as the canonical HTTPS domain.
- Configure the custom domain and HTTPS redirect.
- Add the scheduled cron secret.
- Run a production smoke test for login, search, article detail, newsletter, contact and uploads.
