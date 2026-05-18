const { AuditLog } = require("../models");

const createAuditLog = async ({
  actorId = null,
  action,
  entityType,
  entityId,
  beforeData = null,
  afterData = null,
  ipAddress = null,
}) => {
  if (!action || !entityType || !entityId) {
    return null;
  }

  return AuditLog.create({
    actorId,
    action,
    entityType,
    entityId: String(entityId),
    beforeData,
    afterData,
    ipAddress,
  });
};

module.exports = {
  createAuditLog,
};
