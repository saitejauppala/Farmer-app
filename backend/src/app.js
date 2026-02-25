const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { apiLimiter } = require('./middlewares/rateLimiter.middleware');
const authRoutes = require('./routes/auth.routes');
const teamRoutes = require('./routes/team.routes');
const progressRoutes = require('./routes/progress.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const adminRoutes = require('./routes/admin.routes');
const collaborationRoutes = require('./routes/collaboration.routes');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const app = express();
const frontendOrigin = process.env.FRONTEND_ORIGIN;

app.use(helmet());
app.use(
  cors({
    origin: frontendOrigin || true,
    credentials: Boolean(frontendOrigin),
  })
);
app.use(apiLimiter);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api', adminRoutes);
app.use('/api/collaboration', collaborationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
