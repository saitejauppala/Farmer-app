const cron = require('node-cron');

const Team = require('../models/Team');
const User = require('../models/User');
const AnalyticsService = require('../services/analytics.service');
const { sendWeeklySummaryEmail, sendRiskNotificationEmail } = require('../services/email.service');

const runWeeklySummary = async () => {
  const teams = await Team.find({ isProjectAssigned: true }).select('_id name projectTitle');

  for (const team of teams) {
    try {
      const analytics = await AnalyticsService.getTeamAnalytics(team._id, null);
      const members = await User.find({ teamId: team._id, isActive: true }).select('email');

      await Promise.all(
        members.map((member) =>
          sendWeeklySummaryEmail(member.email, {
            teamName: analytics.team.name,
            projectTitle: analytics.team.projectTitle,
            teamScore: analytics.teamScore,
            riskStatus: analytics.risk.status,
            estimatedCompletionDate: analytics.estimatedCompletionDate,
          })
        )
      );

      if (analytics.risk.status === 'At Risk') {
        await Promise.all(
          members.map((member) =>
            sendRiskNotificationEmail(member.email, {
              teamName: analytics.team.name,
              actualVelocity: analytics.risk.actualVelocity,
              requiredVelocity: analytics.risk.requiredVelocity,
            })
          )
        );
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(`Weekly summary failed for team ${team._id}:`, error.message);
    }
  }
};

const startWeeklySummaryJob = () => {
  cron.schedule('0 8 * * 1', async () => {
    await runWeeklySummary();
  });
};

module.exports = {
  startWeeklySummaryJob,
  runWeeklySummary,
};
