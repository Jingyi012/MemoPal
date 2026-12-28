# MemoPal deployment

MemoPal keeps uploaded media on the filesystem and stores the media metadata
and relative path in PostgreSQL. The deployment compose file uses host-folder
bind mounts so database data, public uploads, and private education attachments
survive container replacement. Private attachments are stored outside the API's
static-file root and must not be exposed by a CDN or web-server alias.

## GitHub Actions

1. Push to `uat`. [Deploy MemoPal](../.github/workflows/deploy.yml) verifies the API against PostgreSQL and checks Admin. It deploys the API first and checks its health and assets before publishing Admin from the same commit. You can rerun the workflow on `uat` with the confirmation field empty.
2. Test UAT and open a pull request from `uat` to `main`. The production candidate checks also allow an emergency `hotfix/*` branch in this repository. Pull requests never deploy.
3. After merging, run **Deploy MemoPal** from `main` and enter `DEPLOY-PROD`. A push to `main` alone does not release. Mobile binaries have [separate workflows](../apps/mobile/README.md#releases).

The first UAT push runs automatically. New manual workflows may only appear in the Actions menu once their workflow files are present on the default branch.

Use separate GitHub environments `uat` and `prod`. Restrict them to the corresponding deployment branches and configure their host, SSH credentials, deployment directory and Admin build variables independently. Keep the server .env files and persistent folders separate. Protect `main` with required pull requests and the production candidate check.

## Persistent folders

Copy `.env.example` to `.env` on the server and set the three absolute host
paths for that environment:

```text
POSTGRES_DATA_PATH=/opt/memopal/postgresql/data
host:      /opt/memopal/postgresql/data
container: /var/lib/postgresql/data

MEMOPAL_UPLOADS_PATH=/srv/memopal/uploads
host:      /srv/memopal/uploads
container: /data/uploads

MEMOPAL_PRIVATE_UPLOADS_PATH=/srv/memopal/private-uploads
host:      /srv/memopal/private-uploads
container: /data/private-uploads
```

The Docker service account must be able to read and write all three folders.
Back up the PostgreSQL folder and both upload folders together. Changing a path
does not migrate existing data; copy the existing folder (or use `pg_dump` and
`pg_restore` for PostgreSQL) before switching paths.

## Server setup

1. Install Docker Engine, the Docker Compose plugin, and `curl` (the API deploy workflow uses it for post-deploy readiness checks).
2. Copy `deploy/.env.example` to `${DEPLOY_PATH}/.env` and set the private
   values, including `IMAGE_OWNER`, database credentials, absolute storage
   paths, JWT settings, and public URLs.
3. Create the configured folders and grant the Docker service account access.
4. Ensure the VPS can pull the GHCR images (authenticate to GHCR first when
   the packages are private).

Pushes to `uat` deploy the affected services after verification. Pull requests
to `main` must come from `uat` or a same-repository `hotfix/*` branch.
Production deployment requires a manual run on `main` with target `prod` and
confirmation `DEPLOY-PROD`. The API workflow uploads the Compose manifest.
Both workflows use the image tagged with the triggering commit and check
the running container. Keep the server's private `.env` outside Git.

The API deploy workflow enables `AdminBootstrap__SeedStarterContent` and
`EducationStarterCatalog__Enabled` for UAT deployments so missing starter
courses, Palace templates, and their packaged assets are seeded by the
idempotent startup seeders. Production deployments continue to use the values
in the server's `.env` file.

Web Stripe routes are enabled when valid Stripe credentials are configured for
the environment. UAT needs test-mode `Stripe__SecretKey=sk_test_…`,
`Stripe__WebhookSecret=whsec_…`, and its exact public `Stripe__Origin` in the
server's private `.env`. Production can use the same settings with a live
`sk_live_…` key and its live webhook signing secret. No separate
`Stripe__Enabled` setting is needed. The deploy workflow runs UAT as
`ASPNETCORE_ENVIRONMENT=UAT`. The Admin Monetization page controls new web
purchases; turning it off keeps existing order checks, billing portal access,
refunds, and Stripe webhook processing active. The AI credit pack and Premium
plan web prices are entered in Admin in RM and stored in sen; existing database settings
are not overwritten by updated seed defaults.

## GitHub Actions setup

Create a GitHub Environment named `uat` (and `prod` if needed) with:

- `DEPLOY_PATH`: absolute deployment directory on the VPS, for example
  `/opt/memopal` (an environment variable is recommended; a secret with the
  same name is also accepted).
- `IMAGE_OWNER` (optional): GHCR user or organization; defaults to the
  repository owner. It can be stored as either an environment variable or a
  secret.
- `MEMOPAL_MOBILE_API_BASE_URL` and `MEMOPAL_MOBILE_MEDIA_BASE_URL` for the
  admin workflow (environment variables are recommended; environment secrets
  are also supported). The legacy names `VITE_API_BASE_URL` and
  `VITE_MEDIA_BASE_URL` are accepted as fallbacks.

Configure environment secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, and the
optional `VPS_PORT` (defaults to `22`). The deployment user must be allowed to
run Docker Compose.

## Database migrations

`Database__ApplyMigrationsOnStartup=true` is enabled in the example so a new
deployment can bring the schema up to the latest migration automatically. The
API checks for pending migrations, applies them before serving traffic, and
checks again afterward. The deploy workflow rejects a false value and only
passes its health checks once the API has started with the migrated schema.

## Starter courses in production

The API embeds one JSON file per course from
`apps/api/src/MemoPal.Api/Security/StarterCourses`. Keep unit, lesson and word
IDs stable. Validate the release against an isolated PostgreSQL instance
before rollout. The integration suite uses `MEMOPAL_CREDIT_TEST_CONNECTION`
to create disposable databases. Never set it to a production connection.

With `EducationStarterCatalog__Enabled=true`, startup seeds missing courses
under a transaction-scoped PostgreSQL advisory lock. A clean database receives
9 courses, each with 10 titled lessons and one published word assessment per
lesson, for 371 cards in total. Enable `AdminBootstrap__SeedStarterContent`
for the matching Palace templates. Leave demo gamification data disabled.

The first-release outline is identified by `originalUnitCount`, stable IDs,
card text, lesson revisions and publication state. An intact outline receives
only the extra units. An edited, withdrawn, deleted or partial outline stays
in place for administrator review. Existing sessions keep their assessment IDs.
Additional lessons can reduce the percentage shown for an expanded course.
Back up the database before rollout. Disable the catalog flag to stop future
runs. Rolling back the API image alone does not remove published lessons.

## Legacy Journey cutover

The current API source has removed the legacy Journey catalog, progress,
checkpoint, Admin publishing, and account learning-settings HTTP routes. There
is no configuration switch for these routes. The `RetiredJourneyRoutesTests`
integration test verifies that the old route paths return 404 from the current
source.

Before deploying this source to an existing environment, verify active mobile
and Admin clients, persisted checkpoint/recovery needs, distinct published
content, and Palace scene/media references. The old API may still be running in
an environment until the new build is deployed. A route response from an older
build is not evidence of the current source behavior. The new starter seeder
publishes standard Education courses and enables private guest saves through
the existing Palace APIs.

For an existing deployment, use the read-only inventory from the deployment
directory with the audit SQL file available locally.

```sh
docker compose exec -T db sh -c 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < journey-cutover-audit.sql
```

The output is aggregate counts for publications, activity and media types,
account settings, checkpoint rows, attempts, rooms and saved references.
Nonempty checkpoint counts include old checkpoint rows that the legacy API may
already suppress after a completed attempt.

The comparison uses `journey-vocabulary.audit.json`, an offline reference for the
five legacy language courses and their eleven lessons. It is only for this audit.
It is separate from the current Admin course seed and never imported at startup.

Run the content comparison against the legacy API before deploying the route
removal, or compare a captured JSON response. The current source is expected to
return 404 for the old route. The tool also accepts a local catalog or
publication JSON file.

```sh
curl --fail --silent --show-error "$API_BASE/v1/journey/catalog" | node deploy/compare-journey-publication.mjs -
```

Exit code `0` means the publication matches the checked-in starter edition or
the API explicitly returned no publication. Code `2` reports deployment changes
with catalog IDs and field names. Code `1` means the input could not be compared.
The legacy snapshot audit is independent of the current mobile release. The
retired route returning 404 does not establish that no publication existed.

Confirm active clients and Admin usage from deployment records. Resolve any
distinct published content and recovery dependencies before deploying the
source retirement. Verify deployed Education lessons, existing Palace scenes
and saved memory media through the deployed APIs. The SQL and content reports
cover persisted references and local release files. Traffic, active recovery,
and the availability of deployed replacements require those separate checks.

This source cleanup does not delete the `journey.publication` setting, private
checkpoint rows or files under `Assets/Journey/Media`;
Palace rooms can still reference those media URLs, which the API continues to
serve. Shared Practice Attempts remain available. Any future data retirement
requires a separate reviewed backup and migration plan.

## Ports

The example binds PostgreSQL to `DB_BIND_HOST:DB_HOST_PORT`, the API to
`API_BIND_HOST:API_HOST_PORT`, and the admin site to
`ADMIN_BIND_HOST:ADMIN_HOST_PORT`. Restrict PostgreSQL with a firewall or use
`DB_BIND_HOST=127.0.0.1` with an SSH tunnel when external database access is
not required.
