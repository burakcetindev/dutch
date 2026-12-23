const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const files = execFileSync('git', ['ls-files', '-z', '--cached'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);
const forbidden =
  /^(?:input\/(?!\.gitkeep$)|docker-backup\/|local-data\/|\.env(?:$|\.(?!example$)))|\.(?:dump|pem|key)$/;
const tokens = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{40,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
];
const failures = [];
for (const file of files) {
  if (forbidden.test(file)) {
    failures.push(`${file}: personal file must not be tracked`);
    continue;
  }
  if (!fs.existsSync(file) || !/\.(?:[cm]?js|tsx?|json|md|ya?ml|sql|txt|example)$/.test(file))
    continue;
  if (tokens.some((pattern) => pattern.test(fs.readFileSync(file, 'utf8'))))
    failures.push(`${file}: potential credential material`);
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else
  console.log(
    'Tracked files contain no private data directories, environment files, dumps or recognized credential formats.',
  );
