import {
  getLatestPublishedSermon,
  getLatestPublishedSermons
} from '../../../services/sermonService';
import { getSermonTranscript } from '../../../services/transcriptService';
import { logger } from '../../../../utils/logger';
import { NextResponse } from 'next/server';
import { decrypt } from '../../../../utils/helpers';

// Trims the full admin-shaped sermon (raw media.* object, populated
// serviceId/createdBy/updatedBy, timestamps, ...) down to what the mobile
// Home screen's "Latest Sermon" card actually needs. audioUrl/videoUrl
// are dropped here on purpose - they're deprecated fields the admin form
// no longer writes to (see renderOffcanvas.jsx), so there's nothing
// current to send. `thumbnail` is included even though it isn't one of
// the fields the mobile card strictly requires input for, because it's
// already derived server-side (see utils/youtube.js via sermonService's
// sanitizeSermonPayload) and is exactly what the card's image needs -
// no reason to make the client re-derive it from youtubeUrl when the
// backend already has it.
const shapeSermonForMobile = (sermon) => {
  if (!sermon) return null;

  return {
    id: String(sermon._id),
    title: sermon.title || '',
    speakerName: sermon.speakerName || '',
    summary: sermon.summary || '',
    preachedAt: sermon.preachedAt || null,
    durationMinutes: sermon.durationMinutes ?? null,
    youtubeUrl: sermon.media?.youtubeUrl || '',
    thumbnail: sermon.media?.thumbnail || '',
    service: sermon.serviceId?.title || '',
    status: sermon.status || ''
  };
};

const MAX_LIMIT = 10;

// Public, per-church-key endpoint - same auth pattern as
// /api/regularService/get, /api/fellowship/get, /api/event/get: no staff
// session, just the encrypted per-church "nj-api-key" every mobile
// request already carries once a church is selected. This is
// deliberately a NEW route rather than reusing GET /api/sermon (which
// requires a real staff getUserSession and returns the full admin shape,
// unfiltered by status) - the mobile app has no staff session, and
// members should only ever see published sermons.
//
//   GET /api/sermon/get                          -> the latest sermon (object or null).
//                                                   Released app versions rely on this shape.
//   GET /api/sermon/get?limit=5                  -> the latest sermons, newest first (array)
//   GET /api/sermon/get?action=transcript&id=... -> { id, videoId, status, paragraphs?, ... }
//                                                   from the video's YouTube captions
export const GET = async (req) => {
  try {
    const clientId = req.headers.get('x-nj-client-id');

    if (!clientId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const identifier = decrypt(clientId);

    if (!identifier) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);

    if (searchParams.get('action') === 'transcript') {
      const id = searchParams.get('id') || '';
      if (!/^[a-f0-9]{24}$/i.test(id)) {
        return NextResponse.json({ success: false, error: 'A valid sermon id is required' }, { status: 400 });
      }

      const transcript = await getSermonTranscript({ churchId: identifier, id });
      if (!transcript) {
        return NextResponse.json({ success: false, error: 'Sermon not found' }, { status: 404 });
      }

      return NextResponse.json({ data: transcript, success: true });
    }

    const limit = parseInt(searchParams.get('limit') || '', 10);
    if (limit > 0) {
      const sermons = await getLatestPublishedSermons({ churchId: identifier, limit: Math.min(limit, MAX_LIMIT) });
      return NextResponse.json({ data: sermons.map(shapeSermonForMobile), success: true });
    }

    const sermon = await getLatestPublishedSermon(identifier);
    return NextResponse.json({ data: shapeSermonForMobile(sermon), success: true });
  } catch (error) {
    logger.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
};
