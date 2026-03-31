const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('torch', {
  ping: () => ipcRenderer.invoke('torch:ping'),
  runCommand: (text) => ipcRenderer.invoke('torch:runCommand', { text }),
  confirmAction: (actionId) => ipcRenderer.invoke('torch:confirmAction', { actionId }),
  cancelAction: (actionId) => ipcRenderer.invoke('torch:cancelAction', { actionId }),
  minimizeToOverlay: () => ipcRenderer.invoke('torch:minimizeToOverlay'),
  onOverlayTrigger: (cb) => {
    const handler = () => cb?.();
    ipcRenderer.on('torch:overlay-trigger', handler);
    return () => ipcRenderer.removeListener('torch:overlay-trigger', handler);
  }
});

