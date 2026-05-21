'use strict';

const AppError = require('./AppError');

/**
 * Normalize to E.164 India format: +91XXXXXXXXXX
 * @param {string} phone
 * @returns {string}
 */
const normalizePhone = (phone) => {
  if (!phone || typeof phone !== 'string') {
    throw new AppError('Phone number is required', 422, 'VALIDATION_ERROR');
  }

  const digits = phone.replace(/\D/g, '');

  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91${digits}`;
  }

  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }

  if (phone.startsWith('+91') && digits.length === 12) {
    return `+${digits}`;
  }

  throw new AppError(
    'Phone must be a valid Indian mobile number (+91XXXXXXXXXX)',
    422,
    'VALIDATION_ERROR',
  );
};

const phonesMatch = (a, b) => normalizePhone(a) === normalizePhone(b);

/**
 * Verify request phone against Firebase token claims.
 * When token includes phone_number, it must match. Otherwise request phone is used (OAuth).
 * @param {string} requestPhone
 * @param {import('firebase-admin/auth').DecodedIdToken} claims
 * @returns {string} normalized phone
 */
const verifyPhoneFromClaims = (requestPhone, claims) => {
  const normalizedRequest = normalizePhone(requestPhone);

  if (claims.phone_number) {
    if (!phonesMatch(normalizedRequest, claims.phone_number)) {
      throw new AppError(
        'Phone number does not match verified Firebase account',
        401,
        'UNAUTHORIZED',
      );
    }
    return normalizePhone(claims.phone_number);
  }

  return normalizedRequest;
};

module.exports = {
  normalizePhone,
  phonesMatch,
  verifyPhoneFromClaims,
};
