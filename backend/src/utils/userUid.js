const USER_UID_REGEX = /^USR-[A-Z0-9]{6}$/;

const randomBase36 = (length = 6) => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let value = '';

  for (let i = 0; i < length; i += 1) {
    const index = Math.floor(Math.random() * alphabet.length);
    value += alphabet[index];
  }

  return value;
};

const normalizeUserUid = (value) => String(value || '').trim().toUpperCase();

const createUserUidCandidate = () => `USR-${randomBase36(6)}`;

module.exports = {
  USER_UID_REGEX,
  normalizeUserUid,
  createUserUidCandidate,
};
