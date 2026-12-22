# Deploy to Cloudflare Workers

Live deployment: **https://blockplaysg.fun** — the public demo — served by this Worker in the Sunjc826 account through a custom domain, and also reachable at its `https://blockplay-sg.sunjc826.workers.dev` origin. `wrangler.jsonc` selects that account explicitly. Pushes to `main` deploy automatically through [GitHub Actions](#github-actions-this-repositorys-default); `pnpm deploy:cloudflare` from a local checkout does the same thing by hand, with no repository privileges needed. To deploy a separate copy in another account, change `account_id` and, if needed, `name` first.

This deployment serves the Vite game and companion API together on HTTPS. It includes all three maps, FPS, open world, solo bots, loadouts, vehicles and bundled Encik recordings. Text/voice companions and the optional LLM strategist use a private Worker secret. Without that secret, gameplay still works and companion requests return a clear unavailable response.

The Cloudflare build now includes a public room directory and WebSocket relay via a SQLite Durable Object. Deploying this revision enables the Multiplayer menu, global room list and optional password locks without TURN credentials. The host browser still runs each arena match. See [public-room setup and limits](PUBLIC-ROOMS.md). The separate Node LAN rendezvous server remains local to `pnpm lan`.

## First deployment

Use Node 24 and **pnpm 11.22.0**. Wrangler is pinned in the lockfile; `pnpm-workspace.yaml` retains the strict two-week release cooldown. Its `workerd` platform-binary installation is explicitly allowed alongside esbuild.

```sh
pnpm install --frozen-lockfile
pnpm check:cloudflare
pnpm exec wrangler login --device
pnpm deploy:cloudflare
```

Device login works from a host browser even when the terminal is inside UTM: follow the displayed verification URL and code, without a VM-local callback. Wrangler prints the deployed `https://blockplay-sg.<account-subdomain>.workers.dev` URL. If the account already has a different project named `blockplay-sg`, change `name` in `wrangler.jsonc` before deploying.

Enable the companion by supplying its existing server API key at the private prompt:

```sh
pnpm exec wrangler secret put OPENAI_API_KEY
```

Do not upload `.env.local` wholesale. Recorded Encik callouts and sound effects ship with the game. For live AI cast speech, set the Worker secret with `pnpm exec wrangler secret put ELEVENLABS_API_KEY`. Without it, commentary and streamer captions still work and both panels show voice as unavailable. Cloudflare stores the OpenAI key as a Worker secret, not in JavaScript delivered to browsers. Keep `OPENAI_BASE_URL` and `PILOT_MODEL` in `wrangler.jsonc` aligned with the existing event backend; this does not change the companion's requested models or protocols.

The API accepts its own HTTPS origin automatically, including a custom domain. To restrict it to specific origins, set `ADVENTURE_ALLOWED_ORIGINS` in `vars`. `ADVENTURE_ENABLED=false` and `ADVENTURE_VOICE_ENABLED=false` remain available. The adventure companion’s request guards run per Worker isolate. The global AI usage Durable Object enforces the cast’s daily model-call and voice-character limits and shares the provider credit cooldown.

## Verify and preview

```sh
pnpm preview:cloudflare
# In another terminal:
pnpm test:cloudflare
```

Preview uses `http://127.0.0.1:8787`. Optional local secrets go in an ignored `.dev.vars` file copied from `.dev.vars.example`. The scripts disable Wrangler's automatic `.env` loading so a preview does not silently inherit all local service credentials. If a VPN proxies loopback requests, set `NO_PROXY=127.0.0.1,localhost` and `no_proxy=127.0.0.1,localhost`.

The smoke check covers production JS/CSS, a GLB weapon, a recorded MP3, SPA navigation, JSON API routing, denied cross-origin requests and a malformed same-origin request. It makes no paid API calls. Run it against the published site with:

```sh
CLOUDFLARE_APP_ORIGIN=https://blockplay-sg.YOUR-SUBDOMAIN.workers.dev pnpm test:cloudflare
```

`/api/health` returns deployment identity and whether the companion has a key and is enabled. It does not check upstream model access. Test one real text request and voice connection manually after configuring the secret to verify those services.

## Automatic deployments from GitHub

There are two ways to deploy on every push to `main`, and you want exactly one
of them: running both means two systems racing to publish the same commit.

### GitHub Actions (this repository's default)

`.github/workflows/deploy-cloudflare.yml` builds and deploys on every push to
`main`, and on demand from the Actions tab. It runs the checks that gate a local
push — `pnpm typecheck`, `pnpm test` — before it builds, deploys with the
Wrangler version pinned in the lockfile, and then runs `pnpm test:cloudflare`
against the live origin, so a deploy that breaks routing, the service worker or
the API fails the run rather than sitting there green.

