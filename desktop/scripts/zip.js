// Versão portátil: zip da pasta do programa
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const v = require('../package.json').version;
const dist = path.join(__dirname, '..', 'dist');
const out = path.join(dist, `Laplace-Reader-Portatil-${v}.zip`);
fs.rmSync(out, { force: true });
fs.rmSync(path.join(dist, 'Laplace Reader'), { recursive: true, force: true });
fs.cpSync(path.join(dist, 'win-unpacked'), path.join(dist, 'Laplace Reader'), { recursive: true });
execFileSync('zip', ['-r', '-9', '-q', out, 'Laplace Reader'], { cwd: dist });
fs.rmSync(path.join(dist, 'Laplace Reader'), { recursive: true, force: true });
console.log('zip:', out);
