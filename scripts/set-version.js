const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const rawArg = args.find(a => a !== '--check');

const pkgPath = path.join(root, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const ver = String(rawArg || pkg.version || '').replace(/^v/, '').trim();

if (!/^\d+\.\d+\.\d+$/.test(ver)) {
  console.error(`Invalid semver version "${ver}". Expected MAJOR.MINOR.PATCH (e.g. 1.1.0).`);
  process.exit(1);
}

const [maj, min, pat] = ver.split('.').map(Number);
const versionCode = maj * 10000 + min * 100 + pat;

function stampJson(relPath) {
  const filePath = path.join(root, relPath);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!data || typeof data.version !== 'string') {
    throw new Error(`${relPath} is missing string "version"`);
  }
  if (!checkOnly) {
    data.version = ver;
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  }
}

function stampCargo(relPath) {
  const filePath = path.join(root, relPath);
  const src = fs.readFileSync(filePath, 'utf8');
  const pkgIdx = src.indexOf('[package]');
  if (pkgIdx < 0) throw new Error(`${relPath} is missing [package]`);
  const head = src.slice(0, pkgIdx);
  const tail = src.slice(pkgIdx);
  const re = /^(version\s*=\s*")[^"]+(")/m;
  if (!re.test(tail)) throw new Error(`${relPath} is missing package version = "..."`);
  if (!checkOnly) {
    // Only replace the first `version = "..."` after [package] so dependency versions stay untouched.
    const next = head + tail.replace(re, `$1${ver}$2`);
    fs.writeFileSync(filePath, next, 'utf8');
  }
}

function stampGradle(relPath) {
  const filePath = path.join(root, relPath);
  const src = fs.readFileSync(filePath, 'utf8');
  const reCode = /^(\s*versionCode\s+)\d+/m;
  const reName = /^(\s*versionName\s+")[^"]+(")/m;
  if (!reCode.test(src) || !reName.test(src)) {
    throw new Error(`${relPath} is missing versionCode or versionName`);
  }
  if (!checkOnly) {
    const next = src
      .replace(reCode, `$1${versionCode}`)
      .replace(reName, `$1${ver}$2`);
    fs.writeFileSync(filePath, next, 'utf8');
  }
}

stampJson('package.json');
stampJson('src-tauri/tauri.conf.json');
stampCargo('src-tauri/Cargo.toml');
stampCargo('rust-desktop/Cargo.toml');
stampGradle('android/app/build.gradle');

console.log(`${checkOnly ? 'Checked' : 'Stamped'} version ${ver} (versionCode ${versionCode})`);
