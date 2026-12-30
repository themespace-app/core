const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktop", {
  openPage: (address) => void ipcRenderer.invoke("open-page", address),
});
