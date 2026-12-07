import { NextResponse } from 'next/server';
import { saveYouTubeConnection } from '../../../services/transcriptService';
import { exchangeCode, getOwnChannelTitle } from '../../../services/youtubeCaptions';
import { getYouTubeConfig, verifyState } from '../../../../utils/youtubeConfig';
import { getYouTubeAdmin } from '../../../../utils/youtubeAdmin';
import { logger } from '../../../../utils/logger';

const fail = (error, status) => NextResponse.json({ success: false, error }, { status });

export const GET = async (req) => {
  try {
    const admin = await getYouTubeAdmin(req);
    if (admin.error) return fail(admin.error, admin.status);

    const config = getYouTubeConfig();
    if (!config) return fail('YouTube transcripts are not configured on the server', 503);

    const params = new URL(req.url).searchParams;
    if (!verifyState(params.get('state'), admin.churchId, config.tokenKey)) {
      return fail('This sign-in link has expired. Start again from /api/youtube/connect', 400);
    }
    const code = params.get('code');
    if (!code) return fail('YouTube access was not granted', 400);

    const fetchImpl = (...args) => fetch(...args);
    const token = await exchangeCode({ fetchImpl, code, ...config });
    if (!token.refresh_token) return fail('Google did not return offline access', 400);

    const channelTitle = await getOwnChannelTitle({ fetchImpl, accessToken: token.access_token });
    await saveYouTubeConnection({
      churchId: admin.churchId,
      userId: admin.userId,
      refreshToken: token.refresh_token,
      channelTitle,
      tokenKey: config.tokenKey
    });

    return NextResponse.json({ success: true, channel: channelTitle });
  } catch (error) {
    logger.error(error);
    return fail('Could not connect the YouTube channel', 500);
  }
};
