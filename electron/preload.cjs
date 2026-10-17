const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('__ELECTRON__', true);

contextBridge.exposeInMainWorld('electronAPI', {
  invokeLocalAI: (body) => ipcRenderer.invoke('invoke-local-ai', body),
  getLocalAiConfig: () => ipcRenderer.invoke('get-local-ai-config'),
  setLocalAiConfig: (cfg) => ipcRenderer.invoke('set-local-ai-config', cfg),

  // Local AI model management
  getLlamaStatus: () => ipcRenderer.invoke('get-llama-status'),
  downloadLlama: () => ipcRenderer.invoke('download-llama'),
  downloadModel: (modelKey) => ipcRenderer.invoke('download-model', modelKey),
  deleteModel: (modelKey) => ipcRenderer.invoke('delete-model', modelKey),
  startLlamaServer: (modelKey) => ipcRenderer.invoke('start-llama-server', modelKey),
  stopLlamaServer: () => ipcRenderer.invoke('stop-llama-server'),

  // Progress/log events (returns unsubscribe fn)
  onLlamaProgress: (cb) => {
    const handler = (_, data) => cb(data);
    ipcRenderer.on('llama-progress', handler);
    return () => ipcRenderer.removeListener('llama-progress', handler);
  },
});
