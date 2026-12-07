import test from 'node:test';
import assert from 'node:assert/strict';
import { toEventRegistration } from '../utils/eventRegistration.js';

test('a mobile registration keeps the name and phone number', () => {
  const saved = toEventRegistration({ name: ' Review  Mary Tester ', phone: '07000000000', email: 'a@b.co' });
  assert.equal(saved.first_name, 'Review');
  assert.equal(saved.last_name, 'Mary Tester');
  assert.equal(saved.mobile, '07000000000');
  assert.equal(saved.email, 'a@b.co');
});

test('a single-word name and no phone are accepted', () => {
  const saved = toEventRegistration({ name: 'Review', email: 'a@b.co' });
  assert.deepEqual([saved.first_name, saved.last_name, saved.mobile], ['Review', '', '']);
});

test('a web portal registration is unchanged', () => {
  const saved = toEventRegistration({ first_name: 'Web', last_name: 'Form', mobile: '071', email: 'a@b.co' });
  assert.deepEqual([saved.first_name, saved.last_name, saved.mobile], ['Web', 'Form', '071']);
});