**Skipping the tests.** `pnpm test` takes over twenty minutes on the runner and
has failed a run with every test passing, on the runner's own reporting timeout
(`Timeout calling "onTaskUpdate"`). A push can therefore say the suite has
already been run: put `[skip tests]` anywhere in the head commit's message, or
tick **skip_tests** when starting a run by hand from the Actions tab. The
typecheck, the build and the live-site check still run, and the run carries a
warning that the tests were skipped. Use it only when the full suite has passed
on a clean checkout of that exact commit (`git worktree add` a throwaway copy:
this checkout is shared, and another session's uncommitted edits would
otherwise be tested with it), and say in the summary that it was used. The
owner allowed this on 2026-12-16.

**One map's tests.** `pnpm test:maps <district>` (`scripts/test-maps.mjs`) leaves
out the tests whose titles name only other maps or their arenas, and runs the
rest: that map's own, those not about a map, and those that loop over every map
inside one test. It takes several districts, and test files after `--`. In a
worktree with a linked `node_modules`, where pnpm refuses to run, use
`node --experimental-strip-types scripts/test-maps.mjs <district>`. It does not
stand in for the full suite, except for the districts still being rebuilt: on
2026-12-23 the owner let those be pushed with `[skip tests]` on their own maps'
tests, with one full run after the last of them (CLAUDE.md, "Before pushing").

Between the build and the upload it runs `pnpm shaders:capture`, which loads
the range from `dist` in headless Chrome on the software renderer and writes
`dist/shader-warm.json`: the shader programs the menu compiles ahead of a range
load (`src/game/shader-warm.ts`). The step may fail without failing the deploy;
the site then ships without the list and loads as it did before. A manual
`pnpm deploy:cloudflare` rebuilds `dist` and so ships no list unless the capture
is run between its build and `wrangler deploy`.

That last check retries for about a minute. A new Worker version takes a few
seconds to propagate, and in between an edge can serve the new `index.html`
beside the previous version's asset manifest: the hashed bundle it names is not
there yet, so the request falls through to the SPA handler and the check sees
HTML where JavaScript should be. A site that is genuinely broken fails every
attempt.

One-time setup:

1. In Cloudflare, **My Profile → API Tokens → Create Token → Edit Cloudflare
   Workers**, scoped to the account in `wrangler.jsonc`. Copy the token once.
2. In GitHub, **Settings → Secrets and variables → Actions → New repository
   secret**, named `CLOUDFLARE_API_TOKEN`.

That is all it needs. The account comes from `account_id` in `wrangler.jsonc`,
and runtime secrets set with `wrangler secret put` — `OPENAI_API_KEY` — survive
every deploy, so the workflow never sees them.

Two optional settings:

| Name | Kind | Purpose |
| --- | --- | --- |
| `GOOGLE_MAPS_DEMO_API_KEY` | Secret | Enables live Street View in the deployed build. Unset means the build disables it, as it does today. |
| `CLOUDFLARE_APP_ORIGIN` | Variable | Where the post-deploy check looks. Defaults to `https://blockplaysg.fun`, the public URL. Set it to override — the `workers.dev` origin, or a different custom domain. |

Deploys run one at a time, in commit order (below). Pushes from forks are ignored. The browser smokes are not part of
this workflow: they need a running Vite server and a Chrome with remote
debugging, so they remain a local step.

### Deploy order

A run takes about seventeen minutes, most of it tests, and pushes often arrive
closer together than that. Two rules keep that from wasting time or publishing
an old commit over a new one:

- **The latest push wins.** A newer run cancels the one in front of it
  (`cancel-in-progress: true`) and deploys in its place. If the cancel lands in
  the few seconds `wrangler deploy` takes, the Worker stays on the version it
  last finished publishing until the newer run replaces it.
- **Every build carries its depth on `main`.** After the build,
  `node scripts/deploy-order.mjs stamp` writes `dist/deploy.json`
  (`{ depth, sha, dirty, builtAt }`, where `depth` is `git rev-list --count HEAD`),
  and the site serves it at `/deploy.json`. Before deploying,
  `node scripts/deploy-order.mjs guard` reads the live stamp and stands down when
  the live site is a later commit, or this same commit built from a clean tree.
  The workflow asks at the start, which skips the whole run, and again just
  before `wrangler deploy`.

So a deploy by hand does not compete with a slow run: `pnpm deploy:cloudflare`
stamps and guards the same way, and a run for that commit or an earlier one
finds the site already there and exits green without deploying. `main` is never
rewritten, so a greater depth is a later commit. Three cases to know:

- A site with no stamp (anything deployed before this existed) is deployed over.
- A build from a tree with uncommitted changes is stamped `dirty`; a clean build
  of the same commit deploys over it.
- A deploy by hand from commits that are not on `main` yet has a depth ahead of
  `main`, and runs stand down until `main` passes it. Push, or redeploy.

