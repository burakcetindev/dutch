const fs = require('fs');
const path = require('path');
const roots = ['app', 'src', 'lib', 'types', 'scripts', '__tests__', 'e2e'];
const failures = [];
function scan(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) scan(file);
    else if (/\.(ts|tsx|js|mjs|cjs|css|py|sh)$/.test(file)) {
      const lines = fs.readFileSync(file, 'utf8').trimEnd().split('\n').length;
      if (lines >= 500) failures.push(`${file}: ${lines} lines (must be under 500)`);
    }
  }
}
roots.forEach(scan);
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log('Authored source modules are all under 500 lines.');
