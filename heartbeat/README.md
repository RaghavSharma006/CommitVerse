# Optional daily heartbeat service

The automatic workflow can send one daily report after successful generation and commit. Static SVGs never contact a server; the public UUID in an opted-in generated SVG is metadata, not a credential. The GitHub Actions workflow sends the UUID and selected theme keys, along with a short-lived, audience-bound GitHub OIDC identity token (no personal access token). The receiver verifies the signature and public profile repository, then uses a server-side HMAC of the repository ID to deduplicate. It stores only that pseudonymous key, a theme bitmask, and last seen time. Neither the raw repository identity nor UUID is stored by the application. Disable request logging/observability; the infrastructure provider may still process standard network information.

The dashboard shows unique opt-in automatic installations seen in the past seven days, including a per-theme count. This measures successful generation, not actual README display or visitors. One installation can report multiple themes. Last-seen records older than 30 days are removed by a cron job. Private repos are excluded. Set COMMITVERSE_REPORT_USAGE to false to stop; remove id-token permission and assets/commitverse/.installation-id if desired, and regenerate the SVGs to remove public metadata.

## Deploy

This source is prepared but not deployed. A Cloudflare Workers account with D1 access is required. Use the Cloudflare dashboard or Wrangler from the heartbeat directory:

1. Create a D1 database called commitverse-usage.
2. Replace REPLACE_WITH_D1_DATABASE_ID in wrangler.toml with the returned ID.
3. Run `npx wrangler d1 execute commitverse-usage --remote --file=schema.sql`.
4. Generate a long random server key, e.g. `openssl rand -hex 32`, and supply it via `npx wrangler secret put REPOSITORY_HASH_KEY`. Do not commit or share the key. Rotating it without migration resets deduplication.
5. Deploy with `npx wrangler deploy`. Use the actual HTTPS Worker URL plus /heartbeat, and check /stats. Add rate limiting appropriate to expected traffic.
6. Set the deployed HTTPS URL in templates/commitverse.yml (COMMITVERSE_HEARTBEAT_URL) and heartbeat-config.json (endpoint). Rebuild with `node scripts/build.mjs`, then commit. The studio will enable the optional checkbox. For a direct template install, set COMMITVERSE_REPORT_USAGE to 'true' and enable the commented id-token permission only after choosing to share.
7. Test two runs from a consenting public profile repo: they must produce one active installation, not two. Switch themes and check counts update. Unauthenticated requests must return 401. Disable reporting and check no further pings occur. Do not enable the studio option before these tests.

Existing installations remain unchanged unless they replace their workflow and explicitly enable reporting. Do not embed secrets or external tracking pixels in SVG files.
