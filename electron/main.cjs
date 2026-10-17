const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { isTrustedRenderer, isSafeExternalUrl } = require('./security.cjs');
const entryPath = path.join(__dirname, '../dist/index.html');
const registerHandler = ipcMain.handle.bind(ipcMain);
ipcMain.handle = (channel, handler) => registerHandler(channel, (event, ...args) => {
  if (!event.senderFrame || event.senderFrame !== event.sender.mainFrame || !isTrustedRenderer(event.senderFrame.url, entryPath)) {
    throw new Error('Untrusted desktop request');
  }
  return handler(event, ...args);
});

ipcMain.handle('invoke-local-ai', async (_, body) => {
  try { return { data: await require('./localAiServer.cjs').invoke(body), error: null }; }
  catch (error) { return { data: null, error: { message: error.message } }; }
});

function getCfgPath() {
  return path.join(app.getPath('userData'), 'localAiConfig.json');
}

function readCfg() {
  try {
    const p = getCfgPath();
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {}
  return {};
}

function writeCfg(cfg) {
  fs.writeFileSync(getCfgPath(), JSON.stringify(cfg, null, 2));
}

// ─── Existing config IPC ──────────────────────────────────────────────────────

ipcMain.handle('get-local-ai-config', () => readCfg());

ipcMain.handle('set-local-ai-config', (_, cfg) => {
  const existing = readCfg();
  writeCfg({ ...existing, ...cfg });
});

// ─── Model management IPC ─────────────────────────────────────────────────────

ipcMain.handle('get-llama-status', () => {
  return require('./llamaManager.cjs').getStatus();
});

ipcMain.handle('download-llama', async (event) => {
  const lm = require('./llamaManager.cjs');
  lm.ensureDirs();
  if (lm.isLlamafileInstalled()) return { success: true, alreadyInstalled: true };

  await lm.downloadFile(lm.LLAMAFILE_URL, lm.llamafilePath(), (progress) => {
    try { event.sender.send('llama-progress', { type: 'llamafile', progress }); } catch {}
  });
  return { success: true };
});

ipcMain.handle('download-model', async (event, modelKey) => {
  const lm = require('./llamaManager.cjs');
  lm.ensureDirs();
  if (!lm.MODELS[modelKey]) throw new Error(`Unknown model key: ${modelKey}`);
  if (lm.isModelInstalled(modelKey)) return { success: true, alreadyInstalled: true };

  await lm.downloadFile(lm.MODELS[modelKey].url, lm.modelPath(modelKey), (progress) => {
    try { event.sender.send('llama-progress', { type: 'model', modelKey, progress }); } catch {}
  });
  return { success: true };
});

ipcMain.handle('delete-model', (_, modelKey) => {
  const lm = require('./llamaManager.cjs');
  const p = lm.modelPath(modelKey);
  if (fs.existsSync(p)) fs.unlinkSync(p);
  return { success: true };
});

ipcMain.handle('start-llama-server', async (event, modelKey) => {
  const lm = require('./llamaManager.cjs');
  await lm.startServer(modelKey);
  // Persist active model
  writeCfg({ ...readCfg(), activeModel: modelKey });
  return { success: true };
});

ipcMain.handle('stop-llama-server', () => {
  require('./llamaManager.cjs').stopServer();
  return { success: true };
});

// ─── Window ───────────────────────────────────────────────────────────────────

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
    title: 'Oval Office',
    icon: path.join(__dirname, '../public/favicon.ico'),
    show: false,
    backgroundColor: '#0a0a0a',
  });

  win.webContents.session.setPermissionRequestHandler((_, __, callback) => callback(false));
  win.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedRenderer(url, entryPath)) {
      event.preventDefault();
      if (isSafeExternalUrl(url)) shell.openExternal(url);
    }
  });
  win.loadFile(entryPath).catch(() => {
    require('electron').dialog.showErrorBox('Oval Office could not open', 'The game files are incomplete. Extract the entire download folder and try again.');
    app.quit();
  });
  win.once('ready-to-show', () => win.show());

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();

  // Auto-start llamafile if it was running last session
  const cfg = readCfg();
  if (cfg.backend !== 'ollama' && cfg.activeModel && cfg.autoStart !== false) {
    const lm = require('./llamaManager.cjs');
    if (lm.isLlamafileInstalled() && lm.isModelInstalled(cfg.activeModel)) {
      lm.startServer(cfg.activeModel).catch(e => {
        console.warn('[main] llamafile auto-start failed:', e.message);
      });
    }
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  try { require('./llamaManager.cjs').stopServer(); } catch {}
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
