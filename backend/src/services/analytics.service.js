const dayjs = require('dayjs');
const isoWeek = require('dayjs/plugin/isoWeek');

const Team = require('../models/Team');
const RoleProgress = require('../models/RoleProgress');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { TEAM_ROLES, ROLES } = require('../constants/roles');

dayjs.extend(isoWeek);

const round = (value, digits = 2) => Number(Number(value || 0).toFixed(digits));
const mean = (values) => (values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const stdDev = (values) => {
  if (values.length < 2) {
    return 0;
  }

  const avg = mean(values);
  const variance = mean(values.map((v) => (v - avg) ** 2));
  return Math.sqrt(variance);
};

const sortEntries = (entries) => [...entries].sort((a, b) => new Date(a.entryDate) - new Date(b.entryDate));

const normalizeDateLabel = (date) => dayjs(date).format('YYYY-MM-DD');

const calculateVelocity = (entries) => {
  const sorted = sortEntries(entries);
  if (sorted.length < 2) {
    return 0;
  }

  const deltas = [];

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    const dayDiff = Math.max(1, dayjs(curr.entryDate).diff(dayjs(prev.entryDate), 'day'));
    deltas.push((curr.percentage - prev.percentage) / dayDiff);
  }

  return mean(deltas);
};

const movingAverageVelocity = (entries, windowSize = 7) => {
  const sorted = sortEntries(entries);
  const window = sorted.slice(-windowSize);
  return calculateVelocity(window);
};

const calculateEstimatedCompletion = (entries) => {
  const sorted = sortEntries(entries);
  if (sorted.length === 0) {
    return null;
  }

  const latest = sorted[sorted.length - 1];
  if (latest.percentage >= 100) {
    return dayjs(latest.entryDate).format('YYYY-MM-DD');
  }

  const velocity = movingAverageVelocity(sorted, 7);
  if (velocity <= 0) {
    return null;
  }

  const daysToFinish = Math.ceil((100 - latest.percentage) / velocity);
  return dayjs(latest.entryDate).add(daysToFinish, 'day').format('YYYY-MM-DD');
};

const buildWeeklyTrend = (entries) => {
  const bucket = new Map();

  entries.forEach((entry) => {
    const week = dayjs(entry.entryDate).startOf('isoWeek').format('YYYY-MM-DD');

    if (!bucket.has(week)) {
      bucket.set(week, {
        totalProgress: 0,
        totalHours: 0,
        count: 0,
      });
    }

    const curr = bucket.get(week);
    curr.totalProgress += entry.percentage;
    curr.totalHours += entry.hoursSpent;
    curr.count += 1;
  });

  return [...bucket.entries()]
    .sort((a, b) => new Date(a[0]) - new Date(b[0]))
    .map(([week, value]) => ({
      week,
      averageProgress: round(value.totalProgress / value.count),
      totalHours: round(value.totalHours),
      entries: value.count,
    }));
};

const buildWeeklyProductivity = (entries) => {
  const byWeek = new Map();

  entries.forEach((entry) => {
    const week = dayjs(entry.entryDate).startOf('isoWeek').format('YYYY-MM-DD');

    if (!byWeek.has(week)) {
      byWeek.set(
        week,
        TEAM_ROLES.reduce(
          (acc, role) => {
            acc[role] = { progress: 0, hours: 0, count: 0 };
            return acc;
          },
          { week }
        )
      );
    }

    const currentWeek = byWeek.get(week);
    currentWeek[entry.role].progress += entry.percentage;
    currentWeek[entry.role].hours += entry.hoursSpent;
    currentWeek[entry.role].count += 1;
  });

  return [...byWeek.values()]
    .sort((a, b) => new Date(a.week) - new Date(b.week))
    .map((row) => {
      const formatted = { week: row.week };
      TEAM_ROLES.forEach((role) => {
        const roleData = row[role];
        formatted[`${role}Hours`] = round(roleData.hours);
        formatted[`${role}Progress`] = roleData.count === 0 ? 0 : round(roleData.progress / roleData.count);
      });

      return formatted;
    });
};

const buildRoleSeries = (entries) =>
  TEAM_ROLES.reduce((acc, role) => {
    acc[role] = entries.filter((entry) => entry.role === role);
    return acc;
  }, {});

