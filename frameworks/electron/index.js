"use strict";
const { join } = require("node:path");

const preload = join(__dirname, "preload.js");
let connected = false;

/** The app's own pages, and those a dev server has. */
function isOwn(address, isPackaged) {
  const { protocol, hostname } = new URL(address);
  if (protocol !== "http:" && protocol !== "https:") return true;
  return !isPackaged && ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}

/** Told what Chromium's colors mean, GNOME for one shows dark ones lighter than other apps' are. */
function showColorsAsWritten({ commandLine }) {
  const off = commandLine.getSwitchValue("disable-features");
  commandLine.appendSwitch("disable-features", [...(off ? [off] : []), "WaylandWpColorManagerV1"].join(","));
}

function connect({ name, allow, exactColors = true } = {}) {
  if (connected || process.platform !== "linux") return;
  const { app, ipcMain } = require("electron");
  if (exactColors) showColorsAsWritten(app);
  let native;
  try {
    native = require(`./native/linux-${process.arch}.node`);
  } catch (error) {
    // A theme isn't worth an app that doesn't start.
    console.warn(`ThemeSpace Hub is left out: ${error.message}`);
    return;
  }
  const link = native.link(name ?? app.getName(), app.isPackaged ? undefined : app.getAppPath());
  if (!link) return;
  connected = true;
  const may = allow ?? ((address) => isOwn(address, app.isPackaged));
  ipcMain.handle("themespace:ask", ({ sender, senderFrame }, request) => {
    if (!senderFrame || senderFrame !== sender.mainFrame || !may(senderFrame.url))
      throw new Error("This page isn't the app's own.");
    return link.answer(String(request));
  });
  const reach = (session) => {
    if (session.registerPreloadScript) session.registerPreloadScript({ type: "frame", filePath: preload });
    // Before Electron 35.
    else session.setPreloads([...session.getPreloads(), preload]);
  };
  if (app.isReady()) reach(require("electron").session.defaultSession);
  app.on("session-created", reach);
}

exports.connect = connect;
