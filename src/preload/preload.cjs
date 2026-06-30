const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("dialogueApi", {
  openFile: () => ipcRenderer.invoke("dialogue:open-file"),
  saveFile: (payload) => ipcRenderer.invoke("dialogue:save-file", payload),
  writeClipboard: (text) => ipcRenderer.invoke("clipboard:write-text", text)
});
