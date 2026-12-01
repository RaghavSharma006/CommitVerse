# CommitVerse

[**Open the live animation studio →**](https://raghavsharma006.github.io/CommitVerse/)

**Make your commits come alive.** CommitVerse turns the actual GitHub contribution calendar into seven polished, self-contained SVG animation worlds. No scripts, external images or remote fonts are included in the exported SVG. The animations are game-inspired, not interactive games.

## V4 — Robot Logistics & Ore Expedition

- Snake: calmer cell-by-cell movement, an entry and exit portal, a cleared-board hold, then a synchronized reset.
- Muncher: connected randomized blue-wall maze, contribution pellets, larger power pellets and trailing ghosts that respect the walls.
- Strip Mine: a compact pixel miner digs a tunnel, plants a game TNT block, retreats, waits through a blast, returns to the chamber and collects every exposed ore. Each ore keeps its contribution date, level and count. The collection bar tracks real contribution counts.
- Knight: contribution days grouped into three-week combat encounters. The knight stops, winds up, swings, impacts and recovers.
- Robot Logistics: eleven tiny robots operate concurrently across the calendar. Each retrieves actual date-linked contribution crates, carries them to its own elevator, and transfers the payload to a platform that descends to a depot. The delivery bar tracks actual contribution counts.

Garden and Singularity remain. City, Express, Matrix and Blocks have been retired. Your personal rocket-versus-asteroids design is intentionally excluded.

Use **Shuffle motion** for reproducible new layouts, **Full screen** for recording, or the speed slider to set the tempo. Snake, Muncher, Knight Strip Mine and Robot Logistics calculate their loop length from the actual route and calendar density.

## Open the studio

Open `index.html` in a browser, or serve it from any static host. No build, server, sign-in, or npm dependencies are required. The studio starts with clearly labeled sample data. Enter a public GitHub username and select **Load** to request actual contribution data. You can also import a contribution JSON file and work offline.

Choose a theme, canvas, speed, and border. Preview the result, download the selected SVG, export all seven SVGs as a ZIP, or copy a personalized single-file GitHub Actions workflow and its README Markdown. The workflow fetches the pinned generator automatically.

## Seven worlds

| Theme | Animation | Preview |
| --- | --- | --- |
| Classic Snake | Slow winding route and clean portal exit | [Open](https://raghavsharma006.github.io/CommitVerse/?theme=snake) |
| Commit Muncher | Blue-wall maze, pellets, power pellets and ghosts | [Open](https://raghavsharma006.github.io/CommitVerse/?theme=muncher) |
| Commit Knight | Staged combat encounters linked to contribution groups | [Open](https://raghavsharma006.github.io/CommitVerse/?theme=knight) |
| Strip Mine | Dig, plant TNT, retreat, reveal ore and return to collect | [Open](https://raghavsharma006.github.io/CommitVerse/?theme=miner) |
| Robot Logistics | Eleven robots and elevators deliver date-linked crates | [Open](https://raghavsharma006.github.io/CommitVerse/?theme=factory) |
| Commit Garden | Scattered blooms and fireflies | [Open](https://raghavsharma006.github.io/CommitVerse/?theme=garden) |
| Commit Singularity | Contribution particles spiral toward a black hole | [Open](https://raghavsharma006.github.io/CommitVerse/?theme=singularity) |

## Install on GitHub (automatic daily updates)

1. Create a public profile repository named exactly after your GitHub username, with a `README.md`.
2. Open the [studio](https://banners.ravero.org), choose a theme, and find **Automatic daily updates**. Click **Copy workflow YAML**.
3. In your profile repository, open **Actions → New workflow → set up a workflow yourself**. Name the file `commitverse.yml` under `.github/workflows/`, replace the default editor contents with the copied YAML, and commit to your default branch. No source folders or ZIP are required.
4. In **Actions**, select **Update CommitVerse animations → Run workflow** and start a new run. If needed, enable workflows and ensure the workflow can write to the repository under Settings → Actions → General and branch protection rules.
5. After the first successful run, paste the studio's **Copy README Markdown** into your profile README. For example:

```md
![Classic Snake](./assets/commitverse/snake.svg)
```

The workflow automatically uses the repository owner's username and fetches the generator from a pinned public CommitVerse revision. It requests a daily run at 02:23 UTC; GitHub may delay runs or disable schedules in inactive repositories. No sample data is substituted if live retrieval fails.

**Upgrading an old ZIP installation:** Replace the entire existing `.github/workflows/commitverse.yml` with the new YAML. Commit and manually start a new run; nested or missing generator folders no longer cause MODULE_NOT_FOUND.

**Static alternative:** Download the SVG and upload it beside README.md, then embed it with `![Classic Snake](./snake.svg)`. The SVG animates but the contribution calendar is a snapshot and does not automatically refresh.

## CLI

Node.js 22 or later; no runtime dependencies.

```sh
npm test
npm run demo
npm run build
node scripts/generate.mjs --username octocat --theme all --mode dark --speed 1 --out assets/commitverse
node scripts/generate.mjs --theme garden --data contributions.json --out assets/commitverse
```

`--theme` accepts `all` or one or more comma-separated theme keys from the table. `--mode` accepts `dark` or `light`; `--speed` accepts 0.5–2; `--no-frame` hides the border. `--sample` creates clearly labeled demo data. For the source data JSON, use an array like `[{"date":"2026-11-30","count":5,"level":2}]` (level 0–4), or a `contributions` array or GitHub GraphQL calendar object. The renderer displays a 53-week calendar ending on the latest supplied date.

## Data, privacy and limitations

The browser sends only the username to the third-party public service `github-contributions-api.jogruber.de`; no token is requested. It can fail or be rate limited. Offline sample and JSON import still work. The CLI first attempts GitHub's GraphQL API when `CONTRIBUTION_TOKEN` or `GITHUB_TOKEN` is available, then falls back to the same public service. Never paste a token into the studio, put it in source code, or commit it. The workflow uses repository secrets. Private contribution visibility depends on GitHub permissions and settings; generated public SVGs should never disclose information you want to keep private.

The original studio was checked in Chromium using sample data and mocked API responses; V4 passes automated renderer, route, timing, maze-wall, ore collection and robot delivery checks, plus XML validation and studio export smoke tests. Sampled frames were visually inspected using SVG rasterization. Full browser playback on the hosted site and the live contribution API still need verification. The live endpoint and GitHub-hosted workflow execution require verification after publishing. SVG animation rendering can vary by browser and GitHub's image proxy. Test the embed on the real profile before announcing it.

## Project layout

- `index.html` — ready-to-host self-contained studio
- `src/engine.mjs` — animation engine
- `src/studio.html` — studio source template
- `scripts/build.mjs` — embeds the engine and setup files into the HTML
- `scripts/generate.mjs` — command-line and CI generator
- `scripts/engine.test.mjs` — automated unit tests
- `templates/commitverse.yml` — single-file daily generation workflow copied or downloaded from the studio
- `npm run demo` — generate seven animated sample SVGs into `examples/`

No public license has been selected yet. Choose a license before releasing the source as an open-source project.

## Public installation statistics

Open [Usage statistics](https://banners.ravero.org/usage.html) to see estimated unique public profiles and counts by animation. The daily [usage workflow](.github/workflows/usage.yml) searches indexed public profile READMEs and verifies referenced SVGs using recognizable renderer metadata. Only aggregate counts are published in [usage.json](usage.json). Copied Markdown includes a removable CommitVerse attribution comment to improve discovery. SVGs remain self-contained; no telemetry, tracking pixels, or visitor identifiers are added.

Counts are lower-bound estimates: private repositories, unindexed or recently changed profiles, renamed/unrecognized references, and GitHub search limits can cause undercounting. A profile may use several themes. An unsuccessful scan preserves the last successful snapshot; the page shows its timestamp and flags stale or partial results. The workflow uses its GitHub token; if GitHub restricts global public code search for the workflow token, create a fine-grained personal access token with public repository read access only (no additional permissions) at https://github.com/settings/personal-access-tokens/new and save it as the repository Actions secret `COMMITVERSE_SEARCH_TOKEN` at https://github.com/RaghavSharma006/CommitVerse/settings/secrets/actions. Then run the usage workflow manually. Never expose it in the website or commit it to the repository.

## Optional daily installation heartbeat

The automatic workflow now supports a disclosed, opt-in daily report after successful generation. The [heartbeat service](heartbeat/README.md) verifies GitHub Actions identity, counts recently active public installations per theme, and keeps SVGs self-contained. The feature remains disabled until an HTTPS service has been deployed and configured. No new personal token is required for users.
