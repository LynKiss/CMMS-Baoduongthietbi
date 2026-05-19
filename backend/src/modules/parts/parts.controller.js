const { sequelize, Part, InventoryTransaction, PartUsage, WorkOrder, Supplier } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");
const { INVENTORY_TRANSACTION_TYPE } = require("../../constants/enums");
const { calculateWeightedAverageCost } = require("../../domain/cmms-rules");
const { createAuditLog } = require("../../services/audit-log.service");

const listParts = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const result = await Part.findAndCountAll({
    limit,
    offset,
    include: [{ model: Supplier, as: "supplier" }],
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const getPartsBySupplier = asyncHandler(async (req, res) => {
  const { supplierId } = req.params;
  const parts = await Part.findAll({
    where: { supplierId },
    include: [{ model: Supplier, as: "supplier" }],
    order: [["createdAt", "DESC"]],
  });

  res.json(parts);
});

const createPart = asyncHandler(async (req, res) => {
  const part = await Part.create(req.body);
  await createAuditLog({
    actorId: req.user.id,
    action: "PART_CREATED",
    entityType: "Part",
    entityId: part.id,
    afterData: part.toJSON(),
    ipAddress: req.ip,
  });
  res.status(201).json(part);
});

const updatePart = asyncHandler(async (req, res) => {
  const part = await Part.findByPk(req.params.id);
  if (!part) throw new ApiError(404, "Part not found");
  const beforeData = part.toJSON();
  await part.update(req.body);
  await createAuditLog({
    actorId: req.user.id,
    action: "PART_UPDATED",
    entityType: "Part",
    entityId: part.id,
    beforeData,
    afterData: part.toJSON(),
    ipAddress: req.ip,
  });
  res.json(part);
});

const deletePart = asyncHandler(async (req, res) => {
  const part = await Part.findByPk(req.params.id);
  if (!part) throw new ApiError(404, "Part not found");

  const beforeData = part.toJSON();
  const usageCount = await PartUsage.count({ where: { partId: part.id } });
  const transactionCount = await InventoryTransaction.count({ where: { partId: part.id } });
  if (usageCount > 0 || transactionCount > 0) {
    await part.update({ isActive: false });
  } else {
    await part.destroy();
  }
  await createAuditLog({
    actorId: req.user.id,
    action: usageCount > 0 || transactionCount > 0 ? "PART_ARCHIVED" : "PART_DELETED",
    entityType: "Part",
    entityId: part.id,
    beforeData,
    afterData: usageCount > 0 || transactionCount > 0 ? part.toJSON() : null,
    ipAddress: req.ip,
  });
  res.status(204).send();
});

const getPartById = asyncHandler(async (req, res) => {
  const part = await Part.findByPk(req.params.id, {
    include: [
      { model: InventoryTransaction, as: "transactions", include: [{ model: WorkOrder, as: "workOrder" }] },
      { model: PartUsage, as: "usages", include: [{ model: WorkOrder, as: "workOrder" }] },
    ],
  });

  if (!part) throw new ApiError(404, "Part not found");
  res.json(part);
});

const receiveStock = asyncHandler(async (req, res) => {
  const { quantity, unitCost, remarks } = req.body;
  const result = await sequelize.transaction(async (transaction) => {
    const part = await Part.findByPk(req.params.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!part || !part.isActive) throw new ApiError(404, "Part not found");

    const qty = Number(quantity);
    const cost = Number(unitCost);
    const beforeData = part.toJSON();
    const stockOnHand = Number(part.stockOnHand || 0) + qty;
    const averageUnitCost = calculateWeightedAverageCost({
      currentQuantity: part.stockOnHand,
      currentAverageCost: part.averageUnitCost,
      receiveQuantity: qty,
      receiveUnitCost: cost,
    });

    await part.update({ stockOnHand, averageUnitCost }, { transaction });

    const inventoryTransaction = await InventoryTransaction.create(
      {
        partId: part.id,
        createdById: req.user.id,
        type: INVENTORY_TRANSACTION_TYPE.RECEIPT,
        quantity: qty,
        unitCost: cost,
        remarks,
      },
      { transaction }
    );

    await createAuditLog({
      actorId: req.user.id,
      action: "PART_STOCK_RECEIVED",
      entityType: "Part",
      entityId: part.id,
      beforeData,
      afterData: {
        ...part.toJSON(),
        transactionId: inventoryTransaction.id,
      },
      ipAddress: req.ip,
    });

    return { part, transaction: inventoryTransaction };
  });

  res.json(result);
});

module.exports = {
  listParts,
  getPartById,
  createPart,
  updatePart,
  deletePart,
  receiveStock,
  getPartsBySupplier,
};
