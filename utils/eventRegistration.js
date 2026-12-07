/**
 * The mobile app sends one `name` and a `phone`; the register stores
 * `first_name`, `last_name` and `mobile`. Without this, Mongoose drops the
 * unknown fields and only the email address is kept.
 */
export const toEventRegistration = ({ name, phone, ...body }) => {
  const [first, ...rest] = String(name ?? '').trim().split(/\s+/);
  return {
    ...body,
    first_name: body.first_name || first,
    last_name: body.last_name || rest.join(' '),
    mobile: body.mobile || phone || ''
  };
};
