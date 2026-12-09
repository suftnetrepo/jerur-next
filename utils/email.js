// One definition of a usable email address, shared by the portal, the server
// and the endpoints the mobile app reads.

/** Longest address mail servers accept. */
export const EMAIL_MAX_LENGTH = 254;

const LOCAL_PART = /^[\p{L}\p{M}\p{N}!$&'*+/=^_`{|}~-]+(\.[\p{L}\p{M}\p{N}!$&'*+/=^_`{|}~-]+)*$/u;
const DOMAIN_LABEL = /^[\p{L}\p{M}\p{N}_]([\p{L}\p{M}\p{N}_-]{0,61}[\p{L}\p{M}\p{N}_])?$/u;
// The released apps require the address to end in at least two letters.
const TOP_LEVEL = /^[a-z]{2,63}$/i;

export const normalizeEmail = (value) => (typeof value === 'string' ? value.trim() : '');

export const isValidEmail = (value) => {
  const email = normalizeEmail(value);
  const [local, domain, ...extra] = email.split('@');
  if (!local || !domain || extra.length) return false;
  if (email.length > EMAIL_MAX_LENGTH || local.length > 64 || !LOCAL_PART.test(local)) return false;

  const labels = domain.split('.');
  return labels.length > 1 && labels.every((label) => DOMAIN_LABEL.test(label)) && TOP_LEVEL.test(labels.at(-1));
};

/** The address if mail could be sent to it, otherwise an empty string. */
export const usableEmail = (value) => (isValidEmail(value) ? normalizeEmail(value) : '');
