// The mobile app only writes to an address of this shape, so the portal must
// not accept one it would ignore (such as one cut off before the domain ends).
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Why a support email can't be saved, or null. Leaving it empty is allowed. */
export const supportEmailProblem = (value) => {
  const email = String(value ?? '').trim();
  return email && !EMAIL.test(email) ? 'Enter a complete email address, for example office@yourchurch.org' : null;
};
