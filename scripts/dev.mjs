import { spawn } from "node:child_process";

const isWindows = process.platform === "win32";
const viteBin = isWindows ? ".\\node_modules\\.bin\\vite.cmd" : "./node_modules/.bin/vite";
const electronBin = isWindows ? ".\\node_modules\\.bin\\electron.cmd" : "./node_modules/.bin/electron";
const devUrl = "http://127.0.0.1:5173";

const children = new Set();

function start(command, args, options = {}) {
  const child = spawn(command, args, {
    stdio: "inherit",
    shell: isWindows,
    ...options
  });
  children.add(child);
  child.on("exit", () => children.delete(child));
  return child;
}

function stopAll(code = 0) {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

async function waitForServer(url, timeoutMs = 30000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }
  throw new Error(`Timed out waiting for ${url}`);
}

process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));

const vite = start(viteBin, ["--host", "127.0.0.1"]);
vite.on("exit", (code) => stopAll(code ?? 0));

try {
  await waitForServer(devUrl);
  const electron = start(electronBin, ["."], {
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: devUrl
    }
  });
  electron.on("exit", (code) => stopAll(code ?? 0));
} catch (error) {
  console.error(error);
  stopAll(1);
}
