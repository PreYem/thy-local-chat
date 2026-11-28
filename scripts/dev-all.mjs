#!/usr/bin/env node
// Runs the Windows dev server (vite, port 5173) and local SearXNG (port 4000)
// side by side in one command: `npm run dev-win+searxng`.
//
// Both children are spawned with inherited stdio so their logs interleave.
// Ctrl+C stops both. Exits with the first child's exit code if either dies on
// its own (e.g. vite --strictPort finds 5173 busy, or SearXNG fails to start).
import { spawn } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const VITE_PORT = 5173; // matches dev-win.bat / the "dev-win" script
const SEARXNG_PORT = 4000; // matches DEFAULT_PORT in scripts/searxng.mjs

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

console.log(`[thy] dev server: http://localhost:${VITE_PORT} (strict)`);
console.log(`[thy] searxng:    http://localhost:${SEARXNG_PORT}`);

run("vite", "node", [join(ROOT, "node_modules", "vite", "bin", "vite.js"), "--port", String(VITE_PORT), "--strictPort"]);
run("searxng", process.execPath, [join(ROOT, "scripts", "searxng.mjs")]);

process.on("SIGINT", stopAll);
process.on("SIGTERM", stopAll);
