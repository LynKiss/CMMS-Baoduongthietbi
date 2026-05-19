const { MasterData } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { createAuditLog } = require("../../services/audit-log.service");

const ALLOWED_TYPES = new Set(["LOCATION", "DEPARTMENT", "ASSET_CATEGORY", "COST_CENTER"]);

const listMasterData = asyncHandler(async (req, res) => {
  const where = {};
  if (req.query.type) where.type = req.query.type;
  if (req.query.isActive !== undefined) where.isActive = String(req.query.isActive) === "true";
  const rows = await MasterData.findAll({ where, order: [["type", "ASC"], ["name", "ASC"]] });
  res.json(rows);
});

const createMasterData = asyncHandler(async (req, res) => {
  if (!ALLOWED_TYPES.has(req.body.type)) throw new ApiError(400, "Invalid master data type");
  const item = await MasterData.create(req.body);
  await createAuditLog({
    actorId: req.user.id,
    action: "MASTER_DATA_CREATED",
    entityType: "MasterData",
    entityId: item.id,
    afterData: item.toJSON(),
    ipAddress: req.ip,
  });
  res.status(201).json(item);
});

const updateMasterData = asyncHandler(async (req, res) => {
  const item = await MasterData.findByPk(req.params.id);
  if (!item) throw new ApiError(404, "Master data not found");
  const beforeData = item.toJSON();
  await item.update(req.body);
  await createAuditLog({
    actorId: req.user.id,
    action: "MASTER_DATA_UPDATED",
    entityType: "MasterData",
    entityId: item.id,
    beforeData,
    afterData: item.toJSON(),
    ipAddress: req.ip,
  });
  res.json(item);
});

module.exports = {
  listMasterData,
  createMasterData,
  updateMasterData,
};
