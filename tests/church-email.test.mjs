import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ChurchFieldError, reviewChurchEmail, withCheckedEmails } from '../utils/churchSettings.js';
import { isValidEmail, usableEmail } from '../utils/email.js';
import { checkoutValidator } from '../validator/checkoutValidator.js';

// 64 + @ + 63 + . + 63 + . + 57 + .org = 254, the longest address allowed.
const longest = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(57)}.org`;
// Longer than the old 50-character box, which cut this one off.
const long = 'Church.Name.International.Office@a-long-church-domain.org.uk';
const cutOff = long.slice(0, 50);

// What the released 1.0.24 app accepts as a recipient. The server must never
// pass an address that the app would then reject.
const APP_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

test('valid addresses are accepted, including long ones and long endings', () => {
  for (const value of ['office@church.org', 'a+prayer@my-church.org.uk', "o'neil@church.international", 'info@église.fr', long, longest]) {
    assert.ok(isValidEmail(value), value);
    assert.match(value, APP_PATTERN);
  }
  assert.equal(longest.length, 254);
});

test('invalid addresses are refused', () => {
  const bad = [
    cutOff, 'office', 'office@', '@church.org', 'office@church', 'office@church.o', 'a b@church.org',
    'a@@church.org', 'a@church..org', '.a@church.org', 'a.@church.org', 'a@-church.org', 'a?bcc=x@church.org',
    'one@church.org, two@church.org', `x${longest}`, `${'a'.repeat(65)}@church.org`
  ];
  for (const value of bad) assert.equal(isValidEmail(value), false, value);
});

test('only usable addresses are handed out, trimmed', () => {
  assert.equal(usableEmail('  office@church.org \n'), 'office@church.org');
  for (const value of [cutOff, '', '   ', undefined, null, 42]) assert.equal(usableEmail(value), '');
});

test('a new support email is trimmed, kept in full and validated', () => {
  assert.deepEqual(reviewChurchEmail('support_email', `  ${long}  `, ''), { changed: true, value: long });
  assert.deepEqual(reviewChurchEmail('support_email', longest, ''), { changed: true, value: longest });
  assert.ok(reviewChurchEmail('support_email', 'office@church.o', '').problem);
  assert.match(reviewChurchEmail('support_email', `x${longest}`, '').problem, /254/);
  assert.ok(reviewChurchEmail('support_email', { $ne: '' }, '').problem);
});

test('the support email is optional and a bad one on record can be cleared', () => {
  for (const value of ['', '   ']) {
    assert.deepEqual(withCheckedEmails({ support_email: value }, { support_email: cutOff }), { support_email: '' });
  }
  assert.deepEqual(withCheckedEmails({ support_email: '' }, {}), {});
});

test('a bad address already on record does not block other settings', () => {
  const stored = { email: 'old@church', support_email: cutOff };
  const submitted = { currency: 'GBP', conference_link: 'https://example.org', support_email: cutOff, email: 'old@church' };
  // The addresses are left out of the write, so the record keeps them as they are.
  assert.deepEqual(withCheckedEmails(submitted, stored), { currency: 'GBP', conference_link: 'https://example.org' });
  assert.deepEqual(withCheckedEmails({ giving_url: 'https://example.org/give' }, stored), {
    giving_url: 'https://example.org/give'
  });
});

test('changing a bad address to another bad one is refused, naming the field', () => {
  assert.throws(
    () => withCheckedEmails({ support_email: 'still-wrong' }, { support_email: cutOff }),
    (error) => error instanceof ChurchFieldError && error.field === 'support_email'
  );
});

test('the church account email follows the same rules but cannot be emptied', () => {
  const stored = { email: 'office@church.org' };
  assert.deepEqual(withCheckedEmails({ email: ' Office@Church.org ' }, stored), {});
  assert.deepEqual(withCheckedEmails({ email: ' new@church.org ' }, stored), { email: 'new@church.org' });
  for (const email of ['', 'new@church', `${'a'.repeat(60)}@${'b'.repeat(40)}.org`]) {
    assert.throws(() => withCheckedEmails({ email }, stored), ChurchFieldError, email);
  }
});

test('update operators cannot slip an address past the checks', () => {
  assert.deepEqual(withCheckedEmails({ $set: { support_email: 'bad' }, currency: 'GBP' }, {}), { currency: 'GBP' });
});

test('sign-up checks the church email with the same rule', () => {
  const rule = checkoutValidator.rules.email.find((item) => item.validate);
  assert.equal(rule.validate('office@church.international'), undefined);
  assert.ok(rule.validate('office@church'));
});

test('the portal, the server and the app endpoints all use these rules', () => {
  const uses = {
    '../app/protected/church/settings/config/index.jsx': /reviewChurchEmail\('support_email'/,
    '../app/services/churchService.js': /withCheckedEmails\(fields, stored\)[\s\S]*/,
    '../app/api/church/search/route.js': /email: usableEmail\(churchObj\.email\)/,
    '../app/services/subscriberServices.js': /isValidEmail\(email\)/,
    '../app/api/church/update/route.js': /field: error\.field/
  };
  for (const [file, pattern] of Object.entries(uses)) {
    assert.match(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), pattern, file);
  }
  const service = fs.readFileSync(new URL('../app/services/churchService.js', import.meta.url), 'utf8');
  assert.match(service, /support_email: usableEmail\(data\?\.support_email\)/);
});