const computeRoleStats = (entriesByRole, totalHours) =>
  TEAM_ROLES.reduce((acc, role) => {
    const entries = entriesByRole[role];
    const percentages = entries.map((entry) => entry.percentage);
    const hours = entries.reduce((sum, entry) => sum + entry.hoursSpent, 0);
    const avg = mean(percentages);
    const stdDeviation = stdDev(percentages);

    acc[role] = {
      averageProgress: round(avg),
      velocity: round(calculateVelocity(entries)),
      stdDeviation: round(stdDeviation),
      consistencyScore: round(clamp(100 - stdDeviation, 0, 100)),
      contributionPercentage: totalHours === 0 ? 0 : round((hours / totalHours) * 100),
      hours: round(hours),
      estimatedCompletionDate: calculateEstimatedCompletion(entries),
    };

    return acc;
  }, {});

const weightedScore = (roleStats, weights) =>
  round(
    TEAM_ROLES.reduce((score, role) => {
      const roleWeight = Number(weights[role] || 0);
      return score + roleStats[role].averageProgress * (roleWeight / 100);
    }, 0)
  );

const weightedVelocity = (roleStats, weights) =>
  round(
    TEAM_ROLES.reduce((score, role) => {
      const roleWeight = Number(weights[role] || 0);
      return score + roleStats[role].velocity * (roleWeight / 100);
    }, 0)
  );

const buildContributionPie = (roleStats) =>
  TEAM_ROLES.map((role) => ({
    name: role,
    value: roleStats[role].contributionPercentage,
    hours: roleStats[role].hours,
  }));

const buildRoleComparison = (roleStats) =>
  TEAM_ROLES.map((role) => ({
    role,
    averageProgress: roleStats[role].averageProgress,
    velocity: roleStats[role].velocity,
    contributionPercentage: roleStats[role].contributionPercentage,
    consistencyScore: roleStats[role].consistencyScore,
  }));

const buildBurnDown = (team, entriesByRole) => {
  const start = dayjs(team.startDate).startOf('day');
  const end = dayjs(team.targetDate).startOf('day');
  const today = dayjs().startOf('day');
  const graphEnd = today.isBefore(end) ? today : end;

  const totalDays = Math.max(1, end.diff(start, 'day'));
  const rolePointers = TEAM_ROLES.reduce((acc, role) => {
    acc[role] = 0;
    return acc;
  }, {});

  const roleCurrentProgress = TEAM_ROLES.reduce((acc, role) => {
    acc[role] = 0;
    return acc;
  }, {});

  const points = [];

  for (let d = start; d.isBefore(graphEnd) || d.isSame(graphEnd, 'day'); d = d.add(1, 'day')) {
    TEAM_ROLES.forEach((role) => {
      const series = entriesByRole[role];
      while (
        rolePointers[role] < series.length &&
        dayjs(series[rolePointers[role]].entryDate).isBefore(d.add(1, 'day'))
      ) {
        roleCurrentProgress[role] = series[rolePointers[role]].percentage;
        rolePointers[role] += 1;
      }
    });

    const elapsed = clamp(d.diff(start, 'day'), 0, totalDays);
    const idealProgress = (elapsed / totalDays) * 100;

    const actualProgress = TEAM_ROLES.reduce((score, role) => {
      const weight = Number(team.roleWeights[role] || 0) / 100;
      return score + roleCurrentProgress[role] * weight;
    }, 0);

    points.push({
      date: d.format('YYYY-MM-DD'),
      idealRemaining: round(clamp(100 - idealProgress, 0, 100)),
      actualRemaining: round(clamp(100 - actualProgress, 0, 100)),
    });
  }

  return points;
};

