const { Notification, User } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const { getUnreadCount } = require("../../services/notification.service");

const listNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.findAll({
    where: { recipientId: req.user.id },
    include: [{ model: User, as: "actor" }],
    order: [["sentAt", "DESC"]],
    limit: Math.min(Number(req.query.limit || 30), 100),
  });

  res.json(notifications);
});

const getUnreadNotificationCount = asyncHandler(async (req, res) => {
  const count = await getUnreadCount(req.user.id);
  res.json({ count });
});

const markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    where: { id: req.params.id, recipientId: req.user.id },
  });

  if (!notification) {
    return res.status(404).json({ message: "Notification not found" });
  }

  await notification.update({ isRead: true, readAt: new Date() });
  res.json(notification);
});

const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  await Notification.update(
    { isRead: true, readAt: new Date() },
    { where: { recipientId: req.user.id, isRead: false } }
  );

  res.json({ success: true });
});

module.exports = {
  listNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
};
