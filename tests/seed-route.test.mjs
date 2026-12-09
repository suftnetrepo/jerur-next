import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the seed route does nothing in production', () => {
  const source = fs.readFileSync(new URL('../app/api/seeds/route.js', import.meta.url), 'utf8');
  const handler = source.slice(source.indexOf('export async function GET'));
  const guard = handler.indexOf("process.env.NODE_ENV === 'production'");
  assert.ok(guard > 0 && guard < handler.indexOf('resolveTargetChurches('), 'guard must come before any lookup or delete');
});
