// A platform administrator belongs to no church (see proxy.js).
export const isPlatformAdmin = (session) => Boolean(session?.email) && !session.church && session.role === 'admin';
