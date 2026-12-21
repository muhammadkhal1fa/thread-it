// Password rules used by sign up (auth.js) and change password (user.controller.js).
// The frontend has the same rules in frontend/src/utils/passwordRules.js, keep them the same.

const MIN_LENGTH = 8;
const MAX_BYTES = 72; // bcrypt only uses the first 72 bytes, anything after that would be ignored

// returns a message saying what is wrong with the password, or null when it is fine
function getPasswordError(password) {
  if (typeof password !== 'string' || password === '') {
    return 'Password is required';
  }
  if (password.length < MIN_LENGTH) {
    return 'Password must be at least 8 characters';
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_BYTES) {
    return 'Password must be at most 72 characters';
  }
  if (!/[A-Za-z]/.test(password)) {
    return 'Password must contain at least one letter';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must contain at least one number';
  }
  return null;
}

module.exports = { getPasswordError };
