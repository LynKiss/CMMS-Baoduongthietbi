const { Op } = require("sequelize");
const { Asset, Warranty, Ticket, WorkOrder, Schedule, Attachment, PartUsage, Part } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");
const { createAuditLog } = require("../../services/audit-log.service");

const listAssets = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const where = {};

  if (req.query.status) where.status = req.query.status;
  if (req.query.keyword) {
    where[Op.or] = [
      { assetCode: { [Op.like]: `%${req.query.keyword}%` } },
      { name: { [Op.like]: `%${req.query.keyword}%` } },
      { serialNumber: { [Op.like]: `%${req.query.keyword}%` } },
    ];
  }

  const result = await Asset.findAndCountAll({
    where,
    include: [{ model: Warranty, as: "warranties" }],
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const getAssetById = asyncHandler(async (req, res) => {
  const asset = await Asset.findByPk(req.params.id, {
    include: [
      { model: Warranty, as: "warranties" },
      {
        model: Ticket,
        as: "tickets",
        include: [{ model: WorkOrder, as: "workOrder" }],
      },
      {
        model: WorkOrder,
        as: "workOrders",
        include: [{ model: PartUsage, as: "partUsages", include: [{ model: Part, as: "part" }] }],
      },
      { model: Schedule, as: "schedules" },
    ],
  });
  if (!asset) throw new ApiError(404, "Asset not found");
  res.json(asset);
});

const createAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.create(req.body);
  await createAuditLog({
    actorId: req.user.id,
    action: "ASSET_CREATED",
    entityType: "Asset",
    entityId: asset.id,
    afterData: asset.toJSON(),
    ipAddress: req.ip,
  });
  res.status(201).json(asset);
});

const updateAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.findByPk(req.params.id);
  if (!asset) throw new ApiError(404, "Asset not found");

  const beforeData = asset.toJSON();
  await asset.update(req.body);

  await createAuditLog({
    actorId: req.user.id,
    action: "ASSET_UPDATED",
    entityType: "Asset",
    entityId: asset.id,
    beforeData,
    afterData: asset.toJSON(),
    ipAddress: req.ip,
  });

  res.json(asset);
});

const deleteAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.findByPk(req.params.id);
  if (!asset) throw new ApiError(404, "Asset not found");

  const beforeData = asset.toJSON();
  const [ticketCount, workOrderCount, scheduleCount] = await Promise.all([
    Ticket.count({ where: { assetId: asset.id } }),
    WorkOrder.count({ where: { assetId: asset.id } }),
    Schedule.count({ where: { assetId: asset.id } }),
  ]);
  const hasHistory = ticketCount > 0 || workOrderCount > 0 || scheduleCount > 0;
  if (hasHistory) {
    await asset.update({ status: "INACTIVE" });
  } else {
    await asset.destroy();
  }

  await createAuditLog({
    actorId: req.user.id,
    action: hasHistory ? "ASSET_ARCHIVED" : "ASSET_DELETED",
    entityType: "Asset",
    entityId: req.params.id,
    beforeData,
    afterData: hasHistory ? asset.toJSON() : null,
    ipAddress: req.ip,
  });

  res.status(204).send();
});

module.exports = {
  listAssets,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset,
};
