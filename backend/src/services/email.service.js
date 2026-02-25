const nodemailer = require('nodemailer');

let transporter = null;

const isEmailConfigured = () =>
  Boolean(
    process.env.EMAIL_HOST &&
      process.env.EMAIL_PORT &&
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASS &&
      process.env.EMAIL_FROM
  );

const getTransporter = () => {
  if (!isEmailConfigured()) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT),
      secure: Number(process.env.EMAIL_PORT) === 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  return transporter;
};

const sendEmail = async ({ to, subject, text }) => {
  const mailer = getTransporter();

  if (!mailer) {
    // eslint-disable-next-line no-console
    console.warn('Email not configured. Skipping email dispatch.');
    return { skipped: true };
  }

  await mailer.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    text,
  });

  return { skipped: false };
};

const sendWeeklySummaryEmail = async (recipient, payload) => {
  const subject = `Weekly Summary: ${payload.teamName}`;
  const text = [
    `Team: ${payload.teamName}`,
    `Project: ${payload.projectTitle}`,
    `Team Score: ${payload.teamScore}`,
    `Risk Status: ${payload.riskStatus}`,
    `Estimated Completion: ${payload.estimatedCompletionDate || 'Unavailable'}`,
  ].join('\n');

  return sendEmail({ to: recipient, subject, text });
};

const sendRiskNotificationEmail = async (recipient, payload) => {
  const subject = `[Action Required] Team at risk: ${payload.teamName}`;
  const text = [
    `Team ${payload.teamName} is currently at risk.`,
    `Actual velocity: ${payload.actualVelocity}`,
    `Required velocity: ${payload.requiredVelocity}`,
    `Please review and rebalance workload or adjust timeline.`,
  ].join('\n');

  return sendEmail({ to: recipient, subject, text });
};

module.exports = {
  sendWeeklySummaryEmail,
  sendRiskNotificationEmail,
};
