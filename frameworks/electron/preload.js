"use strict";
const { contextBridge, ipcRenderer } = require("electron");

const ask = (request) => ipcRenderer.invoke("themespace:ask", request);
if (process.contextIsolated) contextBridge.exposeInMainWorld("themespaceHub", ask);
else globalThis.themespaceHub = ask;
