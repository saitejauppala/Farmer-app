const PDFDocument = require('pdfkit');

const line = (doc, label, value) => {
  doc.font('Helvetica-Bold').text(`${label}: `, { continued: true });
  doc.font('Helvetica').text(String(value));
};

const buildTeamAnalyticsPdf = (analytics) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40 });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc.fontSize(18).text('Team Performance Dashboard Report');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('gray').text(`Generated at: ${new Date().toISOString()}`);
      doc.fillColor('black').moveDown();

      line(doc, 'Team', analytics.team.name);
      line(doc, 'Project', analytics.team.projectTitle);
      line(doc, 'Team Score', `${analytics.teamScore}%`);
      line(doc, 'Risk Status', analytics.risk.status);
      line(doc, 'Actual Velocity', analytics.risk.actualVelocity);
      line(doc, 'Required Velocity', analytics.risk.requiredVelocity);
      line(
        doc,
        'Estimated Completion',
        analytics.estimatedCompletionDate || 'Insufficient data to estimate'
      );

      doc.moveDown();
      doc.font('Helvetica-Bold').fontSize(13).text('Role Comparison');
      doc.moveDown(0.4);

      analytics.roleComparison.forEach((item) => {
        doc
          .font('Helvetica')
          .fontSize(10)
          .text(
            `${item.role}: avg ${item.averageProgress}% | velocity ${item.velocity} | contribution ${item.contributionPercentage}%`
          );
      });

      doc.moveDown();
      doc.font('Helvetica-Bold').fontSize(13).text('Leaderboard');
      doc.moveDown(0.4);
      analytics.leaderboard.slice(0, 10).forEach((item) => {
        doc
          .font('Helvetica')
          .fontSize(10)
          .text(`#${item.rank} ${item.name} (${item.role}) - score ${item.score}`);
      });

      if (analytics.notifications.length > 0) {
        doc.moveDown();
        doc.font('Helvetica-Bold').fontSize(13).text('Notifications');
        doc.moveDown(0.4);

        analytics.notifications.forEach((note) => {
          doc.font('Helvetica').fontSize(10).text(`- ${note}`);
        });
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });

module.exports = {
  buildTeamAnalyticsPdf,
};
