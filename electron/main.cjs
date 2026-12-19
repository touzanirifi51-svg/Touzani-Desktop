const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const CONFIG_PATH = path.join(app.getPath('userData'), 'touzani-desktop-settings.json');

function loadSettings() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const data = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
      return {
        runInBackground: data.runInBackground !== false,
        autoStart: Boolean(data.autoStart),
        askedPermission: Boolean(data.askedPermission),
      };
    }
  } catch {
    // Fallback to defaults.
  }
  return {
    runInBackground: true,
    autoStart: false,
    askedPermission: false,
  };
}

function saveSettings(settings) {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(settings, null, 2), 'utf8');
  } catch {
    // Ignore write errors safely.
  }
}

let mainWindow = null;
let tray = null;
let isQuitting = false;
let settings = loadSettings();

// Ensure only a single background instance runs at a time
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function getAppIcon() {
  const iconPng = path.join(__dirname, '..', 'dist', 'pwa-192x192.png');
  if (fs.existsSync(iconPng)) {
    return nativeImage.createFromPath(iconPng);
  }
  const publicPng = path.join(__dirname, '..', 'public', 'pwa-192x192.png');
  if (fs.existsSync(publicPng)) {
    return nativeImage.createFromPath(publicPng);
  }
  return undefined;
}

function applyAutoStart(enabled) {
  settings.autoStart = Boolean(enabled);
  saveSettings(settings);
  app.setLoginItemSettings({
    openAtLogin: settings.autoStart,
    openAsHidden: true,
  });
  updateTrayMenu();
}

function updateTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    {
      label: 'فتح Touzani Desktop',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'العمل في الخلفية عند الإغلاق',
      type: 'checkbox',
      checked: settings.runInBackground,
      click: (item) => {
        settings.runInBackground = item.checked;
        saveSettings(settings);
      },
    },
    {
      label: 'التشغيل التلقائي مع ويندوز',
      type: 'checkbox',
      checked: settings.autoStart,
      click: (item) => {
        applyAutoStart(item.checked);
      },
    },
    { type: 'separator' },
    {
      label: 'خروج نهائي',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function createWindow() {
  const icon = getAppIcon();

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: 'Touzani Desktop',
    icon,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  const devUrl = process.env.TOUZANI_DEV_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    const startHidden = process.argv.includes('--hidden') || (settings.autoStart && app.getLoginItemSettings().wasOpenedAsHidden);
    if (!startHidden) {
      mainWindow.show();
    }
  });

  // Hide to Windows System Tray when user presses X if background mode is allowed
  mainWindow.on('close', (event) => {
    if (!isQuitting && settings.runInBackground) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTray() {
  const icon = getAppIcon();
  if (!icon) return;

  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('Touzani Desktop — يعمل في الخلفية');
  updateTrayMenu();

  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

ipcMain.handle('touzani:get-settings', () => ({ ...settings }));

ipcMain.handle('touzani:set-background', (_event, enabled) => {
  settings.runInBackground = Boolean(enabled);
  settings.askedPermission = true;
  saveSettings(settings);
  updateTrayMenu();
  return { ...settings };
});

ipcMain.handle('touzani:set-autostart', (_event, enabled) => {
  settings.askedPermission = true;
  applyAutoStart(Boolean(enabled));
  return { ...settings };
});

ipcMain.handle('touzani:dismiss-prompt', () => {
  settings.askedPermission = true;
  saveSettings(settings);
  return { ...settings };
});

ipcMain.handle('touzani:show-notification', (_event, payload) => {
  if (!Notification.isSupported()) return false;
  const note = new Notification({
    title: String(payload?.title || 'Touzani Desktop'),
    body: String(payload?.body || ''),
    icon: getAppIcon(),
  });
  note.on('click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
  note.show();
  return true;
});

app.whenReady().then(() => {
  app.setAppUserModelId('com.touzani.desktop');
  createWindow();
  createTray();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (!settings.runInBackground && process.platform !== 'darwin') {
    app.quit();
  }
});
