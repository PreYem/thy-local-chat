#!/usr/bin/env node
// Runs the Windows dev server (vite) and local SearXNG side by side in one
// command: double-click dev-win.bat, or `npm run dev:all`.
//
// Preferred ports: 5173 (vite) and 4000 (SearXNG). If a preferred port is
// already taken, the script moves that service to the next free port and
// prints the new URL, instead of dying on --strictPort. The two services
// never land on the same port.
//
// Both children are spawned with inherited stdio so their logs interleave.
// Ctrl+C stops both. Exits with the first child's exit code if either dies
// on its own (e.g. SearXNG fails to provision).
import { spawn } from "node:child_process";
import net from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const VITE_PORT = 5173; // matches dev-win.bat / the "dev-win" script
const SEARXNG_PORT = 4000; // matches DEFAULT_PORT in scripts/searxng.mjs
const MAX_PORT_ATTEMPTS = 50;

// On Windows, binding to one address does NOT conflict with a listener on a
// different address: a 127.0.0.1 probe succeeds even while another server
// holds 0.0.0.0 on the same port (verified empirically). So we probe BOTH the
// wildcard and the loopback address and treat either conflict as "taken".
// This catches wildcard listeners (other Vite/Next dev servers on 0.0.0.0)
// AND loopback-only listeners (e.g. SearXNG, which binds 127.0.0.1).
function tryBind(port, host) {
  return new Promise((resolveFree) => {
    const server = net.createServer();
    server.once("error", () => {
      server.close();
      resolveFree(false);
    });
    server.once("listening", () => {
      server.close(() => resolveFree(true));
    });
    server.listen(port, host);
  });
}

async function isPortFree(port) {
  for (const host of ["0.0.0.0", "127.0.0.1"]) {
    if (!(await tryBind(port, host))) {
      return false;
    }
  }
  return true;
}

// First free port at or above `preferred`, skipping ports already claimed by
// the other service. Null when no free port is found within MAX_PORT_ATTEMPTS.
async function findFreePort(preferred, taken) {
  let port = preferred;
  for (let attempt = 0; attempt < MAX_PORT_ATTEMPTS; attempt += 1) {
    if (!taken.has(port) && (await isPortFree(port))) {
      return port;
    }
    port += 1;
  }
  return null;
}

const children = [];
let exited = false;
function stopAll() {
  for (const child of children) {
    try {
      child.kill();
    } catch {
      /* already gone */
    }
  }
}

function run(name, command, commandArgs) {
  const child = spawn(command, commandArgs, { cwd: ROOT, stdio: "inherit" });
  child.on("error", (error) => {
    console.error(`[${name}] ERROR: ${error.message}`);
    stopAll();
    process.exit(1);
  });
  child.on("exit", (code) => {
    if (!exited) {
      exited = true;
      stopAll();
      process.exit(code ?? 1);
    }
  });
  children.push(child);
}

async function main() {
  const taken = new Set();

  const vitePort = await findFreePort(VITE_PORT, taken);
  if (vitePort === null) {
    console.error(
      `[thy] ERROR: no free port for the dev server (tried ${VITE_PORT}-${VITE_PORT + MAX_PORT_ATTEMPTS - 1}). Close the process using these ports and re-run.`,
    );
    process.exit(1);
  }
  taken.add(vitePort);

  const searxngPort = await findFreePort(SEARXNG_PORT, taken);
  if (searxngPort === null) {
    console.error(
      `[thy] ERROR: no free port for SearXNG (tried ${SEARXNG_PORT}-${SEARXNG_PORT + MAX_PORT_ATTEMPTS - 1}). Close the process using these ports and re-run.`,
    );
    process.exit(1);
  }
  taken.add(searxngPort);

  if (vitePort !== VITE_PORT) {
    console.log(`[thy] port ${VITE_PORT} is busy - dev server moves to ${vitePort}`);
  }
  if (searxngPort !== SEARXNG_PORT) {
    console.log(`[thy] port ${SEARXNG_PORT} is busy - SearXNG moves to ${searxngPort}`);
  }

  console.log(`[thy] dev server: http://localhost:${vitePort} (strict)`);
  console.log(`[thy] searxng:    http://localhost:${searxngPort}`);
  if (searxngPort !== SEARXNG_PORT) {
    console.log(
      `[thy] NOTE: SearXNG is not on ${SEARXNG_PORT} - set Settings > Web search > SearXNG URL to http://localhost:${searxngPort}`,
    );
  }

  run("vite", "node", [
    join(ROOT, "node_modules", "vite", "bin", "vite.js"),
    "--port",
    String(vitePort),
    "--strictPort",
  ]);
  run("searxng", process.execPath, [join(ROOT, "scripts", "searxng.mjs"), "--port", String(searxngPort)]);
}

main();

process.on("SIGINT", stopAll);
process.on("SIGTERM", stopAll);