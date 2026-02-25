const TEAM_UID_REGEX = /^TEAM-[A-Z0-9]{6}$/;

const randomBase36 = (length = 6) => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let value = '';

  for (let i = 0; i < length; i += 1) {
    const index = Math.floor(Math.random() * alphabet.length);
    value += alphabet[index];
  }

  return value;
};

const normalizeTeamUid = (value) => String(value || '').trim().toUpperCase();

const createTeamUidCandidate = () => `TEAM-${randomBase36(6)}`;

module.exports = {
  TEAM_UID_REGEX,
  normalizeTeamUid,
  createTeamUidCandidate,
};
