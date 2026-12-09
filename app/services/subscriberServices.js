import Church from '../models/church';
import { isValidEmail, normalizeEmail } from '../../utils/email';
import { churchValidator } from '../validation/churchValidator';
import { logger } from '../../utils/logger';
import { mongoConnect } from '../../utils/connectDb';

mongoConnect();

async function createChurch(body) {
  try {
    const email = normalizeEmail(body.email);
    const bodyErrors = churchValidator({ ...body, email });
    if (bodyErrors.length) {
      const error = new Error(bodyErrors.map((it) => it.message).join(','));
      error.invalidArgs = bodyErrors.map((it) => it.field).join(',');
      throw error;
    }

    if (!isValidEmail(email)) {
      throw new Error('Please enter a valid email address');
    }

    const newChurch = await Church.create({
      ...body,
      email
    });

    if (!newChurch) {
      throw new Error('create new church failed');
    }

    return newChurch;
  } catch (error) {
    logger.error(error);
    throw error;
  }
}

export { createChurch };
