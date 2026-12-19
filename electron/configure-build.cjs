const fs = require('fs');
const path = require('path');

const pkgPath = path.join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

pkg.main = 'electron/main.cjs';
pkg.description = 'Touzani Desktop — Arabic RTL task manager with background tray alarms';
pkg.build = {
  appId: 'com.touzani.desktop',
  productName: 'Touzani Desktop',
  directories: {
    output: 'release',
  },
  files: ['dist/**/*', 'electron/**/*', 'public/pwa-512x512.png', 'package.json'],
  win: {
    target: ['nsis'],
    icon: 'public/pwa-512x512.png',
    artifactName: 'Touzani-Desktop-Setup-${version}.exe',
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'Touzani Desktop',
  },
};

fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
console.log('Configured package.json for Electron Windows (.exe) build.');
