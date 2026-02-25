const dotenv = require('dotenv');

dotenv.config();

const app = require('./app');
const connectDB = require('./config/db');
const { startWeeklySummaryJob } = require('./jobs/weeklySummary.job');
const BootstrapService = require('./services/bootstrap.service');

const PORT = process.env.PORT || 5000;

const bootstrap = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required');
  }

  await connectDB();
  await BootstrapService.ensureDefaultAdmin();
  await BootstrapService.ensureUserUids();
  await BootstrapService.ensureTeamUids();
  startWeeklySummaryJob();

  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Server running on port ${PORT}`);
  });
};

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start server:', error);
  process.exit(1);
});
