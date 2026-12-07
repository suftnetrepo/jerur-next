/** The light/dark theme contract on the server. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MOBILE_THEME_ID, MOBILE_THEME_IDS, resolveMobileThemeId } from '../constants/mobileThemes.js';

test('only light and dark, light by default', () => {
  assert.deepEqual(MOBILE_THEME_IDS, ['light', 'dark']);
  assert.equal(DEFAULT_MOBILE_THEME_ID, 'light');
  assert.equal(resolveMobileThemeId('dark'), 'dark');
  for (const value of ['classic', 'ocean', 'midnight', 'system', '', undefined, null]) {
    assert.equal(resolveMobileThemeId(value), 'light', String(value));
  }
});