const buildLeaderboard = async (teamId, entries, totalHours) => {
  const byUser = new Map();

  entries.forEach((entry) => {
    const key = String(entry.userId);
    if (!byUser.has(key)) {
      byUser.set(key, {
        percentages: [],
        hours: 0,
        role: entry.role,
      });
    }

    const current = byUser.get(key);
    current.percentages.push(entry.percentage);
    current.hours += entry.hoursSpent;
  });

  const users = await User.find({
    _id: { $in: [...byUser.keys()] },
  })
    .select('name role')
    .lean();

  const userMap = users.reduce((acc, user) => {
    acc[String(user._id)] = user;
    return acc;
  }, {});

  const leaderboard = [...byUser.entries()]
    .map(([userId, value]) => {
      const avg = mean(value.percentages);
      const deviation = stdDev(value.percentages);
      const consistency = clamp(100 - deviation, 0, 100);
      const contribution = totalHours === 0 ? 0 : (value.hours / totalHours) * 100;
      const score = avg * 0.6 + consistency * 0.25 + contribution * 0.15;

      const user = userMap[userId];

      return {
        userId,
        name: user?.name || 'Unknown User',
        role: user?.role || value.role,
        averageProgress: round(avg),
        consistencyScore: round(consistency),
        contributionPercentage: round(contribution),
        score: round(score),
      };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));

  return leaderboard;
};

class AnalyticsService {
  static async resolveTeamContext(teamId, requester = null) {
    const team = await Team.findById(teamId).lean();
    if (!team) {
      throw new ApiError(404, 'Team not found');
    }

    if (!team.isProjectAssigned || !team.startDate || !team.targetDate || !team.projectTitle) {
      throw new ApiError(400, 'Project is not yet assigned for this team');
    }

    if (
      requester &&
      requester.role !== ROLES.ADMIN &&
      (!requester.teamId || String(requester.teamId) !== String(teamId))
    ) {
      throw new ApiError(403, 'You do not have access to this team analytics');
    }

    const entries = await RoleProgress.find({
      teamId,
      isDeleted: false,
    })
      .sort({ entryDate: 1 })
      .lean();

    return { team, entries };
  }

  static async getTeamAnalytics(teamId, requester = null) {
    const { team, entries } = await this.resolveTeamContext(teamId, requester);

    const totalHours = entries.reduce((sum, entry) => sum + entry.hoursSpent, 0);
    const entriesByRole = buildRoleSeries(entries);
    const roleStats = computeRoleStats(entriesByRole, totalHours);

    const teamScore = weightedScore(roleStats, team.roleWeights);
    const actualVelocity = weightedVelocity(roleStats, team.roleWeights);

    const today = dayjs().startOf('day');
    const target = dayjs(team.targetDate).startOf('day');
    const remainingDays = Math.max(1, target.diff(today, 'day'));
    const requiredVelocity = round(clamp((100 - teamScore) / remainingDays, 0, 100));
    const riskStatus = actualVelocity < requiredVelocity ? 'At Risk' : 'On Track';

    const estimatedRoleCompletion = TEAM_ROLES.reduce((acc, role) => {
      acc[role] = roleStats[role].estimatedCompletionDate;
      return acc;
    }, {});

    const estimates = Object.values(estimatedRoleCompletion).filter(Boolean).map((d) => dayjs(d));
    const estimatedCompletionDate =
      estimates.length === TEAM_ROLES.length
        ? estimates.reduce((latest, current) => (current.isAfter(latest) ? current : latest)).format(
            'YYYY-MM-DD'
          )
        : null;

    const roleComparison = buildRoleComparison(roleStats);
    const weeklyProductivity = buildWeeklyProductivity(entries);
    const contributionPie = buildContributionPie(roleStats);
    const burnDown = buildBurnDown(team, entriesByRole);
    const leaderboard = await buildLeaderboard(teamId, entries, totalHours);
    const roleRanking = [...roleComparison]
      .sort((a, b) => b.averageProgress - a.averageProgress)
      .map((item, index) => ({
        ...item,
        rank: index + 1,
      }));

    const notifications = [];
    if (riskStatus === 'At Risk') {
      notifications.push('Team velocity is below required pace. Replan workload or timeline.');
    }
    if (!estimatedCompletionDate) {
      notifications.push('Estimated completion cannot be determined for all roles due to low trend data.');
    }

    return {
      team: {
        id: team._id,
        teamUid: team.teamUid,
        name: team.name,
        projectTitle: team.projectTitle,
        startDate: normalizeDateLabel(team.startDate),
        targetDate: normalizeDateLabel(team.targetDate),
        roleWeights: team.roleWeights,
      },
      teamScore,
      risk: {
        status: riskStatus,
        actualVelocity,
        requiredVelocity,
      },
      estimatedCompletionDate,
      estimatedRoleCompletion,
      roleStats,
      roleComparison,
      weeklyProductivity,
      contributionPie,
      burnDown,
      roleRanking,
      leaderboard,
      notifications,
    };
  }

