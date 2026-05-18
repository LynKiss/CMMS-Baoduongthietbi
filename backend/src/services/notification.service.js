const { Notification, User } = require("../models");

const createNotification = async ({
  recipientId,
  actorId = null,
  type,
  title,
  content,
  entityType = null,
  entityId = null,
  metadata = null,
}) => {
  if (!recipientId || !type || !title || !content) {
    return null;
  }

  const recipient = await User.findByPk(recipientId);
  if (!recipient || !recipient.notifyInApp) {
    return null;
  }

  // Check notification type settings
  if (type === "ASSIGNMENT" && !recipient.notifyAssignment) {
    return null;
  }
  if (type === "SCHEDULE" && !recipient.notifySchedule) {
    return null;
  }
  // Comments are always allowed if in-app notifications are enabled

  return Notification.create({
    recipientId,
    actorId,
    type,
    title,
    content,
    entityType,
    entityId,
    metadata,
  });
};

const getUnreadCount = async (userId) => {
  const count = await Notification.count({
    where: { recipientId: userId, isRead: false },
  });
  return count;
};

module.exports = {
  createNotification,
  getUnreadCount,
};
