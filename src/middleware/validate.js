import { validationResult } from 'express-validator';
import { BadRequestError } from '../utils/errors.js';

export const validate = (validations) => {
  return async (req, res, next) => {
    for (let validation of validations) {
      const result = await validation.run(req);
      if (result.errors.length) break;
    }

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    const extractedErrors = errors.array().map(err => err.msg);
    next(new BadRequestError(extractedErrors.join(', ')));
  };
};
