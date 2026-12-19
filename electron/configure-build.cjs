const fs = require('fs');
const path = require('path');

const pkgPath = path.join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

pkg.main = 'electron/main.cjs';
pkg.description = 'Touzani Desktop';
pkg.build = {
  appId: 'com.touzani.desktop',
  productName: 'Touzani Desktop',
  forceCodeSigning: false,
  npmRebuild: false,
  directories: {
    output: 'release',
  },
  files: ['dist/**/*', 'electron/**/*', 'package.json'],
  win: {
    target: [{ target: 'portable', arch: ['x64'] }],
    signAndEditExecutable: false,
    artifactName: 'Touzani-Desktop-Portable-${version}.exe',
  },
};

fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
console.log('Configured package.json for portable x64 Windows Electron build (no signing, default icon).');
