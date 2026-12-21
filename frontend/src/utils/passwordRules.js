// the same password rules the backend checks (backend/src/auth/passwordRules.js), keep them the same

// bcrypt only uses the first 72 bytes of a password, so the backend counts bytes, not characters
function byteLength(text) {
  return new TextEncoder().encode(text).length
}

// each rule has the text shown in the sign up checklist and a check that returns true when it passes
export const PASSWORD_RULES = [
  {
    label: '8 to 72 characters',
    check: (password) => password.length >= 8 && byteLength(password) <= 72,
  },
  {
    label: 'At least one letter',
    check: (password) => /[A-Za-z]/.test(password),
  },
  {
    label: 'At least one number',
    check: (password) => /[0-9]/.test(password),
  },
]

// true when the password passes every rule
export function isPasswordValid(password) {
  return PASSWORD_RULES.every((rule) => rule.check(password))
}
