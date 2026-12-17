# SFPM GitHub Actions workflow audit and plan

## Inherited decisions (baseline contract)
- **Release design (SECURITY.md, actions.instructions.md):**
  - The action bundle never lives on `main`.
  - Only `release.yml` puts it on a detached commit, tagged `vX.Y.Z`, whose parent is on `main`.
  - The rolling `v0` tag is force-moved on each release; `v*.*.*` tags are never force-pushed.
  - Reproducibility is checked by rebuilding from `tag^` with Node 22 and the pinned pnpm, then diffing.
- **Publishing:** npm trusted publishing through OIDC (`id-token: write`) and `pnpm publish -r`. The root package is `private`.
- **Toolchain:** pnpm 11.24 through corepack (`packageManager`), turbo 2, and esbuild for the bundle. Only `esbuild`, `protobufjs` and `unrs-resolver` may run install scripts (`pnpm-workspace.yaml`).
- **Repo policy (live API):** squash merges only, 1 approval, Copilot review, `default_workflow_permissions: read`.
- **This worktree is 30 commits behind `origin/main`** (`HEAD c26ce15`, main `41cb798`). On `main` the workflows already use `actions/checkout@v7` and `setup-node@v7`, and the package versions differ (root 0.4.2, cli 0.5.1, actions 0.5.0). **Rebase onto main before implementing anything.**

## Diagnosis (short version)
1. **The "stale oclif leftovers" idea is mostly wrong for the workflows.**
   - `release.yml` and `verify-action-bundle.yml` are custom, deliberate and working. Three release runs since Nov 23 passed with the verify job green.
   - The oclif leftover in the workflows is the **trigger and matrix of `test.yml`**.
   - Most of the real oclif debris is **outside** `.github/workflows`: npm lockfiles, CLI `posttest`/`version` scripts, and a `.mocharc.json` using flags Node no longer has.
2. **The biggest problem is not the workflow design. CI has no signal at all:**
   - Every `tests` run in the last 40 runs **failed**, on every branch, including dependabot branches.
   - `tests` never runs on PRs from forks, or on `main`.
   - Releases don't run tests.
   - The `main` ruleset **targets no branches**, so nothing is enforced and red CI has been normal for a while.
3. **There are a few real release safety gaps.** These are fixable without redesigning anything (detailed in the Risks section):
   - The release can be dispatched from any branch, and it can push to `main`.
   - `v0` moves before reproducibility is verified.
   - The `publish` environment has no protection.

---

## 1. Findings: is the "stale oclif leftovers" idea true?

