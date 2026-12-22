# Blockplay SG: working agreements

This fork is the development home. Work happens here on `main`; don't open pull
requests against the upstream repo.

## Git workflow

Single maintainer (@sunjc826), so the branch-and-review dance is overhead:

- **Commit and push straight to `main`.** No feature branch, no PR needed. This
  is a standing instruction from the repo owner and overrides any per-session
  default that designates a `claude/...` development branch.
- **Pull requests are optional.** Raise one when it makes a change easier to
  read or discuss; you may merge it immediately yourself without waiting for a
  review or approval.
- **Commit and push when the work is done, without being asked.** The owner
  usually only inspects the final result on the deployed site, so finished,
  checked work that stays uncommitted is work they cannot see. Once a change is
  complete and the checks below pass, commit your own hunks and push. Hold back
  only when the owner says to, the work is half-finished or experimental, or a
  check is failing; say so in the summary.
- Push with `git push -u origin main`. On network failure, retry up to four
  times with exponential backoff (2s, 4s, 8s, 16s).
- Never force-push or rewrite published history on `main`.

## Before pushing

`main` is what deploys: a push runs `.github/workflows/deploy-cloudflare.yml`,
which typechecks, tests, builds and publishes the Cloudflare Worker, then checks
the live site. A red run leaves the previous deploy serving, so a broken push is
recoverable — but run the checks here first rather than using CI to find out.
A newer push cancels a run still in progress and deploys in its place, and a run
stands down if the live site is already its commit or a later one
(docs/CLOUDFLARE.md, "Deploy order"):

```sh
pnpm install   # only when the lockfile changed
pnpm test      # vitest, every map: over half an hour on this machine
pnpm test:maps sentosa # one map's tests, plus those not about a map
pnpm typecheck # tsc --noEmit
```

The deploy run repeats `pnpm test`, which takes over twenty minutes there and has failed with every test passing on
the runner's own reporting timeout. Once the full suite has passed on a clean checkout of the exact commit being
pushed, `[skip tests]` in the head commit's message skips it on the runner (docs/CLOUDFLARE.md, "Skipping the tests").
Not for a commit that was only tested alongside another session's uncommitted edits, and say in the summary that it
was used.

**The map overhaul is an exception** (owner, 2026-12-23). For the districts still to be rebuilt (Sentosa, Tuas, Botanic
Gardens, Pulau Ubin), a push needs `pnpm test:maps <district>` and `pnpm typecheck` to pass on a clean checkout of the
exact commit, not the full suite, and may use `[skip tests]`. Name the districts at the other end of any gateway that
moved, and any other map whose shared code was changed. The commit message says that only the map's tests were run. The
full suite runs once, after Pulau Ubin, and whatever it finds is fixed then. Delete this paragraph after that.

`pnpm build` before any change touching the Vite config, entrypoints or
Cloudflare worker. Browser smokes (`pnpm test:browser`, `pnpm test:fps:districts`,
`pnpm test:pwa` — that one needs `pnpm build` first, and serves `dist` itself —
and `pnpm test:touch`) need Vite plus Chrome with remote debugging; on a software
renderer pass `REGION_SMOKE_PACE=6` / `EXPEDITION_SMOKE_PACE=6` /
`TOUCH_SMOKE_PACE=4` or the fixed key-holds register no movement. Chrome needs
`--enable-unsafe-swiftshader --use-angle=swiftshader` for WebGL without a GPU.
If a check can't run in the current environment, say so
in the summary rather than silently skipping it.

## Districts and provenance

Adding a district is a registry entry in `src/game/regions.ts` plus a scene file
built from `src/game/scene-kit.ts` — read `docs/DISTRICTS.md` first for the five
files it touches.

Redrawing or rebuilding a district's layout is held to the principles in
`docs/LEVEL-DESIGN.md`; read it before proposing a level change.

## Reference provenance and capture

All nineteen districts have a September 2026 correction pass; read
`docs/ALL-DISTRICTS-REVIEW.md` for feature-level evidence and limitations.
`scene.userData.referenceFeatures` lists only features implemented from accepted
references, not a whole-map fidelity certificate. Empty lists remain valid when
no reviewed image informed geometry. Learning catalogs (`hasGuide`) are separate.
Keep README, docs/DISTRICTS.md and the in-app About copy consistent with that scope.

The original three districts' Static image allowances remain exhausted. Never
reset budgets or invent acceptance records. New captures need user authorization;
the September 2026 all-district pass was explicitly authorized, including
parallel modelling and bounded replacement previews. Future unrelated captures
are not blanket-authorized by this record. Use the per-district cache-first
workflow in docs/REFERENCE-CAPTURE.md. Preserve rejected images and ledger events.

## Review board writing

Anything posted to the Level review or model review board is written in plain
words, a few sentences, the way a person would say it: no section labels, no
coordinates, hardly any numbers, nothing about how the analysis was run. The
owner will not accept generated-sounding threads. The full rule and an example
are in `docs/LEVEL-REVIEW.md`, "Writing a thread"; read it before posting.

**Post without asking.** Once a thread follows that rule, push it to the board
straight away and say in the summary what was posted. Do not show a sample
first or ask for a yes: the owner said so on 2026-12-14, and reads the threads
on the board itself.

## Orientation

`.agents/HANDOFF.md` is the running log of what landed and what's in flight —
read it at the start of a session and append to it when you finish something
substantial. `docs/PROJECT-GUIDE.md` maps the codebase.
