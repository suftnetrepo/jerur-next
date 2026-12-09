import { EMAIL_MAX_LENGTH, isValidEmail, normalizeEmail } from './email.js';

const EMAIL_FIELDS = {
  // Where the app sends enquiries. Optional.
  support_email: { required: false, maxLength: EMAIL_MAX_LENGTH, sameAs: normalizeEmail },
  // The church account address: stored lower case, and sign-up caps it at 100.
  email: { required: true, maxLength: 100, sameAs: (value) => normalizeEmail(value).toLowerCase() }
};

export class ChurchFieldError extends Error {
  constructor(field, message) {
    super(message);
    this.name = 'ChurchFieldError';
    this.field = field;
  }
}

/**
 * Judges one submitted address against the stored one. Only a change is
 * validated, so a bad address already on record never blocks other settings.
 *
 * Returns { changed: false }, { changed: true, value } or { problem }.
 */
export const reviewChurchEmail = (field, submitted, stored) => {
  const { required, maxLength, sameAs } = EMAIL_FIELDS[field];
  if (submitted === undefined || submitted === null) return { changed: false };
  if (typeof submitted !== 'string') return { problem: 'Enter an email address' };
  if (sameAs(submitted) === sameAs(stored)) return { changed: false };

  const value = normalizeEmail(submitted);
  if (!value) return required ? { problem: 'Email address is required' } : { changed: true, value };
  if (value.length > maxLength) return { problem: `Email address must be no more than ${maxLength} characters` };
  if (!isValidEmail(value)) return { problem: 'Enter a complete email address, for example office@yourchurch.org' };
  return { changed: true, value };
};

export const hasChurchEmail = (fields) => Object.keys(EMAIL_FIELDS).some((field) => field in fields);

/**
 * The fields to write: changed addresses trimmed and validated, unchanged ones
 * left out so the stored value stays exactly as it is.
 */
export const withCheckedEmails = (fields, stored) => {
  // Update operators ($set and the like) would slip past the checks below.
  const checked = Object.fromEntries(Object.entries(fields).filter(([key]) => !key.startsWith('$')));

  for (const field of Object.keys(EMAIL_FIELDS)) {
    if (!(field in checked)) continue;
    const review = reviewChurchEmail(field, checked[field], stored?.[field]);
    if (review.problem) throw new ChurchFieldError(field, review.problem);
    if (review.changed) checked[field] = review.value;
    else delete checked[field];
  }

  return checked;
};
