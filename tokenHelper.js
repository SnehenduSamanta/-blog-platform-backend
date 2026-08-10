const jwt = require('jsonwebtoken');
const crypto = require('crypto');

/**
 * Generates a signed JWT for an authenticated user.
 * @param {string} userId
 * @param {string} role
 */
const generateAuthToken = (userId, role) => {
  return jwt.sign({ id: userId, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * Verifies a JWT and returns the decoded payload. Throws on failure.
 * @param {string} token
 */
const verifyAuthToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

/**
 * Generates a random, URL-safe email verification token plus its hashed
 * version (the hashed version is what gets stored in the DB, mirroring
 * common password-reset-token security practice).
 */
const generateVerificationToken = () => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(
    Date.now() + (Number(process.env.EMAIL_TOKEN_EXPIRES_IN_MINUTES) || 30) * 60 * 1000
  );

  return { rawToken, hashedToken, expiresAt };
};

/**
 * Hashes a raw token the same way generateVerificationToken does, so it can
 * be compared against the value stored in the database.
 */
const hashToken = (rawToken) => {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
};

module.exports = {
  generateAuthToken,
  verifyAuthToken,
  generateVerificationToken,
  hashToken,
};
