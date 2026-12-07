import { getUserSession } from './generateToken';

const CONNECT_ROLES = ['admin', 'ADMIN', 'pastor', 'PASTOR'];

/** The signed-in church admin or pastor behind a request, or an error status. */
export const getYouTubeAdmin = async (req) => {
  const user = await getUserSession(req);
  if (!user) return { status: 401, error: 'Sign in to the church dashboard first' };

  const churchId = user.church?._id || user.church || user.churchId || null;
  if (!churchId || !CONNECT_ROLES.includes(user.role)) return { status: 403, error: 'Forbidden' };

  return { churchId: String(churchId), userId: user._id || user.id || user.userId };
};
