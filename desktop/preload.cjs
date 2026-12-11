const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('zkRuntime', Object.freeze({
  getStatus: () => ipcRenderer.invoke('zk-runtime:status'),
  getAccount: () => ipcRenderer.invoke('zk-runtime:account'),
  getVersions: () => ipcRenderer.invoke('zk-runtime:versions'),
  getWorlds: (profile) => ipcRenderer.invoke('zk-runtime:worlds', profile),
  setLaunchAtStartup: (enabled) => ipcRenderer.invoke('zk-runtime:set-startup', Boolean(enabled)),
  signIn: () => ipcRenderer.invoke('zk-runtime:sign-in'),
  signOut: () => ipcRenderer.invoke('zk-runtime:sign-out'),
  prepareInstallation: (profile) => ipcRenderer.invoke('zk-runtime:prepare-installation', profile),
  launchGame: (request) => ipcRenderer.invoke('zk-runtime:launch', request),
  openGameFolder: (profile, section) => ipcRenderer.invoke('zk-runtime:open-game-folder', profile, section),
  stopGame: () => ipcRenderer.invoke('zk-runtime:stop-game'),
  onEvent: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = (_event, payload) => listener(payload);
    ipcRenderer.on('zk-runtime:event', handler);
    return () => ipcRenderer.removeListener('zk-runtime:event', handler);
  },
}));
