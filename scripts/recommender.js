// Sets up and starts the Python recommender (Recommender/embed_service.py) on Windows, macOS and Linux.
//   node scripts/recommender.js setup   -> creates Recommender/venv and installs requirements.txt
//   node scripts/recommender.js start   -> runs uvicorn on port 8001 (or RECOMMENDER_PORT)
const { spawnSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const recDir = path.join(__dirname, '..', 'Recommender');
const venvDir = path.join(recDir, 'venv');
const isWin = process.platform === 'win32';
const venvPython = path.join(venvDir, isWin ? 'Scripts' : 'bin', isWin ? 'python.exe' : 'python');

// PyTorch (needed by sentence-transformers) supports these Python versions
const SUPPORTED = ['3.12', '3.11', '3.10'];

// finds a supported Python: $PYTHON first, then the Windows "py" launcher, then python3.x / python3 / python
const findPython = () => {
  const candidates = [];
  if (process.env.PYTHON) candidates.push([process.env.PYTHON]);
  if (isWin) SUPPORTED.forEach((v) => candidates.push(['py', `-${v}`]));
  SUPPORTED.forEach((v) => candidates.push([`python${v}`]));
  candidates.push(['python3'], ['python']);

  for (const [cmd, ...args] of candidates) {
    const r = spawnSync(cmd, [...args, '-c', 'import sys; print("%d.%d" % sys.version_info[:2])'], { encoding: 'utf8' });
    if (r.status === 0 && SUPPORTED.includes(r.stdout.trim())) return [cmd, ...args];
  }
  return null;
};

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit', cwd: recDir });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

const setup = () => {
  if (!fs.existsSync(venvPython)) {
    const python = findPython();
    if (!python) {
      console.error(`[rec] No supported Python found (need ${SUPPORTED.join(', ')}). Install one, or set PYTHON to its path.`);
      process.exit(1);
    }
    console.log(`[rec] creating Recommender/venv with: ${python.join(' ')}`);
    run(python[0], [...python.slice(1), '-m', 'venv', venvDir]);
  }
  run(venvPython, ['-m', 'pip', 'install', '--upgrade', 'pip']);
  run(venvPython, ['-m', 'pip', 'install', '-r', 'requirements.txt']);
  console.log('[rec] setup done');
};

const start = () => {
  if (!fs.existsSync(venvPython)) {
    console.error('[rec] Recommender is not set up yet: run "npm run setup:rec" once. API and frontend keep running.');
    process.exit(1);
  }
  const port = process.env.RECOMMENDER_PORT || '8001';
  const child = spawn(venvPython, ['-m', 'uvicorn', 'embed_service:app', '--port', port], { stdio: 'inherit', cwd: recDir });
  child.on('exit', (code) => process.exit(code ?? 0));
  ['SIGINT', 'SIGTERM'].forEach((sig) => process.on(sig, () => child.kill(sig)));
};

const command = process.argv[2];
if (command === 'setup') setup();
else if (command === 'start') start();
else {
  console.error('usage: node scripts/recommender.js <setup|start>');
  process.exit(1);
}
