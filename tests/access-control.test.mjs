import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EDITABLE_CHURCH_FIELDS, EDITABLE_CONTACT_FIELDS, pickFields } from '../utils/churchSettings.js';
import { isPlatformAdmin } from '../utils/platformAdmin.js';
import { toPublicChurch } from '../utils/publicChurch.js';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const PROTECTED = [
  '_id', 'status', 'plan', 'priceId', 'subscriptionId', 'stripeCustomerId', 'stripe_user_id', 'startDate', 'endDate',
  'trial_start', 'trial_end', 'email', 'theme_id', 'features', 'secure_url', 'public_id', 'logo_url', 'logo_id',
  'pastor_section', 'sliders', 'notification', 'contacts', 'push_notifications', 'onboarding', 'tax_rate', 'createdAt'
];

test('the general settings save cannot touch protected fields', () => {
  const attack = Object.fromEntries(PROTECTED.map((key) => [key, 'x']));
  Object.assign(attack, { $set: { status: 'active' }, $unset: { name: 1 }, 'onboarding.completed': true, currency: 'GBP' });
  assert.deepEqual(pickFields(attack, EDITABLE_CHURCH_FIELDS), { currency: 'GBP' });
  assert.deepEqual(pickFields(attack, EDITABLE_CONTACT_FIELDS), {});
  assert.deepEqual(pickFields(JSON.parse('{"__proto__": {"status": "active"}}'), EDITABLE_CHURCH_FIELDS), {});
});

test('every field the settings screens send is still allowed', () => {
  const rules = read('validator/rules.js');
  for (const name of ['configValidator', 'bankTransferValidator', 'socialMediaValidator']) {
    const start = rules.indexOf(`export const ${name} `);
    const block = rules.slice(rules.indexOf('\n  fields: {', start), rules.indexOf('\n  }', rules.indexOf('\n  fields: {', start)));
    const keys = [...block.matchAll(/^ {4}(\w+):/gm)].map((match) => match[1]);
    assert.ok(keys.length > 2, name);
    for (const key of keys) assert.ok(EDITABLE_CHURCH_FIELDS.includes(key), `${name}.${key}`);
  }
  for (const key of ['name', 'mobile', 'description', 'denomination', 'short_message', 'verse']) {
    assert.ok(EDITABLE_CHURCH_FIELDS.includes(key), key);
  }
  const service = read('app/services/churchService.js');
  assert.match(service, /pickFields\(submitted, EDITABLE_CHURCH_FIELDS\)/);
  assert.match(service, /pickFields\(body, EDITABLE_CONTACT_FIELDS\)/);
});

test('an unauthenticated church lookup returns public details only', () => {
  const record = {
    _id: '1', name: 'Church', email: 'office@church.org', bank_name: 'b', account_number: 'n', sort_code: 's',
    support_email: 's@church.org', status: 'active', stripeCustomerId: 'c', subscriptionId: 'u', priceId: 'p',
    plan: 'p', stripe_user_id: 'a', contacts: [{}], push_notifications: [{}], onboarding: {}, features: []
  };
  assert.deepEqual(Object.keys(toPublicChurch(record)).sort(), [
    '_id', 'address', 'denomination', 'description', 'email', 'facebook_url', 'instagram_url', 'logo_id', 'logo_url',
    'mobile', 'name', 'public_id', 'secure_url', 'short_message', 'theme_id', 'youtube_url'
  ]);
  const route = read('app/api/church/single/route.js');
  assert.match(route, /data: toPublicChurch\(church\)/);
  assert.doesNotMatch(route, /getChurchByIdentifier/);
});

test('the platform admin API is for platform administrators', () => {
  assert.ok(isPlatformAdmin({ email: 'a@b.org', role: 'admin', church: null }));
  for (const session of [null, {}, { email: 'a@b.org', role: 'admin', church: 'c1' }, { email: 'a@b.org', role: 'user' }]) {
    assert.equal(isPlatformAdmin(session), false);
  }
  const route = read('app/api/admin/route.js');
  assert.ok(route.indexOf('isPlatformAdmin(session)') > 0);
  assert.ok(route.indexOf('isPlatformAdmin(session)') < route.indexOf("searchParams.get('action')"));
});