### What is actually oclif boilerplate
| Location | Evidence | Status |
|---|---|---|
| `.github/workflows/test.yml:1-17` | `name: tests`, `on: push: branches-ignore: [main]` + `workflow_dispatch`, job `unit-tests`, matrix `os: [ubuntu-latest, windows-latest]` × `node_version: [lts/-1, lts/*, latest]`, `fail-fast: false`. This is almost exactly oclif's generated `test.yml`. | **Leftover.** The triggers are the main bug (see Gaps). |
| `package-lock.json` (root, 446 KB) and `packages/cli/package-lock.json` | Last touched in `324cba4 initial commit`, `55a061f move oclif project to packages/cli` and `2ee3993 run pnpm install`. Nothing references them. | **Dead.** They sit next to `pnpm-lock.yaml` and can confuse dependabot and humans. |
| `packages/cli/package.json` `"posttest": "npm run lint"` | pnpm does not run `pre`/`post` user scripts by default, so **CLI lint never runs** through `pnpm test`/`turbo test`. | **Dead.** |
| `packages/cli/package.json` `"version": "oclif readme && git add README.md"` | An `npm version` hook. Versions are bumped by hand in PRs (`chore: bump patch package version for release (#127)`). | **Dead.** |
| `packages/cli/.mocharc.json` `"node-option": ["loader=ts-node/esm", "experimental-specifier-resolution=node"]` | `--experimental-specifier-resolution` was removed in Node 19. In CI, CLI tests crash at startup with `ReferenceError: require is not defined in ES module scope … yargs@16.2.0/…/yargs:3:69` (mocha 10's yargs loaded through the ts-node ESM loader). Every other package uses vitest, and `testing.instructions.md:17` documents vitest. | **Leftover, and broken.** |
| `packages/cli/package.json` `engines.node ">=18.0.0"`, `@types/node ^18` | Root says `>=22`, and the actions run on `node24`. | Leftover. The engines change is user-facing (see Decisions). |
| `packages/cli/package.json` `prepack: oclif manifest && oclif readme` / `postpack` | `pnpm publish` runs `prepack`, which generates `oclif.manifest.json`. | **Needed. Keep.** |

### What is custom-built and deliberate (keep)
- **`release.yml`:**
  - Its header (lines 3-7) says it replaced oclif's `onPushToMain.yml` and `onRelease.yml`, which could not work.
  - It handles reruns safely: an existing tag is checked at lines 93-114, and the release is only created if it doesn't exist (lines 128-130).
  - It uses OIDC publishing and `concurrency: release`.
  - Runs: 45161379712 (Nov 23), 45410113386 (Nov 24) and 46018589335 (Nov 27) succeeded with `verify-bundle` passing. Tags exist through `v0.4.3`, and on the remote `v0` points to `v0.4.3^{}` (`4113951`).
- **`verify-action-bundle.yml`:** implements the check described in SECURITY.md and has **passed 3 times**. This makes SECURITY.md's "Byte-identical output is not yet a proven guarantee — it is only established once a reproducibility-verification CI workflow exists and passes" **out of date**.
- **`test.yml` `bundle-smoke-test` and the "Ensure action bundle is not tracked" step:** custom and useful. This is the only PR-time check of the shipped artifact.
- **`dependabot.yml`:** custom (grouped non-major updates, plus the github-actions ecosystem). It contains two false statements (see Risks).

**Conclusion:** don't rewrite the release side. Fix the `test.yml` triggers and matrix, make the suite green, harden the release in a few small places, and delete the non-workflow oclif debris.

---

## 2. Gaps

| # | Gap | Evidence |
|---|---|---|
| G1 | **No CI on PRs from forks, and none on `main`.** | `test.yml` triggers only on pushes to non-`main` branches. The repo is public with `allow_forking: true`, so fork PRs get no checks. `main` is never tested after a merge, so the README badge (`actions/workflows/test.yml/badge.svg`, default branch) has no runs from main to report. |
| G2 | **The test suite is red everywhere.** | Run 46894156062: all 6 `unit-tests` legs fail. `bundle-smoke-test` passes. Failures:<br>• `@b64hub/sfpm-telemetry` `test/span-map.test.ts > should extract build start and end attributes`<br>• validation `test/adapters/nimbus/nimbus-validator.test.ts` (3 tests)<br>• Windows only: `prefers PATH over sf plugin path`<br>• `@b64hub/sfpm-cli#test` crashes at startup (mocha/yargs ESM)<br>Turbo stops at the first failure (`Tasks: 10 successful, 18 total`), so other failures may be hidden. |
| G3 | **No lint gate, and `pnpm lint` / `pnpm typecheck` / `pnpm clean` are broken.** | `turbo.json` defines only `build`, `test` and `dev`. The root runs `turbo lint`, `turbo typecheck` and `turbo clean` with no task defined. Only `packages/cli` has a `lint` script, and it is never run (see posttest above). The only lint enforcement is local `lint-staged` (`eslint --fix`) through husky. Typecheck: `tsc -b` in `build` already covers `src/`, so a separate typecheck adds little. |
| G4 | **No branch protection in practice.** | Ruleset `main` (id 11832109) has `conditions.ref_name.include: []`, so it **targets no refs**. Evidence: the bot pushed `chore: update CLI README` straight to main (`f35a1e7`, `6afaf7b`, `df091a1`), and `github-actions` is not a bypass actor. There are no required status checks either. |
| G5 | **Releases ship untested code.** | `release.yml` runs `build`, the bundle build and the smoke test, but **never `pnpm test`**. Given G2, every recent release went out with failing unit tests. |
| G6 | **Security features are off even though they're free for a public repo.** | `code-scanning/default-setup: not-configured` (it would cover the `actions` and `javascript-typescript` languages). Secret scanning and push protection are `disabled`, and `dependabot_security_updates` is `disabled`. |
| G7 | **No PR-time reproducibility check.** | Reproducibility is only checked after publishing. A cheap "build the bundle twice and diff" in the PR bundle job would catch nondeterminism before a release. |
| G8 | **commitlint isn't enforced in CI.** | Only `.husky/commit-msg`. Because main uses squash merges, the **PR title** becomes the commit, so a CI check would need to look at PR titles. History has non-conforming entries (`release: 0.3 (#53)`, `run pnpm install`). Nothing downstream uses conventional commits yet: `gh release create --generate-notes` uses PR titles. **Low value. Optional.** |
| G9 | **act-tests are not in CI.** | `packages/actions/examples/act-tests/*.yml` are intentionally local-only. Their header says "Not a real workflow… needs… scratch org pool, and repo secrets". **Leave them as they are.** Running real-org end-to-end tests in CI is a separate decision. |
| G10 | **No concurrency control or timeouts in `test.yml` / `verify-action-bundle.yml`.** | Superseded pushes keep running all 7 jobs. Jobs fall back to the default 360-minute timeout. |

---

## 3. Risks in today's setup

| # | Risk | Detail |
|---|---|---|
| R1 | **The release can be dispatched from any branch.** | `release.yml` has no `github.ref` guard. The `publish` environment has `protection_rules: []` and `deployment_branch_policy: null`. Dispatching from a feature branch would:<br>(a) `pnpm publish -r` unreviewed code to npm;<br>(b) if README changed, run `git push origin HEAD:main` (line 58). That push fast-forwards `main` to the feature branch whenever the branch contains main, and **nothing blocks it** because of G4;<br>(c) tag a commit whose parent is not on main. |
| R2 | **`v0` moves before verification.** | `verify` (lines 140-146) runs *after* publish, tagging and `git push --force origin "$MAJOR"`. The header comment in `verify-action-bundle.yml` ("worth investigating before the release proceeds") is wrong: by then the release has finished and every `@v0` consumer already runs the unverified bundle. |
| R3 | **Fixing G4 breaks `release.yml`.** | Once `main` is really protected, the README regen push to `main` (lines 51-59) will be rejected. This has to be planned together with the ruleset fix. |
| R4 | **Script injection pattern.** | `verify-action-bundle.yml:51` uses `tag="${{ inputs.tag \|\| github.ref_name }}"` directly inside `run:`, and lines 56, 80 and 85 do the same. It's low risk because dispatch needs write access, but CodeQL's actions queries will flag it. Use `env:` instead. |
| R5 | **dependabot.yml makes claims that aren't true.** | • "security advisories still open individually": security updates are **disabled** in repo settings.<br>• "Keeps the SHA pins in .github/workflows current": the workflows use **tags** (`@v7`), not SHAs.<br>Dependabot PRs also land with no working CI (G2), which matters because dependency changes alter a bundle shipped to consumers. It looks like majors were merged while red: `oclif 4→6 (#51)`, `@oclif/test 4→5 (#49)`, `checkout 4→7 (#46)`. |
| R6 | **Node versions drift.** | Release and verify build on Node 22. `test.yml` bundle-smoke uses Node 24. Actions run on `node24`. So the release-time smoke test runs the bundle on a runtime consumers never use. SECURITY.md fixes Node 22 for verification. |
| R7 | **The matrix is expensive and adds noise.** | 6 legs × full install, build and test. `latest` (the non-LTS current Node) adds flakiness that doesn't help an `engines >=22` product. Windows did find one real issue, the PATH test. |
| R8 | **Wide permissions.** | `contents: write` and `id-token: write` are set at workflow level for one job that also runs `pnpm install` (three allowed build scripts) and the full build. It's acceptable for now. Splitting a read-only build job from a publish job is the long-term hardening, but it is M-size and **not urgent**. |
| R9 | **Wasted steps.** | The `test.yml` "Clean up bundle" step (lines 49-51) does nothing on an ephemeral runner. "Ensure action bundle is not tracked" runs 6 times when once is enough. |
| R10 | **Release version vs package versions.** | The tag comes from the root `package.json` (`v0.4.3`), while packages are versioned independently (cli 0.5.1, actions 0.5.0, core 0.4.1). The tag only really describes the **actions bundle**, which is fine, but nothing documents that. Not a workflow bug. Flagged for a decision only. |

---

## 4. Prioritized action plan

| # | Action | Rationale | Effort | Human decision? |
|---|---|---|---|---|
| **P0-1** | Rebase `fix-workflows` onto `origin/main`. | 30 commits behind. Workflow and `package.json` contents differ from main. | S | No |
| **P0-2** | `test.yml` triggers: `pull_request` + `push: branches: [main]` + `workflow_dispatch`. Add `concurrency` (cancel on PRs) and `timeout-minutes`. Keep the file name so the README badge still works. | Fork PRs and main get CI, the badge gets real data, and superseded runs stop. | S | No |
| **P0-3** | Make the suite green:<br>• telemetry `span-map` test<br>• validation nimbus tests<br>• Windows PATH test<br>• CLI: move from mocha + ts-node/esm to vitest, like every other package (or at least fix `.mocharc.json`)<br>Run `turbo test --continue` so all failures show. | No required check makes sense until it's green. This is code work, not workflow work. | M | No |
| **P0-4** | Release guard: add `if: github.ref == 'refs/heads/main'` on the `release` job, and set the `publish` environment's deployment branch policy to `main` (repo setting). | Closes R1 (npm publish of, and a push to main from, an arbitrary branch). | S | No |
| **P0-5** | Add `- run: pnpm test` to `release.yml` after `pnpm build` (only once P0-3 is done). | Closes G5. | S | No |
| **P1-1** | Cut the matrix to `ubuntu/22`, `ubuntu/24` and `windows/24`. Drop `latest`. | About half the cost, less noise, and it still catches real Windows bugs. | S | **Yes:** how much Windows support do we promise for the CLI? |
| **P1-2** | Bundle job: run the "bundle not tracked" check once here, delete the cleanup step, and pin Node to the release Node. Optionally add a build-twice-and-diff determinism check. | Fixes R6, R9 and G7 cheaply. | S | **Yes:** release/verify on Node 22 (matches SECURITY.md) or 24 (matches the `node24` runtime)? If 24, update SECURITY.md. |
| **P1-3** | Move the rolling `v0` tag into a final job that `needs: [release, verify]`. | Consumers on `@v0` only get bundles that passed reproducibility. Fixes R2 with no redesign. | S–M | No |
| **P1-4** | Fix the `main` ruleset target (`~DEFAULT_BRANCH`) and add required status checks: test legs + bundle job. **At the same time** remove the README push from `release.yml`. Replace it with a PR check that fails if `oclif readme` would change `packages/cli/README.md`, or add a bypass actor. | Closes G4. Without the README change, R3 breaks releases. | M | **Yes:** enforce on admins? Solo-maintainer approvals (one required approval means someone else must approve, or you use the team bypass)? README check vs bypass? |
| **P1-5** | Add a tag ruleset on `refs/tags/v*.*.*` blocking **update and deletion only** (creation stays allowed, `v0` excluded). Alternatively, use GitHub immutable releases. | Makes SECURITY.md's "v*.*.* tags not force-pushed" an enforced rule rather than a convention. Compatible with `release.yml`, which only creates those tags and only force-moves `v0`. | S (settings) | **Yes:** settings owner |
| **P1-6** | Turn on CodeQL default setup, secret scanning with push protection, and Dependabot security updates (all repo settings, no YAML). Fix R4 with `env: TAG: ${{ inputs.tag \|\| github.ref_name }}`. | Free for public repos. Makes the dependabot.yml comment true. Scans the workflows too. | S | Settings owner |
| **P1-7** | `dependabot.yml`: add `cooldown: { default-days: 7 }` to both ecosystems. Either SHA-pin actions in `release.yml` and `verify-action-bundle.yml`, or fix the "SHA pins" comment. | Supply-chain buffer for a bundle shipped to consumers. Removes the false comment. | S | **Yes:** SHA-pin first-party `actions/*` or not? (Recommended for the publish path.) |
| **P2-1** | Delete `package-lock.json` (root and cli), CLI `posttest` and `version` scripts, and the `.mocharc.json` `experimental-specifier-resolution` flag. Remove the root `typecheck` and `clean` scripts, or define them in `turbo.json`. | Dead oclif and npm leftovers. Fewer broken commands. | S | No |
| **P2-2** | Lint: run `eslint packages/*/src` once, see how many errors there are, then either add a CI step or delete the root `lint` script. | `pnpm lint` is broken today, and lint only runs locally through lint-staged. | S–M | **Yes:** make lint a gate? |
| **P2-3** | Docs: SECURITY.md (reproducibility now shown by verify runs, verify runs after publish, Node version) and the header comment in `verify-action-bundle.yml` (lines 3-10 and "before the release proceeds"). | The docs currently contradict how the code behaves. | S | No |
| **P2-4** | CLI `engines.node` → `>=22`, and bump `@types/node`. | Matches the root and the matrix. | S | **Yes:** user-facing compatibility claim |
| Optional | PR-title commitlint check using the installed `@commitlint/cli`, no new action. | Only worth it if conventional history will feed tooling later. | S | **Yes** |

### Deliberately not recommended
| Not doing | Why |
|---|---|
| changesets or release-please | The manual release works and handles reruns. Revisit only if you choose independent versioning with automated changelogs (decision D5). |
| Stale-issue bot | Small project; no need. |
| Turbo remote cache | Shrinking the matrix saves more. |
| Scheduled reruns of verify | A frozen lockfile from the same parent commit has nothing new to catch. Manual dispatch already exists. |
| Separate `pnpm audit` workflow | Dependabot alerts cover it. |
| Real-org end-to-end tests in CI | Needs DevHub secrets and scratch-org limits (decision D6). |
| Renaming `test.yml` | It would break the badge and required check names for no gain. |
| Splitting `release.yml` into build and publish jobs | Keep as later hardening (R8). |

### Example snippets

**`test.yml` triggers, concurrency and matrix (P0-2, P1-1, P1-2):**
```yaml
on:
  pull_request:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: tests-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  unit-tests:
    timeout-minutes: 20
    strategy:
      fail-fast: false
      matrix:
        include:
          - { os: ubuntu-latest,  node_version: 22 }
          - { os: ubuntu-latest,  node_version: 24 }
          - { os: windows-latest, node_version: 24 }
    runs-on: ${{ matrix.os }}
    steps:
      # checkout / corepack / setup-node / install / build unchanged
      - run: pnpm turbo test --continue

  bundle-smoke-test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      # ...checkout, corepack, setup-node (same Node as release.yml), install, build
      - name: Ensure action bundle is not tracked
        run: test -z "$(git ls-files packages/actions/bundle)"
      - run: node scripts/build-action-bundle.mjs
      - run: node scripts/smoke-test-action-bundle.mjs
      - name: Bundle is deterministic   # optional, G7
        run: |
          mv packages/actions/bundle "$RUNNER_TEMP/bundle-1"
          node scripts/build-action-bundle.mjs
          git diff --no-index --stat "$RUNNER_TEMP/bundle-1" packages/actions/bundle
      # drop "Clean up bundle"
```

**`release.yml` guard, tests and moving `v0` after verify (P0-4, P0-5, P1-3):**
```yaml
jobs:
  release:
    if: github.ref == 'refs/heads/main'
    timeout-minutes: 30
    outputs:
      tag: ${{ steps.version.outputs.tag }}
      major: ${{ steps.version.outputs.major }}
      skip: ${{ steps.version.outputs.skip }}
    steps:
      # ...
      - run: pnpm build
      - run: pnpm test
      # ... publish, create tag + release (remove the "Move the rolling major tag" lines 132-134)

  verify:   # unchanged

  move-major:
    needs: [release, verify]
    if: needs.release.outputs.skip == 'false'
    runs-on: ubuntu-latest
    permissions: { contents: write }
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }
      - run: |
          git fetch origin "refs/tags/$TAG:refs/tags/$TAG"
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git tag -f -a "$MAJOR" -m "Rolling tag for $TAG" "$TAG^{}"
          git push --force origin "refs/tags/$MAJOR"
        env:
          TAG: ${{ needs.release.outputs.tag }}
          MAJOR: ${{ needs.release.outputs.major }}
```

**`verify-action-bundle.yml` injection fix (R4):**
```yaml
      - name: Extract tag name
        id: tag
        env:
          TAG: ${{ inputs.tag || github.ref_name }}
        run: |
          echo "tag=$TAG" >> "$GITHUB_OUTPUT"
          echo "parent=${TAG}^" >> "$GITHUB_OUTPUT"
```

**`dependabot.yml` (P1-7):**
```yaml
  - package-ecosystem: npm
    directory: /
    schedule: { interval: weekly }
    cooldown: { default-days: 7 }
    groups: { all-non-major: { update-types: [minor, patch] } }
  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: weekly }
    cooldown: { default-days: 7 }
```

---

## Drift / contradiction check
- **Wrong starting idea:** the plan was based on "workflows are oclif leftovers". The release pipeline is custom and verified, so rewriting it would throw away proven work. Keep it.
- **Docs vs code:**
  - SECURITY.md says reproducibility is "not yet proven"; it now is.
  - `verify-action-bundle.yml` says verify runs before the release proceeds; it runs after.
  - `dependabot.yml` claims SHA pins and security PRs; neither is true.
  - `actions.instructions.md:299` says the smoke test "runs in CI (`test.yml`)". True, but that CI has been red, so nobody would notice when it breaks.
- **Settings vs intent:** the `main` ruleset (1 approval, squash only) looks like it is meant to protect `main`, but it targets no refs.
- **Hidden coupling:** P1-4 (enforce the ruleset) and the README push in `release.yml` cannot ship separately.

## Need from main agent / human
- **D1** Windows support level (decides matrix legs).
- **D2** Node 22 vs 24 for release and verify builds (SECURITY.md wording).
- **D3** Ruleset enforcement: targets, admin enforcement, solo-maintainer approval, and how the README regen is handled.
- **D4** Whether to SHA-pin `actions/*`; settings owner to turn on CodeQL, secret scanning, Dependabot security updates and the tag ruleset.
- **D5** Versioning model: root tag version vs independent package versions. Changesets only if moving to independent automated releases.
- **D6** Whether real-org end-to-end tests (act-tests) should ever run in CI.
- **D7** Lint as a CI gate; the CLI `engines` bump.

## Suggested execution order (first pass, code-only — P0-1, P0-2, P1-2, P1-3, R4, P1-7 comment fix, P2-1, P2-3)
Rebase onto `origin/main` first. Then fix `test.yml` triggers/matrix/concurrency, fold the "bundle not tracked" check into `bundle-smoke-test` and drop the dead cleanup step, move the `v0` rolling tag into a `move-major` job gated on `[release, verify]`, switch `${{ }}` interpolation inside `run:` blocks in `verify-action-bundle.yml` to `env:`, fix the false `dependabot.yml` comment, delete the dead oclif/npm leftovers (`package-lock.json` ×2, CLI `posttest`/`version` scripts, `.mocharc.json` flag, broken root `typecheck`/`clean` scripts), and correct the stale SECURITY.md / workflow header comments. Do **not** touch the release `release.yml` README-push/ruleset coupling or add `pnpm test` to the release until the test suite is actually green (P0-3, separate effort — telemetry, validation, and CLI mocha→vitest migration) and the branch-protection decisions (D1–D6) are made.

Note: test failures were read from CI run logs (run 46894156062), not reproduced locally in this worktree (no `node_modules` installed).
