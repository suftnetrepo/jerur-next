import { NextResponse } from 'next/server';
import { removeYouTubeConnection } from '../../../services/transcriptService';
import { YOUTUBE_SCOPE } from '../../../services/youtubeCaptions';
import { createState, getYouTubeConfig } from '../../../../utils/youtubeConfig';
import { getYouTubeAdmin } from '../../../../utils/youtubeAdmin';
import { logger } from '../../../../utils/logger';

// GET    -> sends the signed-in church admin to Google to authorise the
//           church's channel (comes back to ../callback).
// DELETE -> disconnects: revokes access and deletes cached transcripts.
export const GET = async (req) => {
  const admin = await getYouTubeAdmin(req);
  if (admin.error) return NextResponse.json({ success: false, error: admin.error }, { status: admin.status });

  const config = getYouTubeConfig();
  if (!config) {
    return NextResponse.json({ success: false, error: 'YouTube transcripts are not configured on the server' }, { status: 503 });
  }

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: YOUTUBE_SCOPE,
    access_type: 'offline',
    prompt: 'consent', // always returns a refresh token
    state: createState(admin.churchId, config.tokenKey)
  }).toString();

  return NextResponse.redirect(url);
};

export const DELETE = async (req) => {
  try {
    const admin = await getYouTubeAdmin(req);
    if (admin.error) return NextResponse.json({ success: false, error: admin.error }, { status: admin.status });

    await removeYouTubeConnection({ churchId: admin.churchId });
    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error(error);
    return NextResponse.json({ success: false, error: 'Could not disconnect' }, { status: 500 });
  }
};
