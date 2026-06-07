const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("notebookWallpaper", {
  setWallpaper(dataUrl) {
    return ipcRenderer.invoke("wallpaper:set", dataUrl);
  },
});
