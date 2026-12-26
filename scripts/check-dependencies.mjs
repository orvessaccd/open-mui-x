import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const manifest = (path) => JSON.parse(read(path));
const excluded = new Set(['.git', '.vite', 'node_modules', 'dist', 'test-results', 'playwright-report']);
const restricted = /@mui\/x-(?:[\w-]+-(?:pro|premium)|license|telemetry)(?![\w-])/;
const installed = createRequire(import.meta.url)('@mui/x-data-grid/package.json');
const adapter = manifest('packages/data-grid-pro/package.json');

assert.equal(manifest('package.json').license, 'MIT');
assert.equal(adapter.license, 'MIT');
assert.equal(installed.license, 'MIT');
assert.equal(installed.version, '9.20.0', 'Review the adapter before updating the community package.');
assert.equal(adapter.peerDependencies[installed.name], installed.version);
assert.equal(manifest('package.json').dependencies[installed.name], installed.version);

function scan(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!excluded.has(entry.name)) scan(path);
      continue;
    }
    if (!entry.isFile() || !/\.(?:[cm]?[jt]sx?|json|yaml)$/.test(entry.name)) continue;
    const file = relative(root, path);
    assert.doesNotMatch(read(file), restricted, 'Unexpected restricted dependency in ' + file);
  }
}
scan(root);
for (const [name, entry] of Object.entries(adapter.exports)) {
  if (typeof entry === 'string') continue;
  for (const output of Object.values(entry)) {
    const contents = read('packages/data-grid-pro/' + output);
    assert.doesNotMatch(contents, restricted);
    assert.doesNotMatch(contents, /node_modules[\\/]/);
  }
  const module = await import(adapter.name + name.slice(1));
  if (name === '.' || name === './DataGridPro') assert.ok(module.DataGridPro);
  if (name === './locales') assert.ok(module.zhCN);
  if (name === './material') assert.ok(module.default);
}
console.log('Verified MIT community dependency, lockfile, package entry points and declarations.');
