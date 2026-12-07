import crypto from 'node:crypto';

/**
 * YouTube transcript settings. All server-only (no NEXT_PUBLIC_ prefix).
 * Returns null until the four required values are set, which leaves the
 * feature off. YOUTUBE_TOKEN_KEY has deliberately no default.
 */
export const getYouTubeConfig = () => {
  const {
    YOUTUBE_OAUTH_CLIENT_ID: clientId,
    YOUTUBE_OAUTH_CLIENT_SECRET: clientSecret,
    YOUTUBE_OAUTH_REDIRECT_URI: redirectUri,
    YOUTUBE_TOKEN_KEY: tokenKey
  } = process.env;

  if (!clientId || !clientSecret || !redirectUri || !tokenKey || tokenKey.length < 32) return null;

  return {
    clientId,
    clientSecret,
    redirectUri,
    tokenKey,
    // Off unless switched on: see the YouTube policy note in the README.
    sharingAllowed: process.env.YOUTUBE_TRANSCRIPT_SHARING === 'true'
  };
};

const deriveKey = (tokenKey, purpose) => crypto.createHmac('sha256', tokenKey).update(purpose).digest();

/** AES-256-GCM, so a copy of the database alone does not give channel access. */
export const encryptToken = (value, tokenKey) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(tokenKey, 'refresh-token'), iv);
  const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((part) => part.toString('base64url')).join('.');
};

export const decryptToken = (stored, tokenKey) => {
  const [iv, tag, data] = stored.split('.').map((part) => Buffer.from(part, 'base64url'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', deriveKey(tokenKey, 'refresh-token'), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
};

const STATE_TTL_MS = 10 * 60 * 1000;

const sign = (payload, tokenKey) => crypto.createHmac('sha256', deriveKey(tokenKey, 'oauth-state')).update(payload).digest('base64url');

/** The OAuth `state`: ties the callback to the church that started it. */
export const createState = (churchId, tokenKey, now = Date.now()) => {
  const payload = `${churchId}.${now + STATE_TTL_MS}`;
  return `${payload}.${sign(payload, tokenKey)}`;
};

export const verifyState = (state, churchId, tokenKey, now = Date.now()) => {
  const [id, expires, signature] = String(state || '').split('.');
  if (id !== String(churchId) || !(Number(expires) > now) || !signature) return false;
  const expected = Buffer.from(sign(`${id}.${expires}`, tokenKey));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
};
