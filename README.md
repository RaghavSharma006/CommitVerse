# CommitVerse

[**Open the live animation studio →**](https://raghavsharma006.github.io/CommitVerse/)

## V2 — Living worlds

Nine SVG animation styles, now with unique seeded paths, four-direction character movement, synchronized impacts, looping curved railway, randomized skyline construction, independent fireflies, varied digital rain and a layered black-hole effect. Click **Shuffle motion** to generate a new layout, or **Full screen** to record a clean preview. Replay, downloads, and the installation kit retain the chosen seed. Use `--seed STRING` with the command-line generator for reproducible animation patterns. The SVGs are animations, not interactive games.

**Make your commits come alive.** A standalone GitHub profile animation studio that turns a contribution calendar into nine animated SVG worlds. Generated SVGs contain no JavaScript, external images, or remote fonts. They are intended for GitHub README embeds; they are animations, not interactive games.

## Open the studio

Open `index.html` in a browser, or serve it from any static host. No build, server, sign-in, or npm dependencies are required. The studio starts with clearly labeled sample data. Enter a public GitHub username and select **Load** to request actual contribution data. You can also import a contribution JSON file and work offline.

Choose a theme, canvas, speed, and border. Preview the result, download the selected SVG, export all nine SVGs as a ZIP, or download a personalized setup kit. The setup kit includes the generator, a workflow, and Markdown instructions.

## Nine worlds

| Theme | Animation | Sample |
| --- | --- | --- |
| Classic Snake | A snake hunts commits along a winding, four-direction path | [Preview in studio](https://raghavsharma006.github.io/CommitVerse/?theme=snake) |
| Commit Muncher | An arcade explorer chomps pellets while ghosts follow | [Preview in studio](https://raghavsharma006.github.io/CommitVerse/?theme=muncher) |
| Commit Knight | A knight traverses the calendar with a swinging sword | [Preview in studio](https://raghavsharma006.github.io/CommitVerse/?theme=knight) |
| Commit Miner | A prospector mines cells into gems | [Preview in studio](https://raghavsharma006.github.io/CommitVerse/?theme=miner) |
| Commit City | Weekly contribution totals raise a skyline | [Preview in studio](https://raghavsharma006.github.io/CommitVerse/?theme=city) |
| Commit Express | A train follows curved rails past illuminated stations | [Preview in studio](https://raghavsharma006.github.io/CommitVerse/?theme=express) |
| Commit Garden | Active days bloom in scattered waves with drifting fireflies | [Preview in studio](https://raghavsharma006.github.io/CommitVerse/?theme=garden) |
| Commit Matrix | Contribution columns turn into digital rain | [Preview in studio](https://raghavsharma006.github.io/CommitVerse/?theme=matrix) |
| Commit Singularity | Contribution particles spiral toward a black hole | [Preview in studio](https://raghavsharma006.github.io/CommitVerse/?theme=singularity) |

The existing personal rocket-versus-asteroids design is intentionally not included.

## Install on GitHub

1. Create a public profile repository named exactly after your GitHub username, with a `README.md`.
2. In the studio, select a theme and click **Download setup kit**. Extract the archive into your profile repository, retaining the paths, including `.github/workflows/commitverse.yml`. Commit and push those files.
3. Go to your repository's **Actions** tab, enable workflows if necessary, select **Update CommitVerse animations**, and use **Run workflow**. The workflow requires repository write permissions. If necessary, check Settings → Actions → General → Workflow permissions and your organization's rules.
4. After a successful run, insert the generated Markdown into your profile README, for example:

```md
![Classic Snake](./assets/commitverse/snake.svg)
```

The provided schedule requests an update daily at 02:23 UTC. GitHub may delay scheduled jobs and may disable them on inactive repositories. No sample data is substituted if live retrieval fails. You can also manually upload a downloaded SVG at the path above, with no workflow; it will animate, but the calendar data will remain unchanged until you replace it.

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

The original studio was checked in Chromium using sample data and mocked API responses; V2 passes automated renderer, route, XML and JavaScript syntax checks. V2 live browser motion still needs visual verification. The live endpoint and GitHub-hosted workflow execution require verification after publishing. SVG animation rendering can vary by browser and GitHub's image proxy. Test the embed on the real profile before announcing it.

## Project layout

- `index.html` — ready-to-host self-contained studio
- `src/engine.mjs` — animation engine
- `src/studio.html` — studio source template
- `scripts/build.mjs` — embeds the engine and setup files into the HTML
- `scripts/generate.mjs` — command-line and CI generator
- `scripts/engine.test.mjs` — automated unit tests
- `templates/commitverse.yml` — daily generation workflow included in each downloaded setup kit
- `npm run demo` — generate nine animated sample SVGs into `examples/`

No public license has been selected yet. Choose a license before releasing the source as an open-source project.
