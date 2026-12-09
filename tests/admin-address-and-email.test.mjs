import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// MongoDB's 2dsphere index, and every search against it, is longitude first.
test('addresses are saved longitude first', () => {
  for (const hook of ['hooks/useAddress.jsx', 'hooks/useEvent.jsx', 'hooks/useFellowship.jsx']) {
    const source = read(hook);
    assert.doesNotMatch(source, /coordinates: \[parseFloat\(selectedAddress\?\.lat\)/, hook);
    assert.match(source, /coordinates: \[parseFloat\(selectedAddress\?\.lon\)/, hook);
  }
});

// A 50-character box cut off a real church address, so no form email could arrive.
test('the support email box holds a full email address', () => {
  const source = read('app/protected/church/settings/config/index.jsx');
  const field = source.slice(source.indexOf('name="support_email"'), source.indexOf('formDonation'));
  // EMAIL_MAX_LENGTH is 254 (utils/email.js).
  assert.match(field, /maxLength=\{EMAIL_MAX_LENGTH\}/);
});
