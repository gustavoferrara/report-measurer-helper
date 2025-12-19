const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('overlayControls', {
  close: () => ipcRenderer.send('overlay-close')
});
