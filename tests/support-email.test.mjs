import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { supportEmailProblem } from '../utils/churchSettings.js';

test('a complete or empty support email is accepted', () => {
  for (const value of ['', '   ', undefined, 'office@church.org', ' Prayer.Team@my-church.org.uk ']) {
    assert.equal(supportEmailProblem(value), null, String(value));
  }
});

test('a cut-off or malformed support email is refused', () => {
  for (const value of ['Church.Office@my-ch', 'office@', 'office', 'a b@church.org', 'office@church.o']) {
    assert.ok(supportEmailProblem(value), value);
  }
});

test('both the portal form and the server check it', () => {
  for (const file of ['../app/protected/church/settings/config/index.jsx', '../app/services/churchService.js']) {
    assert.match(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), /supportEmailProblem\(/, file);
  }
});
