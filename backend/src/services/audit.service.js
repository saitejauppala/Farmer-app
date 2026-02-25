const AuditLog = require('../models/AuditLog');

class AuditService {
  static async logAction({ actorId, teamId = null, action, entityType, entityId, metadata = {} }) {
    try {
      await AuditLog.create({
        actorId,
        teamId,
        action,
        entityType,
        entityId,
        metadata,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Audit log write failed:', error.message);
    }
  }

  static async getTeamAuditLogs(teamId, limit = 100) {
    return AuditLog.find({ teamId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('actorId', 'name email role');
  }
}

module.exports = AuditService;
