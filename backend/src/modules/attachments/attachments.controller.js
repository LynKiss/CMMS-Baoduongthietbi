const { Attachment } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const path = require("path");
const fs = require("fs/promises");

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"]);

const safeFileName = (fileName) =>
  String(fileName || "attachment.bin")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 120);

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
  let fileUrl = req.body.fileUrl;
  const mimeType = req.body.mimeType || null;
  if (req.body.fileContentBase64) {
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new ApiError(400, "Unsupported file type");
    }
    const buffer = Buffer.from(req.body.fileContentBase64, "base64");
    if (buffer.byteLength > MAX_FILE_BYTES) {
      throw new ApiError(400, "File size exceeds 5 MB");
    }
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const storedName = `${Date.now()}-${safeFileName(req.body.fileName)}`;
    await fs.writeFile(path.join(UPLOAD_DIR, storedName), buffer);
    fileUrl = `/uploads/${storedName}`;
  }

  if (!fileUrl) {
    throw new ApiError(400, "fileUrl or fileContentBase64 is required");
  }

  const attachment = await Attachment.create({
    ...req.body,
    fileUrl,
    mimeType,
    fileContentBase64: undefined,
    uploadedById: req.user.id,
  });

  res.status(201).json(attachment);
});

module.exports = {
  listAttachments,
  createAttachment,
};
