const ROLES = Object.freeze({
  DEVELOPER: 'Developer',
  STRATEGIST: 'Strategist',
  ANALYZER: 'Analyzer',
  PRESENTER: 'Presenter',
  ADMIN: 'Admin',
});

const TEAM_ROLES = [ROLES.DEVELOPER, ROLES.STRATEGIST, ROLES.ANALYZER, ROLES.PRESENTER];

const ALL_ROLES = [...TEAM_ROLES, ROLES.ADMIN];

module.exports = {
  ROLES,
  TEAM_ROLES,
  ALL_ROLES,
};
