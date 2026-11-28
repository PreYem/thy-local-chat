#!/usr/bin/env node
// Provisions and runs a local SearXNG instance for ThyLocalChat - no Docker.
//
// The first run downloads a pinned SearXNG source tarball into the gitignored
// `searxng-local/` folder, builds an isolated Python venv with a pinned Python
// version via `uv`, installs the pinned requirements, writes a local
// settings.yml (JSON API + CORS enabled), and starts the server on an uncommon
// port. Later runs reuse what already exists, so there is no system-Python or
// package-version juggling.
//
// Usage:
//   npm run searxng                 provision if needed, then run (foreground)
//   npm run searxng:setup           provision only
//   node scripts/searxng.mjs --port 4000 --dir searxng-local --force
//
// Requirements: Node 20+, `uv` (https://docs.astral.sh/uv/), and `tar`
// (built into Windows 10+, macOS and Linux). The first run needs network access
// to download the pinned source.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createWriteStream, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Pinned so every clone provisions the exact same SearXNG tree.
const SOURCE_COMMIT = "b5605b8f2fa2591108ab8e3f4fc16e88f7d66fe4";
const SOURCE_VERSION = "2026.11.26+b5605b8";
const PYTHON_VERSION = "3.12";
const DEFAULT_PORT = 4000;
const IS_WINDOWS = process.platform === "win32";

const args = process.argv.slice(2);
function argValue(name) {
  const index = args.indexOf(name);
  return index >= 0 && index + 1 < args.length ? args[index + 1] : "";
}

if (args.includes("--help") || args.includes("-h")) {
  console.log(
    [
      "Local SearXNG for ThyLocalChat (no Docker).",
      "",
      "  npm run searxng            provision if needed, then run",
      "  npm run searxng:setup      provision only",
      "",
      "Flags:",
      "  --port <n>    listen port (default 4000)",
      "  --dir <path>  runtime folder (default searxng-local)",
      "  --force       recreate the Python venv and reinstall packages",
      "  --setup       provision only, do not start the server",
      "  --optional    never fail (used by npm install); warn and exit 0",
    ].join("\n"),
  );
  process.exit(0);
}

const setupOnly = args.includes("--setup");
const force = args.includes("--force");
const optional = args.includes("--optional");
const port = Number(argValue("--port") || DEFAULT_PORT);
const dir = resolve(ROOT, argValue("--dir") || "searxng-local");

function log(message) {
  console.log(`[searxng] ${message}`);
}

// Throws so the top-level handler can either exit hard or, in postinstall mode
// (--optional), warn and let `npm install` succeed.
function fail(message) {
  throw new Error(message);
}

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, { stdio: "inherit", ...options });
  if (result.error) {
    fail(`${command} could not run: ${result.error.message}`);
  }
  if (result.status !== 0) {
    fail(`${command} exited with code ${result.status}`);
  }
}

function hasCommand(command) {
  const result = spawnSync(command, ["--version"], { stdio: "ignore" });
  return result.status === 0;
}

function venvPython() {
  return IS_WINDOWS ? join(dir, ".venv", "Scripts", "python.exe") : join(dir, ".venv", "bin", "python");
}

function requirementsHash() {
  const file = join(dir, "requirements.txt");
  return existsSync(file) ? createHash("sha256").update(readFileSync(file)).digest("hex") : "";
}

function pythonVersion(python) {
  const result = spawnSync(python, ["--version"], { encoding: "utf8" });
  const text = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  return text.replace(/^Python\s+/i, "") || PYTHON_VERSION;
}

// SearXNG ships a few dev-only templates whose names contain ":" (e.g.
// ".../searxng.conf:socket"), which Windows cannot create. They live under
// utils/, which the runtime never imports, so we skip that folder entirely.
function patchWindowsSupport() {
  if (!IS_WINDOWS) {
    return;
  }
  const file = join(dir, "searx", "valkeydb.py");
  if (!existsSync(file)) {
    return;
  }
  let source = readFileSync(file, "utf8");
  let changed = false;
  if (source.includes("\nimport pwd\n")) {
    source = source.replace(
      "\nimport pwd\n",
      "\ntry:\n    import pwd\nexcept ImportError:  # Windows: pwd is Unix-only (used only in a log line)\n    pwd = None\n",
    );
    changed = true;
  }
  const usage = `        _pw = pwd.getpwuid(os.getuid())
        logger.exception("[%s (%s)] can't connect valkey DB ...", _pw.pw_name, _pw.pw_uid)`;
  if (source.includes(usage)) {
    source = source.replace(
      usage,
      `        if pwd is not None:
            _pw = pwd.getpwuid(os.getuid())
            logger.exception("[%s (%s)] can't connect valkey DB ...", _pw.pw_name, _pw.pw_uid)
        else:
            logger.exception("can't connect valkey DB ...")`,
    );
    changed = true;
  }
  if (changed) {
    writeFileSync(file, source);
    log("applied Windows compatibility patch to searx/valkeydb.py");
  }
}

