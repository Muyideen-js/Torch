const { app, BrowserWindow, ipcMain, screen } = require('electron');
const { spawn } = require('child_process');
const path = require('path');

const isDev = !app.isPackaged;

const pendingActions = new Map();
let mainWindow = null;
let overlayWindow = null;
let overlayDisplayListenerAttached = false;

function uuid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isWindows() {
  return process.platform === 'win32';
}

function startWindowsApp(target) {
  // `start` needs an empty title argument: start "" notepad
  return new Promise((resolve, reject) => {
    if (!isWindows()) return reject(new Error('Unsupported OS'));

    const child = spawn('cmd.exe', ['/c', 'start', '""', target], {
      windowsHide: true,
      shell: false
    });

    child.on('error', reject);
    // `start` returns immediately; treat spawn success as OK.
    child.on('spawn', () => resolve(true));
  });
}

function normalize(text) {
  return String(text || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function parseCommand(text) {
  const t = normalize(text);

  // Phase 1 allowlist: open apps via text
  const open = /^(open|launch|start)\s+(.+)$/.exec(t);
  if (open) {
    const appName = open[2].trim();
    if (appName === 'notepad') return { kind: 'open_app', target: 'notepad' };
    if (appName === 'calculator' || appName === 'calc')
      return { kind: 'open_app', target: 'calc' };
    if (appName === 'chrome' || appName === 'google chrome')
      return { kind: 'open_app', target: 'chrome' };
  }

  // Safety-first: explicitly deny common destructive intents for now
  const risky = /(shutdown|restart|reboot|format|delete|wipe|uninstall|kill)/.test(t);
  if (risky) return { kind: 'denied', reason: 'Destructive actions are blocked.' };

  return { kind: 'unsupported' };
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 760,
    backgroundColor: '#FFFFFF',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 14, y: 12 },
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs')
    }
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  }

  mainWindow.on('closed', () => {
    if (overlayWindow && !overlayWindow.isDestroyed()) overlayWindow.close();
    mainWindow = null;
  });

  // Auto-show floating button whenever the app is minimized manually.
  mainWindow.on('minimize', () => {
    if (!overlayWindow) createOverlayWindow();
    overlayWindow?.showInactive();
  });

  // Hide floating button when app is back on screen.
  mainWindow.on('restore', () => {
    overlayWindow?.hide();
  });
  mainWindow.on('show', () => {
    overlayWindow?.hide();
  });
  mainWindow.on('focus', () => {
    overlayWindow?.hide();
  });
}

function createOverlayWindow() {
  overlayWindow = new BrowserWindow({
    width: 68,
    height: 68,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    transparent: true,
    hasShadow: false,
    roundedCorners: true,
    backgroundColor: '#00000000',
    show: false,
    webPreferences: {
      contextIsolation: false,
      nodeIntegration: true
    }
  });

  const overlayHtml = `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Torch Overlay</title>
    <style>
      html, body { width:100%; height:100%; margin:0; background:transparent; overflow:hidden; }
      .wrap { width:100%; height:100%; display:grid; place-items:center; }
      button {
        width:58px; height:58px; border-radius:999px; border:1px solid #1f2a44;
        background:#0b1220; color:#e5e7eb; cursor:pointer;
        display:grid; place-items:center;
        font: 600 12px Inter, Segoe UI, sans-serif;
      }
      .mic {
        width:14px; height:18px; border-radius:999px; border:1.6px solid #dbeafe; position:relative;
      }
      .mic::after {
        content:''; position:absolute; left:50%; bottom:-6px; transform:translateX(-50%);
        width:10px; height:1.6px; background:#dbeafe; border-radius:2px;
      }
      button:hover { border-color:#3b82f6; background:#111827; }
      button:active { transform:scale(0.98); }
    </style>
  </head>
  <body>
    <div class="wrap">
      <button id="talk" title="Talk to Torch" aria-label="Talk to Torch"><span class="mic"></span></button>
    </div>
    <script>
      const { ipcRenderer } = require('electron');
      document.getElementById('talk').addEventListener('click', () => {
        ipcRenderer.invoke('torch:overlayPress');
      });
    </script>
  </body>
</html>`;

  overlayWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(overlayHtml)}`);
  overlayWindow.setAlwaysOnTop(true, 'screen-saver', 1);
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  const placeOverlayBottomRight = () => {
    if (!overlayWindow || overlayWindow.isDestroyed()) return;
    const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    const { x, y, width, height } = display.workArea;
    const ow = 68;
    const oh = 68;
    const margin = 18;
    overlayWindow.setBounds({
      x: x + width - ow - margin,
      y: y + height - oh - margin,
      width: ow,
      height: oh
    });
  };

  placeOverlayBottomRight();
  if (!overlayDisplayListenerAttached) {
    const reposition = () => placeOverlayBottomRight();
    screen.on('display-metrics-changed', reposition);
    screen.on('display-added', reposition);
    screen.on('display-removed', reposition);
    overlayDisplayListenerAttached = true;
  }

  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

app.whenReady().then(() => {
  createMainWindow();
  createOverlayWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
      createOverlayWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Minimal safety-minded bridge surface (expand later)
ipcMain.handle('torch:ping', async () => ({ ok: true, ts: Date.now() }));

ipcMain.handle('torch:runCommand', async (_evt, { text }) => {
  const parsed = parseCommand(text);

  if (parsed.kind === 'open_app') {
    try {
      await startWindowsApp(parsed.target);
      return {
        type: 'ok',
        message: `Done. Opened ${parsed.target === 'calc' ? 'Calculator' : parsed.target}.`
      };
    } catch (e) {
      return { type: 'error', message: `Failed to open app: ${e?.message || 'Unknown error'}` };
    }
  }

  if (parsed.kind === 'denied') {
    return { type: 'denied', message: parsed.reason };
  }

  // Future: confirmation flow placeholder (kept for safety architecture)
  return {
    type: 'unsupported',
    message: 'Not supported yet. Try: “Open Notepad”, “Open Calculator”, or “Open Chrome”.'
  };
});

ipcMain.handle('torch:confirmAction', async (_evt, { actionId }) => {
  const action = pendingActions.get(actionId);
  if (!action) return { type: 'error', message: 'That action expired.' };

  pendingActions.delete(actionId);
  try {
    if (action.kind === 'open_app') {
      await startWindowsApp(action.target);
      return { type: 'ok', message: `Done. Opened ${action.target}.` };
    }
    return { type: 'denied', message: 'Action blocked.' };
  } catch (e) {
    return { type: 'error', message: e?.message || 'Unknown error' };
  }
});

ipcMain.handle('torch:cancelAction', async (_evt, { actionId }) => {
  pendingActions.delete(actionId);
  return { type: 'ok', message: 'Cancelled.' };
});

ipcMain.handle('torch:minimizeToOverlay', async () => {
  if (!mainWindow) return { type: 'error', message: 'Main window is unavailable.' };
  if (!overlayWindow) createOverlayWindow();
  mainWindow.minimize();
  return { type: 'ok', message: 'Torch minimized. Floating button is ready.' };
});

ipcMain.handle('torch:overlayPress', async () => {
  if (!mainWindow) return { type: 'error', message: 'Main window is unavailable.' };
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  mainWindow.webContents.send('torch:overlay-trigger');
  return { type: 'ok', message: 'Listening requested.' };
});

