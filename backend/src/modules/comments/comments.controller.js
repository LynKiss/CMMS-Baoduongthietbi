const { Comment, Ticket, User, sequelize } = require("../../models");
const { createNotification } = require("../../services/notification.service");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");

const getTicketComments = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { limit = 50, offset = 0 } = req.query;

  const ticket = await Ticket.findByPk(ticketId);
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  const comments = await Comment.findAndCountAll({
    where: { ticketId },
    include: [
      { model: User, as: "user", attributes: ["id", "name", "email", "role"] },
      { model: Comment, as: "replies", include: [{ model: User, as: "user", attributes: ["id", "name", "email", "role"] }] },
    ],
    order: [["createdAt", "DESC"]],
    limit: parseInt(limit),
    offset: parseInt(offset),
  });

  res.json({
    ...comments,
    ticketId,
  });
});

const createComment = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { content, parentCommentId } = req.body;

  if (!content || !content.trim()) {
    throw new ApiError(400, "Comment content is required");
  }

  const ticket = await Ticket.findByPk(ticketId);
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  // If replying to a comment, verify parent exists
  if (parentCommentId) {
    const parentComment = await Comment.findByPk(parentCommentId);
    if (!parentComment) {
      throw new ApiError(404, "Parent comment not found");
    }
    if (parentComment.ticketId !== ticketId) {
      throw new ApiError(400, "Parent comment does not belong to this ticket");
    }
  }

  const comment = await Comment.create({
    ticketId,
    userId: req.user.id,
    content: content.trim(),
    parentCommentId: parentCommentId || null,
  });

  // Load user info for the comment
  const commentWithUser = await Comment.findByPk(comment.id, {
    include: [{ model: User, as: "user", attributes: ["id", "name", "email", "role"] }],
  });

  // Send notification to assigned technician if they're not the commenter
  if (ticket.assignedTechnicianId && ticket.assignedTechnicianId !== req.user.id) {
    await createNotification({
      recipientId: ticket.assignedTechnicianId,
      actorId: req.user.id,
      type: "COMMENT",
      title: `Có bình luận mới trong sự cố ${ticket.ticketCode}`,
      content: `${req.user.name} vừa bình luận: ${content.substring(0, 100)}...`,
      entityType: "Ticket",
      entityId: ticketId,
      metadata: {
        ticketCode: ticket.ticketCode,
        commentId: comment.id,
        commentedBy: req.user.name,
      },
    });
  }

  // Send notification to requester if they're not the commenter
  if (ticket.requesterId && ticket.requesterId !== req.user.id && ticket.requesterId !== ticket.assignedTechnicianId) {
    await createNotification({
      recipientId: ticket.requesterId,
      actorId: req.user.id,
      type: "COMMENT",
      title: `Có bình luận mới trong sự cố ${ticket.ticketCode}`,
      content: `${req.user.name} vừa bình luận: ${content.substring(0, 100)}...`,
      entityType: "Ticket",
      entityId: ticketId,
      metadata: {
        ticketCode: ticket.ticketCode,
        commentId: comment.id,
        commentedBy: req.user.name,
      },
    });
  }

  res.status(201).json(commentWithUser);
});

const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const { content } = req.body;

  const comment = await Comment.findOne({
    where: { id: commentId, userId: req.user.id },
  });

  if (!comment) {
    throw new ApiError(404, "Comment not found or you don't have permission to edit");
  }

  if (!content || !content.trim()) {
    throw new ApiError(400, "Comment content is required");
  }

  await comment.update({
    content: content.trim(),
    isEdited: true,
  });

  const updatedComment = await Comment.findByPk(commentId, {
    include: [{ model: User, as: "user", attributes: ["id", "name", "email", "role"] }],
  });

  res.json(updatedComment);
});

const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  // Only allow comment author or admin to delete
  const comment = await Comment.findByPk(commentId);
  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  if (comment.userId !== req.user.id && req.user.role !== "ADMIN") {
    throw new ApiError(403, "You don't have permission to delete this comment");
  }

  await comment.destroy();
  res.status(204).send();
});

module.exports = {
  getTicketComments,
  createComment,
  updateComment,
  deleteComment,
};