// The tarball has no .git, so SearXNG's version probe would log scary "not a
// git repository" errors. A frozen version file makes the version deterministic
// and skips the probe. The limiter.toml copy silences a missing-config warning
// (the limiter itself stays disabled in settings.yml).
function prepareRuntimeFiles() {
  patchWindowsSupport();
  const frozen = join(dir, "searx", "version_frozen.py");
  if (!existsSync(frozen)) {
    const content = [
      "# SPDX-License-Identifier: AGPL-3.0-or-later",
      "# pylint: disable=missing-module-docstring",
      `VERSION_STRING = "${SOURCE_VERSION}"`,
      `VERSION_TAG = "${SOURCE_VERSION}"`,
      `DOCKER_TAG = "${SOURCE_VERSION.replace("+", "-")}"`,
      'GIT_URL = "https://github.com/searxng/searxng"',
      'GIT_BRANCH = "master"',
      "",
    ].join("\n");
    writeFileSync(frozen, content);
  }
  const limiter = join(dir, "limiter.toml");
  const limiterSource = join(dir, "searx", "limiter.toml");
  if (!existsSync(limiter) && existsSync(limiterSource)) {
    writeFileSync(limiter, readFileSync(limiterSource));
  }
}

async function ensureSource() {
  if (existsSync(join(dir, "searx", "webapp.py"))) {
    log("SearXNG source already present");
    return;
  }
  mkdirSync(dir, { recursive: true });
  const archive = join(dir, ".searxng-source.tar.gz");
  const url = `https://github.com/searxng/searxng/archive/${SOURCE_COMMIT}.tar.gz`;
  log(`downloading pinned SearXNG source (${SOURCE_COMMIT.slice(0, 7)})...`);
  const response = await fetch(url);
  if (!response.ok || response.body === null) {
    fail(`download failed (HTTP ${response.status}) from ${url}`);
  }
  await pipeline(Readable.fromWeb(response.body), createWriteStream(archive));
  log("extracting source...");
  run("tar", ["-xzf", archive, "-C", dir, "--strip-components=1", "--exclude=*/utils", "--exclude=*/utils/*"]);
  rmSync(archive, { force: true });
  log("source ready");
}

async function ensureVenv() {
  const python = venvPython();
  if (!existsSync(python) || force) {
    if (!hasCommand("uv")) {
      fail(
        "`uv` is required but was not found. Install it (https://docs.astral.sh/uv/) - e.g. `winget install astral-sh.uv` - then re-run.",
      );
    }
    log(`creating isolated Python ${PYTHON_VERSION} venv with uv...`);
    const venvArgs = ["venv", "--python", PYTHON_VERSION];
    if (force) {
      venvArgs.push("--clear");
    }
    venvArgs.push(join(dir, ".venv"));
    run("uv", venvArgs);
  } else {
    log("Python venv already present");
  }

  const stampFile = join(dir, ".venv", ".thy-searxng.json");
  let stamp = {};
  try {
    stamp = JSON.parse(readFileSync(stampFile, "utf8"));
  } catch {
    stamp = {};
  }
  const hash = requirementsHash();
  const actualPython = pythonVersion(python);
  const needsInstall =
    force ||
    !existsSync(python) ||
    stamp.commit !== SOURCE_COMMIT ||
    stamp.requirements !== hash ||
    stamp.python !== actualPython;
  if (needsInstall) {
    if (!hasCommand("uv")) {
      fail("`uv` is required but was not found. Install it from https://docs.astral.sh/uv/ and re-run.");
    }
    log("installing pinned Python packages with uv...");
    run("uv", ["pip", "install", "--python", python, "-r", join(dir, "requirements.txt")]);
    writeFileSync(
      stampFile,
      JSON.stringify({ commit: SOURCE_COMMIT, python: actualPython, requirements: hash }, null, 2),
    );
  } else {
    log("Python packages already installed");
  }
}

function writeSettings() {
  const templatePath = join(ROOT, "scripts", "searxng-settings.yml");
  if (!existsSync(templatePath)) {
    fail("missing settings template: scripts/searxng-settings.yml");
  }
  const secret = createHash("sha256").update(`${ROOT}|${SOURCE_COMMIT}|local-searxng`).digest("hex").slice(0, 32);
  const template = readFileSync(templatePath, "utf8");
  const settings = template.replaceAll("__PORT__", String(port)).replaceAll("__SECRET__", secret);
  writeFileSync(join(dir, "settings.yml"), settings);
  log(`wrote settings.yml (port ${port})`);
}

function start() {
  log(`starting SearXNG at http://localhost:${port}`);
  log(`JSON API: http://localhost:${port}/search?format=json&q=test`);
  log("In ThyLocalChat: Settings > Web search > pick SearXNG and use that URL.");
  const child = spawn(venvPython(), ["-m", "searx.webapp"], {
    cwd: dir,
    env: { ...process.env, SEARXNG_SETTINGS_PATH: join(dir, "settings.yml") },
    stdio: "inherit",
  });
  const stop = () => {
    try {
      child.kill();
    } catch {
      /* already gone */
    }
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  child.on("error", (error) => {
    console.error(`[searxng] ERROR: could not start SearXNG: ${error.message}`);
    process.exit(1);
  });
  child.on("exit", (code) => process.exit(code ?? 0));
}

async function main() {
  if (process.env.THY_SKIP_SEARXNG_SETUP) {
    log("skipped (THY_SKIP_SEARXNG_SETUP is set)");
    return;
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    fail(`invalid port: ${port}`);
  }
  await ensureSource();
  prepareRuntimeFiles();
  await ensureVenv();
  writeSettings();
  if (setupOnly) {
    log("setup complete. Start it with `npm run searxng`.");
    return;
  }
  start();
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  if (optional && setupOnly) {
    console.warn(`[searxng] setup skipped: ${message}`);
    console.warn("[searxng] Run `npm run searxng:setup` once the issue is resolved.");
    process.exit(0);
  }
  console.error(`[searxng] ERROR: ${message}`);
  process.exit(1);
});
