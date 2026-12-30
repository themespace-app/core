/**
 * Runs a command where no one can see it or be disturbed by it: on a display of its own, with
 * its own home, settings and session bus. Whatever it leaves running is stopped.
 *   node hidden.mjs node check.mjs
 * The Tauri app uses this one too.
 */
import { spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const home = mkdtempSync(join(tmpdir(), "ts-app-"));
const folders = { XDG_CONFIG_HOME: "config", XDG_CACHE_HOME: "cache", XDG_DATA_HOME: "data", XDG_STATE_HOME: "state", XDG_RUNTIME_DIR: "run", TMPDIR: "tmp" };
for (const name of [...Object.values(folders), "bin"]) mkdirSync(join(home, name), { mode: 0o700 });
// Links open with this on Linux. It writes them down where a browser would have opened.
for (const name of ["xdg-open", "gio"]) {
  writeFileSync(join(home, "bin", name), `#!/bin/sh\nprintf '%s\\n' "$@" >> "$HOME/opened"\n`);
  chmodSync(join(home, "bin", name), 0o755);
}
// Nothing else is passed on: the person's Wayland socket is in their runtime folder.
const env = {
  PATH: `${join(home, "bin")}:${process.env.PATH}`,
  LANG: "C.UTF-8",
  HOME: home,
  CHECK: process.env.CHECK,
  GDK_BACKEND: "x11",
  XDG_SESSION_TYPE: "x11",
  GSETTINGS_BACKEND: "memory",
  ...Object.fromEntries(Object.entries(folders).map(([name, folder]) => [name, join(home, folder)])),
};

// The computer's own bus settings would start its portals and keyrings here.
const bus = join(home, "run/bus.conf");
writeFileSync(
  bus,
  `<busconfig><type>session</type><listen>unix:dir=${join(home, "run")}</listen>
  <policy context="default"><allow send_destination="*"/><allow receive_sender="*"/><allow own="*"/></policy></busconfig>`,
);

/** Everything started from here has this home. */
function stop() {
  for (const pid of readdirSync("/proc").filter((name) => /^\d+$/.test(name)))
    try {
      if (readFileSync(`/proc/${pid}/environ`, "utf8").split("\0").includes(`HOME=${home}`)) process.kill(+pid, "SIGKILL");
    } catch {
      // It ended, or it's someone else's.
    }
}
const quit = (code) => {
  stop();
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  process.exit(code);
};
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => quit(1));

// It finds a free number itself, and no one can reach it over the network.
const screen = spawn("Xvnc", ["-displayfd", "3", "-SecurityTypes", "None", "-localhost", "-rfbport", "-1", "-rfbunixpath", join(home, "run/vnc"), "-geometry", "1200x1000"], {
  env,
  stdio: ["ignore", "ignore", "pipe", "pipe"],
});
let said = "";
screen.stderr.on("data", (text) => (said += text));
screen.on("error", (error) => (console.error(String(error)), quit(1)));
screen.on("exit", () => (console.error(`Xvnc stopped:\n${said}`), quit(1)));
const number = await new Promise((ready) => screen.stdio[3].once("data", (text) => ready(String(text).trim())));
if (!existsSync(`/tmp/.X11-unix/X${number}`)) throw new Error("The hidden display isn't there.");

const [command, ...rest] = process.argv.slice(2);
const child = spawn("dbus-run-session", ["--config-file", bus, "--", command, ...rest], { env: { ...env, DISPLAY: `:${number}` }, stdio: "inherit" });
child.on("exit", (code) => quit(code ?? 1));
setTimeout(() => (console.error("It took more than 5 minutes."), quit(1)), 300_000);
