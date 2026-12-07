/**
 * The official YouTube Data API v3 caption calls, plus the OAuth token
 * exchange they need. captions.download only works for an account with
 * permission to edit the video, so every call here is made with the
 * church channel owner's authorisation - an API key is not enough.
 *
 * `fetch` is passed in so tests run without touching Google.
 */

const API = 'https://www.googleapis.com/youtube/v3';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const TIMEOUT_MS = 10000;

export const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube.force-ssl';

/** `code`: not_authorised | invalid_grant | not_found | temporary */
export class YouTubeError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const request = async (fetchImpl, url, init = {}) => {
  let response;
  try {
    response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    throw new YouTubeError('temporary', `YouTube request failed: ${error.message}`);
  }
  if (response.ok) return response;

  const body = await response.json().catch(() => ({}));
  const reason = body?.error?.errors?.[0]?.reason || body?.error || '';
  const detail = `YouTube ${response.status} ${typeof reason === 'string' ? reason : ''}`.trim();

  if (reason === 'invalid_grant') throw new YouTubeError('invalid_grant', detail);
  if (['quotaExceeded', 'rateLimitExceeded'].includes(reason) || response.status >= 500) {
    throw new YouTubeError('temporary', detail);
  }
  if (response.status === 401 || response.status === 403) throw new YouTubeError('not_authorised', detail);
  if (response.status === 404) throw new YouTubeError('not_found', detail);
  throw new YouTubeError('temporary', detail);
};

const tokenRequest = async (fetchImpl, params) => {
  const response = await request(fetchImpl, TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString()
  });
  return response.json();
};

export const exchangeCode = ({ fetchImpl, code, clientId, clientSecret, redirectUri }) =>
  tokenRequest(fetchImpl, {
    grant_type: 'authorization_code',
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri
  });

export const getAccessToken = async ({ fetchImpl, refreshToken, clientId, clientSecret }) => {
  const token = await tokenRequest(fetchImpl, {
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret
  });
  return token.access_token;
};

const authorised = (accessToken) => ({ headers: { authorization: `Bearer ${accessToken}` } });

export const getOwnChannelTitle = async ({ fetchImpl, accessToken }) => {
  const response = await request(fetchImpl, `${API}/channels?part=snippet&mine=true`, authorised(accessToken));
  return (await response.json())?.items?.[0]?.snippet?.title || '';
};

export const listCaptionTracks = async ({ fetchImpl, accessToken, videoId }) => {
  const url = `${API}/captions?part=snippet&videoId=${encodeURIComponent(videoId)}`;
  const response = await request(fetchImpl, url, authorised(accessToken));
  return ((await response.json())?.items || []).map((item) => ({ id: item.id, ...item.snippet }));
};

export const downloadCaptionTrack = async ({ fetchImpl, accessToken, trackId }) => {
  const url = `${API}/captions/${encodeURIComponent(trackId)}?tfmt=srt`;
  return (await request(fetchImpl, url, authorised(accessToken))).text();
};

const isUsable = (track) => track.status !== 'failed' && track.status !== 'syncing' && !track.isDraft;
const isAuto = (track) => String(track.trackKind).toLowerCase() === 'asr';

/**
 * The track closest to what was actually said: the speech-recognition track
 * tells us the spoken language, and a human-made track in that language
 * beats it. A translation is never preferred over the spoken language.
 */
export const chooseCaptionTrack = (tracks) => {
  const usable = tracks.filter((track) => isUsable(track) && String(track.trackKind).toLowerCase() !== 'forced');
  const auto = usable.find(isAuto);
  const manual = usable.filter((track) => !isAuto(track));
  const sameLanguage = (code) => (track) => String(track.language).split('-')[0] === String(code).split('-')[0];

  if (auto) return manual.find(sameLanguage(auto.language)) || auto;
  return manual.find(sameLanguage('en')) || manual[0] || null;
};
