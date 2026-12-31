import { join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { connect } from "@themespace/electron";
import { app, BrowserWindow, ipcMain, net, protocol, shell } from "electron";

const here = fileURLToPath(new URL(".", import.meta.url));

// Electron advises against `file://`. Being "standard" is what gives the page `localStorage`,
// where the panel keeps the person's theme.
protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// The themes in the panel are in the person's other apps too.
connect({ name: "Notebook" });

// The page can ask for any address, so only ThemeSpace's own pages open.
ipcMain.handle("open-page", (_, address) => {
  if (new URL(address).origin === "https://themespace.app") return shell.openExternal(address);
});

// Not awaited: Electron isn't ready until this file is done.
app.whenReady().then(async () => {
  protocol.handle("app", ({ url }) => {
    // A URL's path can't climb out of its root.
    const path = normalize(decodeURIComponent(new URL(url).pathname));
    return net.fetch(pathToFileURL(join(here, "dist", path)).href);
  });
  const window = new BrowserWindow({
    width: 1100,
    height: 900,
    webPreferences: { preload: join(here, "preload.cjs"), contextIsolation: true, nodeIntegration: false },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  await window.loadURL("app://notebook/index.html");
});
