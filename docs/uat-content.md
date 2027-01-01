# Year 3 UAT content

Use the UAT API origin and a standard administrator bearer token. Never send the token to the admin frontend, a redirect or a production origin. The token must be supplied by an authorised session. No unattended credential is included.

Run `python tools/year3_content.py MemoPal-Year3-Science-Maths.zip request.json` with openpyxl and Pillow installed. Keep the generated file outside the repository. Allow a 10 MB request at the UAT proxy. The existing health route is GET /health.

1. POST the JSON to /v1/uat/content/preview. The transaction rolls back on disposal. Science requires its original ten units, ten lessons and fifty published items. Mathematics must be absent or match a previous run. The package must include every picture on retries.
2. Check the returned totals and destination. For original non-confidential practice material set confirmPublicPractice to true in the same request body and POST to /v1/uat/content/publish. Only publish commits. Each package is one transaction. A new course ID in preview is temporary.
3. POST to /v1/uat/content/verify in a fresh request. Require zero added units, 20/47/235 for Science and 9/27/108 for Mathematics, with 185 and 108 verified picture links. Verify checks imported cards and full picture hashes. It does not certify the original 50 pictures or the mobile UI. A conflict requires investigation. Do not replace assets or remove progress.

Use the existing UAT database backup process before release. Rollback covers failures before commit. No destructive undo endpoint is provided. This implementation accepts the two Year 3 series only. The server stores the original small WebP as both thumbnail and full image.
