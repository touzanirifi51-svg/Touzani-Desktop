const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('touzaniDesktop', {
  isDesktop: true,
  getSettings: () => ipcRenderer.invoke('touzani:get-settings'),
  setBackgroundMode: (enabled) => ipcRenderer.invoke('touzani:set-background', Boolean(enabled)),
  setAutoStart: (enabled) => ipcRenderer.invoke('touzani:set-autostart', Boolean(enabled)),
  dismissPrompt: () => ipcRenderer.invoke('touzani:dismiss-prompt'),
  showNotification: (title, body) =>
    ipcRenderer.invoke('touzani:show-notification', { title, body }),
});
