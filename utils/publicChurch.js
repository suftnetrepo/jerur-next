import { usableEmail } from './email.js';

const normalizeMediaUrl = (value) => (typeof value === 'string' ? value.trim() : '');

// The only church details anyone may read without signing in. Notification
// artwork and the pastor portrait are read just long enough to detect legacy
// records where an older save flow copied one into the root banner field;
// neither nested object is ever included in the response.
export const toPublicChurch = (church) => {
  const record = typeof church.toObject === 'function' ? church.toObject() : church;
  const bannerUrl = normalizeMediaUrl(record.secure_url);
  const notificationUrl = normalizeMediaUrl(record.notification?.secure_url);
  const pastorUrl = normalizeMediaUrl(record.pastor_section?.secure_url);
  const bannerIsLegacyNestedImage = Boolean(bannerUrl && (bannerUrl === notificationUrl || bannerUrl === pastorUrl));

  return {
    _id: record._id,
    name: record.name,
    email: usableEmail(record.email),
    mobile: record.mobile,
    description: record.description,
    short_message: record.short_message,
    secure_url: bannerIsLegacyNestedImage ? '' : bannerUrl,
    public_id: bannerIsLegacyNestedImage ? '' : record.public_id,
    logo_url: normalizeMediaUrl(record.logo_url),
    logo_id: record.logo_id,
    denomination: record.denomination,
    theme_id: record.theme_id,
    facebook_url: record.facebook_url,
    instagram_url: record.instagram_url,
    youtube_url: record.youtube_url,
    address: record.address
  };
};
