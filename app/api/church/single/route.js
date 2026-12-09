import { getPublicChurch } from '../../../services/churchService';
import { logger } from '../../../../utils/logger';
import { NextResponse } from 'next/server';
import { toPublicChurch } from '../../../../utils/publicChurch';

export const GET = async (req) => {
  try {
    const id = new URL(req.url).searchParams.get('id');
    const church = await getPublicChurch(id);
    if (!church) {
      return NextResponse.json({ success: false, error: 'Church not found' }, { status: 404 });
    }
    return NextResponse.json({ data: toPublicChurch(church), success: true });
  } catch (error) {
    logger.error(error);
    return NextResponse.json({ success: false, error: 'Could not load the church' }, { status: 500 });
  }
};