`DEPLOY_FORCE=1 pnpm deploy:cloudflare` deploys regardless, and so does a run
started by hand from the Actions tab, which is how to roll back to an earlier
commit on purpose. `curl https://blockplaysg.fun/deploy.json` says what is live.

### Cloudflare's own Git integration (alternative)

If you would rather Cloudflare build it, connect this repository to a **Worker**
in Workers & Pages instead, and delete or disable the workflow above. Build
settings:

| Setting | Value |
| --- | --- |
| Root directory | Repository root |
| Production branch | `main` |
| Build command | `pnpm build:cloudflare` |
| Deploy command | `pnpm exec wrangler deploy` |
| Preview deploy command | `pnpm exec wrangler versions upload` |
| Build variable `PNPM_VERSION` | `11.22.0` |
| Build variable `NODE_VERSION` | `24.21.0` |

The build output is `dist`, configured in `wrangler.jsonc`. Set runtime secrets
in the Worker's **Settings → Variables and Secrets**, independently from build
variables. The checked-in `vars` are the source of truth for non-secret runtime
settings; copy dashboard changes into the config so subsequent deployments
preserve them.

### Either way

Live Street View is optional. The cloud build only exposes
`GOOGLE_MAPS_DEMO_API_KEY`, never the fallback capture key
`VITE_GOOGLE_MAPS_API_KEY`. For Street View, provide the demo key and restrict
its Google HTTP referrers to the deployed hostname. Authored maps need no Google
key or live map requests.

`blockplaysg.fun` is attached this way, under the Worker's **Settings → Domains
& Routes**. For another hostname, add it there once the domain is in the
Cloudflare account. Same-origin companion routing needs no frontend URL changes,
and the `workers.dev` origin keeps working alongside it.

## Implementation and references

`cloudflare/worker.js` adapts the existing Node companion using Cloudflare's HTTP bridge. Assets are served directly; `/api/*` runs the Worker first so unknown API routes never become a misleading HTML success. The cloud build keeps AI features available independently of local multiplayer.

- [Workers static assets](https://developers.cloudflare.com/workers/static-assets/)
- [Node HTTP bridge](https://developers.cloudflare.com/workers/runtime-apis/nodejs/http/)
- [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [Git build configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) and [build versions](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/)

## AI commentary

Set the private Worker secret `ANTHROPIC_API_KEY` for the default commentator and optionally `AI_ADMIN_TOKEN` for admin sign-in. The existing `AI_ADMIN_KEY` binding also serves as the passphrase when `AI_ADMIN_TOKEN` is unset. Use Wrangler's interactive `secret put` command for each. Configure provider, model and daily limits as server vars. The `AI_USAGE` binding and `ai-usage-v1` migration create the SQLite-backed `AiUsage` Durable Object. A single named instance admits calls atomically across isolates, using Cloudflare's client IP. A storage failure makes commentary and pilot planning unavailable. [AI commentary setup](AI-CAST.md)

## Usage counts

The site keeps anonymous counts of what gets played, in the `Telemetry` SQLite
Durable Object (`cloudflare/telemetry.js`, sent by `src/lib/telemetry.ts`):

- **Visits and their length**: time the page is open and in view, per page load.
- **Games**: per mode (`world`, `training`, `tutorial`, `tdm`, `hardpoint`,
  `ffa`), per district, and solo against online; a game counts once it is
  actually played, and its time is time in the `playing` phase.
- **Weapons**: seconds each weapon is in hand, and the number of games it was
  held in.
- **Countries**: a daily count of visits by Cloudflare's country code.

Totals are per day, Singapore time. A report carries a random id made for that
page load and held only in memory, so one visit's reports add up; no IP
address, user agent, cookie or stored identifier is kept, and visit rows are
dropped after 180 days. The browser sends nothing from a development build, an
automated browser, or one with Do Not Track or Global Privacy Control set.
Reports are same-origin only and bounded, but they are unauthenticated: a
determined visitor can inflate a count, so read them as a guide, not an audit.

The same Durable Object keeps the **named bots' careers** (`/api/bots`): when a
solo player or a host finishes a bounded match, the browser reports each named
bot in it, its kills and deaths, whether its side won, and how many times it
killed a player and was killed by one. Nothing about the player is in the
report. Anybody can read the totals with a `GET`; the roster screen (`/roster`)
shows them. The same gating and the same caveat apply: a report is bounded to
one match, but nobody checks it was played.

Read the totals at `/api/telemetry` (add `?days=7`, `30`, `90` or `365`; default
30) in a browser signed in as the commentary admin, or with the token:

```sh
curl -H "Authorization: Bearer $AI_ADMIN_TOKEN" "https://blockplaysg.fun/api/telemetry?days=30"
```

Without the `AI_ADMIN_TOKEN` (or `AI_ADMIN_KEY`) secret the counts are still
collected but cannot be read. `wrangler.jsonc` also turns on Workers
observability, so request logs and errors appear under the Worker's
Observability tab in the Cloudflare dashboard.
