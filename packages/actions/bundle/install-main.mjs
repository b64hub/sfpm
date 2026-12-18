import {createRequire as ___createRequire} from 'node:module';
import {fileURLToPath as ___fileURLToPath} from 'node:url';
import {dirname as ___dirname_fn} from 'node:path';
const require = ___createRequire(import.meta.url);
const __filename = ___fileURLToPath(import.meta.url);
const __dirname = ___dirname_fn(__filename);
process.env.SF_DISABLE_LOG_FILE ??= 'true';
import {
  install
} from "./chunks/chunk-7B4JPU2K.mjs";
import "./chunks/chunk-DZZT4R2P.mjs";
import "./chunks/chunk-SZNJWE6U.mjs";
import "./chunks/chunk-GKRDSPBO.mjs";
import {
  parseInstallationKeys,
  require_core
} from "./chunks/chunk-NZ2P7LCL.mjs";
import "./chunks/chunk-KNVZZYOV.mjs";
import "./chunks/chunk-MU3IVWRN.mjs";
import {
  __toESM
} from "./chunks/chunk-4ZHSI3J6.mjs";

// src/install-main.ts
var core = __toESM(require_core(), 1);
try {
  const targetOrg = core.getInput("target-org", { required: true });
  const packagesInput = core.getInput("packages", { required: true });
  const packages = packagesInput.split(",").map((p) => p.trim()).filter(Boolean);
  const projectDir = core.getInput("project-dir") || void 0;
  const installationKeysInput = core.getInput("installation-keys") || "";
  const installationKeys = installationKeysInput ? parseInstallationKeys(installationKeysInput.split("\n").map((l) => l.trim()).filter(Boolean)) : void 0;
  for (const key of Object.values(installationKeys ?? {})) core.setSecret(key);
  const testLevel = core.getInput("test-level") || void 0;
  const origin = core.getInput("origin") || void 0;
  if (origin && origin !== "registry" && origin !== "local") {
    throw new Error(`Invalid origin "${origin}" \u2014 must be "registry" or "local"`);
  }
  const force = core.getInput("force") === "true";
  const includeDependencies = core.getInput("include-dependencies") !== "false";
  const regressionTest = core.getInput("regression-test") === "true";
  const result = await install({
    force,
    includeDependencies,
    installationKeys,
    origin,
    packages,
    projectDir,
    regressionTest,
    targetOrg,
    testLevel
  });
  if (!result.success) {
    process.exitCode = 1;
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  core.setFailed(message);
  process.exitCode = 1;
}
