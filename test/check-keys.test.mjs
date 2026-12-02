import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const script = path.join(import.meta.dirname, '../scripts/check-keys.sh');

function scan(content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'keys-'));
  fs.writeFileSync(path.join(dir, 'bundle.js'), content);
  const result = spawnSync('sh', [script, dir]);
  fs.rmSync(dir, {recursive: true});
  return result.status;
}

// Made-up strings in the two shapes of Gemini keys.
const OLD_SHAPE = 'AIza' + 'x'.repeat(35);
const NEW_SHAPE = 'AQ.' + 'Ab8_-'.repeat(10);

test('blocks an AIza key', () => assert.equal(scan(`const k="${OLD_SHAPE}"`), 1));
test('blocks an AQ. key', () => assert.equal(scan(`const k="${NEW_SHAPE}"`), 1));
test('lets a clean build through', () => assert.equal(scan('const k=""; // FAQ. Nothing here'), 0));
