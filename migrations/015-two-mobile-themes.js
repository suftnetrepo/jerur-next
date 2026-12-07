import Church from '../app/models/church';
import { DEFAULT_MOBILE_THEME_ID, MOBILE_THEME_IDS } from '../constants/mobileThemes';

/**
 * Themes are now only 'light' and 'dark'. Every other value (classic, ocean,
 * forest, royal, rose, midnight, missing or unknown) becomes 'light'; 'light'
 * and 'dark' are left as they are.
 */
export default async function migrate(session) {
  const result = await Church.updateMany(
    { theme_id: { $nin: MOBILE_THEME_IDS } },
    { $set: { theme_id: DEFAULT_MOBILE_THEME_ID } },
    { session }
  );

  return { matchedCount: result.matchedCount, modifiedCount: result.modifiedCount };
}