  static async getTeamsOverview(requester) {
    if (!requester || requester.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'Only admin can access all teams overview');
    }

    const allTeams = await Team.find({}).select('_id isProjectAssigned').lean();
    const teams = allTeams.filter((team) => team.isProjectAssigned);
    const unassignedTeams = allTeams.length - teams.length;

    if (allTeams.length === 0) {
      return {
        totals: {
          totalTeams: 0,
          averageTeamScore: 0,
          atRiskTeams: 0,
          onTrackTeams: 0,
          unassignedTeams: 0,
        },
        teams: [],
      };
    }

    if (teams.length === 0) {
      return {
        totals: {
          totalTeams: allTeams.length,
          averageTeamScore: 0,
          atRiskTeams: 0,
          onTrackTeams: 0,
          unassignedTeams,
        },
        teams: [],
      };
    }

    const allTeamAnalytics = await Promise.all(
      teams.map((team) => this.getTeamAnalytics(team._id, requester))
    );

    const summary = allTeamAnalytics
      .map((analytics) => ({
        teamId: String(analytics.team.id),
        teamUid: analytics.team.teamUid,
        name: analytics.team.name,
        projectTitle: analytics.team.projectTitle,
        teamScore: analytics.teamScore,
        riskStatus: analytics.risk.status,
        actualVelocity: analytics.risk.actualVelocity,
        requiredVelocity: analytics.risk.requiredVelocity,
        estimatedCompletionDate: analytics.estimatedCompletionDate,
      }))
      .sort((a, b) => b.teamScore - a.teamScore);

    const totalTeams = summary.length;
    const averageTeamScore = round(
      summary.reduce((acc, item) => acc + item.teamScore, 0) / Math.max(1, totalTeams)
    );
    const atRiskTeams = summary.filter((item) => item.riskStatus === 'At Risk').length;
    const onTrackTeams = totalTeams - atRiskTeams;

    return {
      totals: {
        totalTeams: allTeams.length,
        averageTeamScore,
        atRiskTeams,
        onTrackTeams,
        unassignedTeams,
      },
      teams: summary,
    };
  }

  static async getUserAnalytics(userId, requester) {
    const user = await User.findById(userId).select('name email role teamId').lean();
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const canAccess =
      requester.role === ROLES.ADMIN ||
      String(requester._id) === String(userId) ||
      (requester.teamId && String(requester.teamId) === String(user.teamId));

    if (!canAccess) {
      throw new ApiError(403, 'You do not have access to this user analytics');
    }

    if (!user.teamId) {
      throw new ApiError(400, 'User is not assigned to a team');
    }

    const { entries } = await this.resolveTeamContext(user.teamId, requester.role === ROLES.ADMIN ? null : requester);

    const userEntries = entries.filter((entry) => String(entry.userId) === String(userId));
    const percentages = userEntries.map((entry) => entry.percentage);

    const teamHours = entries.reduce((sum, entry) => sum + entry.hoursSpent, 0);
    const userHours = userEntries.reduce((sum, entry) => sum + entry.hoursSpent, 0);

    const averageProgress = mean(percentages);
    const deviation = stdDev(percentages);
    const consistencyScore = clamp(100 - deviation, 0, 100);
    const velocity = calculateVelocity(userEntries);
    const weeklyTrend = buildWeeklyTrend(userEntries);

    const leaderboard = await buildLeaderboard(user.teamId, entries, teamHours);
    const rankEntry = leaderboard.find((entry) => String(entry.userId) === String(userId));

    return {
      user,
      averageProgress: round(averageProgress),
      velocity: round(velocity),
      stdDeviation: round(deviation),
      consistencyScore: round(consistencyScore),
      contributionPercentage: teamHours === 0 ? 0 : round((userHours / teamHours) * 100),
      weeklyTrend,
      recentEntries: sortEntries(userEntries).slice(-10).map((entry) => ({
        date: normalizeDateLabel(entry.entryDate),
        percentage: entry.percentage,
        hoursSpent: entry.hoursSpent,
      })),
      rank: rankEntry ? rankEntry.rank : null,
      score: rankEntry ? rankEntry.score : null,
    };
  }
}

module.exports = AnalyticsService;
