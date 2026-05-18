const { Attachment } = require("../../models");
const asyncHandler = require("../../utils/async-handler");

const listAttachments = asyncHandler(async (req, res) => {
  const where = {};
  if (req.query.entityType) where.entityType = req.query.entityType;
  if (req.query.entityId) where.entityId = req.query.entityId;

  const attachments = await Attachment.findAll({
    where,
    order: [["createdAt", "DESC"]],
  });

  res.json(attachments);
});

const createAttachment = asyncHandler(async (req, res) => {
  const attachment = await Attachment.create({
    ...req.body,
    uploadedById: req.user.id,
  });

  res.status(201).json(attachment);
});

module.exports = {
  listAttachments,
  createAttachment,
};
