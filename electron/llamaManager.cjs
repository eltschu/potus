/**
 * Manages the llamafile inference engine and GGUF model downloads.
 *
 * Storage layout in Electron userData:
 *   bin/llamafile.exe        — the inference engine (~45 MB)
 *   models/qwen25-3b.gguf    — light model (~2 GB)
 *   models/qwen25-14b.gguf   — quality model (~8.5 GB)
 *
 * llamafile exposes an OpenAI-compatible API at http://127.0.0.1:8081
 */

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const https = require('https');
const http = require('http');
const os = require('os');

const LLAMAFILE_VERSION = '0.9.3';
const LLAMAFILE_PORT = 8081;

const LLAMAFILE_URL =
  `https://github.com/Mozilla-Ocho/llamafile/releases/download/${LLAMAFILE_VERSION}/llamafile-${LLAMAFILE_VERSION}`;

const MODELS = {
  light: {
    key: 'light',
    label: 'Qwen 2.5 3B (Light)',
    description: '~2 GB · Fast, works on most PCs',
    filename: 'qwen25-3b.gguf',
    url: 'https://huggingface.co/bartowski/Qwen2.5-3B-Instruct-GGUF/resolve/main/Qwen2.5-3B-Instruct-Q4_K_M.gguf',
    sizeGB: 2.0,
    ctxSize: 8192,
  },
  quality: {
    key: 'quality',
    label: 'Qwen 2.5 14B (Quality)',
    description: '~8.5 GB · Excellent results, 16+ GB RAM recommended',
    filename: 'qwen25-14b.gguf',
    url: 'https://huggingface.co/bartowski/Qwen2.5-14B-Instruct-GGUF/resolve/main/Qwen2.5-14B-Instruct-Q4_K_M.gguf',
    sizeGB: 8.5,
    ctxSize: 8192,
  },
};

// ─── Path helpers ─────────────────────────────────────────────────────────────

let _userData = null;
function userData() {
  if (!_userData) {
    const { app } = require('electron');
    _userData = app.getPath('userData');
  }
  return _userData;
}
const binDir = () => path.join(userData(), 'bin');
const modelsDir = () => path.join(userData(), 'models');
const llamafilePath = () => path.join(binDir(), 'llamafile.exe');
const modelPath = (key) => path.join(modelsDir(), MODELS[key].filename);

function ensureDirs() {
  fs.mkdirSync(binDir(), { recursive: true });
  fs.mkdirSync(modelsDir(), { recursive: true });
}

const isLlamafileInstalled = () => fs.existsSync(llamafilePath());
const isModelInstalled = (key) => MODELS[key] && fs.existsSync(modelPath(key));

function getStatus() {
  return {
    llamaInstalled: isLlamafileInstalled(),
    models: {
      light: isModelInstalled('light'),
      quality: isModelInstalled('quality'),
    },
    running: !!llamaProcess,
    activeModel: activeModelKey,
  };
}

// ─── Download with redirect following ────────────────────────────────────────

function downloadFile(url, destPath, onProgress) {
  return new Promise((resolve, reject) => {
    const tmpPath = destPath + '.download';

    function doRequest(urlStr, hops) {
      if (hops > 12) { reject(new Error('Too many redirects')); return; }
      let urlObj;
      try { urlObj = new URL(urlStr); } catch (e) { reject(e); return; }

      const mod = urlObj.protocol === 'https:' ? https : http;
      const req = mod.get({
        hostname: urlObj.hostname,
        port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
        path: urlObj.pathname + urlObj.search,
        headers: { 'User-Agent': 'OvalOffice/1.0' },
      }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          doRequest(res.headers.location, hops + 1);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode} for ${urlStr}`));
          return;
        }

        const total = parseInt(res.headers['content-length'] || '0');
        let downloaded = 0;
        const stream = fs.createWriteStream(tmpPath);

        res.on('data', (chunk) => {
          downloaded += chunk.length;
          stream.write(chunk);
          if (onProgress && total > 0) onProgress(downloaded / total, downloaded, total);
        });

        res.on('end', () => {
          stream.close((err) => {
            if (err) { reject(err); return; }
            try {
              if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
              fs.renameSync(tmpPath, destPath);
              resolve();
            } catch (e) { reject(e); }
          });
        });

        res.on('error', (err) => {
          stream.destroy();
          try { fs.unlinkSync(tmpPath); } catch {}
          reject(err);
        });
      });

      req.on('error', (err) => {
        try { fs.unlinkSync(tmpPath); } catch {}
        reject(err);
      });
    }

    doRequest(url, 0);
  });
}

// ─── llamafile process ────────────────────────────────────────────────────────

let llamaProcess = null;
let activeModelKey = null;
let _serverReady = false;

function waitForServer(timeout) {
  const deadline = Date.now() + (timeout || 90000);
  return new Promise((resolve, reject) => {
    function poll() {
      if (Date.now() > deadline) { reject(new Error('llamafile did not start within 90 s')); return; }
      const req = http.get(`http://127.0.0.1:${LLAMAFILE_PORT}/health`, (res) => {
        if (res.statusCode === 200) { resolve(); } else { setTimeout(poll, 1500); }
        res.resume();
      });
      req.setTimeout(1500, () => { req.destroy(); setTimeout(poll, 1500); });
      req.on('error', () => setTimeout(poll, 1500));
    }
    poll();
  });
}

async function startServer(modelKey, onLog) {
  if (!isLlamafileInstalled()) throw new Error('llamafile not installed. Download it first.');
  if (!isModelInstalled(modelKey)) throw new Error(`Model "${modelKey}" not downloaded yet.`);

  stopServer();

  const model = MODELS[modelKey];
  const threads = Math.max(2, os.cpus().length - 2);

  llamaProcess = spawn(llamafilePath(), [
    '--model', modelPath(modelKey),
    '--host', '127.0.0.1',
    '--port', String(LLAMAFILE_PORT),
    '--ctx-size', String(model.ctxSize),
    '--threads', String(threads),
    '-ngl', '0',
    '--nobrowser',
    '-fa',
  ], { windowsHide: true });

  activeModelKey = modelKey;
  _serverReady = false;

  if (onLog) {
    llamaProcess.stdout.on('data', d => onLog(d.toString()));
    llamaProcess.stderr.on('data', d => onLog(d.toString()));
  }

  llamaProcess.on('error', (err) => {
    console.error('[llamaManager] spawn error:', err.message);
    llamaProcess = null; activeModelKey = null; _serverReady = false;
  });
  llamaProcess.on('exit', (code) => {
    console.log(`[llamaManager] llamafile exited (code ${code})`);
    llamaProcess = null; activeModelKey = null; _serverReady = false;
  });

  await waitForServer(90000);
  _serverReady = true;
}

function stopServer() {
  if (llamaProcess) {
    try { llamaProcess.kill('SIGTERM'); } catch {}
    llamaProcess = null;
    activeModelKey = null;
    _serverReady = false;
  }
}

module.exports = {
  MODELS,
  LLAMAFILE_PORT,
  LLAMAFILE_URL,
  getStatus,
  isLlamafileInstalled,
  isModelInstalled,
  llamafilePath,
  modelPath,
  ensureDirs,
  downloadFile,
  startServer,
  stopServer,
  isServerReady: () => _serverReady,
};
